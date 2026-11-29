/**
 * Les armes. Repère d'angle : direction de la lame = aFf + wpn
 * (0 = vers le bas, 1.57 = devant, 3.14 = vers le haut, au-delà = derrière).
 */
import { defineWeapon } from './registry.js';

const G = 'guard';

// ---- Épée : polyvalente, tranche et estoc -------------------------------------------
defineWeapon({
  id: 'sword', name: 'Épée', kind: 'sword',
  length: 32, grip: 5, weight: 1, durability: 14, throwDamage: 12,
  colors: { blade: '#dfe8f5', handle: '#3a2a1e', accent: '#d4a640' },
  trail: '#cfe6ff',
  guard: { aFu: 0.55, aFf: 1.75, wpn: 1.05, aBu: 0.3, aBf: 1.9 },
  moves: [
    {
      id: 'slash', duration: 0.4, active: [0.38, 0.62], cancel: 0.6, range: [0, 58],
      damage: 12, knockback: { x: 290, y: 120 }, hitstop: 0.08, shake: 5, weight: 3,
      lunge: { at: 0.34, speed: 160 },
      keys: [
        [0, G],
        [0.34, { lean: -0.12, aFu: 2.7, aFf: 3.2, wpn: 1.1, aBu: 0.6, aBf: 1.4 }],
        [0.52, { lean: 0.42, x: 4, aFu: 1.2, aFf: 0.9, wpn: 0.9, lFt: 0.6, lFs: 0.05, lBt: -0.5, lBs: -0.6 }],
        [0.68, { lean: 0.46, x: 4, aFu: 0.6, aFf: 0.3, wpn: 0.8, lFt: 0.6, lFs: 0.05, lBt: -0.5, lBs: -0.6 }],
        [1, G],
      ],
    },
    {
      id: 'thrust', duration: 0.32, active: [0.36, 0.6], cancel: 0.55, range: [0, 66],
      damage: 10, knockback: { x: 330, y: 50 }, hitstop: 0.06, shake: 3, weight: 2,
      lunge: { at: 0.3, speed: 230 },
      keys: [
        [0, G],
        [0.3, { lean: -0.05, x: -3, aFu: 0.4, aFf: 1.3, wpn: 0.2 }],
        [0.46, { lean: 0.45, x: 6, aFu: 1.57, aFf: 1.57, wpn: 0, lFt: 0.7, lFs: 0.05, lBt: -0.6, lBs: -0.5 }],
        [0.64, { lean: 0.42, x: 6, aFu: 1.55, aFf: 1.57, wpn: 0, lFt: 0.7, lFs: 0.05, lBt: -0.6, lBs: -0.5 }],
        [1, G],
      ],
    },
    {
      id: 'rising', duration: 0.44, active: [0.36, 0.6], cancel: 0.8, range: [0, 48],
      damage: 12, knockback: { x: 130, y: 580 }, reaction: 'launch', hitstop: 0.1, shake: 6, weight: 1,
      lunge: { at: 0.3, speed: 150 },
      keys: [
        [0, G],
        [0.32, { lean: 0.35, aFu: 0.2, aFf: 0.2, wpn: 1.2, lFt: 0.7, lFs: -0.2, lBt: -0.45, lBs: -1.0 }],
        [0.52, { lean: -0.2, lift: 6, aFu: 2.6, aFf: 2.9, wpn: 0.5, lFt: 0.3, lFs: 0.05, lBt: -0.25, lBs: -0.35 }],
        [1, G],
      ],
    },
  ],
  air: {
    id: 'air_slash', duration: 0.4, active: [0.2, 0.75], cancel: 1, range: [0, 64],
    damage: 11, knockback: { x: 320, y: 220 }, reaction: 'launch', hitstop: 0.08, shake: 5,
    keys: [
      [0, { anchor: 1, aFu: 2.4, aFf: 2.8, wpn: 1.0 }],
      [0.45, { anchor: 1, lean: 0.5, aFu: 0.8, aFf: 0.6, wpn: 0.8 }],
      [1, { anchor: 1, lean: 0.5, aFu: 0.7, aFf: 0.5, wpn: 0.8 }],
    ],
  },
  combos: [['slash', 'thrust'], ['thrust', 'slash', 'rising']],
});

