/** Prises et projections. La prise passe à travers la garde. */
import { defineMove, defineThrow } from './registry.js';
import { registerClip } from '../../anim/library.js';

const HOLD = { lean: 0.15, x: 2, aFu: 1.45, aFf: 1.7, aBu: 1.35, aBf: 1.65, lFt: 0.55, lFs: 0, lBt: -0.4, lBs: -0.65 };

registerClip({ id: 'grab_hold', duration: 0.2, blend: 0.05, keys: [[0, HOLD]] });

defineMove({
  id: 'grab',
  grab: true,
  duration: 0.38, active: [0.26, 0.5], cancel: 1,
  range: [0, 28], striker: 'handF', hitRadius: 6,
  damage: 0, knockback: { x: 0, y: 0 }, hitstop: 0.05,
  lunge: { at: 0.2, speed: 160 },
  keys: [
    [0, 'guard'],
    [0.26, { lean: 0.38, x: 4, aFu: 1.5, aFf: 1.55, aBu: 1.4, aBf: 1.5, lFt: 0.65, lFs: 0.05, lBt: -0.5, lBs: -0.6 }],
    [0.55, { lean: 0.36, x: 4, aFu: 1.45, aFf: 1.5, aBu: 1.35, aBf: 1.45, lFt: 0.62, lFs: 0.05, lBt: -0.5, lBs: -0.6 }],
    [1, 'guard'],
  ],
});

// Jeté devant : on ramène, puis on pousse de tout son poids.
defineThrow({
  id: 'toss',
  duration: 0.55, release: 0.58,
  velocity: { x: 460, y: 360 }, spinRate: -9, damage: 10, shake: 5,
  keys: [
    [0, HOLD],
    [0.35, { lean: -0.15, x: -2, aFu: 0.7, aFf: 1.2, aBu: 0.6, aBf: 1.1, lFt: 0.4, lFs: 0.05, lBt: -0.45, lBs: -0.7 }, null, 'inout'],
    [0.6, { lean: 0.5, x: 5, aFu: 2.0, aFf: 2.1, aBu: 1.9, aBf: 2.0, lFt: 0.75, lFs: 0.1, lBt: -0.6, lBs: -0.6 }, null, 'in'],
    [1, 'guard', null, 'out'],
  ],
});

// Suplex : on cambre en arrière et la victime passe par-dessus la tête.
defineThrow({
  id: 'suplex',
  duration: 0.7, release: 0.66,
  velocity: { x: -380, y: 260 }, spinRate: 10, carrySpin: 1.3, damage: 14, shake: 7,
  keys: [
    [0, HOLD],
    [0.3, { lean: 0.25, aFu: 1.2, aFf: 1.4, aBu: 1.1, aBf: 1.3, lFt: 0.75, lFs: -0.25, lBt: -0.4, lBs: -1.0 }, null, 'inout'],
    [0.66, { lean: -0.95, head: -0.45, aFu: 3.0, aFf: 3.1, aBu: 2.85, aBf: 3.0, lFt: 0.55, lFs: 0.2, lBt: -0.2, lBs: -0.6 }, null, 'in'],
    [0.82, { lean: -0.6, head: -0.3, aFu: 2.6, aFf: 2.8, aBu: 2.5, aBf: 2.7, lFt: 0.5, lFs: 0.1, lBt: -0.25, lBs: -0.6 }, null, 'out'],
    [1, 'guard', null, 'inout'],
  ],
});

// Slam : soulève au-dessus de la tête et écrase au sol devant soi.
defineThrow({
  id: 'slam',
  duration: 0.7, release: 0.62,
  velocity: { x: 140, y: -520 }, spinRate: -6, carrySpin: -0.8, damage: 16, shake: 10,
  keys: [
    [0, HOLD],
    [0.4, { lean: -0.2, lift: 2, aFu: 2.9, aFf: 3.1, aBu: 2.75, aBf: 3.0, lFt: 0.3, lFs: 0.05, lBt: -0.3, lBs: -0.4 }, null, 'inout'],
    [0.62, { lean: 0.75, head: -0.2, aFu: 1.15, aFf: 1.0, aBu: 1.0, aBf: 0.9, lFt: 0.9, lFs: -0.2, lBt: -0.4, lBs: -1.1 }, null, 'in'],
    [1, 'guard', null, 'out'],
  ],
});
