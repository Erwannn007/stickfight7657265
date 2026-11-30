/**
 * Registre des armes.
 *
 * defineWeapon({
 *   id, name, kind            kind = forme dessinée : 'sword' | 'katana' | 'axe' | 'spear' | 'hammer'
 *   length, grip              longueur totale, part derrière la main
 *   weight                    multiplie le recul infligé
 *   durability                nombre de coups avant de casser
 *   dropChance                probabilité de lâcher l'arme quand on est projeté
 *   twoHanded                 tenue à deux mains : position de la main arrière sur le manche
 *                             (en unités depuis la main avant, > 0 vers la pointe)
 *   throwDamage               dégâts quand elle est lancée
 *   colors { blade, handle, accent }, trail (couleur de la traînée)
 *   guard                     pose partielle (bras + wpn) appliquée à la garde du porteur
 *   follow                    inertie propre : { clé: [fréquence, amortissement] } (arme lourde = lente)
 *   moves  [{ id, ...coup }]  coups au sol (striker 'wTip' par défaut)
 *   air    { id, ...coup }    coup aérien
 *   combos [[id, id, …]]
 * })
 *
 * Les coups sont enregistrés comme des coups normaux sous l'id `${arme}:${coup}`.
 */
import { defineMove } from '../combat/moves/index.js';

export const WEAPONS = {};

export function defineWeapon(def) {
  if (WEAPONS[def.id]) console.warn(`[items] arme dupliquée : ${def.id}`);
  const ns = (id) => `${def.id}:${id}`;
  const register = (m, extra = {}) => defineMove({
    striker: 'wTip', hitRadius: 4, weight: 1, ...m, ...extra,
    id: ns(m.id), weapon: def.id,
  }).id;

  const ground = def.moves.map((m) => register(m));
  const air = def.air ? [register(def.air, { air: true })] : [];
  const weapon = {
    dropChance: 0.4,
    throwDamage: 12,
    weight: 1,
    ...def,
    moveset: {
      ground,
      air,
      grab: 'grab',
      throws: ['toss'],
      combos: (def.combos ?? []).map((c) => ({ moves: c.map(ns), weight: 1 })),
    },
  };
  WEAPONS[def.id] = Object.freeze(weapon);
  return weapon;
}

/** Variante d'un personnage tenant une arme (garde et repos adaptés), mise en cache. */
const armedCache = new Map();
export function armedCharacter(character, weapon) {
  const key = `${character.id}+${weapon.id}`;
  let c = armedCache.get(key);
  if (!c) {
    c = Object.freeze({
      ...character,
      id: key,
      guardOverlay: weapon.guard,
      follow: weapon.follow ?? null,
      clips: { ...character.clips, idle: 'idle_armed', run: 'run_armed' },
      fidgets: ['fidget_flourish', 'fidget_neck'],
    });
    armedCache.set(key, c);
  }
  return c;
}
