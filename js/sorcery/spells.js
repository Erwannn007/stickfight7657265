/**
 * Manifestations des techniques occultes (voir techniques.js) : orbes,
 * projectiles, entailles, flammes, territoires. Chaque sort vit dans
 * `world.spells`, agit à chaque pas (attirer, frapper, exploser…) puis disparaît.
 * Aucun dessin ici : voir render/drawSorcery.js.
 */
import { CONFIG } from '../config.js';
import { rand, distToSegment } from '../core/math.js';
import { hitTest } from '../combat/Combat.js';
import { JOINTS } from '../entities/skeleton.js';

const G = CONFIG.world.gravity;

/** Frappe d'une technique : même format qu'un coup (voir combat/moves/registry.js). */
const hit = (def) => Object.freeze({
  height: 'high', reaction: 'hurt', hitstun: 0.25, blockstun: 0.18, hitstop: 0.06, shake: 3,
  knockback: { x: 0, y: 0 }, guardDamage: def.damage * 1.6, ...def,
});

/**
 * unblockable : la garde n'y peut rien ; pierce : traverse l'Infini ;
 * nostun : dégâts sans interrompre la victime ; quiet : effets d'impact discrets.
 */
export const HITS = {
  blue: hit({ id: 'blue', damage: 2, unblockable: true, nostun: true, quiet: true, shake: 0 }),
  red: hit({ id: 'red', damage: 20, guardDamage: 80, knockback: { x: 760, y: 380 }, reaction: 'launch', hitstop: 0.12, shake: 10 }),
  purple: hit({ id: 'purple', damage: 72, knockback: { x: 950, y: 520 }, reaction: 'launch', hitstop: 0.2, shake: 14, unblockable: true, pierce: true }),
  kai: hit({ id: 'kai', damage: 7, guardDamage: 14, knockback: { x: 170, y: 70 }, hitstun: 0.2, hitstop: 0.05, shake: 3 }),
  fuga: hit({ id: 'fuga', damage: 26, guardDamage: 70, knockback: { x: 560, y: 520 }, reaction: 'launch', hitstop: 0.12, shake: 12, burn: 1.4 }),
  flames: hit({ id: 'flames', damage: 3, unblockable: true, nostun: true, quiet: true, shake: 0, burn: 0.6 }),
  shrineSlash: hit({ id: 'shrine', damage: 2.2, unblockable: true, pierce: true, nostun: true, quiet: true, shake: 1 }),
  shrineCleave: hit({ id: 'shrine_cleave', damage: 7, knockback: { x: 180, y: 160 }, unblockable: true, pierce: true, hitstop: 0.05, shake: 4 }),
  frameRush: hit({ id: 'frame_rush', damage: 5, knockback: { x: 60, y: 30 }, hitstun: 0.3, hitstop: 0.03, shake: 3 }),
  world: hit({ id: 'world_slash', damage: 80, knockback: { x: 320, y: 480 }, reaction: 'launch', unblockable: true, pierce: true, hitstop: 0.25, shake: 16 }),
};

/** En pleine incantation « blindée » (territoire…) : rien ne l'interrompt. */
const armored = (f) => f.state === 'cast' && !!f.casting?.tech.armor;

/** Centre du buste d'un combattant. */
export function chestOf(f) {
  const sk = f.skeleton;
  return { x: (sk.neck.x + sk.hip.x) / 2, y: (sk.neck.y + sk.hip.y) / 2 };
}

/** Le point (x, y) est-il dans un bloc plein, contre un mur, ou hors de l'arène ? */
function blocked(world, x, y) {
  const T = world.terrain;
  if (T.isOut(x, y)) return true;
  if (T.walls && (x < world.bounds.minX - 8 || x > world.bounds.maxX + 8)) return true;
  return T.solids.some((f) => x >= f.x1 && x <= f.x2 && y >= f.y && y <= f.y + f.depth);
}

class Spell {
  constructor(kind, owner, x, y) {
    this.kind = kind;
    this.owner = owner;
    this.team = owner.team;
    this.x = x;
    this.y = y;
    this.t = 0;
    this.removed = false;
    this.hits = new Set();
  }

  /** Ennemis du lanceur qu'on peut toucher maintenant. */
  foes(world) {
    return world.fighters.filter((e) => e.alive && e.team !== this.team && !e.held && !e.invuln);
  }
}

