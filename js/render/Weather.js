/**
 * Particules d'ambiance d'une carte (neige, pluie, braises, poussières, étincelles).
 * Purement décoratif, animé en temps réel (indépendant de la simulation).
 */
import { rand } from '../core/math.js';

const KINDS = {
  snow: {
    spawn: (w, h, any) => ({ x: rand(0, w), y: any ? rand(0, h) : -5, vx: rand(-8, 8), vy: rand(18, 40), size: rand(0.8, 2.2), phase: rand(0, 6) }),
    move: (p, dt, t) => { p.x += (p.vx + Math.sin(t * 1.5 + p.phase) * 12) * dt; p.y += p.vy * dt; },
    draw: (ctx, p) => { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(p.x, p.y, p.size, p.size); },
  },
  rain: {
    spawn: (w, h, any) => ({ x: rand(-40, w), y: any ? rand(0, h) : -10, vx: 60, vy: rand(420, 560), size: rand(6, 11) }),
    move: (p, dt) => { p.x += p.vx * dt; p.y += p.vy * dt; },
    draw: (ctx, p) => {
      ctx.strokeStyle = 'rgba(170,190,255,0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.size * 0.11, p.y - p.size);
      ctx.stroke();
    },
  },
  embers: {
    spawn: (w, h, any) => ({ x: rand(0, w), y: any ? rand(0, h) : h + 5, vx: rand(-10, 10), vy: rand(-60, -25), size: rand(0.8, 2), phase: rand(0, 6) }),
    move: (p, dt, t) => { p.x += (p.vx + Math.sin(t * 2 + p.phase) * 15) * dt; p.y += p.vy * dt; },
    draw: (ctx, p, t) => {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8 + p.phase);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(p.x, p.y, p.size, p.size);
      ctx.globalAlpha = 1;
    },
    up: true,
  },
  motes: {
    spawn: (w, h) => ({ x: rand(0, w), y: rand(40, h - 60), vx: rand(-4, 4), vy: rand(-5, 5), size: rand(0.6, 1.4), phase: rand(0, 6) }),
    move: (p, dt, t) => { p.x += (p.vx + Math.sin(t * 0.5 + p.phase) * 3) * dt; p.y += (p.vy + Math.cos(t * 0.4 + p.phase) * 3) * dt; },
    draw: (ctx, p, t) => {
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.5 + p.phase);
      ctx.fillStyle = '#ffd9a0';
      ctx.fillRect(p.x, p.y, p.size, p.size);
      ctx.globalAlpha = 1;
    },
    stay: true,
  },
  sparkles: {
    spawn: (w, h) => ({ x: rand(0, w), y: rand(0, h * 0.8), size: rand(1, 2.5), phase: rand(0, 6), speed: rand(1, 3) }),
    move: () => {},
    draw: (ctx, p, t) => {
      const a = Math.max(0, Math.sin(t * p.speed + p.phase));
      if (a < 0.05) return;
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = '#ffffff';
      const s = p.size * a;
      ctx.fillRect(p.x - s, p.y - 0.4, s * 2, 0.8);
      ctx.fillRect(p.x - 0.4, p.y - s, 0.8, s * 2);
      ctx.globalAlpha = 1;
    },
    stay: true,
  },
};

export class Weather {
  constructor() {
    this.kind = null;
    this.particles = [];
  }

  setup(config, w, h) {
    this.kind = config ? KINDS[config.kind] : null;
    this.particles = this.kind ? Array.from({ length: config.count }, () => this.kind.spawn(w, h, true)) : [];
  }

  update(dt, t, w, h) {
    const k = this.kind;
    if (!k) return;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      k.move(p, dt, t);
      const out = k.up ? p.y < -10 : p.y > h + 10 || p.x > w + 40;
      if (out || (k.stay && (p.x < -5 || p.x > w + 5))) this.particles[i] = k.spawn(w, h, false);
    }
  }

  draw(ctx, t) {
    if (!this.kind) return;
    for (const p of this.particles) this.kind.draw(ctx, p, t);
  }
}