// ---- Hache : lente, dévastatrice, brise la garde ----------------------------------------
defineWeapon({
  id: 'axe', name: 'Hache', kind: 'axe',
  length: 32, grip: 4, weight: 1.4, durability: 10, throwDamage: 16, dropChance: 0.3, twoHanded: 8,
  colors: { blade: '#c9ced8', handle: '#6b4426', accent: '#2c2f36' },
  trail: '#ffb070',
  guard: { aFu: 0.4, aFf: 1.6, wpn: 1.4, aBu: 0.5, aBf: 1.7 },
  moves: [
    {
      id: 'chop', duration: 0.62, active: [0.5, 0.7], cancel: 0.9, range: [0, 58],
      damage: 20, guardDamage: 55, knockback: { x: 380, y: 220 }, reaction: 'launch',
      hitstop: 0.14, shake: 9, weight: 2, lunge: { at: 0.45, speed: 170 },
      keys: [
        [0, G],
        [0.4, { lean: -0.35, aFu: 2.9, aFf: 3.4, wpn: 1.3, aBu: 2.7, aBf: 3.2 }],
        [0.46, { lean: -0.38, aFu: 3.0, aFf: 3.5, wpn: 1.3, aBu: 2.8, aBf: 3.3 }],
        [0.6, { lean: 0.6, x: 6, aFu: 1.1, aFf: 0.7, wpn: 1.0, aBu: 1.0, aBf: 0.6, lFt: 0.8, lFs: -0.1, lBt: -0.6, lBs: -0.8 }],
        [0.76, { lean: 0.7, x: 6, aFu: 0.5, aFf: 0.2, wpn: 0.9, aBu: 0.5, aBf: 0.2, lFt: 0.8, lFs: -0.1, lBt: -0.6, lBs: -0.8 }],
        [1, G],
      ],
    },
    {
      id: 'sweep', duration: 0.5, active: [0.42, 0.64], cancel: 0.7, range: [0, 56],
      damage: 15, guardDamage: 35, knockback: { x: 430, y: 160 }, hitstop: 0.1, shake: 6, weight: 2,
      lunge: { at: 0.38, speed: 140 },
      keys: [
        [0, G],
        [0.38, { lean: -0.2, x: -3, aFu: -1.3, aFf: -1.2, wpn: 0.2, aBu: -0.6, aBf: -0.3 }],
        [0.56, { lean: 0.4, x: 5, aFu: 1.6, aFf: 1.6, wpn: 0.3, aBu: 1.0, aBf: 1.2, lFt: 0.7, lBt: -0.55, lBs: -0.6 }],
        [0.72, { lean: 0.45, x: 5, aFu: 1.9, aFf: 2.0, wpn: 0.3, aBu: 1.2, aBf: 1.4, lFt: 0.7, lBt: -0.55, lBs: -0.6 }],
        [1, G],
      ],
    },
  ],
  air: {
    id: 'plunge', duration: 0.45, active: [0.25, 0.9], cancel: 1, range: [0, 62],
    damage: 16, knockback: { x: 220, y: -200 }, reaction: 'knockdown', hitstop: 0.12, shake: 8,
    keys: [
      [0, { anchor: 1, aFu: 2.8, aFf: 3.3, wpn: 1.2 }],
      [0.3, { anchor: 1, lean: 0.6, aFu: 1.0, aFf: 0.6, wpn: 0.9 }],
      [1, { anchor: 1, lean: 0.6, aFu: 0.9, aFf: 0.5, wpn: 0.9 }],
    ],
  },
  combos: [['sweep', 'chop']],
});

