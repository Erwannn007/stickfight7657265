/**
 * Visualiseur d'animations (outil de développement, ouvrir viewer.html).
 *  - lecture de n'importe quel clip, pour n'importe quel personnage, au ralenti
 *  - pelures d'oignon des poses-clés et trajectoire du membre qui frappe
 *  - édition en direct d'une pose-clé + export JS à coller dans le code
 */
import { CHARACTERS } from '../characters/roster.js';
import { CLIPS } from '../anim/library.js';
import { compileClip, sample } from '../anim/Animator.js';
import { POSE_KEYS, createPose } from '../anim/pose.js';
import { MOVES } from '../combat/moves/index.js';
import { computeSkeleton } from '../entities/skeleton.js';
import { drawSkeleton } from '../render/drawFighter.js';
import { drawCostume } from '../render/drawCostume.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d');

const RANGES = { x: [-12, 12], lift: [-12, 24], anchor: [0, 1], rot: [-3.3, 3.3] };
const rangeOf = (k) => RANGES[k] ?? [-3.3, 3.3];
const CYCLE_PREVIEW = 0.7; // durée d'affichage d'un cycle (s)
const STEP = 1 / 120;

const state = {
  character: Object.keys(CHARACTERS)[0],
  clipId: null,
  t: 0,
  playing: true,
  speed: 1,
  key: -1,
};

const char = () => CHARACTERS[state.character];
const clip = () => compileClip(state.clipId, char());
const duration = () => (clip().cycle ? CYCLE_PREVIEW : clip().duration);
const moveOf = (id) => (id.startsWith('move:') ? MOVES[id.slice(5)] : null);

// ---- Sélecteurs ----------------------------------------------------------------

function fillSelectors() {
  $('character').innerHTML = Object.values(CHARACTERS)
    .map((c) => `<option value="${c.id}">${c.name} (${c.title})</option>`).join('');

  const groups = { 'Utilisés par ce perso': [], Coups: [], Cycles: [], Autres: [] };
  const used = new Set(Object.values(char().clips));
  for (const id of Object.keys(CLIPS).sort()) {
    if (used.has(id)) groups['Utilisés par ce perso'].push(id);
    else if (id.startsWith('move:')) groups.Coups.push(id);
    else if (CLIPS[id].cycle) groups.Cycles.push(id);
    else groups.Autres.push(id);
  }
  const logical = Object.fromEntries(Object.entries(char().clips).map(([k, v]) => [v, k]));
  $('clip').innerHTML = Object.entries(groups).filter(([, ids]) => ids.length)
    .map(([label, ids]) => `<optgroup label="${label}">${ids
      .map((id) => `<option value="${id}">${id}${logical[id] ? ` ← ${logical[id]}` : ''}</option>`).join('')}</optgroup>`)
    .join('');
  if (!state.clipId || !CLIPS[state.clipId]) state.clipId = $('clip').value;
  $('clip').value = state.clipId;
}

function selectClip(id) {
  state.clipId = id;
  state.t = 0;
  state.key = -1;
  renderKeys();
  renderEditor();
}

// ---- Poses-clés et éditeur -----------------------------------------------------

function renderKeys() {
  $('keys').innerHTML = clip().keys
    .map(([t], i) => `<button data-i="${i}" class="${i === state.key ? 'on' : ''}">${t.toFixed(2)}</button>`).join('');
}

function renderEditor() {
  const el = $('editor');
  if (state.key < 0) { el.innerHTML = ''; $('output').textContent = ''; return; }
  const pose = clip().keys[state.key][1];
  el.innerHTML = POSE_KEYS.map((k) => {
    const [min, max] = rangeOf(k);
    return `<div class="row"><span>${k}</span>
      <input type="range" data-k="${k}" min="${min}" max="${max}" step="0.01" value="${pose[k]}">
      <input type="number" data-k="${k}" step="0.05" value="${pose[k].toFixed(2)}"></div>`;
  }).join('');
  updateOutput();
}

function updateOutput() {
  if (state.key < 0) return;
  const pose = clip().keys[state.key][1];
  const body = POSE_KEYS.filter((k) => Math.abs(pose[k]) > 1e-4)
    .map((k) => `${k}: ${+pose[k].toFixed(2)}`).join(', ');
  $('output').textContent = `{ ${body} }`;
}

