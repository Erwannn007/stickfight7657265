# Stick Fight

Bac à sable 2D de combat de stickmen, jouable en mode paysage et installable sur l'écran d'accueil (PWA, fonctionne hors-ligne).

## Jouer

1. Choisis un stickman dans une case en bas : Rouge (boxeur), Bleu (ninja), **Gojo**, **Sukuna**, **Naoya** ou **Toji**. Chaque personnage est une équipe.
2. Touche le décor pour le poser (sans limite), ou appuie sur **+5** pour ajouter 5 combattants à chaque équipe présente (Rouge contre Bleu si le terrain est vide).
3. Appuie sur **FIGHT**.

Tu peux aussi attraper les stickmen au doigt et les lancer (assez fort, ils partent en vrille).

- 🗺️ choisit la **carte** (8 cartes, dont 3 quadrillées disponibles en 4 tailles ; le choix est mémorisé).
- ⚔️ choisit une **arme** à poser dans le décor ; l'option « Pluie d'armes » en fait tomber pendant les combats.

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
    Animator.js         lecture des clips, mélange vitesse, fondus, inertie, impulsions
    FootIK.js           ancrage des pieds au sol (IK deux os) + petits pas de replacement
  combat/
    moves/*.js          coups (données de frappe + animation), un fichier par style ;
                        grappling.js : prise + projections (toss, suplex, slam)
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
  ai/FighterBrain.js    IA individuelle (réflexes, décisions notées, déplacement)
  ai/TeamTactics.js     stratégie d'équipe (mode, cibles, sandwich, secours, repli)
  tools/viewer.js       visualiseur d'animations (viewer.html)
  world/                World (règles, simulation), Terrain (sols, plateformes, vide), Effects
  maps/                 cartes : registre, outils de dessin, une carte par fichier (grid.js : quadrillées)
  items/                armes : registre + coups (weapons.js), objet au sol / projectile (Pickup.js)
  sorcery/              techniques occultes : techniques.js (incantations, IA), spells.js (orbes, projectiles, territoires)
  render/               Renderer (calques, caméra), drawFighter, drawCostume (Gojo, Sukuna),
                        drawSorcery (techniques), drawWeapon, Weather (ambiance)
  input/, ui/
```

La simulation ne dépend pas du DOM : elle tourne aussi dans Node, ce qui sert à tester l'équilibrage sur des dizaines de combats.

### Chaîne d'animation

`état du Fighter → clip logique ('run') → clip du personnage ('run_ninja') → poses-clés → Animator → squelette → IK des pieds → rendu (interpolé) et collisions`

Dans l'Animator, à chaque pas :
1. **échantillonnage** du clip (courbe de vitesse par segment : armé `inout`, frappe `in`, retour `out`) ou **mélange** marche/course selon la vitesse ;
2. **fondu enchaîné** depuis la pose précédente au changement de clip ;
3. **additif** (inclinaison du buste selon l'accélération) ;
4. **inertie** : chaque angle suit sa cible par un ressort amorti (avant-bras qui fouettent, tête qui se stabilise). Un demi-tour met la pose en miroir et l'inertie fait tourner le corps ;
5. **impulsions** : réactions physiques aux coups, proportionnelles à leur force.

Le rendu interpole entre deux pas de simulation : fluide à 60 comme à 120 Hz, y compris pendant le ralenti du KO.

Une **pose** est un objet plat d'angles (`lean`, `aFu`, `lFt`…, voir `anim/pose.js`). Les poses peuvent être **partielles** : les valeurs manquantes viennent de la garde du personnage, ce qui permet à un même coup de garder le style de celui qui le donne.

## Cartes

| Carte | Particularité |
|---|---|
| Dojo | sol en bois, poutre traversable au centre |
| Sanctuaire céleste | arène de « platform fighter » : île flottante, plateformes, vide tout autour. On gagne aussi par éjection ; plus un combattant est blessé, plus il vole loin ; 2 doubles sauts pour revenir |
| Toits de la ville | immeubles séparés par des vides mortels, pluie et éclairs |
| Volcan | bassin de lave au centre (brûle et projette en l'air), corniches |
| Lac gelé | glace glissante : dérapages et glissades longs |
| Quadrillage | papier millimétré sombre : un sol, des murs, rien d'autre |
| Quadrillage à étages | des rangées de plateformes jusqu'au plafond |
| Quadrillage flottant | île sans murs (éjections, doubles sauts), plateformes au-dessus |

Les cartes **quadrillées** existent en 4 tailles : **Petite** (un écran), **Moyenne** (×1,5), **Grande** (×2), **Géante** (×3). Plus la carte est grande, plus il y a d'étages et de plateformes ; la vignette montre un stickman pour l'échelle. La taille se choisit avec les boutons sous chaque carte quadrillée.

**Caméra** : pendant le placement, toute la carte est visible (les stickmen paraissent plus petits sur une grande carte, la zone de prise au doigt grandit d'autant) ; pendant le combat, elle cadre tous les combattants vivants (et les territoires déployés), en zoomant jusqu'à la taille normale. Sur une petite carte, rien ne bouge. Réglages dans `CONFIG.camera`, tailles dans `CONFIG.maps.sizes`.

Une carte = un fichier dans `js/maps/` (`defineMap`) : sols (en fractions de largeur, l'arène s'adapte à l'écran ; ou une fonction de la largeur et de la hauteur pour une carte à tailles), physique, météo, décor fixe (`paint`) et animé (`back` / `front`). `sized: true` : la carte existe en plusieurs tailles ; `live: true` : décor redessiné à chaque image, net à tous les zooms. Types de sols : plein (bloc, on ne le traverse pas), plateforme traversable (`oneWay`, on peut s'en laisser tomber), glissant (`friction`), dangereux (`hazard: 'lava'`).

## Armes

Épée, hache, lance, marteau, katana, maniées **à une main** : la main libre sert de contrepoids (tendue vers la cible à l'armé, rejetée en arrière à la frappe). Chaque coup enchaîne armé → frappe → accompagnement → retour, et chaque arme a sa propre inertie (`follow` : une arme lourde traîne et fouette). Chacune a ses coups animés (l'angle du poignet `wpn` fait partie de la pose), sa traînée de lame, sa portée, son poids (recul infligé) et sa durabilité (elle se brise). On peut la ramasser, la lâcher en étant projeté, la lancer. Deux lames actives qui se croisent s'entrechoquent ; le marteau crée une onde de choc au sol.

Une arme = un `defineWeapon({...})` dans `js/items/weapons.js` : forme dessinée, couleurs, garde, coups, combos.

## Réactions

- **Repoussé au loin** : il glisse au sol, accroupi, une main qui racle le sol pour freiner (étincelles, poussière).
- **Projeté contre un mur** : il s'y écrase bras en croix, puis glisse et tombe.
- **Roulade de réception** : au lieu de s'étaler, il roule et se relève (réflexe selon `techSkill`).
- **Rebords** : en tombant près du bord d'un sol plein, il s'agrippe, pend par les mains puis se hisse dessus.
- **Au bord du vide** : il perd l'équilibre et moulinette des bras.
- Les corps à terre qui glissent soulèvent de la poussière.

## Vie, énergie et respiration

Chaque combattant a deux barres : **vie** (verte → rouge) et **énergie** (ambre).

- Coups (selon leur puissance et le poids de l'arme), course, sauts, esquives et projections coûtent de l'énergie ; **parer** aussi : sans énergie, la garde cède.
- Elle se recharge au repos, moins vite en marchant, presque pas en plein effort.
- **Fatigué** (< 25 %, jusqu'à repasser 50 %) : plus lent, ne court plus, frappe moins vite, posture voûtée, halète, transpire ; la barre clignote.
- **À bout de souffle** (0 %) : il titube un instant, vulnérable.
- L'IA fatiguée **se met à l'abri** (loin des ennemis, vers ses alliés) et récupère : **plié en deux mains sur les genoux**, **debout mains sur les hanches** ou **mains sur la tête**, en changeant de posture au fil du repos ; petits nuages de souffle à chaque expiration (bien visibles sur le lac gelé). Elle se relève en s'étirant et en secouant les bras ; ses coéquipiers la couvrent, et l'équipe adverse vise les combattants épuisés.

Couche « vivante » sur toutes les animations : **respiration** (plus rapide et ample avec l'effort), **tête qui suit la cible**, **gestes au repos** quand rien ne menace (rouler les épaules, craquer la nuque, s'étirer, moulinet avec l'arme). Réglages dans `CONFIG.energy` et `CONFIG.breath`.

## Gojo et Sukuna (Jujutsu Kaisen)

Deux exorcistes, chacun vaut environ trois stickmen normaux. En plus de la vie et de l'énergie, ils ont une barre d'**énergie occulte** (bleue pour Gojo, rose pour Sukuna) qui alimente leurs techniques et se recharge lentement. Chaque technique s'annonce par son nom (kanji + français) au-dessus du lanceur ; un territoire s'annonce par un bandeau 領域展開.

**Gojo Satoru** — cheveux blancs en épis, bandeau noir sur les yeux (retiré pour ses grandes techniques : les Six Yeux brillent), nonchalant, les mains dans les poches.
- **Infini** (passif) : les coups, les prises, les armes lancées s'arrêtent avant de le toucher. Chaque coup arrêté coûte de l'énergie occulte ; à court, ou quand il est projeté, à terre ou saisi, l'Infini tombe.
- **Téléportation** : il disparaît et réapparaît dans le dos de sa cible.
- **Bleu** 蒼 : un point d'attraction arrache les ennemis du sol et les aspire.
- **Rouge** 赫 : une bille de répulsion tirée du bout des doigts, qui explose et projette (idéal pour couper une incantation).
- **Violet** 茈 : Bleu et Rouge fusionnés, une sphère qui traverse la carte et efface tout sur son passage.
- **Extension du territoire : Sphère de l'espace infini** 無量空処 : l'univers à perte de vue ; les ennemis dans le rayon, submergés d'informations, restent figés. Après, sa technique est « grillée » quelques secondes (ni sorts ni Infini).
- **Technique inverse** : il se soigne quand il est à l'abri.
- Coups : arts martiaux rapides et la **pichenette** qui envoie valser.

**Ryomen Sukuna** — cheveux roses en épis, quatre yeux rouges, marques noires sur le visage et aux poignets. Garde de prédateur (main avant ouverte comme une griffe, menton haut, tête qui se penche avec mépris), démarche nonchalante, course très penchée bras traînant en arrière ; coups propres : revers de griffe, coup de coude, coup de talon qui s'abat.
- **Démantèlement** 解 : trois entailles invisibles projetées au loin, qui traversent les rangs.
- **Découpage** 捌 (coup) : la coupe s'ajuste à la résistance de la cible (une part de sa vie maximale s'ajoute aux dégâts).
- **Fûga** 開 : arc et flèche de feu ; l'explosion laisse des flammes au sol.
- **Extension du territoire : Reliquaire abominable** 伏魔御廚子 : le temple de crânes apparaît derrière lui, tout ce qui est dans le rayon est taillé en pièces (même Gojo : l'effet traverse l'Infini). On peut fuir hors du rayon ou abattre Sukuna.
- **Le tranchant qui sépare le monde** : après l'incantation (« Écailles de dragon, Contrecoup, Météores jumeaux »), une coupe de l'espace lui-même que rien n'arrête.
- **Adaptation (roue de Mahoraga)** : chaque coup de Sukuna arrêté par l'Infini fait tourner d'un cran la roue au-dessus de sa tête ; au huitième, il s'est adapté et tous ses coups traversent l'Infini.
- **Technique inverse** : il se soigne lui aussi.

**Naoya Zen'in** — cheveux blonds plaqués en arrière, racines sombres, boucles d'oreilles ; accroupi, prêt à bondir.
- **Projection** (24 images par seconde) : il saute d'image en image jusque dans le dos de sa cible (une silhouette par image, intouchable entre deux), frappe aussitôt, puis reste accéléré quelques secondes.
- **Figé dans une image** : ses coups peuvent figer la victime dans un photogramme de pellicule (elle ne bouge plus du tout) ; le coup suivant brise l'image et frappe bien plus fort.
- **Rafale d'images** 投射呪法 : cinq allers-retours à travers sa cible et tous ceux qui sont sur le trajet, puis la cible reste figée.
- Rien contre l'Infini : Gojo est son pire adversaire.

**Toji Fushiguro (Zen'in)** — cheveux noirs courts, cicatrice au coin des lèvres, garde basse de chasseur.
- **Restriction céleste** : aucune énergie occulte, donc aucune technique, mais un corps surhumain (vitesse, force, coups plus rapides) ; les territoires ne le « voient » pas (ni figé par la Sphère, ni découpé par le Reliquaire).
- **Lance céleste inversée** : il l'a dès qu'il apparaît, ne la lâche jamais, elle ne casse pas ; ses coups traversent l'Infini. Estoc, entaille et bond éclair qui touchent tous ceux qu'ils traversent. Le tueur de sorciers : il bat Gojo bien plus souvent que l'inverse.

Pour Gojo et Sukuna : **éclair noir** 黒閃 (un coup à mains nues parfaitement synchronisé, rare, 2,5× plus fort, éclairs noirs) ; deux territoires qui se chevauchent s'affrontent, celui dont le lanceur a le plus d'énergie occulte (et un peu de chance) brise l'autre. Les territoires et le Tranchant du monde ne s'interrompent pas ; les autres incantations, si (un coup reçu, et l'énergie est perdue). Ils ne ramassent jamais d'arme.

L'IA choisit ses techniques selon la situation (foule autour de la cible, distance, Infini adverse, sa propre réserve), évite d'incanter longuement quand un ennemi est au contact, fuit le Reliquaire ou y répond par son propre territoire, et esquive les projectiles.

Équilibrage mesuré en duels automatiques (50 duels par affiche) : Gojo = Sukuna (50/50) ; Sukuna ≥ Toji (52 %) et > Naoya (58 %) ; Toji > Naoya (60 %) ; Toji bat Gojo (~85 %, sa lance traverse l'Infini) ; Gojo écrase Naoya (l'Infini arrête tout). Contre une foule : Sukuna bat 3 stickmen normaux 2 fois sur 3, Gojo et Toji en battent 2, Naoya est le plus faible des quatre.

## Sons

Tous les bruitages sont **synthétisés** en direct (Web Audio, `js/audio/Sfx.js`) : aucun fichier, ça marche hors-ligne. Coups (poing, lame, garde, garde brisée, lames qui s'entrechoquent), sauts, réceptions, chutes, éjections, lave ; et pour les exorcistes : tintement de l'Infini, éclair noir, aspiration du Bleu, détonation du Rouge, grondement du Violet, gong des territoires (étoilé pour la Sphère, grinçant pour le Reliquaire), entailles, flèche et explosion de Fûga, Tranchant du monde, cliquetis de la roue de Mahoraga, déclics d'obturateur de la Projection de Naoya. Le son suit la position à l'écran (gauche/droite). Bouton 🔊 en haut à droite pour couper (mémorisé). Sur iPhone, le son démarre au premier toucher.

Un nouveau son = une recette dans `RECIPES` (oscillateurs + bruit filtré), déclenchée par `world.sfx('nom', x)` depuis la simulation.

## Combat

- **Triangle** : un coup bat une prise, une prise bat la garde, la garde bat les coups.
- **Prises** : la victime peut se dégager au tout début ; ses coéquipiers peuvent la libérer en frappant celui qui la tient. Trois projections : jeter devant, suplex (par-dessus la tête), slam (au sol).
- **Corps projetés** : un combattant projeté renverse les ennemis du lanceur qu'il percute.

## Intelligence artificielle

**Individuelle** (`FighterBrain`), réglée par les paramètres `ai` de chaque personnage :
- *réflexes* : lit les coups qui arrivent de tous les ennemis et bloque (face à la menace), esquive, ou coupe l'attaque avec un coup plus rapide ;
- *décisions notées* : punir un coup raté, contrer un saut, saisir un adversaire qui bloque, attaquer pile à la relève, enchaîner, ou attendre l'erreur ;
- *mémoire* : retient si chaque adversaire bloque souvent, et saisit davantage ceux qui le font ;
- *déplacement* : jeu de distance juste hors de portée adverse, regroupement quand on est encerclé, sortie de coin en sautant par-dessus ;
- *étages* : rejoint une cible plus haute (se place sous la plateforme ou contre le bloc, saute, double saut si besoin) ou plus basse (se laisse tomber au-dessus d'un sol sûr, descend du rebord) ; les coups et menaces d'un autre étage sont ignorés ;
- *navigation* : ne marche jamais dans le vide ou la lave, saute par-dessus si la cible est de l'autre côté (après avoir prédit l'atterrissage), monte et descend des plateformes, revient sur l'arène en double saut ;
- *armes* : va chercher la meilleure arme à portée (allonge et puissance) — plus loin quand il est blessé ou que l'adversaire est armé, mais jamais en plein échange ; renonce si un ennemi désarmé est nettement plus près ; lance son arme sur une cible lointaine ou avant qu'elle ne casse ;
- *instinct* : plus de parades et d'esquives quand il est blessé, sans pitié face à un adversaire à bout, tout pour le tout quand il est acculé ; blessé sur une carte sans murs, il s'éloigne du bord ;
- *réflexes* : pare ou saute les armes lancées ; quand l'adversaire va frapper, privilégie les coups rapides pour gagner l'échange ; saute cueillir un adversaire qu'il vient de projeter.

**Lecture de l'adversaire** (`OpponentModel`) : chacun observe ses adversaires (frappent-ils dès qu'on entre dans leur portée ? ratent-ils ? sautent-ils ? contrent-ils les sauts ?) et oublie progressivement (~20 s) pour s'adapter au comportement récent.

**Jeu de distance** : selon cette lecture, il s'engage dans une tactique — *pression*, *carapace* (garde prête, contre dès que l'adversaire récupère), *jeu de pieds* juste hors de portée, *appât* (entrer-sortir pour provoquer un coup raté, seulement contre un adversaire très agressif), *assaut sauté* (seulement contre qui ne contre jamais les sauts) — et fonce punir tout coup raté. Il varie ses coups pour ne pas être prévisible. Les pondérations ont été calibrées par des duels (la carapace et la pression gagnent ; l'assaut sauté perd lourdement).

**Vie intérieure** (`Mind`) :
- *tempérament* propre à chacun (deux clones diffèrent) : courage, sang-chaud, frime, calme ;
- *émotions* qui évoluent : confiance, peur, colère — elles se voient (recul et garde haute quand il a peur, penché en avant en colère, garde basse et désinvolte quand il est sûr de lui) et colorent ses choix (la colère pousse à presser, la peur à se couvrir) sans toucher à ses réflexes ;
- *rancune* : il s'en prend à celui qui a abattu un allié (sans lâcher un adversaire déjà au contact) ;
- *gestes*, seulement à l'abri : poing levé ou doigt pointé après un KO, rugissement de rage ou tête basse quand un allié tombe, « viens ! » quand il domine ;
- *attention* : coup d'œil par-dessus l'épaule quand un ennemi arrive dans son dos, sursaut quand un coup le frôle, la tête suit ce qui compte.

**D'équipe** (`TeamTactics`), toutes les 0,3 s :
- *mode* selon le rapport de forces : `press` (supériorité), `balanced`, `defend` (infériorité : regroupement, les blessés reculent) ;
- *cibles* : concentration sur les ennemis affaiblis, isolés ou à terre, avec un nombre limité d'attaquants par cible ;
- *sandwich* : le 2e attaquant d'une cible passe de l'autre côté (on ne peut pas bloquer des deux côtés) ;
- *secours* : un allié saisi ? Le plus proche va frapper celui qui le tient ;
- *protection* : un allié très blessé pris à partie ? Un allié en forme, libre et proche, intercepte l'agresseur ;
- *armes* : une arme au sol est confiée à un seul allié désarmé (le plus blessé ou le plus proche), qui s'y tient jusqu'à l'avoir ramassée ;
- *mémoire* : les ennemis qui viennent de frapper un allié, et ceux qui sont armés, sont prioritaires ;
- *sans murs* : le premier attaquant se place côté centre pour pousser la cible vers le vide.

L'IA est évaluée par des duels automatiques contre sa version précédente (camps inversés à chaque manche) : une amélioration n'est gardée que si elle ne fait pas perdre de combats.

| Paramètre `ai` | Effet |
|---|---|
| `aggression`, `patience` | attaquer souvent / attendre l'erreur |
| `blockSkill`, `dodgeSkill`, `counterSkill` | bloquer / esquiver / couper l'attaque adverse |
| `punishSkill`, `antiAir`, `grabSkill` | punir, contrer les sauts, saisir |
| `techSkill`, `cornerSkill` | se dégager d'une prise, sortir d'un coin |
| `adaptSkill`, `teamwork`, `comboSkill` | s'adapter, suivre la stratégie d'équipe, enchaîner |
| `reaction` | temps de réaction [min, max] en secondes |

## Outils d'animation

- `sheet.html` — **planche d'animations** : chaque clip échantillonné image par image, pour chaque personnage et chaque arme. Idéal pour repérer d'un coup d'œil une pose ratée.
- `tools/weapons.html` — **galerie des armes** en grand, pour retoucher leur dessin (`js/render/drawWeapon.js`).
- `viewer.html` — **visualiseur** : un clip au ralenti, édition des poses-clés (voir ci-dessous).

## Visualiseur d'animations

Ouvre `viewer.html` (en local : `http://localhost:8000/viewer.html`). Il permet de :
- lire n'importe quel clip pour n'importe quel personnage, au ralenti ou image par image (flèches ← → et espace) ;
- afficher les poses-clés en transparence et la trajectoire du membre qui frappe, en rouge pendant la fenêtre où il peut toucher ;
- cliquer une pose-clé pour la modifier en direct avec des curseurs, puis **Copier la pose** pour coller le résultat dans le code.

## Ajouter du contenu

| Je veux… | Où |
|---|---|
| Un nouveau personnage | une entrée `defineCharacter({...})` dans `characters/roster.js`, puis son id dans `CONFIG.rules.roster` |
| Une nouvelle façon de courir | 8 poses via `makeCycle()` dans `anim/poses/locomotion.js`, un `registerCycle()`, une entrée dans `LOCOMOTION` |
| Une nouvelle garde | une pose complète dans `anim/poses/stances.js`, une entrée dans `STANCES` |
| Un nouveau coup | un `defineMove({...})` dans `combat/moves/` ; l'ajouter à un set dans `MOVESETS` |
| Un nouveau comportement | un état dans `entities/states.js` |
| Taille des équipes | `CONFIG.rules.maxPerTeam` (sans limite par défaut) ; `fillCount` pour le bouton +5 |
| Une nouvelle technique occulte | un `defineTechnique({...})` dans `js/sorcery/techniques.js` (+ son effet dans `spells.js` et son dessin dans `render/drawSorcery.js`), puis son id dans `techniques` du personnage |
| Une arme de naissance | `startWeapon` dans la définition du personnage ; `hidden: true` sur l'arme pour la retirer du sélecteur et de la pluie d'armes |
| Un nouveau look de personnage | une fonction dans `render/drawCostume.js`, puis `costume` dans sa définition |
| Une nouvelle carte | un fichier dans `js/maps/` + une ligne dans `js/maps/index.js` |
| Une nouvelle arme | un `defineWeapon({...})` dans `js/items/weapons.js` |
| Une nouvelle projection | un `defineThrow({...})` dans `combat/moves/grappling.js`, puis l'ajouter à `throws` d'un set |

Un personnage qui référence une pose, un clip ou un coup inexistant déclenche une erreur explicite au chargement.

**Déploiement** : après une modification, incrémente `VERSION` dans `sw.js` (et ajoute tout nouveau fichier JS à `ASSETS`), sinon les appareils garderont l'ancienne version en cache.
