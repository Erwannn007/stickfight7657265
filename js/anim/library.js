/**
 * Registres globaux des poses et des clips d'animation.
 *
 * Clip : { id, duration, keys, loop?, cycle?, interp?, blend? }
 *   keys    [[t, ref, overrides?, ease?], ...]  t normalisé 0..1
 *           overrides : { lean: 0.3 } remplace, { 'lean+': 0.1 } ajoute à la pose
 *           ref = nom de pose (résolu via le personnage) ou objet pose partiel
 *   loop    boucle sur le temps          cycle  boucle pilotée par la distance parcourue
 *   interp  'ease' (défaut) | 'catmull' (courbe lisse) | 'linear'
 *   blend   durée du fondu d'entrée par défaut (s)
 */
import stances from './poses/stances.js';
import locomotion, { CYCLE_FRAMES } from './poses/locomotion.js';
import air from './poses/air.js';
import reactions from './poses/reactions.js';
import jujutsu from './poses/jujutsu.js';

export const POSES = {};
export const CLIPS = {};

export function registerPoses(group) {
  for (const [name, pose] of Object.entries(group)) {
    if (POSES[name]) console.warn(`[anim] pose dupliquée : ${name}`);
    POSES[name] = Object.freeze(pose);
  }
}

export function registerClip(clip) {
  if (CLIPS[clip.id]) console.warn(`[anim] clip dupliqué : ${clip.id}`);
  CLIPS[clip.id] = Object.freeze({ interp: 'ease', ...clip });
  return clip.id;
}

/** Clip cyclique à partir des poses `${prefix}_0..n`. */
export function registerCycle(id, prefix = id, n = CYCLE_FRAMES) {
  const keys = Array.from({ length: n }, (_, k) => [k / n, `${prefix}_${k}`]);
  return registerClip({ id, keys, cycle: true, interp: 'catmull', duration: 1 });
}

registerPoses(stances);
registerPoses(locomotion);
registerPoses(air);
registerPoses(reactions);
registerPoses(jujutsu);

// ---- Locomotion -------------------------------------------------------------
registerCycle('walk');
registerCycle('walk_low');
registerCycle('run_sprint');
registerCycle('run_ninja');
registerCycle('run_jog');
registerCycle('run_armed');

registerClip({ id: 'skid', duration: 0.4, blend: 0.05, keys: [[0, 'skid_brake'], [0.3, 'skid_slide'], [0.85, 'skid_slide'], [1, 'skid_recover']] });
registerClip({ id: 'dash_back', duration: 0.3, blend: 0.04, keys: [[0, 'dash_push'], [0.35, 'dash_hop'], [0.8, 'dash_settle'], [1, 'guard']] });

// ---- Idle / garde / victoire par style ----------------------------------------
registerClip({ id: 'idle_boxer', duration: 0.72, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.25, 'boxer_guard_low'], [0.5, 'boxer_guard_shift'], [0.75, 'boxer_guard_low']] });
registerClip({ id: 'idle_ninja', duration: 2.0, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.33, 'ninja_guard_sway'], [0.66, 'ninja_guard_low']] });
registerClip({ id: 'idle_armed', duration: 1.4, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.5, 'guard', { lift: -1.2 }]] });
registerClip({ id: 'idle_neutral', duration: 2.2, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.5, 'guard', { lift: -1 }]] });
registerClip({ id: 'block', duration: 0.2, blend: 0.05, keys: [[0, 'block']] });
registerClip({ id: 'block_hit', duration: 0.18, blend: 0.02, keys: [[0, 'block', { lean: -0.15, head: 0.05, x: -3 }], [1, 'block']] });
registerClip({ id: 'victory_boxer', duration: 0.6, loop: true, interp: 'catmull', blend: 0.25, keys: [[0, 'boxer_victory_up'], [0.5, 'boxer_victory_pump']] });
registerClip({ id: 'idle_gojo', duration: 2.6, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.5, 'gojo_guard_sway']] });
registerClip({ id: 'idle_sukuna', duration: 3.2, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.3, 'sukuna_guard_breathe'], [0.6, 'sukuna_guard_tilt'], [0.8, 'sukuna_guard_breathe']] });
registerClip({ id: 'idle_naoya', duration: 0.7, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.5, 'naoya_guard_bounce']] });
registerClip({ id: 'idle_toji', duration: 2.0, loop: true, interp: 'catmull', keys: [[0, 'guard'], [0.5, 'guard', { lift: -1.2, 'lean+': 0.03 }]] });
registerClip({ id: 'victory_naoya', duration: 2.2, loop: true, interp: 'catmull', blend: 0.3, keys: [[0, 'naoya_victory_a'], [0.5, 'naoya_victory_b']] });
registerClip({ id: 'victory_toji', duration: 1.8, loop: true, interp: 'catmull', blend: 0.3, keys: [[0, 'toji_victory_a'], [0.5, 'toji_victory_b']] });
registerClip({ id: 'naoya_blur', duration: 0.1, blend: 0.03, keys: [[0, 'naoya_blur']] });
registerCycle('walk_sukuna');
registerCycle('run_sukuna');
registerClip({ id: 'victory_gojo', duration: 1.6, loop: true, interp: 'catmull', blend: 0.3, keys: [[0, 'gojo_victory_a'], [0.5, 'gojo_victory_b']] });
registerClip({ id: 'victory_sukuna', duration: 0.5, loop: true, interp: 'catmull', blend: 0.3, keys: [[0, 'sukuna_laugh_a'], [0.5, 'sukuna_laugh_b']] });
registerClip({ id: 'void_stun', duration: 0.9, loop: true, interp: 'catmull', blend: 0.25, keys: [[0, 'void_stun_a'], [0.5, 'void_stun_b']] });
registerClip({ id: 'victory_ninja', duration: 2.4, loop: true, blend: 0.3, keys: [[0, 'ninja_victory_stand'], [0.3, 'ninja_victory_bow'], [0.6, 'ninja_victory_bow'], [0.85, 'ninja_victory_stand']] });

