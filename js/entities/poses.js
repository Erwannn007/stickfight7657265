/**
 * Poses du stickman.
 *
 * Une pose est un objet plat d'angles (radians) :
 *  - lean : inclinaison du buste (0 = vertical, + = vers l'avant)
 *  - head : inclinaison de la tête par rapport au buste
 *  - aFu/aFf, aBu/aBf : bras avant/arrière (u = bras, f = avant-bras)
 *  - lFt/lFs, lBt/lBs : jambe avant/arrière (t = cuisse, s = tibia)
 * Membres : angles absolus mesurés depuis la verticale vers le bas,
 * positifs vers la direction où regarde le personnage.
 */
import { lerp, smoothstep } from '../core/math.js';

export const POSE_KEYS = ['lean', 'head', 'aFu', 'aFf', 'aBu', 'aBf', 'lFt', 'lFs', 'lBt', 'lBs'];

const GUARD = Object.freeze({
  lean: 0.1, head: 0,
  aFu: 0.75, aFf: 2.55, aBu: 0.4, aBf: 2.25,
  lFt: 0.38, lFs: 0.02, lBt: -0.22, lBs: -0.5,
});

/** Crée une pose dérivée de la garde. */
export const pose = (overrides, base = GUARD) => Object.freeze({ ...base, ...overrides });

export const POSES = Object.freeze({
  guard: GUARD,
  hurt: pose({
    lean: -0.45, head: -0.35,
    aFu: -0.5, aFf: 0.3, aBu: -0.9, aBf: -0.2,
    lFt: 0.45, lFs: 0.15, lBt: -0.15, lBs: -0.4,
  }),
  air: pose({
    lean: 0.1,
    aFu: 1.8, aFf: 2.6, aBu: -1.1, aBf: -0.5,
    lFt: 0.9, lFs: -0.2, lBt: 0.2, lBs: -0.7,
  }),
});

export function lerpPose(a, b, t) {
  const out = {};
  for (const k of POSE_KEYS) out[k] = lerp(a[k], b[k], t);
  return out;
}

/** Interpole une liste de keyframes `[[t, pose], ...]` (t normalisé 0..1). */
export function samplePose(keyframes, t) {
  if (t <= keyframes[0][0]) return keyframes[0][1];
  for (let i = 1; i < keyframes.length; i++) {
    const [t1, p1] = keyframes[i];
    if (t <= t1) {
      const [t0, p0] = keyframes[i - 1];
      return lerpPose(p0, p1, smoothstep((t - t0) / (t1 - t0)));
    }
  }
  return keyframes[keyframes.length - 1][1];
}

export function idlePose(time) {
  const b = Math.sin(time * 2.6);
  return pose({ lean: GUARD.lean + 0.03 * b, aFu: GUARD.aFu + 0.05 * b, aBu: GUARD.aBu + 0.04 * b });
}

export function walkPose(phase) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const fT = 0.08 + 0.5 * s;
  const bT = 0.08 - 0.5 * s;
  return pose({
    lean: 0.16 + 0.03 * Math.sin(phase * 2),
    lFt: fT, lFs: fT - 0.15 - 0.9 * Math.max(0, c),
    lBt: bT, lBs: bT - 0.15 - 0.9 * Math.max(0, -c),
    aFu: GUARD.aFu + 0.12 * c, aBu: GUARD.aBu - 0.12 * c,
  });
}

export function heldPose(time) {
  const w = Math.sin(time * 9);
  const k = Math.sin(time * 7);
  return pose({
    lean: 0, head: 0.15 * w,
    aFu: 2.6 + 0.4 * w, aFf: 2.9, aBu: 2.4 - 0.4 * w, aBf: 2.7,
    lFt: 0.3 * k, lFs: 0.3 * k - 0.3, lBt: -0.3 * k, lBs: -0.3 * k - 0.3,
  });
}

export function victoryPose(time) {
  const b = Math.abs(Math.sin(time * 6));
  return pose({
    lean: -0.05, head: -0.15,
    aFu: 2.7 + 0.2 * b, aFf: 3.0, aBu: 2.5 + 0.2 * b, aBf: 2.9,
    lFt: 0.15, lFs: 0.05 + 0.1 * b, lBt: -0.15, lBs: -0.25,
  });
}