// ---- Gojo ------------------------------------------------------------------------

/** Bleu : un point d'attraction qui arrache tout du sol et l'aspire vers lui. */
export class BlueOrb extends Spell {
  constructor(owner, x, y) {
    super('blue', owner, x, y);
    this.life = 1.7;
    this.R = 150; // rayon d'attraction
    this.ticks = new Map();
  }

  get reach() {
    return this.R * Math.min(1, this.t / 0.25);
  }

  update(dt, world) {
    this.t += dt;
    const fx = world.effects;
    if (this.t >= this.life) {
      this.removed = true;
      world.sfx('implode', this.x);
      fx.ring(this.x, this.y, '#9fe2ff', 44);
      fx.sparks(this.x, this.y, '#5ec8ff', 16, 260);
      return;
    }
    const reach = this.reach;
    for (const e of this.foes(world)) {
      if (e.state === 'grabbed' || e.infinityUp || armored(e)) continue;
      const c = e.skeleton.hip;
      const dx = this.x - c.x;
      const dy = this.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > reach) continue;
      if (e.state !== 'hurtair' && e.state !== 'launched') {
        e.onGround = false;
        e.floor = null;
        e.y -= 1;
        e.change('hurtair', { force: 0.4 });
      }
      const speed = Math.min(440, d * 7);
      const k = Math.min(1, dt * 9);
      e.vx += ((dx / d) * speed - e.vx) * k;
      e.vy += ((dy / d) * speed - e.vy) * k - G * dt; // compense la gravité
      if (this.t >= (this.ticks.get(e) ?? 0)) {
        this.ticks.set(e, this.t + 0.3);
        world.strike(this.owner, e, HITS.blue, c.x, c.y);
      }
    }
    // Les armes qui traînent sont aspirées aussi.
    for (const it of world.items) {
      if (it.thrower) continue;
      const dx = this.x - it.x;
      const dy = this.y - it.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > reach) continue;
      const speed = Math.min(400, d * 6);
      const k = Math.min(1, dt * 6);
      it.onGround = false;
      it.vx += ((dx / d) * speed - it.vx) * k;
      it.vy += ((dy / d) * speed - it.vy) * k - G * dt;
      it.spin ||= rand(-10, 10);
    }
  }
}

/** Rouge : une bille de répulsion tirée du bout des doigts, qui explose au contact. */
export class RedShot extends Spell {
  constructor(owner, x, y, dir) {
    super('red', owner, x, y);
    this.dir = dir;
    this.vx = dir * 980;
    this.range = 520;
    this.traveled = 0;
    this.prevX = x;
    this.dangerous = true;
  }

  update(dt, world) {
    this.t += dt;
    this.prevX = this.x;
    this.x += this.vx * dt;
    this.traveled += Math.abs(this.vx * dt);
    if (this.traveled > this.range || blocked(world, this.x, this.y)) return this.#explode(world);
    const a = { x: this.prevX, y: this.y };
    const b = { x: this.x, y: this.y };
    if (this.foes(world).some((e) => hitTest(a, b, 9, e.skeleton))) this.#explode(world);
  }

  #explode(world) {
    this.removed = true;
    const fx = world.effects;
    world.sfx('explosion_red', this.x);
    fx.ring(this.x, this.y, '#ff3048', 48);
    fx.ring(this.x, this.y, '#ffffff', 24);
    fx.sparks(this.x, this.y, '#ff4d5e', 26, 520);
    fx.sparks(this.x, this.y, '#ffd0d6', 10, 380);
    fx.flash = Math.max(fx.flash, 0.16);
    fx.addShake(9);
    for (const e of this.foes(world)) {
      const c = chestOf(e);
      if (Math.hypot(c.x - this.x, c.y - this.y) > 64) continue;
      world.strike(this.owner, e, HITS.red, c.x, c.y, Math.sign(c.x - this.x) || this.dir);
    }
  }
}

/** Violet : Bleu et Rouge fusionnés, une sphère qui efface tout sur son passage. */
export class HollowPurple extends Spell {
  constructor(owner, x, y, dir) {
    super('purple', owner, x, y);
    this.dir = dir;
    this.vx = dir * 620;
    this.radius = 10;
    this.startX = x;
    this.dangerous = true;
  }

