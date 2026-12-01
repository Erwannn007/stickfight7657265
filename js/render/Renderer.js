/**
 * Rendu Canvas 2D. Gère la taille écran / devicePixelRatio, la caméra,
 * convertit écran <-> monde, met en cache le décor fixe de la carte.
 *
 * Caméra : au placement, toute la carte est visible ; pendant un combat sur une
 * grande carte, elle suit les combattants (cadre qui les englobe tous, zoom
 * jusqu'à la taille normale). Sur une petite carte, elle ne bouge pas.
 *
 * Ordre des calques : décor fixe → décor animé (arrière) → territoires →
 * armes au sol → combattants → effets → techniques → décor animé (avant) →
 * météo → flash → noms des techniques (à l'échelle de l'écran).
 */
import { CONFIG } from '../config.js';
import { clamp } from '../core/math.js';
import { drawFighter } from './drawFighter.js';
import { drawWeapon } from './drawWeapon.js';
import { drawSpellsBack, drawSpellsFront, drawBolts, drawCallouts } from './drawSorcery.js';
import { Weather } from './Weather.js';
import { lerpSkeleton } from '../entities/skeleton.js';

const W = CONFIG.world;
const CAM = CONFIG.camera;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.background = document.createElement('canvas');
    this.weather = new Weather();
    this.dpr = 1;
    this.cssW = 1;
    this.cssH = 1;
    this.baseScale = 1; // pixels CSS par unité, à l'échelle d'une petite carte
    this.worldW = 1;
    this.worldH = 1;
    this.fitZoom = 1;
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.time = 0;
    this.lastFrame = performance.now();
    this.map = null;
    this.terrain = null;
  }

  /** @returns {number} largeur de l'écran en unités d'une petite carte */
  resize(cssWidth, cssHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.render.maxDpr);
    this.cssW = cssWidth;
    this.cssH = cssHeight;
    this.baseScale = cssHeight / W.height;

    for (const c of [this.canvas, this.background]) {
      c.width = Math.round(cssWidth * this.dpr);
      c.height = Math.round(cssHeight * this.dpr);
    }
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    return cssWidth / this.baseScale;
  }

  /** Prépare la carte du monde (à appeler après un changement de carte, de taille ou d'écran). */
  setMap(world) {
    this.map = world.map;
    this.terrain = world.terrain;
    this.worldW = world.width;
    this.worldH = world.height;
    this.fitZoom = Math.min(this.cssW / this.worldW, this.cssH / this.worldH);
    this.cam = { x: this.worldW / 2, y: this.worldH / 2, zoom: this.fitZoom };
    if (!this.map.live) {
      // Décor fixe mis en cache, à la résolution de la vue d'ensemble.
      const ctx = this.background.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.background.width, this.background.height);
      this.#applyWorldTransform(ctx, this.#view());
      this.map.paint(ctx, this.worldW, this.worldH, this.terrain, this.#view());
    }
    const weather = this.map.weather;
    const area = Math.min(4, (this.worldH / W.height) ** 2);
    this.weather.setup(weather && { ...weather, count: Math.round(weather.count * area) }, this.worldW, this.worldH);
  }

  /** Zone du monde visible : { x0, y0, x1, y1, scale } (scale = pixels CSS par unité). */
  #view() {
    const { x, y, zoom } = this.cam;
    const hw = this.cssW / (2 * zoom);
    const hh = this.cssH / (2 * zoom);
    return { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh, scale: zoom };
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const v = this.#view();
    return { x: v.x0 + (clientX - rect.left) / this.cam.zoom, y: v.y0 + (clientY - rect.top) / this.cam.zoom };
  }

  /** Facteur de dézoom par rapport à la vue d'une petite carte (1 = taille normale). */
  get zoomOut() {
    return this.baseScale / this.cam.zoom;
  }

  /** Position horizontale à l'écran (-1 à gauche, 1 à droite), pour le son. */
  panOf(x) {
    const half = this.cssW / (2 * this.cam.zoom);
    return (x - this.cam.x) / half;
  }

  /** Pixels CSS → unités d'une petite carte (zones de sécurité de l'écran). */
  toWorldUnits(cssPixels) {
    return cssPixels / this.baseScale;
  }

  #applyWorldTransform(ctx, v, ox = 0, oy = 0) {
    const k = this.dpr * v.scale;
    ctx.setTransform(k, 0, 0, k, (ox - v.x0) * k, (oy - v.y0) * k);
  }

  /**
   * Cadre visé : toute la carte, ou (en combat sur une grande carte) le
   * rectangle qui englobe les combattants vivants et les territoires.
   * @param frozen un combattant est tenu au doigt : la caméra ne bouge pas
   */
  #updateCamera(world, dt, frozen) {
    const fit = this.fitZoom;
    const max = Math.max(fit, this.baseScale * CAM.maxZoom);
    let tx = this.worldW / 2;
    let ty = this.worldH / 2;
    let tz = fit;
    if (world.fighting && max > fit * 1.01) {
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      const include = (xa, xb, ya, yb) => {
        x0 = Math.min(x0, xa); x1 = Math.max(x1, xb);
        y0 = Math.min(y0, ya); y1 = Math.max(y1, yb);
      };
      for (const f of world.fighters) {
        if (f.alive && !world.terrain.isOut(f.x, f.y)) include(f.x, f.x, f.y, f.y);
      }
      for (const d of world.activeDomains()) include(d.x - d.R * 0.7, d.x + d.R * 0.7, d.y - d.R * 0.5, d.y + d.R * 0.5);
      if (x0 <= x1) {
        const m = CAM.margin;
        x0 -= m.x; x1 += m.x; y0 -= m.top; y1 += m.bottom;
        tz = clamp(Math.min(this.cssW / (x1 - x0), this.cssH / (y1 - y0)), fit, max);
        tx = (x0 + x1) / 2;
        ty = (y0 + y1) / 2;
      }
    }
    if (!frozen) {
      const k = 1 - Math.exp(-dt * CAM.follow);
      // Zoom interpolé en échelle logarithmique : aussi doux en avant qu'en arrière.
      this.cam.zoom = Math.exp(Math.log(this.cam.zoom) + (Math.log(tz) - Math.log(this.cam.zoom)) * k);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
    }
    // Jamais au-delà des bords de la carte.
    const hw = this.cssW / (2 * this.cam.zoom);
    const hh = this.cssH / (2 * this.cam.zoom);
    this.cam.x = this.worldW <= 2 * hw ? this.worldW / 2 : clamp(this.cam.x, hw, this.worldW - hw);
    this.cam.y = this.worldH <= 2 * hh ? this.worldH / 2 : clamp(this.cam.y, hh, this.worldH - hh);
  }

  /**
   * @param {number} alpha fraction du pas de simulation en cours (interpolation)
   * @param {{ frozen?: boolean }} opts
   */
  render(world, alpha = 1, { frozen = false } = {}) {
    const { ctx, map } = this;
    if (!map) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    this.time += dt;
    const t = this.time;
    const w = this.worldW;
    const h = this.worldH;

    this.#updateCamera(world, dt, frozen);
    const v = this.#view();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const s = world.effects.shake;
    const ox = s ? (Math.random() - 0.5) * s : 0;
    const oy = s ? (Math.random() - 0.5) * s : 0;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.#applyWorldTransform(ctx, v, ox, oy);
    if (map.live) map.paint(ctx, w, h, this.terrain, v);
    else ctx.drawImage(this.background, 0, 0, w, h);
    map.back?.(ctx, t, w, h, this.terrain);
    drawSpellsBack(ctx, world.spells, t);

    for (const it of world.items) this.#drawItem(ctx, it, alpha, t);

    const opts = { terrain: world.terrain, showBars: world.fighting };
    // Les morts derrière, les vivants devant.
    const draw = (f) => drawFighter(ctx, f, opts, lerpSkeleton(f.prevSkeleton, f.skeleton, alpha));
    for (const f of world.fighters) if (!f.alive) draw(f);
    for (const f of world.fighters) if (f.alive) draw(f);

    this.#drawEffects(ctx, world.effects, alpha);
    drawSpellsFront(ctx, world.spells, t);
    map.front?.(ctx, t, w, h, this.terrain);
    this.weather.update(dt, t, w, h);
    this.weather.draw(ctx, t);

    if (world.effects.flash > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, world.effects.flash)})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Noms des techniques : taille fixe à l'écran, quel que soit le zoom.
    if (world.effects.callouts.length) {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const zoom = this.cam.zoom;
      drawCallouts(ctx, world.effects.callouts, (x, y) => ({ x: (x - v.x0) * zoom, y: (y - v.y0) * zoom }), this.cssW, this.cssH);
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
    drawBolts(ctx, fx.bolts);
  }
}
