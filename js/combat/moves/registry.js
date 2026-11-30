/**
 * Registre des coups. Un coup = données de frappe + clip d'animation.
 *
 *  duration    durée totale (s)
 *  active      fenêtre [début, fin] (normalisée) où le coup peut toucher
 *  cancel      à partir de quand on peut enchaîner (combo) si le coup a touché
 *  range       distance horizontale [min, max] utilisée par l'IA
 *  striker     joint qui frappe (handF, handB, footF, footB, kneeF…)
 *  hitRadius   rayon de la zone de frappe
 *  damage, guardDamage, knockback {x, y}, hitstun, blockstun, hitstop
 *  height      'high' | 'low' : réaction de la cible
 *  reaction    'hurt' | 'launch' (projeté en vrille) | 'knockdown' (fauché)
 *  lunge       { at, speed } élan vers l'avant
 *  air         coup aérien
 *  cost        énergie dépensée (par défaut selon les dégâts)
 *  keys        clés d'animation (voir anim/library.js) ; 4e élément optionnel = courbe
 *              ('in' | 'out' | 'inout' | 'linear'). Par défaut : armé 'inout',
 *              frappe 'in' (accélère jusqu'à l'impact), retour 'out'.
 */
import { registerClip } from '../../anim/library.js';

export const MOVES = {};
export const THROWS = {};

const DEFAULTS = {
  cancel: 0.6,
  hitRadius: 7,
  hitstun: 0.28,
  blockstun: 0.16,
  hitstop: 0.06,
  height: 'high',
  reaction: 'hurt',
  shake: 2,
  weight: 1,
  air: false,
  lunge: null,
};

function withTimingCurves(keys, activeStart) {
  const strike = keys.findIndex(([t]) => t >= activeStart);
  return keys.map(([t, ref, over = null, ease], i) => {
    if (ease || i === 0) return [t, ref, over, ease];
    return [t, ref, over, i < strike ? 'inout' : i === strike ? 'in' : 'out'];
  });
}

export function defineMove(def) {
  if (MOVES[def.id]) console.warn(`[moves] coup dupliqué : ${def.id}`);
  const move = { ...DEFAULTS, ...def };
  move.guardDamage ??= move.damage * 1.6;
  move.cost ??= move.grab ? 6 : Math.round(3 + move.damage * 0.55);
  move.clipId = registerClip({
    id: `move:${move.id}`,
    duration: move.duration,
    blend: move.blend ?? 0.04,
    keys: withTimingCurves(move.keys, move.active[0]),
  });
  MOVES[move.id] = Object.freeze(move);
  return move;
}

/**
 * Projection, jouée après une prise réussie (coup avec `grab: true`).
 *
 *  duration   durée totale (s)        release   instant (normalisé) où la victime est lâchée
 *  velocity   {x, y} donnée à la victime ; x > 0 = devant le lanceur, x < 0 = derrière
 *  spinRate   rotation de la victime en vol      carrySpin  rotation pendant le portage
 *  damage     dégâts à l'impact du lâcher        shake      tremblement d'écran
 *  keys       animation du lanceur ; la victime est portée entre ses mains
 */
export function defineThrow(def) {
  if (THROWS[def.id]) console.warn(`[moves] projection dupliquée : ${def.id}`);
  const thr = { shake: 5, carrySpin: 0, weight: 1, ...def };
  thr.clipId = registerClip({ id: `throw:${thr.id}`, duration: thr.duration, blend: 0.05, keys: thr.keys });
  THROWS[thr.id] = Object.freeze(thr);
  return thr;
}
