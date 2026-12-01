/**
 * Un combattant : physique (point de contact au sol), état courant,
 * animation, santé/garde, armes, réception des coups, ragdoll à la mort.
 *
 * Le Fighter ne prend aucune décision : il exécute `input`
 * (rempli par l'IA, ou demain par un joueur).
 *
 * Exorcistes (personnages avec `cursed`) : une réserve d'énergie occulte
 * alimente leurs techniques (js/sorcery/) et, pour Gojo, l'Infini qui arrête
 * les coups avant le contact.
 */
import { CONFIG } from '../config.js';
import { rand, approach, clamp } from '../core/math.js';
import { Animator } from '../anim/Animator.js';
import { FootIK } from '../anim/FootIK.js';
import { HandIK } from '../anim/HandIK.js';
import { MOVES } from '../combat/moves/index.js';
import { armedCharacter } from '../items/registry.js';
import { computeSkeleton, JOINTS } from './skeleton.js';
import { Ragdoll } from './Ragdoll.js';
import { STATES } from './states.js';
import { TECHNIQUES } from '../sorcery/techniques.js';

const F = CONFIG.fighter;
const EN = CONFIG.energy;
const BR = CONFIG.breath;
const G = CONFIG.world.gravity;
const TRAIL_LEN = 4;
const TRAIL_STEP = 1 / 60;
const SLASH_LEN = 9;

let nextId = 1;

/** États dans lesquels l'Infini ne protège plus (projeté, à terre, saisi…). */
const INFINITY_OFF = new Set(['dead', 'launched', 'knockdown', 'getup', 'grabbed', 'held', 'exhausted', 'guardbreak', 'wallsplat']);

export class Fighter {
  constructor(character, x, y, facing, world) {
    this.id = nextId++;
    this.character = character;
    this.team = character;
    this.world = world;
    this.fx = world.effects;

    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.lastFacing = facing;
    this.onGround = false;
    this.floor = null;
    this.airJumps = world.map.physics.airJumps;
    this.dropTimer = 0;
    this.flipT = 0;
    this.burnT = 0;

    // Légère variation pour que deux clones ne soient pas identiques.
    const s = character.stats;
    this.stats = { ...s, walkSpeed: s.walkSpeed * rand(0.95, 1.05), runSpeed: s.runSpeed * rand(0.95, 1.05) };
    this.maxHealth = s.health;
    this.health = s.health;
    this.maxEnergy = s.energy;
    this.energy = s.energy;
    this.tired = false;
    this.exertion = 0; // effort récent (0..1) : accélère la respiration
    this.lastSpend = -10;
    this.clock = 0;
    this.breath = rand(0, Math.PI * 2);
    this.lookAt = null; // cible regardée (la tête suit)
    this.expression = { lean: 0, guard: 0 }; // posture due aux émotions (peur, colère…)
    this.lastHitBy = null; // dernier combattant qui nous a touchés (pour attribuer un KO)
    this.lookHead = 0;
    this.calm = true; // aucun danger proche : gestes de repos possibles
    this.fidgetAt = rand(2, 5);
    this.ledgeCooldown = 0;
    // Réflexe de roulade à la réception (selon l'habileté de l'IA).
    this.techChance = character.ai.techSkill * 0.9;
    this.sweatClock = 0;

    // Énergie occulte : techniques et Infini.
    const cursed = character.cursed;
    this.maxCe = cursed?.energy ?? 0;
    this.ce = this.maxCe;
    this.ceSpent = -10;
    this.cooldowns = {}; // technique → temps de recharge restant
    this.burnout = 0; // technique « grillée » (après un territoire) : ni sorts ni Infini
    this.stunT = 0; // étourdi par la Sphère de l'espace infini
    this.casting = null; // technique en cours de lancement
    this.eyesT = 0; // Gojo : bandeau retiré, les Six Yeux visibles
    this.infinityT = 0; // l'Infini vient d'arrêter un coup (effet visuel)
    // Sukuna : la roue de Mahoraga tourne d'un cran à chaque coup arrêté par l'Infini ;
    // après un tour complet, il s'est adapté et ses coups le traversent.
    this.adapt = 0;
    this.adapted = false;
    this.wheelAngle = 0;
    // Naoya : une victime qui ne suit pas les 24 images/s reste figée dans une image.
    this.frameT = 0;
    this.frameImmune = 0;
    this.speedT = 0; // Naoya : accéléré après une Projection

    this.input = {
      move: 0, run: false, face: 0, jump: false, attack: null, block: false, dash: false,
      tech: false, throwId: null, drop: false, pickup: false, throwWeapon: false, rest: false, emote: null,
      technique: null, techTarget: null,
    };
    this.grabber = null;
    this.thrower = null; // lanceur, tant que le corps projeté peut percuter quelqu'un
    this.bowled = new Set();
    this.weapon = null;
    this.weaponUses = 0;
    this.slashTrail = [];
    this.anim = new Animator(character);
    this.ik = new FootIK();
    this.handIK = new HandIK();
    this.additive = { lean: 0, head: 0, lift: 0, aFu: 0, aBu: 0 };
    this.accelLean = 0;
    this.lastVx = 0;
    this.phase = 0;
    this.attack = null;
    this.cooldown = 0;
    this.hitstop = 0;
    this.jitter = 0;
    this.flash = 0;
    this.spin = 0;
    this.spinRate = 0;
    this.lieSide = 'back';
    this.cheering = false;
    this.ragdoll = null;
    this.trail = [];
    this.trailClock = 0;

    this.state = 'air';
    this.stateTime = 0;
    this.stateData = {};
    STATES.air.enter(this, {});
    this.skeleton = computeSkeleton(this, this.anim.update(0, 0), facing, character.body);
    this.prevSkeleton = this.skeleton;
  }

