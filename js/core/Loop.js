/**
 * Boucle de jeu à pas fixe : la simulation avance toujours par `fixedDt`
 * (stable et déterministe), le rendu suit le rythme de l'écran.
 */
export class Loop {
  #rafId = 0;
  #last = 0;
  #acc = 0;

  constructor({ update, render, fixedDt, maxSubSteps }) {
    this.update = update;
    this.render = render;
    this.fixedDt = fixedDt;
    this.maxSubSteps = maxSubSteps;
  }

  start() {
    if (this.#rafId) return;
    this.#last = performance.now();
    this.#rafId = requestAnimationFrame(this.#frame);
  }

  stop() {
    cancelAnimationFrame(this.#rafId);
    this.#rafId = 0;
  }

  #frame = (now) => {
    // Évite la « spirale de la mort » après une mise en arrière-plan.
    const elapsed = Math.min((now - this.#last) / 1000, 0.25);
    this.#last = now;
    this.#acc += elapsed;

    let steps = 0;
    while (this.#acc >= this.fixedDt && steps < this.maxSubSteps) {
      this.update(this.fixedDt);
      this.#acc -= this.fixedDt;
      steps++;
    }
    if (steps === this.maxSubSteps) this.#acc = 0;

    this.render();
    this.#rafId = requestAnimationFrame(this.#frame);
  };
}