// ---- Saut ---------------------------------------------------------------------
registerClip({ id: 'jump_squat', duration: 0.07, blend: 0.04, keys: [[0, 'jump_squat']] });
registerClip({ id: 'jump_rise', duration: 0.28, blend: 0.03, keys: [[0, 'jump_launch'], [0.45, 'jump_rise'], [1, 'jump_rise']] });
registerClip({ id: 'jump_apex', duration: 0.22, blend: 0.12, keys: [[0, 'jump_tuck'], [1, 'jump_open']] });
registerClip({ id: 'fall', duration: 0.5, loop: true, interp: 'catmull', blend: 0.15, keys: [[0, 'fall_reach'], [0.5, 'fall_flail']] });
registerClip({ id: 'land', duration: 0.16, blend: 0.03, keys: [[0, 'land_absorb'], [0.4, 'land_absorb'], [1, 'guard']] });
registerClip({ id: 'land_hard', duration: 0.42, blend: 0.03, keys: [[0, 'land_hard_impact'], [0.45, 'land_hard_impact'], [0.78, 'land_hard_rise'], [1, 'guard']] });

// ---- Réactions ----------------------------------------------------------------
registerClip({ id: 'hurt_high', duration: 0.3, blend: 0.02, keys: [[0, 'hurt_high_snap'], [0.35, 'hurt_high_snap'], [0.75, 'hurt_high_recoil'], [1, 'guard']] });
registerClip({ id: 'hurt_high_2', duration: 0.3, blend: 0.02, keys: [[0, 'hurt_high_twist'], [0.35, 'hurt_high_twist'], [0.75, 'hurt_high_recoil'], [1, 'guard']] });
registerClip({ id: 'hurt_back', duration: 0.32, blend: 0.02, keys: [[0, 'hurt_back_push'], [0.4, 'hurt_back_push'], [1, 'guard']] });
registerClip({ id: 'hurt_low', duration: 0.3, blend: 0.02, keys: [[0, 'hurt_low_fold'], [0.4, 'hurt_low_fold'], [0.75, 'hurt_low_recoil'], [1, 'guard']] });
registerClip({ id: 'hurt_air', duration: 0.5, blend: 0.02, keys: [[0, 'hurt_air_arch'], [1, 'hurt_air_drift']] });
registerClip({ id: 'tumble', duration: 0.4, loop: true, interp: 'catmull', blend: 0.05, keys: [[0, 'tumble_ball'], [0.5, 'tumble_open']] });
registerClip({ id: 'knockdown_back', duration: 0.4, blend: 0.1, keys: [[0, 'lie_back_bounce'], [0.35, 'lie_back'], [1, 'lie_back']] });
registerClip({ id: 'knockdown_front', duration: 0.4, blend: 0.1, keys: [[0, 'lie_front_bounce'], [0.35, 'lie_front'], [1, 'lie_front']] });
registerClip({ id: 'getup_back', duration: 1, blend: 0.08, keys: [[0, 'lie_back'], [0.3, 'getup_sit'], [0.62, 'getup_kneel'], [0.84, 'getup_rise'], [1, 'guard']] });
registerClip({ id: 'getup_front', duration: 1, blend: 0.08, keys: [[0, 'lie_front'], [0.3, 'getup_push'], [0.62, 'getup_kneel'], [0.84, 'getup_rise'], [1, 'guard']] });
registerClip({ id: 'guard_break', duration: 1, blend: 0.03, keys: [[0, 'guard_break_fling'], [0.2, 'guard_break_fling'], [0.4, 'dizzy_left'], [0.6, 'dizzy_right'], [0.8, 'dizzy_left'], [1, 'guard']] });
registerClip({ id: 'grabbed', duration: 0.36, loop: true, interp: 'catmull', blend: 0.05, keys: [[0, 'grabbed_a'], [0.5, 'grabbed_b']] });
registerClip({ id: 'grab_break', duration: 0.35, blend: 0.03, keys: [[0, 'grab_break_push'], [0.5, 'grab_break_push'], [1, 'guard']] });
registerClip({ id: 'pickup', duration: 0.26, blend: 0.05, keys: [[0, 'guard'], [0.45, { lean: 0.85, head: -0.3, aFu: 0.35, aFf: 0.2, aBu: 0.1, aBf: 0.4, lFt: 1.1, lFs: -0.3, lBt: 0.4, lBs: -1.1 }], [1, 'guard']] });
registerClip({ id: 'weapon_throw', duration: 0.4, blend: 0.04, keys: [[0, 'guard'], [0.35, { lean: -0.3, aFu: 2.8, aFf: 3.4, aBu: 1.2, aBf: 1.6 }], [0.5, { lean: 0.5, x: 4, aFu: 1.5, aFf: 1.3, aBu: -0.6, aBf: -0.2, lFt: 0.7, lBt: -0.6, lBs: -0.6 }, null, 'in'], [1, 'guard', null, 'out']] });
// ---- Réactions spectaculaires ------------------------------------------------------
registerClip({ id: 'slide', duration: 0.24, loop: true, interp: 'catmull', blend: 0.06, keys: [[0, 'slide_brace'], [0.5, 'slide_scrape']] });
registerClip({ id: 'wall_splat', duration: 0.6, blend: 0.02, keys: [[0, 'wall_splat'], [0.5, 'wall_splat', { 'lean+': 0.05 }], [1, 'wall_slump']] });
registerClip({ id: 'tech_roll', duration: 0.45, blend: 0.05, keys: [[0, 'roll_ball'], [0.75, 'roll_ball'], [1, 'land_absorb']] });
registerClip({ id: 'ledge_hang', duration: 0.9, loop: true, interp: 'catmull', blend: 0.06, keys: [[0, 'ledge_hang_a'], [0.5, 'ledge_hang_b']] });
registerClip({ id: 'ledge_climb', duration: 1, blend: 0.05, keys: [[0, 'ledge_hang_a'], [0.4, 'ledge_pull'], [0.72, 'ledge_kneel'], [1, 'guard']] });
registerClip({ id: 'teeter', duration: 0.55, loop: true, interp: 'catmull', blend: 0.15, keys: [[0, 'teeter_a'], [0.5, 'teeter_b']] });

