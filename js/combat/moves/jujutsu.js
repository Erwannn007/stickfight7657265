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
