/**
 * Réglages globaux (moteur, règles, rendu).
 * Les réglages propres à chaque personnage sont dans js/characters/.
 *
 * Unités : sans zoom, l'écran montre `world.height` unités de haut et la
 * largeur s'adapte à son ratio. Une carte plus grande (cartes quadrillées)
 * est plus haute et plus large : la caméra dézoome pour la montrer en entier
 * pendant le placement, puis suit les combattants pendant le combat.
 */
export const CONFIG = Object.freeze({
  world: {
    height: 360, // hauteur de référence (une carte « petite »)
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
    roster: ['red', 'blue', 'gojo', 'sukuna', 'naoya', 'toji'],
    /** Nombre max d'exemplaires posables par personnage (aucune limite). */
    maxPerTeam: Infinity,
    /** Combattants ajoutés à chaque équipe par le bouton « +5 ». */
    fillCount: 5,
    /** Délai avant l'affichage du vainqueur (s). */
    winnerDelay: 1.6,
  },

  /** Tailles des cartes quadrillées (multiplicateur de la hauteur de référence). */
  maps: {
    sizes: [
      { id: 's', name: 'Petite', scale: 1 },
      { id: 'm', name: 'Moyenne', scale: 1.5 },
      { id: 'l', name: 'Grande', scale: 2 },
      { id: 'xl', name: 'Géante', scale: 3 },
    ],
    defaultSize: 'm',
  },

  /** Caméra : vue d'ensemble au placement, suit l'action pendant le combat. */
  camera: {
    margin: { x: 120, top: 150, bottom: 80 }, // marge autour des combattants (unités)
    follow: 3.2, // réactivité (plus grand = plus nerveux)
    maxZoom: 1, // zoom maximal, relatif à la vue d'une petite carte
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
    wallBounceSpeed: 380,
    wallSplatSpeed: 470, // au-delà, on s'écrase contre le mur
    slideKnock: 250, // recul au sol au-delà duquel on glisse en freinant
    torsoThickness: 4,
    separation: 22,
  },

  /** Armes au sol. */
  items: {
    max: 8, // armes présentes en même temps (les plus anciennes disparaissent)
    maxAuto: 3, // la pluie d'armes s'arrête quand il y en a déjà autant au sol
    dropInterval: [5, 9], // secondes entre deux chutes d'armes pendant un combat
  },

  /** Endurance : chaque effort coûte, le repos la recharge. */
  energy: {
    tiredBelow: 0.25, // fatigué sous 25 %…
    recoveredAbove: 0.5, // …jusqu'à repasser au-dessus de 50 %
    regenDelay: 0.45, // pas de récupération juste après un effort (s)
    regenIdle: 22,
    regenWalk: 14,
    regenRest: 48,
    regenOther: 8,
    runCost: 6, // par seconde de course
    jumpCost: 6,
    airJumpCost: 5,
    dashCost: 9,
    throwCost: 10,
    blockFactor: 0.5, // énergie perdue par point de « guardDamage » paré
    tiredSpeed: 0.75,
    tiredAttackSpeed: 0.85,
    tiredJump: 0.85,
    exhaustedTime: 0.8,
  },

  /** Respiration (couche additive sur toutes les poses). */
  breath: {
    calmRate: 0.3, // Hz au repos
    maxRate: 1.6, // Hz à bout de souffle
    calmAmp: 0.02,
    maxAmp: 0.08,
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
