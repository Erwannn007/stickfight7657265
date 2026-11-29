/**
 * Représentation d'une pose : un objet plat de nombres, facile à interpoler.
 *
 *  Corps
 *    lean    inclinaison du buste (0 = vertical, + = vers l'avant)
 *    head    inclinaison de la tête par rapport au buste
 *    x       décalage horizontal du bassin vers l'avant
 *    lift    élévation du corps (sauts, foulées)
 *    rot     rotation du corps entier autour du bassin (+ = bascule vers l'avant)
 *    anchor  0 = le point le plus bas touche le sol, 1 = bassin à hauteur fixe (en l'air)
 *  Membres (angles absolus depuis la verticale vers le bas, + = vers l'avant)
 *    aFu/aFf  bras avant : bras / avant-bras      aBu/aBf  bras arrière
 *    lFt/lFs  jambe avant : cuisse / tibia         lBt/lBs  jambe arrière
 *  Arme
 *    wpn      angle de l'arme par rapport à l'avant-bras avant (poignet) :
 *             0 = dans le prolongement (estoc), 1.57 = perpendiculaire (prise en poing)
 *
 * Repères : bras tendu devant = 1.57, bras levé = 3.14, bras tendu derrière = -1.57.
 */
import { lerp, catmull } from '../core/math.js';

export const POSE_KEYS = Object.freeze([
  'lean', 'head', 'x', 'lift', 'rot', 'anchor',
  'aFu', 'aFf', 'aBu', 'aBf', 'lFt', 'lFs', 'lBt', 'lBs', 'wpn',
]);

/** Pose de référence : debout, détendu. Complète toute pose partielle. */
export const NEUTRAL = Object.freeze({
  lean: 0.05, head: 0, x: 0, lift: 0, rot: 0, anchor: 0,
  aFu: 0.12, aFf: 0.3, aBu: -0.12, aBf: 0.05,
  lFt: 0.12, lFs: 0.05, lBt: -0.12, lBs: -0.18,
  wpn: 1.57,
});

export const createPose = () => ({ ...NEUTRAL });

/** Complète une pose partielle avec une pose de base complète. */
export function fillPose(partial, base = NEUTRAL) {
  const out = {};
  for (const k of POSE_KEYS) out[k] = partial[k] ?? base[k];
  return out;
}

export function copyPose(src, out) {
  for (const k of POSE_KEYS) out[k] = src[k];
  return out;
}

export function lerpPose(a, b, t, out) {
  for (const k of POSE_KEYS) out[k] = lerp(a[k], b[k], t);
  return out;
}

export function catmullPose(p0, p1, p2, p3, t, out) {
  for (const k of POSE_KEYS) out[k] = catmull(p0[k], p1[k], p2[k], p3[k], t);
  return out;
}
