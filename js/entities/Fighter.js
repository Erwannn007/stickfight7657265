/**
 * Un combattant : physique simple (pieds = point de référence),
 * machine à états, animation procédurale, puis ragdoll à la mort.
 * Le Fighter ne décide de rien : il expose des actions (marcher, sauter,
 * attaquer) pilotées par un « brain » (IA) ou par le joueur (drag).
 */
import { CONFIG } from '../config.js';
import { rand, clamp } from '../core/math.js';
import { computeSkeleton } from './skeleton.js';
import { POSES, samplePose, idlePose, walkPose, heldPose, victoryPose } from './poses.js';
import { Ragdoll } from './Ragdoll.js';

const F = CONFIG.fighter;
const G = CONFIG.world.gravity;

export const State = Object.freeze({
  IDLE: 'idle',
  WALK: 'walk',
  ATTACK: 'attack',
  HURT: 'hurt',
  HELD: 'held',
  DEAD: 'dead',
});

let nextId = 1;

export class Fighter {
  constructor(team, x, y, facing = 1) {
    this.id = nextId++;
    this.team = team;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.onGround = false;

    const v = F.statVariance;
    this.stats = {
      walkSpeed: F.walkSpeed * rand(1 - v, 1 + v),
      power: rand(1 - v, 1 + v),
    };

    this.maxHealth = F.maxHealth;
    this.health = F.maxHealth;
    this.state = State.IDLE;
    this.stateTime = 0;
    this.time = Math.random() * 10;
    this.walkPhase = 0;
    this.moveIntent = 0;
    this.attack = null;
    this.cooldown = 0;
    this.flash = 0;
    this.cheering = false;
    this.ragdoll = null;
    this.skeleton = computeSkeleton(this, POSES.guard);
  }

  // ---- Lecture d'état --------------------------------------------------

  get alive() { return this.state !== State.DEAD; }
  get held() { return this.state === State.HELD || !!this.ragdoll?.pinned; }
  get canAct() {
    return this.onGround && (this.state === State.IDLE || this.state === State.WALK);
  }
  get attackProgress() {
    return this.attack ? this.attack.time / this.attack.def.duration : 0;
  }
  get isAttackActive() {
    const p = this.attackProgress;
    return !!this.attack && p >= this.attack.def.active[0] && p <= this.attack.def.active[1];
  }

  // ---- Actions ---------------------------------------------------------

  setState(state) {
    if (this.state === state) return;
    this.state = state;
    this.stateTime = 0;
  }

  faceTowards(x) {
    if (x !== this.x) this.facing = x > this.x ? 1 : -1;
  }

  startAttack(def) {
    if (!this.canAct || this.cooldown > 0) return false;
    this.attack = { def, time: 0, hasHit: false };
    this.cooldown = def.cooldown;
    this.vx = this.facing * def.lunge;
    this.moveIntent = 0;
    this.setState(State.ATTACK);
    return true;
  }

  jump() {
    if (!this.canAct) return false;
    this.vy = -F.jumpSpeed;
    this.vx = this.facing * F.jumpForward;
    this.onGround = false;
    return true;
  }

  takeHit(attacker, def) {
    this.health = Math.max(0, this.health - def.damage * attacker.stats.power * rand(0.85, 1.15));
    this.flash = 0.12;
    this.attack = null;
    this.vx = attacker.facing * def.knockback.x;
    this.vy = -def.knockback.y;
    this.onGround = false;
    if (this.health <= 0) this.die();
    else this.setState(State.HURT);
  }

  die() {
    this.ragdoll = new Ragdoll(this.skeleton, this.vx, this.vy);
    this.setState(State.DEAD);
  }

  grab() {
    this.attack = null;
    this.vx = this.vy = 0;
    this.setState(State.HELD);
  }

  release(vx, vy) {
    this.vx = vx;
    this.vy = vy;
    this.onGround = false;
    this.setState(State.IDLE);
  }

  // ---- Simulation ------------------------------------------------------

  update(dt, bounds) {
    this.time += dt;
    this.stateTime += dt;
    this.flash = Math.max(0, this.flash - dt);

    if (this.state === State.DEAD) {
      this.ragdoll.update(bounds);
      this.skeleton = this.ragdoll.toSkeleton();
      return;
    }

    if (this.state !== State.HELD) {
      this.#updateState(dt);
      this.#updatePhysics(dt, bounds);
    }
    this.skeleton = computeSkeleton(this, this.#currentPose());
  }

  #updateState(dt) {
    this.cooldown -= dt;

    if (this.state === State.HURT && this.stateTime >= F.hurtTime) this.setState(State.IDLE);

    if (this.state === State.ATTACK) {
      this.attack.time += dt;
      if (this.attack.time >= this.attack.def.duration) {
        this.attack = null;
        this.setState(State.IDLE);
      }
    }

    if (this.canAct) {
      if (Math.abs(this.moveIntent) > 0.05) {
        this.vx = clamp(this.moveIntent, -1, 1) * this.stats.walkSpeed;
        this.setState(State.WALK);
      } else {
        this.setState(State.IDLE);
      }
    }
  }

  #updatePhysics(dt, { minX, maxX, groundY }) {
    this.vy += G * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.y >= groundY) {
      this.y = groundY;
      if (this.vy > 0) this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    if (this.onGround && this.state !== State.WALK) {
      this.vx *= Math.exp(-F.groundFriction * dt);
    }

    if (this.x < minX) { this.x = minX; this.vx = Math.abs(this.vx) * 0.3; }
    if (this.x > maxX) { this.x = maxX; this.vx = -Math.abs(this.vx) * 0.3; }

    if (this.state === State.WALK) this.walkPhase += dt * this.vx * this.facing * 0.11;
  }

  #currentPose() {
    switch (this.state) {
      case State.HELD: return heldPose(this.time);
      case State.HURT: return POSES.hurt;
      case State.ATTACK: return samplePose(this.attack.def.keyframes, this.attackProgress);
      default:
        if (!this.onGround) return POSES.air;
        if (this.state === State.WALK) return walkPose(this.walkPhase);
        return this.cheering ? victoryPose(this.time) : idlePose(this.time);
    }
  }
}
