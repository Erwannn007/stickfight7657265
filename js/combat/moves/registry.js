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
 *  keys        clés d'animation (voir anim/library.js) ; 4e élément optionnel = courbe
 *              ('in' | 'out' | 'inout' | 'linear'). Par défaut : armé 'inout',
 *              frappe 'in' (accélère jusqu'à l'impact), retour 'out'.
 */
import { registerClip } from '../../anim/library.js';

export const MOVES = {};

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
  move.clipId = registerClip({
    id: `move:${move.id}`,
    duration: move.duration,
    blend: move.blend ?? 0.04,
    keys: withTimingCurves(move.keys, move.active[0]),
  });
  MOVES[move.id] = Object.freeze(move);
  return move;
}
