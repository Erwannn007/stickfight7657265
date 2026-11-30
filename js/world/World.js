/**
 * Le monde : carte, combattants, objets ; fait avancer la simulation
 * et applique les règles (placement, dangers, éjections, vainqueur).
 * Communique avec l'extérieur uniquement via l'EventBus.
 *
 * Événements émis : 'change', 'map', 'hit' (coups, prises, projectiles…), 'ko', 'winner'
 */
import { CONFIG } from '../config.js';
import { distToSegment, rand } from '../core/math.js';
import { CHARACTERS } from '../characters/roster.js';
import { MAPS, DEFAULT_MAP } from '../maps/index.js';
import { WEAPONS } from '../items/weapons.js';
import { Pickup } from '../items/Pickup.js';
import { Fighter } from '../entities/Fighter.js';
import { BONES } from '../entities/skeleton.js';
import { FighterBrain } from '../ai/FighterBrain.js';
import { TeamTactics } from '../ai/TeamTactics.js';
import { resolveCombat, hitTest } from '../combat/Combat.js';
import { Effects } from './Effects.js';
import { Terrain } from './Terrain.js';

const W = CONFIG.world;
const NEUTRAL_INPUT = {
  move: 0, run: false, jump: false, attack: null, block: false, dash: false,
  tech: false, drop: false, pickup: false, throwWeapon: false, rest: false, emote: null,
};

/** Impact d'un corps projeté sur un autre combattant (effet bowling). */
const BODY_IMPACT = Object.freeze({
  id: 'body', damage: 8, guardDamage: 25, knockback: { x: 300, y: 260 },
  reaction: 'launch', height: 'high', hitstun: 0.3, blockstun: 0.22, hitstop: 0.08, shake: 6,
});

const thrownWeaponHit = (weapon) => ({
  id: `thrown:${weapon.id}`, damage: weapon.throwDamage, guardDamage: 30,
  knockback: { x: 320, y: 240 }, reaction: 'launch', height: 'high', hitstun: 0.3, blockstun: 0.2, hitstop: 0.09, shake: 6,
});

const shockHit = (s) => ({
  id: 'shockwave', damage: s.damage, guardDamage: 20, knockback: s.knockback,
  reaction: 'launch', height: 'low', hitstun: 0.3, blockstun: 0.2, hitstop: 0.06, shake: 4,
});

export class World {
  constructor(bus, mapId = DEFAULT_MAP) {
    this.bus = bus;
    this.fighters = [];
    this.items = [];
    this.brains = new Map();
    this.tactics = new Map(); // équipe → TeamTactics
    this.effects = new Effects();
    this.bounds = { minX: W.wallMargin, maxX: 600 };
    this.width = 600;
    this.map = MAPS[mapId] ?? MAPS[DEFAULT_MAP];
    this.terrain = new Terrain(this.map, this.width, W.height);
    this.autoItems = true;
    this.itemTimer = 3;
    this.fighting = false;
    this.finished = false;
    this.lineup = null;
    this.winnerTimer = -1;
  }

  // ---- Carte et dimensions --------------------------------------------------

  setMap(id) {
    this.map = MAPS[id] ?? MAPS[DEFAULT_MAP];
    this.terrain = new Terrain(this.map, this.width, W.height);
    this.clear();
    this.bus.emit('map', this.map);
  }

