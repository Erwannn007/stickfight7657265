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

function readSafeArea() {
  const style = getComputedStyle(document.documentElement);
  const px = (name) => parseFloat(style.getPropertyValue(name)) || 0;
  return { left: px('--sal'), right: px('--sar') };
}

export class Game {
  constructor(canvas) {
    this.bus = new EventBus();
    this.world = new World(this.bus);
    this.renderer = new Renderer(canvas);
    this.drag = new DragController(this.world);
    this.selectedTeam = null;

    this.hud = new Hud({
      onSelect: (id) => this.selectTeam(id),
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
  }

  // ---- Actions joueur --------------------------------------------------

  selectTeam(id) {
    this.selectedTeam = this.selectedTeam === id ? null : id;
    this.#syncHud();
  }

  toggleFight() {
    if (this.world.fighting) this.world.pauseFight();
    else {
      this.selectedTeam = null;
      this.world.startFight();
    }
  }

  reset() {
    this.drag.clear();
    this.hud.hideWinner();
    this.selectedTeam = null;
    this.world.clear();
  }

  /** Complète chaque équipe jusqu'au maximum, chacune de son côté de l'arène. */
  fillTeams() {
    const { roster, maxPerTeam } = CONFIG.rules;
    const { minX, maxX } = this.world.bounds;
    const zone = (maxX - minX) / roster.length;
    roster.forEach((id, n) => {
      while (this.world.countTeam(id) < maxPerTeam) {
        const x = minX + zone * n + zone * (0.15 + Math.random() * 0.7);
        if (!this.world.spawn(id, x, CONFIG.world.groundY - 60 - Math.random() * 120)) break;
      }
    });
    this.selectedTeam = null;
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
    const team = this.selectedTeam;
    if (!team || !this.world.spawn(team, p.x, p.y)) return;
    // Équipe pleine : on désélectionne pour éviter la confusion.
    if (!this.world.canSpawn(team)) this.selectedTeam = null;
    this.#syncHud();
  }

  #syncHud() {
    const counts = {};
    const canSpawn = {};
    for (const id of CONFIG.rules.roster) {
      counts[id] = this.world.countTeam(id);
      canSpawn[id] = this.world.canSpawn(id);
    }
    if (this.selectedTeam && !canSpawn[this.selectedTeam]) this.selectedTeam = null;
    this.hud.update({
      selected: this.selectedTeam,
      counts,
      canSpawn,
      canFight: this.world.canFight && !this.world.finished,
      fighting: this.world.fighting && !this.world.finished,
      empty: this.world.fighters.length === 0,
      canFill: CONFIG.rules.roster.some((id) => canSpawn[id]),
    });
  }
}