  // ---- Lecture d'état ------------------------------------------------------

  get alive() { return this.state !== 'dead'; }
  get held() { return this.state === 'held' || !!this.ragdoll?.pinned; }
  get actionable() { return !!STATES[this.state].actionable; }
  get invuln() {
    const v = STATES[this.state].invuln;
    return typeof v === 'function' ? v(this) : !!v;
  }
  /** Coups disponibles : ceux de l'arme tenue, sinon ceux du personnage. */
  get moveset() { return this.weapon?.moveset ?? this.character.moveset; }
  /** Debout et au sol (pour la séparation des corps). */
  get standing() {
    return this.alive && this.onGround && !['knockdown', 'getup', 'grabbed'].includes(this.state);
  }
  /** Peut être saisi : debout, au sol, pas en train de frapper. */
  get grabbable() {
    if (!this.alive || !this.onGround || this.invuln || this.held) return false;
    if (this.state === 'cast' && this.casting?.tech.armor) return false;
    if (this.state === 'attack') return !this.isAttackActive;
    return ['idle', 'move', 'block', 'blockstun', 'land', 'skid', 'hurt', 'guardbreak', 'jumpsquat', 'pickup', 'cast'].includes(this.state);
  }
  /** L'Infini est actif : les coups s'arrêtent avant de toucher. */
  get infinityUp() {
    if (!this.character.cursed?.infinity || this.ce < 1 || this.burnout > 0 || this.stunT > 0) return false;
    return !INFINITY_OFF.has(this.state);
  }
  get attackProgress() { return this.attack ? this.attack.time / this.attack.move.duration : 0; }
  get isAttackActive() {
    const p = this.attackProgress;
    return !!this.attack && p >= this.attack.move.active[0] && p <= this.attack.move.active[1];
  }

  // ---- Outils pour les états ----------------------------------------------

  change(state, data = {}) {
    STATES[this.state].exit?.(this, state);
    this.state = state;
    this.stateTime = 0;
    this.stateData = data;
    STATES[state].enter?.(this, data);
  }

  /** Frottement, réduit sur un sol glissant. */
  friction(dt, k) {
    const grip = this.onGround && this.floor ? this.floor.friction : 1;
    this.vx *= Math.exp(-k * grip * dt);
  }

  accelerate(target, accel, dt) {
    const grip = this.onGround && this.floor ? Math.max(0.3, this.floor.friction) : 1;
    this.vx = approach(this.vx, target, accel * grip * dt);
  }

  turnToInput() { if (this.input.face) this.facing = this.input.face; }

  /** Oriente sans animation de demi-tour (placement initial). */
  setFacing(dir) {
    this.facing = this.lastFacing = dir;
  }

  advancePhase(dt, stride, footsteps) {
    const prev = this.phase;
    this.phase += (this.vx * this.facing * dt) / stride;
    if (footsteps && Math.floor(prev * 2) !== Math.floor(this.phase * 2)) {
      this.fx.dust(this.x, this.y, 2, -this.facing, 0.7);
    }
  }

  /** Dépense d'énergie (coups, course, sauts…). */
  spend(amount) {
    if (amount <= 0) return;
    this.energy = Math.max(0, this.energy - amount);
    this.lastSpend = this.clock;
    this.exertion = Math.min(1, this.exertion + amount / 40);
  }

  /** Facteur de vitesse dû à la fatigue (déplacements, coups). */
  get vigor() { return (this.tired ? EN.tiredSpeed : 1) * (this.speedT > 0 ? 1.35 : 1); }

