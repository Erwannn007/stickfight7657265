/**
 * Interface HTML : cases des personnages, armes, cartes, bouton FIGHT,
 * reset, bannière du vainqueur. Tout est généré depuis les registres
 * (roster, armes, cartes) : ajouter du contenu l'ajoute ici automatiquement.
 */
import { CONFIG } from '../config.js';
import { CHARACTERS } from '../characters/roster.js';
import { WEAPONS } from '../items/weapons.js';
import { MAPS, mapHeight } from '../maps/index.js';
import { POSES } from '../anim/library.js';
import { fillPose } from '../anim/pose.js';
import { computeSkeleton } from '../entities/skeleton.js';
import { Terrain } from '../world/Terrain.js';
import { drawSkeleton } from '../render/drawFighter.js';
import { drawCostume } from '../render/drawCostume.js';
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
  const guard = fillPose(POSES[character.poses.guard]);
  // On recule le cadre si le personnage (grand, coiffure en épis…) dépasse de la case.
  const probe = computeSkeleton({ x: 0, y: 0 }, guard, 1, character.body);
  const top = -(probe.head.y - probe.headRadius * (character.costume ? 2.1 : 1));
  const units = Math.max(80, top + 8);
  const ctx = prepare(canvas, 48, 48, units);
  const sk = computeSkeleton({ x: units * 0.45, y: units - 4 }, guard, 1, character.body);
  drawSkeleton(ctx, sk, character.bodyColor, character.dark, character.body.lineWidth + 0.4);
  drawCostume(ctx, sk, character, 1);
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

/** Vignette d'une carte, à sa taille ; un petit stickman donne l'échelle des grandes cartes. */
function mapThumbnail(canvas, map, sizeId) {
  const H = mapHeight(map, sizeId);
  const W = (H * 16) / 9;
  const ctx = prepare(canvas, 160, 90, W);
  const terrain = new Terrain(map, W, H);
  map.paint(ctx, W, H, terrain, { x0: 0, y0: 0, x1: W, y1: H, scale: 160 / W });
  map.back?.(ctx, 1, W, H, terrain);
  if (!map.sized) return;
  const floor = terrain.solids[0] ?? terrain.floors[0];
  const red = CHARACTERS[CONFIG.rules.roster[0]];
  const sk = computeSkeleton({ x: floor.x1 + 40, y: floor.y }, fillPose(POSES[red.poses.guard]), 1, red.body);
  drawSkeleton(ctx, sk, red.bodyColor, red.dark, red.body.lineWidth + 1);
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
    this.currentSize = CONFIG.maps.defaultSize;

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
    const cards = Object.values(WEAPONS).filter((w) => !w.hidden).map((w) => this.#card({
      title: w.name,
      subtitle: `${w.durability} coups`,
      draw: (c) => weaponIcon(c, w, 64),
      onClick: () => this.callbacks.onSelectItem(w.id),
    }));
    this.#openPicker('Armes — touche le décor pour les poser', cards, true);
  }

  #openMaps() {
    const cards = Object.values(MAPS).map((m) => (m.sized ? this.#sizedMapCard(m) : this.#card({
      title: m.name,
      subtitle: m.description,
      wide: true,
      active: m.id === this.currentMap,
      draw: (c) => mapThumbnail(c, m),
      onClick: () => this.callbacks.onSelectMap(m.id),
    })));
    this.#openPicker('Cartes', cards, false);
  }

  /** Carte quadrillée : la vignette (taille actuelle) et un bouton par taille. */
  #sizedMapCard(m) {
    const card = document.createElement('div');
    card.className = `card wide${m.id === this.currentMap ? ' active' : ''}`;
    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'card-main';
    const canvas = document.createElement('canvas');
    const label = document.createElement('strong');
    label.textContent = m.name;
    const sub = document.createElement('small');
    sub.textContent = m.description;
    main.append(canvas, label, sub);
    main.addEventListener('click', () => { this.callbacks.onSelectMap(m.id, this.currentSize); this.closePicker(); });
    const chips = document.createElement('div');
    chips.className = 'chips';
    for (const size of CONFIG.maps.sizes) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `chip${m.id === this.currentMap && size.id === this.currentSize ? ' on' : ''}`;
      chip.textContent = size.name;
      chip.addEventListener('click', () => { this.callbacks.onSelectMap(m.id, size.id); this.closePicker(); });
      chips.append(chip);
    }
    card.append(main, chips);
    mapThumbnail(canvas, m, this.currentSize);
    return card;
  }

  // ---- État ----------------------------------------------------------------------

  /**
   * @param {{ selection, counts, canSpawn, canFight, fighting, empty, canFill, map, mapSize, autoItems }} s
   */
  update(s) {
    const sel = s.selection;
    for (const [id, { btn, badge }] of this.slots) {
      btn.classList.toggle('selected', sel?.kind === 'fighter' && sel.id === id);
      btn.classList.toggle('full', !s.canSpawn[id]);
      const max = CONFIG.rules.maxPerTeam;
      badge.textContent = Number.isFinite(max) ? `${s.counts[id]}/${max}` : s.counts[id] || '';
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
    this.currentSize = s.mapSize;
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
