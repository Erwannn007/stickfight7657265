/** Lac gelé : glace glissante, aurore boréale, neige. */
import { defineMap } from './registry.js';
import { fillSky, drawFloors, ridge, seeded } from './paint.js';

const AURORA = [['80,255,170', 60, 0], ['140,110,255', 90, 2]];

defineMap({
  id: 'ice',
  name: 'Lac gelé',
  description: 'Sol glissant : les dérapages sont longs et les élans dangereux.',
  thumb: '#7cb8e0',
  floors: [
    { x: [0, 1], y: 290, type: 'ice', friction: 0.22 },
    { x: [0.1, 0.28], y: 208, type: 'snowRock', oneWay: true },
    { x: [0.72, 0.9], y: 208, type: 'snowRock', oneWay: true },
    { x: [0.43, 0.57], y: 150, type: 'snowRock', oneWay: true },
  ],
  weather: { kind: 'snow', count: 90 },

  paint(ctx, w, h, terrain) {
    fillSky(ctx, w, h, [[0, '#040814'], [0.6, '#0e1f3a'], [1, '#22406a']]);
    const r = seeded(21);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.2 + r() * 0.7;
      ctx.fillRect(r() * w, r() * 200, 1, 1);
    }
    ctx.globalAlpha = 1;
    ridge(ctx, w, 230, 90, '#1a2a44', 2, 45);
    ridge(ctx, w, 265, 50, '#243a5c', 6, 30);
    // Sapins.
    for (let i = 0; i < 16; i++) {
      const x = r() * w;
      const s = 0.6 + r() * 0.6;
      ctx.fillStyle = '#0c1628';
      ctx.beginPath();
      ctx.moveTo(x, 290 - 46 * s);
      ctx.lineTo(x + 12 * s, 290);
      ctx.lineTo(x - 12 * s, 290);
      ctx.fill();
    }
    drawFloors(ctx, terrain, h);
  },

  back(ctx, t, w) {
    // Aurore boréale : rubans ondulants (un dégradé par ruban, décalé par colonne).
    ctx.globalCompositeOperation = 'lighter';
    for (const [rgb, y0, phase] of AURORA) {
      const g = ctx.createLinearGradient(0, -30, 0, 40);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(0.5, `rgba(${rgb},1)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      for (let x = 0; x < w; x += 8) {
        const wave = Math.sin(x * 0.012 + t * 0.6 + phase) * 18 + Math.sin(x * 0.03 - t * 0.9) * 6;
        ctx.globalAlpha = 0.07 + 0.05 * Math.sin(x * 0.02 + t * 1.3 + phase);
        ctx.save();
        ctx.translate(x, y0 + wave);
        ctx.fillRect(0, -30, 8, 70);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },
});
