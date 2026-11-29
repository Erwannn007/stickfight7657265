/**
 * Gardes, blocages et célébrations, propres à chaque style de combat.
 * Les gardes sont des poses COMPLÈTES : elles servent de base aux poses partielles.
 */
import { fillPose } from '../pose.js';

export default {
  // ---- Boxeur : poings hauts, appuis courts et rebondissants ------------
  boxer_guard: fillPose({
    lean: 0.12, head: 0.05,
    aFu: 0.72, aFf: 2.65, aBu: 0.42, aBf: 2.5,
    lFt: 0.38, lFs: 0, lBt: -0.25, lBs: -0.55,
  }),
  boxer_guard_low: { lean: 0.16, lift: -1.4, aFu: 0.66, aFf: 2.58, aBu: 0.36, aBf: 2.42, lFt: 0.48, lFs: -0.1, lBt: -0.2, lBs: -0.68 },
  boxer_guard_shift: { lean: 0.1, x: 1.5, lift: 1.2, aFu: 0.8, aFf: 2.72, aBu: 0.46, aBf: 2.54, lFt: 0.32, lFs: 0.04, lBt: -0.28, lBs: -0.46 },
  boxer_block: {
    lean: 0.22, head: 0.3,
    aFu: 1.0, aFf: 3.05, aBu: 0.75, aBf: 2.95,
    lFt: 0.5, lFs: -0.05, lBt: -0.3, lBs: -0.75,
  },
  boxer_victory_up: {
    lean: -0.05, head: -0.2,
    aFu: 2.9, aFf: 3.1, aBu: 2.7, aBf: 3.0,
    lFt: 0.12, lFs: 0.05, lBt: -0.12, lBs: -0.2,
  },
  boxer_victory_pump: {
    lean: 0.02, head: -0.1,
    aFu: 2.95, aFf: 3.15, aBu: 0.5, aBf: 2.4,
    lFt: 0.18, lFs: 0.02, lBt: -0.15, lBs: -0.3, lift: 3,
  },

  // ---- Ninja : appuis larges et bas, main avant ouverte -----------------
  ninja_guard: fillPose({
    lean: 0.22, head: -0.12,
    aFu: 1.25, aFf: 1.75, aBu: -0.25, aBf: 1.9,
    lFt: 0.75, lFs: -0.05, lBt: -0.62, lBs: -0.95,
  }),
  ninja_guard_low: { lean: 0.27, lift: -1.2, aFu: 1.12, aFf: 1.58, aBu: -0.3, aBf: 1.75, lFt: 0.84, lFs: -0.16, lBt: -0.6, lBs: -1.04 },
  ninja_guard_sway: { lean: 0.17, head: -0.08, aFu: 1.42, aFf: 2.02, aBu: -0.16, aBf: 2.08, lFt: 0.7, lFs: -0.02, lBt: -0.64, lBs: -0.92, x: -1.5 },
  ninja_block: {
    lean: 0.12, head: 0.1,
    aFu: 1.35, aFf: 2.35, aBu: 1.0, aBf: 2.75,
    lFt: 0.85, lFs: -0.1, lBt: -0.6, lBs: -1.0,
  },
  ninja_victory_bow: {
    lean: 0.55, head: 0.3,
    aFu: 0.5, aFf: 2.0, aBu: 0.45, aBf: 2.1,
    lFt: 0.06, lFs: 0.02, lBt: -0.06, lBs: -0.08,
  },
  ninja_victory_stand: {
    lean: -0.02, head: -0.1,
    aFu: 0.8, aFf: 2.4, aBu: 0.7, aBf: 2.6,
    lFt: 0.22, lFs: 0.05, lBt: -0.22, lBs: -0.24,
  },
};
