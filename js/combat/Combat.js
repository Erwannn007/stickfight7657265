/**
 * Résolution des coups : le membre qui frappe (segment, ex. avant-bras)
 * est testé contre la zone de touche des adversaires (tête, buste, cuisses).
 */
import { CONFIG } from '../config.js';
import { distToSegment, segmentDistance } from '../core/math.js';

const THICKNESS = CONFIG.fighter.torsoThickness;
const HURT_BONES = [['neck', 'hip'], ['hip', 'kneeF'], ['hip', 'kneeB']];

/** Joint frappeur → segment de membre qui porte le coup. */
const STRIKING_LIMB = {
  handF: 'elbowF', handB: 'elbowB',
  footF: 'kneeF', footB: 'kneeB',
  kneeF: 'hip', kneeB: 'hip',
  elbowF: 'neck', elbowB: 'neck',
  head: 'neck',
};

function hitTest(a, b, radius, sk) {
  if (distToSegment(sk.head.x, sk.head.y, a, b) < sk.headRadius + radius) return true;
  for (const [h1, h2] of HURT_BONES) {
    if (segmentDistance(a, b, sk[h1], sk[h2]) < THICKNESS + radius) return true;
  }
  return false;
}

/** @param {(hit:object) => void} onHit */
export function resolveCombat(fighters, onHit) {
  for (const attacker of fighters) {
    const atk = attacker.attack;
    if (!atk || atk.hasHit || attacker.hitstop > 0 || !attacker.isAttackActive) continue;

    const move = atk.move;
    const sk = attacker.skeleton;
    const point = sk[move.striker];
    const root = sk[STRIKING_LIMB[move.striker]];
    for (const target of fighters) {
      if (target === attacker || target.team === attacker.team || target.held) continue;
      if (!target.alive || target.invuln) continue;
      if (!hitTest(root, point, move.hitRadius, target.skeleton)) continue;

      if (move.grab) {
        // Une prise ne fait pas de dégâts : elle saisit (et passe à travers la garde).
        if (!target.receiveGrab(attacker)) continue;
        atk.hasHit = true;
        attacker.change('grabbing', { victim: target });
        onHit({ attacker, target, move, result: 'grab', x: point.x, y: point.y });
        break;
      }

      const result = target.receiveHit(attacker, move);
      if (!result) continue;
      atk.hasHit = true;
      attacker.hitstop = result === 'ko' ? move.hitstop * 2 : move.hitstop;
      onHit({ attacker, target, move, result, x: point.x, y: point.y });
      break;
    }
  }
}
