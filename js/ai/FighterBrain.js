/**
 * IA d'un combattant : choisit une cible, se déplace, attaque.
 * Elle ne fait qu'écrire des intentions sur le Fighter (moveIntent, startAttack, jump).
 */
import { CONFIG } from '../config.js';
import { rand, weightedPick } from '../core/math.js';
import { ATTACK_LIST } from '../combat/attacks.js';

const AI = CONFIG.ai;

export class FighterBrain {
  constructor(fighter) {
    this.fighter = fighter;
    this.timer = rand(0, AI.thinkInterval[1]);
  }

  /** @param {(f) => object|null} findTarget */
  think(dt, findTarget) {
    const f = this.fighter;
    const target = findTarget(f);

    if (!target) {
      f.moveIntent = 0;
      return;
    }

    const dx = target.x - f.x;
    const dist = Math.abs(dx);
    const toward = Math.sign(dx) || f.facing;
    if (f.canAct) f.faceTowards(target.x);

    // Temps de réaction : on ne décide pas à chaque frame.
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = rand(AI.thinkInterval[0], AI.thinkInterval[1]);
    if (!f.canAct) return;

    const options = ATTACK_LIST.filter((a) => dist >= a.range[0] && dist <= a.range[1]);
    if (options.length && f.cooldown <= 0 && Math.random() < AI.aggression) {
      f.startAttack(weightedPick(options));
      return;
    }

    if (dist < AI.preferredDistance * 2 && Math.random() < AI.retreatChance) {
      f.moveIntent = -toward * rand(0.6, 1);
    } else if (dist > AI.jumpMinDistance && Math.random() < AI.jumpChance) {
      f.jump();
    } else if (dist > AI.preferredDistance) {
      f.moveIntent = toward * rand(0.8, 1);
    } else {
      f.moveIntent = 0;
    }
  }
}
