/**
 * Ce qu'un combattant a appris de chaque adversaire, en le regardant se battre.
 * Les observations s'estompent avec le temps (~20 s) : on s'adapte au
 * comportement récent, comme un vrai combattant qui « lit » son vis-à-vis.
 *
 *  aggr     frappe-t-il dès qu'on entre dans sa portée ?
 *  whiffy   rate-t-il souvent ses coups (donc punissable) ?
 *  jumpy    saute-t-il souvent ?
 *  antiAir  contre-t-il nos sauts ?
 */
import { MOVES } from '../combat/moves/index.js';

const FORGET = 20; // secondes
const COUNTERS = ['attacks', 'whiffs', 'approaches', 'approachAttacks', 'jumps', 'antiAir', 'myJumps'];

const reachCache = new WeakMap();

/** Portée des coups rapides d'un combattant (selon l'arme tenue). */
export function fastReach(fighter) {
  const ms = fighter.moveset;
  let r = reachCache.get(ms);
  if (r === undefined) {
    r = 0;
    for (const id of ms.ground) {
      const m = MOVES[id];
      if (m.active[0] * m.duration < 0.2) r = Math.max(r, m.range[1]);
    }
    r ||= 40;
    reachCache.set(ms, r);
  }
  return r;
}

export class OpponentModel {
  #models = new Map();

  #of(enemy) {
    let m = this.#models.get(enemy.id);
    if (!m) {
      m = { inRange: false, lastAttack: null, pending: null, lastState: null };
      for (const k of COUNTERS) m[k] = 0;
      this.#models.set(enemy.id, m);
    }
    return m;
  }

  update(dt, me, enemies) {
    const fade = Math.exp(-dt / FORGET);
    const iJump = me.state === 'jumpsquat' && me.stateTime <= dt + 1e-6;
    for (const e of enemies) {
      const m = this.#of(e);
      for (const k of COUNTERS) m[k] *= fade;
      const dist = Math.abs(e.x - me.x);
      if (dist > 260) continue;

      const inRange = dist < fastReach(e) + 4 && Math.abs(e.y - me.y) < 40;
      if (inRange && !m.inRange) m.approaches++;
      m.inRange = inRange;
      if (iJump && dist < 160) m.myJumps++;

      // Nouveau coup : l'a-t-il lancé dès qu'on était à portée ? Contre un saut ?
      if (e.attack && e.attack !== m.lastAttack) {
        m.lastAttack = e.attack;
        m.attacks++;
        if (inRange) m.approachAttacks++;
        if (!me.onGround && dist < 90) m.antiAir++;
        m.pending = e.attack;
      }
      if (m.pending && e.attack !== m.pending) {
        if (!m.pending.hasHit) m.whiffs++;
        m.pending = null;
      }
      if (e.state === 'jumpsquat' && m.lastState !== 'jumpsquat') m.jumps++;
      m.lastState = e.state;
    }
  }

  read(enemy) {
    const m = this.#of(enemy);
    return {
      aggr: (m.approachAttacks + 0.5) / (m.approaches + 2),
      whiffy: m.whiffs / (m.attacks + 2),
      jumpy: m.jumps / (m.jumps + m.attacks + 3),
      antiAir: (m.antiAir + 0.3) / (m.myJumps + 1.5),
    };
  }
}
