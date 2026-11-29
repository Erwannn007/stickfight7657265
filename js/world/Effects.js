/**
 * Effets visuels purement cosmétiques : étincelles, poussière,
 * ondes de choc, tremblement d'écran. N'influencent jamais la simulation.
 */
import { CONFIG } from '../config.js';
import { rand } from '../core/math.js';

const E = CONFIG.effects;
const G = CONFIG.world.gravity;

export class Effects {
  particles = [];
  rings = [];
  shake = 0;

  #push(p) {
    if (this.particles.length >= E.maxParticles) this.particles.shift();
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

  /** Onde de choc circulaire. */
  ring(x, y, color, radius = 18) {
    this.rings.push({ x, y, color, radius, life: 0.22, maxLife: 0.22 });
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  update(dt, groundY) {
    this.shake = Math.max(0, this.shake - E.shakeDecay * dt * Math.max(1, this.shake));
    for (const p of this.particles) {
      p.life -= dt;
      p.px = p.x;
      p.py = p.y;
      p.vy += G * p.gravity * dt;
      if (p.kind === 'dust') { p.vx *= 0.92; p.size += dt * 4; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > groundY) { p.y = groundY; p.vy *= -0.3; p.vx *= 0.6; }
    }
    for (const r of this.rings) r.life -= dt;
    this.particles = this.particles.filter((p) => p.life > 0);
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  clear() {
    this.particles = [];
    this.rings = [];
    this.shake = 0;
  }
}
