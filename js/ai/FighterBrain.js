/**
 * IA d'un combattant, paramétrée par `character.ai`. Trois couches :
 *
 *  1. RÉFLEXES (chaque pas) : lit les coups qui arrivent de TOUS les ennemis
 *     et choisit, après un temps de réaction : bloquer, esquiver, ou couper
 *     l'attaque adverse avec un coup plus rapide. Une prise ne se bloque pas :
 *     on l'esquive ou on frappe.
 *  2. DÉCISIONS (cadencées) : chaque option est notée (IA « utilitaire ») :
 *     punir un coup raté, contrer un saut, saisir quelqu'un qui bloque trop,
 *     attaquer à la relève, enchaîner un combo, attendre…
 *  3. DÉPLACEMENT : intentions engagées (approche, jeu de distance, recul,
 *     regroupement), contournement par saut pour prendre en sandwich,
 *     sortie de coin, navigation (vides, lave, plateformes, retour sur l'arène).
 *  + ARMES : va chercher la meilleure arme (en priorité quand on est blessé ou
 *    que l'adversaire est armé), la lance avant qu'elle ne casse.
 *  + INSTINCT : prudent quand on est blessé (plus de parades, distance, loin
 *    des bords), sans pitié quand l'adversaire est à bout, tout pour le tout
 *    quand on est acculé ; poursuit en l'air un adversaire projeté.
 *
 * Les ordres d'équipe (cible, côté, mode, rôle) viennent de TeamTactics.
 * L'IA mémorise les habitudes de chaque adversaire (bloque-t-il souvent ?).
 * Elle n'écrit que dans `fighter.input`.
 */
import { CONFIG } from '../config.js';
import { rand, weightedPick } from '../core/math.js';
import { MOVES } from '../combat/moves/index.js';

const F = CONFIG.fighter;
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
const startup = (m) => m.active[0] * m.duration;
const inRange = (m, dist) => dist >= m.range[0] && dist <= m.range[1];

/** États dans lesquels un adversaire ne peut pas se défendre tout de suite. */
const OPEN_STATES = new Set(['land', 'guardbreak', 'hurt', 'jumpsquat', 'grabbreak', 'skid', 'dash', 'slide', 'exhausted', 'rest']);

/** Intérêt d'une arme : allonge et puissance. */
const WEAPON_VALUE = { spear: 1.25, hammer: 1.15, axe: 1.05, katana: 1.0, sword: 0.95 };
const hpOf = (f) => f.health / f.maxHealth;

export class FighterBrain {
  constructor(fighter) {
    this.f = fighter;
    this.ai = fighter.character.ai;
    this.clock = 0;
    this.timer = rand(0, 0.2);
    this.combo = null;
    this.linkedFor = null;
    this.seen = new WeakSet();
    this.reaction = null;
    this.blockTimer = 0;
    this.blockDir = 0;
    this.plan = null;
    this.techAt = null;
    this.cornered = false;
    this.climbing = false;
    this.climbDir = 0;
    this.orders = null; // { target, side, mode, role } fournis par l'équipe
    this.memory = new Map();
  }

  // ---- Mémoire des adversaires ----------------------------------------------

