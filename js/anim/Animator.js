/**
 * Lecteur d'animation d'un combattant. Pipeline à chaque pas :
 *
 *   clip(s) → [mélange vitesse] → [fondu enchaîné] → + additif → INERTIE → + impulsions
 *
 *  - clips : noms logiques traduits par le personnage ('run' → 'run_ninja')
 *  - mélange vitesse : marche ↔ course pilotés par la vitesse, foulée synchronisée
 *  - fondu enchaîné : depuis la pose courante à chaque changement de clip
 *  - inertie : chaque angle suit sa cible via un ressort amorti (bras qui traînent,
 *    tête qui se stabilise, aucune cassure même si un clip en coupe un autre)
 *  - impulsions : réactions physiques ponctuelles (impact, réception)
 */
import { mod, smoothstep, clamp } from '../core/math.js';
import { POSES, CLIPS } from './library.js';
import { POSE_KEYS, fillPose, copyPose, lerpPose, catmullPose, createPose } from './pose.js';

// ---- Courbes de vitesse par segment ---------------------------------------------
export const EASES = {
  linear: (t) => t,
  inout: smoothstep,
  in: (t) => t * t * t, // accélère jusqu'à l'impact
  out: (t) => 1 - (1 - t) ** 3, // part vite, se pose doucement
};

// ---- Ressorts d'inertie : [fréquence (Hz), amortissement] par clé -------------------
// Jambes raides (appuis précis), bras plus souples, avant-bras qui fouettent, tête lente.
const FOLLOW = {
  lean: [9, 1], head: [6, 0.75], x: [12, 1], lift: [14, 1], rot: [14, 1],
  aFu: [13, 0.85], aBu: [13, 0.85], aFf: [10, 0.6], aBf: [10, 0.6],
  lFt: [18, 1], lBt: [18, 1], lFs: [17, 0.95], lBs: [17, 0.95],
  wpn: [14, 0.7], // le poignet fouette : la lame suit avec un léger retard
};
// Clés inversées lors d'un demi-tour (tout sauf hauteur et ancrage).
const MIRRORED = POSE_KEYS.filter((k) => k !== 'lift' && k !== 'anchor');

const IMPULSE_K = 260;
const IMPULSE_D = 18;

// ---- Compilation des clips ----------------------------------------------------------
const compiled = new Map();

function resolvePose(ref, character, base) {
  if (ref === 'guard') return { ...base };
  if (typeof ref !== 'string') return fillPose(ref, base);
  const name = character.poses[ref] ?? ref;
  const pose = POSES[name];
  if (!pose) throw new Error(`[anim] pose inconnue : ${name}`);
  return fillPose(pose, base);
}

/**
 * Surcharges d'une clé : { lean: 0.3 } remplace la valeur, { 'lean+': 0.1 } l'ajoute.
 * Les surcharges relatives gardent le style de chaque personnage (garde, arme…).
 */
function applyOverrides(pose, over) {
  const out = { ...pose };
  for (const [k, v] of Object.entries(over)) {
    if (k.endsWith('+')) out[k.slice(0, -1)] += v;
    else out[k] = v;
  }
  return out;
}

/** Compile un clip pour un personnage (poses résolues et complètes, mis en cache). */
export function compileClip(clipId, character) {
  const cacheKey = `${character.id}|${clipId}`;
  let c = compiled.get(cacheKey);
  if (c) return c;

  const clip = CLIPS[clipId];
  if (!clip) throw new Error(`[anim] clip inconnu : ${clipId}`);
  // Garde du personnage, éventuellement modifiée par l'arme tenue.
  let guard = fillPose(POSES[character.poses.guard]);
  if (character.guardOverlay) guard = fillPose(character.guardOverlay, guard);
  const keys = clip.keys.map(([t, ref, over, ease]) => {
    const p = resolvePose(ref, character, guard);
    return [t, over ? applyOverrides(p, over) : p, EASES[ease] ?? null];
  });
  const wraps = clip.loop || clip.cycle;
  if (wraps && keys[keys.length - 1][0] < 1) keys.push([1, keys[0][1], null]);

  c = { ...clip, keys, wraps, ease: EASES[clip.interp] ?? EASES.inout };
  compiled.set(cacheKey, c);
  return c;
}

export function sample(clip, t, out) {
  const { keys } = clip;
  if (t <= keys[0][0]) return copyPose(keys[0][1], out);
  const last = keys.length - 1;
  if (t >= keys[last][0]) return copyPose(keys[last][1], out);

  let i = 1;
  while (keys[i][0] < t) i++;
  const [t0, p1] = keys[i - 1];
  const [t1, p2, ease] = keys[i];
  const u = (t - t0) / (t1 - t0);

  if (clip.interp === 'catmull' && !ease) {
    // Pour un clip bouclé, la première et la dernière clé sont identiques : on les saute.
    const prev = i - 2 >= 0 ? keys[i - 2][1] : clip.wraps ? keys[last - 1][1] : p1;
    const next = i + 1 <= last ? keys[i + 1][1] : clip.wraps ? keys[1][1] : p2;
    return catmullPose(prev, p1, p2, next, u, out);
  }
  return lerpPose(p1, p2, (ease ?? clip.ease)(u), out);
}

const spring = () => ({ x: 0, v: 0 });

