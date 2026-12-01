/**
 * Détails dessinés par-dessus le stickman, qui font reconnaître un personnage :
 *  - Gojo : cheveux blancs en épis, bandeau noir sur les yeux (retiré pour ses
 *    grandes techniques : les Six Yeux brillent) ;
 *  - Sukuna : cheveux roses en épis, quatre yeux rouges, marques noires sur le
 *    visage et aux poignets, roue de Mahoraga quand il s'adapte à l'Infini ;
 *  - Naoya : cheveux blonds plaqués en arrière, racines sombres, boucles d'oreilles ;
 *  - Toji : cheveux noirs courts, cicatrice au coin des lèvres.
 *
 * Tout est placé dans le repère de la tête (haut = du cou vers la tête, avant =
 * sens du regard) : les détails suivent les vrilles, les chutes et le ragdoll.
 */

/** Repère de la tête : centre, rayon, vecteurs « haut » et « avant ». */
function headFrame(sk, facing) {
  const h = sk.head;
  let ux = h.x - sk.neck.x;
  let uy = h.y - sk.neck.y;
  const len = Math.hypot(ux, uy) || 1;
  ux /= len;
  uy /= len;
  const s = facing >= 0 ? 1 : -1;
  return { x: h.x, y: h.y, r: sk.headRadius, ux, uy, fx: -uy * s, fy: ux * s };
}

/** Point du repère de la tête : `a` vers l'avant, `b` vers le haut (en rayons). */
const at = (F, a, b) => ({ x: F.x + (F.fx * a + F.ux * b) * F.r, y: F.y + (F.fy * a + F.uy * b) * F.r });

/** Direction à `deg` degrés du « haut », positif vers l'avant. */
function polar(F, deg, radius) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: F.x + (F.ux * c + F.fx * s) * radius, y: F.y + (F.uy * c + F.fy * s) * radius };
}

/**
 * Chevelure en épis : [angle depuis le haut (°), longueur (rayons), demi-largeur (°)].
 * `sweep` couche les pointes vers l'arrière.
 */
