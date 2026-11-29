/** Petites fonctions mathématiques partagées. */

export const TAU = Math.PI * 2;

export const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (min, max) => min + Math.random() * (max - min);
export const randSign = () => (Math.random() < 0.5 ? -1 : 1);
export const smoothstep = (t) => t * t * (3 - 2 * t);
export const mod = (a, n) => ((a % n) + n) % n;

/** Ramène un angle dans ]-π, π]. */
export const wrapAngle = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);

/** Avance `v` vers `target` d'au plus `step`. */
export function approach(v, target, step) {
  return v < target ? Math.min(v + step, target) : Math.max(v - step, target);
}

/** Spline de Catmull-Rom (1D). */
export function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t2 * t);
}

/** Tire un élément selon sa propriété `weight` (1 par défaut). */
export function weightedPick(items, weightOf = (it) => it.weight ?? 1) {
  const total = items.reduce((sum, it) => sum + weightOf(it), 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= weightOf(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

/** Distance d'un point (px, py) au segment [a, b]. */
export function distToSegment(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq ? clamp(((px - a.x) * dx + (py - a.y) * dy) / lenSq, 0, 1) : 0;
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}

/** Distance minimale entre les segments [a, b] et [c, d]. */
export function segmentDistance(a, b, c, d) {
  const cross = (o, p, q) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
  return Math.min(
    distToSegment(a.x, a.y, c, d), distToSegment(b.x, b.y, c, d),
    distToSegment(c.x, c.y, a, b), distToSegment(d.x, d.y, a, b),
  );
}
