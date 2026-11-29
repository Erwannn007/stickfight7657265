/**
 * Arme posée dans l'arène : tombe, rebondit, se couche au sol.
 * Lancée par un combattant, elle tournoie et blesse les ennemis du lanceur.
 */
import { CONFIG } from '../config.js';

const G = CONFIG.world.gravity;
let nextId = 1;

export class Pickup {
  constructor(weapon, x, y, { vx = 0, vy = 0, spin = 0, uses = weapon.durability, thrower = null } = {}) {
    this.id = nextId++;
    this.weapon = weapon;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.6;
    this.spin = spin;
    this.uses = uses;
    this.thrower = thrower;
    this.hits = new Set();
    this.onGround = false;
    this.age = 0;
    this.removed = false;
    this.prev = { x, y, angle: this.angle };
  }

  /** Dangereuse tant qu'elle vole vite après un lancer. */
  get dangerous() {
    return !!this.thrower && Math.hypot(this.vx, this.vy) > 220;
  }

  /** Extrémités dans le monde (centrée sur sa position). */
  segment(x = this.x, y = this.y, angle = this.angle) {
    const half = this.weapon.length / 2;
    const dx = Math.cos(angle) * half;
    const dy = Math.sin(angle) * half;
    return { base: { x: x - dx, y: y - dy }, tip: { x: x + dx, y: y + dy } };
  }

  update(dt, terrain, bounds) {
    this.prev = { x: this.x, y: this.y, angle: this.angle };
    this.age += dt;
    if (this.onGround) {
      // Au sol : on vérifie juste qu'on n'a pas été poussé dans le vide.
      if (!terrain.floorAt(this.x, this.y, 3)) this.onGround = false;
      return;
    }
    const prevY = this.y;
    this.vy += G * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.spin * dt;

    if (terrain.walls && (this.x < bounds.minX || this.x > bounds.maxX)) {
      this.x = Math.min(Math.max(this.x, bounds.minX), bounds.maxX);
      this.vx *= -0.4;
      this.spin *= 0.5;
    }
    const floor = this.vy > 0 ? terrain.landing(this.x, prevY, this.y + 2) : null;
    if (floor) {
      this.y = floor.y - 2;
      if (this.vy > 260) {
        this.vy *= -0.3;
        this.vx *= 0.5;
        this.spin *= 0.5;
      } else {
        // Posée à plat, du côté le plus proche.
        this.vy = 0;
        this.vx = 0;
        this.spin = 0;
        this.angle = Math.cos(this.angle) >= 0 ? 0.08 : Math.PI - 0.08;
        this.onGround = true;
        this.thrower = null;
      }
    }
    if (terrain.isOut(this.x, this.y)) this.removed = true;
  }
}