export class Animator {
  constructor(character) {
    this.character = character;
    this.name = null;
    this.clip = null;
    this.clipB = null; // second clip du mélange vitesse
    this.mix = 0;
    this.time = 0;
    this.duration = 1;
    this.speed = 1;
    this.from = createPose();
    this.blendDur = 0;
    this.blendT = 0;
    this.sampled = createPose();
    this.sampledB = createPose();
    this.target = createPose();
    this.pose = createPose();
    this.follow = null; // état des ressorts d'inertie, créé à la première image
    this.impulses = Object.fromEntries(POSE_KEYS.map((k) => [k, spring()]));
  }

  /**
   * Joue un clip.
   * @param {string} name nom logique ou id de clip
   * @param {{blend?:number, duration?:number, speed?:number, restart?:boolean}} opts
   */
  play(name, { blend, duration, speed = 1, restart = false } = {}) {
    const clipId = this.character.clips[name] ?? name;
    this.speed = speed;
    if (!restart && !this.clipB && this.clip?.id === clipId) return;
    this.#start(compileClip(clipId, this.character), null, name, blend, duration);
  }

  /** Mélange deux cycles synchronisés (ex. marche/course), poids réglé par `mix`. */
  playBlend(nameA, nameB, { blend } = {}) {
    const a = compileClip(this.character.clips[nameA] ?? nameA, this.character);
    const b = compileClip(this.character.clips[nameB] ?? nameB, this.character);
    if (this.clip === a && this.clipB === b) return;
    this.blendNames = [nameA, nameB];
    this.#start(a, b, `${nameA}+${nameB}`, blend);
  }

  /** Change de personnage (ex. arme ramassée) en gardant l'animation en cours. */
  setCharacter(character) {
    if (this.character === character) return;
    this.character = character;
    if (!this.clip) return;
    if (this.clipB) {
      const [a, b] = this.blendNames;
      this.clip = null;
      this.playBlend(a, b, { blend: 0.15 });
    } else {
      this.play(this.name, { restart: true, blend: 0.15, duration: this.duration, speed: this.speed });
    }
  }

  #start(clip, clipB, name, blend, duration) {
    copyPose(this.target, this.from);
    this.clip = clip;
    this.clipB = clipB;
    this.name = name;
    this.time = 0;
    this.duration = duration ?? clip.duration;
    this.blendDur = blend ?? clip.blend ?? 0.08;
    this.blendT = 0;
  }

  /** Impulsion sur la couche réactive, ex. impulse('head', -8). */
  impulse(key, velocity) {
    this.impulses[key].v += velocity;
  }

  /**
   * Demi-tour : la pose affichée est convertie dans le nouveau sens (miroir),
   * puis les ressorts d'inertie la ramènent vers la cible → rotation naturelle.
   */
  flip() {
    for (const k of MIRRORED) {
      this.from[k] = -this.from[k];
      this.target[k] = -this.target[k];
      this.pose[k] = -this.pose[k];
      const imp = this.impulses[k];
      imp.x = -imp.x; imp.v = -imp.v;
      if (this.follow?.[k]) { this.follow[k].x = -this.follow[k].x; this.follow[k].v = -this.follow[k].v; }
    }
  }

  get progress() {
    return clamp(this.time / this.duration, 0, 1);
  }

  get finished() {
    return !this.clip.wraps && this.time >= this.duration;
  }

  /**
   * @param {number} phase  avancement des cycles (en tours), fourni par la locomotion
   * @param {object} [additive] décalages ajoutés avant l'inertie, ex. { lean: 0.1 }
   */
  update(dt, phase, additive) {
    this.time += dt * this.speed;
    this.blendT += dt;

    // 1. Échantillonnage du clip (ou du mélange de deux cycles).
    const tOf = (c) => (c.cycle ? mod(phase, 1) : c.loop ? mod(this.time / this.duration, 1) : this.progress);
    sample(this.clip, tOf(this.clip), this.sampled);
    if (this.clipB) {
      sample(this.clipB, tOf(this.clipB), this.sampledB);
      lerpPose(this.sampled, this.sampledB, clamp(this.mix, 0, 1), this.sampled);
    }

    // 2. Fondu enchaîné depuis la pose précédente.
    if (this.blendT < this.blendDur) {
      lerpPose(this.from, this.sampled, smoothstep(this.blendT / this.blendDur), this.target);
    } else {
      copyPose(this.sampled, this.target);
    }
    if (additive) for (const k in additive) this.target[k] += additive[k];

    // 3. Inertie : chaque clé suit la cible avec un ressort amorti.
    if (!this.follow) {
      this.follow = {};
      for (const k of POSE_KEYS) this.follow[k] = { x: this.target[k], v: 0 };
    }
    const custom = this.character.follow;
    for (const k of POSE_KEYS) {
      const params = custom?.[k] ?? FOLLOW[k];
      const s = this.follow[k];
      if (!params || dt === 0) {
        s.x = this.target[k];
      } else {
        // Intégration implicite : stable quelle que soit la raideur du ressort.
        const w = 2 * Math.PI * params[0];
        s.v = (s.v + w * w * (this.target[k] - s.x) * dt) / (1 + 2 * params[1] * w * dt + w * w * dt * dt);
        s.x += s.v * dt;
      }
      this.pose[k] = s.x;
    }

    // 4. Impulsions réactives (amorties).
    for (const k of POSE_KEYS) {
      const s = this.impulses[k];
      if (s.x === 0 && s.v === 0) continue;
      s.v += (-IMPULSE_K * s.x - IMPULSE_D * s.v) * dt;
      s.x += s.v * dt;
      if (Math.abs(s.x) < 1e-4 && Math.abs(s.v) < 1e-3) s.x = s.v = 0;
      this.pose[k] += s.x;
    }
    return this.pose;
  }
}
