/**
 * Interface HTML : cases des personnages, armes, cartes, bouton FIGHT,
 * reset, bannière du vainqueur. Tout est généré depuis les registres
 * (roster, armes, cartes) : ajouter du contenu l'ajoute ici automatiquement.
 */
import { CONFIG } from '../config.js';
import { CHARACTERS } from '../characters/roster.js';
import { WEAPONS } from '../items/weapons.js';
import { MAPS } from '../maps/index.js';
import { POSES } from '../anim/library.js';
import { fillPose } from '../anim/pose.js';
import { computeSkeleton } from '../entities/skeleton.js';
import { Terrain } from '../world/Terrain.js';
import { drawSkeleton } from '../render/drawFighter.js';
import { drawWeapon } from '../render/drawWeapon.js';

const $ = (sel) => document.querySelector(sel);
const DPR = () => Math.min(window.devicePixelRatio || 1, 3);

function prepare(canvas, w, h, units) {
  canvas.width = w * DPR();
  canvas.height = h * DPR();
  const ctx = canvas.getContext('2d');
  const k = (w * DPR()) / units;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  return ctx;
}

function characterIcon(canvas, character) {
  const ctx = prepare(canvas, 48, 48, 80);
  const guard = fillPose(POSES[character.poses.guard]);
  const sk = computeSkeleton({ x: 36, y: 76 }, guard, 1, character.body);
  drawSkeleton(ctx, sk, character.color, character.dark, character.body.lineWidth + 0.4);
}

/** Icône d'arme en diagonale, mise à l'échelle pour remplir la case. */
function weaponIcon(canvas, weapon, size = 48) {
  const units = weapon.length * 0.85;
  const ctx = prepare(canvas, size, size, units);
  const c = units / 2;
  const half = weapon.length / 2;
  const a = -Math.PI / 4;
  const dx = Math.cos(a) * half;
  const dy = Math.sin(a) * half;
  drawWeapon(ctx, weapon, { x: c - dx, y: c - dy }, { x: c + dx, y: c + dy });
}

function mapThumbnail(canvas, map) {
  const W = 640;
  const ctx = prepare(canvas, 160, 90, W);
  map.paint(ctx, W, 360, new Terrain(map, W, 360));
  map.back?.(ctx, 1, W, 360, new Terrain(map, W, 360));
}

export class Hud {
  constructor({ onSelect, onSelectItem, onSelectMap, onAutoItems, onFight, onReset, onReplay, onFill }) {
    this.slotsEl = $('#slots');
    this.fightBtn = $('#btn-fight');
    this.fillBtn = $('#btn-fill');
    this.itemsBtn = $('#btn-items');
    this.mapBtn = $('#btn-map');
    this.hintEl = $('#hint');
    this.bannerEl = $('#banner');
    this.bannerTitle = $('#banner-title');
    this.picker = $('#picker');
    this.slots = new Map();
    this.callbacks = { onSelectItem, onSelectMap, onAutoItems };

    for (const id of CONFIG.rules.roster) this.#createSlot(CHARACTERS[id], onSelect);

    this.fightBtn.addEventListener('click', onFight);
    $('#btn-reset').addEventListener('click', onReset);
    this.fillBtn.addEventListener('click', onFill);
    $('#btn-replay').addEventListener('click', onReplay);
    $('#btn-clear').addEventListener('click', onReset);
    this.itemsBtn.addEventListener('click', () => (this.itemSelected ? onSelectItem(null) : this.#openItems()));
    this.mapBtn.addEventListener('click', () => this.#openMaps());
    $('#picker-close').addEventListener('click', () => this.closePicker());
    this.picker.addEventListener('click', (e) => { if (e.target === this.picker) this.closePicker(); });
    $('#auto-items').addEventListener('change', (e) => onAutoItems(e.target.checked));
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
    characterIcon(canvas, team);
    this.slots.set(team.id, { btn, badge });
  }

  // ---- Sélecteurs ---------------------------------------------------------------

  #openPicker(title, cards, showAutoItems) {
    $('#picker-title').textContent = title;
    const grid = $('#picker-grid');
    grid.replaceChildren(...cards);
    $('#picker-option').hidden = !showAutoItems;
    this.picker.hidden = false;
  }

  closePicker() {
    this.picker.hidden = true;
  }

  #card({ title, subtitle, draw, active, onClick, wide }) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `card${active ? ' active' : ''}${wide ? ' wide' : ''}`;
    const canvas = document.createElement('canvas');
    const label = document.createElement('strong');
    label.textContent = title;
    card.append(canvas, label);
    if (subtitle) {
      const sub = document.createElement('small');
      sub.textContent = subtitle;
      card.append(sub);
    }
    card.addEventListener('click', () => { onClick(); this.closePicker(); });
    draw(canvas);
    return card;
  }

  #openItems() {
    const cards = Object.values(WEAPONS).map((w) => this.#card({
      title: w.name,
      subtitle: `${w.durability} coups`,
      draw: (c) => weaponIcon(c, w, 64),
      onClick: () => this.callbacks.onSelectItem(w.id),
    }));
    this.#openPicker('Armes — touche le décor pour les poser', cards, true);
  }

  #openMaps() {
    const cards = Object.values(MAPS).map((m) => this.#card({
      title: m.name,
      subtitle: m.description,
      wide: true,
      active: m.id === this.currentMap,
      draw: (c) => mapThumbnail(c, m),
      onClick: () => this.callbacks.onSelectMap(m.id),
    }));
    this.#openPicker('Cartes', cards, false);
  }

  // ---- État ----------------------------------------------------------------------

  /**
   * @param {{ selection, counts, canSpawn, canFight, fighting, empty, canFill, map, autoItems }} s
   */
  update(s) {
    const sel = s.selection;
    for (const [id, { btn, badge }] of this.slots) {
      btn.classList.toggle('selected', sel?.kind === 'fighter' && sel.id === id);
      btn.classList.toggle('full', !s.canSpawn[id]);
      badge.textContent = `${s.counts[id]}/${CONFIG.rules.maxPerTeam}`;
    }
    this.itemSelected = sel?.kind === 'item';
    this.itemsBtn.classList.toggle('selected', this.itemSelected);
    this.itemsBtn.textContent = this.itemSelected ? '' : '⚔️';
    if (this.itemSelected) {
      const c = document.createElement('canvas');
      weaponIcon(c, WEAPONS[sel.id], 40);
      this.itemsBtn.replaceChildren(c);
    }
    this.currentMap = s.map;
    $('#auto-items').checked = s.autoItems;

    this.fightBtn.disabled = !s.canFight && !s.fighting;
    this.fillBtn.disabled = !s.canFill;
    this.fightBtn.textContent = s.fighting ? 'PAUSE' : 'FIGHT';
    this.fightBtn.classList.toggle('active', s.fighting);
    this.hintEl.textContent = sel?.kind === 'item'
      ? 'Touche le décor pour poser l’arme'
      : sel ? 'Touche le décor pour poser le stickman' : 'Choisis un stickman en bas';
    this.hintEl.hidden = !s.empty && !sel;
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
