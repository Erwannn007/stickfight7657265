/** Réactions : coups encaissés, projections, chutes, relevés, garde brisée, saisie. */

const HALF_PI = Math.PI / 2;

export default {
  // ---- Coups encaissés au sol --------------------------------------------
  hurt_high_snap: {
    lean: -0.42, head: -0.6, x: -2,
    aFu: -0.35, aFf: 0.5, aBu: -0.95, aBf: -0.4,
    lFt: 0.55, lFs: 0.25, lBt: -0.2, lBs: -0.45,
  },
  hurt_high_recoil: {
    lean: -0.22, head: -0.25,
    aFu: 0.25, aFf: 1.5, aBu: -0.35, aBf: 0.7,
    lFt: 0.45, lFs: 0.1, lBt: -0.25, lBs: -0.55,
  },
  hurt_high_twist: {
    lean: -0.3, head: 0.45, x: -1,
    aFu: 0.9, aFf: 0.3, aBu: -1.3, aBf: -0.8,
    lFt: 0.3, lFs: 0.2, lBt: -0.35, lBs: -0.6,
  },
  hurt_back_push: {
    lean: 0.55, head: -0.5, x: 2,
    aFu: -1.0, aFf: -0.4, aBu: -1.4, aBf: -0.9,
    lFt: 0.65, lFs: 0.35, lBt: -0.15, lBs: -0.5,
  },
  hurt_low_fold: {
    lean: 0.78, head: 0.35,
    aFu: 0.45, aFf: 1.5, aBu: 0.3, aBf: 1.4,
    lFt: 0.6, lFs: -0.05, lBt: -0.35, lBs: -0.75,
  },
  hurt_low_recoil: {
    lean: 0.5, head: 0.15,
    aFu: 0.55, aFf: 1.85, aBu: 0.35, aBf: 1.7,
    lFt: 0.5, lFs: 0, lBt: -0.3, lBs: -0.65,
  },

  // ---- En l'air -----------------------------------------------------------
  hurt_air_arch: {
    anchor: 1, lean: -0.65, head: -0.5,
    aFu: -2.2, aFf: -1.6, aBu: -2.6, aBf: -2.0,
    lFt: 0.8, lFs: 0.5, lBt: 0.3, lBs: -0.1,
  },
  hurt_air_drift: {
    anchor: 1, lean: -0.4, head: -0.3,
    aFu: -1.6, aFf: -0.6, aBu: -2.0, aBf: -1.2,
    lFt: 0.6, lFs: 0.2, lBt: 0.1, lBs: -0.4,
  },
  tumble_ball: {
    anchor: 1, lean: 0.5, head: 0.3,
    aFu: 1.5, aFf: 2.8, aBu: 1.2, aBf: 2.6,
    lFt: 1.7, lFs: 0.3, lBt: 1.4, lBs: 0,
  },
  tumble_open: {
    anchor: 1, lean: -0.2, head: -0.2,
    aFu: 2.6, aFf: 2.6, aBu: -2.4, aBf: -2.2,
    lFt: 0.7, lFs: 0.3, lBt: -0.4, lBs: -0.6,
  },

  // ---- Au sol (corps pivoté de 90°) ---------------------------------------
  lie_back: {
    rot: -HALF_PI, lean: 0, head: 0.15,
    aFu: 2.9, aFf: 3.0, aBu: 0.5, aBf: 0.4,
    lFt: 0.35, lFs: -0.1, lBt: 0.05, lBs: 0,
  },
  lie_back_bounce: {
    rot: -HALF_PI + 0.25, lean: 0.15, head: 0.4,
    aFu: 2.4, aFf: 2.2, aBu: 1.0, aBf: 1.3,
    lFt: 0.9, lFs: 0.5, lBt: 0.5, lBs: 0.3,
  },
  lie_front: {
    rot: HALF_PI, lean: 0, head: -0.3,
    aFu: 2.8, aFf: 2.6, aBu: 0.4, aBf: 0.3,
    lFt: 0.1, lFs: -0.3, lBt: -0.1, lBs: -0.5,
  },
  lie_front_bounce: {
    rot: HALF_PI - 0.25, lean: -0.1, head: -0.5,
    aFu: 2.2, aFf: 2.0, aBu: 0.9, aBf: 0.8,
    lFt: -0.2, lFs: -0.8, lBt: -0.4, lBs: -1.0,
  },
  getup_sit: {
    rot: 0, lean: -0.3, head: 0.2,
    aFu: 0.9, aFf: 1.5, aBu: -0.6, aBf: -0.25,
    lFt: 1.55, lFs: 1.55, lBt: 2.3, lBs: 0.84,
  },
  getup_push: {
    rot: 0.8, lean: 0.3, head: -0.4,
    aFu: 0.6, aFf: 0.5, aBu: 0.4, aBf: 0.3,
    lFt: -0.2, lFs: -0.8, lBt: -0.4, lBs: -1.4,
  },
  getup_kneel: {
    lean: 0.45, head: -0.1,
    aFu: 1.0, aFf: 1.1, aBu: -0.4, aBf: 0.2,
    lFt: 1.35, lFs: -0.1, lBt: 0.25, lBs: -1.5,
  },
  getup_rise: {
    lean: 0.3,
    aFu: 0.8, aFf: 2.0, aBu: 0.3, aBf: 1.8,
    lFt: 0.7, lFs: -0.15, lBt: -0.2, lBs: -0.9,
  },

  // ---- Garde brisée : sonné ------------------------------------------------
  guard_break_fling: {
    lean: -0.45, head: -0.5,
    aFu: 2.4, aFf: 2.9, aBu: -2.0, aBf: -1.6,
    lFt: 0.7, lFs: 0.4, lBt: -0.2, lBs: -0.5,
  },
  dizzy_left: {
    lean: -0.15, head: 0.3,
    aFu: 0.2, aFf: 0.5, aBu: -0.2, aBf: 0.1,
    lFt: 0.3, lFs: 0.1, lBt: -0.2, lBs: -0.4,
  },
  dizzy_right: {
    lean: 0.2, head: -0.3,
    aFu: 0.4, aFf: 0.8, aBu: 0.0, aBf: 0.3,
    lFt: 0.2, lFs: 0.0, lBt: -0.3, lBs: -0.5,
  },

  // ---- Saisi par un adversaire ---------------------------------------------
  grabbed_a: {
    anchor: 1, lean: -0.25, head: -0.3,
    aFu: 1.9, aFf: 2.4, aBu: 1.2, aBf: 2.0,
    lFt: 0.35, lFs: 0.1, lBt: -0.25, lBs: -0.6,
  },
  grabbed_b: {
    anchor: 1, lean: -0.1, head: -0.1,
    aFu: 1.5, aFf: 2.6, aBu: 1.6, aBf: 2.3,
    lFt: 0.1, lFs: -0.4, lBt: 0.15, lBs: -0.2,
  },
  grab_break_push: {
    lean: -0.35, head: -0.2, x: -2,
    aFu: 1.3, aFf: 1.4, aBu: 1.1, aBf: 1.3,
    lFt: 0.6, lFs: 0.3, lBt: -0.3, lBs: -0.6,
  },

  // ---- Repoussé au sol : on freine en raclant le sol de la main --------------
  slide_brace: {
    lean: 0.55, head: -0.15,
    aFu: 1.3, aFf: 1.9, aBu: -0.15, aBf: -0.05,
    lFt: 1.25, lFs: 0.9, lBt: 0.6, lBs: -1.4,
  },
  slide_scrape: {
    lean: 0.6, head: -0.1, lift: -0.6,
    aFu: 1.45, aFf: 2.05, aBu: -0.1, aBf: 0.02,
    lFt: 1.28, lFs: 0.95, lBt: 0.62, lBs: -1.42,
  },

  // ---- Écrasé contre un mur ---------------------------------------------------
  wall_splat: {
    anchor: 1, lean: -0.12, head: -0.35,
    aFu: 2.3, aFf: 2.7, aBu: -2.3, aBf: -2.7,
    lFt: 0.45, lFs: 0.3, lBt: -0.45, lBs: -0.3,
  },
  wall_slump: {
    anchor: 1, lean: 0.25, head: 0.4,
    aFu: 1.0, aFf: 0.6, aBu: -1.0, aBf: -0.6,
    lFt: 0.6, lFs: 0.2, lBt: -0.2, lBs: -0.6,
  },

  // ---- Roulade de réception -----------------------------------------------------
  roll_ball: {
    lean: 0.6, head: 0.45,
    aFu: 1.2, aFf: 2.6, aBu: 1.0, aBf: 2.4,
    lFt: 1.9, lFs: 0.4, lBt: 1.6, lBs: 0.1,
  },

  // ---- Rebords ---------------------------------------------------------------------
  ledge_hang_a: {
    lean: 0.08, head: -0.2,
    aFu: 3.05, aFf: 3.1, aBu: 2.9, aBf: 3.0,
    lFt: 0.15, lFs: 0.05, lBt: -0.1, lBs: -0.25,
  },
  ledge_hang_b: {
    lean: 0.12, head: -0.25,
    aFu: 3.0, aFf: 3.1, aBu: 2.85, aBf: 3.0,
    lFt: -0.1, lFs: -0.25, lBt: 0.15, lBs: 0.05,
  },
  ledge_pull: {
    lean: 0.35, head: -0.3,
    aFu: 2.0, aFf: 3.1, aBu: 1.9, aBf: 3.0,
    lFt: 1.25, lFs: 0.2, lBt: 0.25, lBs: -0.5,
  },
  ledge_kneel: {
    lean: 0.55, head: -0.2,
    aFu: 1.0, aFf: 0.4, aBu: 0.8, aBf: 0.3,
    lFt: 1.4, lFs: -0.1, lBt: 0.3, lBs: -1.4,
  },
  teeter_a: {
    lean: 0.38, head: 0.3,
    aFu: 2.6, aFf: 3.0, aBu: -2.1, aBf: -1.5,
    lFt: 0.18, lFs: 0.1, lBt: -0.32, lBs: -0.45,
  },
  teeter_b: {
    lean: 0.22, head: 0.15,
    aFu: -1.1, aFf: -0.5, aBu: 2.3, aBf: 2.7,
    lFt: 0.22, lFs: 0.12, lBt: -0.3, lBs: -0.4,
  },

  // ---- Fatigue et récupération ---------------------------------------------
  // En combat : garde basse, une main sur le côté, voûté.
  tired_hunch: {
    lean: 0.4, head: 0.25, lift: -1.5,
    aFu: 0.5, aFf: 1.7, aBu: -0.55, aBf: 0.45,
    lFt: 0.42, lFs: 0.02, lBt: -0.26, lBs: -0.58,
  },
  tired_heave: {
    lean: 0.5, head: 0.15, lift: -2.6,
    aFu: 0.42, aFf: 1.45, aBu: -0.5, aBf: 0.5,
    lFt: 0.46, lFs: -0.04, lBt: -0.24, lBs: -0.64,
  },

  // Plié en deux, mains sur les genoux, la tête relevée pour surveiller.
  rest_knees_in: {
    lean: 1.1, head: -0.85, lift: -0.6,
    aFu: -0.48, aFf: -0.42, aBu: -0.56, aBf: -0.42,
    lFt: 0.8, lFs: 0.05, lBt: -0.25, lBs: -0.6,
  },
  rest_knees_out: {
    lean: 1.0, head: -0.72, lift: 0.5,
    aFu: -0.42, aFf: -0.36, aBu: -0.5, aBf: -0.36,
    lFt: 0.74, lFs: 0.06, lBt: -0.24, lBs: -0.55,
  },

  // Debout, mains sur les hanches, tête renversée.
  rest_hips_in: {
    lean: -0.06, head: -0.28,
    aFu: 0.55, aFf: -0.43, aBu: -0.55, aBf: 0.43,
    lFt: 0.22, lFs: 0.05, lBt: -0.22, lBs: -0.26,
  },
  rest_hips_out: {
    lean: 0.06, head: -0.08, lift: -1,
    aFu: 0.6, aFf: -0.38, aBu: -0.5, aBf: 0.48,
    lFt: 0.24, lFs: 0.02, lBt: -0.22, lBs: -0.3,
  },

  // Mains sur la tête, cambré, souffle vers le ciel.
  rest_head_in: {
    lean: -0.18, head: -0.38,
    aFu: 2.4, aFf: 3.9, aBu: -2.4, aBf: 2.37,
    lFt: 0.26, lFs: 0.06, lBt: -0.26, lBs: -0.3,
  },
  rest_head_out: {
    lean: -0.08, head: -0.18, lift: -0.8,
    aFu: 2.3, aFf: 3.85, aBu: -2.3, aBf: 2.42,
    lFt: 0.28, lFs: 0.04, lBt: -0.26, lBs: -0.34,
  },

  recover_stretch: {
    lean: -0.15, head: -0.3, lift: 1,
    aFu: 2.6, aFf: 3.0, aBu: 2.4, aBf: 2.9,
    lFt: 0.2, lFs: 0.05, lBt: -0.2, lBs: -0.25,
  },
  recover_shake: {
    lean: 0.08, head: 0.1,
    aFu: 0.15, aFf: 0.35, aBu: -0.1, aBf: 0.2,
    lFt: 0.25, lFs: 0.05, lBt: -0.22, lBs: -0.3,
  },
  exhausted_slump: {
    lean: 0.65, head: 0.45, lift: -3,
    aFu: 0.2, aFf: 0.4, aBu: 0.1, aBf: 0.3,
    lFt: 0.6, lFs: 0.3, lBt: -0.1, lBs: -0.8,
  },

  // ---- Saisi au doigt ------------------------------------------------------
  held_a: {
    lean: 0, head: 0.2,
    aFu: 2.9, aFf: 3.0, aBu: 2.3, aBf: 2.6,
    lFt: 0.3, lFs: 0, lBt: -0.3, lBs: -0.6,
  },
  held_b: {
    lean: 0.05, head: -0.2,
    aFu: 2.3, aFf: 2.7, aBu: 2.9, aBf: 3.1,
    lFt: -0.3, lFs: -0.6, lBt: 0.3, lBs: 0,
  },
  held_c: {
    lean: -0.05, head: 0,
    aFu: 2.6, aFf: 2.5, aBu: 2.6, aBf: 2.8,
    lFt: 0.1, lFs: -0.4, lBt: 0.05, lBs: -0.2,
  },
};
