/** Petites fonctions mathématiques partagées. */

export const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (min, max) => min + Math.random() * (max - min);
export const randSign = () => (Math.random() < 0.5 ? -1 : 1);
export const smoothstep = (t) => t * t * (3 - 2 * t);

/** Tire un élément selon sa propriété `weight` (1 par défaut). */
export function weightedPick(items) {
  const total = items.reduce((sum, it) => sum + (it.weight ?? 1), 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= it.weight ?? 1;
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
