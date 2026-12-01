/**
 * Techniques occultes (Jujutsu Kaisen), en version stickman.
 *
 * defineTechnique({
 *   id, name, kanji, color   nom annoncé au lancement (kanji + nom français)
 *   cost, cooldown           énergie occulte dépensée, recharge (s)
 *   duration, release        durée de l'incantation (s), instant du lancer (0..1)
 *   keys                     animation du lanceur (même format qu'un coup)
 *   instant                  sans incantation (téléportation)
 *   domain                   extension du territoire (bandeau, affrontement possible)
 *   eyes                     Gojo retire son bandeau : les Six Yeux apparaissent
 *   aim                      le lanceur se tourne vers sa cible jusqu'au lancer
 *   armor                    l'incantation va à son terme même si on est frappé
 *   ground                   seulement les pieds au sol (par défaut)
 *   canUse(f, target, world) condition stricte
 *   start / during / fire    (f, target, world, data[, t, dt])
 *   ai(ctx)                  envie de l'IA, en « fois par seconde » (0 = jamais) ;
 *                            ctx = { f, target, dist, dy, world, enemies }
 * })
 *
 * Les effets (orbes, projectiles, territoires) sont dans spells.js.
 */
import { registerClip } from '../anim/library.js';
import { clamp, rand } from '../core/math.js';
import {
  BlueOrb, RedShot, HollowPurple, Afterimage, DismantleSlash, FugaArrow,
  WorldCut, UnlimitedVoid, MalevolentShrine, chestOf, HITS,
} from './spells.js';

export const TECHNIQUES = {};

/** Nom de la technique au-dessus du lanceur, ou en bandeau pour un territoire. */
function announce(f, world, tech) {
  if (tech.domain) {
    world.effects.callout('領域展開', { sub: `${tech.kanji} · ${tech.name}`, big: true, color: tech.color });
  } else if (tech.kanji) {
    world.effects.callout(tech.kanji, { sub: tech.name, x: f.x, y: f.skeleton.head.y - 24, color: tech.color, key: f.id });
  }
}

function defineTechnique(def) {
  if (TECHNIQUES[def.id]) console.warn(`[sorcery] technique dupliquée : ${def.id}`);
  const tech = { cooldown: 3, duration: 0.6, release: 0.5, ground: true, announce: 'start', ...def };
  if (tech.keys) tech.clipId = registerClip({ id: `tech:${tech.id}`, duration: tech.duration, blend: 0.06, keys: tech.keys });
  const { start, fire } = def;
  tech.start = (f, target, world, data) => {
    world.sfx(`cast:${tech.id}`, f.x);
    if (tech.eyes) f.eyesT = tech.duration + 1.6;
    if (tech.announce === 'start') announce(f, world, tech);
    start?.(f, target, world, data);
  };
  tech.fire = (f, target, world, data) => {
    world.sfx(`fire:${tech.id}`, f.x);
    if (tech.announce === 'fire') announce(f, world, tech);
    fire(f, target, world, data);
  };
  TECHNIQUES[tech.id] = Object.freeze(tech);
  return tech;
}

/** L'Infini de la cible arrêterait cette technique (sauf si le lanceur s'y est adapté). */
const stopped = (f, target) => target.infinityUp && !f.adapted;
const near = (list, x, y, rx, ry) => list.filter((e) => Math.abs(e.x - x) < rx && Math.abs(e.y - y) < ry).length;
const within = (list, x, y, r) => list.filter((e) => Math.hypot(e.x - x, e.y - y) < r).length;

// ==== Gojo Satoru ===================================================================

/** Téléportation : il disparaît et réapparaît dans le dos de sa cible. */
function blinkSpot(f, target, world) {
  const T = world.terrain;
  for (const x of [target.x - target.facing * 30, target.x + target.facing * 30]) {
    if (x < world.bounds.minX || x > world.bounds.maxX) continue;
    const floor = T.floorAt(x, target.y, 3);
    if (floor && !floor.hazard) return { x, floor };
  }
  return null;
}