// ---- Lance : allonge maximale -----------------------------------------------------------
defineWeapon({
  id: 'spear', name: 'Lance', kind: 'spear',
  length: 52, grip: 18, weight: 1, durability: 12, throwDamage: 15, twoHanded: -13,
  colors: { blade: '#d7dde6', handle: '#8a6238', accent: '#c8323a' },
  trail: '#efe6cf',
  guard: { aFu: 1.0, aFf: 1.45, wpn: 0.15, aBu: 0.55, aBf: 1.4 },
  moves: [
    {
      id: 'thrust', duration: 0.34, active: [0.36, 0.6], cancel: 0.55, range: [0, 84],
      damage: 11, knockback: { x: 310, y: 60 }, hitstop: 0.06, shake: 3, weight: 3,
      lunge: { at: 0.3, speed: 200 },
      keys: [
        [0, G],
        [0.3, { lean: -0.1, x: -4, aFu: 0.6, aFf: 1.0, wpn: 0.5, aBu: 0.2, aBf: 0.9 }],
        [0.46, { lean: 0.45, x: 8, aFu: 1.55, aFf: 1.57, wpn: 0, aBu: 1.2, aBf: 1.5, lFt: 0.75, lFs: 0.05, lBt: -0.65, lBs: -0.5 }],
        [0.64, { lean: 0.42, x: 8, aFu: 1.55, aFf: 1.57, wpn: 0, aBu: 1.2, aBf: 1.5, lFt: 0.75, lFs: 0.05, lBt: -0.65, lBs: -0.5 }],
        [1, G],
      ],
    },
    {
      id: 'sweep', duration: 0.5, active: [0.38, 0.66], cancel: 0.8, range: [0, 70],
      damage: 9, knockback: { x: 150, y: 230 }, height: 'low', reaction: 'knockdown', hitstop: 0.08, shake: 4, weight: 1.5,
      keys: [
        [0, G],
        [0.32, { lean: 0.2, aFu: 2.2, aFf: 2.4, wpn: 0.6, aBu: 1.6, aBf: 2.0 }],
        [0.5, { lean: 0.5, aFu: 1.0, aFf: 0.6, wpn: 0.3, aBu: 0.6, aBf: 0.5, lFt: 0.9, lFs: -0.2, lBt: 0.2, lBs: -1.2 }],
        [0.7, { lean: 0.5, aFu: 0.9, aFf: 0.5, wpn: 0.3, aBu: 0.6, aBf: 0.5, lFt: 0.9, lFs: -0.2, lBt: 0.2, lBs: -1.2 }],
        [1, G],
      ],
    },
  ],
  air: {
    id: 'dive', duration: 0.42, active: [0.22, 0.9], cancel: 1, range: [0, 80],
    damage: 12, knockback: { x: 280, y: 120 }, hitstop: 0.08, shake: 4,
    keys: [
      [0, { anchor: 1, aFu: 1.6, aFf: 1.8, wpn: 0 }],
      [0.25, { anchor: 1, lean: 0.45, aFu: 1.0, aFf: 0.7, wpn: 0 }],
      [1, { anchor: 1, lean: 0.45, aFu: 1.0, aFf: 0.7, wpn: 0 }],
    ],
  },
  combos: [['thrust', 'thrust', 'sweep']],
});

// ---- Marteau : très lent, onde de choc au sol --------------------------------------------
defineWeapon({
  id: 'hammer', name: 'Marteau', kind: 'hammer',
  length: 34, grip: 4, weight: 1.6, durability: 8, throwDamage: 18, dropChance: 0.25, twoHanded: 8,
  colors: { blade: '#8c94a6', handle: '#5a3a22', accent: '#d4a640' },
  trail: '#ffd27a',
  guard: { aFu: 0.3, aFf: 2.5, wpn: 1.6, aBu: 0.45, aBf: 2.3 },
  moves: [
    {
      id: 'slam', duration: 0.75, active: [0.55, 0.72], cancel: 1, range: [0, 60],
      damage: 22, guardDamage: 60, knockback: { x: 300, y: 430 }, reaction: 'launch',
      hitstop: 0.16, shake: 12, weight: 2, hitRadius: 6,
      shockwave: { radius: 85, damage: 8, knockback: { x: 220, y: 320 } },
      keys: [
        [0, G],
        [0.45, { lean: -0.4, lift: 3, aFu: 3.0, aFf: 3.3, wpn: 1.4, aBu: 2.8, aBf: 3.2 }],
        [0.62, { lean: 0.75, x: 6, aFu: 0.9, aFf: 0.4, wpn: 0.9, aBu: 0.8, aBf: 0.4, lFt: 0.9, lFs: -0.2, lBt: -0.55, lBs: -1.1 }],
        [0.82, { lean: 0.78, x: 6, aFu: 0.85, aFf: 0.35, wpn: 0.9, aBu: 0.75, aBf: 0.35, lFt: 0.9, lFs: -0.2, lBt: -0.55, lBs: -1.1 }],
        [1, G],
      ],
    },
    {
      id: 'swing', duration: 0.6, active: [0.45, 0.64], cancel: 0.9, range: [0, 52],
      damage: 16, guardDamage: 40, knockback: { x: 470, y: 400 }, reaction: 'launch',
      hitstop: 0.13, shake: 8, weight: 2, hitRadius: 6, lunge: { at: 0.4, speed: 130 },
      keys: [
        [0, G],
        [0.4, { lean: -0.2, x: -3, aFu: -0.9, aFf: -0.4, wpn: 0.2, aBu: -0.5, aBf: -0.2, lFt: 0.5, lBt: -0.4, lBs: -0.8 }],
        [0.56, { lean: 0.3, x: 5, aFu: 1.9, aFf: 2.4, wpn: 0.4, aBu: 1.4, aBf: 2.0, lFt: 0.4, lFs: 0.05, lBt: -0.3, lBs: -0.4 }],
        [0.74, { lean: 0.1, x: 5, aFu: 2.4, aFf: 2.9, wpn: 0.5, aBu: 1.9, aBf: 2.5, lFt: 0.4, lFs: 0.05, lBt: -0.3, lBs: -0.4 }],
        [1, G],
      ],
    },
  ],
  air: {
    id: 'drop', duration: 0.5, active: [0.3, 0.9], cancel: 1, range: [0, 60],
    damage: 18, knockback: { x: 200, y: -250 }, reaction: 'knockdown', hitstop: 0.14, shake: 10, hitRadius: 6,
    keys: [
      [0, { anchor: 1, aFu: 3.0, aFf: 3.3, wpn: 1.3 }],
      [0.35, { anchor: 1, lean: 0.7, aFu: 0.9, aFf: 0.4, wpn: 0.9 }],
      [1, { anchor: 1, lean: 0.7, aFu: 0.85, aFf: 0.35, wpn: 0.9 }],
    ],
  },
  combos: [['swing', 'slam']],
});