  tryAttack(id, chain = false) {
    const move = MOVES[id];
    if (!move || move.air === this.onGround) return false;
    if (this.energy < 2) return false; // à bout de souffle : plus la force de frapper
    if (move.weapon && move.weapon !== this.weapon?.id) return false;
    if (!chain && this.cooldown > 0) return false;
    this.cooldown = 0.08;
    this.change('attack', { move, chain });
    return true;
  }

  /** Se laisser tomber d'une plateforme traversable. */
  dropThrough() {
    if (!this.onGround || !this.floor?.oneWay) return false;
    this.dropTimer = 0.25;
    this.onGround = false;
    this.y += 1;
    this.change('air');
    return true;
  }

  /** Double saut avec salto avant. */
  airJump() {
    if (this.airJumps <= 0) return false;
    this.airJumps--;
    this.spend(EN.airJumpCost);
    this.vy = -this.stats.jumpPower * 0.85 * (this.tired ? EN.tiredJump : 1);
    this.vx += this.input.move * 60;
    this.flipT = 0.0001;
    this.world.sfx('jump', this.x);
    this.anim.play('jump_rise', { restart: true });
    this.fx.ring(this.x, this.y + 2, 'rgba(255,255,255,0.8)', 14);
    this.fx.dust(this.x, this.y, 4, 0, 0.7);
    return true;
  }

  // ---- Techniques occultes ----------------------------------------------------

  /** Technique prête : connue, assez d'énergie occulte, rechargée, pas grillée. */
  canCast(id) {
    const tech = TECHNIQUES[id];
    if (!tech || !this.character.techniques?.includes(id)) return false;
    if (this.burnout > 0 || this.stunT > 0 || (this.cooldowns[id] ?? 0) > 0 || this.ce < tech.cost) return false;
    return !tech.ground || this.onGround;
  }

  tryTechnique(id, target) {
    if (!this.canCast(id)) return false;
    const tech = TECHNIQUES[id];
    if (tech.canUse && !tech.canUse(this, target, this.world)) return false;
    this.ce -= tech.cost;
    this.ceSpent = this.clock;
    this.cooldowns[id] = tech.cooldown;
    if (tech.instant) {
      tech.fire(this, target, this.world, {});
      return true;
    }
    this.change('cast', { tech, target });
    return true;
  }

  /**
   * L'Infini arrête-t-il ce coup ? Chaque coup arrêté coûte de l'énergie occulte,
   * et fait tourner la roue d'adaptation de qui sait s'adapter (Sukuna).
   */
  repel(move, source = null) {
    if (move.pierce || source?.adapted || !this.infinityUp) return false;
    this.ce = Math.max(0, this.ce - Math.max(2, (move.damage ?? 0) * this.character.cursed.infinityCost));
    this.ceSpent = this.clock;
    this.infinityT = 0.35;
    if (source?.character?.cursed?.adapts) source.adaptStep();
    return true;
  }

  /** Un cran de plus sur la roue de Mahoraga ; au huitième, l'Infini ne l'arrête plus. */
  adaptStep() {
    if (this.adapted) return;
    this.adapt++;
    const head = this.skeleton.head;
    this.fx.ring(head.x, head.y - 16, '#f0dfa0', 12);
    if (this.adapt < 8) return this.world.sfx('wheel', this.x);
    this.world.sfx('adapted', this.x);
    this.adapted = true;
    this.fx.ring(head.x, head.y - 16, '#ffffff', 36);
    this.fx.flash = Math.max(this.fx.flash, 0.2);
    this.fx.callout('適応', { sub: 'ADAPTATION : L’INFINI NE L’ARRÊTE PLUS', x: this.x, y: head.y - 30, color: '#f0dfa0', life: 1.8, key: this.id });
  }

  /**
   * Figé dans une image (Projection de Naoya) : plus rien ne bouge pendant `time`.
   * Ensuite, un temps d'immunité évite de rester bloqué indéfiniment.
   */
  freezeFrame(time) {
    if (!this.alive || this.frameImmune > 0 || this.infinityUp || this.held) return false;
    this.frameT = time;
    this.frameImmune = time + 2.5;
    this.stunT = Math.max(this.stunT, time);
    this.fx.ring(this.skeleton.head.x, this.skeleton.head.y, '#f5e6b0', 16);
    this.world.sfx('freeze', this.x);
    return true;
  }

