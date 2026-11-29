/**
 * Rendu Canvas 2D. Gère la taille écran / devicePixelRatio,
 * convertit écran <-> monde, met en cache le décor.
 */
import { CONFIG } from '../config.js';
import { drawFighter } from './drawFighter.js';

const W = CONFIG.world;
const C = CONFIG.render.colors;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.background = document.createElement('canvas');
    this.scale = 1;
    this.dpr = 1;
    this.width = 0;
  }

  /** @returns {number} largeur du monde en unités */
  resize(cssWidth, cssHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.render.maxDpr);
    this.scale = cssHeight / W.height;
    this.width = cssWidth / this.scale;

    for (const c of [this.canvas, this.background]) {
      c.width = Math.round(cssWidth * this.dpr);
      c.height = Math.round(cssHeight * this.dpr);
    }
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.#paintBackground();
    return this.width;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: (clientX - rect.left) / this.scale, y: (clientY - rect.top) / this.scale };
  }

  toWorldUnits(cssPixels) {
    return cssPixels / this.scale;
  }

  #applyWorldTransform(ctx, ox = 0, oy = 0) {
    const k = this.dpr * this.scale;
    ctx.setTransform(k, 0, 0, k, ox * k, oy * k);
  }

  #paintBackground() {
    const ctx = this.background.getContext('2d');
    this.#applyWorldTransform(ctx);
    const w = this.width;

    const sky = ctx.createLinearGradient(0, 0, 0, W.groundY);
    sky.addColorStop(0, C.skyTop);
    sky.addColorStop(1, C.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, W.height);

    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < w; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, W.groundY); }
    for (let y = W.groundY; y > 0; y -= 40) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    ctx.fillStyle = C.ground;
    ctx.fillRect(0, W.groundY, w, W.height - W.groundY);
    ctx.fillStyle = C.groundLine;
    ctx.fillRect(0, W.groundY, w, 2);
  }

  render(world) {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const s = world.effects.shake;
    const ox = s ? (Math.random() - 0.5) * s : 0;
    const oy = s ? (Math.random() - 0.5) * s : 0;
    ctx.drawImage(this.background, ox * this.scale * this.dpr, oy * this.scale * this.dpr);

    this.#applyWorldTransform(ctx, ox, oy);

    const opts = { groundY: world.bounds.groundY, showBars: world.fighting };
    // Les morts derrière, les vivants devant.
    for (const f of world.fighters) if (!f.alive) drawFighter(ctx, f, opts);
    for (const f of world.fighters) if (f.alive) drawFighter(ctx, f, opts);

    this.#drawEffects(ctx, world.effects);
  }

  #drawEffects(ctx, fx) {
    ctx.lineCap = 'round';
    for (const p of fx.particles) {
      const a = p.life / p.maxLife;
      ctx.globalAlpha = a;
      if (p.kind === 'spark') {
        // Trait étiré dans le sens du mouvement.
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const r of fx.rings) {
      const t = 1 - r.life / r.maxLife;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - t) + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * (0.3 + t), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
