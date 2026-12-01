/**
 * Bruitages, entièrement synthétisés (Web Audio) : aucun fichier à télécharger,
 * fonctionne hors-ligne. Chaque son est une petite recette d'oscillateurs et de
 * bruit filtré (coups, lames, techniques, territoires…).
 *
 * Écoute le bus du monde : 'hit', 'ko' et 'sfx' ({ name, x }) — la simulation
 * reste indépendante du son. Spatialisation simple : panoramique selon la
 * position à l'écran. Limiteur : chaque son a un intervalle minimal, et le
 * nombre de voix simultanées est plafonné.
 *
 * iOS n'autorise le son qu'après un geste : `unlock()` au premier toucher.
 */

const MAX_VOICES = 28;

/** Petit fichier WAV muet (0,1 s), joué par un élément <audio> pour réveiller la session audio d'iOS. */
const SILENT_WAV = (() => {
  const n = 2205;
  const bytes = new Uint8Array(44 + n);
  const view = new DataView(bytes.buffer);
  const str = (o, t) => [...t].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); view.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 22050, true); view.setUint32(28, 22050, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true);
  str(36, 'data'); view.setUint32(40, n, true);
  bytes.fill(128, 44);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `data:audio/wav;base64,${btoa(bin)}`;
})();

/** Intervalle minimal entre deux occurrences d'un même son (s). */
const GAP = {
  slice: 0.06, shutter: 0.03, swing: 0.035, tick: 0.08, punch: 0.02, land: 0.06, jump: 0.05,
  block: 0.03, infinity: 0.05, sizzle: 0.3, wheel: 0.08, thud: 0.06,
};

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.last = new Map();
    this.voices = 0;
    this.pan = () => 0; // x du monde → -1..1 (fourni par le jeu)
  }

  /**
   * Crée / réveille le contexte audio (à appeler dans un geste de l'utilisateur).
   * iOS : le Web Audio est coupé par le bouton silencieux, sauf si la session
   * audio passe en « lecture » — d'où audioSession (iOS 17+) et, pour les
   * versions plus anciennes, un court son HTML muet joué dans le geste.
   */
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* non pris en charge */ }
    if (!this.htmlUnlocked && typeof Audio !== 'undefined') {
      this.htmlUnlocked = true;
      const a = new Audio(SILENT_WAV);
      a.setAttribute('playsinline', '');
      a.play().catch(() => { this.htmlUnlocked = false; });
    }
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = (this.ctx = new AC());
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(comp).connect(ctx.destination);
      const len = ctx.sampleRate;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    const ctx = this.ctx;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    // Un échantillon muet joué dans le geste : débloque la sortie sur les vieux iOS.
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.8, this.ctx.currentTime, 0.02);
  }

  /** Branche les sons sur les événements du monde. */
  attach(bus) {
    bus.on('hit', (e) => this.#onHit(e));
    bus.on('ko', ({ fighter }) => this.play('ko', fighter.x));
    bus.on('sfx', ({ name, x, ...opts }) => this.play(name, x, opts));
  }

  #onHit({ attacker, target, move, result }) {
    const x = target?.x ?? attacker?.x;
    if (result === 'infinity') return this.play('infinity', x);
    if (result === 'clash') return this.play('clash', x);
    if (result === 'grab') return this.play('grab', x);
    if (result === 'block') return this.play('block', x);
    if (result === 'guardbreak') return this.play('guardbreak', x);
    if (!move) return;
    if (move.blackFlash) return this.play('blackflash', x);
    if (move.id === 'shrine' || move.id === 'kai') return this.play('slice', x);
    if (move.quiet) return this.play('tick', x);
    if (move.weapon) return this.play('blade', x, { k: Math.min(1.4, move.damage / 12) });
    this.play('punch', x, { k: Math.min(1.6, (move.damage ?? 6) / 9) });
  }

  /** Joue un son par son nom, à la position x du monde. */
  play(name, x, opts = {}) {
    const ctx = this.ctx;
    const recipe = RECIPES[name];
    if (!ctx || this.muted || !recipe) return;
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {}); // « interrupted » après un appel, une mise en veille…
      return;
    }
    const now = ctx.currentTime;
    const gap = GAP[name] ?? 0.015;
    if (now - (this.last.get(name) ?? -1) < gap || this.voices >= MAX_VOICES) return;
    this.last.set(name, now);
    const out = ctx.createGain();
    let node = out;
    if (ctx.createStereoPanner && x !== undefined) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, this.pan(x))) * 0.7;
      out.connect(p);
      node = p;
    }
    node.connect(this.master);
    this.voices++;
    const dur = recipe(new Voice(ctx, out, this.noiseBuf, now), opts.k ?? 1, opts) ?? 0.5;
    setTimeout(() => { this.voices--; out.disconnect(); }, (dur + 0.2) * 1000);
  }
}

