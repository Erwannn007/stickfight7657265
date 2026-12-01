/**
 * Attraper / lancer les stickmen au doigt (vivants ou ragdolls).
 * Supporte plusieurs doigts simultanés.
 */
import { CONFIG } from '../config.js';
import { clamp } from '../core/math.js';

const MAX = CONFIG.input.maxThrowSpeed;

export class DragController {
  #drags = new Map();

  constructor(world) {
    this.world = world;
  }

  /** Au moins un stickman est tenu au doigt. */
  get active() {
    return this.#drags.size > 0;
  }

  /**
   * @param radius rayon de prise (unités du monde) : plus grand quand la caméra est dézoomée
   * @returns {boolean} true si un stickman a été attrapé
   */
  tryGrab({ id, x, y }, radius = CONFIG.input.grabRadius) {
    const f = this.world.fighterAt(x, y, radius);
    if (!f || [...this.#drags.values()].some((d) => d.fighter === f)) return false;

    if (f.alive) {
      f.grab();
      this.#drags.set(id, { fighter: f, ox: f.x - x, oy: f.y - y });
    } else {
      const joint = f.ragdoll.nearestJoint(x, y);
      f.ragdoll.pin(joint, x, y);
      this.#drags.set(id, { fighter: f, joint });
    }
    return true;
  }

  move({ id, x, y }) {
    const d = this.#drags.get(id);
    if (!d) return;
    const f = d.fighter;
    if (!f.alive) {
      f.ragdoll.pin(d.joint, x, y);
      return;
    }
    const { minX, maxX } = this.world.bounds;
    f.x = this.world.terrain.walls ? clamp(x + d.ox, minX, maxX) : x + d.ox;
    f.y = Math.min(y + d.oy, this.world.height - 10);
  }

  release({ id, vx, vy }) {
    const d = this.#drags.get(id);
    if (!d) return;
    this.#drags.delete(id);
    const tvx = clamp(vx, -MAX, MAX);
    const tvy = clamp(vy, -MAX, MAX);
    // Le combattant a pu mourir pendant qu'on le tenait.
    if (d.fighter.alive) d.fighter.release(tvx, tvy);
    else d.fighter.ragdoll.release(tvx, tvy);
  }

  clear() {
    this.#drags.clear();
  }
}
