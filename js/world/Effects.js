/** Effets visuels purement cosmétiques : étincelles et tremblement d'écran. */
import { CONFIG } from '../config.js';
import { rand } from '../core/math.js';

const E = CONFIG.effects;
const G = CONFIG.world.gravity;

export class Effects {
  particles = [];
  shake = 0;

  burst(x, y, color, count = 10, speed = 220) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= E.maxParticles) this.particles.shift();
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.3, speed);
      const life = rand(0.25, 0.55);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life, maxLife: life, size: rand(1.5, 3), color });
    }
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  update(dt, groundY) {
    this.shake = Math.max(0, this.shake - E.shakeDecay * dt * Math.max(1, this.shake));
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += G * 0.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > groundY) { p.y = groundY; p.vy *= -0.3; p.vx *= 0.6; }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  clear() {
    this.particles = [];
    this.shake = 0;
  }
}
