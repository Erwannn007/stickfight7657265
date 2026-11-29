/**
 * Résolution des coups :
 *  - le membre ou la lame qui frappe (segment) est testé contre la zone de
 *    touche des adversaires (tête, buste, cuisses) ;
 *  - deux lames actives qui se croisent s'entrechoquent (les deux coups sont annulés) ;
 *  - un coup à onde de choc (marteau) frappe aussi tout ce qui est au sol autour.
 */
import { CONFIG } from '../config.js';
import { distToSegment, segmentDistance } from '../core/math.js';

const THICKNESS = CONFIG.fighter.torsoThickness;
const HURT_BONES = [['neck', 'hip'], ['hip', 'kneeF'], ['hip', 'kneeB']];

/** Joint frappeur → segment de membre (ou de lame) qui porte le coup. */
const STRIKING_LIMB = {
  handF: 'elbowF', handB: 'elbowB',
  footF: 'kneeF', footB: 'kneeB',
  kneeF: 'hip', kneeB: 'hip',
  elbowF: 'neck', elbowB: 'neck',
  head: 'neck',
  wTip: 'handF',
};

/** Le segment [a, b] (épaisseur `radius`) touche-t-il le corps du squelette ? */
export function hitTest(a, b, radius, sk) {
  if (distToSegment(sk.head.x, sk.head.y, a, b) < sk.headRadius + radius) return true;
  for (const [h1, h2] of HURT_BONES) {
    if (segmentDistance(a, b, sk[h1], sk[h2]) < THICKNESS + radius) return true;
  }
  return false;
}

function strikeSegment(f) {
  const sk = f.skeleton;
  const striker = f.attack.move.striker;
  return { root: sk[STRIKING_LIMB[striker]], point: sk[striker] };
}

/** Deux lames actives qui se croisent : choc, les deux coups sont annulés. */
function resolveClashes(fighters, onClash) {
  const blades = fighters.filter((f) => f.attack?.move.weapon && !f.attack.hasHit && f.isAttackActive && f.skeleton.wTip);
  for (let i = 0; i < blades.length; i++) {
    for (let j = i + 1; j < blades.length; j++) {
      const a = blades[i];
      const b = blades[j];
      if (a.team === b.team || a.attack.hasHit || b.attack.hasHit) continue;
      const sa = strikeSegment(a);
      const sb = strikeSegment(b);
      if (segmentDistance(sa.root, sa.point, sb.root, sb.point) > 5) continue;
      a.attack.hasHit = b.attack.hasHit = true;
      for (const f of [a, b]) {
        f.vx = -f.facing * 240;
        f.hitstop = 0.09;
        f.anim.impulse('lean', -6);
      }
      onClash({ a, b, x: (sa.point.x + sb.point.x) / 2, y: (sa.point.y + sb.point.y) / 2 });
    }
  }
}

/**
 * @param {(hit:object) => void} onHit
 * @param {{ onClash?:Function, onShock?:Function }} hooks
 */
export function resolveCombat(fighters, onHit, { onClash, onShock } = {}) {
  if (onClash) resolveClashes(fighters, onClash);

  for (const attacker of fighters) {
    const atk = attacker.attack;
    if (!atk || attacker.hitstop > 0) continue;
    const move = atk.move;

    // Onde de choc : déclenchée une fois, à l'impact au sol.
    if (move.shockwave && !atk.shocked && attacker.onGround && attacker.attackProgress >= move.active[0] + 0.05) {
      atk.shocked = true;
      onShock?.(attacker, move);
    }
    if (atk.hasHit || !attacker.isAttackActive) continue;

    const { root, point } = strikeSegment(attacker);
    if (!root || !point) continue;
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
      const prevTip = attacker.prevSkeleton[move.striker] ?? point;
      onHit({ attacker, target, move, result, x: point.x, y: point.y, swing: { x: point.x - prevTip.x, y: point.y - prevTip.y } });
      if (move.weapon && result !== 'block') attacker.wearWeapon();
      break;
    }
  }
}