defineTechnique({
  id: 'blink',
  name: 'TÉLÉPORTATION',
  instant: true,
  cost: 8,
  cooldown: 2.6,
  canUse: (f, target, world) => target?.alive && target.onGround && !target.held && !!blinkSpot(f, target, world),
  fire(f, target, world) {
    const spot = blinkSpot(f, target, world);
    if (!spot) return;
    const fx = world.effects;
    world.addSpell(new Afterimage(f));
    fx.ring(f.x, f.y - 35, '#bfefff', 20);
    f.x = spot.x;
    f.y = spot.floor.y;
    f.vx = f.vy = 0;
    f.onGround = true;
    f.floor = spot.floor;
    f.setFacing(Math.sign(target.x - f.x) || f.facing);
    f.change('idle');
    fx.ring(f.x, f.y - 35, '#ffffff', 24);
    fx.dust(f.x, f.y, 5, 0, 0.8);
  },
  ai: ({ dist, dy }) => (dist > 170 || (Math.abs(dy) > 60 && dist < 260) ? 1.4 : 0),
});

defineTechnique({
  id: 'blue',
  name: 'BLEU',
  kanji: '蒼',
  color: '#5ec8ff',
  cost: 18,
  cooldown: 4.5,
  duration: 0.55,
  release: 0.5,
  aim: true,
  keys: [
    [0, 'guard'],
    [0.3, { lean: 0.02, head: -0.08, aFu: 2.25, aFf: 2.55, x: 1 }],
    [0.5, { lean: 0.06, head: -0.05, aFu: 1.95, aFf: 2.0, x: 2 }, null, 'in'],
    [0.8, { lean: 0.05, aFu: 1.9, aFf: 1.95, x: 2 }],
    [1, 'guard'],
  ],
  canUse: (f, target) => target?.alive,
  fire(f, target, world) {
    const dir = Math.sign(target.x - f.x) || f.facing;
    world.addSpell(new BlueOrb(f, target.x - dir * 12, target.y - 50));
  },
  ai: ({ f, target, dist, dy, enemies }) => {
    if (dist < 50 || dist > 320 || Math.abs(dy) > 140 || stopped(f, target)) return 0;
    if (target.state === 'hurtair' || target.state === 'launched') return 0;
    const crowd = near(enemies, target.x, target.y, 120, 80);
    return 0.3 + 0.35 * (crowd - 1) + (target.state === 'block' ? 0.4 : 0);
  },
});

defineTechnique({
  id: 'red',
  name: 'ROUGE',
  kanji: '赫',
  color: '#ff4d5e',
  cost: 22,
  cooldown: 4,
  duration: 0.6,
  release: 0.5,
  aim: true,
  keys: [
    [0, 'guard'],
    [0.25, { lean: -0.06, aFu: 0.95, aFf: 1.35, lFt: 0.4, lFs: 0, lBt: -0.32, lBs: -0.45 }],
    [0.5, { lean: 0.16, x: 3, aFu: 1.6, aFf: 1.57, lFt: 0.55, lFs: 0, lBt: -0.42, lBs: -0.55 }, null, 'in'],
    [0.66, { lean: -0.12, x: -2, aFu: 1.95, aFf: 2.25, lFt: 0.45, lBt: -0.38, lBs: -0.5 }],
    [1, 'guard'],
  ],
  during(f, target, world, data, t) {
    const hand = f.skeleton.handF;
    if (t > 0.15 && t < 0.5 && Math.random() < 0.5) world.effects.sparks(hand.x, hand.y, '#ff4d5e', 1, 80);
  },
  fire(f, target, world) {
    const hand = f.skeleton.handF;
    world.addSpell(new RedShot(f, hand.x + f.facing * 6, hand.y, f.facing));
    world.effects.ring(hand.x, hand.y, '#ff4d5e', 22);
    f.vx = -f.facing * 140;
  },
  ai: ({ f, target, dist, dy }) => {
    if (Math.abs(dy) > 30 || dist < 55 || dist > 420 || stopped(f, target)) return 0;
    let r = 0.45;
    if (target.state === 'cast') r += 2.5; // couper une incantation
    const charging = Math.sign(target.vx) === Math.sign(f.x - target.x) && Math.abs(target.vx) > 150;
    if (target.state === 'attack' || charging) r += 0.6;
    return r;
  },
});

