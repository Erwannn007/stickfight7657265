/**
 * Prise à deux mains : la main arrière vient tenir le manche de l'arme
 * (IK à deux os : bras + avant-bras), par-dessus n'importe quelle animation.
 * Le coude plie toujours vers le bas, comme un vrai bras.
 */
import { approach } from '../core/math.js';
import { solveTwoBone } from './FootIK.js';

const BLEND_SPEED = 10;

export class HandIK {
  weight = 0;

  /**
   * @param {object} sk      squelette (modifié en place)
   * @param {boolean} active l'état courant permet de tenir l'arme à deux mains
   */
  apply(sk, dt, weapon, active, body) {
    const want = active && weapon?.twoHanded != null && sk.wTip;
    this.weight = approach(this.weight, want ? 1 : 0, dt * BLEND_SPEED);
    if (this.weight === 0 || !sk.wTip) return;

    // Point de prise sur le manche, à `twoHanded` unités de la main avant (vers la pointe si > 0).
    const dx = sk.wTip.x - sk.wBase.x;
    const dy = sk.wTip.y - sk.wBase.y;
    const len = Math.hypot(dx, dy) || 1;
    const off = weapon.twoHanded ?? 0;
    const target = { x: sk.handF.x + (dx / len) * off, y: sk.handF.y + (dy / len) * off };

    // Des deux solutions possibles, on garde celle où le coude est le plus bas.
    const a = solveTwoBone(sk.neck, target, body.upperArm, body.foreArm, 1);
    const b = solveTwoBone(sk.neck, target, body.upperArm, body.foreArm, -1);
    const s = a.knee.y >= b.knee.y ? a : b;
    const w = this.weight;
    sk.elbowB = { x: sk.elbowB.x + (s.knee.x - sk.elbowB.x) * w, y: sk.elbowB.y + (s.knee.y - sk.elbowB.y) * w };
    sk.handB = { x: sk.handB.x + (s.foot.x - sk.handB.x) * w, y: sk.handB.y + (s.foot.y - sk.handB.y) * w };
  }
}
