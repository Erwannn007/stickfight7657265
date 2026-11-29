/**
 * Chef d'orchestre : relie le monde, le rendu, les entrées et l'interface.
 * Aucune règle de jeu ici, seulement du câblage.
 */
import { CONFIG } from './config.js';
import { EventBus } from './core/EventBus.js';
import { Loop } from './core/Loop.js';
import { World } from './world/World.js';
import { Renderer } from './render/Renderer.js';
import { PointerInput } from './input/PointerInput.js';
import { DragController } from './input/DragController.js';
import { Hud } from './ui/Hud.js';
import { MAPS, DEFAULT_MAP } from './maps/index.js';

const STORAGE = { map: 'stickfight.map', autoItems: 'stickfight.autoItems' };

function readSafeArea() {
  const style = getComputedStyle(document.documentElement);
  const px = (name) => parseFloat(style.getPropertyValue(name)) || 0;
  return { left: px('--sal'), right: px('--sar') };
}

function load(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* navigation privée */ }
}

export class Game {
  constructor(canvas) {
    this.bus = new EventBus();
    const savedMap = load(STORAGE.map, DEFAULT_MAP);
    this.world = new World(this.bus, MAPS[savedMap] ? savedMap : DEFAULT_MAP);
    this.world.autoItems = load(STORAGE.autoItems, '1') === '1';
    this.renderer = new Renderer(canvas);
    this.drag = new DragController(this.world);
    this.selection = null; // { kind: 'fighter' | 'item', id }

    this.hud = new Hud({
      onSelect: (id) => this.#select('fighter', id),
      onSelectItem: (id) => this.#select('item', id),
      onSelectMap: (id) => this.setMap(id),
      onAutoItems: (on) => { this.world.autoItems = on; save(STORAGE.autoItems, on ? '1' : '0'); },
      onFight: () => this.toggleFight(),
      onReset: () => this.reset(),
      onReplay: () => this.replay(),
      onFill: () => this.fillTeams(),
    });

    new PointerInput(canvas, (x, y) => this.renderer.screenToWorld(x, y), {
      down: (p) => this.#onPointerDown(p),
      move: (p) => this.drag.move(p),
      up: (p) => this.drag.release(p),
    });

    this.bus.on('change', () => this.#syncHud());
    this.bus.on('winner', ({ teamId }) => this.hud.showWinner(teamId));
    this.bus.on('ko', () => { this.slowmo = CONFIG.effects.koSlowmo.duration; });
    this.slowmo = 0;

    this.loop = new Loop({
      update: (dt) => this.world.step(dt),
      render: (alpha) => this.renderer.render(this.world, alpha),
      frame: (realDt) => this.#updateSlowmo(realDt),
      fixedDt: CONFIG.sim.fixedDt,
      maxSubSteps: CONFIG.sim.maxSubSteps,
    });

    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    this.resize();
    this.#syncHud();
  }

  start() {
    this.loop.start();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const worldWidth = this.renderer.resize(w, h);
    const safe = readSafeArea();
    this.world.setSize(worldWidth, this.renderer.toWorldUnits(safe.left), this.renderer.toWorldUnits(safe.right));
    this.renderer.setMap(this.world.map, this.world.terrain);
  }

  // ---- Actions joueur --------------------------------------------------

  #select(kind, id) {
    const same = this.selection?.kind === kind && this.selection.id === id;
    this.selection = id && !same ? { kind, id } : null;
    this.#syncHud();
  }

  setMap(id) {
    this.drag.clear();
    this.hud.hideWinner();
    this.world.setMap(id);
    this.renderer.setMap(this.world.map, this.world.terrain);
    save(STORAGE.map, id);
    this.#syncHud();
  }

  toggleFight() {
    if (this.world.fighting) this.world.pauseFight();
    else {
      if (this.selection?.kind === 'fighter') this.selection = null;
      this.world.startFight();
    }
  }

  reset() {
    this.drag.clear();
    this.hud.hideWinner();
    this.selection = null;
    this.world.clear();
  }

  /** Complète chaque équipe jusqu'au maximum, dans sa zone de départ de la carte. */
  fillTeams() {
    const { roster, maxPerTeam } = CONFIG.rules;
    const { width, terrain, map } = this.world;
    roster.forEach((id, n) => {
      const [a, b] = map.spawn[n % map.spawn.length];
      while (this.world.countTeam(id) < maxPerTeam) {
        const spot = terrain.randomSpot(a * width, b * width);
        if (!this.world.spawn(id, spot.x, spot.y - 30 - Math.random() * 60)) break;
      }
    });
    this.selection = null;
    this.#syncHud();
  }

  replay() {
    this.drag.clear();
    this.hud.hideWinner();
    this.world.replay();
  }

  /** Ralenti au KO, qui revient progressivement à la vitesse normale. */
  #updateSlowmo(realDt) {
    const { scale, duration } = CONFIG.effects.koSlowmo;
    this.slowmo = Math.max(0, this.slowmo - realDt);
    const t = this.slowmo / duration;
    this.loop.timeScale = t > 0 ? scale + (1 - scale) * (1 - t) ** 2 : 1;
  }

  #onPointerDown(p) {
    if (this.drag.tryGrab(p)) return;
    const sel = this.selection;
    if (!sel) return;
    if (sel.kind === 'item') {
      this.world.spawnItem(sel.id, p.x, p.y, { spin: (Math.random() - 0.5) * 6 });
      return;
    }
    if (!this.world.spawn(sel.id, p.x, p.y)) return;
    // Équipe pleine : on désélectionne pour éviter la confusion.
    if (!this.world.canSpawn(sel.id)) this.selection = null;
    this.#syncHud();
  }

  #syncHud() {
    const counts = {};
    const canSpawn = {};
    for (const id of CONFIG.rules.roster) {
      counts[id] = this.world.countTeam(id);
      canSpawn[id] = this.world.canSpawn(id);
    }
    if (this.selection?.kind === 'fighter' && !canSpawn[this.selection.id]) this.selection = null;
    this.hud.update({
      selection: this.selection,
      counts,
      canSpawn,
      canFight: this.world.canFight && !this.world.finished,
      fighting: this.world.fighting && !this.world.finished,
      empty: this.world.fighters.length === 0,
      canFill: CONFIG.rules.roster.some((id) => canSpawn[id]),
      map: this.world.map.id,
      autoItems: this.world.autoItems,
    });
  }
}
