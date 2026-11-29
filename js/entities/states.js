/**
 * Machine à états du combattant. Chaque état est un petit objet :
 *
 *  enter(f, data)     à l'entrée (lance l'animation, applique une impulsion…)
 *  update(f, dt)      à chaque pas : lit f.input, change d'état si besoin
 *  land(f, impact)    au contact du sol (impact = vitesse verticale)
 *  exit(f)            à la sortie
 *  actionable         l'IA peut donner des ordres dans cet état
 *  invuln             ne peut pas être touché (bool ou fonction)
 *
 * Ajouter un comportement = ajouter un état ici, sans toucher au reste.
 */
import { CONFIG } from '../config.js';
import { wrapAngle } from '../core/math.js';

const F = CONFIG.fighter;

/** Actions possibles depuis un état « au sol, libre ». */
function groundActions(f) {
  const i = f.input;
  if (i.attack && f.tryAttack(i.attack)) return true;
  if (i.jump) { i.jump = false; f.change('jumpsquat'); return true; }
  if (i.dash) { i.dash = false; f.change('dash'); return true; }
  if (i.block) { f.change('block'); return true; }
  return false;
}

const airClip = (f) => (f.vy < -220 ? 'jump_rise' : f.vy < 160 ? 'jump_apex' : 'fall');

