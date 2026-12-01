/**
 * Registre des cartes.
 *
 * defineMap({
 *   id, name, description,
 *   walls        bords d'écran solides (false = on peut être éjecté sur les côtés)
 *   floors       [{ x: [début, fin] (fraction de largeur), y, type, oneWay?, depth?, friction?, hazard? }]
 *                ou une fonction (largeur, hauteur) → même tableau (cartes à taille variable)
 *   sized        true : la carte existe en plusieurs tailles (CONFIG.maps.sizes)
 *   live         true : décor redessiné à chaque image (net à tous les zooms) au lieu d'être mis en cache
 *   physics      { knockback: multiplicateur, percent: true → plus on est blessé, plus on vole loin,
 *                  airJumps: nombre de doubles sauts }
 *   spawn        zones de placement par équipe (fractions de largeur), ex. [[0.05, 0.45], [0.55, 0.95]]
 *   weather      { kind: 'snow'|'rain'|'embers'|'motes'|'sparkles'|'leaves', count }
 *   paint(ctx, w, h, terrain, view)   décor fixe (mis en cache, sauf `live`) ;
 *                                     view = { x0, y0, x1, y1, scale } : zone visible et pixels par unité
 *   back(ctx, t, w, h, terrain)       éléments animés derrière les combattants
 *   front(ctx, t, w, h, terrain)      éléments animés devant (lave, pluie…)
 *   thumb                             couleur de la vignette
 * })
 */
import { CONFIG } from '../config.js';

export const MAPS = {};

const DEFAULTS = {
  walls: true,
  sized: false,
  live: false,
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

/** Taille connue, sinon la taille par défaut. */
export function sizeOf(sizeId) {
  const { sizes, defaultSize } = CONFIG.maps;
  return sizes.find((s) => s.id === sizeId) ?? sizes.find((s) => s.id === defaultSize);
}

/** Hauteur (en unités) d'une carte pour une taille donnée. */
export function mapHeight(map, sizeId) {
  const base = CONFIG.world.height;
  return map.sized ? Math.round(base * sizeOf(sizeId).scale) : base;
}
