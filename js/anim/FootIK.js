/**
 * Ancrage des pieds au sol (IK à deux os : cuisse + tibia).
 *
 * Quand le combattant est en appui, chaque pied reste verrouillé à sa position
 * au sol : le bassin peut bouger (respiration, fente, recul), c'est le genou
 * qui plie. Si le corps s'éloigne trop du pied, celui-ci fait un petit pas
 * pour se replacer. Fini les pieds qui glissent ou qui flottent.
 */
import { approach, clamp } from '../core/math.js';

const MAX_DRIFT = 7; // écart toléré avant de refaire un pas
const STEP_SPEED = 420; // vitesse d'un pas de replacement
const STEP_HEIGHT = 3;
const BLEND_SPEED = 12; // vitesse d'activation/désactivation de l'ancrage

/** Place l'articulation du milieu (genou, coude) pour relier `root` à `target` avec deux segments. */
export function solveTwoBone(hip, target, thigh, shin, bendSide) {
  const dx = target.x - hip.x;
  const dy = target.y - hip.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const d = clamp(dist, Math.abs(thigh - shin) + 0.01, thigh + shin - 0.01);
  const ux = dx / dist;
  const uy = dy / dist;
  const cosA = clamp((thigh * thigh + d * d - shin * shin) / (2 * thigh * d), -1, 1);
  const a = Math.acos(cosA) * bendSide;
  const kx = Math.cos(a) * ux - Math.sin(a) * uy;
  const ky = Math.sin(a) * ux + Math.cos(a) * uy;
  return {
    knee: { x: hip.x + kx * thigh, y: hip.y + ky * thigh },
    foot: { x: hip.x + ux * d, y: hip.y + uy * d },
  };
}

export class FootIK {
  feet = {
    F: { lock: null, w: 0, stepFrom: null },
    B: { lock: null, w: 0, stepFrom: null },
  };

  reset() {
    for (const s of Object.values(this.feet)) { s.lock = null; s.w = 0; s.stepFrom = null; }
  }

  /**
   * @param {object} sk       squelette (modifié en place)
   * @param {boolean} planted l'état courant demande des appuis fixes
   * @param {number} facing   sens du regard (genou vers l'avant si jambe tendue)
   * @param {string} [free]    jambe à ne pas ancrer ('F' ou 'B') : celle qui frappe
   */
  apply(sk, dt, planted, groundY, body, facing, free = null) {
    for (const side of ['F', 'B']) {
      const st = this.feet[side];
      const foot = sk[`foot${side}`];
      const knee = sk[`knee${side}`];
      const grounded = planted && side !== free && foot.y >= groundY - 3;

      st.w = approach(st.w, grounded ? 1 : 0, dt * BLEND_SPEED);
      if (st.w === 0) { st.lock = null; st.stepFrom = null; continue; }

      if (grounded) {
        if (!st.lock) st.lock = { x: foot.x };
        if (st.stepFrom === null && Math.abs(foot.x - st.lock.x) > MAX_DRIFT) st.stepFrom = st.lock.x;
        if (st.stepFrom !== null) {
          // Petit pas pour rejoindre la position voulue par l'animation.
          st.lock.x = approach(st.lock.x, foot.x, STEP_SPEED * dt);
          if (Math.abs(foot.x - st.lock.x) < 0.5) st.stepFrom = null;
        }
      }
      if (!st.lock) continue;

      let lift = 0;
      if (st.stepFrom !== null) {
        const total = Math.abs(foot.x - st.stepFrom) || 1;
        lift = Math.sin(Math.min(1, Math.abs(st.lock.x - st.stepFrom) / total) * Math.PI) * STEP_HEIGHT;
      }
      const target = {
        x: foot.x + (st.lock.x - foot.x) * st.w,
        y: foot.y + (groundY - lift - foot.y) * st.w,
      };
      // Le genou plie du même côté que dans l'animation.
      const cross = (target.x - sk.hip.x) * (knee.y - sk.hip.y) - (target.y - sk.hip.y) * (knee.x - sk.hip.x);
      const bend = Math.abs(cross) < 2 ? -facing : Math.sign(cross);
      const solved = solveTwoBone(sk.hip, target, body.thigh, body.shin, bend);
      solved.knee.y = Math.min(solved.knee.y, groundY - 1.5); // genou plié à fond : jamais sous le sol
      sk[`knee${side}`] = solved.knee;
      sk[`foot${side}`] = solved.foot;
    }
  }
}
