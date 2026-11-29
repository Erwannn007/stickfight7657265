/** Dessin d'un stickman à partir de son squelette (animé ou ragdoll). */
import { CONFIG } from '../config.js';

const LW = CONFIG.render.lineWidth;

function line(ctx, a, b) {
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
}

/** Trace uniquement le squelette : réutilisé pour les icônes de l'interface. */
export function drawSkeleton(ctx, sk, color, backColor, lineWidth = LW) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth;

  // Membres arrière d'abord, plus sombres, pour donner de la profondeur.
  ctx.strokeStyle = backColor;
  ctx.beginPath();
  line(ctx, sk.neck, sk.elbowB); line(ctx, sk.elbowB, sk.handB);
  line(ctx, sk.hip, sk.kneeB); line(ctx, sk.kneeB, sk.footB);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.beginPath();
  line(ctx, sk.hip, sk.kneeF); line(ctx, sk.kneeF, sk.footF);
  line(ctx, sk.neck, sk.hip);
  line(ctx, sk.neck, sk.elbowF); line(ctx, sk.elbowF, sk.handF);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(sk.head.x, sk.head.y, sk.headRadius, 0, Math.PI * 2);
  ctx.fill();
}

function drawShadow(ctx, sk, groundY) {
  const x = (sk.hip.x + sk.neck.x) / 2;
  const height = Math.max(0, groundY - Math.max(sk.footF.y, sk.footB.y, sk.hip.y));
  const k = Math.max(0.25, 1 - height / 200);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 1, 16 * k, 3.5 * k, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHealthBar(ctx, f) {
  const sk = f.skeleton;
  const w = 30;
  const h = 4;
  const x = sk.head.x - w / 2;
  const y = sk.head.y - sk.headRadius - 10;
  const ratio = f.health / f.maxHealth;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = ratio > 0.5 ? '#4ade80' : ratio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(x, y, w * ratio, h);
}

export function drawFighter(ctx, f, { groundY, showHealth }) {
  drawShadow(ctx, f.skeleton, groundY);
  const color = f.flash > 0 ? '#ffffff' : f.alive ? f.team.color : f.team.dark;
  const back = f.alive ? f.team.dark : '#2a2f3d';
  ctx.globalAlpha = f.alive ? 1 : 0.85;
  drawSkeleton(ctx, f.skeleton, color, back);
  ctx.globalAlpha = 1;
  if (showHealth && f.alive) drawHealthBar(ctx, f);
}
