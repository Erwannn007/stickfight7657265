/**
 * Service worker : met le jeu en cache pour qu'il marche hors-ligne.
 * Stratégie « stale-while-revalidate » : réponse instantanée depuis le cache,
 * mise à jour en arrière-plan. Incrémenter VERSION à chaque déploiement
 * pour purger les anciens caches.
 */
const VERSION = 'v14';
const CACHE = `stickfight-${VERSION}`;

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './js/Game.js',
  './js/audio/Sfx.js',
  './js/ai/FighterBrain.js',
  './js/ai/TeamTactics.js',
  './js/ai/OpponentModel.js',
  './js/ai/Mind.js',
  './js/anim/Animator.js',
  './js/anim/FootIK.js',
  './js/anim/HandIK.js',
  './js/anim/library.js',
  './js/anim/pose.js',
  './js/anim/poses/air.js',
  './js/anim/poses/locomotion.js',
  './js/anim/poses/reactions.js',
  './js/anim/poses/stances.js',
  './js/anim/poses/jujutsu.js',
  './js/characters/defineCharacter.js',
  './js/characters/roster.js',
  './js/characters/styles.js',
  './js/combat/Combat.js',
  './js/combat/moves/boxing.js',
  './js/combat/moves/grappling.js',
  './js/combat/moves/jujutsu.js',
  './js/combat/moves/index.js',
  './js/combat/moves/martial.js',
  './js/combat/moves/registry.js',
  './js/config.js',
  './js/core/EventBus.js',
  './js/core/Loop.js',
  './js/core/math.js',
  './js/entities/Fighter.js',
  './js/entities/Ragdoll.js',
  './js/entities/skeleton.js',
  './js/entities/states.js',
  './js/input/DragController.js',
  './js/input/PointerInput.js',
  './js/items/Pickup.js',
  './js/items/registry.js',
  './js/items/weapons.js',
  './js/main.js',
  './js/sorcery/spells.js',
  './js/sorcery/techniques.js',
  './js/maps/dojo.js',
  './js/maps/grid.js',
  './js/maps/ice.js',
  './js/maps/index.js',
  './js/maps/paint.js',
  './js/maps/registry.js',
  './js/maps/rooftops.js',
  './js/maps/sky.js',
  './js/maps/volcano.js',
  './js/render/Renderer.js',
  './js/render/Weather.js',
  './js/render/drawCostume.js',
  './js/render/drawFighter.js',
  './js/render/drawSorcery.js',
  './js/render/drawWeapon.js',
  './js/ui/Hud.js',
  './js/world/Effects.js',
  './js/world/Terrain.js',
  './js/world/World.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      const network = fetch(event.request)
        .then((res) => {
          if (res.ok) cache.put(event.request, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