  /**
   * Éclair noir : rarement, un coup à mains nues parfaitement synchronisé, bien plus puissant.
   * Naoya : frapper une cible figée brise l'image (coup renforcé).
   */
  empower(move, target = null) {
    if (target?.frameT > 0 && this.character.cursed?.frames && !move.grab) {
      return {
        ...move,
        damage: move.damage * 1.8,
        knockback: { x: move.knockback.x * 1.5 + 120, y: move.knockback.y * 1.3 + 160 },
        reaction: 'launch',
        hitstop: Math.max(move.hitstop, 0.12),
        shake: 8,
      };
    }
    const chance = this.character.cursed?.blackFlash ?? 0;
    if (!chance || move.weapon || move.grab || Math.random() >= chance) return move;
    return {
      ...move,
      damage: move.damage * 2.5,
      guardDamage: move.guardDamage * 2,
      knockback: { x: move.knockback.x * 1.5 + 150, y: move.knockback.y * 1.3 + 200 },
      reaction: 'launch',
      hitstop: 0.2,
      shake: 12,
      blackFlash: true,
    };
  }

  // ---- Armes ----------------------------------------------------------------

  equip(weapon, uses) {
    this.weapon = weapon;
    this.weaponUses = uses;
    this.anim.setCharacter(armedCharacter(this.character, weapon));
    this.world.sfx('pickup', this.x);
    this.fx.sparks(this.skeleton.handF.x, this.skeleton.handF.y, weapon.trail, 8, 120);
  }

  unequip() {
    this.weapon = null;
    this.slashTrail = [];
    this.anim.setCharacter(this.character);
  }

  /** Lâche l'arme : elle vole avec la vitesse donnée. */
  dropWeapon(vx, vy, spin = 10) {
    if (!this.weapon) return null;
    const hand = this.skeleton.handF;
    const item = this.world.spawnItem(this.weapon.id, hand.x, hand.y, { vx, vy, spin, uses: this.weaponUses });
    this.unequip();
    return item;
  }

  /** Lance l'arme vers l'avant : devient un projectile. */
  throwWeapon() {
    if (!this.weapon) return;
    const hand = this.skeleton.handF;
    this.world.spawnItem(this.weapon.id, hand.x, hand.y - 4, {
      vx: this.facing * 720, vy: -110, spin: this.facing * 24, uses: this.weaponUses, thrower: this,
    });
    this.unequip();
  }

  /** Un coup porté avec l'arme l'use ; à zéro, elle se brise. */
  wearWeapon() {
    if (!this.weapon || --this.weaponUses > 0) return;
    const sk = this.skeleton;
    this.fx.shatter(sk.wTip ?? sk.handF, this.weapon.colors.blade);
    this.world.sfx('break', this.x);
    this.unequip();
  }

  // ---- Événements extérieurs ----------------------------------------------

