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
 *     sortie de coin.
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
const OPEN_STATES = new Set(['land', 'guardbreak', 'hurt', 'jumpsquat', 'grabbreak', 'skid', 'dash']);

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

    this.#continueCombo();
    if (this.#reflexes(dt, enemies)) return;

    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = rand(0.05, 0.13);
    this.#decide(world, enemies, target, dist, dir);
  }

  #pickTarget(enemies) {
    const t = this.orders?.target;
    if (t && t.alive && enemies.includes(t)) return t;
    let best = enemies[0];
    for (const e of enemies) if (Math.abs(e.x - this.f.x) < Math.abs(best.x - this.f.x)) best = e;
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
    const ids = f.character.moveset.throws;
    const victim = f.stateData.victim;
    const enemiesOn = (side) => world.enemiesOf(f)
      .filter((e) => e !== victim && Math.sign(e.x - f.x) === side && Math.abs(e.x - f.x) < 180).length;
    const front = enemiesOn(f.facing);
    const back = enemiesOn(-f.facing);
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
    return { e, move: a.move, timeToHit: Math.max(0, (a.move.active[0] - e.attackProgress) * a.move.duration) };
  }

  /** @returns {boolean} true si un réflexe prend la main ce pas-ci */
  #reflexes(dt, enemies) {
    const { f, ai } = this;
    const i = f.input;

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
        if (act?.block) { this.blockTimer = rand(0.25, 0.5); this.blockDir = dir; }
        else if (act?.dash) { i.face = dir; i.dash = true; }
        else if (act?.jump) { i.jump = true; i.move = -dir; }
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

  #chooseDefense({ e, move, timeToHit }, delay) {
    const { f, ai } = this;
    const dist = Math.abs(e.x - f.x);
    // Couper l'attaque : un coup qui sort avant le sien.
    const counter = f.character.moveset.ground
      .map((id) => MOVES[id])
      .filter((m) => inRange(m, dist) && startup(m) + delay < timeToHit)
      .sort((a, b) => startup(a) - startup(b))[0];

    const r = Math.random();
    if (counter && r < ai.counterSkill) return { attack: counter.id };
    if (move.grab) {
      if (r < ai.dodgeSkill + ai.blockSkill * 0.5) return Math.random() < 0.5 ? { dash: 1 } : { jump: 1 };
      return null;
    }
    if (r < ai.blockSkill) return { block: 1 };
    if (r < ai.blockSkill + ai.dodgeSkill) return Math.random() < 0.6 ? { dash: 1 } : { jump: 1 };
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
    const ms = f.character.moveset;
    const mode = this.orders?.mode ?? 'balanced';
    const role = this.orders?.role ?? 'fight';

    // En l'air : coup aérien en arrivant sur la cible.
    if (!f.onGround) {
      if (f.state === 'air' && dist < 58 && f.vy > -200 && Math.random() < 0.8) i.attack = pickOne(ms.air);
      i.move = dir;
      return;
    }
    if (!f.actionable) return;

    // Cible au sol : on se place pour frapper pile à la relève.
    if (target.state === 'knockdown' || target.state === 'getup') return this.#wakeUp(target, dist, dir);
    if (target.invuln || target.state === 'grabbed') return this.#move(world, enemies, target, dist, dir, mode, role);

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

  /** IA utilitaire : note chaque option et en tire une. */
  #chooseAction(target, dist, mode, role) {
    const { f, ai } = this;
    const ms = f.character.moveset;
    const open = this.#vulnerable(target);
    const blocking = target.state === 'block' || target.state === 'blockstun';
    const airborne = !target.onGround;
    const options = [];

    for (const id of ms.ground) {
      const m = MOVES[id];
      if (!inRange(m, dist)) continue;
      let s = ai.aggression * (m.weight ?? 1);
      if (open) s *= 1 + 3 * ai.punishSkill * Math.min(2, 0.12 / startup(m));
      if (blocking) s *= 0.35;
      if (airborne) s *= m.reaction === 'launch' ? 1 + 3 * ai.antiAir : 0.4;
      if (mode === 'press') s *= 1.3;
      if (mode === 'defend') s *= open ? 1.2 : 0.6;
      if (role === 'retreat') s *= open ? 0.8 : 0.3;
      options.push({ id, s });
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
    const wait = (1 - ai.aggression) * (mode === 'defend' ? 1.6 : 1) * (open ? 0.2 : 1) * (target.state === 'attack' ? 1.5 : 1);
    options.push({ id: null, s: wait });
    const pick = weightedPick(options, (o) => o.s);
    return pick.id ? pick : null;
  }

  /** Attaque « à la relève » : le coup touche pile quand l'invulnérabilité s'arrête. */
  #wakeUp(target, dist, dir) {
    const { f, ai } = this;
    const i = f.input;
    const remaining = target.state === 'getup'
      ? F.getupTime - target.stateTime
      : F.knockdownTime - target.stateTime + F.getupTime;
    const best = f.character.moveset.ground.map((id) => MOVES[id])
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
  }

  /** Dos au mur avec un ennemi collé : on saute par-dessus. */
  #escapeCorner(world, target, dist, dir) {
    const { f, ai } = this;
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
      const enemyReach = Math.max(...target.character.moveset.ground.map((id) => MOVES[id].range[1]));
      const footsies = mode !== 'press' && Math.random() > ai.aggression * 0.8;
      const range = footsies ? enemyReach + 6 : near;
      let kind;
      // Encerclé ou blessé : on recule vers ses alliés.
      if (allies.length && (role === 'retreat' || (crowd >= 2 && Math.random() < ai.teamwork))) kind = 'regroup';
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
  }
}
