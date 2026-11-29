/**
 * Machine à états du combattant. Chaque état est un petit objet :
 *
 *  enter(f, data)     à l'entrée (lance l'animation, applique une impulsion…)
 *  update(f, dt)      à chaque pas : lit f.input, change d'état si besoin
 *  land(f, impact)    au contact du sol (impact = vitesse verticale)
 *  exit(f, next)      à la sortie (next = état suivant)
 *  actionable         l'IA peut donner des ordres dans cet état
 *  invuln             ne peut pas être touché (bool ou fonction)
 *  plant              pieds ancrés au sol (IK) quand ils touchent le sol
 *  groundOnly         n'existe qu'au sol : si le sol disparaît (rebord), on passe en l'air
 *  edgeStop           s'arrête au bord d'un vide au lieu de glisser dedans
 *  twoHands           une arme à deux mains est tenue des deux mains
 *  leanWithSpeed      le buste se penche avec l'accélération
 *
 * Ajouter un comportement = ajouter un état ici, sans toucher au reste.
 */
import { CONFIG } from '../config.js';
import { THROWS } from '../combat/moves/index.js';
import { wrapAngle, clamp, lerp } from '../core/math.js';

const F = CONFIG.fighter;

/** Actions possibles depuis un état « au sol, libre ». */
function groundActions(f) {
  const i = f.input;
  if (i.attack && f.tryAttack(i.attack)) return true;
  if (i.drop) { i.drop = false; if (f.dropThrough()) return true; }
  if (i.pickup) {
    i.pickup = false;
    const item = !f.weapon && f.world.itemNear(f);
    if (item) { f.change('pickup', { item }); return true; }
  }
  if (i.throwWeapon) { i.throwWeapon = false; if (f.weapon) { f.change('weaponthrow'); return true; } }
  if (i.jump) { i.jump = false; f.change('jumpsquat'); return true; }
  if (i.dash) { i.dash = false; f.change('dash'); return true; }
  if (i.block) { f.change('block'); return true; }
  return false;
}

const airClip = (f) => (f.vy < -220 ? 'jump_rise' : f.vy < 160 ? 'jump_apex' : 'fall');
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Réaction physique des membres à un coup, proportionnelle à sa force. */
function flinch(f, force, { head = -12, lean = -4 } = {}) {
  const a = f.anim;
  a.impulse('head', head * force);
  a.impulse('lean', lean * force);
  a.impulse('aFu', -9 * force);
  a.impulse('aFf', -6 * force);
  a.impulse('aBu', -12 * force);
  a.impulse('aBf', -7 * force);
}