function drawSpikes(ctx, F, spikes, sweep, fill, outline) {
  const r = F.r;
  const first = spikes[0];
  const last = spikes[spikes.length - 1];
  // Contour extérieur : une pointe par mèche.
  const edge = () => {
    let p = polar(F, first[0] - first[2], r * 0.92);
    ctx.moveTo(p.x, p.y);
    for (const [deg, len, half] of spikes) {
      p = polar(F, deg - half, r * 0.92);
      ctx.lineTo(p.x, p.y);
      p = polar(F, deg - sweep, r * (1 + len));
      ctx.lineTo(p.x, p.y);
      p = polar(F, deg + half, r * 0.92);
      ctx.lineTo(p.x, p.y);
    }
  };
  // Remplissage : le contour, puis retour par l'intérieur du crâne (calotte).
  ctx.beginPath();
  edge();
  for (let deg = last[0] + last[2]; deg >= first[0] - first[2]; deg -= 12) {
    const p = polar(F, deg, r * 0.5);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  // Trait seulement sur les pointes (pas de ligne à l'intérieur de la tête).
  ctx.beginPath();
  edge();
  ctx.strokeStyle = outline;
  ctx.lineWidth = r * 0.12;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function line(ctx, a, b) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

/** Œil lumineux (Six Yeux, yeux de Sukuna). */
function glowEye(ctx, p, radius, glow, core) {
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 5);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(p.x - radius * 5, p.y - radius * 5, radius * 10, radius * 10);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// ---- Gojo ---------------------------------------------------------------------------

const GOJO_HAIR = [[-104, 0.34, 16], [-78, 0.56, 15], [-52, 0.74, 14], [-26, 0.88, 14], [0, 0.92, 14], [26, 0.76, 13], [50, 0.46, 12]];

function gojo(ctx, sk, F, { eyes, alive }) {
  drawSpikes(ctx, F, GOJO_HAIR, 10, alive ? '#ffffff' : '#c9d2e0', '#9fb1cc');
  if (eyes && alive) {
    // Bandeau retiré : les Six Yeux, d'un bleu irréel.
    glowEye(ctx, at(F, 0.5, 0.1), F.r * 0.17, 'rgba(110,220,255,0.55)', '#d8f7ff');
    return;
  }
  // Bandeau noir sur les yeux, noué derrière la tête.
  ctx.save();
  ctx.beginPath();
  ctx.arc(F.x, F.y, F.r + 0.4, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = '#0c0e15';
  ctx.lineWidth = F.r * 0.52;
  ctx.lineCap = 'butt';
  line(ctx, at(F, -1.2, 0.08), at(F, 1.2, 0.08));
  ctx.restore();
  ctx.strokeStyle = '#0c0e15';
  ctx.lineWidth = F.r * 0.2;
  ctx.lineCap = 'round';
  line(ctx, at(F, -0.95, 0.1), at(F, -1.55, -0.3));
  line(ctx, at(F, -0.95, 0.06), at(F, -1.45, 0.28));
}

// ---- Sukuna ---------------------------------------------------------------------------

const SUKUNA_HAIR = [[-122, 0.32, 15], [-96, 0.48, 15], [-70, 0.58, 14], [-43, 0.64, 14], [-15, 0.56, 13], [12, 0.4, 13]];

/** Deux bracelets noirs tatoués autour d'un avant-bras. */
function wristBands(ctx, elbow, hand, width) {
  const dx = hand.x - elbow.x;
  const dy = hand.y - elbow.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * width;
  const ny = (dx / len) * width;
  for (const k of [0.7, 0.84]) {
    const x = elbow.x + dx * k;
    const y = elbow.y + dy * k;
    line(ctx, { x: x - nx, y: y - ny }, { x: x + nx, y: y + ny });
  }
}

/** Roue de Mahoraga : un cran par coup arrêté par l'Infini, huit pour s'adapter. */
function mahoragaWheel(ctx, F, angle, adapted) {
  const c = at(F, -0.1, 2.5);
  const R = F.r * 0.95;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  if (adapted) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.4);
    g.addColorStop(0, 'rgba(255,230,150,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-R * 2.4, -R * 2.4, R * 4.8, R * 4.8);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.strokeStyle = '#2a2418';
  ctx.lineWidth = R * 0.42;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e8d9a8';
  ctx.lineWidth = R * 0.22;
  ctx.stroke();
  ctx.lineWidth = R * 0.14;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2);
    ctx.lineTo(Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8d9a8';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sukuna(ctx, sk, F, { alive, adapt, wheel, adapted, lineWidth }) {
  drawSpikes(ctx, F, SUKUNA_HAIR, 26, alive ? '#ff7aa8' : '#9a5a70', '#b8406a');
  ctx.strokeStyle = '#120809';
  ctx.lineCap = 'round';
  // Marques noires : sous les yeux (là où s'ouvrent les deux yeux du bas) et sur le front.
  ctx.lineWidth = F.r * 0.14;
  line(ctx, at(F, 0.28, -0.42), at(F, 0.8, -0.34));
  line(ctx, at(F, 0.32, -0.58), at(F, 0.72, -0.52));
  line(ctx, at(F, 0.58, 0.58), at(F, 0.86, 0.4));
  // Bracelets tatoués aux poignets.
  ctx.lineWidth = Math.max(1, lineWidth * 0.28);
  wristBands(ctx, sk.elbowF, sk.handF, lineWidth * 0.75);
  wristBands(ctx, sk.elbowB, sk.handB, lineWidth * 0.75);
  if (alive) {
    // Quatre yeux rouges (deux visibles de profil).
    glowEye(ctx, at(F, 0.56, 0.14), F.r * 0.14, 'rgba(255,40,60,0.45)', '#ff2a3d');
    glowEye(ctx, at(F, 0.54, -0.2), F.r * 0.1, 'rgba(255,40,60,0.3)', '#ff2a3d');
  }
  if (adapt > 0 && alive) mahoragaWheel(ctx, F, wheel, adapted);
}

// ---- Naoya ----------------------------------------------------------------------------

// Plaqués en arrière : toutes les mèches partent vers la nuque.
const NAOYA_HAIR = [[-108, 0.34, 14], [-86, 0.44, 14], [-62, 0.44, 14], [-38, 0.36, 14], [-14, 0.26, 14], [10, 0.16, 13]];

function naoya(ctx, sk, F, { alive }) {
  drawSpikes(ctx, F, NAOYA_HAIR, 30, alive ? '#f3d36b' : '#9a8a5a', '#a8862a');
  // Racines sombres sur le devant du crâne.
  ctx.strokeStyle = alive ? '#5a4318' : '#3a3020';
  ctx.lineWidth = F.r * 0.22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let deg = -20; deg <= 30; deg += 10) {
    const p = polar(F, deg, F.r * 0.95);
    if (deg === -20) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  // Boucles d'oreilles.
  ctx.fillStyle = '#ffd54a';
  for (const [a, b] of [[-0.1, -0.55], [0.02, -0.72]]) {
    const p = at(F, a, b);
    ctx.beginPath();
    ctx.arc(p.x, p.y, F.r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Regard plissé, méprisant.
  ctx.strokeStyle = '#2a1d0a';
  ctx.lineWidth = F.r * 0.12;
  line(ctx, at(F, 0.38, 0.12), at(F, 0.8, 0.06));
}

// ---- Toji --------------------------------------------------------------------------------

const TOJI_HAIR = [[-112, 0.3, 16], [-86, 0.36, 15], [-60, 0.38, 15], [-34, 0.36, 14], [-8, 0.3, 14], [18, 0.24, 13], [42, 0.16, 12]];

function toji(ctx, sk, F, { alive }) {
  drawSpikes(ctx, F, TOJI_HAIR, 8, alive ? '#15161c' : '#2a2c34', '#000000');
  // La cicatrice au coin des lèvres.
  ctx.strokeStyle = '#f2d6cc';
  ctx.lineWidth = F.r * 0.13;
  ctx.lineCap = 'round';
  line(ctx, at(F, 0.62, -0.62), at(F, 0.92, -0.32));
  // Regard de prédateur.
  if (alive) glowEye(ctx, at(F, 0.55, 0.1), F.r * 0.1, 'rgba(120,230,150,0.3)', '#1d3b26');
}

const COSTUMES = { gojo, sukuna, naoya, toji };

/**
 * @param opts { eyes, alive, adapt, wheel, adapted } — état du combattant
 */
export function drawCostume(ctx, sk, character, facing, opts = {}) {
  const draw = COSTUMES[character.costume];
  if (!draw) return;
  const F = headFrame(sk, facing);
  draw(ctx, sk, F, { alive: true, lineWidth: character.body.lineWidth, ...opts });
}
