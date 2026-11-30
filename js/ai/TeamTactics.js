/**
 * Stratégie d'équipe : coordonne les IA d'une même couleur.
 *
 * Toutes les ~0,3 s :
 *  - MODE selon le rapport de forces (vie + effectif) :
 *      press     en supériorité : pression maximale, jusqu'à 3 sur une cible
 *      balanced  équilibre : jeu de distance, 2 par cible
 *      defend    en infériorité : on se regroupe, on punit, les blessés reculent
 *  - SECOURS : un allié saisi ? Le plus proche va frapper celui qui le tient.
 *  - CIBLES : on concentre les coups sur les ennemis affaiblis, isolés ou ouverts,
 *    en limitant le nombre d'attaquants par cible.
 *  - CÔTÉS : le 2e attaquant d'une cible passe de l'autre côté → prise en sandwich
 *    (impossible de bloquer des deux côtés à la fois).
 *  - RÔLES : en défense, un combattant très blessé se replie derrière ses alliés.
 */
const INTERVAL = 0.3;

const hp = (f) => f.health / f.maxHealth;
const OPEN = new Set(['knockdown', 'getup', 'hurt', 'guardbreak', 'land', 'launched', 'grabbed', 'exhausted', 'rest']);

export class TeamTactics {
  constructor(teamId) {
    this.teamId = teamId;
    this.timer = Math.random() * INTERVAL;
    this.mode = 'balanced';
  }

  update(dt, world, brains) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = INTERVAL;

    const allies = world.fighters.filter((f) => f.alive && f.team.id === this.teamId);
    const enemies = world.fighters.filter((f) => f.alive && f.team.id !== this.teamId);
    if (!allies.length || !enemies.length) return;

    this.mode = this.#chooseMode(allies, enemies);
    const maxPerTarget = this.mode === 'press' ? 3 : 2;
    const assigned = new Map(); // allié → { target, role }
    const load = new Map(); // ennemi → nombre d'attaquants

    // 1. Secours des alliés saisis.
    for (const victim of allies) {
      const grabber = victim.state === 'grabbed' ? victim.grabber : null;
      if (!grabber?.alive) continue;
      const helper = this.#closest(allies.filter((a) => a !== victim && !assigned.has(a) && a.state !== 'grabbed'), grabber);
      if (!helper) continue;
      assigned.set(helper, { target: grabber, role: 'rescue' });
      load.set(grabber, (load.get(grabber) ?? 0) + 1);
    }

    // 2. Répartition des cibles (gloutonne : chacun prend la meilleure cible restante).
    const free = allies.filter((a) => !assigned.has(a));
    free.sort((a, b) => this.#nearestDist(a, enemies) - this.#nearestDist(b, enemies));
    for (const ally of free) {
      const teamwork = ally.character.ai.teamwork;
      let best = null;
      let bestScore = -Infinity;
      for (const e of enemies) {
        if ((load.get(e) ?? 0) >= maxPerTarget) continue;
        // Une cible sur un autre étage coûte plus cher à rejoindre.
        const reach = Math.abs(e.x - ally.x) + Math.abs(e.y - ally.y) * 1.5;
        const score = this.#value(e, world) * teamwork - reach / 160;
        if (score > bestScore) { bestScore = score; best = e; }
      }
      best ??= this.#closest(enemies, ally);
      // Blessé en défense, ou épuisé : on se replie pendant que les autres couvrent.
      const retreat = allies.length > 1 && ((this.mode === 'defend' && hp(ally) < 0.25) || ally.tired);
      assigned.set(ally, { target: best, role: retreat ? 'retreat' : 'fight' });
      load.set(best, (load.get(best) ?? 0) + 1);
    }

    // 3. Côtés : alternance autour de chaque cible pour la prendre en tenaille.
    const byTarget = new Map();
    for (const [ally, a] of assigned) {
      if (!byTarget.has(a.target)) byTarget.set(a.target, []);
      byTarget.get(a.target).push(ally);
    }
    for (const [target, group] of byTarget) {
      group.sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x));
      const firstSide = Math.sign(group[0].x - target.x) || 1;
      group.forEach((ally, n) => {
        const a = assigned.get(ally);
        brains.get(ally).orders = {
          target,
          // Prise en sandwich seulement au même étage.
          side: group.length > 1 && Math.abs(ally.y - target.y) < 30 ? (n % 2 === 0 ? firstSide : -firstSide) : 0,
          mode: this.mode,
          role: a.role,
        };
      });
    }
  }

  #chooseMode(allies, enemies) {
    const strength = (list) => list.reduce((s, f) => s + 0.5 + hp(f), 0);
    const ratio = strength(allies) / strength(enemies);
    return ratio > 1.35 ? 'press' : ratio < 0.75 ? 'defend' : 'balanced';
  }

  /** Intérêt d'une cible : blessée, isolée de ses alliés, ou en position ouverte. */
  #value(e, world) {
    const mates = world.fighters.filter((o) => o !== e && o.alive && o.team === e.team);
    const isolation = mates.length ? Math.min(1.5, Math.min(...mates.map((o) => Math.abs(o.x - e.x))) / 150) : 1.5;
    return (1 - hp(e)) * 2 + isolation + (OPEN.has(e.state) ? 0.8 : 0) + (e.tired ? 0.7 : 0);
  }

  #closest(list, to) {
    let best = null;
    for (const f of list) if (!best || Math.abs(f.x - to.x) < Math.abs(best.x - to.x)) best = f;
    return best;
  }

  #nearestDist(f, list) {
    return Math.min(...list.map((e) => Math.abs(e.x - f.x)));
  }
}
