/** Volcan : bassin de lave au centre (brûle et projette), corniches, braises. */
import { defineMap } from './registry.js';
import { fillSky, glow, drawFloors, ridge, vertical } from './paint.js';

defineMap({
  id: 'volcano',
  name: 'Volcan',
  description: 'Attention au bassin de lave : il brûle et projette en l’air.',
  thumb: '#a8341c',
  floors: [
    { x: [0, 0.3], y: 245, type: 'rock' },
    { x: [0.3, 0.42], y: 295, type: 'rock' },
    { x: [0.42, 0.58], y: 305, type: 'lava', hazard: 'lava' },
    { x: [0.58, 0.7], y: 295, type: 'rock' },
    { x: [0.7, 1], y: 245, type: 'rock' },
    { x: [0.42, 0.58], y: 200, type: 'floatingRock', oneWay: true },
  ],
  weather: { kind: 'embers', count: 60 },

  paint(ctx, w, h, terrain) {
    fillSky(ctx, w, h, [[0, '#12060a'], [0.5, '#3a0f10'], [1, '#7a2414']]);
    // Volcan au loin avec cratère.
    ctx.fillStyle = '#1e0a0c';
    ctx.beginPath();
    ctx.moveTo(w * 0.2, 260);
    ctx.lineTo(w * 0.44, 70);
    ctx.lineTo(w * 0.56, 70);
    ctx.lineTo(w * 0.8, 260);
    ctx.fill();
    ridge(ctx, w, 250, 60, '#2a0d0e', 4, 40);
    ridge(ctx, w, 285, 40, '#1a0809', 8, 25);
    drawFloors(ctx, terrain, h);
  },

  back(ctx, t, w) {
    const pulse = 0.7 + Math.sin(t * 1.7) * 0.15 + Math.sin(t * 5.3) * 0.05;
    glow(ctx, w * 0.5, 70, 110, 'rgba(255,110,40,0.6)', pulse);
    // Colonnes de fumée.
    for (let i = 0; i < 6; i++) {
      const k = ((t * 0.08 + i / 6) % 1);
      ctx.fillStyle = `rgba(40,20,20,${0.35 * (1 - k)})`;
      ctx.beginPath();
      ctx.arc(w * 0.5 + Math.sin(i * 2 + t * 0.5) * 20 * k, 70 - k * 90, 12 + k * 40, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  /** Surface de lave animée (devant les combattants : elle les « avale »). */
  front(ctx, t, w, h, terrain) {
    const lava = terrain.floors.find((f) => f.hazard === 'lava');
    glow(ctx, (lava.x1 + lava.x2) / 2, lava.y, (lava.x2 - lava.x1) * 0.8, 'rgba(255,120,30,0.35)', 0.8 + Math.sin(t * 3) * 0.1);
    ctx.fillStyle = vertical(ctx, lava.y - 4, h, [[0, '#ffe066'], [0.08, '#ff8a1e'], [0.4, '#c0300e'], [1, '#5a0d06']]);
    ctx.beginPath();
    ctx.moveTo(lava.x1, h);
    for (let x = lava.x1; x <= lava.x2; x += 4) {
      ctx.lineTo(x, lava.y - 2 + Math.sin(x * 0.12 + t * 3) * 1.6 + Math.sin(x * 0.05 - t * 2) * 1.2);
    }
    ctx.lineTo(lava.x2, h);
    ctx.fill();
    // Bulles qui éclatent.
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.7 + i * 0.27) % 1;
      const x = lava.x1 + ((i * 37 + Math.floor(t * 0.7 + i * 0.27) * 53) % (lava.x2 - lava.x1));
      ctx.fillStyle = `rgba(255,220,100,${1 - k})`;
      ctx.beginPath();
      ctx.arc(x, lava.y - k * 6, 1.5 + k * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
});