defineTechnique({
  id: 'purple',
  name: 'VIOLET',
  kanji: '茈',
  color: '#b26bff',
  cost: 55,
  cooldown: 14,
  duration: 1.5,
  release: 0.72,
  aim: true,
  eyes: true,
  keys: [
    [0, 'guard'],
    // Bras écartés : Rouge au bout des doigts devant, Bleu dans la main arrière.
    [0.18, { lean: -0.04, head: -0.05, aFu: 1.75, aFf: 1.62, aBu: -1.6, aBf: -1.5, lFt: 0.45, lFs: 0, lBt: -0.42, lBs: -0.55 }],
    [0.45, { lean: -0.06, head: -0.08, aFu: 1.8, aFf: 1.7, aBu: -1.65, aBf: -1.6, lFt: 0.47, lFs: 0, lBt: -0.44, lBs: -0.56, lift: -1 }],
    // Les deux mains se rejoignent devant la poitrine : Violet se forme.
    [0.62, { lean: 0.04, aFu: 1.3, aFf: 2.0, aBu: 1.2, aBf: 2.1, lFt: 0.45, lBt: -0.42, lBs: -0.55 }],
    // Poussée vers l'avant.
    [0.72, { lean: 0.22, x: 4, aFu: 1.62, aFf: 1.6, aBu: 1.45, aBf: 1.55, lFt: 0.62, lFs: -0.05, lBt: -0.5, lBs: -0.62 }, null, 'in'],
    [0.86, { lean: 0.2, x: 4, aFu: 1.6, aFf: 1.6, aBu: 1.42, aBf: 1.55, lFt: 0.6, lFs: -0.05, lBt: -0.5, lBs: -0.62 }],
    [1, 'guard'],
  ],
  during(f, target, world, data, t) {
    const sk = f.skeleton;
    const fx = world.effects;
    if (t < 0.6 && Math.random() < 0.6) {
      fx.sparks(sk.handB.x, sk.handB.y, '#5ec8ff', 1, 90);
      fx.sparks(sk.handF.x, sk.handF.y, '#ff4d5e', 1, 90);
    }
    if (t > 0.6 && !data.merged) {
      data.merged = true;
      const x = (sk.handF.x + sk.handB.x) / 2;
      const y = (sk.handF.y + sk.handB.y) / 2;
      fx.ring(x, y, '#d6a8ff', 34);
      fx.flash = Math.max(fx.flash, 0.15);
      fx.addShake(5);
    }
  },
  fire(f, target, world) {
    world.addSpell(new HollowPurple(f, f.x + f.facing * 34, f.y - 44, f.facing));
    world.effects.flash = Math.max(world.effects.flash, 0.4);
    world.effects.addShake(10);
    f.vx = -f.facing * 220;
  },
  ai: ({ f, target, dy, enemies }) => {
    const side = Math.sign(target.x - f.x) || f.facing;
    const line = enemies.filter((e) => Math.sign(e.x - f.x) === side && Math.abs(e.x - f.x) < 700 && Math.abs(e.y - f.y) < 45).length;
    if (!line || Math.abs(dy) > 45) return 0;
    if (line >= 3) return 0.9;
    if (line === 2) return 0.35;
    return target.character.cursed && target.health > target.maxHealth * 0.35 ? 0.2 : 0.03;
  },
});

defineTechnique({
  id: 'void',
  name: 'SPHÈRE DE L’ESPACE INFINI',
  kanji: '無量空処',
  color: '#9fe7ff',
  domain: true,
  eyes: true,
  cost: 70,
  cooldown: 30,
  duration: 0.8,
  release: 0.55,
  armor: true,
  keys: [
    [0, 'guard'],
    // Signe de la main devant le visage, index et majeur croisés.
    [0.3, { lean: 0, head: 0.1, aFu: 0.72, aFf: 2.9, aBu: -0.08, aBf: 0.4 }],
    [0.85, { lean: 0, head: 0.1, aFu: 0.75, aFf: 2.92, aBu: -0.08, aBf: 0.4, lift: -0.5 }],
    [1, 'guard'],
  ],
  fire(f, target, world) {
    world.addSpell(new UnlimitedVoid(f, f.x, f.y - 40));
    world.effects.flash = Math.max(world.effects.flash, 0.5);
    world.effects.addShake(8);
  },
  ai: ({ f, target, dist, enemies }) => {
    const inside = within(enemies.filter((e) => !e.character.heavenly), f.x, f.y, 260);
    if (!inside) return 0;
    if (inside >= 3) return 0.6;
    if (target.character.cursed && dist < 220) return 0.15;
    return inside >= 2 ? 0.15 : 0.02;
  },
});

// ==== Commun : technique inverse (soin) ==============================================