/** Outils de synthèse pour une voix (sons composés). */
class Voice {
  constructor(ctx, out, noise, t) {
    this.ctx = ctx;
    this.out = out;
    this.noiseBuf = noise;
    this.t = t;
  }

  #env(gain, at, vol, attack, dur) {
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  }

  /** Oscillateur dont la fréquence glisse de f0 à f1. */
  tone({ type = 'sine', f0, f1 = f0, at = 0, dur = 0.2, vol = 0.3, attack = 0.004, detune = 0 }) {
    const { ctx } = this;
    const t = this.t + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    this.#env(g, t, vol, attack, dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Bruit filtré, dont la fréquence de coupure glisse de f0 à f1. */
  noise({ filter = 'lowpass', f0 = 1000, f1 = f0, q = 0.8, at = 0, dur = 0.1, vol = 0.3, attack = 0.002 }) {
    const { ctx } = this;
    const t = this.t + at;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    this.#env(g, t, vol, attack, dur);
    src.connect(f).connect(g).connect(this.out);
    src.start(t, Math.random() * 0.8);
    src.stop(t + dur + 0.05);
  }
}

// ---- Recettes : (voix, intensité, options) → durée (s) -------------------------------

const boom = (v, vol = 0.8, dur = 0.6, f = 90) => {
  v.noise({ f0: 1400, f1: 120, dur, vol: vol * 0.7 });
  v.tone({ f0: f, f1: f * 0.35, dur: dur * 1.2, vol });
};

