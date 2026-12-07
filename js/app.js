/**
 * app.js – Startpunkt der App
 * ------------------------------------------------------------
 * 1. baut die Navigation (oben + unten)
 * 2. meldet alle Seiten beim Router an
 * 3. lädt die Tourendatenbank
 * 4. startet den Router
 */

import { addRoute, startRouter } from './router.js';
import { loadDatabase } from './data/tourRepository.js';
import { icon } from './ui/components.js';
import { renderHome } from './ui/home.js';
import { renderFinder } from './ui/finder.js';
import { renderResults } from './ui/results.js';
import { renderDetail } from './ui/detail.js';
import { renderConditions } from './ui/conditions.js';
import { renderFavorites } from './ui/favorites.js';
import { renderProfile } from './ui/profile.js';
import { renderPacklist } from './ui/packlist.js';

/* ---------- Navigation ---------- */
const NAV_ITEMS = [
  { key: 'home', href: '#/', label: 'Start', icon: 'home' },
  { key: 'finder', href: '#/finder', label: 'Finder', icon: 'compass' },
  { key: 'bedingungen', href: '#/bedingungen', label: 'Lage', icon: 'snow' },
  { key: 'merkliste', href: '#/merkliste', label: 'Merkliste', icon: 'heart' },
  { key: 'profil', href: '#/profil', label: 'Profil', icon: 'user' },
];

function buildNavigation() {
  document.querySelector('.nav-top').innerHTML = NAV_ITEMS
    .map((n) => `<a href="${n.href}" data-nav="${n.key}">${n.label === 'Lage' ? 'Bedingungen' : n.label}</a>`).join('');
  document.querySelector('.nav-bottom').innerHTML = NAV_ITEMS
    .map((n) => `<a href="${n.href}" data-nav="${n.key}">${icon(n.icon)}<span>${n.label}</span></a>`).join('');
}

function highlightNavigation(navKey) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const active = a.dataset.nav === navKey;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

/* ---------- Seiten (Routen) ---------- */
addRoute('/', renderHome, 'home');
addRoute('/finder/:schritt?', renderFinder, 'finder');
addRoute('/ergebnisse', renderResults, 'finder');
addRoute('/tour/:id', renderDetail, null);
addRoute('/bedingungen/:id?', renderConditions, 'bedingungen');
addRoute('/merkliste', renderFavorites, 'merkliste');
addRoute('/profil', renderProfile, 'profil');
addRoute('/packliste/:id?', renderPacklist, null);

function renderNotFound(container) {
  container.innerHTML = `<div class="page empty">${icon('mountain')}<h2>Seite nicht gefunden</h2>
    <p><a href="#/">Zur Startseite</a></p></div>`;
}

/* ---------- Start ---------- */
buildNavigation();
const app = document.getElementById('app');
loadDatabase()
  .then(() => startRouter(app, highlightNavigation, renderNotFound))
  .catch((error) => {
    app.innerHTML = `<div class="page empty">${icon('alert')}<h2>Daten konnten nicht geladen werden</h2>
      <p>${error.message}<br>Bitte die App über einen lokalen Webserver starten (siehe README).</p></div>`;
  });
