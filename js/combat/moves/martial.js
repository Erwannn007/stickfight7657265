/** Arts martiaux : paumes, genoux, coups de pied, balayage, coup de pied sauté. */
import { defineMove } from './registry.js';

defineMove({
  id: 'palm',
  duration: 0.24, active: [0.34, 0.56], cancel: 0.5,
  range: [0, 48], striker: 'handF',
  damage: 6, knockback: { x: 210, y: 50 }, hitstop: 0.045,
  lunge: { at: 0.25, speed: 170 }, weight: 3,
  keys: [
    [0, 'guard'],
    [0.28, { lean: 0.1, aFu: 0.9, aFf: 1.3 }],
    [0.45, { lean: 0.38, x: 4, aFu: 1.58, aFf: 1.62, aBu: -0.5, aBf: 1.2, lFt: 0.9, lFs: -0.05 }],
    [0.62, { lean: 0.35, x: 4, aFu: 1.55, aFf: 1.65, aBu: -0.5, aBf: 1.2, lFt: 0.88, lFs: -0.05 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'front_kick',
  duration: 0.34, active: [0.36, 0.6], cancel: 0.55,
  range: [0, 46], striker: 'footF', hitRadius: 8,
  damage: 9, knockback: { x: 300, y: 90 }, hitstop: 0.06, shake: 3,
  lunge: { at: 0.3, speed: 120 }, weight: 2.5,
  keys: [
    [0, 'guard'],
    [0.3, { lean: -0.1, lFt: 1.55, lFs: 0.0, lBt: -0.15, lBs: -0.3, aFu: 1.0, aFf: 2.0 }],
    [0.46, { lean: -0.32, lFt: 1.55, lFs: 1.6, lBt: -0.15, lBs: -0.25, aFu: 0.8, aFf: 1.9, aBu: -0.6, aBf: 0.3 }],
    [0.7, { lean: -0.15, lFt: 1.5, lFs: 0.1, lBt: -0.15, lBs: -0.3, aFu: 1.0, aFf: 2.0 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'roundhouse',
  duration: 0.46, active: [0.38, 0.62], cancel: 0.7,
  range: [0, 48], striker: 'footF', hitRadius: 9,
  damage: 13, knockback: { x: 380, y: 260 }, reaction: 'launch', hitstop: 0.1, shake: 6,
  lunge: { at: 0.3, speed: 160 }, weight: 1.5,
  keys: [
    [0, 'guard'],
    [0.3, { lean: -0.2, lFt: 1.9, lFs: 0.6, lBt: -0.1, lBs: -0.2, aFu: 0.4, aFf: 1.4, aBu: -0.9, aBf: -0.4 }],
    [0.48, { lean: -0.62, head: 0.25, lFt: 2.15, lFs: 2.2, lBt: -0.15, lBs: -0.15, aFu: 0.2, aFf: 1.2, aBu: -1.3, aBf: -0.9 }],
    [0.66, { lean: -0.5, head: 0.2, lFt: 1.9, lFs: 1.7, lBt: -0.15, lBs: -0.15, aFu: 0.25, aFf: 1.2, aBu: -1.2, aBf: -0.8 }],
    [0.85, { lean: 0.0, lFt: 1.0, lFs: -0.3, lBt: -0.3, lBs: -0.6 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'knee',
  duration: 0.3, active: [0.34, 0.6], cancel: 0.6,
  range: [0, 36], striker: 'kneeF', hitRadius: 9,
  damage: 10, knockback: { x: 160, y: 300 }, reaction: 'launch', hitstop: 0.08, shake: 5,
  lunge: { at: 0.25, speed: 220 }, weight: 1.5,
  keys: [
    [0, 'guard'],
    [0.28, { lean: 0.15, aFu: 1.5, aFf: 2.2, aBu: 1.3, aBf: 2.0, lFt: 0.9, lFs: -0.6 }],
    [0.45, { lean: 0.05, x: 3, lift: 6, aFu: 1.5, aFf: 0.7, aBu: 1.3, aBf: 0.6, lFt: 1.95, lFs: -0.2, lBt: -0.2, lBs: -0.3 }],
    [0.65, { lean: 0.1, x: 3, lift: 4, aFu: 1.4, aFf: 0.8, aBu: 1.2, aBf: 0.7, lFt: 1.8, lFs: -0.3, lBt: -0.2, lBs: -0.3 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'sweep',
  duration: 0.48, active: [0.36, 0.66], cancel: 0.8,
  range: [0, 34], striker: 'footF', hitRadius: 10,
  damage: 8, knockback: { x: 130, y: 220 }, height: 'low', reaction: 'knockdown', hitstop: 0.08, shake: 4,
  weight: 1.2,
  keys: [
    [0, 'guard'],
    [0.3, { lean: 0.55, head: -0.2, aFu: 0.6, aFf: 0.3, aBu: 0.1, aBf: 0.2, lFt: 1.2, lFs: -0.3, lBt: 0.8, lBs: -1.35 }],
    [0.5, { lean: 0.8, head: -0.4, aFu: 0.2, aFf: 0, aBu: -0.5, aBf: -0.1, lFt: 1.5, lFs: 1.57, lBt: 1.25, lBs: -1.35 }],
    [0.7, { lean: 0.78, head: -0.4, aFu: 0.2, aFf: 0, aBu: -0.5, aBf: -0.1, lFt: 1.45, lFs: 1.52, lBt: 1.25, lBs: -1.35 }],
    [1, 'guard'],
  ],
});

defineMove({
  id: 'flying_kick',
  air: true,
  duration: 0.5, active: [0.18, 0.9], cancel: 1,
  range: [0, 70], striker: 'footF', hitRadius: 10,
  damage: 14, knockback: { x: 440, y: 260 }, reaction: 'launch', hitstop: 0.11, shake: 7,
  keys: [
    [0, { anchor: 1, lean: 0.1, lFt: 1.3, lFs: 0.2, lBt: 0.8, lBs: -0.6, aFu: 1.5, aFf: 2.5 }],
    [0.18, { anchor: 1, lean: -0.38, lFt: 1.52, lFs: 1.52, lBt: 0.9, lBs: -0.5, aFu: -0.6, aFf: 0.2, aBu: -1.5, aBf: -1.0 }],
    [1, { anchor: 1, lean: -0.42, lFt: 1.5, lFs: 1.5, lBt: 0.85, lBs: -0.55, aFu: -0.7, aFf: 0.1, aBu: -1.6, aBf: -1.1 }],
  ],
});
