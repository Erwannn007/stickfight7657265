# Stick Fight

Bac à sable 2D de combat de stickmen, jouable en mode paysage et installable sur l'écran d'accueil (PWA, fonctionne hors-ligne).

## Jouer

1. Choisis un stickman (rouge ou bleu) dans une case en bas.
2. Touche le décor pour le poser (un seul par couleur).
3. Appuie sur **FIGHT**.

Tu peux aussi attraper les stickmen au doigt et les lancer (assez fort, ils partent en vrille).

**Installer sur iPhone** : ouvre la page GitHub Pages dans Safari → bouton Partager → « Sur l'écran d'accueil ».

## Lancer en local

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

Aucune étape de build, aucune dépendance.

## Architecture

```
js/
  config.js             réglages globaux (physique, règles, rendu)
  Game.js / main.js     câblage et point d'entrée
  core/                 boucle à pas fixe (+ ralenti), EventBus, maths
  anim/
    pose.js             format d'une pose (14 nombres) + interpolations
    poses/*.js          bibliothèque de poses (gardes, cycles, saut, réactions…)
    library.js          registres POSES / CLIPS + définition des clips
    Animator.js         lecture des clips, fondus enchaînés, ressorts secondaires
  combat/
    moves/*.js          coups (données de frappe + animation), un fichier par style
    Combat.js           détection des touches (membre contre corps)
  characters/
    styles.js           briques : gardes, locomotions, sets de coups
    defineCharacter.js  fabrique + validation
    roster.js           liste des personnages
  entities/
    Fighter.js          physique, santé/garde, réception des coups
    states.js           machine à états (idle, move, skid, air, attack, block, launched…)
    skeleton.js         pose → positions des joints
    Ragdoll.js          ragdoll Verlet à la mort
  ai/FighterBrain.js    IA (réflexes, combos, déplacements), paramétrée par personnage
  world/                World (règles, simulation), Effects (particules)
  render/, input/, ui/
```

La simulation ne dépend pas du DOM : elle tourne aussi dans Node, ce qui sert à tester l'équilibrage sur des dizaines de combats.

### Chaîne d'animation

`état du Fighter → clip logique ('run') → clip du personnage ('run_ninja') → poses-clés → Animator (interpolation + fondu + ressorts) → squelette → rendu et collisions`

Une **pose** est un objet plat d'angles (`lean`, `aFu`, `lFt`…, voir `anim/pose.js`). Les poses peuvent être **partielles** : les valeurs manquantes viennent de la garde du personnage, ce qui permet à un même coup de garder le style de celui qui le donne.

## Ajouter du contenu

| Je veux… | Où |
|---|---|
| Un nouveau personnage | une entrée `defineCharacter({...})` dans `characters/roster.js`, puis son id dans `CONFIG.rules.roster` |
| Une nouvelle façon de courir | 8 poses via `makeCycle()` dans `anim/poses/locomotion.js`, un `registerCycle()`, une entrée dans `LOCOMOTION` |
| Une nouvelle garde | une pose complète dans `anim/poses/stances.js`, une entrée dans `STANCES` |
| Un nouveau coup | un `defineMove({...})` dans `combat/moves/` ; l'ajouter à un set dans `MOVESETS` |
| Un nouveau comportement | un état dans `entities/states.js` |
| Plusieurs exemplaires par couleur | `CONFIG.rules.maxPerTeam` |

Un personnage qui référence une pose, un clip ou un coup inexistant déclenche une erreur explicite au chargement.

**Déploiement** : après une modification, incrémente `VERSION` dans `sw.js` (et ajoute tout nouveau fichier JS à `ASSETS`), sinon les appareils garderont l'ancienne version en cache.