defineTechnique({
  id: 'rct',
  name: 'TECHNIQUE INVERSE',
  kanji: '反転術式',
  color: '#c8ffd9',
  cost: 35,
  cooldown: 16,
  duration: 1.0,
  release: 0.7,
  keys: [
    [0, 'guard'],
    [0.3, { lean: -0.08, head: -0.28, aFu: 0.5, aFf: 0.65, aBu: -0.5, aBf: -0.4 }],
    [0.8, { lean: -0.1, head: -0.3, aFu: 0.52, aFf: 0.7, aBu: -0.52, aBf: -0.42, lift: 1 }],
    [1, 'guard'],
  ],
  during(f, target, world) {
    if (Math.random() < 0.5) world.effects.sparks(f.x + rand(-10, 10), f.y - rand(10, 60), '#c8ffd9', 1, 60);
  },
  fire(f, target, world) {
    f.health = Math.min(f.maxHealth, f.health + f.maxHealth * 0.3);
    world.effects.ring(f.x, f.y - 40, '#c8ffd9', 42);
    world.effects.ring(f.x, f.y - 40, '#ffffff', 24);
  },
  ai: ({ f, enemies }) => {
    if (f.health > f.maxHealth * 0.45) return 0;
    const threatened = enemies.some((e) => Math.abs(e.x - f.x) < 110 && Math.abs(e.y - f.y) < 60 && e.stunT <= 0);
    return threatened ? 0.05 : 1.2;
  },
});

// ==== Ryomen Sukuna ==================================================================

defineTechnique({
  id: 'dismantle',
  name: 'DÉMANTÈLEMENT',
  kanji: '解',
  color: '#ff4f7b',
  cost: 12,
  cooldown: 1.6,
  duration: 0.42,
  release: 0.5,
  aim: true,
  keys: [
    [0, 'guard'],
    [0.3, { lean: -0.08, aFu: 2.6, aFf: 3.0 }],
    [0.5, { lean: 0.16, x: 3, aFu: 1.35, aFf: 1.15 }, null, 'in'],
    [0.72, { lean: 0.12, x: 3, aFu: 1.0, aFf: 0.8 }],
    [1, 'guard'],
  ],
  fire(f, target, world) {
    const hand = f.skeleton.handF;
    [-0.45, 0.1, 0.55].forEach((tilt, k) => {
      world.addSpell(new DismantleSlash(f, hand.x, f.y - 42 + (k - 1) * 14, f.facing, tilt, k * 0.05));
    });
  },
  ai: ({ f, target, dist, dy }) => {
    if (Math.abs(dy) > 35 || dist < 55 || dist > 380) return 0;
    return stopped(f, target) ? 0.25 : 0.8;
  },
});

defineTechnique({
  id: 'fuga',
  name: 'FÛGA',
  kanji: '開',
  color: '#ff8a1e',
  cost: 38,
  cooldown: 9,
  duration: 1.1,
  release: 0.72,
  aim: true,
  keys: [
    [0, 'guard'],
    // Les mains se rejoignent : le feu prend forme.
    [0.25, { lean: 0.05, head: 0.1, aFu: 1.1, aFf: 2.0, aBu: 1.0, aBf: 2.1 }],
    // Arc de feu bandé : bras avant tendu, main arrière tirée contre la poitrine.
    [0.5, { lean: -0.05, aFu: 1.57, aFf: 1.57, aBu: 1.45, aBf: 2.95, lFt: 0.5, lFs: 0, lBt: -0.45, lBs: -0.55 }],
    [0.7, { lean: -0.07, aFu: 1.58, aFf: 1.57, aBu: 1.4, aBf: 3.0, lFt: 0.52, lFs: 0, lBt: -0.46, lBs: -0.56 }],
    // Lâcher : la main arrière part en arrière.
    [0.76, { lean: 0.02, aFu: 1.57, aFf: 1.55, aBu: 0.5, aBf: -0.6, lFt: 0.52, lBt: -0.46, lBs: -0.56 }, null, 'in'],
    [1, 'guard'],
  ],
  during(f, target, world, data, t) {
    const sk = f.skeleton;
    if (Math.random() < 0.8) world.effects.fire(sk.handF.x, sk.handF.y, 1);
    if (t > 0.3 && t < 0.72 && Math.random() < 0.6) world.effects.fire(sk.handB.x, sk.handB.y, 1);
  },
  fire(f, target, world) {
    const hand = f.skeleton.handF;
    let angle = 0;
    if (target?.alive) {
      const c = chestOf(target);
      angle = clamp(Math.atan2(c.y - hand.y, Math.abs(c.x - hand.x) || 1), -0.45, 0.45);
    }
    const speed = 860;
    world.addSpell(new FugaArrow(f, hand.x, hand.y, Math.cos(angle) * speed * f.facing, Math.sin(angle) * speed));
    world.effects.fire(hand.x, hand.y, 12);
  },
  ai: ({ f, target, dist, dy, enemies }) => {
    if (dist < 90 || dist > 480 || Math.abs(dy) > 90 || stopped(f, target)) return 0;
    const crowd = near(enemies, target.x, target.y, 90, 60);
    return 0.18 + 0.3 * (crowd - 1);
  },
});

