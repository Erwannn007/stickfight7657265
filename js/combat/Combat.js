/**
 * Résolution des coups : teste le joint frappeur de chaque attaquant
 * contre le corps (buste + tête) des adversaires.
 */
import { CONFIG } from '../config.js';
import { distToSegment } from '../core/math.js';

const THICKNESS = CONFIG.fighter.torsoThickness;

function hitTest(point, radius, target) {
  const sk = target.skeleton;
  if (Math.hypot(point.x - sk.head.x, point.y - sk.head.y) < sk.headRadius + radius) return true;
  return distToSegment(point.x, point.y, sk.neck, sk.hip) < THICKNESS + radius;
}

export function resolveCombat(fighters, onHit) {
  for (const attacker of fighters) {
    const atk = attacker.attack;
    if (!atk || atk.hasHit || !attacker.isAttackActive) continue;

    const point = attacker.skeleton[atk.def.striker];
    for (const target of fighters) {
      if (target === attacker || !target.alive || target.held || target.team === attacker.team) continue;
      if (!hitTest(point, atk.def.hitRadius, target)) continue;

      atk.hasHit = true;
      target.takeHit(attacker, atk.def);
      onHit({ attacker, target, def: atk.def, x: point.x, y: point.y });
      break;
    }
  }
}
