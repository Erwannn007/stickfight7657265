/**
 * Ragdoll en intégration de Verlet : points + contraintes de distance.
 * Créé à partir du squelette animé au moment de la mort.
 */
import { CONFIG } from '../config.js';
import { rand } from '../core/math.js';
import { JOINTS, BONES } from './skeleton.js';

const R = CONFIG.ragdoll;
const DT = CONFIG.sim.fixedDt;
const G = CONFIG.world.gravity;

// Contraintes supplémentaires (souples) pour que le corps ne s'écrase pas.
const EXTRA = [['head', 'neck'], ['head', 'hip', 0.15], ['kneeF', 'kneeB', 0.05]];

export class Ragdoll {
  /**
   * @param skeleton     squelette au moment de la mort
   * @param prev         squelette du pas précédent : chaque membre garde sa vitesse
   * @param vx, vy       impulsion du coup fatal
   */
  constructor(skeleton, prev, vx, vy) {
    this.headRadius = skeleton.headRadius;
    this.index = Object.fromEntries(JOINTS.map((k, i) => [k, i]));
    this.pinned = null;

    // Rotation : la tête part plus vite que les pieds pour faire basculer le corps.
    const hipY = skeleton.hip.y;
    this.points = JOINTS.map((k) => {
      const j = skeleton[k];
      const spin = ((hipY - j.y) / 40) * R.spin * Math.sign(vx || 1);
      const motionX = prev ? (j.x - prev[k].x) / DT : 0;
      const motionY = prev ? (j.y - prev[k].y) / DT : 0;
      const pvx = vx + spin + motionX * 0.8 + rand(-20, 20);
      const pvy = vy + motionY * 0.8 + rand(-20, 20);
      return { x: j.x, y: j.y, px: j.x - pvx * DT, py: j.y - pvy * DT, r: k === 'head' ? this.headRadius : 2 };
    });

    this.sticks = [...BONES, ...EXTRA].map(([a, b, stiffness = 1]) => {
      const pa = this.points[this.index[a]];
      const pb = this.points[this.index[b]];
      return { a: pa, b: pb, len: Math.hypot(pa.x - pb.x, pa.y - pb.y), stiffness };
    });
  }

  /** Accroche un point à une position (drag au doigt). */
  pin(jointIndex, x, y) {
    this.pinned = { point: this.points[jointIndex], x, y };
  }

  release(vx, vy) {
    if (!this.pinned) return;
    const p = this.pinned.point;
    p.px = p.x - vx * DT;
    p.py = p.y - vy * DT;
    this.pinned = null;
  }

  nearestJoint(x, y) {
    let best = 0;
    let bestD = Infinity;
    this.points.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  update(terrain, bounds) {
    const dt2 = DT * DT;
    for (const p of this.points) {
      const vx = (p.x - p.px) * R.damping;
      const vy = (p.y - p.py) * R.damping;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + G * dt2;
    }

    for (let i = 0; i < R.iterations; i++) {
      for (const s of this.sticks) {
        const dx = s.b.x - s.a.x;
        const dy = s.b.y - s.a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = ((d - s.len) / d) * 0.5 * s.stiffness;
        s.a.x += dx * diff; s.a.y += dy * diff;
        s.b.x -= dx * diff; s.b.y -= dy * diff;
      }
      if (this.pinned) {
        this.pinned.point.x = this.pinned.x;
        this.pinned.point.y = this.pinned.y;
      }
      this.#collide(terrain, bounds);
    }
  }

  #collide(terrain, { minX, maxX }) {
    for (const p of this.points) {
      // Sols : on ne collisionne qu'en arrivant par-dessus (plateformes traversables comprises).
      const floor = terrain.landing(p.x, p.py + p.r - 3, p.y + p.r);
      if (floor) {
        const vy = p.y - p.py;
        p.y = floor.y - p.r;
        p.py = p.y + vy * R.bounce;
        p.px = p.x - (p.x - p.px) * (1 - (1 - R.groundFriction) * floor.friction); // glisse sur la glace
      }
      p.x = terrain.pushOut(p.x, p.y, p.px, 1);
      if (terrain.walls) {
        if (p.x < minX) { p.px = p.x; p.x = minX; }
        if (p.x > maxX) { p.px = p.x; p.x = maxX; }
      }
    }
  }

  toSkeleton() {
    const sk = { headRadius: this.headRadius };
    JOINTS.forEach((k, i) => { sk[k] = { x: this.points[i].x, y: this.points[i].y }; });
    return sk;
  }
}
