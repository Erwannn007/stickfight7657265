/** Toits de la ville : nuit pluvieuse, immeubles séparés par des vides mortels. */
import { defineMap } from './registry.js';
import { fillSky, glow, drawFloors, seeded } from './paint.js';

function skyline(ctx, w, h, seed, base, color, windows) {
  const r = seeded(seed);
  for (let x = -10; x < w; ) {
    const bw = 24 + r() * 46;
    const bh = 60 + r() * 140;
    ctx.fillStyle = color;
    ctx.fillRect(x, base - bh, bw, h);
    if (windows) {
      for (let y = base - bh + 6; y < base; y += 9) {
        for (let wx = x + 4; wx < x + bw - 4; wx += 7) {
          if (r() < 0.22) {
            ctx.fillStyle = `rgba(255,210,140,${0.25 + r() * 0.35})`;
            ctx.fillRect(wx, y, 3, 4);
          }
        }
      }
    }
    x += bw + 2 + r() * 6;
  }
}

defineMap({
  id: 'rooftops',
  name: 'Toits de la ville',
  description: 'Saute d’immeuble en immeuble… sans tomber dans le vide.',
  thumb: '#2a2f45',
  floors: [
    { x: [0, 0.22], y: 250, type: 'roof' },
    { x: [0.29, 0.5], y: 280, type: 'roof' },
    { x: [0.57, 0.76], y: 235, type: 'roof' },
    { x: [0.83, 1], y: 262, type: 'roof' },
    { x: [0.6, 0.72], y: 160, type: 'metal', oneWay: true },
    { x: [0.05, 0.16], y: 175, type: 'metal', oneWay: true },
  ],
  spawn: [[0.02, 0.48], [0.56, 0.98]],
  weather: { kind: 'rain', count: 110 },

  paint(ctx, w, h, terrain) {
    fillSky(ctx, w, h, [[0, '#070912'], [0.6, '#151a30'], [1, '#2a2445']]);
    glow(ctx, w * 0.78, 60, 90, 'rgba(220,230,255,0.35)');
    ctx.fillStyle = '#e9eefc';
    ctx.beginPath();
    ctx.arc(w * 0.78, 60, 16, 0, Math.PI * 2);
    ctx.fill();
    skyline(ctx, w, h, 3, 300, '#0f1222', false);
    skyline(ctx, w, h, 7, 330, '#171b30', true);
    // Brume au-dessus de la rue.
    ctx.fillStyle = 'rgba(120,110,170,0.12)';
    ctx.fillRect(0, 290, w, 70);
    drawFloors(ctx, terrain, h);
    // Enseigne néon sur la plateforme métallique.
    const sign = terrain.floors[4];
    ctx.fillStyle = 'rgba(10,10,20,0.85)';
    ctx.fillRect(sign.x1 + 4, sign.y - 30, sign.x2 - sign.x1 - 8, 26);
  },

  back(ctx, t, w, h, terrain) {
    const sign = terrain.floors[4];
    const on = Math.sin(t * 2.3) > -0.85 || Math.sin(t * 37) > 0;
    if (on) {
      glow(ctx, (sign.x1 + sign.x2) / 2, sign.y - 17, 60, 'rgba(255,60,160,0.35)');
      ctx.fillStyle = '#ff5ab4';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FIGHT', (sign.x1 + sign.x2) / 2, sign.y - 12);
    }
    // Balises rouges clignotantes.
    for (const f of terrain.floors.slice(0, 4)) {
      const blink = Math.sin(t * 3 + f.x1) > 0.6;
      if (blink) glow(ctx, f.x2 - 6, f.y - 4, 10, 'rgba(255,40,40,0.9)');
    }
  },

  front(ctx, t, w, h) {
    // Éclair occasionnel.
    const cycle = t % 9;
    if (cycle < 0.25) {
      ctx.fillStyle = `rgba(200,210,255,${(cycle < 0.08 || (cycle > 0.14 && cycle < 0.2)) ? 0.18 : 0})`;
      ctx.fillRect(0, 0, w, h);
    }
  },
});
