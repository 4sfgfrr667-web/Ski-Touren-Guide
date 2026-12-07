/**
 * home.js – Startseite
 * ------------------------------------------------------------
 * Einstieg mit großem Bild, Hauptaktion "Tour finden", Schnellzugriffen
 * und einer Auswahl an Touren.
 */

import { icon, mountainArt, tourCard, bindFavButtons } from './components.js';
import { getAllTours, getStartorte } from '../data/tourRepository.js';
import { getSearch, hasSearch } from '../store/preferences.js';
import { resolveStart } from '../logic/search.js';
import { estimateTravelMinutes } from '../logic/travel.js';

export function renderHome(container) {
  const prefs = getSearch();
  const start = resolveStart(prefs, getStartorte());
  // Drei Einsteigertouren als Inspiration (technisch leicht, wenig Höhenmeter)
  const inspiration = getAllTours()
    .filter((t) => t.technischeSchwierigkeit === 1)
    .sort((a, b) => a.hoehenmeter - b.hoehenmeter)
    .slice(0, 3);

  container.innerHTML = `
  <section class="hero">
    <div class="hero-art">${mountainArt('hero-startseite', { height: 520, palette: 0 })}</div>
    <div class="hero-inner stagger">
      <div class="eyebrow">Skitouren im Alpenraum</div>
      <h1>Finde die Tour, die zu dir passt.</h1>
      <p>Fünf kurze Fragen zu Können, Zeit und Gruppe. Danach bekommst du passende Touren, nachvollziehbar bewertet und mit aktueller Lawinenlage.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#/finder/1">${icon('compass')} Tourenfinder starten</a>
        ${hasSearch() ? `<a class="btn btn-ghost" href="#/ergebnisse">Letzte Ergebnisse</a>` : ''}
      </div>
    </div>
  </section>

  <div class="page">
    <div class="quick-grid stagger">
      <a class="card quick" href="#/finder/1">${icon('compass')}<strong>Tourenfinder</strong><span>Persönliche Empfehlungen</span></a>
      <a class="card quick" href="#/bedingungen">${icon('snow')}<strong>Bedingungen</strong><span>Lawinen & Wetter live</span></a>
      <a class="card quick" href="#/merkliste">${icon('heart')}<strong>Merkliste</strong><span>Gespeicherte Touren</span></a>
      <a class="card quick" href="#/packliste">${icon('backpack')}<strong>Packliste</strong><span>Nichts vergessen</span></a>
    </div>

    <div id="tour-of-day"></div>

    <section class="section">
      <div class="section-head"><div><div class="eyebrow">Für den Einstieg</div><h2>Leichte Touren</h2></div></div>
      <div class="grid cols-2 cols-3 stagger">
        ${inspiration.map((t) => tourCard(t, { travelMin: estimateTravelMinutes(start, t) })).join('')}
      </div>
    </section>

    <p class="footer-note">Alle Tourendaten sind nicht verifizierte Beispieldaten. Die App ersetzt keine eigene Tourenplanung,
      keine Lawinenausbildung und nicht den offiziellen Lawinenlagebericht.</p>
  </div>`;

  bindFavButtons(container);
}
