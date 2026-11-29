/**
 * Boucle de jeu à pas fixe : la simulation avance toujours par `fixedDt`
 * (stable et déterministe), le rendu suit le rythme de l'écran.
 * `timeScale` permet les ralentis (KO) sans toucher à la simulation.
 * Le rendu reçoit `alpha` (0..1) : la fraction de pas écoulée depuis le dernier
 * pas de simulation, pour interpoler et rester fluide à toute fréquence d'écran.
 */
export class Loop {
  #rafId = 0;
  #last = 0;
  #acc = 0;

  constructor({ update, render, frame, fixedDt, maxSubSteps }) {
    this.update = update;
    this.render = render;
    this.frame = frame;
    this.fixedDt = fixedDt;
    this.maxSubSteps = maxSubSteps;
    this.timeScale = 1;
  }

  start() {
    if (this.#rafId) return;
    this.#last = performance.now();
    this.#rafId = requestAnimationFrame(this.#tick);
  }

  stop() {
    cancelAnimationFrame(this.#rafId);
    this.#rafId = 0;
  }

  #tick = (now) => {
    // Évite la « spirale de la mort » après une mise en arrière-plan.
    const elapsed = Math.min((now - this.#last) / 1000, 0.25);
    this.#last = now;
    this.frame?.(elapsed);
    this.#acc += elapsed * this.timeScale;

    let steps = 0;
    while (this.#acc >= this.fixedDt && steps < this.maxSubSteps) {
      this.update(this.fixedDt);
      this.#acc -= this.fixedDt;
      steps++;
    }
    if (steps === this.maxSubSteps) this.#acc = 0;

    this.render(this.#acc / this.fixedDt);
    this.#rafId = requestAnimationFrame(this.#tick);
  };
}
