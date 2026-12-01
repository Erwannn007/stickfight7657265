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
 *  - PROTECTION : un allié blessé pris à partie ? Un allié en forme intercepte
 *    l'agresseur (rôle « peel »).
 *  - ARMES : les armes au sol sont réparties entre les alliés désarmés, en
 *    priorité les blessés, sans dégarnir tout le front (rôle « scavenge »).
 *  - MÉMOIRE : les ennemis qui viennent de frapper un allié sont prioritaires ;
 *    un ennemi armé est plus dangereux.
 *  - SANS MURS : on attaque côté centre pour pousser la cible vers le vide.
 */
const INTERVAL = 0.3;

const hp = (f) => f.health / f.maxHealth;
const OPEN = new Set(['knockdown', 'getup', 'hurt', 'guardbreak', 'land', 'launched', 'grabbed', 'exhausted', 'rest']);

export class TeamTactics {
  constructor(teamId) {
    this.teamId = teamId;
    this.timer = Math.random() * INTERVAL;
    this.mode = 'balanced';
    this.clock = 0;
    this.aggressors = new Map(); // ennemi → dernier instant où il a frappé un allié
    this.fetching = new Map(); // allié → { item, since } : mission « aller chercher une arme » en cours
  }

  /** Appelé par le monde à chaque touche. */
  observe({ attacker, target, result }) {
    if (target?.team?.id === this.teamId && attacker?.team && attacker.team.id !== this.teamId && result !== 'block') {
      this.aggressors.set(attacker, this.clock);
    }
  }

  update(dt, world, brains) {
    this.clock += dt;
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

    // 2. Protection : un allié très blessé pris à partie ? Un allié en forme, libre et
    //    proche, intercepte l'agresseur (sans quitter un combat déjà engagé).
    for (const hurt of allies.filter((a) => hp(a) < 0.3)) {
      const attacker = enemies.find((e) => Math.abs(e.x - hurt.x) < 70 && Math.abs(e.y - hurt.y) < 40);
      if (!attacker || (load.get(attacker) ?? 0) >= maxPerTarget) continue;
      const free = (a) => !enemies.some((e) => e !== attacker && Math.abs(e.x - a.x) < 60 && Math.abs(e.y - a.y) < 40);
      const guard = this.#closest(allies.filter((a) => a !== hurt && !assigned.has(a) && hp(a) > 0.5 && !a.tired && free(a)), attacker);
      if (!guard || Math.abs(guard.x - attacker.x) > 160) continue;
      assigned.set(guard, { target: attacker, role: 'peel' });
      load.set(attacker, (load.get(attacker) ?? 0) + 1);
    }

    // 3. Armes au sol : un seul désarmé à la fois va en chercher une (le plus blessé
    //    ou le plus proche), et seulement s'il n'est pas en plein échange.
    const items = world.availableItems();
    const unarmed = allies.filter((a) => !a.weapon && !assigned.has(a) && a.state !== 'grabbed' && a.character.ai.itemSkill > 0);
    let quota = 1;
    // Une mission en cours est poursuivie (pas d'allers-retours), sauf danger ou arme disparue.
    for (const [a, job] of this.fetching) {
      const valid = a.alive && !a.weapon && items.includes(job.item) && this.clock - job.since < 3
        && !enemies.some((e) => Math.abs(e.x - a.x) < 60 && Math.abs(e.y - a.y) < 40);
      if (!valid || assigned.has(a)) { this.fetching.delete(a); continue; }
      assigned.set(a, { target: this.#closest(enemies, a), role: 'scavenge', item: job.item });
      quota--;
    }
    const taken = new Set([...this.fetching.values()].map((j) => j.item));
    for (const item of items) {
      if (taken.has(item)) continue;
      if (quota <= 0) break;
      let best = null;
      let bestCost = Infinity;
      for (const a of unarmed) {
        if (assigned.has(a) || enemies.some((e) => Math.abs(e.x - a.x) < 110 && Math.abs(e.y - a.y) < 40)) continue;
        const d = Math.abs(a.x - item.x) + Math.abs(a.y - item.y) * 2;
        const cost = d - (1 - hp(a)) * 150;
        if (d < 240 && cost < bestCost) { bestCost = cost; best = a; }
      }
      if (!best) continue;
      assigned.set(best, { target: this.#closest(enemies, best), role: 'scavenge', item });
      this.fetching.set(best, { item, since: this.clock });
      quota--;
    }

    // 4. Répartition des cibles (gloutonne : chacun prend la meilleure cible restante).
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

    // 5. Côtés : alternance autour de chaque cible pour la prendre en tenaille.
    //    Sans murs, le premier attaquant se place côté centre pour pousser la cible vers le vide.
    const center = this.#stageCenter(world);
    const byTarget = new Map();
    for (const [ally, a] of assigned) {
      if (!byTarget.has(a.target)) byTarget.set(a.target, []);
      byTarget.get(a.target).push(ally);
    }
    for (const [target, group] of byTarget) {
      group.sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x));
      const firstSide = center !== null ? Math.sign(center - target.x) || 1 : Math.sign(group[0].x - target.x) || 1;
      group.forEach((ally, n) => {
        const a = assigned.get(ally);
        brains.get(ally).orders = {
          target,
          // Prise en sandwich seulement au même étage.
          side: group.length > 1 && Math.abs(ally.y - target.y) < 30 ? (n % 2 === 0 ? firstSide : -firstSide) : 0,
          mode: this.mode,
          role: a.role,
          item: a.item ?? null,
        };
      });
    }
  }

  /** Centre de la plus grande plateforme, sur une carte sans murs (sinon null). */
  #stageCenter(world) {
    if (world.terrain.walls) return null;
    let main = null;
    for (const fl of world.terrain.floors) if (!fl.oneWay && (!main || fl.x2 - fl.x1 > main.x2 - main.x1)) main = fl;
    return main ? (main.x1 + main.x2) / 2 : null;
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
    const recentAggressor = this.clock - (this.aggressors.get(e) ?? -99) < 2 ? 0.6 : 0;
    const armed = e.weapon ? 0.4 * e.weapon.weight : 0;
    return (1 - hp(e)) * 2 + isolation + (OPEN.has(e.state) ? 0.8 : 0) + (e.tired ? 0.7 : 0) + recentAggressor + armed;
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