function editKey(k, value) {
  const pose = clip().keys[state.key][1];
  pose[k] = value;
  // Les clés bouclées partagent la même pose en début et fin : rien d'autre à faire.
  document.querySelectorAll(`[data-k="${k}"]`).forEach((input) => {
    if (document.activeElement !== input) input.value = input.type === 'number' ? value.toFixed(2) : value;
  });
  updateOutput();
}

// ---- Dessin ----------------------------------------------------------------------

const out = createPose();

function skeletonAt(t, facing) {
  sample(clip(), t, out);
  return computeSkeleton({ x: 0, y: 0 }, out, facing, char().body);
}

function draw() {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const scale = h / 110;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#151a26';
  ctx.fillRect(0, 0, w, h);

  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, (dpr * w) / 2, dpr * h * 0.82);
  ctx.strokeStyle = '#3a4560';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let x = -100; x <= 100; x += 10) { ctx.moveTo(x, 0); ctx.lineTo(x, 2); }
  ctx.moveTo(-200, 0); ctx.lineTo(200, 0);
  ctx.stroke();

  const c = char();
  const facing = $('mirror').checked ? -1 : 1;

  if ($('onion').checked) {
    ctx.globalAlpha = 0.14;
    clip().keys.forEach(([t], i) => {
      const sk = skeletonAt(t, facing);
      drawSkeleton(ctx, sk, i === state.key ? '#ffb400' : '#ffffff', '#888888', c.body.lineWidth);
    });
    ctx.globalAlpha = 1;
  }

  const move = moveOf(state.clipId);
  if (move && $('path').checked) {
    // Trajectoire du membre qui frappe ; en rouge pendant la fenêtre active.
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 100; i++) {
      const t0 = i / 100;
      const t1 = (i + 1) / 100;
      const a = skeletonAt(t0, facing)[move.striker];
      const b = skeletonAt(t1, facing)[move.striker];
      ctx.strokeStyle = t0 >= move.active[0] && t0 <= move.active[1] ? '#ff4d5e' : 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  const sk = skeletonAt(state.t, facing);
  drawSkeleton(ctx, sk, c.bodyColor, c.dark, c.body.lineWidth);
  drawCostume(ctx, sk, c, facing);

  const d = duration();
  const active = move && state.t >= move.active[0] && state.t <= move.active[1] ? ' · ACTIF' : '';
  $('status').textContent = `t=${state.t.toFixed(3)} · ${(state.t * d).toFixed(3)} / ${d.toFixed(2)} s${active}`;
  $('timeline').value = state.t;
}

// ---- Boucle et événements ----------------------------------------------------------

let last = performance.now();
function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (state.playing) state.t = (state.t + (dt * state.speed) / duration()) % 1;
  draw();
  requestAnimationFrame(tick);
}

function stepFrame(dir) {
  state.playing = false;
  $('play').textContent = '▶';
  state.t = Math.min(1, Math.max(0, state.t + (dir * STEP) / duration()));
}

$('character').addEventListener('change', (e) => { state.character = e.target.value; fillSelectors(); selectClip(state.clipId); });
$('clip').addEventListener('change', (e) => selectClip(e.target.value));
$('speed').addEventListener('change', (e) => { state.speed = +e.target.value; });
$('play').addEventListener('click', () => {
  state.playing = !state.playing;
  $('play').textContent = state.playing ? '⏸' : '▶';
});
$('prev').addEventListener('click', () => stepFrame(-1));
$('next').addEventListener('click', () => stepFrame(1));
$('timeline').addEventListener('input', (e) => { state.playing = false; $('play').textContent = '▶'; state.t = +e.target.value; });
$('keys').addEventListener('click', (e) => {
  const i = e.target.dataset.i;
  if (i === undefined) return;
  state.key = +i;
  state.playing = false;
  $('play').textContent = '▶';
  state.t = clip().keys[state.key][0];
  renderKeys();
  renderEditor();
});
$('editor').addEventListener('input', (e) => {
  const { k } = e.target.dataset;
  if (k && Number.isFinite(+e.target.value)) editKey(k, +e.target.value);
});
$('copy').addEventListener('click', () => navigator.clipboard?.writeText($('output').textContent));
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === ' ') { e.preventDefault(); $('play').click(); }
  if (e.key === 'ArrowLeft') stepFrame(-1);
  if (e.key === 'ArrowRight') stepFrame(1);
});

fillSelectors();
selectClip(state.clipId);
requestAnimationFrame(tick);
