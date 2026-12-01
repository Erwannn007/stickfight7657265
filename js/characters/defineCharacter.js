/**
 * Fabrique de personnages : fusionne les valeurs par défaut, les briques
 * de style et les surcharges du personnage, puis valide le tout.
 */
import { STANCES, LOCOMOTION, MOVESETS, DEFAULT_CLIPS } from './styles.js';
import { MOVES, THROWS } from '../combat/moves/index.js';
import { CLIPS, POSES } from '../anim/library.js';
import { TECHNIQUES } from '../sorcery/techniques.js';
import { WEAPONS } from '../items/weapons.js';

export const CHARACTERS = {};

const DEFAULT_BODY = {
  headRadius: 7.5, neck: 3.5, torso: 24,
  upperArm: 12, foreArm: 12, thigh: 15, shin: 15,
  lineWidth: 4.2,
};

const DEFAULT_STATS = {
  health: 140,
  energy: 100, // endurance : coups, course, sauts, parades
  walkSpeed: 110,
  runSpeed: 330,
  airSpeed: 220,
  jumpPower: 600,
  power: 1,
  defense: 1,
  weight: 1,
  attackSpeed: 1, // multiplie la vitesse des coups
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
  counterSkill: 0.3, // couper une attaque adverse avec un coup plus rapide
  punishSkill: 0.7, // punir les coups ratés et attaquer à la relève
  grabSkill: 0.5, // tendance à saisir (surtout un adversaire qui bloque)
  techSkill: 0.3, // se dégager d'une prise
  antiAir: 0.5, // contrer les sauts avec un coup qui projette
  adaptSkill: 0.6, // s'adapter aux habitudes de l'adversaire
  cornerSkill: 0.5, // sortir d'un coin en sautant par-dessus
  teamwork: 0.7, // suivre la stratégie d'équipe (cibles, sandwich, regroupement)
  itemSkill: 0.8, // envie d'aller ramasser une arme
  throwSkill: 0.06, // lancer son arme sur une cible lointaine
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
    color: def.color, // couleur d'équipe (interface, étincelles)
    dark: def.dark ?? def.color,
    bodyColor: def.bodyColor ?? def.color, // couleur du trait du stickman
    costume: def.costume ?? null, // détails dessinés (cheveux, bandeau, marques) : render/drawCostume.js
    cursed: def.cursed ?? null, // énergie occulte : { energy, regen, infinity?, infinityCost?, blackFlash? }
    techniques: def.techniques ?? [], // ids de js/sorcery/techniques.js
    heavenly: !!def.heavenly, // Restriction céleste : aucune énergie occulte, invisible aux territoires
    startWeapon: def.startWeapon ?? null, // arme tenue dès l'apparition (jamais lâchée si dropChance 0)
    body: { ...DEFAULT_BODY, ...def.body },
    stats: { ...DEFAULT_STATS, ...def.stats },
    ai: { ...DEFAULT_AI, ...def.ai },
    poses: { ...stance.poses, ...def.poses },
    fidgets: def.fidgets ?? stance.fidgets ?? ['fidget_neck'],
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
  if (c.moveset.grab && !MOVES[c.moveset.grab]?.grab) errors.push(`prise ${c.moveset.grab}`);
  for (const id of c.moveset.throws ?? []) if (!THROWS[id]) errors.push(`projection ${id}`);
  for (const id of c.techniques) if (!TECHNIQUES[id]) errors.push(`technique ${id}`);
  if (c.techniques.length && !c.cursed) errors.push('énergie occulte (cursed) pour ses techniques');
  if (c.startWeapon && !WEAPONS[c.startWeapon]) errors.push(`arme ${c.startWeapon}`);
  if (errors.length) throw new Error(`[character] ${c.id} : introuvable → ${errors.join(', ')}`);
}
