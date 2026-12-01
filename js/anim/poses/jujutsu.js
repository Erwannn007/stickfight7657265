/**
 * Poses des exorcistes : Gojo (nonchalant, les mains dans les poches),
 * Sukuna (prédateur sûr de lui), Naoya (tout en vitesse), Toji (bête de
 * combat), victoires, démarches, étourdissement du territoire.
 */
import { fillPose } from '../pose.js';
import { makeCycle, RUN_LEGS, RUN_LIFT, WALK_LEGS } from './locomotion.js';

const scale = (legs, k) => legs.map(([t, s]) => [t * k, s * k]);

export default {
  // ---- Gojo : debout, détendu, mains dans les poches -----------------------
  gojo_guard: fillPose({
    lean: -0.03, head: 0.06,
    aFu: -0.18, aFf: 0.38, aBu: 0.08, aBf: 0.5,
    lFt: 0.16, lFs: 0.06, lBt: -0.14, lBs: -0.14,
  }),
  gojo_guard_sway: { lean: -0.05, head: 0.12, lift: -0.6, aFu: -0.2, aFf: 0.36, aBu: 0.06, aBf: 0.48, lFt: 0.18, lFs: 0.04, lBt: -0.15, lBs: -0.18 },
  // Paume tendue : de toute façon, rien ne le touche.
  gojo_block: {
    lean: -0.02, head: 0.04,
    aFu: 1.25, aFf: 2.2, aBu: 0.08, aBf: 0.5,
    lFt: 0.3, lFs: 0.02, lBt: -0.22, lBs: -0.3,
  },
  // Victoire : le « V » de la main près du visage, l'autre main en poche.
  gojo_victory_a: {
    lean: -0.06, head: 0.14,
    aFu: 1.0, aFf: 2.75, aBu: 0.08, aBf: 0.5,
    lFt: 0.14, lFs: 0.05, lBt: -0.14, lBs: -0.16,
  },
  gojo_victory_b: {
    lean: -0.08, head: 0.2, lift: 0.8,
    aFu: 1.05, aFf: 2.85, aBu: 0.06, aBf: 0.48,
    lFt: 0.15, lFs: 0.05, lBt: -0.15, lBs: -0.18,
  },

  // ---- Sukuna : menton haut, main avant ouverte comme une griffe, l'autre en arrière ----
  sukuna_guard: fillPose({
    lean: -0.05, head: -0.14,
    aFu: 0.22, aFf: 1.05, aBu: -0.42, aBf: -0.22,
    lFt: 0.34, lFs: 0.06, lBt: -0.3, lBs: -0.42,
  }),
  sukuna_guard_breathe: { lean: -0.03, head: -0.1, lift: -0.8, aFu: 0.26, aFf: 1.15, aBu: -0.38, aBf: -0.16, lFt: 0.36, lFs: 0.03, lBt: -0.32, lBs: -0.47 },
  // Tête penchée, regard méprisant.
  sukuna_guard_tilt: { lean: -0.08, head: -0.28, aFu: 0.18, aFf: 0.95, aBu: -0.46, aBf: -0.26, lFt: 0.33, lFs: 0.06, lBt: -0.3, lBs: -0.42 },
  // Avant-bras croisés devant le visage.
  sukuna_block: {
    lean: 0.1, head: 0.2,
    aFu: 1.15, aFf: 2.6, aBu: 0.95, aBf: 2.85,
    lFt: 0.4, lFs: -0.02, lBt: -0.3, lBs: -0.55,
  },
  // Victoire : bras écartés, tête renversée, il éclate de rire.
  sukuna_laugh_a: {
    lean: -0.15, head: -0.5,
    aFu: 2.2, aFf: 2.6, aBu: -2.2, aBf: -2.6,
    lFt: 0.25, lFs: 0.05, lBt: -0.25, lBs: -0.3,
  },
  sukuna_laugh_b: {
    lean: -0.2, head: -0.62, lift: 1.4,
    aFu: 2.3, aFf: 2.75, aBu: -2.3, aBf: -2.75,
    lFt: 0.26, lFs: 0.04, lBt: -0.26, lBs: -0.32,
  },

  // Démarche : buste droit, bras qui balancent avec nonchalance.
  ...makeCycle('walk_sukuna', {
    legs: WALK_LEGS,
    lift: [0, -1, 0, 1, 0, -1, 0, 1],
    body: { head: -0.14 },
    lean: [-0.04, -0.03, -0.04, -0.05, -0.04, -0.03, -0.04, -0.05],
    arms: [[-0.3, -0.12], [-0.18, 0], [0, 0.18], [0.16, 0.38], [0.26, 0.48], [0.16, 0.38], [0, 0.18], [-0.18, 0]],
  }),
  // Course de prédateur : très penché, bras traînant en arrière, mains ouvertes.
  ...makeCycle('run_sukuna', {
    legs: scale(RUN_LEGS, 1.05),
    lift: RUN_LIFT,
    body: { head: -0.4 },
    lean: [0.55, 0.6, 0.58, 0.54, 0.55, 0.6, 0.58, 0.54],
    arms: [[-1.1, -0.7], [-1.0, -0.6], [-0.85, -0.45], [-0.75, -0.35], [-0.7, -0.3], [-0.75, -0.35], [-0.85, -0.45], [-1.0, -0.6]],
  }),

  // ---- Naoya : accroupi, prêt à bondir, mains ouvertes --------------------
  naoya_guard: fillPose({
    lean: 0.26, head: -0.12,
    aFu: 0.9, aFf: 1.6, aBu: -0.6, aBf: 0.2,
    lFt: 0.7, lFs: -0.1, lBt: -0.55, lBs: -0.9,
  }),
  naoya_guard_bounce: { lean: 0.3, head: -0.1, lift: -1.6, aFu: 0.95, aFf: 1.7, aBu: -0.55, aBf: 0.25, lFt: 0.78, lFs: -0.2, lBt: -0.55, lBs: -1.0 },
  naoya_block: {
    lean: 0.15, head: 0.15,
    aFu: 1.3, aFf: 2.6, aBu: 1.0, aBf: 2.7,
    lFt: 0.7, lFs: -0.1, lBt: -0.55, lBs: -0.9,
  },
  // Victoire : mains dans le dos, il toise ses adversaires de haut.
  naoya_victory_a: {
    lean: -0.06, head: -0.22,
    aFu: -0.5, aFf: -1.2, aBu: -0.45, aBf: -1.25,
    lFt: 0.12, lFs: 0.04, lBt: -0.12, lBs: -0.16,
  },
  naoya_victory_b: { lean: -0.08, head: -0.28, lift: 0.6, aFu: -0.52, aFf: -1.22, aBu: -0.47, aBf: -1.27, lFt: 0.13, lFs: 0.04, lBt: -0.13, lBs: -0.17 },
  // Entre deux images : figé dans l'élan, buste couché, bras en arrière.
  naoya_blur: {
    lean: 0.7, head: -0.5,
    aFu: -1.6, aFf: -1.4, aBu: -1.8, aBf: -1.6,
    lFt: 1.0, lFs: 0.2, lBt: -0.7, lBs: -1.2,
  },

  // ---- Toji : garde basse de chasseur ---------------------------------------
  toji_guard: fillPose({
    lean: 0.3, head: -0.15,
    aFu: 0.6, aFf: 1.3, aBu: -0.3, aBf: 0.9,
    lFt: 0.75, lFs: -0.1, lBt: -0.6, lBs: -1.0,
  }),
  toji_block: {
    lean: 0.2, head: 0.15,
    aFu: 1.2, aFf: 2.6, aBu: 1.0, aBf: 2.7,
    lFt: 0.75, lFs: -0.1, lBt: -0.6, lBs: -1.0,
  },
  // Victoire : une main derrière la nuque, désinvolte.
  toji_victory_a: {
    lean: -0.02, head: 0.18,
    aFu: 2.6, aFf: 3.7, aBu: 0.1, aBf: 0.3,
    lFt: 0.15, lFs: 0.05, lBt: -0.14, lBs: -0.18,
  },
  toji_victory_b: { lean: -0.04, head: 0.24, lift: 0.5, aFu: 2.65, aFf: 3.75, aBu: 0.08, aBf: 0.28, lFt: 0.15, lFs: 0.05, lBt: -0.15, lBs: -0.2 },

  // ---- Sphère de l'espace infini : figé, le regard perdu dans le vide --------
  void_stun_a: {
    lean: -0.08, head: -0.45,
    aFu: 0.18, aFf: 0.1, aBu: -0.14, aBf: -0.06,
    lFt: 0.08, lFs: 0.04, lBt: -0.08, lBs: -0.06,
  },
  void_stun_b: {
    lean: -0.1, head: -0.52, lift: -0.4,
    aFu: 0.24, aFf: 0.18, aBu: -0.2, aBf: -0.1,
    lFt: 0.09, lFs: 0.05, lBt: -0.09, lBs: -0.08,
  },
};
