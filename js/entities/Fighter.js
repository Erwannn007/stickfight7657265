/**
 * Un combattant : physique (point de contact au sol), état courant,
 * animation, santé/garde, réception des coups, ragdoll à la mort.
 *
 * Le Fighter ne prend aucune décision : il exécute `input`
 * (rempli par l'IA, ou demain par un joueur).
 */
import { CONFIG } from '../config.js';
import { rand, approach, clamp } from '../core/math.js';
import { Animator } from '../anim/Animator.js';
import { FootIK } from '../anim/FootIK.js';
import { MOVES } from '../combat/moves/index.js';
import { computeSkeleton, JOINTS } from './skeleton.js';
import { Ragdoll } from './Ragdoll.js';
import { STATES } from './states.js';

const F = CONFIG.fighter;
const G = CONFIG.world.gravity;
const TRAIL_LEN = 4;
const TRAIL_STEP = 1 / 60;

let nextId = 1;

export class Fighter {
  constructor(character, x, y, facing, effects) {
    this.id = nextId++;
    this.character = character;
    this.team = character;
    this.fx = effects;

    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.lastFacing = facing;
    this.onGround = false;

    // Légère variation pour que deux clones ne soient pas identiques.
    const s = character.stats;
    this.stats = { ...s, walkSpeed: s.walkSpeed * rand(0.95, 1.05), runSpeed: s.runSpeed * rand(0.95, 1.05) };
    this.maxHealth = s.health;
    this.health = s.health;
    this.maxGuard = s.guard;
    this.guard = s.guard;

    this.input = { move: 0, run: false, face: 0, jump: false, attack: null, block: false, dash: false, tech: false, throwId: null };
    this.grabber = null;
    this.thrower = null; // lanceur, tant que le corps projeté peut percuter quelqu'un
    this.bowled = new Set();
    this.bounds = null;
    this.anim = new Animator(character);
    this.ik = new FootIK();
    this.additive = { lean: 0 };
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
  /** Debout et au sol (pour la séparation des corps). */
  get standing() {
    return this.alive && this.onGround && !['knockdown', 'getup', 'grabbed'].includes(this.state);
  }
  /** Peut être saisi : debout, au sol, pas en train de frapper. */
  get grabbable() {
    if (!this.alive || !this.onGround || this.invuln || this.held) return false;
    if (this.state === 'attack') return !this.isAttackActive;
    return ['idle', 'move', 'block', 'blockstun', 'land', 'skid', 'hurt', 'guardbreak', 'jumpsquat'].includes(this.state);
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

  friction(dt, k) { this.vx *= Math.exp(-k * dt); }
  accelerate(target, accel, dt) { this.vx = approach(this.vx, target, accel * dt); }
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

  tryAttack(id, chain = false) {
    const move = MOVES[id];
    if (!move || move.air === this.onGround) return false;
    if (!chain && this.cooldown > 0) return false;
    this.cooldown = 0.08;
    this.change('attack', { move, chain });
    return true;
  }

  // ---- Événements extérieurs ----------------------------------------------

  /** @returns {'hit'|'block'|'guardbreak'|'ko'|null} */
  receiveHit(attacker, move) {
    if (!this.alive || this.invuln) return null;
    const dir = attacker.facing;
    const facingAttacker = Math.sign(attacker.x - this.x) !== -this.facing;
    const k = 1 / this.stats.weight;
    const force = move.damage / 10;

    if ((this.state === 'block' || this.state === 'blockstun') && facingAttacker) {
      this.guard -= move.guardDamage * attacker.stats.power;
      this.health = Math.max(1, this.health - move.damage * 0.1);
      this.vx = dir * move.knockback.x * 0.45 * k;
      this.hitstop = move.hitstop * 0.8;
      if (this.guard <= 0) {
        this.guard = 0;
        this.change('guardbreak');
        return 'guardbreak';
      }
      this.change('blockstun', { time: move.blockstun });
      return 'block';
    }

    const damage = ((move.damage * attacker.stats.power) / this.stats.defense) * rand(0.9, 1.1);
    this.health = Math.max(0, this.health - damage);
    this.flash = 0.1;
    this.hitstop = move.hitstop;
    this.jitter = move.hitstop;
    const kbx = move.knockback.x * k;
    const kby = move.knockback.y * k;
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
      // Frappé de face : bascule en arrière (rotation négative), de dos : en avant.
      const back = this.facing === -dir ? -1 : 1;
      const rate = move.reaction === 'knockdown' ? 9 : 6 + kbx / 60;
      this.change('launched', { spinRate: back * rate, force });
    } else if (!this.onGround || kby > F.airborneKnock) {
      this.vy = -kby;
      this.onGround = false;
      this.change('hurtair', { force });
    } else {
      this.change('hurt', { time: move.hitstun, height: move.height, back: !facingAttacker, force });
    }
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
    victim.y = Math.min((sk.handF.y + sk.handB.y) / 2 + hipH, this.bounds.groundY);
    victim.vx = this.vx;
    victim.vy = 0;
    // La rotation est exprimée dans le repère de la victime, qui fait face au lanceur.
    victim.spin = spin;
  }

  /** Lâché par une projection. */
  thrownBy(thrower, thr) {
    this.grabber = null;
    this.vx = thrower.facing * thr.velocity.x;
    this.vy = -thr.velocity.y;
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

  update(dt, bounds) {
    this.prevSkeleton = this.skeleton;
    this.bounds = bounds;
    this.flash = Math.max(0, this.flash - dt);
    this.jitter = Math.max(0, this.jitter - dt);

    if (this.state === 'dead') {
      this.ragdoll.update(bounds);
      this.skeleton = this.ragdoll.toSkeleton();
      this.#recordTrail(dt, false);
      return;
    }
    // Hitstop : tout est figé un court instant à l'impact.
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    this.stateTime += dt;
    this.cooldown -= dt;
    if (this.state !== 'block' && this.state !== 'blockstun') {
      this.guard = Math.min(this.maxGuard, this.guard + F.guardRegen * dt);
    }

    if (this.state === 'grabbed') {
      STATES.grabbed.update(this, dt);
    } else if (this.state !== 'held') {
      STATES[this.state].update(this, dt);
      this.#physics(dt, bounds);
    }

    // Demi-tour : la pose est mise en miroir puis l'inertie fait tourner le corps.
    if (this.facing !== this.lastFacing) {
      this.lastFacing = this.facing;
      this.anim.flip();
      this.spin = -this.spin;
    }

    const st = STATES[this.state];
    const body = this.character.body;
    this.#updateAccelLean(dt, !!st.leanWithSpeed);
    const pose = this.anim.update(dt, this.phase, this.additive);
    this.skeleton = computeSkeleton(this, pose, this.facing, body, this.spin, bounds.groundY);
    this.ik.apply(this.skeleton, dt, this.onGround && !!st.plant, bounds.groundY, body, this.facing);
    this.#recordTrail(dt, this.#isFast());
  }

  /** Le buste se penche quand on accélère, se redresse quand on freine. */
  #updateAccelLean(dt, active) {
    const ax = (this.vx - this.lastVx) / dt;
    this.lastVx = this.vx;
    const target = active ? clamp(ax * this.facing * 0.00012, -0.3, 0.3) : 0;
    this.accelLean += (target - this.accelLean) * Math.min(1, dt * 8);
    this.additive.lean = this.accelLean;
  }

  #physics(dt, { minX, maxX, groundY }) {
    this.vy += G * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.y >= groundY) {
      this.y = groundY;
      const impact = this.vy;
      this.vy = 0;
      if (!this.onGround) {
        this.onGround = true;
        STATES[this.state].land?.(this, impact);
      }
    } else {
      this.onGround = false;
    }

    if (this.x < minX || this.x > maxX) {
      this.x = this.x < minX ? minX : maxX;
      if (this.state === 'launched' && Math.abs(this.vx) > F.wallBounceSpeed) {
        this.vx *= -0.5;
        this.spinRate *= -0.8;
        this.fx.ring(this.x, this.y - 30, '#ffffff', 22);
        this.fx.addShake(4);
      } else {
        this.vx = 0;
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
    if (fast) {
      const snap = new Float32Array(JOINTS.length * 2);
      JOINTS.forEach((k, i) => { snap[i * 2] = this.skeleton[k].x; snap[i * 2 + 1] = this.skeleton[k].y; });
      this.trail.push(snap);
      if (this.trail.length > TRAIL_LEN) this.trail.shift();
    } else if (this.trail.length) {
      this.trail.shift();
    }
  }
}
