/**
 * Le monde : contient les combattants, fait avancer la simulation
 * et applique les règles (placement, début du combat, vainqueur).
 * Communique avec l'extérieur uniquement via l'EventBus.
 *
 * Événements émis : 'change', 'hit', 'ko', 'winner'
 */
import { CONFIG } from '../config.js';
import { distToSegment } from '../core/math.js';
import { CHARACTERS } from '../characters/roster.js';
import { Fighter } from '../entities/Fighter.js';
import { BONES } from '../entities/skeleton.js';
import { FighterBrain } from '../ai/FighterBrain.js';
import { resolveCombat } from '../combat/Combat.js';
import { Effects } from './Effects.js';

const W = CONFIG.world;
const NEUTRAL_INPUT = { move: 0, run: false, jump: false, attack: null, block: false, dash: false };

export class World {
  constructor(bus) {
    this.bus = bus;
    this.fighters = [];
    this.brains = new Map();
    this.effects = new Effects();
    this.bounds = { minX: W.wallMargin, maxX: 600, groundY: W.groundY };
    this.width = 600;
    this.fighting = false;
    this.finished = false;
    this.lineup = null;
    this.winnerTimer = -1;
  }

  // ---- Dimensions ----------------------------------------------------------

  setSize(width, insetLeft = 0, insetRight = 0) {
    this.width = width;
    this.bounds.minX = insetLeft + W.wallMargin;
    this.bounds.maxX = width - insetRight - W.wallMargin;
    for (const f of this.fighters) f.x = Math.min(Math.max(f.x, this.bounds.minX), this.bounds.maxX);
  }

  // ---- Requêtes ------------------------------------------------------------

  countTeam(characterId) {
    return this.fighters.filter((f) => f.character.id === characterId).length;
  }

  canSpawn(characterId) {
    return !this.fighting && !this.finished && this.countTeam(characterId) < CONFIG.rules.maxPerTeam;
  }

  get canFight() {
    return new Set(this.fighters.map((f) => f.team.id)).size >= 2;
  }

  aliveTeams() {
    return new Set(this.fighters.filter((f) => f.alive).map((f) => f.team.id));
  }

  nearestEnemy(f) {
    let best = null;
    let bestD = Infinity;
    for (const o of this.fighters) {
      if (o === f || !o.alive || o.team === f.team) continue;
      const d = Math.abs(o.x - f.x) + Math.abs(o.y - f.y) * 0.5;
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  /** Combattant (vivant en priorité) le plus proche d'un point, dans un rayon. */
  fighterAt(x, y, radius) {
    let best = null;
    let bestD = radius;
    for (const f of this.fighters) {
      const sk = f.skeleton;
      let d = Math.hypot(sk.head.x - x, sk.head.y - y) - sk.headRadius;
      for (const [a, b] of BONES) d = Math.min(d, distToSegment(x, y, sk[a], sk[b]));
      if (!f.alive) d += 4;
      if (d < bestD) { bestD = d; best = f; }
    }
    return best;
  }

  // ---- Commandes -----------------------------------------------------------

  spawn(characterId, x, y) {
    const character = CHARACTERS[characterId];
    if (!character || !this.canSpawn(characterId)) return null;
    const cx = Math.min(Math.max(x, this.bounds.minX), this.bounds.maxX);
    const cy = Math.min(y, this.bounds.groundY);
    const f = new Fighter(character, cx, cy, cx < this.width / 2 ? 1 : -1, this.effects);
    this.fighters.push(f);
    this.brains.set(f, new FighterBrain(f));
    this.#faceEachOther();
    this.bus.emit('change');
    return f;
  }

  startFight() {
    if (!this.canFight || this.finished) return;
    if (!this.lineup) this.lineup = this.fighters.map((f) => ({ id: f.character.id, x: f.x, y: f.y }));
    this.fighting = true;
    this.bus.emit('change');
  }

  pauseFight() {
    this.fighting = false;
    for (const f of this.fighters) Object.assign(f.input, NEUTRAL_INPUT);
    this.bus.emit('change');
  }

  clear() {
    this.fighters = [];
    this.brains.clear();
    this.effects.clear();
    this.fighting = false;
    this.finished = false;
    this.lineup = null;
    this.winnerTimer = -1;
    this.bus.emit('change');
  }

  /** Remet en place la composition du dernier combat et relance. */
  replay() {
    const lineup = this.lineup;
    this.clear();
    if (!lineup) return;
    for (const { id, x, y } of lineup) this.spawn(id, x, y);
    this.startFight();
  }

  // ---- Simulation ----------------------------------------------------------

  step(dt) {
    if (this.fighting && !this.finished) {
      for (const [f, brain] of this.brains) {
        if (f.alive && !f.held && f.hitstop <= 0) brain.think(dt, this);
      }
    }

    for (const f of this.fighters) f.update(dt, this.bounds);

    resolveCombat(this.fighters, (hit) => this.#onHit(hit));
    this.#separate();
    this.effects.update(dt, this.bounds.groundY);
    if (this.fighting) this.#checkWinner(dt);
  }

  #onHit({ attacker, target, move, result, x, y }) {
    const fx = this.effects;
    const dir = attacker.facing;
    if (result === 'block' || result === 'guardbreak') {
      fx.sparks(x, y, '#bfe6ff', 8, 220, -dir);
      fx.ring(x, y, '#bfe6ff', 12);
      if (result === 'guardbreak') {
        fx.ring(x, y, '#ffd34d', 34);
        fx.addShake(6);
      }
    } else {
      fx.sparks(x, y, '#ffffff', 6 + move.shake, 320, dir);
      fx.sparks(x, y, target.team.color, 6 + move.shake, 240, dir);
      fx.ring(x, y, '#ffffff', 10 + move.shake * 2.5);
      fx.addShake(move.shake);
    }
    this.bus.emit('hit', { attacker, target, move, result });

    if (result === 'ko') {
      fx.sparks(x, y, target.team.color, 30, 420);
      fx.ring(x, y, target.team.color, 48);
      fx.addShake(move.shake * 2 + 4);
      this.bus.emit('ko', { fighter: target });
    }
  }

  /** Empêche les combattants debout de se traverser. */
  #separate() {
    const min = CONFIG.fighter.separation;
    const list = this.fighters.filter((f) => f.standing && !f.held);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const dx = b.x - a.x;
        const overlap = min - Math.abs(dx);
        if (overlap <= 0) continue;
        const dir = Math.sign(dx) || (Math.random() < 0.5 ? -1 : 1);
        a.x -= (dir * overlap) / 2;
        b.x += (dir * overlap) / 2;
      }
    }
  }

  #checkWinner(dt) {
    if (this.finished) return;
    const alive = this.aliveTeams();
    if (alive.size > 1) return;

    if (this.winnerTimer < 0) this.winnerTimer = CONFIG.rules.winnerDelay;
    this.winnerTimer -= dt;
    if (this.winnerTimer > 0) return;

    this.finished = true;
    const winner = alive.size === 1 ? [...alive][0] : null;
    for (const f of this.fighters) {
      Object.assign(f.input, NEUTRAL_INPUT);
      if (f.alive) f.cheering = true;
    }
    this.bus.emit('winner', { teamId: winner });
    this.bus.emit('change');
  }

  #faceEachOther() {
    for (const f of this.fighters) {
      const enemy = this.nearestEnemy(f);
      if (enemy) f.facing = f.visFacing = enemy.x >= f.x ? 1 : -1;
    }
  }
}
