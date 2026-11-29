/**
 * Registre des cartes.
 *
 * defineMap({
 *   id, name, description,
 *   walls        bords d'écran solides (false = on peut être éjecté sur les côtés)
 *   floors       [{ x: [début, fin] (fraction de largeur), y, type, oneWay?, depth?, friction?, hazard? }]
 *   physics      { knockback: multiplicateur, percent: true → plus on est blessé, plus on vole loin,
 *                  airJumps: nombre de doubles sauts }
 *   spawn        zones de placement par équipe (fractions de largeur), ex. [[0.05, 0.45], [0.55, 0.95]]
 *   weather      { kind: 'snow'|'rain'|'embers'|'motes'|'sparkles'|'leaves', count }
 *   paint(ctx, w, h, terrain)         décor fixe (mis en cache)
 *   back(ctx, t, w, h, terrain)       éléments animés derrière les combattants
 *   front(ctx, t, w, h, terrain)      éléments animés devant (lave, pluie…)
 *   thumb                             couleur de la vignette
 * })
 */
export const MAPS = {};

const DEFAULTS = {
  walls: true,
  physics: { knockback: 1, percent: false, airJumps: 1 },
  spawn: [[0.05, 0.45], [0.55, 0.95]],
  weather: null,
  back: null,
  front: null,
};

export function defineMap(def) {
  if (MAPS[def.id]) console.warn(`[maps] carte dupliquée : ${def.id}`);
  MAPS[def.id] = Object.freeze({ ...DEFAULTS, ...def, physics: { ...DEFAULTS.physics, ...def.physics } });
  return MAPS[def.id];
}
