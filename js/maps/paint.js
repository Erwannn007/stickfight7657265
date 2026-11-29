/** Outils de dessin partagés par les cartes (décors et sols). */

/** Générateur pseudo-aléatoire reproductible : le décor est identique à chaque dessin. */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

export function fillSky(ctx, w, h, stops) {
  ctx.fillStyle = vertical(ctx, 0, h, stops);
  ctx.fillRect(0, 0, w, h);
}

export function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/** Silhouette de montagnes / collines. */
export function ridge(ctx, w, baseY, amp, color, seed, step = 30) {
  const r = seeded(seed);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 400);
  for (let x = -step; x <= w + step; x += step) ctx.lineTo(x, baseY - r() * amp);
  ctx.lineTo(w + step, baseY + 400);
  ctx.fill();
}

const bottomOf = (f, h) => Math.min(h + 20, f.y + f.depth);

// ---- Styles de sols ---------------------------------------------------------------

const STYLES = {
  wood(ctx, f, h) {
    const b = bottomOf(f, h);
    ctx.fillStyle = vertical(ctx, f.y, b, [[0, '#7a5232'], [1, '#3b2414']]);
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, b - f.y);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    const r = seeded(f.x1 + 3);
    for (let y = f.y + 9; y < b; y += 9) {
      ctx.beginPath(); ctx.moveTo(f.x1, y); ctx.lineTo(f.x2, y); ctx.stroke();
      for (let x = f.x1 + r() * 40; x < f.x2; x += 40 + r() * 30) {
        ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y); ctx.stroke();
      }
    }
    ctx.fillStyle = '#b07a48';
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, 2.5);
  },

  beam(ctx, f, h) {
    ctx.fillStyle = '#4a2f1c';
    // Pieds de la poutre : jusqu'au sol situé en dessous.
    const legs = Math.min(h, f.y + 90) - f.y;
    for (const x of [f.x1 + 8, f.x2 - 12]) ctx.fillRect(x, f.y, 4, legs);
    ctx.fillStyle = vertical(ctx, f.y, f.y + 7, [[0, '#a06c3e'], [1, '#5c3a20']]);
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, 7);
  },

  stone(ctx, f, h) {
    const b = bottomOf(f, h);
    ctx.fillStyle = vertical(ctx, f.y, b, [[0, '#5d6475'], [1, '#2a2e38']]);
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, b - f.y);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    for (let y = f.y + 10, row = 0; y < b; y += 10, row++) {
      ctx.beginPath(); ctx.moveTo(f.x1, y); ctx.lineTo(f.x2, y); ctx.stroke();
      for (let x = f.x1 + (row % 2) * 12; x < f.x2; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y); ctx.stroke();
      }
    }
    ctx.fillStyle = '#8a93a8';
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, 2);
  },

  /** Île flottante : herbe dessus, roche qui s'effile dessous. */
  island(ctx, f) {
    const r = seeded(f.x1 + 11);
    const w = f.x2 - f.x1;
    ctx.fillStyle = vertical(ctx, f.y, f.y + f.depth, [[0, '#6b5a4a'], [1, '#2b2230']]);
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y);
    ctx.lineTo(f.x2, f.y);
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const t = 1 - i / n;
      const x = f.x1 + w * t;
      const taper = Math.sin(t * Math.PI);
      ctx.lineTo(x, f.y + 8 + taper * (f.depth - 8) * (0.7 + r() * 0.3));
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 14; i++) {
      const x = f.x1 + 10 + r() * (w - 20);
      ctx.beginPath(); ctx.moveTo(x, f.y + 8); ctx.lineTo(x + (r() - 0.5) * 10, f.y + 20 + r() * 30); ctx.stroke();
    }
    ctx.fillStyle = vertical(ctx, f.y - 2, f.y + 8, [[0, '#8ee07a'], [1, '#3f8f4a']]);
    ctx.fillRect(f.x1 - 2, f.y - 1, w + 4, 8);
    ctx.fillStyle = '#b8f5a0';
    ctx.fillRect(f.x1 - 2, f.y - 1, w + 4, 1.5);
  },

  /** Plateforme lumineuse traversable. */
  cloud(ctx, f) {
    glow(ctx, (f.x1 + f.x2) / 2, f.y + 2, (f.x2 - f.x1) * 0.6, 'rgba(160,200,255,0.25)');
    ctx.fillStyle = vertical(ctx, f.y, f.y + 6, [[0, 'rgba(235,245,255,0.95)'], [1, 'rgba(150,180,230,0.6)']]);
    ctx.beginPath();
    ctx.roundRect(f.x1, f.y, f.x2 - f.x1, 6, 3);
    ctx.fill();
  },

  /** Toit d'immeuble : rebord + façade avec fenêtres. */
  roof(ctx, f, h) {
    const b = bottomOf(f, h);
    const r = seeded(Math.round(f.x1 * 7 + f.y));
    ctx.fillStyle = vertical(ctx, f.y, b, [[0, '#2a2f45'], [1, '#141726']]);
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, b - f.y);
    for (let y = f.y + 14; y < b - 6; y += 16) {
      for (let x = f.x1 + 8; x < f.x2 - 10; x += 14) {
        const lit = r() < 0.35;
        ctx.fillStyle = lit ? `rgba(255,${200 + r() * 40},${110 + r() * 60},${0.55 + r() * 0.35})` : 'rgba(80,90,120,0.35)';
        ctx.fillRect(x, y, 7, 9);
      }
    }
    ctx.fillStyle = '#4a5270';
    ctx.fillRect(f.x1 - 2, f.y, f.x2 - f.x1 + 4, 4);
  },

  /** Plateforme métallique (enseigne, château d'eau). */
  metal(ctx, f, h) {
    ctx.strokeStyle = '#3c4258';
    ctx.lineWidth = 2;
    for (const x of [f.x1 + 6, f.x2 - 6]) { ctx.beginPath(); ctx.moveTo(x, f.y); ctx.lineTo(x, Math.min(h, f.y + 80)); ctx.stroke(); }
    ctx.fillStyle = '#6a7390';
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(f.x1, f.y + 4, f.x2 - f.x1, 2);
  },

  rock(ctx, f, h) {
    const b = bottomOf(f, h);
    const r = seeded(Math.round(f.x1 + f.y * 3));
    ctx.fillStyle = vertical(ctx, f.y, b, [[0, '#3a2a2a'], [1, '#160d0d']]);
    ctx.beginPath();
    ctx.moveTo(f.x1, b);
    ctx.lineTo(f.x1, f.y + 3);
    for (let x = f.x1; x <= f.x2; x += 12) ctx.lineTo(x, f.y + r() * 2);
    ctx.lineTo(f.x2, f.y + 3);
    ctx.lineTo(f.x2, b);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,90,30,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < (f.x2 - f.x1) / 25; i++) {
      let x = f.x1 + r() * (f.x2 - f.x1);
      let y = f.y + 6 + r() * 20;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) { x += (r() - 0.5) * 14; y += 4 + r() * 8; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.fillStyle = '#5a4040';
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, 2);
  },

  /** Roche flottante traversable. */
  floatingRock(ctx, f) {
    ctx.fillStyle = vertical(ctx, f.y, f.y + 22, [[0, '#4a3434'], [1, '#1d1212']]);
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y);
    ctx.lineTo(f.x2, f.y);
    ctx.lineTo(f.x2 - 10, f.y + 12);
    ctx.lineTo((f.x1 + f.x2) / 2, f.y + 24);
    ctx.lineTo(f.x1 + 10, f.y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6a4a40';
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, 2);
  },

  ice(ctx, f, h) {
    const b = bottomOf(f, h);
    ctx.fillStyle = vertical(ctx, f.y, b, [[0, '#bfe6ff'], [0.15, '#7cb8e0'], [1, '#1f3f63']]);
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, b - f.y);
    const r = seeded(5);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < (f.x2 - f.x1) / 30; i++) {
      const x = f.x1 + r() * (f.x2 - f.x1);
      ctx.beginPath(); ctx.moveTo(x, f.y + 3); ctx.lineTo(x + 6 + r() * 20, f.y + 8 + r() * 10); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(f.x1, f.y, f.x2 - f.x1, 1.5);
  },

  snowRock(ctx, f) {
    ctx.fillStyle = vertical(ctx, f.y, f.y + 20, [[0, '#5f6f86'], [1, '#2a3346']]);
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y);
    ctx.lineTo(f.x2, f.y);
    ctx.lineTo(f.x2 - 8, f.y + 16);
    ctx.lineTo(f.x1 + 8, f.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2f8ff';
    ctx.beginPath();
    ctx.roundRect(f.x1 - 2, f.y - 2, f.x2 - f.x1 + 4, 5, 2);
    ctx.fill();
  },

  /** La lave est animée : rien de fixe ici (voir carte volcan). */
  lava() {},
};

export function drawFloors(ctx, terrain, h) {
  for (const f of terrain.floors) (STYLES[f.type] ?? STYLES.stone)(ctx, f, h);
}