  setSize(width, insetLeft = 0, insetRight = 0) {
    this.width = width;
    this.bounds.minX = insetLeft + W.wallMargin;
    this.bounds.maxX = width - insetRight - W.wallMargin;
    this.terrain = new Terrain(this.map, width, W.height);
    if (this.terrain.walls) {
      for (const f of this.fighters) f.x = Math.min(Math.max(f.x, this.bounds.minX), this.bounds.maxX);
    }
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

  enemiesOf(f) {
    return this.fighters.filter((o) => o.alive && o.team !== f.team);
  }

  alliesOf(f) {
    return this.fighters.filter((o) => o !== f && o.alive && o.team === f.team);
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

  /** Arme au sol à portée de main. */
  itemNear(f) {
    return this.items.find((it) => it.onGround && !it.removed && Math.abs(it.x - f.x) < 16 && Math.abs(it.y - f.y) < 12) ?? null;
  }

  /** Armes ramassables (au sol, sur une surface sans danger). */
  availableItems() {
    return this.items.filter((it) => it.onGround && !it.removed && !it.thrower);
  }

  // ---- Commandes -----------------------------------------------------------

  spawn(characterId, x, y) {
    const character = CHARACTERS[characterId];
    if (!character || !this.canSpawn(characterId)) return null;
    let cx = Math.min(Math.max(x, this.bounds.minX), this.bounds.maxX);
    // Posé au-dessus du vide : on le décale au-dessus du sol le plus proche.
    if (!this.terrain.floorBelow(cx, y)) cx = this.terrain.nearestFloorX(cx, y);
    const f = new Fighter(character, cx, Math.min(y, W.height - 10), cx < this.width / 2 ? 1 : -1, this);
    this.fighters.push(f);
    this.brains.set(f, new FighterBrain(f));
    if (!this.tactics.has(character.id)) this.tactics.set(character.id, new TeamTactics(character.id));
    this.#faceEachOther();
    this.bus.emit('change');
    return f;
  }

  spawnItem(weaponId, x, y, opts = {}) {
    const weapon = WEAPONS[weaponId];
    if (!weapon) return null;
    if (!opts.thrower && this.items.length >= CONFIG.items.max) this.items.shift().removed = true;
    const item = new Pickup(weapon, x, y, opts);
    this.items.push(item);
    return item;
  }

  takeItem(item) {
    const i = this.items.indexOf(item);
    if (i < 0 || item.removed) return false;
    item.removed = true;
    this.items.splice(i, 1);
    return true;
  }

  startFight() {
    if (!this.canFight || this.finished) return;
    if (!this.lineup) this.lineup = this.fighters.map((f) => ({ id: f.character.id, x: f.x, y: f.y }));
    this.fighting = true;
    this.bus.emit('change');
  }

  pauseFight() {
    this.fighting = false;
    for (const f of this.fighters) {
      Object.assign(f.input, NEUTRAL_INPUT);
      f.calm = true;
    }
    this.bus.emit('change');
  }

  clear() {
    this.fighters = [];
    this.items = [];
    this.brains.clear();
    this.tactics.clear();
    this.effects.clear();
    this.fighting = false;
    this.finished = false;
    this.lineup = null;
    this.winnerTimer = -1;
    this.itemTimer = 3;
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
      for (const t of this.tactics.values()) t.update(dt, this, this.brains);
      for (const [f, brain] of this.brains) {
        if (f.alive && !f.held && f.hitstop <= 0) brain.think(dt, this);
      }
      this.#autoDropItems(dt);
    }

    for (const f of this.fighters) f.update(dt);
    for (const it of this.items) it.update(dt, this.terrain, this.bounds);
    this.items = this.items.filter((it) => !it.removed);

    resolveCombat(this.fighters, (hit) => this.#onHit(hit), {
      onClash: (c) => this.#onClash(c),
      onShock: (f, move) => this.#onShock(f, move),
    });
    this.#thrownImpacts();
    this.#projectileImpacts();
    this.#hazards();
    this.#ringOuts();
    this.#separate();
    this.effects.update(dt, this.terrain);
    if (this.fighting) this.#checkWinner(dt);
  }

  #onHit({ attacker, target, move, result, x, y, swing }) {
    const fx = this.effects;
    const dir = attacker.facing;
    for (const brain of this.brains.values()) brain.observe({ attacker, target, result, move });
    for (const tactics of this.tactics.values()) tactics.observe?.({ attacker, target, result });
    if (result === 'grab') {
      fx.ring(x, y, '#ffffff', 14);
      fx.addShake(2);
    } else if (result === 'block' || result === 'guardbreak') {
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
      if (move.weapon) this.#weaponImpact(attacker, move, x, y, swing);
    }
    this.bus.emit('hit', { attacker, target, move, result });

