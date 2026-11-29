/** Point d'entrée : démarre le jeu et enregistre le service worker (mode hors-ligne). */
import { Game } from './Game.js';

const game = new Game(document.getElementById('game'));
game.start();

// Verrouillage paysage quand le navigateur le permet (Android / PWA installée).
screen.orientation?.lock?.('landscape').catch(() => {});

// Bloque le zoom par pincement sur iOS.
document.addEventListener('gesturestart', (e) => e.preventDefault());

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(console.warn));
}
