/**
 * Cinématique directe : transforme une pose (angles) en positions de joints.
 * Le squelette est la seule donnée utilisée par le rendu et les collisions,
 * qu'il vienne de l'animation ou du ragdoll.
 */
import { lerp } from '../core/math.js';

export const JOINTS = ['head', 'neck', 'hip', 'elbowF', 'handF', 'elbowB', 'handB', 'kneeF', 'footF', 'kneeB', 'footB'];

/** Os du squelette : paires de joints reliés par un trait. */
export const BONES = [
  ['neck', 'hip'],
  ['neck', 'elbowF'], ['elbowF', 'handF'],
  ['neck', 'elbowB'], ['elbowB', 'handB'],
  ['hip', 'kneeF'], ['kneeF', 'footF'],
  ['hip', 'kneeB'], ['kneeB', 'footB'],
];

/** Squelette intermédiaire entre deux pas de simulation (rendu fluide). */
export function lerpSkeleton(a, b, t) {
  if (!a || a === b || t >= 1) return b;
  const out = { headRadius: b.headRadius };
  for (const k of JOINTS) {
    out[k] = { x: a[k].x + (b[k].x - a[k].x) * t, y: a[k].y + (b[k].y - a[k].y) * t };
  }
  for (const k of WEAPON_JOINTS) {
    if (!b[k]) continue;
    const from = a[k] ?? b[k];
    out[k] = { x: from.x + (b[k].x - from.x) * t, y: from.y + (b[k].y - from.y) * t };
  }
  return out;
}

/** Extrémités de l'arme tenue : wBase (pommeau) et wTip (pointe). */
export const WEAPON_JOINTS = ['wBase', 'wTip'];

const limb = (from, angle, len) => ({
  x: from.x + Math.sin(angle) * len,
  y: from.y + Math.cos(angle) * len,
});

/**
 * @param {{x:number, y:number}} pos   point de contact au sol du combattant
 * @param {object} p                   pose (voir anim/pose.js)
 * @param {number} facing              -1..1 (valeurs intermédiaires pendant un demi-tour)
 * @param {object} body                proportions du personnage
 * @param {number} spin                rotation supplémentaire (vrilles)
 * @param {number} floorY              aucun joint ne descend sous ce niveau (sol)
 * @param {object} [weapon]            arme tenue (longueur, prise) : ajoute wBase / wTip
 */
export function computeSkeleton(pos, p, facing, body, spin = 0, floorY = Infinity, weapon = null) {
  // Repère local : bassin à l'origine, regard vers +x, y vers le bas.
  const hip = { x: 0, y: 0 };
  const neck = { x: Math.sin(p.lean) * body.torso, y: -Math.cos(p.lean) * body.torso };
  const ha = p.lean + p.head;
  const hd = body.neck + body.headRadius;
  const head = { x: neck.x + Math.sin(ha) * hd, y: neck.y - Math.cos(ha) * hd };
  const elbowF = limb(neck, p.aFu, body.upperArm);
  const elbowB = limb(neck, p.aBu, body.upperArm);
  const kneeF = limb(hip, p.lFt, body.thigh);
  const kneeB = limb(hip, p.lBt, body.thigh);

  const sk = {
    head, neck, hip,
    elbowF, handF: limb(elbowF, p.aFf, body.foreArm),
    elbowB, handB: limb(elbowB, p.aBf, body.foreArm),
    kneeF, footF: limb(kneeF, p.lFs, body.shin),
    kneeB, footB: limb(kneeB, p.lBs, body.shin),
  };

  const keys = JOINTS;
  if (weapon) {
    // L'arme part de la main, orientée par l'avant-bras + l'angle du poignet.
    const a = p.aFf + p.wpn;
    const dx = Math.sin(a);
    const dy = Math.cos(a);
    const hand = sk.handF;
    sk.wBase = { x: hand.x - dx * weapon.grip, y: hand.y - dy * weapon.grip };
    sk.wTip = { x: hand.x + dx * (weapon.length - weapon.grip), y: hand.y + dy * (weapon.length - weapon.grip) };
  }
  const all = weapon ? [...keys, ...WEAPON_JOINTS] : keys;

  const rot = p.rot + spin;
  if (rot) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    for (const k of all) {
      const j = sk[k];
      const x = j.x;
      j.x = x * c - j.y * s;
      j.y = x * s + j.y * c;
    }
  }

  // anchor 0 : le point le plus bas touche le sol. anchor 1 : bassin à hauteur debout.
  let lowest = -Infinity;
  for (const k of JOINTS) lowest = Math.max(lowest, sk[k].y + (k === 'head' ? body.headRadius : 1.5));
  const standing = (body.thigh + body.shin) * 0.97;
  let offY = lerp(-lowest, -standing, p.anchor) - p.lift;
  // En l'air (anchor > 0), un corps qui tourne ne doit jamais traverser le sol.
  offY -= Math.max(0, pos.y + lowest + offY - floorY);

  for (const k of all) {
    const j = sk[k];
    j.x = pos.x + (j.x + p.x) * facing;
    j.y = pos.y + j.y + offY;
  }
  sk.headRadius = body.headRadius;
  return sk;
}
