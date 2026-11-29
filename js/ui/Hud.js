/**
 * Interface HTML : cases des personnages, bouton FIGHT, reset, bannière du vainqueur.
 * Les cases sont générées à partir de CONFIG.rules.roster.
 */
import { CONFIG } from '../config.js';
import { CHARACTERS } from '../characters/roster.js';
import { POSES } from '../anim/library.js';
import { fillPose } from '../anim/pose.js';
import { computeSkeleton } from '../entities/skeleton.js';
import { drawSkeleton } from '../render/drawFighter.js';

const $ = (sel) => document.querySelector(sel);

function renderIcon(canvas, character) {
  const size = 48;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  const k = (size * dpr) / 80;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const guard = fillPose(POSES[character.poses.guard]);
  const sk = computeSkeleton({ x: 36, y: 76 }, guard, 1, character.body);
  drawSkeleton(ctx, sk, character.color, character.dark, character.body.lineWidth + 0.4);
}

export class Hud {
  constructor({ onSelect, onFight, onReset, onReplay, onFill }) {
    this.slotsEl = $('#slots');
    this.fightBtn = $('#btn-fight');
    this.resetBtn = $('#btn-reset');
    this.hintEl = $('#hint');
    this.bannerEl = $('#banner');
    this.bannerTitle = $('#banner-title');
    this.slots = new Map();

    for (const id of CONFIG.rules.roster) this.#createSlot(CHARACTERS[id], onSelect);

    this.fightBtn.addEventListener('click', onFight);
    this.resetBtn.addEventListener('click', onReset);
    this.fillBtn = $('#btn-fill');
    this.fillBtn.addEventListener('click', onFill);
    $('#btn-replay').addEventListener('click', onReplay);
    $('#btn-clear').addEventListener('click', onReset);
  }

  #createSlot(team, onSelect) {
    const btn = document.createElement('button');
    btn.className = 'slot';
    btn.type = 'button';
    btn.style.setProperty('--team', team.color);
    btn.setAttribute('aria-label', `${team.name} (${team.title})`);
    const canvas = document.createElement('canvas');
    const badge = document.createElement('span');
    badge.className = 'badge';
    btn.append(canvas, badge);
    btn.addEventListener('click', () => onSelect(team.id));
    this.slotsEl.append(btn);
    renderIcon(canvas, team);
    this.slots.set(team.id, { btn, badge });
  }

  /** @param {{selected:string|null, counts:Object, canSpawn:Object, canFight:boolean, fighting:boolean, empty:boolean}} s */
  update(s) {
    for (const [id, { btn, badge }] of this.slots) {
      btn.classList.toggle('selected', s.selected === id);
      btn.classList.toggle('full', !s.canSpawn[id]);
      badge.textContent = `${s.counts[id]}/${CONFIG.rules.maxPerTeam}`;
    }
    this.fightBtn.disabled = !s.canFight && !s.fighting;
    this.fillBtn.disabled = !s.canFill;
    this.fightBtn.textContent = s.fighting ? 'PAUSE' : 'FIGHT';
    this.fightBtn.classList.toggle('active', s.fighting);
    this.hintEl.textContent = s.selected
      ? 'Touche le décor pour poser le stickman'
      : 'Choisis un stickman en bas';
    this.hintEl.hidden = !s.empty && !s.selected;
  }

  showWinner(teamId) {
    const team = teamId ? CHARACTERS[teamId] : null;
    this.bannerTitle.textContent = team ? `${team.name.toUpperCase()} GAGNE !` : 'ÉGALITÉ';
    this.bannerTitle.style.color = team ? team.color : '#fff';
    this.bannerEl.hidden = false;
  }

  hideWinner() {
    this.bannerEl.hidden = true;
  }
}
