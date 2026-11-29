/**
 * Fabrique de personnages : fusionne les valeurs par défaut, les briques
 * de style et les surcharges du personnage, puis valide le tout.
 */
import { STANCES, LOCOMOTION, MOVESETS, DEFAULT_CLIPS } from './styles.js';
import { MOVES } from '../combat/moves/index.js';
import { CLIPS, POSES } from '../anim/library.js';

export const CHARACTERS = {};

const DEFAULT_BODY = {
  headRadius: 7.5, neck: 3.5, torso: 24,
  upperArm: 12, foreArm: 12, thigh: 15, shin: 15,
  lineWidth: 4.2,
};

const DEFAULT_STATS = {
  health: 140,
  guard: 60,
  walkSpeed: 110,
  runSpeed: 330,
  airSpeed: 220,
  jumpPower: 600,
  power: 1,
  defense: 1,
  weight: 1,
};

const DEFAULT_AI = {
  reaction: [0.12, 0.26],
  aggression: 0.7,
  blockSkill: 0.4,
  dodgeSkill: 0.15,
  comboSkill: 0.7,
  jumpiness: 0.08,
  preferredRange: 30,
  runDistance: 150,
  patience: 0.25,
};

const pick = (table, key, kind) => {
  const v = table[key];
  if (!v) throw new Error(`[character] ${kind} inconnu : ${key}`);
  return v;
};

export function defineCharacter(def) {
  const stance = pick(STANCES, def.stance ?? 'boxer', 'stance');
  const loco = pick(LOCOMOTION, def.locomotion ?? 'jogger', 'locomotion');
  const moveset = pick(MOVESETS, def.moveset ?? 'boxer', 'moveset');

  const character = {
    id: def.id,
    name: def.name ?? def.id,
    title: def.title ?? '',
    color: def.color,
    dark: def.dark ?? def.color,
    body: { ...DEFAULT_BODY, ...def.body },
    stats: { ...DEFAULT_STATS, ...def.stats },
    ai: { ...DEFAULT_AI, ...def.ai },
    poses: { ...stance.poses, ...def.poses },
    clips: { ...DEFAULT_CLIPS, ...stance.clips, ...loco.clips, ...def.clips },
    // `moves` permet de surcharger une partie du set : { ground, air, combos }.
    moveset: { ...moveset, ...def.moves },
  };

  validate(character);
  CHARACTERS[character.id] = Object.freeze(character);
  return character;
}

function validate(c) {
  const errors = [];
  for (const id of Object.values(c.clips)) if (!CLIPS[id]) errors.push(`clip ${id}`);
  for (const name of Object.values(c.poses)) if (!POSES[name]) errors.push(`pose ${name}`);
  const moveIds = [...c.moveset.ground, ...c.moveset.air, ...c.moveset.combos.flatMap((k) => k.moves)];
  for (const id of moveIds) if (!MOVES[id]) errors.push(`coup ${id}`);
  if (errors.length) throw new Error(`[character] ${c.id} : introuvable → ${errors.join(', ')}`);
}
