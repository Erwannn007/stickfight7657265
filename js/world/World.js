/**
 * Le monde : contient les combattants, fait avancer la simulation
 * et applique les règles (placement, début du combat, vainqueur).
 * Communique avec l'extérieur uniquement via l'EventBus.
 *
 * Événements émis : 'change', 'hit', 'death', 'winner'
 */
import { CONFIG, TEAM_IDS } from '../config.js';
import { distToSegment } from '../core/math.js';
import { Fighter } from '../entities/Fighter.js';
import { BONES } from '../entities/skeleton.js';
import { FighterBrain } from '../ai/FighterBrain.js';
import { resolveCombat } from '../combat/Combat.js';
import { Effects } from './Effects.js';

const W = CONFIG.world;

export class World {
  constructor(bus) {
    this.bus = bus;
    this.fighters = [];
    this.brains = new Map();
    this.effects = new Effects();
    this.bounds = { minX: W.wallMargin, maxX: 600, groundY: W.groundY };
    this.width = 600;
    this.fighting = false;
    this.lineup = null;
    this.winnerTimer = -1;
    this.finished = false;
  }

  // ---- Dimensions ------------------------------------------------------

  setSize(width, insetLeft = 0, insetRight = 0) {
    this.width = width;
    this.bounds.minX = insetLeft + W.wallMargin;
    this.bounds.maxX = width - insetRight - W.wallMargin;
    for (const f of this.fighters) f.x = Math.min(Math.max(f.x, this.bounds.minX), this.bounds.maxX);
  }

  // ---- Requêtes --------------------------------------------------------

  countTeam(teamId) {
    return this.fighters.filter((f) => f.team.id === teamId).length;
  }

  canSpawn(teamId) {
    return !this.fighting && this.countTeam(teamId) < CONFIG.rules.maxPerTeam;
  }

  get canFight() {
    return TEAM_IDS.filter((id) => this.countTeam(id) > 0).length >= 2;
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

  // ---- Commandes -------------------------------------------------------

  spawn(teamId, x, y) {
    if (!this.canSpawn(teamId)) return null;
    const team = CONFIG.teams[teamId];
    const cx = Math.min(Math.max(x, this.bounds.minX), this.bounds.maxX);
    const cy = Math.min(y, this.bounds.groundY);
    const f = new Fighter(team, cx, cy, cx < this.width / 2 ? 1 : -1);
    this.fighters.push(f);
    this.brains.set(f, new FighterBrain(f));
    this.#faceEachOther();
    this.bus.emit('change');
    return f;
  }

  startFight() {
    if (!this.canFight || this.finished) return;
    if (!this.lineup) this.lineup = this.fighters.map((f) => ({ teamId: f.team.id, x: f.x, y: f.y }));
    this.fighting = true;
    this.bus.emit('change');
  }

  pauseFight() {
    this.fighting = false;
    for (const f of this.fighters) f.moveIntent = 0;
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
    for (const { teamId, x, y } of lineup) this.spawn(teamId, x, y);
    this.startFight();
  }

  // ---- Simulation ------------------------------------------------------

  step(dt) {
    if (this.fighting) {
      const find = (f) => this.nearestEnemy(f);
      for (const [f, brain] of this.brains) {
        if (f.alive && !f.held) brain.think(dt, find);
      }
    }

    for (const f of this.fighters) f.update(dt, this.bounds);

    resolveCombat(this.fighters, (hit) => this.#onHit(hit));
    this.#separate();
    this.effects.update(dt, this.bounds.groundY);
    if (this.fighting) this.#checkWinner(dt);
  }

  #onHit({ attacker, target, def, x, y }) {
    this.effects.burst(x, y, '#fff', 6, 260);
    this.effects.burst(x, y, target.team.color, 8, 200);
    this.effects.addShake(def.shake);
    this.bus.emit('hit', { attacker, target, def });
    if (!target.alive) {
      this.effects.burst(x, y, target.team.color, 22, 320);
      this.effects.addShake(def.shake * 2);
      this.bus.emit('death', { fighter: target });
    }
  }

  /** Empêche les combattants vivants de se traverser. */
  #separate() {
    const min = CONFIG.fighter.separation;
    const list = this.fighters.filter((f) => f.alive && !f.held);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (Math.abs(a.y - b.y) > 40) continue;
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
    for (const f of this.fighters) if (f.alive) f.cheering = true;
    this.bus.emit('winner', { teamId: winner });
    this.bus.emit('change');
  }

  #faceEachOther() {
    for (const f of this.fighters) {
      const enemy = this.nearestEnemy(f);
      if (enemy) f.faceTowards(enemy.x);
    }
  }
}
