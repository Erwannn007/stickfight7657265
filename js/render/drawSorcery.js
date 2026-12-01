/**
 * Dessin des techniques occultes : territoires (derrière les combattants),
 * orbes et projectiles (devant), gestes d'incantation, étourdissement,
 * éclairs noirs et noms des techniques (à l'échelle de l'écran).
 * Purement visuel : la logique est dans js/sorcery/.
 */
import { BONES } from '../entities/skeleton.js';
import { seeded } from '../maps/paint.js';

const TAU = Math.PI * 2;

/** Halo additif (lumière). */
function glow(ctx, x, y, r, inner, outer = 'rgba(0,0,0,0)') {
  if (!(r > 0)) return; // un rayon négatif ferait lever une exception au canvas
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Sphère lumineuse : cœur blanc, couleur, puis halo. */
function orb(ctx, x, y, r, mid, edge) {
  if (!(r > 0)) return;
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y, r * 2.6, edge);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

/** Petits éclairs qui crépitent autour d'un point. */
function crackle(ctx, x, y, r, color, n = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.8;
  for (let i = 0; i < n; i++) {
    let a = Math.random() * TAU;
    let px = x + Math.cos(a) * r * 0.6;
    let py = y + Math.sin(a) * r * 0.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let k = 0; k < 3; k++) {
      a += (Math.random() - 0.5) * 1.4;
      px += Math.cos(a) * r * 0.45;
      py += Math.sin(a) * r * 0.45;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

// ---- Territoires (derrière les combattants) -----------------------------------------

const STARS = (() => {
  const r = seeded(77);
  return Array.from({ length: 170 }, (_, i) => ({ a: r() * TAU, d: Math.sqrt(r()), s: 0.6 + r() * 1.5, f: 1 + r() * 3, blue: i % 6 === 0 }));
})();

/** Fondu d'un territoire : apparition, puis disparition (ou bris). */
const domainAlpha = (d) => (d.ending ? Math.max(0, 1 - d.endT / 0.6) : Math.min(1, d.t / 0.2));

/** Sphère de l'espace infini : l'univers à perte de vue, un trou noir au centre. */
function drawVoid(ctx, d, t) {
  const k = domainAlpha(d);
  const r = d.radius;
  if (r < 2 || k <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(d.x, d.y, r, 0, TAU);
  ctx.clip();
  const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r);
  g.addColorStop(0, '#13204a');
  g.addColorStop(0.45, '#070b1f');
  g.addColorStop(1, '#010208');
  ctx.globalAlpha = 0.94 * k;
  ctx.fillStyle = g;
  ctx.fillRect(d.x - r, d.y - r, r * 2, r * 2);
  for (const [i, s] of STARS.entries()) {
    const tw = 0.5 + 0.5 * Math.sin(t * s.f + i);
    ctx.globalAlpha = k * (0.25 + 0.75 * tw);
    ctx.fillStyle = s.blue ? '#9fe7ff' : '#ffffff';
    ctx.fillRect(d.x + Math.cos(s.a) * s.d * r, d.y + Math.sin(s.a) * s.d * r, s.s, s.s);
  }
  // Flots d'informations qui filent vers le centre.
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 1;
  for (let i = 0; i < 28; i++) {
    const a = i * 2.39996 + t * 0.15;
    const ph = (t * 0.7 + i * 0.137) % 1;
    const r1 = r * (1 - ph);
    const r2 = Math.max(0, r1 - r * 0.14);
    ctx.globalAlpha = 0.45 * ph * k;
    ctx.strokeStyle = i % 3 ? '#a8e4ff' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(d.x + Math.cos(a) * r1, d.y + Math.sin(a) * r1);
    ctx.lineTo(d.x + Math.cos(a) * r2, d.y + Math.sin(a) * r2);
    ctx.stroke();
  }
  // Trou noir : anneau de lumière autour d'un cœur d'ombre.
  const cr = Math.min(r * 0.24, 70);
  ctx.globalAlpha = k;
  glow(ctx, d.x, d.y, cr * 2.4, 'rgba(170,225,255,0.5)');
  ctx.lineWidth = cr * 0.2;
  ctx.strokeStyle = 'rgba(235,250,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(d.x, d.y, cr, cr * 0.96, t * 0.3, 0, TAU);
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(d.x, d.y, cr * 0.84, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Bord du territoire.
  ctx.globalAlpha = k;
  ctx.strokeStyle = 'rgba(190,240,255,0.16)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(d.x, d.y, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,248,255,0.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (d.shattered) cracks(ctx, d, k);
  ctx.globalAlpha = 1;
}

/** Fissures d'un territoire qui vole en éclats. */
function cracks(ctx, d, k) {
  const r = seeded(Math.round(d.x));
  ctx.strokeStyle = `rgba(255,255,255,${0.9 * k})`;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    let a = r() * TAU;
    let x = d.x + Math.cos(a) * d.radius * 0.15;
    let y = d.y + Math.sin(a) * d.radius * 0.15;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      a += (r() - 0.5) * 0.8;
      x += Math.cos(a) * d.radius * 0.22;
      y += Math.sin(a) * d.radius * 0.22;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/** Reliquaire abominable : ciel rouge sang et temple de crânes derrière Sukuna. */
function drawShrine(ctx, d, t) {
  const k = domainAlpha(d);
  const r = d.radius;
  if (k <= 0) return;
  const g = ctx.createRadialGradient(d.x, d.y, r * 0.05, d.x, d.y, Math.max(1, r));
  g.addColorStop(0, 'rgba(160,0,24,0.5)');
  g.addColorStop(0.65, 'rgba(100,0,18,0.32)');
  g.addColorStop(1, 'rgba(60,0,10,0)');
  ctx.globalAlpha = k;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(d.x, d.y, Math.max(1, r), 0, TAU);
  ctx.fill();
  const rise = Math.min(1, d.t / 0.5);
  ctx.save();
  ctx.translate(d.x, d.groundY);
  ctx.scale(1, 1 - (1 - rise) ** 3);
  shrineBuilding(ctx, t);
  ctx.restore();
  if (d.shattered) cracks(ctx, d, k);
  ctx.globalAlpha = 1;
}

/** Le temple (repère local : pied au sol en (0, 0), ~175 unités de haut). */
function shrineBuilding(ctx, t) {
  const dark = '#170709';
  const edge = '#4a1820';
  // Monceau de crânes.
  ctx.fillStyle = '#2a1416';
  ctx.beginPath();
  ctx.ellipse(0, 0, 82, 30, 0, Math.PI, TAU);
  ctx.fill();
  const r = seeded(13);
  for (let row = 0; row < 3; row++) {
    const y = -6 - row * 8;
    const span = 70 - row * 18;
    for (let x = -span; x <= span; x += 11) {
      const sx = x + (r() - 0.5) * 4;
      ctx.fillStyle = '#d9cdb8';
      ctx.beginPath();
      ctx.arc(sx, y, 4.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1a0c0c';
      ctx.fillRect(sx - 2.4, y - 1, 1.8, 1.8);
      ctx.fillRect(sx + 0.6, y - 1, 1.8, 1.8);
    }
  }
  // Socle et piliers.
  ctx.fillStyle = dark;
  ctx.fillRect(-64, -36, 128, 8);
  for (const x of [-56, -32, 25, 49]) {
    ctx.fillStyle = dark;
    ctx.fillRect(x, -108, 7, 72);
    ctx.fillStyle = edge;
    ctx.fillRect(x, -108, 1.5, 72);
  }
  // La gueule : un portail bordé de dents, rougeoyant.
  const pulse = 0.75 + 0.25 * Math.sin(t * 3);
  ctx.fillStyle = '#2a0006';
  ctx.beginPath();
  ctx.ellipse(-3, -72, 24, 32, 0, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, -3, -72, 30, `rgba(255,30,50,${0.45 * pulse})`);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ece2cf';
  for (let i = 0; i < 6; i++) {
    const x = -23 + i * 8;
    ctx.beginPath();
    ctx.moveTo(x, -100); ctx.lineTo(x + 8, -100); ctx.lineTo(x + 4, -88);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, -42); ctx.lineTo(x + 8, -42); ctx.lineTo(x + 4, -54);
    ctx.fill();
  }
  // Toits à deux étages, avant-toits relevés.
  const roof = (y, half, h) => {
    ctx.beginPath();
    ctx.moveTo(-half - 12, y - 10);
    ctx.quadraticCurveTo(-half * 0.6, y, -half * 0.4, y - h * 0.4);
    ctx.lineTo(half * 0.4, y - h * 0.4);
    ctx.quadraticCurveTo(half * 0.6, y, half + 12, y - 10);
    ctx.lineTo(half * 0.5, y - h);
    ctx.lineTo(-half * 0.5, y - h);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = '#0f0406';
  roof(-104, 80, 22);
  roof(-128, 54, 18);
  ctx.fillStyle = edge;
  ctx.fillRect(-27, -147, 54, 3);
  // Cornes.
  ctx.fillStyle = '#d8cfc0';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 18, -146);
    ctx.quadraticCurveTo(s * 52, -150, s * 66, -182);
    ctx.quadraticCurveTo(s * 44, -160, s * 26, -144);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawSpellsBack(ctx, spells, t) {
  for (const s of spells) {
    if (s.kind === 'void') drawVoid(ctx, s, t);
    else if (s.kind === 'shrine') drawShrine(ctx, s, t);
  }
}

// ---- Orbes et projectiles (devant les combattants) ------------------------------------

function drawBlue(ctx, s, t) {
  const fade = s.t > s.life - 0.15 ? (s.life - s.t) / 0.15 : 1;
  const grow = Math.min(1, s.t / 0.2) * fade;
  ctx.globalCompositeOperation = 'lighter';
  // Ondes qui se resserrent : tout est aspiré vers le centre.
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const ph = 1 - ((t * 1.6 + i / 3) % 1);
    ctx.strokeStyle = `rgba(94,200,255,${0.28 * (1 - ph) * grow})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.reach * ph, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const ph = (t * 1.3 + i / 16) % 1;
    const a = i * 2.4 + ph * 5;
    const rr = (1 - ph) * s.reach * 0.65 + 6;
    ctx.fillStyle = `rgba(170,230,255,${ph * grow})`;
    ctx.fillRect(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr, 1.6, 1.6);
  }
  ctx.globalCompositeOperation = 'source-over';
  orb(ctx, s.x, s.y, (13 + Math.sin(t * 20) * 0.8) * grow, '#3aa8ff', 'rgba(40,140,255,0.45)');
}

function drawRed(ctx, s) {
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(s.x - s.dir * 46, s.y, s.x, s.y);
  g.addColorStop(0, 'rgba(255,48,72,0)');
  g.addColorStop(1, 'rgba(255,80,100,0.75)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s.x - s.dir * 46, s.y);
  ctx.lineTo(s.x, s.y);
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  orb(ctx, s.x, s.y, 8, '#ff3048', 'rgba(255,40,60,0.55)');
  crackle(ctx, s.x, s.y, 12, 'rgba(255,170,180,0.8)');
}

function drawPurple(ctx, s, t) {
  const r = s.radius;
  // Sillage : une tranchée effacée derrière la sphère.
  const tail = Math.min(Math.abs(s.x - s.startX), 640);
  const x0 = s.x - s.dir * tail;
  const g = ctx.createLinearGradient(x0, 0, s.x, 0);
  g.addColorStop(0, 'rgba(120,40,200,0)');
  g.addColorStop(1, 'rgba(150,70,240,0.4)');
  ctx.fillStyle = g;
  ctx.fillRect(Math.min(x0, s.x), s.y - r * 0.85, tail, r * 1.7);
  ctx.fillStyle = 'rgba(8,0,18,0.45)';
  ctx.fillRect(Math.min(x0, s.x), s.y - r * 0.35, tail, r * 0.7);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, s.x, s.y, r * 3, 'rgba(178,107,255,0.5)');
  ctx.globalCompositeOperation = 'source-over';
  const body = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
  body.addColorStop(0, '#fbf2ff');
  body.addColorStop(0.35, '#d9b3ff');
  body.addColorStop(0.75, '#8f3dff');
  body.addColorStop(1, '#3b0a6b');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, TAU);
  ctx.fill();
  // Rouge et Bleu tourbillonnent encore à l'intérieur.
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 2.5;
  const a = t * 9;
  ctx.strokeStyle = 'rgba(255,77,94,0.85)';
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 0.62, a, a + 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(94,200,255,0.85)';
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 0.62, a + Math.PI, a + Math.PI + 2);
  ctx.stroke();
  crackle(ctx, s.x, s.y, r * 1.3, 'rgba(230,200,255,0.7)', 4);
  ctx.globalCompositeOperation = 'source-over';
}

/** Démantèlement : un croissant à peine visible qui fend l'air. */
function drawKai(ctx, s) {
  if (!s.launched) return;
  const [a, b] = s.ends();
  const mx = (a.x + b.x) / 2 + s.dir * 12;
  const my = (a.y + b.y) / 2;
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,79,123,0.4)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mx, my, b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 0.8;
  for (const k of [-0.4, 0, 0.4]) {
    const y = my + (b.y - a.y) * k * 0.5;
    ctx.beginPath();
    ctx.moveTo(mx - s.dir * 10, y);
    ctx.lineTo(mx - s.dir * 34, y);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawFuga(ctx, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(s.vy, s.vx));
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 0, 0, 22, 'rgba(255,140,40,0.55)');
  const g = ctx.createLinearGradient(-30, 0, 4, 0);
  g.addColorStop(0, 'rgba(255,90,20,0)');
  g.addColorStop(1, '#fff1b8');
  ctx.strokeStyle = g;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(2, 0);
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-3, -5);
  ctx.lineTo(-1, 0);
  ctx.lineTo(-3, 5);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const x = -6 - i * 7;
    const h = 4 + Math.sin(t * 30 + i * 2) * 2;
    ctx.fillStyle = `rgba(255,${120 + i * 20},40,${0.7 - i * 0.12})`;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 6, -h);
    ctx.lineTo(x - 4, 0);
    ctx.lineTo(x - 6, h);
    ctx.fill();
  }
  ctx.restore();
}

function drawFlames(ctx, s, t) {
  const k = Math.min(1, (s.life - s.t) / 0.5, s.t / 0.15);
  ctx.globalCompositeOperation = 'lighter';
  for (let x = s.x1; x < s.x2; x += 7) {
    const h = (10 + 7 * Math.sin(t * 9 + x * 0.7) + 4 * Math.sin(t * 17 + x)) * k;
    const g = ctx.createLinearGradient(0, s.y, 0, s.y - h);
    g.addColorStop(0, 'rgba(255,70,20,0.8)');
    g.addColorStop(1, 'rgba(255,220,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 5, s.y);
    ctx.quadraticCurveTo(x - 2, s.y - h * 0.6, x + 1, s.y - h);
    ctx.quadraticCurveTo(x + 3, s.y - h * 0.5, x + 5, s.y);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Tranchant du monde : un trait, puis une fente dans l'espace qui se referme. */
function drawWorldCut(ctx, s) {
  const [a, b] = s.ends();
  const k = 1 - s.t / s.life;
  ctx.lineCap = 'butt';
  if (s.t < 0.12) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    return;
  }
  const w = 4.5 * k;
  const nx = -Math.sin(s.angle) * w;
  const ny = Math.cos(s.angle) * w;
  ctx.globalAlpha = k;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = w * 2;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(a.x + nx * sgn, a.y + ny * sgn);
    ctx.lineTo(b.x + nx * sgn, b.y + ny * sgn);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Silhouette laissée par la téléportation de Gojo. */
function drawGhost(ctx, s) {
  const j = s.joints;
  ctx.globalAlpha = 0.45 * (1 - s.t / s.life);
  ctx.strokeStyle = s.owner.character.bodyColor;
  ctx.lineWidth = s.owner.character.body.lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [p, q] of BONES) { ctx.moveTo(j[p].x, j[p].y); ctx.lineTo(j[q].x, j[q].y); }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(j.head.x, j.head.y, s.headRadius, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

const FRONT = { blue: drawBlue, red: drawRed, purple: drawPurple, kai: drawKai, fuga: drawFuga, flames: drawFlames, worldcut: drawWorldCut, ghost: drawGhost };

export function drawSpellsFront(ctx, spells, t) {
  for (const s of spells) FRONT[s.kind]?.(ctx, s, t);
}

// ---- Sur le combattant ----------------------------------------------------------------

/** Ce que le lanceur tient entre ses mains pendant l'incantation. */
export function drawCasting(ctx, f, sk) {
  const c = f.casting;
  const { t } = c;
  const rel = c.tech.release;
  const hf = sk.handF;
  const hb = sk.handB;
  switch (c.tech.id) {
    case 'blue':
      if (t < rel) orb(ctx, hf.x, hf.y, 2 + 5 * Math.min(1, t / rel), '#3aa8ff', 'rgba(40,140,255,0.5)');
      break;
    case 'red':
      if (t < rel) {
        orb(ctx, hf.x, hf.y, 2 + 5 * Math.min(1, t / rel), '#ff3048', 'rgba(255,40,60,0.55)');
        if (t > 0.2) crackle(ctx, hf.x, hf.y, 9, 'rgba(255,170,180,0.8)', 2);
      }
      break;
    case 'purple':
      if (t < 0.6) {
        const k = Math.min(1, t / 0.18);
        orb(ctx, hb.x, hb.y, 3 + 5 * k, '#3aa8ff', 'rgba(40,140,255,0.5)');
        orb(ctx, hf.x, hf.y, 3 + 5 * k, '#ff3048', 'rgba(255,40,60,0.5)');
      } else if (t < rel) {
        const x = (hf.x + hb.x) / 2 + f.facing * 6;
        const y = (hf.y + hb.y) / 2;
        orb(ctx, x, y, 8 + 70 * (t - 0.6), '#b26bff', 'rgba(170,90,255,0.6)');
        crackle(ctx, x, y, 16, 'rgba(230,200,255,0.8)', 3);
      }
      break;
    case 'void':
    case 'shrine': {
      const x = c.tech.id === 'void' ? hf.x : (hf.x + hb.x) / 2;
      const y = c.tech.id === 'void' ? hf.y : (hf.y + hb.y) / 2;
      const color = c.tech.id === 'void' ? 'rgba(200,240,255,0.7)' : 'rgba(255,40,70,0.7)';
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y, 10 + 6 * Math.sin(t * 30), color);
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'rct': {
      const chest = { x: (sk.neck.x + sk.hip.x) / 2, y: (sk.neck.y + sk.hip.y) / 2 };
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, chest.x, chest.y, 34 + 4 * Math.sin(t * 20), 'rgba(200,255,220,0.32)');
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'dismantle':
      if (t < rel + 0.1) {
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, hf.x, hf.y, 8, 'rgba(255,80,120,0.7)');
        ctx.globalCompositeOperation = 'source-over';
      }
      break;
    case 'fuga':
      if (t > 0.32 && t < rel + 0.03) drawFireBow(ctx, f, hf, hb, t);
      break;
    case 'world_slash': {
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, hf.x, hf.y, 6 + 10 * Math.min(1, t / rel), 'rgba(255,235,240,0.75)');
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    default:
  }
}

/** Arc et flèche de feu de Fûga. */
function drawFireBow(ctx, f, hf, hb, t) {
  const s = f.facing;
  const base = s > 0 ? 0 : Math.PI;
  const cx = hf.x - s * 6;
  const flick = Math.sin(t * 40) * 0.6;
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, hf.x, hf.y, 24, 'rgba(255,120,30,0.4)');
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,140,40,0.9)';
  ctx.lineWidth = 2.6 + flick;
  ctx.beginPath();
  ctx.arc(cx, hf.y, 16, base - 1.15, base + 1.15);
  ctx.stroke();
  const top = { x: cx + Math.cos(base - 1.15) * 16, y: hf.y + Math.sin(base - 1.15) * 16 };
  const bot = { x: cx + Math.cos(base + 1.15) * 16, y: hf.y + Math.sin(base + 1.15) * 16 };
  ctx.strokeStyle = 'rgba(255,220,150,0.7)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y); ctx.lineTo(hb.x, hb.y); ctx.lineTo(bot.x, bot.y);
  ctx.stroke();
  ctx.strokeStyle = '#fff0b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hb.x, hb.y);
  ctx.lineTo(hf.x + s * 14, hf.y);
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
}

/** Victime de la Sphère de l'espace infini : trop d'informations d'un coup. */
export function drawStun(ctx, f, sk) {
  const h = sk.head;
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * TAU;
    const r1 = sk.headRadius + 2 + Math.random() * 4;
    const r2 = r1 + 4 + Math.random() * 8;
    ctx.strokeStyle = `rgba(200,240,255,${0.35 + Math.random() * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(h.x + Math.cos(a) * r1, h.y + Math.sin(a) * r1);
    ctx.lineTo(h.x + Math.cos(a) * r2, h.y + Math.sin(a) * r2);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Figé dans une image (Naoya) : la victime est prise dans un photogramme de pellicule. */
export function drawFilmFrame(ctx, f, sk) {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const k of ['head', 'neck', 'hip', 'handF', 'handB', 'footF', 'footB', 'elbowF', 'elbowB', 'kneeF', 'kneeB']) {
    x0 = Math.min(x0, sk[k].x); x1 = Math.max(x1, sk[k].x);
    y0 = Math.min(y0, sk[k].y); y1 = Math.max(y1, sk[k].y);
  }
  x0 -= 12; x1 += 12; y0 -= sk.headRadius + 10; y1 += 6;
  const w = x1 - x0;
  const h = y1 - y0;
  ctx.fillStyle = 'rgba(245,230,176,0.13)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = 'rgba(245,230,176,0.85)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x0, y0, w, h);
  // Bandes perforées en haut et en bas.
  ctx.fillStyle = 'rgba(20,16,8,0.75)';
  ctx.fillRect(x0, y0 - 6, w, 6);
  ctx.fillRect(x0, y1, w, 6);
  ctx.fillStyle = 'rgba(245,230,176,0.8)';
  for (let x = x0 + 3; x < x1 - 3; x += 7) {
    ctx.fillRect(x, y0 - 4.5, 3, 3);
    ctx.fillRect(x, y1 + 1.5, 3, 3);
  }
}

/** L'Infini : un voile à peine visible, qui ondule quand il arrête un coup. */
export function drawInfinity(ctx, f, sk) {
  const cx = (sk.neck.x + sk.hip.x) / 2;
  const cy = (sk.neck.y + sk.hip.y) / 2 + 4;
  const hit = f.infinityT / 0.35;
  ctx.strokeStyle = `rgba(190,240,255,${0.07 + 0.5 * hit})`;
  ctx.lineWidth = 0.8 + hit;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 22 + hit * 4, 40 + hit * 4, 0, 0, TAU);
  ctx.stroke();
  if (hit > 0) {
    ctx.strokeStyle = `rgba(230,250,255,${0.35 * hit})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 17, 34, 0, 0, TAU);
    ctx.stroke();
  }
}

// ---- Effets à l'impact ----------------------------------------------------------------

/** Éclairs noirs (cœur noir, liseré rouge). */
export function drawBolts(ctx, bolts) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const b of bolts) {
    const k = b.life / b.maxLife;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(b.points[0].x, b.points[0].y);
      for (const p of b.points) ctx.lineTo(p.x, p.y);
    };
    ctx.globalAlpha = k;
    ctx.strokeStyle = '#ff2040';
    ctx.lineWidth = b.width + 2.4;
    path();
    ctx.stroke();
    ctx.strokeStyle = '#050002';
    ctx.lineWidth = b.width;
    path();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/**
 * Noms des techniques, dessinés à l'échelle de l'écran (pixels CSS).
 * @param project (x, y) monde → écran
 */
export function drawCallouts(ctx, callouts, project, w, h) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const c of callouts) {
    const age = c.maxLife - c.life;
    const alpha = Math.max(0, Math.min(1, age / 0.12, c.life / 0.35));
    ctx.globalAlpha = alpha;
    if (c.big) {
      const y = h * 0.3;
      const slide = (1 - Math.min(1, age / 0.25)) * w * 0.08;
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(0, y - 38, w, 76);
      ctx.fillStyle = c.color;
      ctx.fillRect(0, y - 38, w, 1.5);
      ctx.fillRect(0, y + 36.5, w, 1.5);
      ctx.font = "900 34px 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif";
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(c.text, w / 2 - slide, y - 8);
      ctx.shadowBlur = 0;
      ctx.font = '800 13px -apple-system, system-ui, sans-serif';
      ctx.fillStyle = c.color;
      ctx.fillText(c.sub, w / 2 + slide, y + 22);
    } else {
      const p = project(c.x, c.y);
      const y = p.y - Math.min(age, 0.6) * 20;
      ctx.font = "900 21px 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(c.text, p.x, y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, p.x, y);
      if (c.sub) {
        ctx.font = '800 10px -apple-system, system-ui, sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeText(c.sub, p.x, y + 17);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(c.sub, p.x, y + 17);
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';
}
