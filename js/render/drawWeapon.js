/**
 * Dessin des armes, dans le repère de l'arme : axe x du pommeau (0) à la pointe (len),
 * y perpendiculaire (y < 0 : côté du tranchant). Utilisé pour l'arme tenue,
 * l'arme au sol et les icônes de l'interface.
 *
 * Chaque arme : contour sombre pour la lisibilité, métal en dégradé avec fil
 * brillant, manches gainés, pièces ornementales.
 */

const OUTLINE = 'rgba(8,10,18,0.85)';

function outline(ctx, width = 0.7) {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Dégradé perpendiculaire à l'arme (y), pour l'effet de volume. */
function across(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

const STEEL = [[0, '#f6f9ff'], [0.35, '#cfd7e4'], [0.7, '#9aa5b8'], [1, '#6c768a']];
const GOLD = [[0, '#ffe9a0'], [0.5, '#d4a640'], [1, '#8a6418']];
const WOOD = [[0, '#b08050'], [0.5, '#7a5230'], [1, '#4a3018']];

/** Manche rectangulaire avec bandes de cuir en diagonale. */
function wrappedGrip(ctx, x0, x1, half, base, wrap) {
  ctx.beginPath();
  ctx.roundRect(x0, -half, x1 - x0, half * 2, half * 0.6);
  ctx.fillStyle = base;
  ctx.fill();
  outline(ctx, 0.5);
  ctx.strokeStyle = wrap;
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (let x = x0 + 0.6; x < x1 - 0.4; x += 1.4) {
    ctx.moveTo(x, -half);
    ctx.lineTo(x + 0.9, half);
  }
  ctx.stroke();
}

/** Hampe en bois avec veinure. */
function woodShaft(ctx, x0, x1, half) {
  ctx.beginPath();
  ctx.roundRect(x0, -half, x1 - x0, half * 2, half);
  ctx.fillStyle = across(ctx, -half, half, WOOD);
  ctx.fill();
  outline(ctx, 0.5);
  ctx.strokeStyle = 'rgba(40,22,10,0.45)';
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  for (let x = x0 + 3; x < x1 - 3; x += 7) {
    ctx.moveTo(x, -half * 0.3);
    ctx.quadraticCurveTo(x + 2, half * 0.2, x + 4, -half * 0.1);
  }
  ctx.stroke();
}

function band(ctx, x, width, half, colors = GOLD) {
  ctx.beginPath();
  ctx.rect(x, -half, width, half * 2);
  ctx.fillStyle = across(ctx, -half, half, colors);
  ctx.fill();
  outline(ctx, 0.4);
}

function rivet(ctx, x, y) {
  ctx.fillStyle = '#e8edf5';
  ctx.beginPath();
  ctx.arc(x, y, 0.55, 0, Math.PI * 2);
  ctx.fill();
}

const SHAPES = {
  // ---- Épée longue : garde en croix, gouttière, pommeau à gemme ---------------------
  sword(ctx, len, w) {
    const g = w.grip;
    wrappedGrip(ctx, 0.8, g, 1.35, '#3a2618', 'rgba(170,120,70,0.7)');
    // Pommeau
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = across(ctx, -2.2, 2.2, GOLD);
    ctx.fill();
    outline(ctx, 0.5);
    ctx.fillStyle = '#c8202f';
    ctx.beginPath();
    ctx.arc(0, 0, 0.8, 0, Math.PI * 2);
    ctx.fill();
    // Lame
    const b0 = g + 1.8;
    ctx.beginPath();
    ctx.moveTo(b0, -2);
    ctx.lineTo(len - 5, -1.6);
    ctx.lineTo(len, 0);
    ctx.lineTo(len - 5, 1.6);
    ctx.lineTo(b0, 2);
    ctx.closePath();
    ctx.fillStyle = across(ctx, -2, 2, STEEL);
    ctx.fill();
    outline(ctx);
    // Gouttière et fil
    ctx.strokeStyle = 'rgba(90,100,120,0.8)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(b0 + 1, 0);
    ctx.lineTo(len - 8, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(b0 + 0.5, -1.7);
    ctx.lineTo(len - 4.5, -1.35);
    ctx.lineTo(len - 0.6, -0.1);
    ctx.stroke();
    // Garde en croix aux quillons recourbés
    ctx.beginPath();
    ctx.moveTo(g - 0.4, -5.4);
    ctx.quadraticCurveTo(g + 1.6, -3, g + 1.4, 0);
    ctx.quadraticCurveTo(g + 1.6, 3, g - 0.4, 5.4);
    ctx.lineTo(g + 0.6, 5.6);
    ctx.quadraticCurveTo(g + 2.8, 3, g + 2.6, 0);
    ctx.quadraticCurveTo(g + 2.8, -3, g + 0.6, -5.6);
    ctx.closePath();
    ctx.fillStyle = across(ctx, -5.6, 5.6, GOLD);
    ctx.fill();
    outline(ctx, 0.5);
  },

  // ---- Katana : cordage en losanges, tsuba, lame courbe à ligne de trempe -------------
  katana(ctx, len, w) {
    const g = w.grip;
    // Poignée : base claire + cordage sombre en losanges
    ctx.beginPath();
    ctx.roundRect(0, -1.45, g, 2.9, 0.8);
    ctx.fillStyle = '#efe6d2';
    ctx.fill();
    outline(ctx, 0.5);
    ctx.strokeStyle = w.colors.handle;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let x = 0.4; x < g - 0.6; x += 1.6) {
      ctx.moveTo(x, -1.45);
      ctx.lineTo(x + 0.8, 1.45);
      ctx.moveTo(x + 0.8, -1.45);
      ctx.lineTo(x, 1.45);
    }
    ctx.stroke();
    ctx.fillStyle = '#2a2d36';
    ctx.fillRect(-0.6, -1.5, 0.9, 3);
    // Lame courbe
    const b0 = g + 1.8;
    const mid = (b0 + len) / 2;
    ctx.beginPath();
    ctx.moveTo(b0, -1.4);
    ctx.quadraticCurveTo(mid, -3.6, len, -2.8);
    ctx.quadraticCurveTo(len - 2.5, -1.2, len - 4, -0.9);
    ctx.quadraticCurveTo(mid, -0.6, b0, 1.2);
    ctx.closePath();
    ctx.fillStyle = across(ctx, -3.6, 1.2, [[0, '#7f8aa0'], [0.45, '#cfd7e4'], [1, '#f8fbff']]);
    ctx.fill();
    outline(ctx, 0.6);
    // Ligne de trempe (hamon), ondulée près du tranchant
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(b0 + 1, 0.1);
    for (let x = b0 + 1; x < len - 5; x += 2.4) {
      const t = (x - b0) / (len - b0);
      const yEdge = (1 - t) * 0.6 - t * 1.6;
      ctx.quadraticCurveTo(x + 1.2, yEdge - 1.1, x + 2.4, yEdge - 0.3);
    }
    ctx.stroke();
    // Habaki (collier doré) et tsuba (garde ovale)
    ctx.fillStyle = across(ctx, -1.6, 1.6, GOLD);
    ctx.fillRect(g + 0.9, -1.6, 1.2, 3);
    ctx.beginPath();
    ctx.ellipse(g + 0.4, 0, 1.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = across(ctx, -3.8, 3.8, [[0, '#3a2a18'], [0.5, '#1a120a'], [1, '#3a2a18']]);
    ctx.fill();
    ctx.strokeStyle = '#c9a040';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  },

  // ---- Hache barbue : hampe en bois, tête rivetée, pointe arrière -----------------------
  axe(ctx, len, w) {
    // Dessinée côté y < 0 puis retournée : le tranchant fait face à la cible.
    ctx.scale(1, -1);
    woodShaft(ctx, 0, len, 1.35);
    wrappedGrip(ctx, 0.3, 8, 1.5, '#2c1d12', 'rgba(150,100,60,0.7)');
    // Pointe arrière
    ctx.beginPath();
    ctx.moveTo(len - 7.5, 1.3);
    ctx.lineTo(len - 5, 6.5);
    ctx.lineTo(len - 2.8, 1.3);
    ctx.closePath();
    ctx.fillStyle = across(ctx, 1.3, 6.5, STEEL);
    ctx.fill();
    outline(ctx, 0.5);
    // Lame barbue : le tranchant courbe part de la barbe (vers le manche) jusqu'à la corne haute.
    ctx.beginPath();
    ctx.moveTo(len - 8.5, -1.4);
    ctx.lineTo(len - 8.5, -3.2);
    ctx.quadraticCurveTo(len - 10, -6.2, len - 15.5, -8.2);
    ctx.quadraticCurveTo(len - 12, -15.5, len - 0.5, -15.2);
    ctx.quadraticCurveTo(len - 1.6, -9, len - 1.8, -3.2);
    ctx.lineTo(len - 1.8, -1.4);
    ctx.closePath();
    ctx.fillStyle = across(ctx, -15.5, -1.4, [[0, '#f4f8ff'], [0.25, '#c3ccda'], [1, '#5d6678']]);
    ctx.fill();
    outline(ctx, 0.7);
    // Biseau et fil du tranchant
    ctx.beginPath();
    ctx.moveTo(len - 15.5, -8.2);
    ctx.quadraticCurveTo(len - 12, -15.5, len - 0.5, -15.2);
    ctx.quadraticCurveTo(len - 9.5, -12.6, len - 13, -8.6);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(len - 15.2, -8.4);
    ctx.quadraticCurveTo(len - 12, -15.3, len - 0.7, -15);
    ctx.stroke();
    // Collier et rivets
    band(ctx, len - 9, 7.4, 1.9, [[0, '#5d6678'], [0.5, '#2f3542'], [1, '#5d6678']]);
    rivet(ctx, len - 7, 0);
    rivet(ctx, len - 3.4, 0);
  },

  // ---- Lance : lame en feuille, douille en bronze, pompon rouge --------------------------
  spear(ctx, len, w) {
    woodShaft(ctx, 0, len - 9, 1.05);
    // Talon métallique et ligatures de cuir
    band(ctx, -0.5, 2.2, 1.3, [[0, '#9aa5b8'], [1, '#4a5262']]);
    band(ctx, w.grip - 3, 6, 1.3, [[0, '#4a3020'], [1, '#2a1a10']]);
    // Pompon de crin
    ctx.strokeStyle = w.colors.accent;
    ctx.lineWidth = 0.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const s = (i - 2) * 0.9;
      ctx.moveTo(len - 11.5, s * 0.4);
      ctx.quadraticCurveTo(len - 14, 2 + s, len - 16.5 + i * 0.4, 4.5 + Math.abs(s));
    }
    ctx.stroke();
    // Douille en bronze
    ctx.beginPath();
    ctx.moveTo(len - 12.5, -1.4);
    ctx.lineTo(len - 9.5, -1.9);
    ctx.lineTo(len - 9.5, 1.9);
    ctx.lineTo(len - 12.5, 1.4);
    ctx.closePath();
    ctx.fillStyle = across(ctx, -1.9, 1.9, [[0, '#f0c070'], [0.5, '#b0782a'], [1, '#6a4510']]);
    ctx.fill();
    outline(ctx, 0.5);
    // Lame en feuille avec nervure centrale
    ctx.beginPath();
    ctx.moveTo(len - 9.8, 0);
    ctx.quadraticCurveTo(len - 6.5, -3.6, len, 0);
    ctx.quadraticCurveTo(len - 6.5, 3.6, len - 9.8, 0);
    ctx.closePath();
    ctx.fillStyle = across(ctx, -3.6, 3.6, STEEL);
    ctx.fill();
    outline(ctx, 0.6);
    ctx.strokeStyle = 'rgba(80,90,110,0.9)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(len - 9.5, 0);
    ctx.lineTo(len - 0.8, 0);
    ctx.stroke();
  },

  // ---- Marteau de guerre : tête biseautée cerclée, emblème, hampe cerclée ----------------
  hammer(ctx, len, w) {
    woodShaft(ctx, 0, len - 3, 1.45);
    for (let x = 6; x < len - 12; x += 7) band(ctx, x, 1.6, 1.7, [[0, '#9aa5b8'], [1, '#4a5262']]);
    // Pointe du pommeau
    ctx.beginPath();
    ctx.moveTo(0.5, -1.5);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(0.5, 1.5);
    ctx.closePath();
    ctx.fillStyle = '#8a93a6';
    ctx.fill();
    outline(ctx, 0.4);
    // Tête : bloc biseauté
    const x0 = len - 9.5;
    const x1 = len + 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + 1.2, -9.5);
    ctx.lineTo(x1 - 1.2, -9.5);
    ctx.lineTo(x1, -8.2);
    ctx.lineTo(x1, 8.2);
    ctx.lineTo(x1 - 1.2, 9.5);
    ctx.lineTo(x0 + 1.2, 9.5);
    ctx.lineTo(x0, 8.2);
    ctx.lineTo(x0, -8.2);
    ctx.closePath();
    const head = ctx.createLinearGradient(x0, 0, x1, 0);
    head.addColorStop(0, '#5d6678');
    head.addColorStop(0.35, '#c3ccda');
    head.addColorStop(0.6, '#9aa5b8');
    head.addColorStop(1, '#4a5262');
    ctx.fillStyle = head;
    ctx.fill();
    outline(ctx, 0.7);
    // Faces de frappe cerclées d'or
    ctx.save();
    ctx.translate(0, -8.55);
    band(ctx, x0 + 0.3, x1 - x0 - 0.6, 0.95);
    ctx.restore();
    ctx.save();
    ctx.translate(0, 8.55);
    band(ctx, x0 + 0.3, x1 - x0 - 0.6, 0.95);
    ctx.restore();
    // Emblème
    ctx.beginPath();
    ctx.arc((x0 + x1) / 2, 0, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = across(ctx, -2.6, 2.6, GOLD);
    ctx.fill();
    outline(ctx, 0.4);
    ctx.strokeStyle = '#6a4510';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo((x0 + x1) / 2, -1.6);
    ctx.lineTo((x0 + x1) / 2, 1.6);
    ctx.moveTo((x0 + x1) / 2 - 1.2, -0.6);
    ctx.lineTo((x0 + x1) / 2 + 1.2, 0.6);
    ctx.stroke();
  },
};

/** Lance céleste inversée : anneau au pommeau, garde fourchue, lame droite. */
SHAPES.isoh = (ctx, len, w) => {
  const g = w.grip;
  // Anneau (la chaîne s'y accroche).
  ctx.beginPath();
  ctx.arc(-1.6, 0, 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = '#9aa1b2';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  wrappedGrip(ctx, 0, g, 1.3, w.colors.handle, '#6b5a7a');
  // Garde fourchue : une branche vers l'avant de chaque côté.
  ctx.beginPath();
  ctx.moveTo(g, -3.4);
  ctx.lineTo(g + 1.2, -3.4);
  ctx.lineTo(g + 5, -5.2);
  ctx.lineTo(g + 1.8, -2.2);
  ctx.lineTo(g + 1.8, 2.2);
  ctx.lineTo(g + 5, 5.2);
  ctx.lineTo(g + 1.2, 3.4);
  ctx.lineTo(g, 3.4);
  ctx.closePath();
  ctx.fillStyle = across(ctx, -5, 5, STEEL);
  ctx.fill();
  outline(ctx, 0.5);
  // Lame droite à double tranchant.
  ctx.beginPath();
  ctx.moveTo(g + 1.8, -1.3);
  ctx.lineTo(len - 4, -1.1);
  ctx.lineTo(len, 0);
  ctx.lineTo(len - 4, 1.1);
  ctx.lineTo(g + 1.8, 1.3);
  ctx.closePath();
  ctx.fillStyle = across(ctx, -1.3, 1.3, [[0, '#f6f8ff'], [0.5, '#c9cfdc'], [1, '#7c8498']]);
  ctx.fill();
  outline(ctx, 0.5);
  // Reflet violet : l'arme annule les techniques.
  ctx.strokeStyle = 'rgba(160,140,240,0.8)';
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(g + 3, 0);
  ctx.lineTo(len - 3, 0);
  ctx.stroke();
};

/**
 * @param base  point du pommeau        tip  pointe de l'arme
 * @param flip  -1 pour retourner la lame (côté du tranchant selon le regard)
 */
export function drawWeapon(ctx, weapon, base, tip, flip = 1) {
  const dx = tip.x - base.x;
  const dy = tip.y - base.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.scale(1, flip);
  ctx.lineCap = 'butt';
  SHAPES[weapon.kind](ctx, len, weapon);
  ctx.restore();
}

/** Traînée de lame : ruban entre les positions récentes du milieu de la lame et de la pointe. */
export function drawSlashTrail(ctx, trail, color) {
  if (trail.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = color;
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    ctx.globalAlpha = (i / trail.length) * 0.45;
    ctx.beginPath();
    ctx.moveTo(a.mx, a.my);
    ctx.lineTo(a.tx, a.ty);
    ctx.lineTo(b.tx, b.ty);
    ctx.lineTo(b.mx, b.my);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
