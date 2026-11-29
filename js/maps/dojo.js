/** Dojo : intérieur boisé, paravents de papier, lanternes qui se balancent. */
import { defineMap } from './registry.js';
import { fillSky, glow, drawFloors, vertical } from './paint.js';

const LANTERNS = [0.13, 0.33, 0.67, 0.87];

defineMap({
  id: 'dojo',
  name: 'Dojo',
  description: 'Le classique : sol en bois, une poutre au centre.',
  thumb: '#7a5232',
  floors: [
    { x: [0, 1], y: 290, type: 'wood' },
    { x: [0.38, 0.62], y: 200, type: 'beam', oneWay: true },
  ],
  weather: { kind: 'motes', count: 40 },

  paint(ctx, w, h, terrain) {
    fillSky(ctx, w, h, [[0, '#2a1810'], [0.6, '#3d2516'], [1, '#22140c']]);
    // Paravents de papier éclairés.
    const panelW = 70;
    for (let x = 10; x < w; x += panelW + 14) {
      ctx.fillStyle = vertical(ctx, 60, 280, [[0, 'rgba(255,214,150,0.16)'], [1, 'rgba(255,190,120,0.06)']]);
      ctx.fillRect(x, 60, panelW, 220);
      ctx.strokeStyle = 'rgba(40,20,10,0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 60, panelW, 220);
      ctx.lineWidth = 1;
      for (let gx = x + panelW / 3; gx < x + panelW; gx += panelW / 3) { ctx.beginPath(); ctx.moveTo(gx, 60); ctx.lineTo(gx, 280); ctx.stroke(); }
      for (let gy = 60 + 44; gy < 280; gy += 44) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + panelW, gy); ctx.stroke(); }
    }
    // Piliers et poutre haute.
    ctx.fillStyle = '#24140b';
    for (const x of [0, w / 2 - 6, w - 12]) ctx.fillRect(x, 0, 12, h);
    ctx.fillStyle = vertical(ctx, 34, 52, [[0, '#5a3a22'], [1, '#2a1a10']]);
    ctx.fillRect(0, 34, w, 18);
    // Rouleau calligraphié (cercle zen) au centre.
    ctx.fillStyle = '#e9dcc0';
    ctx.fillRect(w / 2 - 22, 70, 44, 90);
    ctx.strokeStyle = '#1a1410';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(w / 2, 112, 13, 0.4, Math.PI * 1.85);
    ctx.stroke();
    drawFloors(ctx, terrain, h);
  },

  back(ctx, t, w) {
    for (const [n, fx] of LANTERNS.entries()) {
      const ax = fx * w;
      const angle = Math.sin(t * 1.3 + n * 2.1) * 0.12;
      const len = 46;
      const lx = ax + Math.sin(angle) * len;
      const ly = 52 + Math.cos(angle) * len;
      ctx.strokeStyle = '#1a0f08';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ax, 52); ctx.lineTo(lx, ly); ctx.stroke();
      const flicker = 0.85 + Math.sin(t * 11 + n) * 0.05 + Math.sin(t * 23 + n * 3) * 0.05;
      glow(ctx, lx, ly + 10, 70, 'rgba(255,150,60,0.35)', flicker);
      ctx.save();
      ctx.translate(lx, ly + 10);
      ctx.rotate(angle);
      ctx.fillStyle = vertical(ctx, -12, 12, [[0, '#ff7a3a'], [0.5, '#ffb15c'], [1, '#d4482a']]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a140a';
      ctx.fillRect(-5, -13, 10, 3);
      ctx.fillRect(-5, 10, 10, 3);
      ctx.restore();
    }
  },
});
