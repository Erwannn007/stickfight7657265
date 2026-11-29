/** Saut : impulsion, envol, montée, sommet, chute, réceptions. */

export default {
  jump_squat: {
    lean: 0.35, head: -0.1,
    aFu: -0.8, aFf: -0.3, aBu: -1.0, aBf: -0.5,
    lFt: 1.15, lFs: -0.35, lBt: 0.55, lBs: -0.95,
  },
  jump_launch: {
    anchor: 0.6, lean: 0.08, head: -0.15,
    aFu: 2.6, aFf: 2.85, aBu: 2.2, aBf: 2.5,
    lFt: 0.05, lFs: -0.1, lBt: -0.25, lBs: -0.45,
  },
  jump_rise: {
    anchor: 1, lean: 0.1,
    aFu: 2.0, aFf: 2.7, aBu: -0.6, aBf: 0.1,
    lFt: 0.95, lFs: -0.25, lBt: 0.25, lBs: -0.95,
  },
  jump_tuck: {
    anchor: 1, lean: 0.18, head: 0.05,
    aFu: 1.4, aFf: 2.6, aBu: 0.9, aBf: 2.3,
    lFt: 1.35, lFs: 0.1, lBt: 0.85, lBs: -0.5,
  },
  jump_open: {
    anchor: 1, lean: 0.08,
    aFu: 1.9, aFf: 2.6, aBu: 1.1, aBf: 2.2,
    lFt: 0.85, lFs: 0.05, lBt: 0.2, lBs: -0.6,
  },
  // Chute : jambes décalées prêtes à amortir, bras écartés pour l'équilibre.
  fall_reach: {
    anchor: 1, lean: -0.05, head: -0.1,
    aFu: 2.0, aFf: 2.5, aBu: -1.4, aBf: -0.9,
    lFt: 0.75, lFs: 0.35, lBt: -0.35, lBs: -0.95,
  },
  fall_flail: {
    anchor: 1, lean: 0.05, head: -0.05,
    aFu: 2.4, aFf: 3.0, aBu: -1.0, aBf: -0.4,
    lFt: 0.55, lFs: 0.15, lBt: -0.2, lBs: -0.75,
  },
  land_absorb: {
    lean: 0.45, head: -0.15,
    aFu: 0.5, aFf: 1.0, aBu: 0.1, aBf: 0.7,
    lFt: 1.05, lFs: -0.3, lBt: 0.45, lBs: -1.05,
  },
  land_hard_impact: {
    lean: 0.6, head: -0.25,
    aFu: 1.0, aFf: 0.5, aBu: -0.6, aBf: -0.2,
    lFt: 1.25, lFs: 0.1, lBt: 0.2, lBs: -1.45,
  },
  land_hard_rise: {
    lean: 0.3, head: -0.05,
    aFu: 0.7, aFf: 1.6, aBu: 0.2, aBf: 1.4,
    lFt: 0.8, lFs: -0.1, lBt: -0.05, lBs: -0.9,
  },
};
