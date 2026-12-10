/**
 * favorites.js – Merkliste
 * ------------------------------------------------------------
 * Zeigt alle gemerkten Touren. Gemerkt wird über das Herz-Symbol auf
 * jeder Tourenkarte. Die Liste liegt im localStorage (preferences.js).
 */

import { icon, tourCard, bindFavButtons } from './components.js';
import { getFavorites, getSearch } from '../store/preferences.js';
import { getTourById, getStartorte } from '../data/tourRepository.js';
import { resolveStart } from '../logic/search.js';
import { estimateTravelMinutes } from '../logic/travel.js';

export function renderFavorites(container) {
  const tours = getFavorites().map(getTourById).filter(Boolean);
  const start = resolveStart(getSearch(), getStartorte());

  container.innerHTML = `
  <div class="page">
    <div class="page-head"><div><div class="eyebrow">Gespeichert</div>
    <h1>Merkliste</h1></div><img class="page-art" src="assets/art-merkliste.png" alt="" aria-hidden="true" width="470" height="520"></div>
    ${tours.length ? `
      <p class="muted">${tours.length} gemerkte Tour${tours.length === 1 ? '' : 'en'}. Tippe auf das Herz, um eine Tour zu entfernen.</p>
      <div class="grid cols-2 cols-3 stagger" id="fav-grid">
        ${tours.map((t) => tourCard(t, { travelMin: estimateTravelMinutes(start, t) })).join('')}
      </div>`
    : `<div class="card empty">${icon('heart')}<h3>Noch keine Touren gemerkt</h3>
        <p>Tippe auf einer Tourenkarte auf das Herz, um sie hier zu speichern.</p>
        <a class="btn btn-primary" href="#/finder/1">Touren finden</a></div>`}
  </div>`;

  // Beim Entfernen die Karte sanft ausblenden und Seite neu zeichnen
  bindFavButtons(container, (id, isFav) => {
    if (!isFav) setTimeout(() => renderFavorites(container), 200);
  });
}
