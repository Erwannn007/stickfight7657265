/**
 * Dessin des armes, dans le repère de l'arme : axe x du pommeau (0) à la pointe (len).
 * Utilisé pour l'arme tenue, l'arme au sol et les icônes de l'interface.
 */

function blade(ctx, x0, len, half, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x0, -half);
  ctx.lineTo(len - half * 2.2, -half);
  ctx.lineTo(len, 0);
  ctx.lineTo(len - half * 2.2, half);
  ctx.lineTo(x0, half);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x0, -half * 0.4);
  ctx.lineTo(len - half * 2, -half * 0.4);
  ctx.stroke();
}

function shaft(ctx, from, to, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from, 0);
  ctx.lineTo(to, 0);
  ctx.stroke();
}

const SHAPES = {
  sword(ctx, len, w) {
    const g = w.grip;
    shaft(ctx, 0, g + 1, 2.6, w.colors.handle);
    blade(ctx, g + 1.5, len, 1.9, w.colors.blade);
    ctx.fillStyle = w.colors.accent;
    ctx.fillRect(g, -4.5, 2.2, 9);
    ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill();
  },

  katana(ctx, len, w) {
    const g = w.grip;
    shaft(ctx, 0, g, 2.4, w.colors.handle);
    ctx.fillStyle = w.colors.accent;
    ctx.beginPath(); ctx.ellipse(g, 0, 1.3, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    // Lame légèrement courbe.
    ctx.fillStyle = w.colors.blade;
    ctx.beginPath();
    ctx.moveTo(g + 1, -1.3);
    ctx.quadraticCurveTo((g + len) / 2, -3.2, len, -2.4);
    ctx.quadraticCurveTo((g + len) / 2, -0.8, g + 1, 1.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(g + 2, -1.1);
    ctx.quadraticCurveTo((g + len) / 2, -2.9, len - 1, -2.3);
    ctx.stroke();
  },

  axe(ctx, len, w) {
    shaft(ctx, 0, len, 2.6, w.colors.handle);
    ctx.fillStyle = w.colors.blade;
    ctx.beginPath();
    ctx.moveTo(len - 9, -1);
    ctx.quadraticCurveTo(len - 12, -11, len - 4, -13);
    ctx.quadraticCurveTo(len + 3, -7, len - 1, -1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(len - 4, -12.5);
    ctx.quadraticCurveTo(len + 2.5, -7, len - 1, -1.5);
    ctx.stroke();
    ctx.fillStyle = w.colors.accent;
    ctx.beginPath();
    ctx.moveTo(len - 7, 1); ctx.lineTo(len - 2, 1); ctx.lineTo(len - 4.5, 6); ctx.closePath();
    ctx.fill();
  },

  spear(ctx, len, w) {
    shaft(ctx, 0, len - 7, 2.2, w.colors.handle);
    ctx.fillStyle = w.colors.blade;
    ctx.beginPath();
    ctx.moveTo(len - 9, 0);
    ctx.quadraticCurveTo(len - 6, -3.6, len, 0);
    ctx.quadraticCurveTo(len - 6, 3.6, len - 9, 0);
    ctx.fill();
    ctx.strokeStyle = w.colors.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(len - 9, 0); ctx.lineTo(len - 12, 4); ctx.moveTo(len - 9, 0); ctx.lineTo(len - 13, 2);
    ctx.stroke();
  },

  hammer(ctx, len, w) {
    shaft(ctx, 0, len - 2, 2.8, w.colors.handle);
    ctx.fillStyle = w.colors.blade;
    ctx.beginPath();
    ctx.roundRect(len - 8, -8, 10, 16, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(len - 7, -7, 2, 14);
    ctx.fillStyle = w.colors.accent;
    ctx.fillRect(len - 8, -8, 10, 2);
    ctx.fillRect(len - 8, 6, 10, 2);
  },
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
  SHAPES[weapon.kind](ctx, len, weapon);
  ctx.restore();
}

/** Traînée de lame : ruban entre les positions récentes du pommeau et de la pointe. */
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
    // On part du milieu de la lame pour un ruban qui s'affine vers la garde.
    ctx.moveTo(a.mx, a.my);
    ctx.lineTo(a.tx, a.ty);
    ctx.lineTo(b.tx, b.ty);
    ctx.lineTo(b.mx, b.my);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
