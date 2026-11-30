/**
 * Vie intérieure d'un combattant : tempérament, émotions, rancune, envies.
 *
 * Tempérament (tiré au hasard à la naissance : deux clones ne se ressemblent pas)
 *   courage     résiste à la peur quand on est en infériorité ou blessé
 *   temper      s'emporte facilement (colère après un coup dur ou un allié tombé)
 *   showman     aime narguer, célébrer
 *   composure   retrouve son calme vite
 *
 * Émotions (0..1), qui évoluent pendant le combat :
 *   confidence  bien parti (vie, coups portés, supériorité numérique)
 *   fear        en danger (encerclé, blessé, seul)
 *   anger       vient d'encaisser / de perdre un allié
 *
 * Elles se voient (posture, gestes) et pèsent sur les choix tactiques,
 * sans toucher aux réflexes : un combattant ému reste un bon combattant.
 */
import { rand, clamp } from '../core/math.js';

const EMOTE_COOLDOWN = [5, 9];

export class Mind {
  constructor(fighter) {
    this.f = fighter;
    this.courage = rand(0.3, 0.95);
    this.temper = rand(0.15, 0.95);
    this.showman = rand(0.1, 0.95);
    this.composure = rand(0.3, 0.9);

    this.confidence = 0.5;
    this.fear = 0;
    this.anger = 0;
    this.grudge = null; // ennemi qui a abattu un allié
    this.wantEmote = null; // geste qu'on aimerait faire dès que c'est sûr
    this.emoteCooldown = rand(2, 4);
  }

  // ---- Événements ---------------------------------------------------------------

  onHitLanded() {
    this.confidence = Math.min(1, this.confidence + 0.06);
  }

  onHitTaken(attacker, move) {
    this.confidence = Math.max(0, this.confidence - 0.05);
    this.anger = Math.min(1, this.anger + (move.damage / 35) * this.temper);
  }

  onKill() {
    this.confidence = Math.min(1, this.confidence + 0.25);
    if (Math.random() < this.showman) this.wantEmote = Math.random() < 0.6 ? 'fist_pump' : 'point';
  }

  onAllyDown(killer) {
    this.anger = Math.min(1, this.anger + 0.3 + 0.5 * this.temper);
    this.fear = Math.min(1, this.fear + 0.15 * (1 - this.courage));
    if (killer?.alive) this.grudge = killer;
    this.wantEmote = this.anger > 0.6 ? 'rage_roar' : 'grief';
  }

  // ---- Évolution continue --------------------------------------------------------

  /**
   * @param {{ hp:number, enemyHp:number, near:number, alliesNear:number, allies:number, enemies:number }} ctx
   */
  update(dt, ctx) {
    const confTarget = clamp(0.5 + (ctx.hp - ctx.enemyHp) * 0.6 + (ctx.allies - ctx.enemies) * 0.06, 0, 1);
    this.confidence += (confTarget - this.confidence) * Math.min(1, dt * 0.4);
    const fearTarget = clamp((ctx.near - ctx.alliesNear) * 0.25 + (ctx.hp < 0.3 ? 0.4 : 0) - this.courage * 0.35, 0, 1);
    this.fear += (fearTarget - this.fear) * Math.min(1, dt * 1.2);
    this.anger *= Math.exp(-dt * (0.2 + this.composure * 0.25));
    this.emoteCooldown -= dt;
    if (this.grudge && !this.grudge.alive) this.grudge = null;
    // Sûr de soi face à un adversaire entamé, et d'humeur à frimer : on le nargue.
    if (!this.wantEmote && this.confidence > 0.72 && ctx.enemyHp < 0.5 && Math.random() < this.showman * dt * 0.05) {
      this.wantEmote = 'taunt_beckon';
    }
  }

  /** Geste à jouer maintenant (si c'est sûr et pas trop fréquent), ou null. */
  takeEmote() {
    if (!this.wantEmote || this.emoteCooldown > 0) return null;
    const e = this.wantEmote;
    this.wantEmote = null;
    this.emoteCooldown = rand(...EMOTE_COOLDOWN);
    return e;
  }

  get mood() {
    if (this.fear > 0.55) return 'afraid';
    if (this.anger > 0.6) return 'angry';
    if (this.confidence > 0.75) return 'cocky';
    return 'normal';
  }

  /** Posture (couche additive) : recul et garde haute si peur, penché en avant si colère… */
  expression() {
    switch (this.mood) {
      case 'afraid': return { lean: -0.09, guard: 0.14 };
      case 'angry': return { lean: 0.1, guard: 0.04 };
      case 'cocky': return { lean: -0.03, guard: -0.16 };
      default: return { lean: 0, guard: 0 };
    }
  }
}
