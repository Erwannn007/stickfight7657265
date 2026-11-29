# Stick Fight

Bac à sable 2D de combat de stickmen, jouable en mode paysage et installable sur l'écran d'accueil (PWA, fonctionne hors-ligne).

## Jouer

1. Choisis un stickman (rouge ou bleu) dans une case en bas.
2. Touche le décor pour le poser (un seul par couleur).
3. Appuie sur **FIGHT**.

Tu peux aussi attraper les stickmen au doigt et les lancer, même pendant le combat.

**Installer sur iPhone** : ouvre la page GitHub Pages dans Safari → bouton Partager → « Sur l'écran d'accueil ».

## Lancer en local

Les modules ES ont besoin d'un serveur HTTP :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Aucune étape de build, aucune dépendance.

## Structure

```
index.html              page + barre d'interface
manifest.webmanifest    config PWA
sw.js                   service worker (cache hors-ligne)
css/style.css
icons/                  icônes générées par tools/make_icons.py
js/
  main.js               point d'entrée
  Game.js               câblage monde / rendu / entrées / interface
  config.js             TOUS les réglages (règles, équipes, physique, IA…)
  core/                 boucle à pas fixe, EventBus, maths
  world/                World (règles + simulation), Effects (particules, secousses)
  entities/             Fighter (états + physique), poses, squelette, Ragdoll
  combat/               attacks.js (catalogue des coups), Combat.js (collisions)
  ai/                   FighterBrain (IA)
  render/               Renderer (canvas, caméra), drawFighter
  input/                PointerInput (tactile/souris), DragController (attraper/lancer)
  ui/                   Hud (cases, boutons, bannière)
```

La simulation (`world/`, `entities/`, `combat/`, `ai/`) ne dépend pas du DOM : elle peut tourner sans affichage (dans Node, par exemple). Elle communique avec l'interface via des événements (`change`, `hit`, `death`, `winner`).

## Modifier le jeu

| Je veux… | Où |
|---|---|
| Autoriser plusieurs stickmen par couleur | `CONFIG.rules.maxPerTeam` |
| Ajouter une équipe (nouvelle case) | `CONFIG.teams` |
| Ajouter un coup | une entrée dans `js/combat/attacks.js` (l'IA l'utilise automatiquement) |
| Changer la vitesse, la vie, la gravité | `CONFIG.fighter`, `CONFIG.world` |
| Rendre l'IA plus agressive | `CONFIG.ai` |

**Déploiement** : après une modification, incrémente `VERSION` dans `sw.js`, sinon les appareils garderont l'ancienne version en cache.
