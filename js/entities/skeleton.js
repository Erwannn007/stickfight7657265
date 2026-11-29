/**
 * Cinématique directe : transforme une pose (angles) en positions de joints.
 * Le squelette est la seule donnée utilisée par le rendu et les collisions,
 * qu'il vienne de l'animation ou du ragdoll.
 */
import { CONFIG } from '../config.js';

const B = CONFIG.fighter.body;

export const JOINTS = ['head', 'neck', 'hip', 'elbowF', 'handF', 'elbowB', 'handB', 'kneeF', 'footF', 'kneeB', 'footB'];

/** Os du squelette : paires de joints reliés par un trait. */
export const BONES = [
  ['neck', 'hip'],
  ['neck', 'elbowF'], ['elbowF', 'handF'],
  ['neck', 'elbowB'], ['elbowB', 'handB'],
  ['hip', 'kneeF'], ['kneeF', 'footF'],
  ['hip', 'kneeB'], ['kneeB', 'footB'],
];

const limb = (from, angle, len, facing) => ({
  x: from.x + Math.sin(angle) * len * facing,
  y: from.y + Math.cos(angle) * len,
});

/**
 * @param {{x:number, y:number, facing:number}} anchor position des pieds
 * @param {object} p pose (voir poses.js)
 */
export function computeSkeleton(anchor, p) {
  const { x, y, facing } = anchor;

  // La hanche est placée pour que le pied le plus bas touche le sol.
  const drop = Math.max(
    B.thigh * Math.cos(p.lFt) + B.shin * Math.cos(p.lFs),
    B.thigh * Math.cos(p.lBt) + B.shin * Math.cos(p.lBs),
  );
  const hip = { x, y: y - drop };
  const neck = {
    x: hip.x + Math.sin(p.lean) * B.torso * facing,
    y: hip.y - Math.cos(p.lean) * B.torso,
  };
  const headDist = B.neck + B.headRadius;
  const head = {
    x: neck.x + Math.sin(p.lean + p.head) * headDist * facing,
    y: neck.y - Math.cos(p.lean + p.head) * headDist,
  };

  const elbowF = limb(neck, p.aFu, B.upperArm, facing);
  const elbowB = limb(neck, p.aBu, B.upperArm, facing);
  const kneeF = limb(hip, p.lFt, B.thigh, facing);
  const kneeB = limb(hip, p.lBt, B.thigh, facing);

  return {
    headRadius: B.headRadius,
    head, neck, hip,
    elbowF, handF: limb(elbowF, p.aFf, B.foreArm, facing),
    elbowB, handB: limb(elbowB, p.aBf, B.foreArm, facing),
    kneeF, footF: limb(kneeF, p.lFs, B.shin, facing),
    kneeB, footB: limb(kneeB, p.lBs, B.shin, facing),
  };
}