export const STATES = {
  // ---- Locomotion ---------------------------------------------------------
  idle: {
    twoHands: true,
    edgeStop: true,
    actionable: true,
    plant: true,
    groundOnly: true,
    leanWithSpeed: true,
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
    twoHands: true,
    actionable: true,
    leanWithSpeed: true,
    groundOnly: true,
    enter(f) { f.anim.playBlend('walk', 'run', { blend: 0.12 }); },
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

      // Marche → course en continu selon la vitesse, foulée synchronisée.
      const forward = f.vx * f.facing;
      const mix = clamp((forward - f.stats.walkSpeed) / (f.stats.runSpeed - f.stats.walkSpeed), 0, 1);
      f.anim.playBlend('walk', 'run');
      f.anim.mix = mix;
      f.advancePhase(dt, lerp(F.walkStride, F.runStride, mix), mix > 0.6);
    },
  },

  skid: {
    twoHands: true,
    edgeStop: true,
    leanWithSpeed: true,
    groundOnly: true,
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
    twoHands: true,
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
    twoHands: true,
    edgeStop: true,
    plant: true,
    groundOnly: true,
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
    twoHands: true,
    enter(f) { f.anim.play(airClip(f), { blend: 0.06 }); },
    update(f, dt) {
      const i = f.input;
      if (i.attack && f.tryAttack(i.attack)) return;
      if (i.jump) { i.jump = false; f.airJump(); }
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
    twoHands: true,
    edgeStop: true,
    plant: true,
    groundOnly: true,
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
    twoHands: true,
    edgeStop: true,
    plant: true,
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
        // Pas d'élan au bord du vide.
        if (!f.world.terrain.safePath(f.x, f.y, f.facing, 40)) return;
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
    twoHands: true,
    edgeStop: true,
    actionable: true,
    plant: true,
    groundOnly: true,
    enter(f) { f.anim.play('block', { blend: 0.05 }); },
    update(f, dt) {
      f.friction(dt, F.groundFriction);
      f.turnToInput();
      if (f.stateTime > 0.1 && !f.input.block && !groundActions(f)) f.change('idle');
    },
  },

  blockstun: {
    twoHands: true,
    edgeStop: true,
    plant: true,
    groundOnly: true,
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
    edgeStop: true,
    plant: true,
    groundOnly: true,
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
    plant: true,
    groundOnly: true,
    enter(f, { time, height, back = false, force = 1 }) {
      const low = height === 'low';
      // Frappé de dos, au ventre ou au visage : réactions différentes, plusieurs variantes.
      const clip = back ? 'hurt_back' : low ? 'hurt_low' : pickOne(['hurt_high', 'hurt_high_2']);
      f.anim.play(clip, { restart: true, duration: Math.max(time, 0.2) });
      flinch(f, force, back ? { head: 10, lean: 6 } : low ? { head: 6, lean: 6 } : {});
    },
    update(f, dt) {
      f.friction(dt, 7);
      if (f.stateTime >= f.stateData.time) f.change('idle');
    },
  },

  hurtair: {
    enter(f, { force = 1 }) {
      f.anim.play('hurt_air', { restart: true });
      flinch(f, force);
    },
    update() {},
    land(f) { f.change('land', { hard: true }); },
  },

  launched: {
    enter(f, { spinRate, force = 1 }) {
      f.spinRate = spinRate;
      f.anim.play('tumble', { blend: 0.05 });
      flinch(f, force * 1.5);
    },
    update(f, dt) {
      f.spin += f.spinRate * dt;
      f.spinRate *= Math.exp(-0.6 * dt);
      // Rattrapage en l'air : un double saut fait sortir de la vrille.
      if (f.stateTime > F.recoverTime && f.input.jump && f.airJumps > 0) {
        f.input.jump = false;
        f.spinRate = 0;
        f.thrower = null;
        f.change('air');
        f.airJump();
      }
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
    groundOnly: true,
    enter(f) {
      // On retombe du côté le plus proche de la rotation actuelle (dos ou ventre).
      f.spin = wrapAngle(f.spin);
      f.spinRate = 0;
      f.thrower = null;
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
    edgeStop: true,
    invuln: true,
    groundOnly: true,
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

  // ---- Prises et projections ----------------------------------------------
  // Le lanceur tient la victime un instant (le temps qu'elle tente de se dégager),
  // puis joue sa projection. La victime est portée entre ses mains.
  grabbing: {
    edgeStop: true,
    plant: true,
    enter(f, { victim }) {
      f.anim.play('grab_hold');
      f.anim.impulse('lean', -3);
      f.vx *= 0.3;
    },
    update(f, dt) {
      const { victim } = f.stateData;
      if (victim.state !== 'grabbed' || victim.grabber !== f) return f.change('idle');
      f.friction(dt, F.groundFriction);
      f.carry(victim, 0);
      if (f.stateTime < F.grabHold) return;
      const ids = f.moveset.throws;
      const id = ids.includes(f.input.throwId) ? f.input.throwId : pickOne(ids);
      f.input.throwId = null;
      f.change('throwing', { victim, thr: THROWS[id], released: false });
    },
    exit(f, next) { if (next !== 'throwing') f.dropVictim(f.stateData.victim); },
  },

  throwing: {
    edgeStop: true,
    plant: true,
    enter(f, { thr }) { f.anim.play(thr.clipId, { restart: true, duration: thr.duration }); },
    update(f, dt) {
      const d = f.stateData;
      const p = f.stateTime / d.thr.duration;
      f.friction(dt, F.groundFriction);
      if (!d.released) {
        if (d.victim.state !== 'grabbed' || d.victim.grabber !== f) {
          d.released = true;
        } else if (p >= d.thr.release) {
          d.released = true;
          d.victim.thrownBy(f, d.thr);
        } else {
          f.carry(d.victim, d.thr.carrySpin * Math.min(1, p / d.thr.release));
        }
      }
      if (p >= 1) f.change('idle');
    },
    exit(f) { if (!f.stateData.released) f.dropVictim(f.stateData.victim); },
  },

  grabbed: {
    enter(f) {
      f.anim.play('grabbed', { blend: 0.04 });
      f.anim.impulse('head', -8);
      f.attack = null;
    },
    update(f) {
      // Tentative de dégagement au tout début de la prise.
      if (f.input.tech && f.stateTime < F.grabTechWindow && f.grabber?.state === 'grabbing') {
        f.input.tech = false;
        f.breakGrab();
      }
    },
    exit(f) {
      f.spin = 0;
      f.grabber = null;
    },
  },

  grabbreak: {
    edgeStop: true,
    groundOnly: true,
    enter(f, { dir }) {
      f.vx = dir * 240;
      f.anim.play('grab_break', { restart: true });
    },
    update(f, dt) {
      f.friction(dt, 6);
      if (f.stateTime >= 0.35) f.change('idle');
    },
  },

  // ---- Armes ----------------------------------------------------------------
  pickup: {
    edgeStop: true,
    plant: true,
    groundOnly: true,
    enter(f) { f.anim.play('pickup', { restart: true }); },
    update(f, dt) {
      f.friction(dt, F.groundFriction);
      const { item } = f.stateData;
      if (!f.weapon && f.stateTime >= 0.12 && !item.removed && f.world.takeItem(item)) f.equip(item.weapon, item.uses);
      if (f.stateTime >= 0.26) f.change('idle');
    },
  },

  weaponthrow: {
    edgeStop: true,
    plant: true,
    groundOnly: true,
    enter(f) { f.anim.play('weapon_throw', { restart: true }); },
    update(f, dt) {
      f.friction(dt, F.groundFriction);
      if (f.weapon && f.stateTime >= 0.2) f.throwWeapon();
      if (f.stateTime >= 0.4) f.change('idle');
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