  update(dt, world) {
    this.t += dt;
    this.radius = Math.min(36, 10 + this.t * 170);
    this.x += this.vx * dt;
    const fx = world.effects;
    fx.addShake(3);
    fx.sparks(this.x - this.dir * this.radius, this.y + rand(-this.radius, this.radius), Math.random() < 0.5 ? '#c08bff' : '#ffffff', 1, 220, -this.dir);
    for (const e of world.fighters) {
      if (!e.alive || e.team === this.team || e.held || this.hits.has(e)) continue;
      const c = chestOf(e);
      if (Math.hypot(c.x - this.x, c.y - this.y) > this.radius + 12) continue;
      if (world.strike(this.owner, e, HITS.purple, c.x, c.y, this.dir)) this.hits.add(e);
    }
    for (const it of world.items) {
      if (Math.hypot(it.x - this.x, it.y - this.y) > this.radius + 8) continue;
      fx.shatter(it, it.weapon.colors.blade);
      it.removed = true;
    }
    if (this.x < -200 || this.x > world.width + 200) this.removed = true;
  }
}

/** Silhouette laissée sur place par une téléportation. */
export class Afterimage extends Spell {
  constructor(owner) {
    super('ghost', owner, owner.x, owner.y);
    this.life = 0.4;
    this.headRadius = owner.skeleton.headRadius;
    this.joints = Object.fromEntries(JOINTS.map((k) => [k, { ...owner.skeleton[k] }]));
  }

  update(dt) {
    this.t += dt;
    if (this.t >= this.life) this.removed = true;
  }
}

// ---- Sukuna ----------------------------------------------------------------------

/** Démantèlement : entaille invisible projetée au loin, qui traverse tout. */
export class DismantleSlash extends Spell {
  constructor(owner, x, y, dir, tilt, delay = 0) {
    super('kai', owner, x, y);
    this.dir = dir;
    this.tilt = tilt;
    this.vx = dir * 1150;
    this.len = 34;
    this.range = 400;
    this.traveled = 0;
    this.delay = delay;
    this.dangerous = true;
  }

  get launched() {
    return this.t >= this.delay;
  }

  ends() {
    const h = this.len / 2;
    const sx = Math.sin(this.tilt) * h * this.dir;
    const sy = Math.cos(this.tilt) * h;
    return [{ x: this.x - sx, y: this.y - sy }, { x: this.x + sx, y: this.y + sy }];
  }

  update(dt, world) {
    this.t += dt;
    if (!this.launched) return;
    const step = this.vx * dt;
    this.x += step;
    this.traveled += Math.abs(step);
    if (this.traveled > this.range || blocked(world, this.x, this.y)) {
      this.removed = true;
      world.effects.sparks(this.x, this.y, '#ffd9e2', 4, 160);
      world.effects.slash(this.x, this.y, Math.PI / 2 + this.tilt, 26, '#ff6b8e');
      return;
    }
    const [a, b] = this.ends();
    for (const e of this.foes(world)) {
      if (this.hits.has(e) || !hitTest(a, b, 3, e.skeleton)) continue;
      this.hits.add(e);
      const c = chestOf(e);
      const result = world.strike(this.owner, e, HITS.kai, c.x, c.y, this.dir);
      if (result === 'infinity') {
        this.removed = true;
        return;
      }
      if (result && result !== 'block') world.effects.slash(c.x, c.y, Math.PI / 2 + this.tilt + rand(-0.3, 0.3), 40, '#ff4f7b');
    }
  }
}

/** Fûga : flèche de feu ; à l'impact, explosion et flammes qui restent au sol. */
export class FugaArrow extends Spell {
  constructor(owner, x, y, vx, vy) {
    super('fuga', owner, x, y);
    this.vx = vx;
    this.vy = vy;
    this.px = x;
    this.py = y;
    this.range = 600;
    this.traveled = 0;
    this.dangerous = true;
  }

  update(dt, world) {
    this.t += dt;
    this.px = this.x;
    this.py = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.traveled += Math.hypot(this.vx, this.vy) * dt;
    world.effects.fire(this.x - Math.sign(this.vx) * 8, this.y, 2);
    const ground = this.vy > 0 && world.terrain.landing(this.x, this.py, this.y, true);
    if (this.traveled > this.range || ground || blocked(world, this.x, this.y)) return this.#explode(world);
    const a = { x: this.px, y: this.py };
    const b = { x: this.x, y: this.y };
    if (this.foes(world).some((e) => hitTest(a, b, 7, e.skeleton))) this.#explode(world);
  }

