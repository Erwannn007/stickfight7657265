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
    recoverTime: 0.35,
    lavaDamage: 14,
    grabTechWindow: 0.18,
    thrownImpactSpeed: 260,
    dashSpeed: 430,
    dashHop: 170,
    guardRegen: 18,
    wallBounceSpeed: 380,
    torsoThickness: 4,
    separation: 22,
  },

  /** Armes au sol. */
  items: {
    max: 8, // armes présentes en même temps (les plus anciennes disparaissent)
    maxAuto: 3, // la pluie d'armes s'arrête quand il y en a déjà autant au sol
    dropInterval: [5, 9], // secondes entre deux chutes d'armes pendant un combat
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
