/**
 * Poses des exorcistes : Gojo (nonchalant, les mains dans les poches) et
 * Sukuna (arrogant, bras ballants), victoires, étourdissement du territoire.
 */
import { fillPose } from '../pose.js';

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

  // ---- Sukuna : menton haut, bras ballants, appuis larges -------------------
  sukuna_guard: fillPose({
    lean: -0.04, head: -0.12,
    aFu: 0.28, aFf: 0.5, aBu: -0.3, aBf: -0.1,
    lFt: 0.3, lFs: 0.05, lBt: -0.28, lBs: -0.36,
  }),
  sukuna_guard_breathe: { lean: -0.02, head: -0.08, lift: -0.8, aFu: 0.32, aFf: 0.58, aBu: -0.26, aBf: -0.04, lFt: 0.33, lFs: 0.02, lBt: -0.3, lBs: -0.42 },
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