  #explode(world) {
    this.removed = true;
    const fx = world.effects;
    world.sfx('explosion_fire', this.x);
    fx.fire(this.x, this.y, 70);
    fx.ring(this.x, this.y, '#ffb347', 84);
    fx.ring(this.x, this.y, '#ffffff', 36);
    fx.sparks(this.x, this.y, '#ffd27a', 24, 480);
    fx.flash = Math.max(fx.flash, 0.3);
    fx.addShake(13);
    for (const e of this.foes(world)) {
      const c = chestOf(e);
      if (Math.hypot(c.x - this.x, c.y - this.y) > 95) continue;
      world.strike(this.owner, e, HITS.fuga, c.x, c.y, Math.sign(c.x - this.x) || Math.sign(this.vx));
    }
    const floor = world.terrain.floorBelow(this.x, this.y - 10);
    if (floor && !floor.hazard && floor.y - this.y < 140) world.addSpell(new FireField(this.owner, this.x, floor));
  }
}

/** Flammes au sol laissées par Fûga : brûlent qui s'y tient. */
export class FireField extends Spell {
  constructor(owner, x, floor) {
    super('flames', owner, x, floor.y);
    this.life = 2.2;
    this.x1 = Math.max(floor.x1, x - 70);
    this.x2 = Math.min(floor.x2, x + 70);
    this.ticks = new Map();
  }

  update(dt, world) {
    this.t += dt;
    if (this.t >= this.life) {
      this.removed = true;
      return;
    }
    if (Math.random() < 0.7) world.effects.fire(rand(this.x1, this.x2), this.y - 2, 1);
    for (const e of this.foes(world)) {
      if (e.x < this.x1 || e.x > this.x2 || Math.abs(e.y - this.y) > 14) continue;
      if (this.t < (this.ticks.get(e) ?? 0)) continue;
      this.ticks.set(e, this.t + 0.35);
      world.strike(this.owner, e, HITS.flames, e.x, e.y - 10);
    }
  }
}

/** Tranchant du monde : une coupe qui sépare l'espace lui-même. Rien ne l'arrête. */
export class WorldCut extends Spell {
  constructor(owner, x, y, angle, half) {
    super('worldcut', owner, x, y);
    this.angle = angle;
    this.half = half;
    this.life = 1.1;
    this.done = false;
  }

  ends() {
    const c = Math.cos(this.angle) * this.half;
    const s = Math.sin(this.angle) * this.half;
    return [{ x: this.x - c, y: this.y - s }, { x: this.x + c, y: this.y + s }];
  }

  update(dt, world) {
    this.t += dt;
    if (!this.done) {
      this.done = true;
      const [a, b] = this.ends();
      const fx = world.effects;
      for (const e of world.fighters) {
        if (!e.alive || e.team === this.team || e.held || !hitTest(a, b, 16, e.skeleton)) continue;
        const c = chestOf(e);
        world.strike(this.owner, e, HITS.world, c.x, c.y, Math.sign(e.x - this.owner.x) || this.owner.facing);
      }
      for (const it of world.items) {
        if (distToSegment(it.x, it.y, a, b) > 14) continue;
        fx.shatter(it, it.weapon.colors.blade);
        it.removed = true;
      }
      fx.flash = Math.max(fx.flash, 0.6);
      fx.addShake(16);
    }
    if (this.t >= this.life) this.removed = true;
  }
}

// ---- Territoires -----------------------------------------------------------------

/**
 * Extension du territoire : une zone autour du lanceur où sa technique touche
 * à coup sûr. Se déploie, dure, puis se referme (ou vole en éclats si un autre
 * territoire l'emporte, voir World.#domainClash).
 */
class Domain extends Spell {
  constructor(kind, owner, x, y, R, duration) {
    super(kind, owner, x, y);
    this.domain = true;
    this.R = R;
    this.radius = 0;
    this.duration = duration;
    this.ending = false;
    this.endT = 0;
    this.shattered = false;
    this.groundY = owner.y;
  }

