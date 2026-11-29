/**
 * Entrée tactile/souris unifiée via Pointer Events.
 * Convertit en coordonnées monde et calcule la vitesse du doigt (pour lancer).
 */
export class PointerInput {
  #active = new Map();

  constructor(element, toWorld, handlers) {
    this.toWorld = toWorld;
    this.handlers = handlers;

    element.addEventListener('pointerdown', this.#down);
    element.addEventListener('pointermove', this.#move);
    element.addEventListener('pointerup', this.#up);
    element.addEventListener('pointercancel', this.#up);
  }

  #down = (e) => {
    e.preventDefault();
    e.target.setPointerCapture?.(e.pointerId);
    const p = this.toWorld(e.clientX, e.clientY);
    this.#active.set(e.pointerId, { ...p, vx: 0, vy: 0, t: e.timeStamp });
    this.handlers.down?.({ id: e.pointerId, ...p });
  };

  #move = (e) => {
    const s = this.#active.get(e.pointerId);
    if (!s) return;
    const p = this.toWorld(e.clientX, e.clientY);
    const dt = Math.max((e.timeStamp - s.t) / 1000, 1 / 240);
    // Vitesse lissée pour un lancer naturel.
    s.vx = s.vx * 0.5 + ((p.x - s.x) / dt) * 0.5;
    s.vy = s.vy * 0.5 + ((p.y - s.y) / dt) * 0.5;
    Object.assign(s, p, { t: e.timeStamp });
    this.handlers.move?.({ id: e.pointerId, ...p });
  };

  #up = (e) => {
    const s = this.#active.get(e.pointerId);
    if (!s) return;
    this.#active.delete(e.pointerId);
    // Si le doigt s'est arrêté avant de lever, pas d'élan.
    const still = e.timeStamp - s.t > 80;
    this.handlers.up?.({ id: e.pointerId, x: s.x, y: s.y, vx: still ? 0 : s.vx, vy: still ? 0 : s.vy });
  };
}
