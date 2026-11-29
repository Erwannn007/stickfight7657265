/**
 * IA d'un combattant, paramétrée par `character.ai` :
 *  1. réflexes (bloquer / esquiver un coup qui arrive, après un temps de réaction)
 *  2. enchaînements (continuer un combo si le coup précédent a touché)
 *  3. décisions (attaquer, courir, sauter, garder la distance)
 *
 * Elle n'écrit que dans `fighter.input` : le Fighter fait le reste.
 */
import { rand, weightedPick } from '../core/math.js';
import { MOVES } from '../combat/moves/index.js';

const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

export class FighterBrain {
  constructor(fighter) {
    this.f = fighter;
    this.ai = fighter.character.ai;
    this.timer = rand(0, 0.2);
    this.combo = null;
    this.linkedFor = null;
    this.seenAttack = null;
    this.reaction = null;
    this.blockTimer = 0;
  }

  think(dt, world) {
    const { f, ai } = this;
    const i = f.input;
    const target = world.nearestEnemy(f);
    if (!target) {
      Object.assign(i, { move: 0, run: false, block: false, attack: null });
      return;
    }

    const dx = target.x - f.x;
    const dist = Math.abs(dx);
    const dir = Math.sign(dx) || f.facing;
    i.face = dir;

    this.#continueCombo();
    if (this.#reflexes(dt, target, dist)) return;

    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = rand(0.05, 0.15);
    this.#decide(target, dist, dir);
  }

  #continueCombo() {
    const { f } = this;
    if (f.state !== 'attack') {
      if (!f.input.attack) this.combo = null;
      return;
    }
    if (!this.combo?.length || !f.attack.hasHit || this.linkedFor === f.attack) return;
    this.linkedFor = f.attack;
    if (Math.random() < this.ai.comboSkill) f.input.attack = this.combo.shift();
    else this.combo = null;
  }

  /** @returns {boolean} true si un réflexe prend la main ce pas-ci */
  #reflexes(dt, target, dist) {
    const { f, ai } = this;
    const i = f.input;
    const atk = target.attack;
    const threat = target.state === 'attack' && atk && !atk.hasHit
      && target.attackProgress < atk.move.active[1]
      && dist < atk.move.range[1] + 25
      && Math.sign(f.x - target.x) === target.facing;

    if (threat && this.seenAttack !== atk) {
      this.seenAttack = atk;
      const r = Math.random();
      const act = r < ai.blockSkill ? 'block' : r < ai.blockSkill + ai.dodgeSkill ? pickOne(['dash', 'jump']) : null;
      this.reaction = act && { act, delay: rand(ai.reaction[0], ai.reaction[1]) };
    }

    if (this.reaction) {
      this.reaction.delay -= dt;
      if (this.reaction.delay <= 0) {
        const { act } = this.reaction;
        this.reaction = null;
        if (act === 'block') this.blockTimer = rand(0.25, 0.55);
        else if (act === 'dash') i.dash = true;
        else { i.jump = true; i.move = -i.face; }
      }
    }

    if (this.blockTimer > 0) {
      this.blockTimer -= dt;
      i.block = true;
      i.move = 0;
      i.attack = null;
      return true;
    }
    i.block = false;
    return false;
  }

  #decide(target, dist, dir) {
    const { f, ai } = this;
    const i = f.input;
    const ms = f.character.moveset;

    // En l'air : coup aérien quand on arrive sur la cible.
    if (!f.onGround) {
      if (f.state === 'air' && dist < 75 && f.vy > -300 && Math.random() < 0.7) i.attack = pickOne(ms.air);
      i.move = dir;
      return;
    }
    if (!f.actionable) return;

    // Cible au sol (invulnérable) : on recule et on attend qu'elle se relève.
    if (target.invuln) {
      i.attack = null;
      i.run = false;
      i.move = dist < 70 ? -dir * 0.7 : 0;
      return;
    }

    const inRange = (id) => dist >= MOVES[id].range[0] && dist <= MOVES[id].range[1];
    if (f.cooldown <= 0 && Math.random() < ai.aggression) {
      const combos = ms.combos.filter((c) => inRange(c.moves[0]));
      if (combos.length && Math.random() < ai.comboSkill) {
        const c = weightedPick(combos);
        this.combo = c.moves.slice(1);
        i.attack = c.moves[0];
        i.move = 0;
        return;
      }
      const singles = ms.ground.filter(inRange);
      if (singles.length) {
        this.combo = null;
        i.attack = pickOne(singles);
        i.move = 0;
        return;
      }
    }

    // Saut d'approche (suivi d'un coup aérien).
    if (dist > 90 && dist < 210 && Math.random() < ai.jumpiness) {
      i.jump = true;
      i.move = dir;
      return;
    }

    if (dist > ai.runDistance) {
      i.move = dir;
      i.run = true;
    } else if (dist > ai.preferredRange) {
      i.move = dir;
      i.run = i.run && dist > ai.preferredRange + 50;
    } else if (Math.random() < ai.patience) {
      i.move = -dir * rand(0.5, 1); // recule pour jouer la distance
      i.run = false;
    } else {
      i.move = 0;
      i.run = false;
    }
  }
}