  contains(f) {
    const h = f.skeleton.hip;
    return Math.hypot(h.x - this.x, h.y - this.y) < this.radius;
  }

  update(dt, world) {
    this.t += dt;
    if (this.ending) {
      this.endT += dt;
      if (this.endT >= 0.6) this.removed = true;
      return;
    }
    this.radius = this.R * (1 - (1 - Math.min(1, this.t / 0.4)) ** 3);
    if (!this.owner.alive || this.t >= this.duration) return this.close();
    this.effect(dt, world);
  }

  close() {
    if (this.ending) return;
    this.ending = true;
    this.onClose?.();
  }

  /** Perdu dans un affrontement de territoires : le territoire se brise. */
  shatter(world) {
    if (this.ending) return;
    this.shattered = true;
    this.close();
    world.sfx('glass', this.x);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      world.effects.shatter({ x: this.x + Math.cos(a) * this.radius * 0.8, y: this.y + Math.sin(a) * this.radius * 0.6 }, '#dfe8ff');
    }
  }
}

/** Sphère de l'espace infini (Gojo) : ses ennemis, submergés d'informations, se figent. */
export class UnlimitedVoid extends Domain {
  constructor(owner, x, y) {
    super('void', owner, x, y, 300, 5);
  }

  effect(dt, world) {
    if (this.t < 0.3) return;
    for (const e of world.fighters) {
      if (!e.alive || e.team === this.team || e.held || e.character.heavenly || !this.contains(e)) continue;
      if (e.stunT <= 0) {
        if (BUSY.has(e.state) && !armored(e)) e.change(e.onGround ? 'idle' : 'air');
        world.effects.ring(e.skeleton.head.x, e.skeleton.head.y, '#dff6ff', 14);
      }
      e.stunT = Math.max(e.stunT, 0.35);
    }
  }

  // Après un territoire, la technique est « grillée » un moment : ni sorts ni Infini.
  onClose() {
    this.owner.burnout = Math.max(this.owner.burnout, 3);
  }
}

/** États interrompus net quand on est figé par la Sphère de l'espace infini. */
const BUSY = new Set(['attack', 'cast', 'block', 'blockstun', 'move', 'skid', 'dash', 'jumpsquat', 'emote', 'rest', 'recover', 'pickup', 'weaponthrow', 'grabbing', 'throwing', 'land']);

/** Reliquaire abominable (Sukuna) : sans barrière, tout ce qui est dans le rayon est taillé en pièces. */
export class MalevolentShrine extends Domain {
  constructor(owner, x, y) {
    super('shrine', owner, x, y, 320, 5);
    this.next = 0.35;
    this.nextCleave = 1;
    this.slashFx = 0;
  }

  effect(dt, world) {
    const fx = world.effects;
    // Des entailles zèbrent l'air dans tout le territoire.
    this.slashFx -= dt;
    if (this.slashFx <= 0) {
      this.slashFx = 0.035;
      const a = rand(0, Math.PI * 2);
      const d = Math.sqrt(Math.random()) * this.radius;
      fx.slash(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d * 0.7, rand(0, Math.PI), rand(18, 46), Math.random() < 0.5 ? '#ff6b8e' : '#ffffff');
    }
    if (this.t < this.next) return;
    this.next = this.t + 0.1;
    const cleave = this.t >= this.nextCleave;
    if (cleave) this.nextCleave = this.t + 1;
    for (const e of this.foes(world)) {
      // Restriction céleste : sans énergie occulte, le territoire ne le « voit » pas.
      if (e.character.heavenly || !this.contains(e)) continue;
      const c = chestOf(e);
      const result = world.strike(this.owner, e, cleave ? HITS.shrineCleave : HITS.shrineSlash, c.x, c.y);
      if (result) fx.slash(c.x + rand(-6, 6), c.y + rand(-14, 10), rand(0, Math.PI), cleave ? 50 : 30, '#ff3d6a');
    }
    // Tout ce qui traîne au sol est découpé.
    for (const it of world.items) {
      if (Math.hypot(it.x - this.x, it.y - this.y) > this.radius) continue;
      fx.shatter(it, it.weapon.colors.blade);
      it.removed = true;
    }
  }

  onClose() {
    this.owner.burnout = Math.max(this.owner.burnout, 2);
  }
}
