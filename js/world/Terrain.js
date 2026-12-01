/**
 * Géométrie d'une carte : des sols horizontaux.
 *
 *  floor = { x1, x2, y, type, oneWay, depth, friction, hazard }
 *   - un sol plein (oneWay = false) est un bloc : on ne le traverse pas de côté,
 *     il descend sur `depth` unités (Infinity = jusqu'en bas)
 *   - une plateforme (oneWay = true) se traverse par-dessous et on peut s'en laisser tomber
 *   - friction < 1 : glissant (glace) ; hazard : 'lava'…
 *
 * Les cartes décrivent leurs sols en fractions de largeur (x ∈ [0, 1]) :
 * l'arène s'adapte à n'importe quel écran. Une carte à taille variable
 * fournit une fonction (largeur, hauteur) → sols.
 */
export class Terrain {
  constructor(map, width, height) {
    this.width = width;
    this.height = height;
    this.walls = map.walls;
    const defs = typeof map.floors === 'function' ? map.floors(width, height) : map.floors;
    this.floors = defs.map((f) => ({
      x1: f.x[0] * width,
      x2: f.x[1] * width,
      y: f.y,
      type: f.type ?? 'stone',
      oneWay: !!f.oneWay,
      depth: f.depth ?? Infinity,
      friction: f.friction ?? 1,
      hazard: f.hazard ?? null,
    }));
    this.solids = this.floors.filter((f) => !f.oneWay);
  }

  #within(f, x, margin = 0) {
    return x >= f.x1 - margin && x <= f.x2 + margin;
  }

  /** Sol sur lequel on se tient (à `y` près). */
  floorAt(x, y, tolerance = 2) {
    let best = null;
    for (const f of this.floors) {
      if (this.#within(f, x) && Math.abs(f.y - y) <= tolerance && (!best || f.y < best.y)) best = f;
    }
    return best;
  }

  /** Premier sol sous le point (x, y), ou null (vide). */
  floorBelow(x, y) {
    let best = null;
    for (const f of this.floors) {
      if (this.#within(f, x) && f.y >= y - 0.5 && (!best || f.y < best.y)) best = f;
    }
    return best;
  }

  /** Sol traversé en tombant de y0 à y1 (atterrissage), ou null. */
  landing(x, y0, y1, ignoreOneWay = false) {
    let best = null;
    for (const f of this.floors) {
      if (ignoreOneWay && f.oneWay) continue;
      if (this.#within(f, x) && y0 <= f.y + 0.5 && y1 >= f.y && (!best || f.y < best.y)) best = f;
    }
    return best;
  }

  /**
   * Collision latérale avec les blocs pleins : renvoie le x corrigé.
   * @param {number} prevX position avant le déplacement (pour savoir de quel côté on arrive)
   */
  pushOut(x, y, prevX, radius = 6) {
    for (const f of this.solids) {
      if (y <= f.y + 1 || y > f.y + f.depth) continue;
      if (x > f.x1 - radius && x < f.x2 + radius) {
        x = prevX <= (f.x1 + f.x2) / 2 ? f.x1 - radius : f.x2 + radius;
      }
    }
    return x;
  }

  /** x le plus proche situé au-dessus d'un sol (pour revenir sur l'arène). */
  nearestFloorX(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const f of this.floors) {
      if (f.y < y - 160 || f.hazard) continue;
      const cx = Math.min(Math.max(x, f.x1 + 12), f.x2 - 12);
      const d = Math.abs(cx - x) + Math.abs(f.y - y) * 0.3;
      if (d < bestD) { bestD = d; best = cx; }
    }
    return best ?? this.width / 2;
  }

  /**
   * Le trajet au sol de x vers x + dir * dist est-il sûr ? (pas de vide, pas de
   * danger, pas de chute de plus de `maxDrop`). Vérifié point par point.
   */
  safePath(x, y, dir, dist, maxDrop = 60) {
    for (let d = 6; d <= dist; d += 6) {
      const floor = this.floorBelow(x + dir * d, y - 4);
      if (!floor || floor.hazard || floor.y > y + maxDrop) return false;
    }
    return true;
  }

  /** Tombé dans le vide ou éjecté hors de l'écran. */
  isOut(x, y) {
    return y > this.height + 80 || y < -500 || x < -100 || x > this.width + 100;
  }

  /**
   * Point au sol aléatoire dans une zone horizontale (placement des combattants),
   * de préférence sur un sol plein (pas en haut d'une pile de plateformes).
   */
  randomSpot(xMin, xMax) {
    const candidates = this.floors.filter((f) => !f.hazard && f.x2 > xMin && f.x1 < xMax && f.x2 - f.x1 > 30);
    const solid = candidates.filter((f) => !f.oneWay);
    const pool = solid.length ? solid : candidates.length ? candidates : this.floors.filter((f) => !f.hazard);
    const f = pool[Math.floor(Math.random() * pool.length)];
    const lo = Math.max(f.x1 + 10, xMin);
    const hi = Math.min(f.x2 - 10, xMax);
    const x = hi > lo ? lo + Math.random() * (hi - lo) : (f.x1 + f.x2) / 2;
    return { x, y: f.y };
  }
}
