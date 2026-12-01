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

// ---- Jujutsu Kaisen ------------------------------------------------------------

defineCharacter({
  id: 'gojo',
  name: 'Gojo',
  title: 'Le plus fort',
  color: '#59c3ff',
  dark: '#7f98bf',
  bodyColor: '#eef4ff',
  costume: 'gojo', // cheveux blancs en épis, bandeau noir sur les yeux
  stance: 'gojo',
  locomotion: 'jogger',
  moveset: 'gojo',
  body: { torso: 26, upperArm: 13, foreArm: 13, thigh: 16.5, shin: 16.5, lineWidth: 4 },
  stats: { health: 150, energy: 130, walkSpeed: 120, runSpeed: 390, jumpPower: 650, power: 1.15, defense: 1, weight: 1 },
  // Sûr de lui : l'Infini le protège, il pare peu et punit tout.
  ai: {
    reaction: [0.08, 0.18], aggression: 0.7, blockSkill: 0.3, dodgeSkill: 0.3, counterSkill: 0.55, punishSkill: 0.9,
    antiAir: 0.75, techSkill: 0.7, comboSkill: 0.85, cornerSkill: 0.8, jumpiness: 0.08, itemSkill: 0, throwSkill: 0,
  },
  // L'Infini arrête tous les coups tant qu'il lui reste de l'énergie occulte (chaque coup arrêté en coûte).
  cursed: { energy: 100, regen: 5, infinity: true, infinityCost: 1.1, blackFlash: 0.05, color: '#59c3ff' },
  techniques: ['blink', 'blue', 'red', 'purple', 'void', 'rct'],
});

defineCharacter({
  id: 'sukuna',
  name: 'Sukuna',
  title: 'Roi des fléaux',
  color: '#ff4f8b',
  dark: '#a8325a',
  bodyColor: '#ffc2d3',
  costume: 'sukuna', // cheveux roses en épis, marques noires, quatre yeux
  stance: 'sukuna',
  locomotion: 'sprinter',
  moveset: 'sukuna',
  body: { torso: 25, lineWidth: 4.4 },
  stats: { health: 170, energy: 130, walkSpeed: 115, runSpeed: 380, jumpPower: 640, power: 1.25, defense: 1.05, weight: 1.1 },
  // Cruel et agressif : il presse, enchaîne, tranche à distance.
  ai: {
    reaction: [0.08, 0.18], aggression: 0.85, blockSkill: 0.45, dodgeSkill: 0.2, counterSkill: 0.5, punishSkill: 0.9,
    antiAir: 0.7, techSkill: 0.6, comboSkill: 0.9, grabSkill: 0.55, jumpiness: 0.06, itemSkill: 0, throwSkill: 0,
  },
  // S'adapte à l'Infini (roue de Mahoraga) : après 8 coups arrêtés, ses attaques le traversent.
  cursed: { energy: 100, regen: 6, blackFlash: 0.08, adapts: true, color: '#ff4f7b' },
  techniques: ['dismantle', 'fuga', 'shrine', 'world_slash', 'rct'],
});

export { CHARACTERS };
