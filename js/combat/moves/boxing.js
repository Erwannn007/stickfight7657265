/** Coups de boxe : rapides, enchaînables, gros crochets. */
import { defineMove } from './registry.js';

defineMove({
  id: 'jab',
  duration: 0.24, active: [0.32, 0.55], cancel: 0.5,
  range: [0, 46], striker: 'handF',
  damage: 6, knockback: { x: 170, y: 40 }, hitstun: 0.22, hitstop: 0.045,
  lunge: { at: 0.25, speed: 140 }, weight: 3,
  keys: [
    [0, 'guard'],
    [0.28, { lean: 0.06, aFu: 0.45, aFf: 2.1 }],
    [0.45, { lean: 0.3, x: 3, aFu: 1.6, aFf: 1.6, lFt: 0.52, lFs: 0.05 }],
    [0.6, { lean: 0.28, x: 3, aFu: 1.5, aFf: 1.75, lFt: 0.5, lFs: 0.05 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'cross',
  duration: 0.32, active: [0.38, 0.6], cancel: 0.55,
  range: [0, 50], striker: 'handB',
  damage: 9, knockback: { x: 240, y: 60 }, hitstop: 0.06, shake: 3,
  lunge: { at: 0.3, speed: 190 }, weight: 2.5,
  keys: [
    [0, 'guard'],
    [0.3, { lean: 0.0, aFu: 0.75, aFf: 2.65, aBu: 0.15, aBf: 1.9 }],
    [0.48, { lean: 0.4, x: 4, aFu: 0.5, aFf: 2.7, aBu: 1.62, aBf: 1.58, lFt: 0.58, lFs: 0.05, lBt: -0.5, lBs: -0.5 }],
    [0.62, { lean: 0.36, x: 4, aFu: 0.55, aFf: 2.7, aBu: 1.55, aBf: 1.7, lFt: 0.55, lFs: 0.05, lBt: -0.48, lBs: -0.55 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'hook',
  duration: 0.36, active: [0.4, 0.62], cancel: 0.6,
  range: [0, 44], striker: 'handF', hitRadius: 8,
  damage: 11, knockback: { x: 280, y: 130 }, hitstop: 0.075, shake: 4,
  lunge: { at: 0.35, speed: 150 }, weight: 2,
  keys: [
    [0, 'guard'],
    [0.32, { lean: -0.08, x: -2, aFu: 1.2, aFf: 0.6, lFt: 0.35, lBt: -0.3, lBs: -0.5 }],
    [0.5, { lean: 0.38, x: 3, head: 0.1, aFu: 1.5, aFf: 2.25, aBu: 0.35, aBf: 2.6, lFt: 0.5, lFs: 0, lBt: -0.35, lBs: -0.5 }],
    [0.66, { lean: 0.45, x: 3, aFu: 1.3, aFf: 2.6, aBu: 0.35, aBf: 2.6, lFt: 0.5, lFs: 0, lBt: -0.35, lBs: -0.5 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'uppercut',
  duration: 0.44, active: [0.36, 0.58], cancel: 0.7,
  range: [0, 38], striker: 'handF', hitRadius: 8,
  damage: 13, knockback: { x: 130, y: 580 }, reaction: 'launch', hitstop: 0.1, shake: 6,
  lunge: { at: 0.3, speed: 200 }, weight: 1.2,
  keys: [
    [0, 'guard'],
    [0.32, { lean: 0.32, aFu: 0.15, aFf: 0.9, lFt: 0.6, lFs: -0.2, lBt: -0.45, lBs: -1.0 }],
    [0.5, { lean: -0.15, head: -0.2, x: 3, lift: 4, aFu: 2.3, aFf: 2.8, aBu: 0.3, aBf: 2.3, lFt: 0.25, lFs: 0.05, lBt: -0.25, lBs: -0.35 }],
    [0.7, { lean: -0.1, head: -0.15, x: 3, lift: 2, aFu: 2.5, aFf: 2.95, aBu: 0.35, aBf: 2.4, lFt: 0.3, lFs: 0.05, lBt: -0.25, lBs: -0.4 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'body_blow',
  duration: 0.32, active: [0.38, 0.6], cancel: 0.55,
  range: [0, 48], striker: 'handF', hitRadius: 8,
  damage: 8, knockback: { x: 170, y: 20 }, height: 'low', hitstop: 0.06, shake: 3,
  lunge: { at: 0.3, speed: 170 }, weight: 1.5,
  keys: [
    [0, 'guard'],
    [0.3, { lean: 0.3, aFu: 0.3, aFf: 1.2, lFt: 0.65, lFs: -0.15, lBt: -0.4, lBs: -0.95 }],
    [0.48, { lean: 0.65, head: -0.25, x: 4, aFu: 1.25, aFf: 1.4, lFt: 0.82, lFs: -0.1, lBt: -0.45, lBs: -0.9 }],
    [0.65, { lean: 0.6, head: -0.2, x: 4, aFu: 1.15, aFf: 1.5, lFt: 0.8, lFs: -0.1, lBt: -0.45, lBs: -0.9 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'haymaker',
  duration: 0.62, active: [0.45, 0.62], cancel: 0.85,
  range: [0, 56], striker: 'handF', hitRadius: 9,
  damage: 16, guardDamage: 40, knockback: { x: 520, y: 320 }, reaction: 'launch',
  hitstop: 0.13, shake: 9, lunge: { at: 0.4, speed: 280 }, weight: 0.7,
  keys: [
    [0, 'guard'],
    [0.36, { lean: -0.32, head: -0.1, x: -3, aFu: -1.9, aFf: -1.2, aBu: 0.9, aBf: 2.2, lFt: 0.5, lFs: 0, lBt: -0.45, lBs: -0.6 }],
    [0.42, { lean: -0.3, head: -0.1, x: -3, aFu: -2.05, aFf: -1.35, aBu: 0.9, aBf: 2.2, lFt: 0.5, lFs: 0, lBt: -0.45, lBs: -0.6 }],
    [0.54, { lean: 0.55, x: 6, aFu: 2.0, aFf: 1.4, aBu: -0.4, aBf: 0.6, lFt: 0.72, lFs: 0.1, lBt: -0.6, lBs: -0.7 }],
    [0.72, { lean: 0.65, x: 6, aFu: 0.9, aFf: 0.6, aBu: -0.5, aBf: 0.4, lFt: 0.75, lFs: 0.1, lBt: -0.6, lBs: -0.75 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'dive_punch',
  air: true,
  duration: 0.42, active: [0.25, 0.9], cancel: 1,
  range: [0, 60], striker: 'handF', hitRadius: 9,
  damage: 11, knockback: { x: 320, y: -120 }, reaction: 'knockdown', hitstop: 0.09, shake: 6,
  keys: [
    [0, { anchor: 1, lean: -0.1, aFu: 2.7, aFf: 2.95, lFt: 1.0, lFs: -0.2, lBt: 0.3, lBs: -0.8 }],
    [0.25, { anchor: 1, lean: 0.55, head: -0.3, aFu: 1.1, aFf: 1.0, aBu: -0.8, aBf: -0.3, lFt: 0.4, lFs: -0.3, lBt: -0.3, lBs: -0.9 }],
    [1, { anchor: 1, lean: 0.6, head: -0.3, aFu: 1.0, aFf: 0.95, aBu: -0.9, aBf: -0.4, lFt: 0.35, lFs: -0.3, lBt: -0.35, lBs: -0.9 }],
  ],
});
