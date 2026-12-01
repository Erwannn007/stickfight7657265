/**
 * Locomotion : cycles de marche/course (8 images chacun), dérapage, esquive.
 *
 * Un cycle est décrit pour la jambe A (et le bras A) ; la jambe B est
 * la même courbe décalée d'un demi-cycle. Ça garantit des cycles symétriques
 * et permet de créer un nouveau style de course en une dizaine de lignes.
 */

export const CYCLE_FRAMES = 8;

/** Génère les poses `${prefix}_0..7` d'un cycle. */
export function makeCycle(prefix, { legs, arms, armsF, armsB, body = {}, lift = [], lean = [] }) {
  const n = legs.length;
  const half = n / 2;
  const poses = {};
  for (let k = 0; k < n; k++) {
    const b = (k + half) % n;
    const p = {
      ...body,
      lFt: legs[k][0], lFs: legs[k][1],
      lBt: legs[b][0], lBs: legs[b][1],
      lift: lift[k] ?? 0,
    };
    if (lean.length) p.lean = lean[k];
    if (arms) Object.assign(p, { aFu: arms[k][0], aFf: arms[k][1], aBu: arms[b][0], aBf: arms[b][1] });
    // Bras indépendants (ex. un bras tient une arme, l'autre pompe).
    if (armsF) Object.assign(p, { aFu: armsF[k][0], aFf: armsF[k][1] });
    if (armsB) Object.assign(p, { aBu: armsB[k][0], aBf: armsB[k][1] });
    poses[`${prefix}_${k}`] = p;
  }
  return poses;
}

// Jambe A : contact → amorti → passage → poussée → décollage → repli → balancier → attaque
export const RUN_LEGS = [
  [0.75, 0.5], [0.45, 0.1], [0.05, -0.25], [-0.45, -0.65],
  [-0.8, -1.3], [-0.35, -2.2], [0.55, -1.3], [1.05, -0.2],
];
export const RUN_LIFT = [0, -2, 1, 5, 0, -2, 1, 5];

export const WALK_LEGS = [
  [0.45, 0.3], [0.25, 0.05], [0, -0.15], [-0.25, -0.4],
  [-0.45, -0.7], [-0.15, -1.1], [0.2, -0.6], [0.45, -0.05],
];

const scaleLegs = (legs, k) => legs.map(([t, s]) => [t * k, s * k]);

export default {
  // Marche : seules les jambes bougent, le haut du corps garde la garde du style.
  ...makeCycle('walk', { legs: WALK_LEGS, lift: [0, -1, 0, 1, 0, -1, 0, 1] }),
  ...makeCycle('walk_low', { legs: scaleLegs(WALK_LEGS, 1.3), lift: [0, -1.5, 0, 0.5, 0, -1.5, 0, 0.5] }),

  // Sprint : bras pompent à 90°, en opposition des jambes.
  ...makeCycle('run_sprint', {
    legs: RUN_LEGS,
    lift: RUN_LIFT,
    body: { head: -0.2 },
    lean: [0.36, 0.4, 0.38, 0.34, 0.36, 0.4, 0.38, 0.34],
    arms: [
      [-0.75, 0.55], [-0.45, 0.95], [0.1, 1.6], [0.65, 2.2],
      [0.95, 2.45], [0.65, 2.2], [0.1, 1.6], [-0.45, 0.95],
    ],
  }),

  // Course armée : l'arme reste tenue devant, le bras libre pompe.
  ...makeCycle('run_armed', {
    legs: RUN_LEGS,
    lift: RUN_LIFT,
    body: { head: -0.2 },
    lean: [0.36, 0.4, 0.38, 0.34, 0.36, 0.4, 0.38, 0.34],
    armsF: [[0.35, 1.5], [0.38, 1.55], [0.42, 1.62], [0.38, 1.55], [0.35, 1.5], [0.38, 1.55], [0.42, 1.62], [0.38, 1.55]],
    armsB: [
      [0.95, 2.45], [0.65, 2.2], [0.1, 1.6], [-0.45, 0.95],
      [-0.75, 0.55], [-0.45, 0.95], [0.1, 1.6], [0.65, 2.2],
    ],
  }),

  // Course ninja : très penché, bras tendus vers l'arrière.
  ...makeCycle('run_ninja', {
    legs: scaleLegs(RUN_LEGS, 1.1),
    lift: RUN_LIFT.map((v) => v * 0.7),
    body: { head: -0.62 },
    lean: [0.8, 0.84, 0.82, 0.78, 0.8, 0.84, 0.82, 0.78],
    arms: [
      [-1.95, -1.85], [-1.9, -1.8], [-1.85, -1.72], [-1.88, -1.78],
      [-1.95, -1.85], [-2.0, -1.92], [-2.03, -1.95], [-2.0, -1.9],
    ],
  }),

  // Course « footing » générique, bras relâchés : style par défaut.
  ...makeCycle('run_jog', {
    legs: scaleLegs(RUN_LEGS, 0.85),
    lift: RUN_LIFT.map((v) => v * 0.6),
    lean: [0.2, 0.22, 0.2, 0.18, 0.2, 0.22, 0.2, 0.18],
    arms: [
      [-0.5, 0.7], [-0.3, 1.0], [0.05, 1.4], [0.4, 1.8],
      [0.6, 2.0], [0.4, 1.8], [0.05, 1.4], [-0.3, 1.0],
    ],
  }),

  // Dérapage : freinage brusque, talon planté, buste en arrière.
  skid_brake: {
    lean: -0.45, head: 0.25, x: -2,
    aFu: 0.9, aFf: 1.6, aBu: -0.9, aBf: -0.4,
    lFt: 1.0, lFs: 0.85, lBt: 0.35, lBs: -1.1,
  },
  skid_slide: {
    lean: -0.32, head: 0.15, x: -1,
    aFu: 1.25, aFf: 1.95, aBu: -0.6, aBf: 0,
    lFt: 0.95, lFs: 0.8, lBt: 0.25, lBs: -1.15,
  },
  skid_recover: {
    lean: 0.05,
    lFt: 0.55, lFs: 0.25, lBt: -0.15, lBs: -0.7,
  },

  // Esquive arrière : petit saut en reculant.
  dash_push: {
    lean: -0.25, head: 0.1,
    lFt: 0.7, lFs: 0.5, lBt: -0.3, lBs: -0.9,
  },
  dash_hop: {
    lean: -0.15, anchor: 0.6, lift: 4,
    aFu: 1.2, aFf: 2.4, aBu: -0.5, aBf: 0.6,
    lFt: 0.65, lFs: -0.3, lBt: 0.1, lBs: -1.1,
  },
  dash_settle: {
    lean: 0.2,
    lFt: 0.6, lFs: -0.15, lBt: -0.3, lBs: -0.85,
  },
};