  /** Multiplicateur d'éjection de la carte (plus on est blessé, plus on vole loin). */
  #knockScale() {
    const { knockback, percent } = this.world.map.physics;
    // Courbe progressive : les premiers coups éjectent peu, un combattant à bout de forces vole loin.
    return knockback * (percent ? 1 + (1 - this.health / this.maxHealth) ** 1.6 * 1.5 : 1);
  }

  /**
   * @param attacker combattant, ou source d'une technique { facing, x, stats, owner }
   * @param move coup ; options des techniques : unblockable, pierce (traverse l'Infini),
   *             nostun (dégâts sans interrompre), scaleHp (part de la vie max), burn (s)
   * @returns {'hit'|'block'|'guardbreak'|'ko'|'infinity'|null}
   */
  receiveHit(attacker, move) {
    if (!this.alive || this.invuln) return null;
    const source = attacker.owner ?? attacker;
    if (this.repel(move, source)) return 'infinity';
    const dir = attacker.facing;
    const facingAttacker = Math.sign(attacker.x - this.x) !== -this.facing;
    const k = (1 / this.stats.weight) * (attacker.weapon?.weight ?? 1);
    const force = move.damage / 10;

    if (!move.unblockable && (this.state === 'block' || this.state === 'blockstun') && facingAttacker) {
      // Parer coûte de l'énergie ; sans énergie, la garde cède.
      const cost = move.guardDamage * attacker.stats.power * EN.blockFactor;
      this.health = Math.max(1, this.health - move.damage * 0.1);
      this.vx = dir * move.knockback.x * 0.45 * k;
      this.hitstop = move.hitstop * 0.8;
      if (this.energy < cost) {
        this.spend(this.energy);
        this.change('guardbreak');
        return 'guardbreak';
      }
      this.spend(cost);
      this.change('blockstun', { time: move.blockstun });
      return 'block';
    }

    if (source.id) this.lastHitBy = source;
    let damage = ((move.damage * attacker.stats.power) / this.stats.defense) * rand(0.9, 1.1);
    // Découpage : la coupe s'ajuste à la résistance de la cible.
    if (move.scaleHp) damage += this.maxHealth * move.scaleHp;
    this.health = Math.max(0, this.health - damage);
    this.flash = 0.1;
    if (move.burn) this.burnT = Math.max(this.burnT, move.burn);
    // Un vrai coup brise l'image dans laquelle on était figé.
    if (this.frameT > 0 && !move.nostun) {
      this.frameT = 0;
      this.stunT = 0;
      this.fx.shatter(this.skeleton.hip, '#f5e6b0');
    }
    // Entailles continues (territoire) : la vie fond, mais on reste maître de ses gestes.
    // Une incantation « blindée » (territoire, Tranchant du monde) va aussi à son terme.
    const armored = this.state === 'cast' && this.casting?.tech.armor;
    if ((move.nostun || armored) && this.health > 0) {
      this.anim.impulse('lean', -2);
      this.anim.impulse('head', -5);
      return 'hit';
    }
    this.hitstop = move.hitstop;
    this.jitter = move.hitstop;
    const scale = k * this.#knockScale();
    const kbx = move.knockback.x * scale;
    const kby = move.knockback.y * scale;
    this.vx = dir * kbx;

    if (this.health <= 0) {
      this.vx *= 1.4;
      this.vy = -Math.max(kby, 250) * 1.2;
      this.die();
      return 'ko';
    }

    if (move.reaction !== 'hurt') {
      this.vy = -kby;
      this.onGround = false;
      if (this.weapon && Math.random() < this.weapon.dropChance) this.dropWeapon(this.vx * 0.4, -320, 14);
      // Frappé de face : bascule en arrière (rotation négative), de dos : en avant.
      const back = this.facing === -dir ? -1 : 1;
      const rate = move.reaction === 'knockdown' ? 9 : 6 + kbx / 60;
      this.change('launched', { spinRate: back * rate, force });
    } else if (!this.onGround || kby > F.airborneKnock) {
      this.vy = -kby;
      this.onGround = false;
      this.change('hurtair', { force });
    } else if (kbx > F.slideKnock) {
      this.change('slide');
    } else {
      this.change('hurt', { time: move.hitstun, height: move.height, back: !facingAttacker, force });
    }
    return 'hit';
  }

  /** Brûlure (lave) : dégâts, projeté en l'air en flammes. */
  burn(damage) {
    if (!this.alive || this.burnT > 0 || this.state === 'held') return false;
    this.health = Math.max(0, this.health - damage);
    this.burnT = 0.9;
    this.flash = 0.15;
    this.vx = rand(-160, 160);
    this.vy = -760;
    this.onGround = false;
    this.fx.fire(this.x, this.y - 10, 26);
    this.world.sfx('sizzle', this.x);
    this.fx.addShake(5);
    if (this.health <= 0) { this.die(); return 'ko'; }
    this.change('launched', { spinRate: rand(-8, 8), force: 1.5 });
    return 'hit';
  }

  // ---- Prises -----------------------------------------------------------------

  receiveGrab(grabber) {
    if (!this.grabbable) return false;
    this.grabber = grabber;
    this.onGround = false;
    this.setFacing(-grabber.facing);
    this.change('grabbed');
    return true;
  }

  /** Porte la victime entre ses mains (appelé à chaque pas par le lanceur). */
  carry(victim, spin) {
    const sk = this.skeleton;
    const body = victim.character.body;
    const hipH = (body.thigh + body.shin) * 0.97;
    victim.x = (sk.handF.x + sk.handB.x) / 2 + this.facing * 4;
    victim.y = Math.min((sk.handF.y + sk.handB.y) / 2 + hipH, this.y);
    victim.vx = this.vx;
    victim.vy = 0;
    // La rotation est exprimée dans le repère de la victime, qui fait face au lanceur.
    victim.spin = spin;
  }

  /** Lâché par une projection. */
  thrownBy(thrower, thr) {
    this.grabber = null;
    this.lastHitBy = thrower;
    const scale = this.#knockScale();
    this.vx = thrower.facing * thr.velocity.x * scale;
    this.vy = -thr.velocity.y * scale;
    this.onGround = false;
    this.health = Math.max(0, this.health - ((thr.damage * thrower.stats.power) / this.stats.defense));
    this.flash = 0.1;
    this.thrower = thrower;
    this.bowled.clear();
    this.fx.addShake(thr.shake * 0.5);
    if (this.health <= 0) return this.die();
    this.change('launched', { spinRate: thr.spinRate, force: 1.2 });
  }

  /** Relâché sans projection (prise interrompue). */
  dropVictim(victim) {
    if (!victim || victim.state !== 'grabbed' || victim.grabber !== this) return;
    victim.grabber = null;
    victim.onGround = false;
    victim.change('air');
  }

  /** Dégagement : les deux combattants sont repoussés. */
  breakGrab() {
    const g = this.grabber;
    this.grabber = null;
    const dir = Math.sign(this.x - g.x) || -g.facing;
    this.change('grabbreak', { dir });
    g.change('grabbreak', { dir: -dir });
    this.fx.ring((this.x + g.x) / 2, this.y - 30, '#ffffff', 16);
  }

  die() {
    if (this.weapon) this.dropWeapon(this.vx * 0.5, this.vy * 0.5 - 120, 12);
    this.ragdoll = new Ragdoll(this.skeleton, this.prevSkeleton, this.vx, this.vy);
    this.change('dead');
  }

  grab() {
    this.vx = this.vy = 0;
    this.spin = this.spinRate = 0;
    this.hitstop = 0;
    this.change('held');
  }

  release(vx, vy) {
    this.vx = vx;
    this.vy = vy;
    this.onGround = false;
    if (Math.hypot(vx, vy) > CONFIG.input.throwTumbleSpeed) {
      this.change('launched', { spinRate: (vx / 80) * this.facing });
    } else {
      this.change('air');
    }
  }

  // ---- Simulation ----------------------------------------------------------

  update(dt) {
    const { terrain, bounds } = this.world;
    this.prevSkeleton = this.skeleton;
    this.flash = Math.max(0, this.flash - dt);
    this.jitter = Math.max(0, this.jitter - dt);
    if (this.burnT > 0) {
      this.burnT -= dt;
      if (Math.random() < 0.5) this.fx.fire(this.skeleton.hip.x, this.skeleton.hip.y, 1);
    }

    if (this.state === 'dead') {
      if (terrain.isOut(this.skeleton.hip.x, this.skeleton.hip.y)) return;
      this.ragdoll.update(terrain, bounds);
      this.skeleton = this.ragdoll.toSkeleton();
      this.#recordTrail(dt, false);
      return;
    }
    // Figé dans une image : rien ne bouge, pas même l'animation.
    if (this.frameT > 0) {
      this.frameT -= dt;
      this.stunT = Math.max(0, this.stunT - dt);
      this.frameImmune -= dt;
      return;
    }
    // Hitstop : tout est figé un court instant à l'impact.
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    this.stateTime += dt;
    this.cooldown -= dt;
    this.dropTimer -= dt;
    this.clock += dt;
    this.stunT = Math.max(0, this.stunT - dt);
    this.frameImmune -= dt;
    this.speedT -= dt;
    this.eyesT = Math.max(0, this.eyesT - dt);
    this.infinityT = Math.max(0, this.infinityT - dt);
    if (this.adapt) this.wheelAngle += ((this.adapt * Math.PI) / 4 - this.wheelAngle) * Math.min(1, dt * 6);
    this.#updateEnergy(dt);

    this.ledgeCooldown -= dt;
    if (STATES[this.state].noPhysics) {
      STATES[this.state].update(this, dt);
    } else {
      STATES[this.state].update(this, dt);
      this.#physics(dt, terrain, bounds);
      // Sorti d'un rebord en marchant : on tombe.
      if (!this.onGround && STATES[this.state].groundOnly) this.change('air');
      this.#tryLedge(terrain, bounds);
    }

    // Demi-tour : la pose est mise en miroir puis l'inertie fait tourner le corps.
    if (this.facing !== this.lastFacing) {
      this.lastFacing = this.facing;
      this.anim.flip();
      this.spin = -this.spin;
    }
    this.#updateSpin(dt);

    const st = STATES[this.state];
    const body = this.character.body;
    this.#updateAccelLean(dt, !!st.leanWithSpeed);
    this.#updateLife(dt, st);
    const pose = this.anim.update(dt, this.phase, this.additive);
    const hanging = this.state === 'ledge' || this.state === 'ledgeclimb';
    const floorY = this.onGround ? this.y : hanging ? Infinity : (terrain.floorBelow(this.x, this.y - 30)?.y ?? Infinity);
    this.skeleton = computeSkeleton(this, pose, this.facing, body, this.spin, floorY, this.weapon);
    this.handIK.apply(this.skeleton, dt, this.weapon, !!st.twoHands, body);
    // La jambe qui donne un coup de pied ou de genou reste libre.
    const striker = this.attack?.move.striker ?? '';
    const freeLeg = /^(foot|knee)[FB]$/.test(striker) ? striker.slice(-1) : null;
    this.ik.apply(this.skeleton, dt, this.onGround && !!st.plant, this.y, body, this.facing, freeLeg);
    this.#recordTrail(dt, this.#isFast());
    this.#recordSlash();
  }

  /** Salto du double saut, et retour progressif à l'endroit hors des vrilles. */
  #updateSpin(dt) {
    if (this.flipT > 0) {
      this.flipT += dt;
      const t = Math.min(1, this.flipT / 0.42);
      this.spin = (1 - (1 - t) ** 3) * Math.PI * 2;
      if (t >= 1 || this.onGround) { this.flipT = 0; this.spin = 0; }
      return;
    }
    if (!['launched', 'knockdown', 'getup', 'grabbed', 'held', 'techroll'].includes(this.state) && this.spin) {
      this.spin *= Math.exp(-18 * dt);
      if (Math.abs(this.spin) < 0.01) this.spin = 0;
    }
  }

  /** Récupération, fatigue (avec hystérésis), épuisement. */
  #updateEnergy(dt) {
    const st = this.state;
    if (this.clock - this.lastSpend > EN.regenDelay) {
      const rate = st === 'rest' ? EN.regenRest
        : st === 'idle' || st === 'block' || st === 'recover' ? EN.regenIdle
          : st === 'move' && !this.input.run ? EN.regenWalk : EN.regenOther;
      this.energy = Math.min(this.maxEnergy, this.energy + rate * dt);
    }
    // Énergie occulte : se recharge lentement, une fois l'effort passé.
    if (this.maxCe) {
      this.burnout = Math.max(0, this.burnout - dt);
      for (const id in this.cooldowns) this.cooldowns[id] -= dt;
      if (this.clock - this.ceSpent > 1) this.ce = Math.min(this.maxCe, this.ce + this.character.cursed.regen * dt);
    }
    const ratio = this.energy / this.maxEnergy;
    if (!this.tired && ratio < EN.tiredBelow) this.tired = true;
    else if (this.tired && ratio > EN.recoveredAbove) this.tired = false;
    this.exertion *= Math.exp(-0.5 * dt);
    // Plus rien dans le réservoir : on titube un instant.
    if (this.energy <= 0 && this.actionable && this.onGround) this.change('exhausted');
  }

  /**
   * Couche « vivante » ajoutée à toutes les poses :
   *  - respiration (plus rapide et ample avec l'effort et la fatigue) ;
   *  - la tête suit la cible regardée ;
   *  - posture voûtée et sueur quand on est fatigué.
   */
  #updateLife(dt, st) {
    const a = this.additive;
    const effort = Math.min(1, Math.max(this.exertion, 1 - this.energy / this.maxEnergy));
    const rate = BR.calmRate + (BR.maxRate - BR.calmRate) * effort;
    this.breath += Math.PI * 2 * rate * dt;
    const calmState = st.plant && this.state !== 'attack';
    const amp = (BR.calmAmp + (BR.maxAmp - BR.calmAmp) * effort) * (calmState ? 1 : this.state === 'move' ? 0.6 : 0.3);
    const b = Math.sin(this.breath);
    // Petit nuage de souffle à chaque expiration quand on halète.
    const exhale = this.breathSign > 0 && b <= 0;
    this.breathSign = b;
    if (exhale && (this.tired || this.state === 'rest') && this.alive) {
      const head = this.skeleton.head;
      const cold = this.world.map.id === 'ice';
      this.fx.puff(head.x + this.facing * 6, head.y + 2, this.facing, cold ? 0.45 : 0.14);
    }
    // Posture émotionnelle, seulement dans les états calmes (pas pendant un coup).
    const ex = calmState || this.state === 'move' ? this.expression : { lean: 0, guard: 0 };
    a.lean += b * amp * 0.7 + (this.tired && this.state === 'move' ? 0.15 : 0) + ex.lean;
    a.lift = b * amp * 12;
    a.aFu = b * amp * 0.6 + ex.guard;
    a.aBu = b * amp * 0.6 + ex.guard;

    // Regard : la tête se lève ou se baisse vers la cible.
    let look = 0;
    if (this.lookAt?.alive && this.lookAt.skeleton) {
      const dy = this.lookAt.skeleton.head.y - this.skeleton.head.y;
      look = clamp(dy / 150, -0.35, 0.35) * (this.state === 'attack' ? 0.5 : 1);
    }
    this.lookHead += (look - this.lookHead) * Math.min(1, dt * 5);
    a.head = this.lookHead + Math.sin(this.breath - 0.6) * amp * 0.6;

    if (this.tired && (this.sweatClock -= dt) <= 0) {
      this.sweatClock = rand(0.3, 0.7);
      const head = this.skeleton.head;
      this.fx.sweat(head.x - this.facing * 4, head.y - 4, -this.facing);
    }
  }

  /** Le buste se penche quand on accélère, se redresse quand on freine. */
  #updateAccelLean(dt, active) {
    const ax = (this.vx - this.lastVx) / dt;
    this.lastVx = this.vx;
    const target = active ? clamp(ax * this.facing * 0.00012, -0.3, 0.3) : 0;
    this.accelLean += (target - this.accelLean) * Math.min(1, dt * 8);
    this.additive.lean = this.accelLean; // les autres couches s'y ajoutent ensuite
  }

  #physics(dt, terrain, bounds) {
    const prevX = this.x;
    const prevY = this.y;
    this.vy += G * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.onGround) {
      // On suit le sol tant qu'il existe sous les pieds.
      const floor = terrain.floorAt(this.x, prevY, 3);
      if (floor && !(this.dropTimer > 0 && floor.oneWay)) {
        this.y = floor.y;
        this.vy = 0;
        this.floor = floor;
      } else if (STATES[this.state].edgeStop && this.dropTimer <= 0) {
        // Au bord du vide : on s'arrête net au lieu de glisser dedans.
        this.x = prevX;
        this.y = prevY;
        this.vx = 0;
        this.vy = 0;
      } else {
        this.onGround = false;
        this.floor = null;
      }
    } else if (this.vy >= 0) {
      const floor = terrain.landing(this.x, prevY, this.y, this.dropTimer > 0);
      if (floor) {
        const impact = this.vy;
        this.y = floor.y;
        this.vy = 0;
        this.onGround = true;
        this.floor = floor;
        this.airJumps = this.world.map.physics.airJumps;
        STATES[this.state].land?.(this, impact);
      }
    }

    this.x = terrain.pushOut(this.x, this.y, prevX);

    if (terrain.walls && (this.x < bounds.minX || this.x > bounds.maxX)) {
      this.x = this.x < bounds.minX ? bounds.minX : bounds.maxX;
      const side = this.x <= bounds.minX ? -1 : 1;
      if (this.state === 'launched' && Math.abs(this.vx) > F.wallSplatSpeed) {
        this.change('wallsplat', { side });
      } else if (this.state === 'launched' && Math.abs(this.vx) > F.wallBounceSpeed) {
        this.vx *= -0.5;
        this.spinRate *= -0.8;
        this.fx.ring(this.x, this.y - 30, '#ffffff', 22);
        this.fx.addShake(4);
      } else {
        this.vx = 0;
      }
    }
  }

  /** En tombant près du bord d'un sol plein : on s'y agrippe. */
  #tryLedge(terrain, bounds) {
    if (this.onGround || this.vy <= 0 || this.ledgeCooldown > 0) return;
    const st = this.state;
    if (st !== 'air' && st !== 'hurtair' && !(st === 'launched' && this.stateTime > F.recoverTime)) return;
    const handY = this.y - 74;
    for (const floor of terrain.solids) {
      if (floor.hazard || handY < floor.y - 8 || handY > floor.y + 10) continue;
      for (const side of [-1, 1]) {
        const edge = side < 0 ? floor.x1 : floor.x2;
        // Pas un vrai rebord s'il est prolongé par un autre sol ou collé à un mur.
        if (terrain.floorAt(edge + side * 4, floor.y, 4)) continue;
        if (terrain.walls && (edge < bounds.minX + 8 || edge > bounds.maxX - 8)) continue;
        const outside = (this.x - edge) * side;
        if (outside < -3 || outside > 16) continue;
        this.change('ledge', { floor, side });
        return;
      }
    }
  }

  #isFast() {
    if (this.state === 'attack') {
      const p = this.attackProgress;
      const [a, b] = this.attack.move.active;
      return p > a - 0.15 && p < b + 0.1;
    }
    return this.state === 'launched' || this.state === 'dash' || Math.abs(this.vx) > 300;
  }

  /** Traînée : quelques copies récentes du squelette, pour les mouvements rapides. */
  #recordTrail(dt, fast) {
    if (!CONFIG.render.trails) return;
    this.trailClock += dt;
    if (this.trailClock < TRAIL_STEP) return;
    this.trailClock = 0;
    if (fast && !this.weapon) {
      const snap = new Float32Array(JOINTS.length * 2);
      JOINTS.forEach((k, i) => { snap[i * 2] = this.skeleton[k].x; snap[i * 2 + 1] = this.skeleton[k].y; });
      this.trail.push(snap);
      if (this.trail.length > TRAIL_LEN) this.trail.shift();
    } else if (this.trail.length) {
      this.trail.shift();
    }
  }

  /** Traînée de lame : positions récentes de l'arme pendant un coup. */
  #recordSlash() {
    const sk = this.skeleton;
    const a = this.attack;
    const swinging = a?.move.weapon && this.attackProgress > a.move.active[0] - 0.12 && this.attackProgress < a.move.active[1] + 0.06;
    if (swinging && sk.wTip) {
      const hand = sk.handF;
      this.slashTrail.push({ mx: (hand.x + sk.wTip.x) / 2, my: (hand.y + sk.wTip.y) / 2, tx: sk.wTip.x, ty: sk.wTip.y });
      if (this.slashTrail.length > SLASH_LEN) this.slashTrail.shift();
    } else if (this.slashTrail.length) {
      this.slashTrail.splice(0, 2);
    }
  }
}
