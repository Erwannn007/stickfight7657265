/**
 * Sanctuaire céleste : arène de « platform fighter ».
 * Île flottante au-dessus du vide, plateformes traversables, pas de murs :
 * on gagne aussi en éjectant l'adversaire hors de l'écran. Plus un combattant
 * est blessé, plus il vole loin.
 */
import { defineMap } from './registry.js';
import { fillSky, glow, drawFloors, seeded } from './paint.js';

function cloud(ctx, x, y, s, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffe9f2';
  for (const [dx, dy, r] of [[0, 0, 14], [14, -6, 12], [28, 0, 13], [12, 5, 12]]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

defineMap({
  id: 'sky',
  name: 'Sanctuaire céleste',
  description: 'Île flottante et plateformes : éjecte tes adversaires dans le vide.',
  thumb: '#8a6ac0',
  walls: false,
  physics: { knockback: 0.75, percent: true, airJumps: 2 },
  spawn: [[0.2, 0.46], [0.54, 0.8]],
  floors: [
    { x: [0.17, 0.83], y: 265, type: 'island', depth: 90 },
    { x: [0.26, 0.41], y: 195, type: 'cloud', oneWay: true },
    { x: [0.59, 0.74], y: 195, type: 'cloud', oneWay: true },
    { x: [0.425, 0.575], y: 128, type: 'cloud', oneWay: true },
  ],
  weather: { kind: 'sparkles', count: 30 },

  paint(ctx, w, h, terrain) {
    fillSky(ctx, w, h, [[0, '#141a45'], [0.45, '#5b3f8c'], [0.8, '#e0809a'], [1, '#ffc48a']]);
    const r = seeded(9);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.3 + r() * 0.6;
      ctx.fillRect(r() * w, r() * h * 0.4, 1, 1);
    }
    ctx.globalAlpha = 1;
    glow(ctx, w * 0.5, h * 0.95, 220, 'rgba(255,210,150,0.55)');
    // Îles lointaines.
    for (let i = 0; i < 5; i++) {
      const x = r() * w;
      const y = 150 + r() * 120;
      const s = 0.4 + r() * 0.5;
      ctx.fillStyle = `rgba(60,40,90,${0.35 + r() * 0.2})`;
      ctx.beginPath();
      ctx.moveTo(x - 40 * s, y);
      ctx.lineTo(x + 40 * s, y);
      ctx.lineTo(x + 10 * s, y + 35 * s);
      ctx.lineTo(x - 15 * s, y + 25 * s);
      ctx.closePath();
      ctx.fill();
    }
    drawFloors(ctx, terrain, h);
  },

  back(ctx, t, w) {
    // Nuages en parallaxe, qui défilent en boucle.
    for (let layer = 0; layer < 2; layer++) {
      const speed = 6 + layer * 10;
      for (let i = 0; i < 5; i++) {
        const span = w + 160;
        const x = ((i * span) / 5 + t * speed) % span - 80;
        const y = 45 + layer * 55 + Math.sin(i * 3.7) * 18;
        cloud(ctx, x, y, 0.8 + layer * 0.5, 0.18 + layer * 0.12);
      }
    }
  },
});