// ---- Fatigue, repos, gestes au repos -----------------------------------------------
registerClip({ id: 'tired', duration: 0.9, loop: true, interp: 'catmull', blend: 0.3, keys: [[0, 'tired_hunch'], [0.5, 'tired_heave']] });
// Récupération : trois postures, enchaînées au fil du repos.
registerClip({ id: 'rest', duration: 1.6, loop: true, interp: 'catmull', blend: 0.45, keys: [[0, 'rest_knees_in'], [0.5, 'rest_knees_out']] });
registerClip({ id: 'rest_hips', duration: 1.5, loop: true, interp: 'catmull', blend: 0.6, keys: [[0, 'rest_hips_in'], [0.5, 'rest_hips_out']] });
registerClip({ id: 'rest_head', duration: 1.7, loop: true, interp: 'catmull', blend: 0.6, keys: [[0, 'rest_head_in'], [0.5, 'rest_head_out']] });
registerClip({ id: 'recover', duration: 1.1, blend: 0.3, keys: [[0, 'rest_hips_in'], [0.35, 'recover_stretch'], [0.5, 'recover_stretch', { 'lift+': -0.6 }], [0.66, 'recover_shake'], [0.74, 'recover_shake', { 'aFu+': 0.25, 'aBu+': -0.2, 'lift+': 0.6 }], [0.82, 'recover_shake'], [1, 'guard']] });
registerClip({ id: 'exhausted', duration: 0.9, blend: 0.06, keys: [[0, 'exhausted_slump'], [0.35, 'exhausted_slump', { 'lean+': 0.1, 'lift+': -0.8 }], [1, 'rest_knees_in']] });
// Émotions : provocations, joie, rage, chagrin (joués seulement à l'abri).
registerClip({ id: 'taunt_beckon', duration: 1.3, blend: 0.15, keys: [[0, 'guard'], [0.2, 'guard', { aFu: 1.4, aFf: 1.75, 'lean+': -0.08, 'head+': -0.12 }], [0.35, 'guard', { aFu: 1.4, aFf: 2.65, 'lean+': -0.08 }], [0.5, 'guard', { aFu: 1.4, aFf: 1.75, 'lean+': -0.08 }], [0.65, 'guard', { aFu: 1.4, aFf: 2.65, 'lean+': -0.08 }], [0.8, 'guard', { aFu: 1.4, aFf: 1.8, 'lean+': -0.06 }], [1, 'guard']] });
registerClip({ id: 'fist_pump', duration: 1.2, blend: 0.1, keys: [[0, 'guard'], [0.22, 'guard', { aFu: 2.9, aFf: 3.1, 'lean+': -0.12, 'head+': -0.25, 'lift+': 2 }], [0.38, 'guard', { aFu: 2.4, aFf: 3.0, 'lean+': -0.08, 'head+': -0.2 }], [0.54, 'guard', { aFu: 2.95, aFf: 3.15, 'lean+': -0.12, 'head+': -0.25, 'lift+': 2.5 }], [0.75, 'guard', { aFu: 2.9, aFf: 3.1, 'lean+': -0.1, 'head+': -0.2 }], [1, 'guard']] });
registerClip({ id: 'point', duration: 1.1, blend: 0.12, keys: [[0, 'guard'], [0.22, 'guard', { aFu: 1.6, aFf: 1.62, 'lean+': 0.04, 'head+': -0.05 }], [0.7, 'guard', { aFu: 1.62, aFf: 1.6, 'lean+': 0.05, 'head+': -0.05 }], [1, 'guard']] });
registerClip({ id: 'rage_roar', duration: 1.4, blend: 0.1, keys: [[0, 'guard'], [0.2, 'guard', { 'lean+': 0.25, 'head+': 0.3, aFu: 0.3, aFf: 1.0, aBu: 0.2, aBf: 0.9, 'lift+': -2 }], [0.42, 'guard', { lean: -0.25, head: -0.6, aFu: -0.6, aFf: -0.3, aBu: -0.8, aBf: -0.5, 'lift+': 2 }], [0.56, 'guard', { lean: -0.2, head: -0.66, aFu: -0.65, aFf: -0.35, aBu: -0.85, aBf: -0.55, 'lift+': 2 }], [0.75, 'guard', { lean: -0.25, head: -0.6, aFu: -0.6, aFf: -0.3, aBu: -0.8, aBf: -0.5, 'lift+': 2 }], [1, 'guard']] });
registerClip({ id: 'grief', duration: 1.7, blend: 0.3, keys: [[0, 'guard'], [0.3, 'guard', { 'lean+': 0.15, head: 0.55, aFu: 0.15, aFf: 0.3, aBu: 0.05, aBf: 0.2, 'lift+': -1 }], [0.75, 'guard', { 'lean+': 0.18, head: 0.6, aFu: 0.12, aFf: 0.28, aBu: 0.03, aBf: 0.18, 'lift+': -1.4 }], [1, 'guard']] });

