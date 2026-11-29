/**
 * Service worker : met le jeu en cache pour qu'il marche hors-ligne.
 * Stratégie « stale-while-revalidate » : réponse instantanée depuis le cache,
 * mise à jour en arrière-plan. Incrémenter VERSION à chaque déploiement
 * pour purger les anciens caches.
 */
const VERSION = 'v1';
const CACHE = `stickfight-${VERSION}`;

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './js/main.js',
  './js/Game.js',
  './js/config.js',
  './js/core/math.js',
  './js/core/EventBus.js',
  './js/core/Loop.js',
  './js/world/World.js',
  './js/world/Effects.js',
  './js/entities/Fighter.js',
  './js/entities/poses.js',
  './js/entities/skeleton.js',
  './js/entities/Ragdoll.js',
  './js/combat/attacks.js',
  './js/combat/Combat.js',
  './js/ai/FighterBrain.js',
  './js/render/Renderer.js',
  './js/render/drawFighter.js',
  './js/input/PointerInput.js',
  './js/input/DragController.js',
  './js/ui/Hud.js',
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
