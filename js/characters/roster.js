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
  stats: { health: 110, runSpeed: 320, power: 1.0, defense: 1.05, weight: 1.1 },
  ai: { blockSkill: 0.55, aggression: 0.75, comboSkill: 0.8, jumpiness: 0.05 },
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
  stats: { health: 105, walkSpeed: 125, runSpeed: 410, jumpPower: 660, power: 1.0, weight: 0.9 },
  ai: { blockSkill: 0.35, dodgeSkill: 0.3, jumpiness: 0.16, preferredRange: 34 },
});

export { CHARACTERS };