const RECIPES = {
  // ---- Corps à corps --------------------------------------------------------------
  swing(v, k, { weapon }) {
    v.noise({ filter: 'bandpass', f0: weapon ? 900 : 500, f1: weapon ? 3200 : 1400, q: 1.4, dur: 0.13, vol: 0.12 * k, attack: 0.03 });
    return 0.15;
  },
  punch(v, k) {
    v.noise({ f0: 2200, f1: 380, dur: 0.07 + 0.04 * k, vol: 0.45 * k });
    v.tone({ f0: 150, f1: 52, dur: 0.12 + 0.06 * k, vol: 0.55 * k });
    return 0.2;
  },
  blade(v, k) {
    v.noise({ filter: 'highpass', f0: 2500, f1: 6500, dur: 0.12, vol: 0.4 * k });
    v.tone({ type: 'triangle', f0: 2600, f1: 2300, dur: 0.18, vol: 0.06 });
    v.tone({ f0: 140, f1: 60, dur: 0.12, vol: 0.4 * k });
    return 0.22;
  },
  tick(v) {
    v.noise({ filter: 'bandpass', f0: 1800, f1: 900, q: 2, dur: 0.035, vol: 0.12 });
    return 0.05;
  },
  block(v) {
    v.tone({ type: 'square', f0: 950, f1: 700, dur: 0.05, vol: 0.12 });
    v.noise({ filter: 'highpass', f0: 3000, dur: 0.05, vol: 0.2 });
    return 0.08;
  },
  guardbreak(v) {
    RECIPES.block(v);
    v.tone({ type: 'sawtooth', f0: 320, f1: 110, dur: 0.3, vol: 0.18 });
    return 0.35;
  },
  clash(v) {
    for (const [f, vol] of [[1850, 0.12], [2690, 0.09], [3720, 0.06]]) v.tone({ type: 'triangle', f0: f, f1: f * 0.98, dur: 0.6, vol });
    v.noise({ filter: 'highpass', f0: 4000, dur: 0.06, vol: 0.3 });
    return 0.65;
  },
  grab(v) {
    v.noise({ f0: 900, f1: 300, dur: 0.07, vol: 0.25 });
    return 0.1;
  },
  ko(v) {
    boom(v, 0.9, 0.55, 95);
    v.tone({ f0: 70, f1: 28, dur: 0.8, vol: 0.4, at: 0.03 });
    return 0.9;
  },
  thud(v) {
    v.noise({ f0: 600, f1: 150, dur: 0.12, vol: 0.3 });
    v.tone({ f0: 85, f1: 45, dur: 0.14, vol: 0.35 });
    return 0.16;
  },
  heavy(v) {
    boom(v, 0.7, 0.35, 80);
    return 0.45;
  },
  jump(v) {
    v.noise({ filter: 'bandpass', f0: 500, f1: 1300, q: 1, dur: 0.07, vol: 0.08 });
    return 0.1;
  },
  land(v, k, { hard }) {
    v.noise({ f0: hard ? 700 : 450, f1: 120, dur: hard ? 0.14 : 0.07, vol: hard ? 0.3 : 0.1 });
    if (hard) v.tone({ f0: 90, f1: 45, dur: 0.15, vol: 0.3 });
    return 0.18;
  },
  ringout(v) {
    v.noise({ filter: 'bandpass', f0: 300, f1: 3500, q: 1.2, dur: 0.5, vol: 0.4, attack: 0.05 });
    v.tone({ f0: 180, f1: 900, dur: 0.5, vol: 0.2, attack: 0.05 });
    return 0.6;
  },
  sizzle(v) {
    v.noise({ filter: 'highpass', f0: 3500, f1: 5000, dur: 0.6, vol: 0.18 });
    return 0.65;
  },
  shock(v) {
    boom(v, 0.8, 0.5, 70);
    return 0.6;
  },
  break(v) {
    for (let i = 0; i < 5; i++) {
      const f = 2800 + Math.random() * 3200;
      v.tone({ type: 'triangle', f0: f, f1: f * 0.9, at: i * 0.018, dur: 0.18, vol: 0.06 });
    }
    v.noise({ filter: 'highpass', f0: 3000, dur: 0.12, vol: 0.3 });
    return 0.3;
  },
  pickup(v) {
    v.tone({ type: 'triangle', f0: 880, f1: 1500, dur: 0.1, vol: 0.12 });
    return 0.12;
  },

  // ---- Exorcistes -------------------------------------------------------------------
  infinity(v) {
    v.tone({ f0: 1320, dur: 0.5, vol: 0.08, attack: 0.01 });
    v.tone({ f0: 1980, dur: 0.6, vol: 0.05, attack: 0.02 });
    v.noise({ filter: 'bandpass', f0: 6000, f1: 3000, q: 4, dur: 0.2, vol: 0.06 });
    return 0.65;
  },
  blackflash(v) {
    v.noise({ filter: 'bandpass', f0: 2500, f1: 1200, q: 0.7, dur: 0.05, vol: 0.9 });
    v.tone({ type: 'sawtooth', f0: 75, f1: 32, dur: 0.5, vol: 0.4 });
    v.tone({ f0: 160, f1: 45, dur: 0.3, vol: 0.6 });
    v.noise({ filter: 'highpass', f0: 5000, at: 0.04, dur: 0.25, vol: 0.2 });
    return 0.6;
  },
  blink(v) {
    v.tone({ f0: 1400, f1: 300, dur: 0.09, vol: 0.12 });
    v.noise({ filter: 'highpass', f0: 4000, dur: 0.05, vol: 0.1 });
    return 0.12;
  },
  'cast:blue'(v) {
    v.tone({ f0: 300, f1: 520, dur: 0.3, vol: 0.08, attack: 0.1 });
    return 0.35;
  },
  'fire:blue'(v) {
    // Aspiration : un souffle qui se referme vers le grave.
    v.noise({ filter: 'bandpass', f0: 3200, f1: 250, q: 2, dur: 1.4, vol: 0.28, attack: 0.08 });
    v.tone({ f0: 240, f1: 110, dur: 1.5, vol: 0.2, attack: 0.1 });
    v.tone({ f0: 243, f1: 112, dur: 1.5, vol: 0.12, attack: 0.1 });
    return 1.6;
  },
  implode(v) {
    v.tone({ f0: 140, f1: 700, dur: 0.15, vol: 0.25 });
    v.noise({ f0: 3000, f1: 400, dur: 0.15, vol: 0.2 });
    return 0.2;
  },
  'cast:red'(v) {
    v.tone({ type: 'sawtooth', f0: 180, f1: 900, dur: 0.3, vol: 0.06, attack: 0.15 });
    return 0.32;
  },
  'fire:red'(v) {
    v.noise({ filter: 'bandpass', f0: 1800, f1: 900, q: 1.5, dur: 0.12, vol: 0.5 });
    v.tone({ type: 'square', f0: 700, f1: 120, dur: 0.14, vol: 0.12 });
    return 0.18;
  },
  explosion_red(v) {
    boom(v, 0.85, 0.45, 120);
    v.noise({ filter: 'highpass', f0: 2500, dur: 0.15, vol: 0.3 });
    return 0.6;
  },
  'cast:purple'(v) {
    // Bleu et Rouge qui vibrent, puis se rejoignent.
    v.tone({ f0: 220, f1: 330, dur: 1.0, vol: 0.12, attack: 0.3 });
    v.tone({ type: 'sawtooth', f0: 330, f1: 330, dur: 1.0, vol: 0.04, attack: 0.3 });
    v.tone({ f0: 660, f1: 440, at: 0.85, dur: 0.25, vol: 0.12 });
    return 1.15;
  },
  'fire:purple'(v) {
    v.noise({ f0: 1500, f1: 80, dur: 1.8, vol: 1, attack: 0.01 });
    v.tone({ f0: 75, f1: 24, dur: 1.8, vol: 0.9 });
    v.tone({ type: 'sawtooth', f0: 110, f1: 55, dur: 1.2, vol: 0.15 });
    v.noise({ filter: 'highpass', f0: 3000, f1: 8000, dur: 0.3, vol: 0.4 });
    return 1.9;
  },
  domain(v, k, { kind }) {
    // Gong grave, puis la couleur du territoire.
    for (const [f, vol] of [[55, 0.5], [82.5, 0.35], [110, 0.3], [165, 0.15]]) v.tone({ f0: f, f1: f * 0.98, dur: 3, vol, attack: 0.01 });
    v.noise({ f0: 300, f1: 100, dur: 1.5, vol: 0.4, attack: 0.3 });
    if (kind === 'void') {
      for (const [f, at] of [[1760, 0.2], [2637, 0.45], [3520, 0.7]]) v.tone({ f0: f, dur: 2.2, vol: 0.05, at, attack: 0.3 });
    } else {
      v.tone({ type: 'sawtooth', f0: 49, f1: 46, dur: 2.5, vol: 0.12, attack: 0.4 });
      v.tone({ type: 'sawtooth', f0: 52, f1: 49, dur: 2.5, vol: 0.12, attack: 0.4 });
    }
    return 3.1;
  },
  glass(v) {
    for (let i = 0; i < 9; i++) {
      const f = 2500 + Math.random() * 4500;
      v.tone({ type: 'triangle', f0: f, f1: f * 0.95, at: i * 0.025, dur: 0.4, vol: 0.06 });
    }
    v.noise({ filter: 'highpass', f0: 2500, dur: 0.35, vol: 0.4 });
    return 0.6;
  },
  rct(v) {
    [880, 1109, 1319, 1760].forEach((f, i) => v.tone({ f0: f, dur: 0.6, vol: 0.06, at: i * 0.08, attack: 0.05 }));
    return 0.9;
  },
  slice(v) {
    v.noise({ filter: 'highpass', f0: 4500, f1: 7500, dur: 0.05, vol: 0.22 });
    v.tone({ f0: 3200, f1: 1800, dur: 0.05, vol: 0.04 });
    return 0.07;
  },
  'fire:dismantle'(v) {
    [0, 0.05, 0.1].forEach((at) => v.noise({ filter: 'highpass', f0: 3000, f1: 8000, at, dur: 0.08, vol: 0.3 }));
    v.tone({ f0: 3000, f1: 1500, dur: 0.12, vol: 0.05 });
    return 0.25;
  },
  'cast:fuga'(v) {
    v.noise({ filter: 'bandpass', f0: 500, f1: 1200, q: 0.8, dur: 0.8, vol: 0.25, attack: 0.2 });
    return 0.85;
  },
  'fire:fuga'(v) {
    v.noise({ filter: 'bandpass', f0: 600, f1: 2500, q: 1, dur: 0.25, vol: 0.4 });
    return 0.3;
  },
  explosion_fire(v) {
    boom(v, 1, 0.9, 85);
    v.noise({ filter: 'bandpass', f0: 900, f1: 400, q: 0.6, at: 0.05, dur: 1.2, vol: 0.3 });
    return 1.3;
  },
  'cast:world_slash'(v) {
    v.tone({ f0: 110, f1: 110, dur: 1.2, vol: 0.12, attack: 0.4 });
    v.tone({ type: 'sawtooth', f0: 55, f1: 58, dur: 1.2, vol: 0.06, attack: 0.4 });
    return 1.25;
  },
  'fire:world_slash'(v) {
    v.noise({ filter: 'highpass', f0: 1500, f1: 9000, dur: 0.25, vol: 0.9 });
    v.tone({ f0: 4500, f1: 150, dur: 0.6, vol: 0.12 });
    boom(v, 0.8, 1.0, 60);
    return 1.1;
  },
  wheel(v) {
    v.tone({ type: 'triangle', f0: 420, dur: 0.25, vol: 0.12 });
    v.tone({ type: 'triangle', f0: 637, dur: 0.25, vol: 0.08 });
    return 0.3;
  },
  adapted(v) {
    for (const [f, vol] of [[196, 0.3], [294, 0.2], [392, 0.1]]) v.tone({ type: 'triangle', f0: f, dur: 1.8, vol, attack: 0.01 });
    return 1.9;
  },
  shutter(v) {
    v.noise({ filter: 'highpass', f0: 4000, dur: 0.018, vol: 0.25 });
    v.tone({ type: 'square', f0: 2200, f1: 1800, dur: 0.012, vol: 0.04 });
    return 0.04;
  },
  freeze(v) {
    RECIPES.shutter(v);
    v.noise({ filter: 'highpass', f0: 3500, at: 0.06, dur: 0.02, vol: 0.25 });
    v.tone({ type: 'triangle', f0: 1500, f1: 1450, at: 0.06, dur: 0.25, vol: 0.08 });
    return 0.35;
  },
};
// Lancers sans son propre : un léger frisson d'énergie occulte.
for (const id of ['void', 'shrine', 'rct', 'dismantle']) RECIPES[`cast:${id}`] ??= (v) => { v.tone({ f0: 400, f1: 600, dur: 0.25, vol: 0.05, attack: 0.08 }); return 0.3; };
RECIPES['fire:void'] = (v, k) => RECIPES.domain(v, k, { kind: 'void' });
RECIPES['fire:shrine'] = (v, k) => RECIPES.domain(v, k, { kind: 'shrine' });
RECIPES['fire:rct'] = RECIPES.rct;
RECIPES['fire:blink'] = RECIPES.blink;
RECIPES['fire:frame_rush'] = RECIPES.shutter;
RECIPES['domain_clash'] = (v) => { RECIPES.glass(v); boom(v, 0.9, 1.2, 50); return 1.3; };
