/**
 * Liste des personnages. Pour en créer un nouveau : une entrée ici,
 * en combinant les briques de styles.js et en ajustant stats / IA.
 */
import { defineCharacter, CHARACTERS } from './defineCharacter.js';

defineCharacter({
  id: 'red',
  name: 'Rouge',
  title: 'Boxeur',
  color: '#ff3b4e',
  dark: '#a91e2d',
  stance: 'boxer',
  locomotion: 'sprinter',
  moveset: 'boxer',
  stats: { health: 110, energy: 100, runSpeed: 320, power: 1.0, defense: 1.05, weight: 1.1 },
  // Brute méthodique : bloque, punit, attrape ceux qui se cachent derrière leur garde.
  ai: { blockSkill: 0.55, aggression: 0.75, comboSkill: 0.8, jumpiness: 0.05, punishSkill: 0.85, grabSkill: 0.7, counterSkill: 0.25, techSkill: 0.25 },
});

defineCharacter({
  id: 'blue',
  name: 'Bleu',
  title: 'Ninja',
  color: '#3b8bff',
  dark: '#1f4fa3',
  stance: 'ninja',
  locomotion: 'ninja',
  moveset: 'ninja',
  stats: { health: 115, energy: 120, walkSpeed: 125, runSpeed: 410, jumpPower: 660, power: 1.1, weight: 0.9 },
  // Insaisissable : esquive, contre, se dégage des prises, punit les sauts.
  ai: { blockSkill: 0.35, dodgeSkill: 0.3, jumpiness: 0.16, preferredRange: 34, counterSkill: 0.45, techSkill: 0.5, antiAir: 0.75, cornerSkill: 0.7, grabSkill: 0.35 },
});

export { CHARACTERS };