defineTechnique({
  id: 'shrine',
  name: 'RELIQUAIRE ABOMINABLE',
  kanji: '伏魔御廚子',
  color: '#ff3d6a',
  domain: true,
  cost: 70,
  cooldown: 30,
  duration: 0.8,
  release: 0.55,
  armor: true,
  keys: [
    [0, 'guard'],
    // Mains jointes devant la poitrine (sceau d'Enma).
    [0.3, { lean: 0.04, head: 0.15, aFu: 0.95, aFf: 2.5, aBu: 0.9, aBf: 2.55 }],
    [0.85, { lean: 0.04, head: 0.18, aFu: 0.95, aFf: 2.52, aBu: 0.9, aBf: 2.57, lift: -0.6 }],
    [1, 'guard'],
  ],
  fire(f, target, world) {
    world.addSpell(new MalevolentShrine(f, f.x, f.y - 40));
    world.effects.flash = Math.max(world.effects.flash, 0.35);
    world.effects.addShake(10);
  },
  ai: ({ f, target, dist, enemies }) => {
    const inside = within(enemies.filter((e) => !e.character.heavenly), f.x, f.y, 260);
    if (!inside) return 0;
    if (inside >= 3) return 0.6;
    if (stopped(f, target) && dist < 220) return 0.35;
    // En duel contre un adversaire encore en forme, le territoire vaut le coup.
    if (target.character.cursed && target.health > target.maxHealth * 0.4) return 0.12;
    return inside >= 2 ? 0.15 : 0.03;
  },
});

const CHANT = [[0.06, '龍鱗', 'ÉCAILLES DE DRAGON'], [0.24, '反発', 'CONTRECOUP'], [0.42, '番いの流星', 'MÉTÉORES JUMEAUX']];

defineTechnique({
  id: 'world_slash',
  name: 'LE TRANCHANT QUI SÉPARE LE MONDE',
  kanji: '世界を断つ斬撃',
  color: '#ffffff',
  announce: 'none',
  cost: 75,
  cooldown: 35,
  duration: 1.6,
  release: 0.72,
  aim: true,
  armor: true,
  keys: [
    [0, 'guard'],
    [0.1, { lean: 0.04, head: 0.15, aFu: 0.95, aFf: 2.5, aBu: 0.9, aBf: 2.55 }],
    [0.55, { lean: 0.04, head: 0.15, aFu: 0.95, aFf: 2.52, aBu: 0.9, aBf: 2.57 }],
    [0.64, { lean: -0.12, aFu: 3.0, aFf: 3.4, aBu: -0.5, aBf: -0.2 }],
    [0.72, { lean: 0.28, x: 5, aFu: 1.2, aFf: 0.9, aBu: -0.9, aBf: -0.6, lFt: 0.6, lBt: -0.5, lBs: -0.6 }, null, 'in'],
    [0.88, { lean: 0.26, x: 5, aFu: 1.15, aFf: 0.85, aBu: -0.9, aBf: -0.6, lFt: 0.6, lBt: -0.5, lBs: -0.6 }],
    [1, 'guard'],
  ],
  during(f, target, world, data, t) {
    data.said ??= 0;
    if (data.said < CHANT.length && t >= CHANT[data.said][0]) {
      const [, kanji, name] = CHANT[data.said++];
      world.effects.callout(kanji, { sub: name, x: f.x, y: f.skeleton.head.y - 24, color: '#ffd0d8', life: 0.8, key: f.id });
    }
  },
  fire(f, target, world) {
    const c = target?.alive ? chestOf(target) : { x: f.x + f.facing * 120, y: f.y - 40 };
    world.addSpell(new WorldCut(f, c.x, c.y, -0.32 * f.facing, world.width * 1.5));
    world.effects.callout('世界を断つ斬撃', { sub: 'LE TRANCHANT QUI SÉPARE LE MONDE', big: true, color: '#ffffff', life: 1.8 });
  },
  ai: ({ f, target, dist, enemies }) => {
    if (dist > 420) return 0;
    if (stopped(f, target)) return 0.35;
    const line = near(enemies, target.x, target.y, 160, 40);
    return line >= 3 ? 0.25 : target.character.cursed ? 0.08 : 0.01;
  },
});