export const STATES = {
  // ---- Locomotion ---------------------------------------------------------
  idle: {
    actionable: true,
    enter(f) { f.anim.play(f.cheering ? 'victory' : 'idle', { blend: 0.14 }); },
    update(f, dt) {
      f.friction(dt, F.groundFriction);
      f.turnToInput();
      if (groundActions(f)) return;
      if (Math.abs(f.input.move) > 0.1) return f.change('move');
      if (f.cheering) f.anim.play('victory');
    },
  },

  move: {
    actionable: true,
    enter(f) { f.anim.play(f.input.run ? 'run' : 'walk', { blend: 0.12 }); },
    update(f, dt) {
      const i = f.input;
      if (groundActions(f)) return;
      const dir = Math.sign(i.move);
      const fast = Math.abs(f.vx) > f.stats.runSpeed * F.skidThreshold;
      // Arrêt ou demi-tour en pleine course : dérapage.
      if (!dir || (i.run && dir !== f.facing && fast)) return f.change(fast ? 'skid' : 'idle');

      if (i.run) f.facing = dir;
      else f.turnToInput();
      const run = i.run && dir === f.facing;
      const target = dir * Math.abs(i.move) * (run ? f.stats.runSpeed : f.stats.walkSpeed);
      f.accelerate(target, F.groundAccel, dt);
      f.anim.play(run ? 'run' : 'walk', { blend: 0.18 });
      f.advancePhase(dt, run ? F.runStride : F.walkStride, run);
    },
  },

  skid: {
    enter(f) {
      f.anim.play('skid', { restart: true });
      f.anim.impulse('lean', -3);
      f.fx.dust(f.x + f.facing * 10, f.y, 7, -f.facing, 1.2);
    },
    update(f, dt) {
      f.friction(dt, F.skidFriction);
      if (Math.floor(f.stateTime * 25) !== Math.floor((f.stateTime - dt) * 25)) {
        f.fx.dust(f.x + f.facing * 10, f.y, 1, -f.facing, 0.8);
      }
      if (f.stateTime > 0.12 && f.input.jump) { f.input.jump = false; return f.change('jumpsquat'); }
      if (f.stateTime > 0.12 && f.input.attack && f.tryAttack(f.input.attack)) return;
      if (Math.abs(f.vx) < 30 || f.stateTime > 0.42) {
        f.turnToInput();
        f.change('idle');
      }
    },
  },

  dash: {
    invuln: (f) => f.stateTime < 0.12,
    enter(f) {
      f.vx = -f.facing * F.dashSpeed;
      f.vy = -F.dashHop;
      f.onGround = false;
      f.anim.play('dash_back', { restart: true });
      f.fx.dust(f.x, f.y, 4, f.facing);
    },
    update() {},
    land(f) { f.change('land'); },
  },

  // ---- Saut ---------------------------------------------------------------
  jumpsquat: {
    enter(f) { f.anim.play('jump_squat', { restart: true }); },
    update(f, dt) {
      f.friction(dt, 4);
      if (f.stateTime < F.jumpSquatTime) return;
      f.vy = -f.stats.jumpPower;
      f.vx += f.input.move * f.stats.airSpeed * 0.5;
      f.onGround = false;
      f.fx.dust(f.x, f.y, 6, 0);
      f.change('air');
    },
  },

  air: {
    enter(f) { f.anim.play(airClip(f), { blend: 0.06 }); },
    update(f, dt) {
      const i = f.input;
      if (i.attack && f.tryAttack(i.attack)) return;
      // Contrôle en l'air : on peut freiner/infléchir, mais pas dépasser l'élan d'une course.
      if (i.move) {
        const target = i.move * f.stats.airSpeed;
        if (Math.sign(target) !== Math.sign(f.vx) || Math.abs(f.vx) < Math.abs(target)) {
          f.accelerate(target, F.airAccel, dt);
        }
      }
      f.anim.play(airClip(f));
    },
    land(f, impact) { f.change('land', { hard: impact > F.hardLandSpeed }); },
  },

  land: {
    enter(f, { hard = false }) {
      f.anim.play(hard ? 'land_hard' : 'land', { restart: true });
      f.anim.impulse('lean', hard ? 7 : 3);
      f.fx.dust(f.x, f.y, hard ? 12 : 5, 0, hard ? 1.4 : 1);
      if (hard) f.fx.addShake(2);
    },
    update(f, dt) {
      f.friction(dt, F.groundFriction);
      const dur = f.anim.duration;
      if (!f.stateData.hard && f.stateTime > dur * 0.4 && groundActions(f)) return;
      if (f.stateTime >= dur) f.change(Math.abs(f.input.move) > 0.1 ? 'move' : 'idle');
    },
  },

  // ---- Attaque ------------------------------------------------------------
  attack: {
    enter(f, { move, chain }) {
      f.attack = { move, time: 0, hasHit: false, lunged: false };
      f.input.attack = null;
      f.anim.play(move.clipId, { restart: true, blend: chain ? 0.03 : move.blend, duration: move.duration });
    },
    update(f, dt) {
      const a = f.attack;
      const m = a.move;
      a.time += dt;
      const p = a.time / m.duration;

      if (m.lunge && !a.lunged && p >= m.lunge.at) {
        a.lunged = true;
        // Garde l'élan d'une course : attaque en courant.
        f.vx = f.facing * Math.max(m.lunge.speed, f.vx * f.facing);
      }
      if (f.onGround) f.friction(dt, F.attackFriction);

      if (a.hasHit && p >= m.cancel && f.input.attack && f.tryAttack(f.input.attack, true)) return;
      if (p >= 1) f.change(f.onGround ? 'idle' : 'air');
    },
    land(f, impact) {
      if (f.attack.move.air) f.change('land', { hard: impact > F.hardLandSpeed });
    },
    exit(f) { f.attack = null; },
  },

  // ---- Défense ------------------------------------------------------------
  block: {
    actionable: true,
    enter(f) { f.anim.play('block', { blend: 0.05 }); },
    update(f, dt) {
      f.friction(dt, F.groundFriction);
      f.turnToInput();
      if (f.stateTime > 0.1 && !f.input.block && !groundActions(f)) f.change('idle');
    },
  },

  blockstun: {
    enter(f) {
      f.anim.play('block_hit', { restart: true });
      f.anim.impulse('lean', -5);
    },
    update(f, dt) {
      f.friction(dt, 5);
      if (f.stateTime >= f.stateData.time) f.change(f.input.block ? 'block' : 'idle');
    },
  },

  guardbreak: {
    enter(f) {
      f.anim.play('guard_break', { restart: true, duration: 0.9 });
      f.anim.impulse('head', -10);
    },
    update(f, dt) {
      f.friction(dt, 6);
      if (f.stateTime >= 0.9) {
        f.guard = f.maxGuard * 0.5;
        f.change('idle');
      }
    },
  },

  // ---- Coups encaissés ----------------------------------------------------
  hurt: {
    enter(f, { time, height }) {
      const low = height === 'low';
      f.anim.play(low ? 'hurt_low' : 'hurt_high', { restart: true, duration: Math.max(time, 0.2) });
      f.anim.impulse(low ? 'lean' : 'head', low ? 5 : -12);
    },
    update(f, dt) {
      f.friction(dt, 7);
      if (f.stateTime >= f.stateData.time) f.change('idle');
    },
  },

  hurtair: {
    enter(f) {
      f.anim.play('hurt_air', { restart: true });
      f.anim.impulse('head', -10);
    },
    update() {},
    land(f) { f.change('land', { hard: true }); },
  },

  launched: {
    enter(f, { spinRate }) {
      f.spinRate = spinRate;
      f.anim.play('tumble', { blend: 0.05 });
    },
    update(f, dt) {
      f.spin += f.spinRate * dt;
      f.spinRate *= Math.exp(-0.6 * dt);
    },
    land(f, impact) {
      // Premier contact violent : rebond.
      if (impact > 420 && !f.stateData.bounced) {
        f.stateData.bounced = true;
        f.vy = -impact * 0.38;
        f.vx *= 0.6;
        f.spinRate *= 0.6;
        f.onGround = false;
        f.fx.dust(f.x, f.y, 10, 0, 1.3);
        f.fx.addShake(3);
        return;
      }
      f.change('knockdown');
    },
  },

  knockdown: {
    invuln: true,
    enter(f) {
      // On retombe du côté le plus proche de la rotation actuelle (dos ou ventre).
      f.spin = wrapAngle(f.spin);
      f.spinRate = 0;
      f.lieSide = f.spin <= 0 ? 'back' : 'front';
      f.anim.play(`knockdown_${f.lieSide}`, { restart: true });
      f.fx.dust(f.x, f.y, 9, 0, 1.3);
      f.fx.addShake(3);
    },
    update(f, dt) {
      f.spin *= Math.exp(-14 * dt);
      f.friction(dt, 6);
      if (f.stateTime >= F.knockdownTime) f.change('getup');
    },
  },

  getup: {
    invuln: true,
    enter(f) { f.anim.play(`getup_${f.lieSide}`, { restart: true, duration: F.getupTime }); },
    update(f, dt) {
      f.spin *= Math.exp(-14 * dt);
      f.friction(dt, F.groundFriction);
      if (f.stateTime >= F.getupTime) {
        f.spin = 0;
        f.change('idle');
      }
    },
  },

  // ---- Contrôlé de l'extérieur --------------------------------------------
  held: {
    invuln: true,
    enter(f) { f.anim.play('held'); },
    update() {},
  },

  dead: {
    invuln: true,
    update() {},
  },
};
