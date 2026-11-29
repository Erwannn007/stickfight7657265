/**
 * Lecteur d'animation d'un combattant.
 *
 *  - joue des clips (noms logiques traduits par le personnage : 'run' → 'run_ninja')
 *  - fondu enchaîné depuis la pose courante à chaque changement (aucune coupure)
 *  - couche « secondaire » à ressorts (tête qui part en arrière, buste qui s'écrase…)
 *
 * Les clips sont compilés une fois par personnage (poses résolues et complètes).
 */
import { mod, smoothstep, clamp } from '../core/math.js';
import { POSES, CLIPS } from './library.js';
import { POSE_KEYS, fillPose, copyPose, lerpPose, catmullPose, createPose } from './pose.js';

const compiled = new Map();

function resolvePose(ref, character, base) {
  if (typeof ref !== 'string') return fillPose(ref, base);
  const name = character.poses[ref] ?? ref;
  const pose = POSES[name];
  if (!pose) throw new Error(`[anim] pose inconnue : ${name}`);
  return fillPose(pose, base);
}

/** Compile un clip pour un personnage (résultat mis en cache). */
export function compileClip(clipId, character) {
  const cacheKey = `${character.id}|${clipId}`;
  let c = compiled.get(cacheKey);
  if (c) return c;

  const clip = CLIPS[clipId];
  if (!clip) throw new Error(`[anim] clip inconnu : ${clipId}`);
  const guard = fillPose(POSES[character.poses.guard]);
  const keys = clip.keys.map(([t, ref, over]) => {
    const p = resolvePose(ref, character, guard);
    return [t, over ? fillPose(over, p) : p];
  });
  const wraps = clip.loop || clip.cycle;
  if (wraps && keys[keys.length - 1][0] < 1) keys.push([1, keys[0][1]]);

  c = { ...clip, keys, wraps };
  compiled.set(cacheKey, c);
  return c;
}

function sample(clip, t, out) {
  const { keys } = clip;
  if (t <= keys[0][0]) return copyPose(keys[0][1], out);
  const last = keys.length - 1;
  if (t >= keys[last][0]) return copyPose(keys[last][1], out);

  let i = 1;
  while (keys[i][0] < t) i++;
  const [t0, p1] = keys[i - 1];
  const [t1, p2] = keys[i];
  const u = (t - t0) / (t1 - t0);

  if (clip.interp === 'catmull') {
    // Pour un clip bouclé, la première et la dernière clé sont identiques : on les saute.
    const prev = i - 2 >= 0 ? keys[i - 2][1] : clip.wraps ? keys[last - 1][1] : p1;
    const next = i + 1 <= last ? keys[i + 1][1] : clip.wraps ? keys[1][1] : p2;
    return catmullPose(prev, p1, p2, next, u, out);
  }
  return lerpPose(p1, p2, clip.interp === 'linear' ? u : smoothstep(u), out);
}

// Ressorts de la couche secondaire.
const SPRING_K = 260;
const SPRING_D = 18;

export class Animator {
  constructor(character) {
    this.character = character;
    this.name = null;
    this.clip = null;
    this.time = 0;
    this.duration = 1;
    this.speed = 1;
    this.phase = 0;
    this.from = createPose();
    this.blendDur = 0;
    this.blendT = 0;
    this.sampled = createPose();
    this.pose = createPose();
    this.springs = Object.fromEntries(POSE_KEYS.map((k) => [k, { x: 0, v: 0 }]));
  }

  /**
   * @param {string} name nom logique ou id de clip
   * @param {{blend?:number, duration?:number, speed?:number, restart?:boolean}} opts
   */
  play(name, { blend, duration, speed = 1, restart = false } = {}) {
    const clipId = this.character.clips[name] ?? name;
    this.speed = speed;
    if (!restart && this.clip?.id === clipId) return;

    copyPose(this.pose, this.from);
    this.clip = compileClip(clipId, this.character);
    this.name = name;
    this.time = 0;
    this.duration = duration ?? this.clip.duration;
    this.blendDur = blend ?? this.clip.blend ?? 0.08;
    this.blendT = 0;
  }

  /** Impulsion sur la couche secondaire, ex. impulse('head', -8). */
  impulse(key, velocity) {
    this.springs[key].v += velocity;
  }

  get progress() {
    return clamp(this.time / this.duration, 0, 1);
  }

  get finished() {
    return !this.clip.wraps && this.time >= this.duration;
  }

  /** @param {number} phase avancement des cycles (en tours), fourni par la locomotion */
  update(dt, phase) {
    this.time += dt * this.speed;
    this.blendT += dt;
    this.phase = phase;

    const c = this.clip;
    const t = c.cycle ? mod(phase, 1) : c.loop ? mod(this.time / this.duration, 1) : this.progress;
    sample(c, t, this.sampled);

    if (this.blendT < this.blendDur) {
      lerpPose(this.from, this.sampled, smoothstep(this.blendT / this.blendDur), this.pose);
    } else {
      copyPose(this.sampled, this.pose);
    }

    for (const k of POSE_KEYS) {
      const s = this.springs[k];
      if (s.x === 0 && s.v === 0) continue;
      s.v += (-SPRING_K * s.x - SPRING_D * s.v) * dt;
      s.x += s.v * dt;
      if (Math.abs(s.x) < 1e-4 && Math.abs(s.v) < 1e-3) s.x = s.v = 0;
      this.pose[k] += s.x;
    }
    return this.pose;
  }
}
