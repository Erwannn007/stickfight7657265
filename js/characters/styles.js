/**
 * Briques réutilisables pour construire des personnages.
 * Un personnage pioche une garde, une locomotion et un set de coups :
 * mélanger les briques donne des centaines de combinaisons.
 *
 * `poses` / `clips` : table de remplacement « nom logique → nom réel ».
 */

/** Façon de se tenir, de bloquer, de célébrer. */
export const STANCES = {
  boxer: {
    poses: { guard: 'boxer_guard', block: 'boxer_block' },
    clips: { idle: 'idle_boxer', victory: 'victory_boxer' },
    fidgets: ['fidget_shoulders', 'fidget_neck'],
  },
  ninja: {
    poses: { guard: 'ninja_guard', block: 'ninja_block' },
    clips: { idle: 'idle_ninja', victory: 'victory_ninja' },
    fidgets: ['fidget_stretch', 'fidget_neck'],
  },
  gojo: {
    poses: { guard: 'gojo_guard', block: 'gojo_block' },
    clips: { idle: 'idle_gojo', victory: 'victory_gojo' },
    fidgets: ['fidget_neck', 'fidget_stretch'],
  },
  sukuna: {
    poses: { guard: 'sukuna_guard', block: 'sukuna_block' },
    clips: { idle: 'idle_sukuna', victory: 'victory_sukuna' },
    fidgets: ['fidget_neck', 'fidget_shoulders'],
  },
};

/** Façon de marcher et de courir. */
export const LOCOMOTION = {
  sprinter: { clips: { walk: 'walk', run: 'run_sprint' } },
  ninja: { clips: { walk: 'walk_low', run: 'run_ninja' } },
  jogger: { clips: { walk: 'walk', run: 'run_jog' } },
};

/** Coups disponibles et enchaînements préférés. */
export const MOVESETS = {
  boxer: {
    ground: ['jab', 'cross', 'hook', 'uppercut', 'body_blow', 'haymaker'],
    air: ['dive_punch'],
    grab: 'grab',
    throws: ['toss', 'slam', 'suplex'],
    combos: [
      { moves: ['jab', 'cross', 'hook'], weight: 3 },
      { moves: ['jab', 'jab', 'cross', 'uppercut'], weight: 2 },
      { moves: ['body_blow', 'hook', 'uppercut'], weight: 2 },
      { moves: ['jab', 'haymaker'], weight: 1 },
    ],
  },
  ninja: {
    ground: ['palm', 'front_kick', 'roundhouse', 'knee', 'sweep'],
    air: ['flying_kick'],
    grab: 'grab',
    throws: ['toss', 'suplex'],
    combos: [
      { moves: ['palm', 'front_kick', 'roundhouse'], weight: 3 },
      { moves: ['palm', 'palm', 'knee'], weight: 2 },
      { moves: ['front_kick', 'sweep'], weight: 1.5 },
      { moves: ['knee', 'palm', 'roundhouse'], weight: 1.5 },
    ],
  },
  // Gojo : arts martiaux rapides, une main souvent dans la poche ; la pichenette envoie valser.
  gojo: {
    ground: ['jab', 'palm', 'front_kick', 'roundhouse', 'knee', 'gojo_flick'],
    air: ['flying_kick'],
    grab: 'grab',
    throws: ['toss', 'suplex'],
    combos: [
      { moves: ['jab', 'front_kick', 'roundhouse'], weight: 3 },
      { moves: ['palm', 'palm', 'gojo_flick'], weight: 2 },
      { moves: ['knee', 'jab', 'gojo_flick'], weight: 1.5 },
    ],
  },
  // Sukuna : brutal, poings et genoux, Découpage au contact.
  sukuna: {
    ground: ['jab', 'cross', 'hook', 'roundhouse', 'knee', 'cleave'],
    air: ['dive_punch'],
    grab: 'grab',
    throws: ['slam', 'toss', 'suplex'],
    combos: [
      { moves: ['jab', 'cross', 'cleave'], weight: 3 },
      { moves: ['hook', 'roundhouse'], weight: 2 },
      { moves: ['jab', 'jab', 'knee', 'cleave'], weight: 1.5 },
    ],
  },
};

/** Clips par défaut (nom logique → clip) communs à tous. */
export const DEFAULT_CLIPS = {
  tired: 'tired',
  rest: 'rest',
  rest_hips: 'rest_hips',
  rest_head: 'rest_head',
  recover: 'recover',
  exhausted: 'exhausted',
  idle: 'idle_neutral',
  walk: 'walk',
  run: 'run_jog',
  victory: 'idle_neutral',
};
