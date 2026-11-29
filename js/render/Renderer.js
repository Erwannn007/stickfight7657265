/**
 * Rendu Canvas 2D. Gère la taille écran / devicePixelRatio, convertit
 * écran <-> monde, met en cache le décor fixe de la carte.
 *
 * Ordre des calques : décor fixe → décor animé (arrière) → armes au sol →
 * combattants → effets → décor animé (avant) → météo → flash.
 */
import { CONFIG } from '../config.js';
import { drawFighter } from './drawFighter.js';
import { drawWeapon } from './drawWeapon.js';
import { Weather } from './Weather.js';
import { lerpSkeleton } from '../entities/skeleton.js';

const W = CONFIG.world;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.background = document.createElement('canvas');
    this.weather = new Weather();
    this.scale = 1;
    this.dpr = 1;
    this.width = 0;
    this.time = 0;
    this.lastFrame = performance.now();
    this.map = null;
    this.terrain = null;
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
    return this.width;
  }

  /** Prépare le décor d'une carte (à appeler après un changement de carte ou de taille). */
  setMap(map, terrain) {
    this.map = map;
    this.terrain = terrain;
    const ctx = this.background.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.background.width, this.background.height);
    this.#applyWorldTransform(ctx);
    map.paint(ctx, this.width, W.height, terrain);
    this.weather.setup(map.weather, this.width, W.height);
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

  /** @param {number} alpha fraction du pas de simulation en cours (interpolation) */
  render(world, alpha = 1) {
    const { ctx, map } = this;
    if (!map) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    this.time += dt;
    const t = this.time;
    const w = this.width;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const s = world.effects.shake;
    const ox = s ? (Math.random() - 0.5) * s : 0;
    const oy = s ? (Math.random() - 0.5) * s : 0;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.background, ox * this.scale * this.dpr, oy * this.scale * this.dpr);

    this.#applyWorldTransform(ctx, ox, oy);
    map.back?.(ctx, t, w, W.height, this.terrain);

    for (const it of world.items) this.#drawItem(ctx, it, alpha, t);

    const opts = { terrain: world.terrain, showBars: world.fighting };
    // Les morts derrière, les vivants devant.
    const draw = (f) => drawFighter(ctx, f, opts, lerpSkeleton(f.prevSkeleton, f.skeleton, alpha));
    for (const f of world.fighters) if (!f.alive) draw(f);
    for (const f of world.fighters) if (f.alive) draw(f);

    this.#drawEffects(ctx, world.effects, alpha);
    map.front?.(ctx, t, w, W.height, this.terrain);
    this.weather.update(dt, t, w, W.height);
    this.weather.draw(ctx, t);

    if (world.effects.flash > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, world.effects.flash)})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  /** Arme au sol : légère lueur pulsée pour qu'on la repère, éclat qui passe. */
  #drawItem(ctx, it, alpha, t) {
    const x = it.prev.x + (it.x - it.prev.x) * alpha;
    const y = it.prev.y + (it.y - it.prev.y) * alpha;
    const angle = it.prev.angle + (it.angle - it.prev.angle) * alpha;
    const { base, tip } = it.segment(x, y, angle);
    if (it.onGround) {
      const pulse = 0.25 + 0.2 * Math.sin(t * 4 + it.id);
      ctx.strokeStyle = `rgba(255,240,200,${pulse})`;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
    } else if (it.dangerous) {
      ctx.strokeStyle = it.weapon.trail;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, it.weapon.length / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    drawWeapon(ctx, it.weapon, base, tip, Math.cos(angle) >= 0 ? 1 : -1);
    // Éclat qui balaie la lame.
    const k = (t * 0.6 + it.id * 0.37) % 1;
    if (it.onGround && k < 0.25) {
      const gx = base.x + (tip.x - base.x) * (k * 4);
      const gy = base.y + (tip.y - base.y) * (k * 4);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(gx - 2.5, gy - 0.4, 5, 0.8);
      ctx.fillRect(gx - 0.4, gy - 2.5, 0.8, 5);
    }
  }

  #drawEffects(ctx, fx, alpha) {
    ctx.lineCap = 'round';
    for (const p of fx.particles) {
      const a = p.life / p.maxLife;
      ctx.globalAlpha = a;
      const x = p.px + (p.x - p.px) * alpha;
      const y = p.py + (p.y - p.py) * alpha;
      switch (p.kind) {
        case 'spark':
          // Trait étiré dans le sens du mouvement.
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - p.vx * 0.025, y - p.vy * 0.025);
          ctx.stroke();
          break;
        case 'fire':
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.3, p.size), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          break;
        case 'debris':
        case 'shard':
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(p.angle);
          ctx.fillStyle = p.color;
          if (p.kind === 'shard') {
            ctx.beginPath();
            ctx.moveTo(-p.size, 0); ctx.lineTo(0, -p.size * 0.4); ctx.lineTo(p.size, 0); ctx.lineTo(0, p.size * 0.4);
            ctx.fill();
          } else {
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          }
          ctx.restore();
          break;
        default:
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(x, y, p.size, 0, Math.PI * 2);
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
    // Ondes de choc au sol : ellipse aplatie qui s'élargit.
    for (const s of fx.shocks) {
      const t = 1 - s.life / s.maxLife;
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.radius * (0.2 + t), 6 + 8 * t, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    // Coups de lame : trait lumineux qui s'affine.
    ctx.globalCompositeOperation = 'lighter';
    for (const s of fx.slashes) {
      const k = s.life / s.maxLife;
      const dx = Math.cos(s.angle) * s.length * 0.5;
      const dy = Math.sin(s.angle) * s.length * 0.5;
      ctx.globalAlpha = k;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 5 * k;
      ctx.beginPath();
      ctx.moveTo(s.x - dx, s.y - dy);
      ctx.lineTo(s.x + dx, s.y + dy);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6 * k;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
}
