/** Dessin d'un stickman à partir de son squelette (animé ou ragdoll). */
import { JOINTS } from '../entities/skeleton.js';
import { drawWeapon, drawSlashTrail } from './drawWeapon.js';
import { drawCostume } from './drawCostume.js';
import { drawCasting, drawStun, drawInfinity, drawFilmFrame } from './drawSorcery.js';

const J = Object.fromEntries(JOINTS.map((k, i) => [k, i * 2]));

function seg(ctx, a, b) {
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
}

/** Trace uniquement le squelette : réutilisé pour les icônes de l'interface. */
export function drawSkeleton(ctx, sk, color, backColor, lineWidth) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth;

  // Membres arrière d'abord, plus sombres, pour donner de la profondeur.
  ctx.strokeStyle = backColor;
  ctx.beginPath();
  seg(ctx, sk.neck, sk.elbowB); seg(ctx, sk.elbowB, sk.handB);
  seg(ctx, sk.hip, sk.kneeB); seg(ctx, sk.kneeB, sk.footB);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.beginPath();
  seg(ctx, sk.hip, sk.kneeF); seg(ctx, sk.kneeF, sk.footF);
  seg(ctx, sk.neck, sk.hip);
  seg(ctx, sk.neck, sk.elbowF); seg(ctx, sk.elbowF, sk.handF);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(sk.head.x, sk.head.y, sk.headRadius, 0, Math.PI * 2);
  ctx.fill();
}

/** Copies fantômes des positions récentes (mouvements rapides). */
function drawTrail(ctx, f) {
  const { trail } = f;
  if (!trail.length) return;
  ctx.strokeStyle = f.character.bodyColor;
  ctx.lineCap = 'round';
  ctx.lineWidth = f.character.body.lineWidth * 0.8;
  trail.forEach((s, n) => {
    ctx.globalAlpha = 0.07 + (0.18 * (n + 1)) / trail.length;
    ctx.beginPath();
    const line = (a, b) => { ctx.moveTo(s[J[a]], s[J[a] + 1]); ctx.lineTo(s[J[b]], s[J[b] + 1]); };
    line('neck', 'hip');
    line('neck', 'elbowF'); line('elbowF', 'handF');
    line('neck', 'elbowB'); line('elbowB', 'handB');
    line('hip', 'kneeF'); line('kneeF', 'footF');
    line('hip', 'kneeB'); line('kneeB', 'footB');
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

/** Ombre projetée sur le premier sol sous le combattant (rien au-dessus du vide). */
function drawShadow(ctx, sk, terrain) {
  const x = sk.hip.x;
  const lowest = Math.max(sk.footF.y, sk.footB.y, sk.hip.y);
  const floor = terrain.floorBelow(x, lowest - 2);
  if (!floor) return;
  const groundY = floor.y;
  const k = Math.max(0.25, 1 - Math.max(0, groundY - lowest) / 200);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 1, 16 * k, 3.5 * k, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Barres de vie (haut) et d'énergie (milieu) ; l'énergie clignote quand on est fatigué.
 * Exorcistes : énergie occulte en dessous (grisée quand la technique est grillée).
 */
function drawBars(ctx, f, sk) {
  const w = 30;
  const x = Math.round(sk.head.x - w / 2);
  const cursed = f.maxCe > 0;
  const y = Math.min(sk.head.y, sk.neck.y) - sk.headRadius - (cursed ? 15 : 12) - (f.adapt ? 14 : 0);
  const hp = f.health / f.maxHealth;
  const en = f.energy / f.maxEnergy;

  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 1, y - 1, w + 2, cursed ? 11 : 8);
  if (cursed) {
    const burnt = f.burnout > 0;
    ctx.fillStyle = burnt ? (Math.floor(f.clock * 5) % 2 ? '#6b7280' : '#3f4450') : f.character.cursed.color;
    ctx.fillRect(x, y + 7.5, w * (f.ce / f.maxCe), 2);
  }
  ctx.fillStyle = hp > 0.5 ? '#4ade80' : hp > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(x, y, w * hp, 3.5);
  const blink = f.tired && Math.floor(f.clock * 4) % 2 === 0;
  ctx.fillStyle = f.tired ? (blink ? '#f97316' : '#7c3a12') : '#fbbf24';
  ctx.fillRect(x, y + 4.5, w * en, 2);
}

export function drawFighter(ctx, f, { terrain, showBars }, sk = f.skeleton) {
  const ox = f.jitter > 0 ? (Math.random() - 0.5) * 3 : 0;
  if (ox) ctx.translate(ox, 0);

  drawShadow(ctx, sk, terrain);
  drawTrail(ctx, f);
  const color = f.flash > 0 ? '#ffffff' : f.alive ? f.character.bodyColor : f.team.dark;
  const back = f.alive ? f.team.dark : '#2a2f3d';
  ctx.globalAlpha = f.alive ? 1 : 0.85;
  drawSkeleton(ctx, sk, color, back, f.character.body.lineWidth);
  drawCostume(ctx, sk, f.character, f.facing, {
    alive: f.alive, eyes: f.eyesT > 0, adapt: f.adapt, wheel: f.wheelAngle, adapted: f.adapted,
  });
  ctx.globalAlpha = 1;
  if (f.alive) {
    if (f.infinityUp) drawInfinity(ctx, f, sk);
    if (f.casting) drawCasting(ctx, f, sk);
    if (f.frameT > 0) drawFilmFrame(ctx, f, sk);
    else if (f.stunT > 0) drawStun(ctx, f, sk);
  }
  if (f.weapon && sk.wTip) {
    drawSlashTrail(ctx, f.slashTrail, f.weapon.trail);
    drawWeapon(ctx, f.weapon, sk.wBase, sk.wTip, f.facing);
  }
  if (showBars && f.alive) drawBars(ctx, f, sk);

  if (ox) ctx.translate(-ox, 0);
}
