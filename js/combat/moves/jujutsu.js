/** Coups des exorcistes : la pichenette de Gojo, le Découpage de Sukuna. */
import { defineMove } from './registry.js';

// Une simple pichenette… qui envoie valser.
defineMove({
  id: 'gojo_flick',
  duration: 0.28, active: [0.4, 0.6], cancel: 0.7,
  range: [0, 44], striker: 'handF', hitRadius: 8,
  damage: 7, knockback: { x: 560, y: 240 }, reaction: 'launch', hitstop: 0.09, shake: 6,
  lunge: { at: 0.3, speed: 150 }, weight: 1.5,
  keys: [
    [0, 'guard'],
    [0.3, { lean: 0.04, aFu: 1.35, aFf: 2.25 }],
    [0.5, { lean: 0.2, x: 3, aFu: 1.62, aFf: 1.5, lFt: 0.4, lFs: 0.02 }],
    [0.68, { lean: 0.18, x: 3, aFu: 1.6, aFf: 1.55, lFt: 0.4, lFs: 0.02 }],
    [1, 'guard'],
  ],
});

// Découpage : la main tranche, la coupe s'ajuste à la résistance de la cible
// (une part de sa vie maximale s'ajoute aux dégâts).
defineMove({
  id: 'cleave',
  duration: 0.4, active: [0.42, 0.62], cancel: 0.7,
  range: [0, 42], striker: 'handF', hitRadius: 9,
  damage: 9, scaleHp: 0.08, guardDamage: 60, knockback: { x: 300, y: 200 }, reaction: 'launch', hitstop: 0.12, shake: 7,
  lunge: { at: 0.35, speed: 200 }, weight: 1.4, fx: 'cleave',
  keys: [
    [0, 'guard'],
    [0.32, { lean: -0.06, aFu: 2.45, aFf: 2.95, lFt: 0.35, lBt: -0.3 }],
    [0.5, { lean: 0.3, x: 4, aFu: 1.5, aFf: 1.15, aBu: -0.6, aBf: -0.3, lFt: 0.6, lFs: -0.02, lBt: -0.5, lBs: -0.6 }],
    [0.68, { lean: 0.28, x: 4, aFu: 1.4, aFf: 1.0, aBu: -0.6, aBf: -0.3, lFt: 0.6, lFs: -0.02, lBt: -0.5, lBs: -0.6 }],
    [1, 'guard'],
  ],
});

// ---- Sukuna : coups de revers, de coude, de talon -------------------------------

// Revers de la main : la griffe part de l'épaule opposée et fouette vers l'extérieur.
defineMove({
  id: 'sukuna_backhand',
  duration: 0.26, active: [0.38, 0.58], cancel: 0.5,
  range: [0, 46], striker: 'handF', hitRadius: 8,
  damage: 8, knockback: { x: 240, y: 60 }, hitstop: 0.05, shake: 3,
  lunge: { at: 0.3, speed: 160 }, weight: 3,
  keys: [
    [0, 'guard'],
    [0.32, { lean: -0.04, head: -0.1, aFu: 1.15, aFf: 2.75, aBu: -0.5, aBf: -0.3 }],
    [0.5, { lean: 0.24, x: 3, aFu: 1.65, aFf: 1.35, aBu: -0.7, aBf: -0.45, lFt: 0.5, lFs: 0.02 }],
    [0.66, { lean: 0.2, x: 3, aFu: 1.85, aFf: 1.55, aBu: -0.7, aBf: -0.45, lFt: 0.5, lFs: 0.02 }],
    [1, 'guard'],
  ],
});

// Coup de coude : il rentre dans la garde et frappe à bout portant.
defineMove({
  id: 'sukuna_elbow',
  duration: 0.3, active: [0.38, 0.6], cancel: 0.6,
  range: [0, 32], striker: 'elbowF', hitRadius: 9,
  damage: 11, knockback: { x: 290, y: 140 }, reaction: 'launch', hitstop: 0.08, shake: 5,
  lunge: { at: 0.3, speed: 230 }, weight: 2,
  keys: [
    [0, 'guard'],
    [0.3, { lean: -0.1, aFu: 0.35, aFf: 2.85, aBu: -0.6, aBf: -0.4, lFt: 0.4, lBt: -0.35 }],
    [0.48, { lean: 0.38, x: 5, aFu: 1.75, aFf: 3.05, aBu: -0.9, aBf: -0.6, lFt: 0.7, lFs: -0.05, lBt: -0.6, lBs: -0.6 }],
    [0.64, { lean: 0.34, x: 5, aFu: 1.7, aFf: 3.0, aBu: -0.9, aBf: -0.6, lFt: 0.7, lFs: -0.05, lBt: -0.6, lBs: -0.6 }],
    [1, 'guard'],
  ],
});

// Coup de talon : la jambe monte au-dessus de la tête et s'abat.
defineMove({
  id: 'sukuna_heel',
  duration: 0.52, active: [0.46, 0.64], cancel: 0.8,
  range: [0, 46], striker: 'footF', hitRadius: 10,
  damage: 16, knockback: { x: 160, y: 120 }, reaction: 'knockdown', hitstop: 0.11, shake: 8,
  lunge: { at: 0.4, speed: 150 }, weight: 1.3,
  keys: [
    [0, 'guard'],
    [0.3, { lean: -0.3, head: 0.2, aFu: 0.6, aFf: 1.1, aBu: -0.9, aBf: -0.6, lFt: 2.7, lFs: 2.95, lBt: -0.1, lBs: -0.15, lift: 2 }],
    [0.42, { lean: -0.34, head: 0.22, aFu: 0.6, aFf: 1.1, aBu: -0.9, aBf: -0.6, lFt: 2.8, lFs: 3.05, lBt: -0.1, lBs: -0.15, lift: 3 }],
    [0.56, { lean: 0.35, x: 4, aFu: 0.4, aFf: 0.9, aBu: -1.0, aBf: -0.7, lFt: 1.15, lFs: 0.55, lBt: -0.25, lBs: -0.4 }],
    [0.72, { lean: 0.3, x: 4, aFu: 0.4, aFf: 0.9, aBu: -0.9, aBf: -0.6, lFt: 0.9, lFs: 0.2, lBt: -0.3, lBs: -0.5 }],
    [1, 'guard'],
  ],
});

// ---- Naoya : la gifle qui suit la Projection ------------------------------------

defineMove({
  id: 'naoya_slap',
  duration: 0.22, active: [0.32, 0.56], cancel: 0.45,
  range: [0, 44], striker: 'handF', hitRadius: 8,
  damage: 7, knockback: { x: 300, y: 90 }, hitstop: 0.06, shake: 4,
  lunge: { at: 0.25, speed: 200 }, weight: 2,
  keys: [
    [0, 'guard'],
    [0.28, { lean: 0.1, aFu: 1.9, aFf: 2.6, aBu: -0.7, aBf: -0.3 }],
    [0.46, { lean: 0.4, x: 4, aFu: 1.45, aFf: 1.1, aBu: -0.9, aBf: -0.5, lFt: 0.85, lFs: -0.1 }],
    [0.62, { lean: 0.36, x: 4, aFu: 1.3, aFf: 0.9, aBu: -0.9, aBf: -0.5, lFt: 0.85, lFs: -0.1 }],
    [1, 'guard'],
  ],
});
