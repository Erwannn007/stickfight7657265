/**
 * Effets visuels purement cosmétiques. N'influencent jamais la simulation.
 *
 *  particules : spark (trait), dust (nuage), fire (flamme, additive),
 *               debris (caillou qui rebondit), shard (éclat de lame qui tournoie)
 *  formes     : ring (onde circulaire), shock (onde au sol), slash (coup de lame lumineux),
 *               lightning (éclair noir), infinity (ondulation de l'Infini)
 *  textes     : callout (nom d'une technique, au-dessus du lanceur ou en bandeau)
 *  écran      : shake (tremblement), flash (éclair blanc)
 */
import { CONFIG } from '../config.js';
import { rand } from '../core/math.js';

const E = CONFIG.effects;
const G = CONFIG.world.gravity;

export class Effects {
  particles = [];
  rings = [];
  shocks = [];
  slashes = [];
  bolts = [];
  callouts = [];
  shake = 0;
  flash = 0;

  #push(p) {
    if (this.particles.length >= E.maxParticles) this.particles.shift();
    p.px = p.x;
    p.py = p.y;
    this.particles.push(p);
  }

  /** Étincelles en traits (impacts). `dir` oriente le jet (-1, 0, 1). */
  sparks(x, y, color, count = 10, speed = 260, dir = 0) {
    for (let i = 0; i < count; i++) {
      const a = dir ? rand(-0.9, 0.9) + (dir > 0 ? 0 : Math.PI) : rand(0, Math.PI * 2);
      const s = rand(speed * 0.35, speed);
      const life = rand(0.15, 0.4);
      this.#push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life, maxLife: life, size: rand(1.2, 2.2), color, gravity: 0.4 });
    }
  }

  /** Nuage de poussière au sol. */
  dust(x, y, count = 4, dir = 0, scale = 1) {
    for (let i = 0; i < count; i++) {
      const life = rand(0.3, 0.6) * scale;
      this.#push({
        kind: 'dust', x: x + rand(-4, 4), y: y - rand(0, 3),
        vx: (dir ? dir * rand(30, 120) : rand(-90, 90)) * scale, vy: rand(-50, -10) * scale,
        life, maxLife: life, size: rand(1.5, 3) * scale, color: 'rgba(190,200,220,0.3)', gravity: -0.02,
      });
    }
  }

  /** Flammes qui montent (lave, brûlure). */
  fire(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const life = rand(0.25, 0.6);
      const hot = Math.random();
      this.#push({
        kind: 'fire', x: x + rand(-6, 6), y: y + rand(-4, 4), vx: rand(-40, 40), vy: rand(-180, -60),
        life, maxLife: life, size: rand(2, 4.5), gravity: -0.05,
        color: hot > 0.6 ? '#ffe680' : hot > 0.25 ? '#ff9a2e' : '#ff4a1c',
      });
    }
  }

  /** Nuage de souffle (expiration). */
  puff(x, y, dir, alpha = 0.2) {
    for (let i = 0; i < 3; i++) {
      const life = rand(0.5, 0.9);
      this.#push({
        kind: 'dust', x: x + rand(-1, 1), y: y + rand(-1, 1), vx: dir * rand(20, 45), vy: rand(-12, -4),
        life, maxLife: life, size: rand(1, 1.8), color: `rgba(235,242,255,${alpha})`, gravity: -0.01,
      });
    }
  }

  /** Goutte de sueur (fatigue). */
  sweat(x, y, dir) {
    const life = rand(0.4, 0.7);
    this.#push({ kind: 'sweat', x, y, vx: dir * rand(30, 70), vy: rand(-90, -50), life, maxLife: life, size: rand(0.9, 1.4), color: '#a9dcff', gravity: 0.6 });
  }

  /** Cailloux / éclats de sol projetés (marteau, réception violente). */
  debris(x, y, count = 8, color = '#8a7a6a', power = 280) {
    for (let i = 0; i < count; i++) {
      const life = rand(0.5, 0.9);
      this.#push({
        kind: 'debris', x, y: y - 2, vx: rand(-power, power) * 0.6, vy: rand(-power, -power * 0.4),
        life, maxLife: life, size: rand(1.5, 3), color, gravity: 1, angle: rand(0, 6), spin: rand(-15, 15), bounce: true,
      });
    }
  }

  /** Arme qui se brise : éclats de lame. */
  shatter(at, color) {
    for (let i = 0; i < 14; i++) {
      const life = rand(0.5, 0.9);
      const a = rand(0, Math.PI * 2);
      const s = rand(80, 260);
      this.#push({
        kind: 'shard', x: at.x, y: at.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120,
        life, maxLife: life, size: rand(2, 5), color, gravity: 1, angle: a, spin: rand(-20, 20), bounce: true,
      });
    }
    this.ring(at.x, at.y, '#ffffff', 18);
    this.flash = Math.max(this.flash, 0.12);
  }

  /** Onde de choc circulaire. */
  ring(x, y, color, radius = 18) {
    this.rings.push({ x, y, color, radius, life: 0.22, maxLife: 0.22 });
  }

  /** Onde de choc qui court au sol. */
  shock(x, y, color, radius = 80) {
    this.shocks.push({ x, y, color, radius, life: 0.4, maxLife: 0.4 });
  }

  /** Trait de coupe lumineux en travers de la cible. */
  slash(x, y, angle, length, color) {
    this.slashes.push({ x, y, angle, length, color, life: 0.18, maxLife: 0.18 });
  }

  /** Éclair noir : éclairs brisés qui jaillissent de l'impact. */
  lightning(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const len = rand(22, 48);
      const points = [{ x, y }];
      for (let k = 1; k <= 5; k++) {
        const d = (len * k) / 5;
        points.push({ x: x + Math.cos(a) * d + rand(-5, 5), y: y + Math.sin(a) * d + rand(-5, 5) });
      }
      const life = rand(0.18, 0.32);
      this.bolts.push({ points, life, maxLife: life, width: rand(1.6, 3) });
    }
  }

  /** L'Infini arrête un coup : ondulations concentriques et éclats clairs. */
  infinity(x, y) {
    this.ring(x, y, '#e8fbff', 8);
    this.ring(x, y, '#7fdcff', 16);
    this.rings.push({ x, y, color: '#b7ecff', radius: 26, life: 0.4, maxLife: 0.4 });
    this.sparks(x, y, '#dff6ff', 5, 120);
  }

  /**
   * Nom d'une technique. `big` : bandeau au centre de l'écran (territoires),
   * sinon au point (x, y) du monde, au-dessus du lanceur. `key` : remplace la
   * bulle précédente de même clé (vers successifs d'une incantation).
   */
  callout(text, { sub = '', x = 0, y = 0, color = '#ffffff', big = false, life = big ? 2.4 : 1.3, key = null } = {}) {
    // Un seul bandeau à la fois ; une seule bulle par clé (ex. un lanceur qui enchaîne).
    this.callouts = this.callouts.filter((c) => (big ? !c.big : !key || c.key !== key));
    this.callouts.push({ text, sub, x, y, color, big, life, maxLife: life, key });
  }

  /** Éjection hors de l'arène : gerbe de lumière depuis le bord de l'écran. */
  ringOut(x, y, color, dirX, dirY) {
    const a0 = Math.atan2(-dirY, -dirX);
    for (let i = 0; i < 40; i++) {
      const a = a0 + rand(-0.5, 0.5);
      const s = rand(250, 900);
      const life = rand(0.4, 0.9);
      this.#push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, maxLife: life, size: rand(2, 4), color: i % 3 ? color : '#ffffff', gravity: 0.05 });
    }
    this.ring(x, y, color, 70);
    this.ring(x, y, '#ffffff', 40);
    this.flash = Math.max(this.flash, 0.35);
    this.addShake(12);
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  update(dt, terrain) {
    this.shake = Math.max(0, this.shake - E.shakeDecay * dt * Math.max(1, this.shake));
    this.flash = Math.max(0, this.flash - dt * 1.8);
    for (const p of this.particles) {
      p.life -= dt;
      p.px = p.x;
      p.py = p.y;
      p.vy += G * p.gravity * dt;
      if (p.kind === 'dust') { p.vx *= 0.92; p.size += dt * 4; }
      if (p.kind === 'fire') p.size *= 1 - dt * 1.5;
      if (p.spin) p.angle += p.spin * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vy > 0 && terrain) {
        const floor = terrain.landing(p.x, p.py, p.y);
        if (floor) {
          p.y = floor.y;
          p.vy *= p.bounce ? -0.4 : -0.3;
          p.vx *= 0.6;
          if (p.spin) p.spin *= 0.5;
        }
      }
    }
    for (const list of [this.rings, this.shocks, this.slashes, this.bolts, this.callouts]) for (const r of list) r.life -= dt;
    this.particles = this.particles.filter((p) => p.life > 0);
    this.rings = this.rings.filter((r) => r.life > 0);
    this.shocks = this.shocks.filter((r) => r.life > 0);
    this.slashes = this.slashes.filter((r) => r.life > 0);
    this.bolts = this.bolts.filter((r) => r.life > 0);
    this.callouts = this.callouts.filter((r) => r.life > 0);
  }

  clear() {
    this.particles = [];
    this.rings = [];
    this.shocks = [];
    this.slashes = [];
    this.bolts = [];
    this.callouts = [];
    this.shake = 0;
    this.flash = 0;
  }
}
