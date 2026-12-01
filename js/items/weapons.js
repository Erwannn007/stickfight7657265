/**
 * Les armes, maniées à UNE main : la main libre (bras arrière) sert de
 * contrepoids — tendue vers la cible pendant l'armé, rejetée en arrière à la
 * frappe — ce qui donne l'impression de puissance.
 *
 * Chaque coup suit le même schéma organique :
 *   garde → ARMÉ (le corps s'enroule, poids sur la jambe arrière)
 *         → FRAPPE (explosive, fente, buste lancé)
 *         → ACCOMPAGNEMENT (l'arme continue au-delà de la cible)
 *         → RETOUR (on se replace)
 *
 * Repère d'angle : direction de l'arme = aFf + wpn
 * (0 = vers le bas, 1.57 = devant, 3.14 = vers le haut, au-delà = derrière).
 * `follow` règle l'inertie : une arme lourde traîne et fouette.
 */
import { defineWeapon } from './registry.js';

const G = 'guard';

// ---- Épée : polyvalente, tranche et estoc -------------------------------------------
defineWeapon({
  id: 'sword', name: 'Épée', kind: 'sword',
  length: 32, grip: 5, weight: 1, durability: 14, throwDamage: 12,
  colors: { blade: '#dfe8f5', handle: '#3a2a1e', accent: '#d4a640' },
  trail: '#cfe6ff',
  follow: { wpn: [12, 0.62] },
  guard: { lean: 0.1, aFu: 0.35, aFf: 1.45, wpn: 1.5, aBu: 0.9, aBf: 2.2 },
  moves: [
    {
      id: 'slash', duration: 0.46, active: [0.4, 0.62], cancel: 0.66, range: [0, 58],
      damage: 12, knockback: { x: 300, y: 130 }, hitstop: 0.08, shake: 5, weight: 3,
      lunge: { at: 0.38, speed: 180 },
      keys: [
        [0, G],
        [0.22, { lean: -0.2, x: -2, aFu: 2.8, aFf: 3.4, wpn: 1.0, aBu: 1.3, aBf: 1.8, lFt: 0.5, lFs: 0.1, lBt: -0.4, lBs: -0.7 }, null, 'inout'],
        [0.34, { lean: -0.25, x: -2, aFu: 2.95, aFf: 3.55, wpn: 1.05, aBu: 1.4, aBf: 1.9, lFt: 0.5, lFs: 0.1, lBt: -0.42, lBs: -0.75 }, null, 'inout'],
        [0.48, { lean: 0.5, x: 6, aFu: 1.25, aFf: 0.9, wpn: 0.9, aBu: -0.9, aBf: -0.4, lFt: 0.75, lFs: 0.05, lBt: -0.65, lBs: -0.5 }, null, 'in'],
        [0.62, { lean: 0.6, x: 7, aFu: 0.35, aFf: 0.0, wpn: 0.7, aBu: -1.2, aBf: -0.7, lFt: 0.78, lFs: 0.05, lBt: -0.7, lBs: -0.45 }, null, 'out'],
        [0.8, { lean: 0.35, x: 4, aFu: 0.3, aFf: 0.9, wpn: 1.2, aBu: 0.2, aBf: 1.4 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
    {
      id: 'thrust', duration: 0.36, active: [0.36, 0.6], cancel: 0.58, range: [0, 66],
      damage: 10, knockback: { x: 340, y: 50 }, hitstop: 0.06, shake: 3, weight: 2,
      lunge: { at: 0.32, speed: 250 },
      keys: [
        [0, G],
        [0.26, { lean: -0.1, x: -4, aFu: 0.2, aFf: 1.0, wpn: 0.55, aBu: 1.3, aBf: 1.7, lBt: -0.45, lBs: -0.8 }, null, 'inout'],
        [0.44, { lean: 0.5, x: 9, aFu: 1.57, aFf: 1.57, wpn: 0, aBu: -1.3, aBf: -1.0, lFt: 0.95, lFs: 0.1, lBt: -0.85, lBs: -0.35 }, null, 'in'],
        [0.62, { lean: 0.48, x: 9, aFu: 1.55, aFf: 1.57, wpn: 0, aBu: -1.35, aBf: -1.05, lFt: 0.95, lFs: 0.1, lBt: -0.85, lBs: -0.35 }, null, 'out'],
        [0.82, { lean: 0.25, x: 4, aFu: 1.1, aFf: 1.5, wpn: 0.6, aBu: 0.4, aBf: 1.6 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
    {
      id: 'rising', duration: 0.48, active: [0.34, 0.58], cancel: 0.8, range: [0, 48],
      damage: 12, knockback: { x: 130, y: 580 }, reaction: 'launch', hitstop: 0.1, shake: 6, weight: 1,
      lunge: { at: 0.3, speed: 160 },
      keys: [
        [0, G],
        [0.28, { lean: 0.45, lift: -3, aFu: 0.1, aFf: 0.1, wpn: 1.35, aBu: 0.9, aBf: 1.3, lFt: 0.8, lFs: -0.25, lBt: -0.5, lBs: -1.1 }, null, 'inout'],
        [0.46, { lean: -0.25, lift: 7, aFu: 2.7, aFf: 3.0, wpn: 0.55, aBu: -1.0, aBf: -0.5, lFt: 0.35, lFs: 0.05, lBt: -0.3, lBs: -0.5 }, null, 'in'],
        [0.62, { lean: -0.3, lift: 5, aFu: 3.0, aFf: 3.3, wpn: 0.5, aBu: -1.2, aBf: -0.6, lFt: 0.35, lFs: 0.05, lBt: -0.3, lBs: -0.5 }, null, 'out'],
        [1, G, null, 'inout'],
      ],
    },
  ],
  air: {
    id: 'air_slash', duration: 0.42, active: [0.2, 0.75], cancel: 1, range: [0, 64],
    damage: 11, knockback: { x: 320, y: 220 }, reaction: 'launch', hitstop: 0.08, shake: 5,
    keys: [
      [0, { anchor: 1, lean: -0.15, aFu: 2.8, aFf: 3.3, wpn: 1.0, aBu: 1.0, aBf: 1.6, lFt: 1.0, lFs: -0.2, lBt: 0.3, lBs: -0.8 }],
      [0.4, { anchor: 1, lean: 0.6, aFu: 0.6, aFf: 0.2, wpn: 0.8, aBu: -1.2, aBf: -0.6, lFt: 0.5, lFs: 0.1, lBt: -0.3, lBs: -0.9 }],
      [1, { anchor: 1, lean: 0.55, aFu: 0.5, aFf: 0.15, wpn: 0.8, aBu: -1.2, aBf: -0.6, lFt: 0.5, lFs: 0.1, lBt: -0.3, lBs: -0.9 }],
    ],
  },
  combos: [['slash', 'thrust'], ['thrust', 'slash', 'rising']],
});

// ---- Hache : lente, dévastatrice, brise la garde ----------------------------------------
defineWeapon({
  id: 'axe', name: 'Hache', kind: 'axe',
  length: 32, grip: 4, weight: 1.4, durability: 10, throwDamage: 16, dropChance: 0.3,
  colors: { blade: '#c9ced8', handle: '#6b4426', accent: '#2c2f36' },
  trail: '#ffb070',
  follow: { wpn: [8, 0.55], aFu: [11, 0.8] },
  // Au repos, posée sur l'épaule.
  guard: { lean: 0.15, aFu: 0.25, aFf: 2.6, wpn: 1.3, aBu: 0.7, aBf: 1.9 },
  moves: [
    {
      id: 'chop', duration: 0.7, active: [0.5, 0.7], cancel: 0.92, range: [0, 58],
      damage: 20, guardDamage: 55, knockback: { x: 380, y: 220 }, reaction: 'launch',
      hitstop: 0.14, shake: 9, weight: 2, lunge: { at: 0.46, speed: 190 },
      keys: [
        [0, G],
        [0.3, { lean: -0.35, lift: 2, aFu: 3.0, aFf: 3.6, wpn: 1.2, aBu: 1.5, aBf: 2.0, lFt: 0.5, lBt: -0.45, lBs: -0.75 }, null, 'inout'],
        [0.44, { lean: -0.42, lift: 2, aFu: 3.05, aFf: 3.7, wpn: 1.25, aBu: 1.6, aBf: 2.1, lFt: 0.5, lBt: -0.48, lBs: -0.8 }, null, 'inout'],
        [0.56, { lean: 0.7, x: 7, lift: -2, aFu: 1.2, aFf: 0.8, wpn: 1.1, aBu: -1.0, aBf: -0.5, lFt: 0.9, lFs: -0.15, lBt: -0.65, lBs: -0.85 }, null, 'in'],
        [0.7, { lean: 0.85, x: 8, lift: -4, aFu: 0.4, aFf: 0.0, wpn: 1.0, aBu: -1.3, aBf: -0.8, lFt: 0.95, lFs: -0.2, lBt: -0.7, lBs: -0.9 }, null, 'out'],
        [0.86, { lean: 0.5, x: 5, aFu: 0.3, aFf: 1.0, wpn: 1.4, aBu: 0.2, aBf: 1.4 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
    {
      id: 'sweep', duration: 0.56, active: [0.42, 0.64], cancel: 0.75, range: [0, 56],
      damage: 15, guardDamage: 35, knockback: { x: 440, y: 160 }, hitstop: 0.1, shake: 6, weight: 2,
      lunge: { at: 0.4, speed: 160 },
      keys: [
        [0, G],
        [0.32, { lean: -0.15, x: -3, aFu: -1.4, aFf: -1.0, wpn: 0.4, aBu: 1.4, aBf: 1.9, lFt: 0.4, lBt: -0.5, lBs: -0.8 }, null, 'inout'],
        [0.5, { lean: 0.45, x: 6, aFu: 1.65, aFf: 1.6, wpn: 0.35, aBu: -1.0, aBf: -0.4, lFt: 0.75, lFs: 0.05, lBt: -0.6, lBs: -0.55 }, null, 'in'],
        [0.66, { lean: 0.5, x: 7, aFu: 2.3, aFf: 2.6, wpn: 0.4, aBu: -1.3, aBf: -0.7, lFt: 0.75, lFs: 0.05, lBt: -0.6, lBs: -0.55 }, null, 'out'],
        [0.84, { lean: 0.25, aFu: 0.9, aFf: 2.2, wpn: 1.0, aBu: 0.4, aBf: 1.6 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
  ],
  air: {
    id: 'plunge', duration: 0.48, active: [0.25, 0.9], cancel: 1, range: [0, 62],
    damage: 16, knockback: { x: 220, y: -200 }, reaction: 'knockdown', hitstop: 0.12, shake: 8,
    keys: [
      [0, { anchor: 1, lean: -0.25, aFu: 3.0, aFf: 3.6, wpn: 1.2, aBu: 1.2, aBf: 1.8, lFt: 1.0, lFs: -0.3, lBt: 0.4, lBs: -0.8 }],
      [0.3, { anchor: 1, lean: 0.75, aFu: 0.9, aFf: 0.4, wpn: 1.0, aBu: -1.2, aBf: -0.7, lFt: 0.5, lFs: -0.2, lBt: -0.3, lBs: -1.0 }],
      [1, { anchor: 1, lean: 0.75, aFu: 0.85, aFf: 0.35, wpn: 1.0, aBu: -1.2, aBf: -0.7, lFt: 0.5, lFs: -0.2, lBt: -0.3, lBs: -1.0 }],
    ],
  },
  combos: [['sweep', 'chop']],
});

// ---- Lance : allonge maximale -----------------------------------------------------------
defineWeapon({
  id: 'spear', name: 'Lance', kind: 'spear',
  length: 52, grip: 18, weight: 1, durability: 12, throwDamage: 15,
  colors: { blade: '#d7dde6', handle: '#8a6238', accent: '#c8323a' },
  trail: '#efe6cf',
  follow: { wpn: [11, 0.7] },
  guard: { lean: 0.15, aFu: 0.7, aFf: 1.45, wpn: 0.1, aBu: 1.2, aBf: 1.6 },
  moves: [
    {
      id: 'thrust', duration: 0.38, active: [0.36, 0.6], cancel: 0.58, range: [0, 84],
      damage: 11, knockback: { x: 320, y: 60 }, hitstop: 0.06, shake: 3, weight: 3,
      lunge: { at: 0.32, speed: 220 },
      keys: [
        [0, G],
        [0.26, { lean: -0.15, x: -5, aFu: 0.2, aFf: 1.2, wpn: 0.35, aBu: 1.4, aBf: 1.7, lBt: -0.5, lBs: -0.85 }, null, 'inout'],
        [0.42, { lean: 0.55, x: 10, aFu: 1.6, aFf: 1.6, wpn: 0, aBu: -1.3, aBf: -1.0, lFt: 1.0, lFs: 0.1, lBt: -0.85, lBs: -0.35 }, null, 'in'],
        [0.6, { lean: 0.52, x: 10, aFu: 1.6, aFf: 1.6, wpn: 0, aBu: -1.35, aBf: -1.05, lFt: 1.0, lFs: 0.1, lBt: -0.85, lBs: -0.35 }, null, 'out'],
        [0.8, { lean: 0.3, x: 5, aFu: 1.0, aFf: 1.45, wpn: 0.1, aBu: 0.6, aBf: 1.5 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
    {
      id: 'sweep', duration: 0.54, active: [0.4, 0.66], cancel: 0.82, range: [0, 70],
      damage: 9, knockback: { x: 150, y: 230 }, height: 'low', reaction: 'knockdown', hitstop: 0.08, shake: 4, weight: 1.5,
      keys: [
        [0, G],
        [0.3, { lean: 0.1, aFu: 2.6, aFf: 2.8, wpn: 0.3, aBu: 0.8, aBf: 1.4, lFt: 0.5, lBt: -0.4, lBs: -0.7 }, null, 'inout'],
        [0.5, { lean: 0.6, lift: -3, aFu: 0.9, aFf: 0.5, wpn: 0.5, aBu: -1.0, aBf: -0.5, lFt: 1.0, lFs: -0.2, lBt: 0.3, lBs: -1.25 }, null, 'in'],
        [0.68, { lean: 0.62, lift: -3, aFu: 0.6, aFf: 0.2, wpn: 0.5, aBu: -1.2, aBf: -0.6, lFt: 1.0, lFs: -0.2, lBt: 0.3, lBs: -1.25 }, null, 'out'],
        [1, G, null, 'inout'],
      ],
    },
  ],
  air: {
    id: 'dive', duration: 0.44, active: [0.22, 0.9], cancel: 1, range: [0, 80],
    damage: 12, knockback: { x: 280, y: 120 }, hitstop: 0.08, shake: 4,
    keys: [
      [0, { anchor: 1, aFu: 2.0, aFf: 2.2, wpn: 0.2, aBu: 1.0, aBf: 1.6 }],
      [0.22, { anchor: 1, lean: 0.5, aFu: 1.1, aFf: 0.8, wpn: 0, aBu: -1.2, aBf: -0.8 }],
      [1, { anchor: 1, lean: 0.5, aFu: 1.1, aFf: 0.8, wpn: 0, aBu: -1.2, aBf: -0.8 }],
    ],
  },
  combos: [['thrust', 'thrust', 'sweep']],
});

// ---- Marteau : très lent, onde de choc au sol --------------------------------------------
defineWeapon({
  id: 'hammer', name: 'Marteau', kind: 'hammer',
  length: 34, grip: 4, weight: 1.6, durability: 8, throwDamage: 18, dropChance: 0.25,
  colors: { blade: '#8c94a6', handle: '#5a3a22', accent: '#d4a640' },
  trail: '#ffd27a',
  follow: { wpn: [7, 0.5], aFu: [10, 0.8], lean: [7, 0.9] },
  // Au repos, posé sur l'épaule, appuis lourds.
  guard: { lean: 0.18, aFu: 0.3, aFf: 2.7, wpn: 1.5, aBu: 0.8, aBf: 1.8, lFt: 0.45, lBt: -0.3, lBs: -0.65 },
  moves: [
    {
      id: 'slam', duration: 0.8, active: [0.54, 0.72], cancel: 1, range: [0, 60],
      damage: 22, guardDamage: 60, knockback: { x: 300, y: 430 }, reaction: 'launch',
      hitstop: 0.16, shake: 12, weight: 2, hitRadius: 6,
      shockwave: { radius: 85, damage: 8, knockback: { x: 220, y: 320 } },
      keys: [
        [0, G],
        [0.34, { lean: -0.45, lift: 3, aFu: 3.1, aFf: 3.7, wpn: 1.4, aBu: 1.6, aBf: 2.2, lFt: 0.45, lBt: -0.4, lBs: -0.7 }, null, 'inout'],
        [0.48, { lean: -0.5, lift: 4, aFu: 3.15, aFf: 3.8, wpn: 1.45, aBu: 1.7, aBf: 2.3, lFt: 0.45, lBt: -0.42, lBs: -0.72 }, null, 'inout'],
        [0.6, { lean: 0.8, x: 7, lift: -4, aFu: 1.0, aFf: 0.5, wpn: 1.0, aBu: -1.1, aBf: -0.6, lFt: 1.0, lFs: -0.25, lBt: -0.6, lBs: -1.15 }, null, 'in'],
        [0.78, { lean: 0.85, x: 7, lift: -5, aFu: 0.95, aFf: 0.45, wpn: 1.0, aBu: -1.2, aBf: -0.7, lFt: 1.0, lFs: -0.25, lBt: -0.6, lBs: -1.15 }, null, 'out'],
        [0.9, { lean: 0.5, aFu: 0.5, aFf: 1.6, wpn: 1.4, aBu: 0.3, aBf: 1.4 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
    {
      id: 'swing', duration: 0.64, active: [0.44, 0.64], cancel: 0.9, range: [0, 52],
      damage: 16, guardDamage: 40, knockback: { x: 470, y: 400 }, reaction: 'launch',
      hitstop: 0.13, shake: 8, weight: 2, hitRadius: 6, lunge: { at: 0.4, speed: 140 },
      keys: [
        [0, G],
        [0.36, { lean: -0.2, x: -4, lift: -2, aFu: -1.0, aFf: -0.6, wpn: 0.2, aBu: 1.4, aBf: 1.9, lFt: 0.55, lBt: -0.45, lBs: -0.85 }, null, 'inout'],
        [0.54, { lean: 0.35, x: 6, lift: 3, aFu: 2.0, aFf: 2.5, wpn: 0.45, aBu: -1.1, aBf: -0.6, lFt: 0.4, lFs: 0.05, lBt: -0.35, lBs: -0.45 }, null, 'in'],
        [0.72, { lean: 0.05, x: 6, lift: 2, aFu: 2.6, aFf: 3.0, wpn: 0.5, aBu: -1.3, aBf: -0.7, lFt: 0.4, lFs: 0.05, lBt: -0.35, lBs: -0.45 }, null, 'out'],
        [1, G, null, 'inout'],
      ],
    },
  ],
  air: {
    id: 'drop', duration: 0.52, active: [0.3, 0.9], cancel: 1, range: [0, 60],
    damage: 18, knockback: { x: 200, y: -250 }, reaction: 'knockdown', hitstop: 0.14, shake: 10, hitRadius: 6,
    keys: [
      [0, { anchor: 1, lean: -0.3, aFu: 3.1, aFf: 3.7, wpn: 1.3, aBu: 1.3, aBf: 2.0, lFt: 1.1, lFs: -0.3, lBt: 0.4, lBs: -0.9 }],
      [0.35, { anchor: 1, lean: 0.8, aFu: 0.9, aFf: 0.4, wpn: 0.9, aBu: -1.2, aBf: -0.7, lFt: 0.5, lFs: -0.2, lBt: -0.3, lBs: -1.0 }],
      [1, { anchor: 1, lean: 0.8, aFu: 0.85, aFf: 0.35, wpn: 0.9, aBu: -1.2, aBf: -0.7, lFt: 0.5, lFs: -0.2, lBt: -0.3, lBs: -1.0 }],
    ],
  },
  combos: [['swing', 'slam']],
});

// ---- Katana : vif, dégainé éclair qui traverse ---------------------------------------------
defineWeapon({
  id: 'katana', name: 'Katana', kind: 'katana',
  length: 36, grip: 7, weight: 0.9, durability: 16, throwDamage: 10,
  colors: { blade: '#eef3fa', handle: '#2a1420', accent: '#b8202f' },
  trail: '#ff4d6d',
  follow: { wpn: [16, 0.72] },
  // Garde basse, lame à l'horizontale, main libre en avant.
  guard: { lean: 0.2, aFu: 0.4, aFf: 1.0, wpn: 0.55, aBu: 1.0, aBf: 1.8, lFt: 0.6, lFs: -0.05, lBt: -0.45, lBs: -0.8 },
  moves: [
    {
      id: 'slash', duration: 0.3, active: [0.3, 0.56], cancel: 0.5, range: [0, 56],
      damage: 8, knockback: { x: 220, y: 60 }, hitstop: 0.05, shake: 3, weight: 3,
      lunge: { at: 0.26, speed: 180 },
      keys: [
        [0, G],
        [0.2, { lean: 0.0, aFu: 2.4, aFf: 2.9, wpn: 0.9, aBu: 1.2, aBf: 1.6 }, null, 'inout'],
        [0.42, { lean: 0.45, x: 4, aFu: 0.9, aFf: 0.5, wpn: 0.75, aBu: -0.9, aBf: -0.4, lFt: 0.75, lBt: -0.6, lBs: -0.5 }, null, 'in'],
        [0.58, { lean: 0.5, x: 4, aFu: 0.3, aFf: -0.1, wpn: 0.7, aBu: -1.1, aBf: -0.6, lFt: 0.75, lBt: -0.6, lBs: -0.5 }, null, 'out'],
        [0.8, { lean: 0.3, aFu: 0.4, aFf: 0.9, wpn: 0.6, aBu: 0.5, aBf: 1.5 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
    {
      id: 'iai', duration: 0.48, active: [0.28, 0.52], cancel: 0.82, range: [20, 110],
      damage: 14, knockback: { x: 270, y: 90 }, hitstop: 0.11, shake: 6, weight: 1.5, iai: true,
      lunge: { at: 0.22, speed: 660 },
      keys: [
        [0, G],
        [0.2, { lean: 0.55, x: -2, lift: -3, aFu: -0.3, aFf: 0.25, wpn: 1.25, aBu: 0.6, aBf: 1.0, lFt: 1.0, lFs: -0.35, lBt: -0.65, lBs: -1.15 }, null, 'inout'],
        [0.36, { lean: 0.3, x: 8, aFu: 1.95, aFf: 2.2, wpn: 0.45, aBu: -1.4, aBf: -1.0, lFt: 0.9, lFs: 0.05, lBt: -0.8, lBs: -0.45 }, null, 'in'],
        [0.6, { lean: 0.25, x: 8, aFu: 2.5, aFf: 2.8, wpn: 0.45, aBu: -1.5, aBf: -1.1, lFt: 0.9, lFs: 0.05, lBt: -0.8, lBs: -0.45 }, null, 'out'],
        [0.82, { lean: 0.2, aFu: 0.7, aFf: 0.9, wpn: 0.5, aBu: 0.6, aBf: 1.5 }, null, 'inout'],
        [1, G, null, 'inout'],
      ],
    },
  ],
  air: {
    id: 'air_slash', duration: 0.36, active: [0.2, 0.7], cancel: 1, range: [0, 60],
    damage: 9, knockback: { x: 280, y: 180 }, hitstop: 0.06, shake: 4,
    keys: [
      [0, { anchor: 1, aFu: 2.5, aFf: 2.9, wpn: 0.8, aBu: 1.0, aBf: 1.6 }],
      [0.35, { anchor: 1, lean: 0.45, aFu: 0.8, aFf: 0.4, wpn: 0.7, aBu: -1.1, aBf: -0.6 }],
      [1, { anchor: 1, lean: 0.45, aFu: 0.75, aFf: 0.35, wpn: 0.7, aBu: -1.1, aBf: -0.6 }],
    ],
  },
  combos: [['slash', 'slash', 'iai']],
});

// ---- Lance céleste inversée (Toji) : courte lame qui annule les techniques --------
// Ses coups traversent l'Infini (pierce). Réservée à Toji : absente du sélecteur
// et de la pluie d'armes, incassable, jamais lâchée.
defineWeapon({
  id: 'isoh', name: 'Lance céleste inversée', kind: 'isoh', hidden: true,
  length: 30, grip: 6, weight: 1.1, durability: Infinity, throwDamage: 18, dropChance: 0,
  colors: { blade: '#dfe3ec', handle: '#2b2233', accent: '#8f7bd6' },
  trail: '#c4b5fd',
  follow: { wpn: [16, 0.75] },
  guard: { lean: 0.28, aFu: 0.45, aFf: 1.2, wpn: 0.45, aBu: 0.9, aBf: 1.9, lFt: 0.7, lFs: -0.08, lBt: -0.55, lBs: -0.9 },
  moves: [
    {
      id: 'stab', pierce: true, duration: 0.24, active: [0.32, 0.56], cancel: 0.48, range: [0, 60],
      damage: 8, knockback: { x: 240, y: 50 }, hitstop: 0.05, shake: 3, weight: 3,
      lunge: { at: 0.24, speed: 260 },
      keys: [
        [0, G],
        [0.24, { lean: -0.05, x: -3, aFu: 0.25, aFf: 1.0, wpn: 0.5, aBu: 1.2, aBf: 1.7, lBt: -0.5, lBs: -0.85 }, null, 'inout'],
        [0.42, { lean: 0.5, x: 8, aFu: 1.57, aFf: 1.57, wpn: 0, aBu: -1.2, aBf: -0.9, lFt: 0.95, lFs: 0.1, lBt: -0.85, lBs: -0.35 }, null, 'in'],
        [0.6, { lean: 0.48, x: 8, aFu: 1.55, aFf: 1.57, wpn: 0, aBu: -1.25, aBf: -0.95, lFt: 0.95, lFs: 0.1, lBt: -0.85, lBs: -0.35 }, null, 'out'],
        [1, G, null, 'inout'],
      ],
    },
    {
      id: 'rend', pierce: true, multi: true, duration: 0.34, active: [0.34, 0.58], cancel: 0.6, range: [0, 58],
      damage: 11, knockback: { x: 340, y: 220 }, reaction: 'launch', hitstop: 0.09, shake: 6, weight: 2,
      lunge: { at: 0.3, speed: 220 },
      keys: [
        [0, G],
        [0.22, { lean: -0.1, aFu: 2.5, aFf: 3.0, wpn: 0.9, aBu: 1.2, aBf: 1.7 }, null, 'inout'],
        [0.44, { lean: 0.5, x: 5, aFu: 0.9, aFf: 0.4, wpn: 0.8, aBu: -1.0, aBf: -0.5, lFt: 0.8, lBt: -0.65, lBs: -0.5 }, null, 'in'],
        [0.6, { lean: 0.55, x: 5, aFu: 0.25, aFf: -0.2, wpn: 0.75, aBu: -1.2, aBf: -0.7, lFt: 0.8, lBt: -0.65, lBs: -0.5 }, null, 'out'],
        [1, G, null, 'inout'],
      ],
    },
    {
      // Bond éclair : il traverse la distance d'un coup.
      id: 'lunge', pierce: true, multi: true, iai: true, duration: 0.46, active: [0.28, 0.52], cancel: 0.8, range: [24, 120],
      damage: 8, knockback: { x: 280, y: 110 }, hitstop: 0.1, shake: 6, weight: 0.4,
      lunge: { at: 0.2, speed: 680 },
      keys: [
        [0, G],
        [0.18, { lean: 0.6, x: -2, lift: -3, aFu: -0.2, aFf: 0.4, wpn: 1.1, aBu: 0.6, aBf: 1.0, lFt: 1.05, lFs: -0.35, lBt: -0.7, lBs: -1.2 }, null, 'inout'],
        [0.36, { lean: 0.45, x: 9, aFu: 1.6, aFf: 1.55, wpn: 0, aBu: -1.4, aBf: -1.0, lFt: 0.95, lFs: 0.05, lBt: -0.85, lBs: -0.4 }, null, 'in'],
        [0.6, { lean: 0.4, x: 9, aFu: 1.6, aFf: 1.55, wpn: 0, aBu: -1.45, aBf: -1.05, lFt: 0.95, lFs: 0.05, lBt: -0.85, lBs: -0.4 }, null, 'out'],
        [1, G, null, 'inout'],
      ],
    },
  ],
  air: {
    id: 'air_stab', pierce: true, duration: 0.36, active: [0.2, 0.75], cancel: 1, range: [0, 60],
    damage: 11, knockback: { x: 280, y: 160 }, hitstop: 0.06, shake: 4,
    keys: [
      [0, { anchor: 1, aFu: 2.4, aFf: 2.9, wpn: 0.6, aBu: 1.0, aBf: 1.6 }],
      [0.3, { anchor: 1, lean: 0.5, aFu: 1.2, aFf: 1.0, wpn: 0.1, aBu: -1.1, aBf: -0.6 }],
      [1, { anchor: 1, lean: 0.5, aFu: 1.15, aFf: 0.95, wpn: 0.1, aBu: -1.1, aBf: -0.6 }],
    ],
  },
  combos: [['stab', 'stab', 'rend'], ['stab', 'lunge'], ['rend', 'stab', 'stab']],
});

export { WEAPONS } from './registry.js';