// ---- Katana : vif, dégainé éclair qui traverse ---------------------------------------------
defineWeapon({
  id: 'katana', name: 'Katana', kind: 'katana',
  length: 36, grip: 7, weight: 0.9, durability: 16, throwDamage: 10, twoHanded: -5,
  colors: { blade: '#eef3fa', handle: '#2a1420', accent: '#b8202f' },
  trail: '#ff4d6d',
  guard: { aFu: 0.45, aFf: 1.1, wpn: 0.45, aBu: 0.4, aBf: 1.2 },
  moves: [
    {
      id: 'slash', duration: 0.28, active: [0.3, 0.56], cancel: 0.5, range: [0, 56],
      damage: 8, knockback: { x: 210, y: 60 }, hitstop: 0.05, shake: 3, weight: 3,
      lunge: { at: 0.25, speed: 170 },
      keys: [
        [0, G],
        [0.26, { aFu: 2.2, aFf: 2.6, wpn: 0.9 }],
        [0.45, { lean: 0.35, x: 3, aFu: 1.0, aFf: 0.7, wpn: 0.7 }],
        [0.62, { lean: 0.35, x: 3, aFu: 0.9, aFf: 0.6, wpn: 0.7 }],
        [1, G],
      ],
    },
    {
      id: 'iai', duration: 0.44, active: [0.28, 0.52], cancel: 0.8, range: [20, 110],
      damage: 14, knockback: { x: 270, y: 90 }, hitstop: 0.11, shake: 6, weight: 1.5, iai: true,
      lunge: { at: 0.22, speed: 640 },
      keys: [
        [0, G],
        [0.22, { lean: 0.5, x: -2, aFu: -0.2, aFf: 0.3, wpn: 1.2, aBu: 0.1, aBf: 0.6, lFt: 0.9, lFs: -0.3, lBt: -0.6, lBs: -1.1 }],
        [0.4, { lean: 0.25, x: 6, aFu: 1.9, aFf: 2.1, wpn: 0.4, lFt: 0.8, lFs: 0.05, lBt: -0.7, lBs: -0.5 }],
        [0.72, { lean: 0.22, x: 6, aFu: 1.95, aFf: 2.15, wpn: 0.4, lFt: 0.8, lFs: 0.05, lBt: -0.7, lBs: -0.5 }],
        [1, G],
      ],
    },
  ],
  air: {
    id: 'air_slash', duration: 0.34, active: [0.2, 0.7], cancel: 1, range: [0, 60],
    damage: 9, knockback: { x: 280, y: 180 }, hitstop: 0.06, shake: 4,
    keys: [
      [0, { anchor: 1, aFu: 2.4, aFf: 2.8, wpn: 0.8 }],
      [0.35, { anchor: 1, lean: 0.4, aFu: 0.9, aFf: 0.6, wpn: 0.7 }],
      [1, { anchor: 1, lean: 0.4, aFu: 0.85, aFf: 0.55, wpn: 0.7 }],
    ],
  },
  combos: [['slash', 'slash', 'iai']],
});

export { WEAPONS } from './registry.js';