  #mem(id) {
    let m = this.memory.get(id);
    if (!m) this.memory.set(id, (m = { blocks: 0, hits: 0 }));
    return m;
  }

  /** Appelé par le monde à chaque touche : on retient ce qui marche. */
  observe({ attacker, target, result }) {
    if (attacker !== this.f) return;
    const m = this.#mem(target.id);
    if (result === 'block') m.blocks++;
    else if (result === 'hit' || result === 'grab') m.hits++;
    // Oubli progressif : l'IA s'adapte au comportement récent.
    if (m.blocks + m.hits > 12) { m.blocks *= 0.7; m.hits *= 0.7; }
  }

  /** Distance au bord du sol sur lequel on se tient (Infinity s'il y a des murs). */
  #edgeDistance(world) {
    const fl = this.f.floor;
    if (world.terrain.walls || !fl) return Infinity;
    return Math.min(this.f.x - fl.x1, fl.x2 - this.f.x);
  }

  /** Humeur de combat : impitoyable face à un adversaire à bout, tout pour le tout acculé. */
  #mood(target) {
    const hp = hpOf(this.f);
    const thp = hpOf(target);
    let mood = 1;
    if (thp < 0.25 && hp > thp) mood *= 1.45;
    if (this.orders?.role === 'peel') mood *= 1.3;
    // Acculé et à bout : tout pour le tout.
    if (hp < 0.2 && this.cornered) mood *= 1.6;
    return mood;
  }

  #blockRate(target) {
    const m = this.#mem(target.id);
    return m.blocks / (m.blocks + m.hits + 2);
  }

  // ---- Boucle -----------------------------------------------------------------

  think(dt, world) {
    const { f } = this;
    const i = f.input;
    this.clock += dt;

    if (f.state === 'grabbed') return this.#tryTech();
    this.techAt = null;
    if (f.state === 'grabbing') { i.throwId = this.#chooseThrow(world); return; }

    const enemies = world.enemiesOf(f);
    if (!enemies.length) {
      Object.assign(i, { move: 0, run: false, block: false, attack: null });
      return;
    }
    const target = this.#pickTarget(enemies);
    const dist = Math.abs(target.x - f.x);
    const dir = Math.sign(target.x - f.x) || f.facing;
    i.face = dir;
    f.lookAt = target;
    f.calm = !enemies.some((e) => Math.abs(e.x - f.x) < 120 && Math.abs(e.y - f.y) < 60);

    this.#continueCombo();
    if (this.#reflexes(dt, enemies)) return;
    this.#edgeGuard(world);

    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = rand(0.05, 0.13);
    this.#decide(world, enemies, target, dist, dir);
    this.#safeJump(world);
  }

  /** À chaque pas : ne jamais continuer à marcher vers un vide (entre deux décisions). */
  #edgeGuard(world) {
    const { f } = this;
    const i = f.input;
    const dir = Math.sign(i.move);
    if (!dir || !f.onGround || i.jump || f.state !== 'move') return;
    if (!world.terrain.safePath(f.x, f.y, dir, 22 + Math.abs(f.vx) * 0.14, 140)) {
      i.move = 0;
      i.run = false;
    }
  }

  /** Avant de sauter depuis le sol : on prédit l'atterrissage, jamais dans le vide ou la lave. */
  #safeJump(world) {
    const { f } = this;
    const i = f.input;
    if (!i.jump || !f.onGround) return;
    const T = world.terrain;
    const airtime = (2 * f.stats.jumpPower) / CONFIG.world.gravity;
    const safeAt = (vx) => {
      const floor = T.floorBelow(f.x + vx * airtime, f.y - 110);
      return floor && !floor.hazard && floor.y < f.y + 100;
    };
    const vx = f.vx + i.move * f.stats.airSpeed * 0.5;
    if (safeAt(vx)) return;
    if (safeAt(f.vx)) { i.move = 0; return; } // saut sur place
    i.jump = false;
  }

  #pickTarget(enemies) {
    const t = this.orders?.target;
    if (t && t.alive && enemies.includes(t)) return t;
    // La plus proche, une cible sur un autre étage compte comme plus loin.
    const cost = (e) => Math.abs(e.x - this.f.x) + Math.abs(e.y - this.f.y) * 1.5;
    let best = enemies[0];
    for (const e of enemies) if (cost(e) < cost(best)) best = e;
    return best;
  }

  // ---- Prises -----------------------------------------------------------------

  /** Saisi : tentative de dégagement, après un temps de réaction. */
  #tryTech() {
    if (this.techAt === null) {
      this.techAt = Math.random() < this.ai.techSkill ? this.clock + rand(0.04, 0.14) : Infinity;
    }
    if (this.clock >= this.techAt) {
      this.f.input.tech = true;
      this.techAt = Infinity;
    }
  }

  /** Choisit la projection : de préférence vers d'autres ennemis (effet bowling), loin du mur. */
  #chooseThrow(world) {
    const { f } = this;
    const ids = f.moveset.throws;
    const victim = f.stateData.victim;
    const enemiesOn = (side) => world.enemiesOf(f)
      .filter((e) => e !== victim && Math.sign(e.x - f.x) === side && Math.abs(e.x - f.x) < 180).length;
    const front = enemiesOn(f.facing);
    const back = enemiesOn(-f.facing);
    // Sans murs : on projette vers le bord le plus proche, pour éjecter.
    if (!world.terrain.walls && f.floor) {
      const toFront = f.facing > 0 ? f.floor.x2 - f.x : f.x - f.floor.x1;
      const toBack = f.facing > 0 ? f.x - f.floor.x1 : f.floor.x2 - f.x;
      if (toBack < toFront && ids.includes('suplex')) return 'suplex';
      if (ids.includes('toss')) return 'toss';
    }
    const wallBehind = f.facing > 0 ? f.x - world.bounds.minX : world.bounds.maxX - f.x;
    if (back > front && ids.includes('suplex') && wallBehind > 60) return 'suplex';
    if ((front > 0 || wallBehind < 60) && ids.includes('toss')) return 'toss';
    return pickOne(ids);
  }

  // ---- Combos -----------------------------------------------------------------

  #continueCombo() {
    const { f } = this;
    if (f.state !== 'attack') {
      if (!f.input.attack) this.combo = null;
      return;
    }
    if (!this.combo?.length || !f.attack.hasHit || this.linkedFor === f.attack) return;
    this.linkedFor = f.attack;
    if (Math.random() < this.ai.comboSkill) f.input.attack = this.combo.shift();
    else this.combo = null;
  }

  // ---- Réflexes ---------------------------------------------------------------

  #threat(e) {
    const { f } = this;
    const a = e.attack;
    if (e.state !== 'attack' || !a || a.hasHit || e.attackProgress >= a.move.active[1]) return null;
    const d = Math.abs(e.x - f.x);
    if (d > a.move.range[1] + 25 || Math.sign(f.x - e.x) !== e.facing) return null;
    if (Math.abs(e.y - f.y) > 40) return null; // coup porté à un autre étage
    return { e, move: a.move, timeToHit: Math.max(0, (a.move.active[0] - e.attackProgress) * a.move.duration) };
  }

  /** @returns {boolean} true si un réflexe prend la main ce pas-ci */
  #reflexes(dt, enemies) {
    const { f, ai } = this;
    const i = f.input;

    this.#dodgeProjectiles(f.world);

    for (const e of enemies) {
      const t = this.#threat(e);
      if (!t || this.seen.has(e.attack)) continue;
      this.seen.add(e.attack);
      const delay = rand(ai.reaction[0], ai.reaction[1]);
      this.reaction = { ...t, delay, act: this.#chooseDefense(t, delay) };
    }

    if (this.reaction) {
      this.reaction.delay -= dt;
      if (this.reaction.delay <= 0) {
        const { act, e } = this.reaction;
        this.reaction = null;
        const dir = Math.sign(e.x - f.x) || f.facing;
        // Pas d'esquive vers le vide : on bloque à la place.
        const safeBehind = f.world.terrain.safePath(f.x, f.y, -dir, 70);
        if (act?.block || (act?.dash && !safeBehind)) { this.blockTimer = rand(0.25, 0.5); this.blockDir = dir; }
        else if (act?.dash) { i.face = dir; i.dash = true; }
        else if (act?.jump) { i.jump = true; i.move = safeBehind ? -dir : 0; }
        else if (act?.attack && f.actionable) { i.face = dir; i.attack = act.attack; this.combo = null; }
      }
    }

    if (this.blockTimer > 0) {
      this.blockTimer -= dt;
      i.block = true;
      i.face = this.blockDir; // on bloque face à la menace, même si ce n'est pas sa cible
      i.move = 0;
      i.attack = null;
      return true;
    }
    i.block = false;
    return false;
  }

  /** Une arme lancée fonce sur nous : on la pare si on lui fait face, sinon on saute. */
  #dodgeProjectiles(world) {
    const { f, ai } = this;
    for (const it of world.items) {
      if (!it.dangerous || it.thrower?.team === f.team || this.seen.has(it)) continue;
      const dx = f.x - it.x;
      const closing = Math.sign(dx) === Math.sign(it.vx);
      const eta = Math.abs(dx) / (Math.abs(it.vx) || 1);
      if (!closing || eta > 0.35 || Math.abs(it.y - (f.y - 30)) > 50) continue;
      this.seen.add(it);
      const r = Math.random();
      if (r > ai.blockSkill + ai.dodgeSkill + 0.2) continue;
      const from = Math.sign(it.x - f.x) || f.facing;
      if (from === f.facing && f.actionable) { this.blockTimer = rand(0.3, 0.45); this.blockDir = from; }
      else if (f.onGround) { f.input.jump = true; f.input.move = 0; }
    }
  }

  #chooseDefense({ e, move, timeToHit }, delay) {
    const { f, ai } = this;
    const dist = Math.abs(e.x - f.x);
    // Couper l'attaque : un coup qui sort avant le sien.
    const counter = f.moveset.ground
      .map((id) => MOVES[id])
      .filter((m) => inRange(m, dist) && startup(m) + delay < timeToHit)
      .sort((a, b) => startup(a) - startup(b))[0];

    const r = Math.random();
    const careful = hpOf(f) < 0.35 ? 0.2 : 0;
    const blockSkill = ai.blockSkill + careful;
    const dodgeSkill = ai.dodgeSkill + careful * 0.5;
    if (counter && r < ai.counterSkill) return { attack: counter.id };
    if (move.grab) {
      if (r < dodgeSkill + blockSkill * 0.5) return Math.random() < 0.5 ? { dash: 1 } : { jump: 1 };
      return null;
    }
    if (r < blockSkill) return { block: 1 };
    if (r < blockSkill + dodgeSkill) return Math.random() < 0.6 ? { dash: 1 } : { jump: 1 };
    return null;
  }

  // ---- Décisions --------------------------------------------------------------

  #vulnerable(t) {
    if (OPEN_STATES.has(t.state)) return true;
    // Coup raté en phase de récupération : la meilleure fenêtre pour punir.
    return t.state === 'attack' && !!t.attack && !t.attack.hasHit && t.attackProgress > t.attack.move.active[1];
  }

  #decide(world, enemies, target, dist, dir) {
    const { f, ai } = this;
    const i = f.input;
    const ms = f.moveset;
    const mode = this.orders?.mode ?? 'balanced';
    const role = this.orders?.role ?? 'fight';

    // En l'air au-dessus du vide ou de la lave : revenir vers un sol sûr (double saut).
    if (!f.onGround) {
      const T = world.terrain;
      const below = T.floorBelow(f.x, f.y);
      if (!below || below.hazard) {
        // Si l'élan actuel mène déjà à un sol sûr, on le garde ; sinon on revient vers l'arène.
        const landing = T.floorBelow(f.x + f.vx * 0.4, f.y);
        const safeX = T.nearestFloorX(f.x, f.y);
        i.move = landing && !landing.hazard ? Math.sign(f.vx) : Math.sign(safeX - f.x);
        i.run = true;
        const canRecover = f.state === 'air' || (f.state === 'launched' && f.stateTime > F.recoverTime);
        if (f.vy > 40 && f.airJumps > 0 && canRecover && !(landing && !landing.hazard)) i.jump = true;
        return;
      }
    }
    // En l'air : coup aérien en arrivant sur la cible, double saut pour atteindre un étage.
    if (!f.onGround) {
      const dy = target.y - f.y;
      if (f.state === 'air' && dist < 58 && Math.abs(dy) < 50 && f.vy > -200 && Math.random() < 0.8) i.attack = pickOne(ms.air);
      if (f.state === 'air' && dy < -30 && f.vy > -80 && f.airJumps > 0 && this.climbing) i.jump = true;
      if (this.climbing) {
        i.move = this.climbDir;
      } else {
        // On ne s'oriente vers la cible que si la chute reste au-dessus d'un sol sûr.
        const fl = world.terrain.floorBelow(f.x + dir * 30, f.y);
        i.move = fl && !fl.hazard ? dir : 0;
      }
      return;
    }
    this.climbing = false;
    if (!f.actionable) return;

    // Fatigué : se mettre à l'abri et reprendre son souffle.
    if (this.#manageFatigue(world, enemies, target, dist, dir)) return;

    // Cible sur un autre étage : on monte ou on descend la rejoindre.
    if (target.onGround && Math.abs(target.y - f.y) > 28) return this.#changeLevel(world, target);

    // Cible au sol : on se place pour frapper pile à la relève.
    if (target.state === 'knockdown' || target.state === 'getup') return this.#wakeUp(target, dist, dir);
    if (target.invuln || target.state === 'grabbed') return this.#move(world, enemies, target, dist, dir, mode, role);

    if (this.#weapons(world, enemies, target, dist, dir)) return;
    if (this.#juggle(target, dist, dir)) return;
    if (this.#avoidEdge(world, target, dist, dir)) return;

    const choice = f.cooldown <= 0 && this.#chooseAction(target, dist, mode, role);
    if (choice) {
      i.move = 0;
      i.attack = choice.id;
      this.combo = choice.combo ?? null;
      return;
    }

    if (this.#escapeCorner(world, target, dist, dir)) return;
    if (this.#flank(target, dist, dir)) return;

    // Saut d'approche occasionnel.
    if (dist > 90 && dist < 210 && Math.random() < ai.jumpiness * 0.4) {
      i.jump = true;
      i.move = dir;
      this.plan = null;
      return;
    }
    this.#move(world, enemies, target, dist, dir, mode, role);
  }

  /**
   * Armes : lancer la sienne avant qu'elle ne casse (ou sur une cible lointaine) ;
   * sans arme, aller chercher la meilleure à portée — plus loin et plus
   * résolument quand on est blessé, que l'adversaire est armé, ou que
   * l'équipe nous a désigné pour la récupérer.
   */
  #weapons(world, enemies, target, dist, dir) {
    const { f, ai } = this;
    const i = f.input;
    if (f.weapon) {
      const sameLevel = Math.abs(target.y - f.y) < 30;
      const worn = f.weaponUses <= 2;
      const chance = worn ? 0.5 : ai.throwSkill;
      if (dist > 70 && dist < 260 && sameLevel && Math.random() < chance) {
        i.face = dir;
        i.throwWeapon = true;
        return true;
      }
      return false;
    }
    // Blessé ou face à un adversaire armé, on va chercher une arme plus loin —
    // mais seulement quand c'est sûr : jamais en plein échange.
    const ordered = this.orders?.role === 'scavenge' && this.orders.item;
    const calm = !enemies.some((e) => Math.abs(e.x - f.x) < 110 && Math.abs(e.y - f.y) < 40);
    const urgent = ordered || (calm && (hpOf(f) < 0.4 || !!target.weapon));
    const threatened = enemies.some((e) => Math.abs(e.x - f.x) < 70 && Math.abs(e.y - f.y) < 40);
    if (threatened || (!urgent && Math.random() > ai.itemSkill)) return false;

    const radius = urgent ? 360 : 240;
    let best = null;
    const items = ordered && !this.orders.item.removed ? [this.orders.item] : world.availableItems();
    for (const it of items) {
      const d = Math.abs(it.x - f.x) + Math.abs(it.y - f.y) * 2;
      if (d > radius) continue;
      // Course à l'arme : inutile si un ennemi désarmé est nettement plus près.
      const rival = enemies.some((e) => !e.weapon && Math.abs(e.x - it.x) + Math.abs(e.y - it.y) * 2 < d * 0.5);
      const score = (WEAPON_VALUE[it.weapon.kind] ?? 1) - d / 250 - (rival ? 0.6 : 0);
      if (!best || score > best.score) best = { it, d, score };
    }
    if (!best || best.score < -0.4) return false;
    const dx = best.it.x - f.x;
    if (Math.abs(dx) < 12 && Math.abs(best.it.y - f.y) < 12) {
      i.move = 0;
      i.pickup = true;
    } else {
      i.move = Math.sign(dx);
      i.face = Math.sign(dx);
      i.run = Math.abs(dx) > 80;
      if (best.it.y < f.y - 25 && Math.abs(dx) < 90) i.jump = true;
      if (best.it.y > f.y + 25 && f.floor?.oneWay) i.drop = true;
      this.#navigate(world, { x: best.it.x, y: best.it.y, onGround: true });
    }
    this.plan = null;
    return true;
  }

  /** Adversaire qu'on vient de projeter juste devant : on saute le cueillir. */
  #juggle(target, dist, dir) {
    const { f } = this;
    const justLaunched = (target.state === 'launched' || target.state === 'hurtair') && target.stateTime < 0.25;
    if (!justLaunched || dist > 70 || target.y > f.y - 20 || f.energy < f.maxEnergy * 0.2) return false;
    if (!f.moveset.air.length || Math.random() > this.ai.comboSkill * 0.6) return false;
    Object.assign(f.input, { jump: true, move: dir, run: false });
    this.plan = null;
    return true;
  }

  /**
   * Carte sans murs : blessé, on ne traîne pas près du bord (on y serait éjecté) ;
   * on revient vers le centre, sauf si l'adversaire est ouvert juste devant.
   */
  #avoidEdge(world, target, dist, dir) {
    const { f } = this;
    const edge = this.#edgeDistance(world);
    this.cornered = edge < 50 || (world.terrain.walls && (f.x - world.bounds.minX < 40 || world.bounds.maxX - f.x < 40));
    if (edge > 70 || hpOf(f) > 0.5 || (this.#vulnerable(target) && dist < 45)) return false;
    const center = (f.floor.x1 + f.floor.x2) / 2;
    Object.assign(f.input, { move: Math.sign(center - f.x), run: false });
    this.plan = null;
    return true;
  }

  /**
   * Navigation : ne pas marcher dans le vide ou la lave (sauter par-dessus si
   * la cible est de l'autre côté), monter / descendre vers l'étage de la cible.
   */
  #navigate(world, target) {
    const { f } = this;
    const i = f.input;
    const T = world.terrain;
    const dir = Math.sign(i.move);
    if (dir && f.onGround) {
      // On regarde d'autant plus loin qu'on va vite (distance de freinage).
      const look = 22 + Math.abs(f.vx) * 0.14;
      if (!T.safePath(f.x, f.y, dir, look, 140)) {
        const across = T.floorBelow(f.x + dir * 120, f.y - 90);
        const wantsAcross = Math.sign(target.x - f.x) === dir && Math.abs(target.x - f.x) > 40;
        if (across && !across.hazard && across.y < f.y + 80 && wantsAcross) {
          i.jump = true;
          i.run = true;
        } else {
          i.move = 0;
          i.run = false;
        }
      }
    }
    const dy = target.y - f.y;
    if (f.onGround && target.onGround && Math.abs(target.x - f.x) < 110) {
      if (dy < -25 && Math.random() < 0.25) {
        i.jump = true;
        i.move = Math.sign(target.x - f.x) || i.move;
      } else if (dy > 25 && f.floor?.oneWay && Math.random() < 0.3) {
        i.drop = true;
      }
    }
  }

  /** IA utilitaire : note chaque option et en tire une. */
  #chooseAction(target, dist, mode, role) {
    const { f, ai } = this;
    const ms = f.moveset;
    const open = this.#vulnerable(target);
    const blocking = target.state === 'block' || target.state === 'blockstun';
    const airborne = !target.onGround;
    const options = [];
    const mood = this.#mood(target);

    for (const id of ms.ground) {
      const m = MOVES[id];
      if (!inRange(m, dist) || m.cost > f.energy) continue;
      let s = ai.aggression * (m.weight ?? 1);
      // On économise son souffle, et on presse un adversaire épuisé.
      s *= 0.4 + 0.6 * (f.energy / f.maxEnergy);
      if (target.tired || target.state === 'exhausted') s *= 1.5;
      if (open) s *= 1 + 3 * ai.punishSkill * Math.min(2, 0.12 / startup(m));
      // Adversaire à portée et prêt à frapper : on gagne l'échange avec un coup rapide.
      const contested = !open && !blocking && target.actionable && target.cooldown <= 0
        && dist <= Math.max(...target.moveset.ground.map((id) => MOVES[id].range[1]));
      if (contested) s *= Math.min(2, 0.11 / startup(m));
      // Coup lent : réservé aux ouvertures, ou pour briser une garde.
      const slow = startup(m) > 0.22;
      if (slow && !open && !blocking) s *= 0.35;
      if (blocking) s *= slow && m.guardDamage >= 40 ? 1.5 : 0.35;
      if (airborne) s *= m.reaction === 'launch' ? 1 + 3 * ai.antiAir : 0.4;
      if (mode === 'press') s *= 1.3;
      if (mode === 'defend') s *= open ? 1.2 : 0.6;
      if (role === 'retreat') s *= open ? 0.8 : 0.3;
      options.push({ id, s: s * mood });
    }

    // Enchaînements : préférés quand la cible est ouverte.
    if (options.length && !airborne) {
      const combos = ms.combos.filter((c) => inRange(MOVES[c.moves[0]], dist));
      if (combos.length) {
        const c = weightedPick(combos);
        options.push({ id: c.moves[0], combo: c.moves.slice(1), s: ai.comboSkill * ai.aggression * (open ? 2.5 : 1.2) });
      }
    }

    // Prise : bat la garde. Plus l'adversaire bloque, plus on saisit.
    const grab = ms.grab && MOVES[ms.grab];
    if (grab && inRange(grab, dist) && target.grabbable) {
      const s = ai.grabSkill * (blocking ? 3 : 0.5) * (1 + 3 * this.#blockRate(target) * ai.adaptSkill) * (open ? 1.3 : 1);
      options.push({ id: ms.grab, s });
    }

    if (!options.length) return null;
    // Patience : parfois, attendre l'erreur adverse vaut mieux qu'attaquer.
    const wait = ((1 - ai.aggression) * (mode === 'defend' ? 1.6 : 1) * (open ? 0.2 : 1) * (target.state === 'attack' ? 1.5 : 1)) / mood;
    options.push({ id: null, s: wait });
    const pick = weightedPick(options, (o) => o.s);
    return pick.id ? pick : null;
  }

  /**
   * Gestion de la fatigue : à l'abri (aucun ennemi proche), on se repose mains
   * sur les genoux ; menacé, on recule vers ses alliés en ne punissant que les
   * ouvertures évidentes.
   * @returns {boolean} true si la fatigue dicte l'action
   */
  #manageFatigue(world, enemies, target, dist, dir) {
    const { f } = this;
    const i = f.input;
    if (!f.tired) {
      i.rest = false;
      return false;
    }
    const nearest = Math.min(...enemies.map((e) => Math.abs(e.x - f.x) + Math.abs(e.y - f.y)));
    if (nearest > 150) {
      Object.assign(i, { rest: true, move: 0, run: false, attack: null });
      this.plan = null;
      return true;
    }
    i.rest = false;
    // Menacé : punir seulement une ouverture évidente avec un coup rapide.
    if (this.#vulnerable(target) && dist < 50) return false;
    const allies = world.alliesOf(f);
    const away = allies.length
      ? Math.sign(allies.reduce((sum, a) => sum + a.x, 0) / allies.length - f.x) || -dir
      : -dir;
    i.move = away === dir ? -dir : away;
    i.run = false;
    this.plan = null;
    this.#navigate(world, target);
    return true;
  }

  /**
   * Changer d'étage pour rejoindre la cible :
   *  - plus haut : se placer sous la plateforme (ou contre le bloc) et sauter,
   *    double saut si c'est trop haut ;
   *  - plus bas : se laisser tomber d'une plateforme, ou descendre du rebord.
   */
  #changeLevel(world, target) {
    const { f } = this;
    const i = f.input;
    const toTarget = Math.sign(target.x - f.x) || f.facing;
    this.plan = null;
    i.attack = null;

    if (target.y < f.y) {
      const floor = target.floor;
      if (!floor) { i.move = toTarget; return; }
      // Point de la plateforme le plus proche, un peu à l'intérieur.
      const spot = Math.min(Math.max(f.x, floor.x1 + 12), floor.x2 - 12);
      const dx = spot - f.x;
      const close = floor.oneWay ? Math.abs(dx) < 18 : Math.abs(dx) < 36;
      this.climbing = true;
      this.climbDir = Math.sign(dx) || toTarget;
      i.face = this.climbDir;
      if (close) {
        i.jump = true;
        i.move = this.climbDir * (floor.oneWay ? 0.4 : 1);
        i.run = false;
      } else {
        i.move = Math.sign(dx);
        i.run = Math.abs(dx) > 120;
      }
    } else if (f.floor?.oneWay) {
      // On ne se laisse tomber qu'au-dessus d'un sol sûr ; sinon on longe la plateforme.
      const T = world.terrain;
      const safeUnder = (x) => {
        const below = T.floorBelow(x, f.y + 2);
        return below && !below.hazard && x > below.x1 + 14 && x < below.x2 - 14;
      };
      if (safeUnder(f.x)) {
        i.drop = true;
        i.move = 0;
      } else {
        const ahead = f.x + toTarget * 20;
        i.move = ahead > f.floor.x1 + 6 && ahead < f.floor.x2 - 6 ? toTarget : -toTarget;
        i.run = false;
      }
    } else {
      // Descendre du rebord du côté de la cible.
      i.move = toTarget;
      i.run = false;
    }
    this.#navigate(world, target);
  }

  /** Attaque « à la relève » : le coup touche pile quand l'invulnérabilité s'arrête. */
  #wakeUp(target, dist, dir) {
    const { f, ai } = this;
    const i = f.input;
    const remaining = target.state === 'getup'
      ? F.getupTime - target.stateTime
      : F.knockdownTime - target.stateTime + F.getupTime;
    const best = f.moveset.ground.map((id) => MOVES[id])
      .filter((m) => inRange(m, dist)).sort((a, b) => startup(a) - startup(b))[0];

    if (best && remaining <= startup(best) + 0.03 && Math.random() < ai.punishSkill) {
      i.move = 0;
      i.attack = best.id;
      return;
    }
    // Se placer à bonne distance, sans marcher dessus.
    const want = ai.preferredRange;
    i.run = false;
    i.move = dist > want + 8 ? dir * 0.7 : dist < want - 10 ? -dir * 0.6 : 0;
    this.plan = null;
    this.#navigate(f.world, target);
  }

  /** Dos au mur avec un ennemi collé : on saute par-dessus. */
  #escapeCorner(world, target, dist, dir) {
    const { f, ai } = this;
    if (!world.terrain.walls) return false;
    const back = dir > 0 ? f.x - world.bounds.minX : world.bounds.maxX - f.x;
    if (back > 40 || dist > 60 || Math.random() > ai.cornerSkill * 0.35) return false;
    Object.assign(f.input, { jump: true, move: dir, run: true });
    this.plan = null;
    return true;
  }

  /** Contournement : rejoindre le côté demandé par l'équipe (prise en sandwich). */
  #flank(target, dist, dir) {
    const { f, ai } = this;
    const side = this.orders?.side;
    if (!side || Math.sign(f.x - target.x) === side || dist > 140 || dist < 25) return false;
    if (Math.random() > ai.teamwork * 0.3) return false;
    // On ne saute par-dessus que s'il y a un sol de l'autre côté.
    const beyond = this.f.world.terrain.floorBelow(target.x + dir * 40, target.y - 4);
    if (!beyond || beyond.hazard) return false;
    Object.assign(f.input, { jump: true, move: dir, run: true });
    this.plan = null;
    return true;
  }

  // ---- Déplacement ------------------------------------------------------------

  #move(world, enemies, target, dist, dir, mode, role) {
    const { f, ai } = this;
    const i = f.input;
    const near = ai.preferredRange;
    const plan = this.plan;
    const expired = !plan || this.clock >= plan.until;

    const crowd = enemies.filter((e) => Math.abs(e.x - f.x) < 70).length;
    const allies = world.alliesOf(f);
    const allyX = allies.length ? allies.reduce((s, a) => s + a.x, 0) / allies.length : f.x;

    const arrived = plan?.kind === 'approach' && dist <= plan.range;
    const tooFar = (plan?.kind === 'hold' || plan?.kind === 'retreat') && dist > near + 70;

    if (expired || arrived || tooFar) {
      // Distance visée : au contact, ou juste hors de portée adverse (jeu de distance).
      const enemyReach = Math.max(...target.moveset.ground.map((id) => MOVES[id].range[1]));
      const footsies = mode !== 'press' && Math.random() > ai.aggression * 0.8;
      const range = footsies ? enemyReach + 6 : near;
      let kind;
      // Encerclé ou blessé : on recule vers ses alliés.
      if (allies.length && (role === 'retreat' || role === 'support' || (crowd >= 2 && Math.random() < ai.teamwork))) kind = 'regroup';
      else if (allies.length && mode === 'defend' && Math.abs(allyX - f.x) > 130) kind = 'regroup';
      else if (dist > range + 10) kind = 'approach';
      else if (dist < range - 10) kind = Math.random() < 0.6 ? 'retreat' : 'hold';
      else kind = 'hold';
      const duration = { approach: rand(0.35, 0.7), retreat: rand(0.2, 0.4), hold: rand(0.2, 0.45), regroup: rand(0.4, 0.8) }[kind];
      this.plan = { kind, range, until: this.clock + duration, speed: rand(0.75, 1) };
    }

    const p = this.plan;
    switch (p.kind) {
      case 'approach':
        i.move = dir;
        if (dist > ai.runDistance) i.run = true;
        else if (dist < near + 40) i.run = false;
        break;
      case 'retreat':
        i.move = -dir * p.speed * 0.8;
        i.run = false;
        break;
      case 'regroup':
        i.move = Math.abs(allyX - f.x) > 30 ? Math.sign(allyX - f.x) : -dir * 0.6;
        i.run = Math.abs(allyX - f.x) > 120;
        break;
      default:
        i.move = 0;
        i.run = false;
    }
    this.#navigate(world, target);
  }
}