    if (result === 'ko') {
      fx.sparks(x, y, target.team.color, 30, 420);
      fx.ring(x, y, target.team.color, 48);
      fx.addShake(move.shake * 2 + 4);
      this.#notifyKO(target, attacker);
    }
  }

  /** Coup de lame : trait lumineux dans le sens du geste + étincelles de métal. */
  #weaponImpact(attacker, move, x, y, swing = { x: attacker.facing, y: 0 }) {
    const fx = this.effects;
    const weapon = WEAPONS[move.weapon];
    const angle = Math.atan2(swing.y, swing.x || attacker.facing);
    fx.slash(x, y, angle, move.iai ? 120 : 46, weapon.trail);
    fx.sparks(x, y, '#ffd9a0', 8, 380, attacker.facing);
    if (move.iai) fx.flash = Math.max(fx.flash, 0.22);
    if (move.damage >= 18) fx.debris(x, y + 10, 6, '#9a8a78');
  }

  #onClash({ a, b, x, y }) {
    const fx = this.effects;
    fx.sparks(x, y, '#ffe9a8', 22, 420);
    fx.sparks(x, y, '#ffffff', 10, 300);
    fx.ring(x, y, '#ffffff', 26);
    fx.flash = Math.max(fx.flash, 0.1);
    fx.addShake(5);
    this.bus.emit('hit', { attacker: a, target: b, move: a.attack.move, result: 'clash' });
  }

  /** Onde de choc du marteau : renverse tout ce qui est au sol autour de l'impact. */
  #onShock(attacker, move) {
    const fx = this.effects;
    const s = move.shockwave;
    const x = attacker.skeleton.wTip?.x ?? attacker.x + attacker.facing * 30;
    const y = attacker.y;
    fx.shock(x, y, WEAPONS[move.weapon]?.trail ?? '#ffffff', s.radius);
    fx.debris(x, y, 14, '#9a8a78', 320);
    fx.dust(x, y, 14, 0, 1.6);
    fx.addShake(move.shake);
    for (const e of this.fighters) {
      if (e.team === attacker.team || !e.standing || e.invuln || e.held) continue;
      if (Math.abs(e.x - x) > s.radius || Math.abs(e.y - y) > 20) continue;
      const result = e.receiveHit({ facing: Math.sign(e.x - x) || 1, x, stats: attacker.stats }, shockHit(s));
      if (result) this.#onHit({ attacker, target: e, move: shockHit(s), result, x: e.x, y: e.y - 10 });
    }
  }

  /** Un corps projeté renverse les ennemis du lanceur qu'il percute. */
  #thrownImpacts() {
    const minSpeed = CONFIG.fighter.thrownImpactSpeed;
    for (const body of this.fighters) {
      const thrower = body.thrower;
      if (!thrower || body.state !== 'launched' || Math.hypot(body.vx, body.vy) < minSpeed) continue;
      const hip = body.skeleton.hip;
      for (const e of this.fighters) {
        if (e === body || e.team === thrower.team || !e.standing || e.invuln || body.bowled.has(e)) continue;
        if (Math.abs(e.x - hip.x) > 18 || Math.abs(e.skeleton.hip.y - 6 - hip.y) > 30) continue;
        body.bowled.add(e);
        const dir = Math.sign(body.vx) || 1;
        const result = e.receiveHit({ facing: dir, x: e.x - dir * 10, stats: { power: 1 } }, BODY_IMPACT);
        if (!result) continue;
        body.vx *= 0.5;
        this.#onHit({ attacker: thrower, target: e, move: BODY_IMPACT, result, x: e.x, y: e.skeleton.hip.y - 10 });
      }
    }
  }

  /** Armes lancées : blessent les ennemis du lanceur sur leur trajectoire. */
  #projectileImpacts() {
    for (const it of this.items) {
      if (!it.dangerous) continue;
      const { base, tip } = it.segment();
      for (const e of this.fighters) {
        if (!e.alive || e.team === it.thrower.team || e.invuln || e.held || it.hits.has(e)) continue;
        if (!hitTest(base, tip, 3, e.skeleton)) continue;
        it.hits.add(e);
        const dir = Math.sign(it.vx) || 1;
        const move = thrownWeaponHit(it.weapon);
        const result = e.receiveHit({ facing: dir, x: e.x - dir * 10, stats: { power: 1 } }, move);
        if (!result) continue;
        this.#onHit({ attacker: it.thrower, target: e, move, result, x: it.x, y: it.y });
        it.vx *= -0.25;
        it.vy = -200;
        it.thrower = null;
        if (--it.uses <= 0) {
          this.effects.shatter({ x: it.x, y: it.y }, it.weapon.colors.blade);
          it.removed = true;
        }
        break;
      }
    }
  }

  /** Dangers du décor (lave). */
  #hazards() {
    for (const f of this.fighters) {
      if (!f.alive || !f.onGround || f.floor?.hazard !== 'lava') continue;
      const result = f.burn(CONFIG.fighter.lavaDamage);
      if (result === 'ko') this.#notifyKO(f, f.lastHitBy);
    }
  }

  /** Tombé dans le vide ou éjecté hors de l'écran : KO, gerbe de lumière au bord. */
  #ringOuts() {
    for (const f of this.fighters) {
      if (!f.alive || f.held || !this.terrain.isOut(f.x, f.y)) continue;
      const x = Math.min(Math.max(f.x, 4), this.width - 4);
      const y = Math.min(Math.max(f.y - 20, 4), W.height - 4);
      const len = Math.hypot(f.vx, f.vy) || 1;
      this.effects.ringOut(x, y, f.team.color, f.vx / len, f.vy / len);
      f.health = 0;
      f.die();
      this.#notifyKO(f, f.lastHitBy);
    }
  }

  /** Un combattant tombe : l'interface (ralenti) et les esprits des combattants sont prévenus. */
  #notifyKO(victim, killer) {
    this.bus.emit('ko', { fighter: victim, killer });
    for (const brain of this.brains.values()) brain.onKO?.(victim, killer?.id ? killer : null);
  }

  /** Pendant le combat, des armes tombent du ciel de temps en temps. */
  #autoDropItems(dt) {
    if (!this.autoItems) return;
    this.itemTimer -= dt;
    if (this.itemTimer > 0) return;
    this.itemTimer = rand(CONFIG.items.dropInterval[0], CONFIG.items.dropInterval[1]);
    if (this.availableItems().length >= CONFIG.items.maxAuto) return;
    const ids = Object.keys(WEAPONS);
    const spot = this.terrain.randomSpot(this.width * 0.1, this.width * 0.9);
    this.spawnItem(ids[Math.floor(Math.random() * ids.length)], spot.x, -20, { spin: rand(-6, 6) });
  }

  /** Empêche les combattants debout de se traverser. */
  #separate() {
    const min = CONFIG.fighter.separation;
    const list = this.fighters.filter((f) => f.standing && !f.held);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (Math.abs(a.y - b.y) > 20) continue;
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
      if (enemy) f.setFacing(enemy.x >= f.x ? 1 : -1);
    }
  }
}

