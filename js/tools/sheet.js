/**
 * Planche d'animations (outil de développement, ouvrir sheet.html) :
 * chaque clip est échantillonné en N images côte à côte, pour repérer
 * d'un coup d'œil une pose ratée, un membre tordu ou une transition brusque.
 */
import { CHARACTERS } from '../characters/roster.js';
import { WEAPONS, armedCharacter } from '../items/registry.js';
import '../items/weapons.js';
import { CLIPS } from '../anim/library.js';
import { compileClip, sample } from '../anim/Animator.js';
import { createPose } from '../anim/pose.js';
import { computeSkeleton } from '../entities/skeleton.js';
import { drawSkeleton } from '../render/drawFighter.js';
import { drawCostume } from '../render/drawCostume.js';
import { drawWeapon } from '../render/drawWeapon.js';
import { HandIK } from '../anim/HandIK.js';

const $ = (id) => document.getElementById(id);
const CELL = 74;
const UNITS = 110;

$('character').innerHTML = Object.values(CHARACTERS).map((c) => `<option value="${c.id}">${c.name} (${c.title})</option>`).join('');
$('weapon').innerHTML += Object.values(WEAPONS).map((w) => `<option value="${w.id}">${w.name}</option>`).join('');

function render() {
  const base = CHARACTERS[$('character').value];
  const weapon = WEAPONS[$('weapon').value] ?? null;
  const ch = weapon ? armedCharacter(base, weapon) : base;
  const n = Math.max(4, Math.min(16, +$('frames').value || 10));
  const filter = $('filter').value.trim();
  const rows = $('rows');
  rows.replaceChildren();
  const pose = createPose();
  const dpr = window.devicePixelRatio || 1;

  for (const id of Object.keys(CLIPS).sort()) {
    if (filter && !id.includes(filter)) continue;
    if (id.startsWith('move:')) {
      const owner = id.slice(5).split(':');
      if (owner.length === 2 && owner[0] !== weapon?.id) continue;
    }
    const clip = compileClip(id, ch);
    const row = document.createElement('div');
    row.className = 'row';
    const title = document.createElement('h3');
    title.textContent = id;
    const canvas = document.createElement('canvas');
    canvas.width = CELL * n * dpr;
    canvas.height = CELL * dpr;
    canvas.style.width = `${CELL * n}px`;
    canvas.style.height = `${CELL}px`;
    const ctx = canvas.getContext('2d');
    for (let i = 0; i < n; i++) {
      const t = clip.wraps ? i / n : i / (n - 1);
      sample(clip, t, pose);
      const k = (CELL * dpr) / UNITS;
      ctx.setTransform(k, 0, 0, k, i * CELL * dpr, 0);
      ctx.fillStyle = i % 2 ? '#1a2030' : '#1d2436';
      ctx.fillRect(0, 0, UNITS, UNITS);
      ctx.fillStyle = '#3a4560';
      ctx.fillRect(0, 96, UNITS, 1);
      const sk = computeSkeleton({ x: 50, y: 96 }, pose, 1, ch.body, 0, Infinity, weapon);
      if (weapon) {
        const grip = new HandIK();
        grip.weight = 1;
        grip.apply(sk, 0, weapon, true, ch.body);
      }
      drawSkeleton(ctx, sk, ch.bodyColor, ch.dark, ch.body.lineWidth);
      drawCostume(ctx, sk, ch, 1);
      if (weapon) drawWeapon(ctx, weapon, sk.wBase, sk.wTip, 1);
      ctx.fillStyle = '#6b7590';
      ctx.font = '8px system-ui';
      ctx.fillText(t.toFixed(2), 3, 9);
    }
    row.append(title, canvas);
    rows.append(row);
  }
}

for (const id of ['character', 'weapon', 'frames', 'filter']) $(id).addEventListener('input', render);
render();