// ==== Naoya Zen'in : Projection (24 images par seconde) ==================================

/** Point d'arrivée sûr à côté de la cible (`side` : +1 de l'autre côté, -1 du côté du lanceur). */
function frameSpot(f, target, world, side) {
  const T = world.terrain;
  const from = Math.sign(f.x - target.x) || -target.facing;
  for (const s of [side, -side]) {
    const x = target.x - from * s * 28;
    if (x < world.bounds.minX || x > world.bounds.maxX) continue;
    const floor = T.floorAt(x, target.y, 3);
    if (floor && !floor.hazard) return { x, y: floor.y, floor };
  }
  return null;
}

/** Trajet image par image de (x0, y0) jusqu'au point d'arrivée. */
function framePath(f, to, hops) {
  const path = [];
  for (let k = 1; k <= hops; k++) {
    const t = k / hops;
    path.push({ x: f.x + (to.x - f.x) * t, y: f.y + (to.y - f.y) * t, floor: to.floor });
  }
  return path;
}

defineTechnique({
  id: 'projection',
  name: 'PROJECTION',
  instant: true,
  cost: 9,
  cooldown: 1.5,
  canUse: (f, target, world) => target?.alive && target.onGround && !target.held && Math.abs(target.y - f.y) < 160 && !!frameSpot(f, target, world, 1),
  fire(f, target, world) {
    const spot = frameSpot(f, target, world, 1);
    if (!spot) return;
    const path = framePath(f, spot, 5);
    path[path.length - 1].facing = Math.sign(target.x - spot.x) || f.facing;
    f.change('projection', {
      path,
      onHop: (me) => world.addSpell(new Afterimage(me)),
      onDone: (me) => {
        me.speedT = 2.5;
        me.cooldown = 0;
        me.tryAttack('naoya_slap');
      },
    });
  },
  ai: ({ dist, dy }) => (dist > 80 && dist < 360 && Math.abs(dy) < 160 ? 1.5 : 0),
});

defineTechnique({
  id: 'frame_rush',
  name: 'RAFALE D’IMAGES',
  kanji: '投射呪法',
  color: '#f5c542',
  instant: true,
  announce: 'fire',
  cost: 30,
  cooldown: 8,
  canUse: (f, target, world) => target?.alive && target.onGround && !target.held && Math.abs(target.y - f.y) < 40
    && Math.abs(target.x - f.x) < 240 && !!frameSpot(f, target, world, 1) && !!frameSpot(f, target, world, -1),
  fire(f, target, world) {
    const near = frameSpot(f, target, world, -1);
    const far = frameSpot(f, target, world, 1);
    if (!near || !far) return;
    // Aller-retours à travers la cible : une touche à chaque passage, puis l'image se fige.
    const stops = [far, near, far, near, far];
    const path = [];
    let from = { x: f.x, y: f.y };
    for (const stop of stops) {
      for (let k = 1; k <= 2; k++) {
        const t = k / 2;
        path.push({ x: from.x + (stop.x - from.x) * t, y: from.y + (stop.y - from.y) * t, floor: stop.floor });
      }
      from = stop;
    }
    path[path.length - 1].facing = Math.sign(target.x - far.x) || f.facing;
    f.change('projection', {
      path,
      // Chaque passage frappe tous les ennemis traversés (sur la même hauteur).
      onHop: (me, p) => {
        world.addSpell(new Afterimage(me));
        const x0 = Math.min(me.x, p.x) - 6;
        const x1 = Math.max(me.x, p.x) + 6;
        for (const e of world.enemiesOf(me)) {
          if (e.x < x0 || e.x > x1 || Math.abs(e.y - p.y) > 40) continue;
          const c = chestOf(e);
          world.strike(me, e, HITS.frameRush, c.x, c.y, Math.sign(p.x - me.x) || 1);
          world.effects.slash(c.x, c.y, rand(-0.6, 0.6), 34, '#f5c542');
        }
      },
      onDone: (me) => {
        me.speedT = 2.5;
        if (target.alive) target.freezeFrame(1.2);
      },
    });
  },
  ai: ({ target, dist }) => (dist < 200 && target.frameT <= 0 && target.stunT <= 0 ? 0.6 : 0),
});
