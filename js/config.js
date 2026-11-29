/**
 * Configuration centrale du jeu.
 * Toutes les valeurs « réglables » vivent ici : modifier ce fichier suffit
 * pour équilibrer le jeu, ajouter une équipe ou changer les règles.
 *
 * Unités : le monde fait toujours `world.height` unités de haut,
 * la largeur s'adapte au ratio de l'écran.
 */
export const CONFIG = Object.freeze({
  world: {
    height: 360,
    groundY: 290,
    wallMargin: 14,
    gravity: 1400,
  },

  sim: {
    fixedDt: 1 / 120,
    maxSubSteps: 10,
  },

  render: {
    maxDpr: 2,
    lineWidth: 4.2,
    colors: {
      skyTop: '#151a26',
      skyBottom: '#232a3b',
      ground: '#10131b',
      groundLine: '#3a4560',
      grid: 'rgba(255,255,255,0.035)',
    },
  },

  rules: {
    /** Nombre max de stickmen posables par équipe. */
    maxPerTeam: 1,
    /** Délai avant l'affichage du vainqueur (s). */
    winnerDelay: 1.4,
  },

  /** Ajouter une entrée ici crée automatiquement une nouvelle case dans la barre. */
  teams: {
    red: { id: 'red', label: 'Rouge', color: '#ff3b4e', dark: '#a91e2d' },
    blue: { id: 'blue', label: 'Bleu', color: '#3b8bff', dark: '#1f4fa3' },
  },

  fighter: {
    body: {
      headRadius: 7.5,
      neck: 3.5,
      torso: 24,
      upperArm: 12,
      foreArm: 12,
      thigh: 15,
      shin: 15,
    },
    maxHealth: 100,
    walkSpeed: 95,
    jumpSpeed: 480,
    jumpForward: 140,
    groundFriction: 10,
    hurtTime: 0.28,
    torsoThickness: 4,
    separation: 18,
    statVariance: 0.1,
  },

  ai: {
    thinkInterval: [0.08, 0.22],
    aggression: 0.75,
    preferredDistance: 28,
    retreatChance: 0.12,
    jumpChance: 0.06,
    jumpMinDistance: 120,
  },

  ragdoll: {
    iterations: 8,
    damping: 0.995,
    groundFriction: 0.8,
    bounce: 0.25,
    spin: 120,
  },

  effects: {
    maxParticles: 220,
    shakeDecay: 9,
  },

  input: {
    grabRadius: 16,
    maxThrowSpeed: 1600,
  },
});

export const TEAM_IDS = Object.keys(CONFIG.teams);
