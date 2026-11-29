/**
 * Réglages globaux (moteur, règles, rendu).
 * Les réglages propres à chaque personnage sont dans js/characters/.
 *
 * Unités : le monde fait toujours `world.height` unités de haut,
 * la largeur s'adapte au ratio de l'écran.
 */
export const CONFIG = Object.freeze({
  world: {
    height: 360,
    groundY: 290,
    wallMargin: 14,
    gravity: 1700,
  },

  sim: {
    fixedDt: 1 / 120,
    maxSubSteps: 10,
  },

  render: {
    maxDpr: 2,
    trails: true,
    colors: {
      skyTop: '#151a26',
      skyBottom: '#232a3b',
      ground: '#10131b',
      groundLine: '#3a4560',
      grid: 'rgba(255,255,255,0.035)',
    },
  },

  rules: {
    /** Personnages proposés dans la barre du bas (ids de js/characters/roster.js). */
    roster: ['red', 'blue'],
    /** Nombre max d'exemplaires posables par personnage. */
    maxPerTeam: 5,
    /** Délai avant l'affichage du vainqueur (s). */
    winnerDelay: 1.6,
  },

  /** Physique commune à tous les combattants. */
  fighter: {
    groundAccel: 2600,
    airAccel: 1100,
    groundFriction: 14,
    skidFriction: 3.2,
    attackFriction: 9,
    walkStride: 62,
    runStride: 120,
    skidThreshold: 0.55,
    jumpSquatTime: 0.07,
    hardLandSpeed: 760,
    airborneKnock: 200,
    knockdownTime: 0.5,
    getupTime: 0.5,
    grabHold: 0.22,
    grabTechWindow: 0.18,
    thrownImpactSpeed: 260,
    dashSpeed: 430,
    dashHop: 170,
    guardRegen: 18,
    wallBounceSpeed: 380,
    torsoThickness: 4,
    separation: 22,
  },

  ragdoll: {
    iterations: 8,
    damping: 0.995,
    groundFriction: 0.8,
    bounce: 0.25,
    spin: 120,
  },

  effects: {
    maxParticles: 320,
    shakeDecay: 9,
    koSlowmo: { scale: 0.25, duration: 0.7 },
  },

  input: {
    grabRadius: 16,
    maxThrowSpeed: 1600,
    throwTumbleSpeed: 650,
  },
});
