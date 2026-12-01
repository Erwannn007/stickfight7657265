/**
 * Cartes quadrillées : décor minimaliste (papier millimétré sombre), en
 * plusieurs tailles (CONFIG.maps.sizes). Les sols sont générés selon la
 * taille : plus la carte est grande, plus il y a d'étages et de plateformes.
 *
 * Décor `live` : redessiné à chaque image, il reste net à tous les zooms.
 */
import { defineMap } from './registry.js';

const MINOR = 20; // petit carreau (unités)
const MAJOR = 100; // grand carreau

const THEMES = {
  slate: { bg: '#121722', glow: 'rgba(90,120,190,0.10)', minor: 'rgba(120,150,210,0.07)', major: 'rgba(120,150,210,0.17)', floor: '#1d2433', floorDeep: '#141a26', top: '#8fa3d1' },
  teal: { bg: '#0e181a', glow: 'rgba(60,170,160,0.09)', minor: 'rgba(90,200,190,0.07)', major: 'rgba(90,200,190,0.16)', floor: '#16262a', floorDeep: '#0f1b1e', top: '#6fd6c8' },
  violet: { bg: '#15111e', glow: 'rgba(140,100,220,0.11)', minor: 'rgba(170,130,230,0.07)', major: 'rgba(170,130,230,0.17)', floor: '#221a31', floorDeep: '#161022', top: '#b99cff' },
};

/** Lignes d'un quadrillage sur la zone visible (épaisseur constante à l'écran). */
function gridLines(ctx, view, step, color, px) {
  const x0 = Math.floor(view.x0 / step) * step;
  const y0 = Math.floor(view.y0 / step) * step;
  ctx.strokeStyle = color;
  ctx.lineWidth = px / view.scale;
  ctx.beginPath();
  for (let x = x0; x <= view.x1; x += step) { ctx.moveTo(x, view.y0); ctx.lineTo(x, view.y1); }
  for (let y = y0; y <= view.y1; y += step) { ctx.moveTo(view.x0, y); ctx.lineTo(view.x1, y); }
  ctx.stroke();
}

function drawFloor(ctx, f, h, th, view) {
  const w = f.x2 - f.x1;
  if (f.oneWay) {
    // Plateforme traversable : barre lumineuse.
    ctx.fillStyle = th.floorDeep;
    ctx.fillRect(f.x1, f.y, w, 7);
    ctx.fillStyle = th.top;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(f.x1, f.y, w, 2.5);
    ctx.globalAlpha = 0.35;
    ctx.fillRect(f.x1, f.y + 5, w, 2);
    ctx.globalAlpha = 1;
    ctx.fillRect(f.x1, f.y, 2, 7);
    ctx.fillRect(f.x2 - 2, f.y, 2, 7);
    return;
  }
  // Bloc plein : le quadrillage continue dedans, en plus sombre.
  const bottom = Math.min(h + 40, f.y + f.depth);
  const g = ctx.createLinearGradient(0, f.y, 0, bottom);
  g.addColorStop(0, th.floor);
  g.addColorStop(1, th.floorDeep);
  ctx.fillStyle = g;
  ctx.fillRect(f.x1, f.y, w, bottom - f.y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.x1, f.y, w, bottom - f.y);
  ctx.clip();
  gridLines(ctx, { ...view, x0: Math.max(view.x0, f.x1), x1: Math.min(view.x1, f.x2), y0: Math.max(view.y0, f.y), y1: Math.min(view.y1, bottom) }, MINOR, 'rgba(0,0,0,0.22)', 1);
  ctx.restore();
  ctx.fillStyle = th.top;
  ctx.fillRect(f.x1, f.y, w, 2.5);
  ctx.globalAlpha = 0.25;
  ctx.fillRect(f.x1, f.y + 2.5, w, 3);
  ctx.globalAlpha = 1;
}

function paintGrid(theme) {
  const th = THEMES[theme];
  return (ctx, w, h, terrain, view = { x0: 0, y0: 0, x1: w, y1: h, scale: 1 }) => {
    const v = { ...view, x0: Math.max(0, view.x0), y0: Math.max(0, view.y0), x1: Math.min(w, view.x1), y1: Math.min(h, view.y1) };
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, w, h);
    // Halo central très doux, pour ne pas être trop plat.
    const g = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.max(w, h) * 0.6);
    g.addColorStop(0, th.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Petits carreaux seulement s'ils restent lisibles à ce zoom.
    if (MINOR * v.scale >= 4) gridLines(ctx, v, MINOR, th.minor, 1);
    gridLines(ctx, v, MAJOR, th.major, 1);
    for (const f of terrain.floors) {
      if (f.x2 < v.x0 || f.x1 > v.x1 || f.y > v.y1) continue;
      drawFloor(ctx, f, h, th, v);
    }
  };
}

/** Rangées de plateformes traversables, espacées pour être atteintes d'un saut. */
function platformRows(w, from, top, x0 = 0, x1 = 1, spacing = 300, width = 120) {
  const floors = [];
  const span = (x1 - x0) * w;
  const n = Math.max(1, Math.round(span / spacing));
  for (let y = from - 88, row = 0; y > top; y -= 88, row++) {
    const shift = row % 2 ? 0.25 : -0.25;
    for (let i = 0; i < n; i++) {
      const cx = x0 * w + ((i + 0.5 + (n > 1 ? shift : 0)) * span) / n;
      const c = Math.min(Math.max(cx, x0 * w + width / 2 + 10), x1 * w - width / 2 - 10);
      floors.push({ x: [(c - width / 2) / w, (c + width / 2) / w], y, oneWay: true });
    }
  }
  return floors;
}

defineMap({
  id: 'grid',
  name: 'Quadrillage',
  description: 'Un sol, des murs, rien d’autre.',
  thumb: '#1d2433',
  sized: true,
  live: true,
  floors: (w, h) => [{ x: [0, 1], y: h - 70 }],
  paint: paintGrid('slate'),
});

defineMap({
  id: 'grid_floors',
  name: 'Quadrillage à étages',
  description: 'Plateformes jusqu’au plafond : plus la carte est grande, plus il y a d’étages.',
  thumb: '#16262a',
  sized: true,
  live: true,
  floors: (w, h) => [{ x: [0, 1], y: h - 70 }, ...platformRows(w, h - 70, 120)],
  paint: paintGrid('teal'),
});

defineMap({
  id: 'grid_arena',
  name: 'Quadrillage flottant',
  description: 'Sans murs : on gagne aussi en éjectant l’adversaire dans le vide.',
  thumb: '#221a31',
  sized: true,
  live: true,
  walls: false,
  physics: { knockback: 0.75, percent: true, airJumps: 2 },
  spawn: [[0.2, 0.48], [0.52, 0.8]],
  floors: (w, h) => {
    const ground = h - 100;
    return [
      { x: [0.18, 0.82], y: ground, depth: 70 },
      { x: [0.04, 0.11], y: ground - 30, oneWay: true },
      { x: [0.89, 0.96], y: ground - 30, oneWay: true },
      ...platformRows(w, ground, 130, 0.2, 0.8, 260, 110),
    ];
  },
  paint: paintGrid('violet'),
});