registerClip({ id: 'fidget_shoulders', duration: 1.2, blend: 0.15, keys: [[0, 'guard'], [0.28, 'guard', { aFu: 0.3, aFf: 1.1, aBu: 0.2, aBf: 0.9, 'head+': 0.3 }], [0.5, 'guard', { aFu: 0.5, aFf: 1.4, aBu: 0.35, aBf: 1.2, 'head+': -0.2, 'lift+': 1 }], [0.72, 'guard', { aFu: 0.25, aFf: 1.0, aBu: 0.15, aBf: 0.85, 'head+': 0.2 }], [1, 'guard']] });
registerClip({ id: 'fidget_neck', duration: 1.4, blend: 0.15, keys: [[0, 'guard'], [0.3, 'guard', { 'head+': 0.45, 'lean+': 0.03 }], [0.62, 'guard', { 'head+': -0.38, 'lean+': -0.02 }], [1, 'guard']] });
registerClip({ id: 'fidget_stretch', duration: 1.6, blend: 0.15, keys: [[0, 'guard'], [0.4, 'guard', { 'lean+': -0.2, aFu: 2.8, aFf: 3.1, aBu: -2.4, aBf: -2.0 }], [0.7, 'guard', { aFu: 1.0, aFf: 2.6, aBu: 0.5, aBf: 2.3 }], [1, 'guard']] });
registerClip({ id: 'fidget_flourish', duration: 1.1, blend: 0.12, keys: [[0, 'guard'], [0.3, 'guard', { 'wpn+': -2.6, 'aFu+': 0.4 }], [0.55, 'guard', { 'wpn+': -2.4, 'aFu+': 0.2, 'aFf+': -0.5 }], [1, 'guard']] });

registerClip({ id: 'held', duration: 0.5, loop: true, interp: 'catmull', blend: 0.08, keys: [[0, 'held_a'], [0.33, 'held_c'], [0.66, 'held_b']] });
