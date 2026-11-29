/**
 * Catalogue des attaques (data-driven).
 * Pour ajouter un coup : ajouter une entrée, l'IA l'utilisera automatiquement
 * dès que la distance à la cible est dans `range`.
 *
 *  duration   durée totale (s)
 *  active     fenêtre (normalisée 0..1) pendant laquelle le coup peut toucher
 *  range      distance horizontale [min, max] à laquelle l'IA le déclenche
 *  striker    joint qui porte le coup
 *  knockback  vitesse transmise à la cible
 *  lunge      élan vers l'avant au déclenchement
 *  weight     probabilité relative de choix par l'IA
 */
import { POSES, pose } from '../entities/poses.js';

const G = POSES.guard;

export const ATTACKS = Object.freeze({
  jab: {
    id: 'jab',
    duration: 0.36,
    active: [0.3, 0.55],
    range: [0, 34],
    striker: 'handF',
    hitRadius: 7,
    damage: 7,
    knockback: { x: 150, y: 90 },
    cooldown: 0.45,
    lunge: 60,
    shake: 2,
    weight: 3,
    keyframes: [
      [0, G],
      [0.3, pose({ lean: 0.02, aFu: 0.5, aFf: 2.0 })],
      [0.45, pose({ lean: 0.25, aFu: 1.62, aFf: 1.62, aBu: 0.3, aBf: 2.4, lFt: 0.5, lFs: 0.1 })],
      [1, G],
    ],
  },

  kick: {
    id: 'kick',
    duration: 0.55,
    active: [0.38, 0.62],
    range: [10, 38],
    striker: 'footF',
    hitRadius: 8,
    damage: 12,
    knockback: { x: 270, y: 170 },
    cooldown: 0.7,
    lunge: 45,
    shake: 4,
    weight: 2,
    keyframes: [
      [0, G],
      [0.35, pose({ lean: -0.1, lFt: 1.0, lFs: -0.6, aBu: -0.4, aBf: 0 })],
      [0.5, pose({ lean: -0.35, lFt: 1.6, lFs: 1.6, lBt: -0.1, lBs: -0.15, aFu: 0.2, aFf: 1.2, aBu: -0.6, aBf: -0.3 })],
      [1, G],
    ],
  },

  uppercut: {
    id: 'uppercut',
    duration: 0.6,
    active: [0.32, 0.58],
    range: [0, 22],
    striker: 'handF',
    hitRadius: 8,
    damage: 15,
    knockback: { x: 110, y: 430 },
    cooldown: 0.95,
    lunge: 80,
    shake: 6,
    weight: 1,
    keyframes: [
      [0, G],
      [0.32, pose({ lean: 0.3, aFu: 0.15, aFf: 0.9, lFt: 0.55, lFs: -0.15, lBt: -0.45, lBs: -0.95 })],
      [0.5, pose({ lean: -0.15, head: -0.2, aFu: 2.1, aFf: 2.6, lFt: 0.25, lFs: 0.05, lBt: -0.2, lBs: -0.3 })],
      [1, G],
    ],
  },
});

export const ATTACK_LIST = Object.values(ATTACKS);
