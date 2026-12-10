/**
 * home.js – Startseite
 * ------------------------------------------------------------
 * Einstieg mit großem Bild, Hauptaktion "Tour finden", Schnellzugriffen
 * und einer Auswahl an Touren.
 */

import { icon, esc, mountainArt, tourCard, bindFavButtons, favButton, levelBars, formatDuration, formatMinutes, COUNTRY } from './components.js';
import { getAllTours, getStartorte } from '../data/tourRepository.js';
import { getSearch, hasSearch, getProfile, hasProfile } from '../store/preferences.js';
import { pickTourOfDay } from '../logic/tourOfDay.js';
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
    <div class="hero-photo" role="img" aria-label="Verschneiter Berggrat unter blauem Himmel"></div>
    <img class="hero-art-img" src="assets/art-spuren.png" alt="" aria-hidden="true" width="130" height="640">
    <div class="hero-inner stagger">
      <div class="eyebrow">Skitouren im Alpenraum</div>
      <h1>Finde die Tour, die zu dir passt.</h1>
      <p>Ein paar kurze Fragen zu Können, Zeit und Gruppe. Anschließend bekommst du passende Touren, nachvollziehbar bewertet und mit aktueller Lawinenlage.</p>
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

    ${tourOfDayHtml(start)}

    <section class="section">
      <div class="section-head"><div><div class="eyebrow">Für den Einstieg</div><h2>Leichte Touren</h2></div></div>
      <div class="grid cols-2 cols-3 stagger">
        ${inspiration.map((t) => tourCard(t, { travelMin: estimateTravelMinutes(start, t) })).join('')}
      </div>
    </section>

    <p class="footer-note">Alle Touren stammen aus offenen Routendaten: Schweiz von swisstopo und SAC, Österreich, Südtirol und Bayern von ÖAV, AVS und DAV. Höhenwerte, Steilheit und Dauer sind berechnet, Bayern mit geschätzter Schwierigkeit. Die App ersetzt keine eigene Tourenplanung,
      keine Lawinenausbildung und nicht den offiziellen Lawinenlagebericht.</p>
  </div>`;

  bindFavButtons(container);
}

/** Großformatige Karte "Tour des Tages" (Regel: siehe logic/tourOfDay.js). */
function tourOfDayHtml(start) {
  const tour = pickTourOfDay(getAllTours(), new Date(), hasProfile() ? getProfile() : null);
  if (!tour) return '';
  const travel = estimateTravelMinutes(start, tour);
  return `
    <section class="section">
      <div class="section-head"><div><div class="eyebrow">${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <h2>Tour des Tages</h2></div>
        ${hasProfile() ? '<span class="chip">passend zu deinem Profil</span>' : ''}</div>
      <a class="card feature-day tour-card" href="#/tour/${tour.id}">
        <div class="tour-card-art tag-art"><img src="assets/tourengeher.png" alt="Zeichnung: drei Tourengeher steigen zu einem Gipfel auf" width="1020" height="1063" loading="lazy">${favButton(tour.id)}</div>
        <div class="tour-card-body" style="padding:22px">
          <div class="chips"><span class="chip chip-orange">${icon('sun')} Tour des Tages</span><span class="chip">${esc(COUNTRY[tour.land])}</span></div>
          <h3 style="font-size:1.6rem;margin:4px 0 0">${esc(tour.name)}</h3>
          <div class="tour-card-sub" style="margin:0">${esc(tour.region)} · ${tour.gipfelhoehe} m</div>
          <p class="muted" style="margin:0;font-size:.92rem">Start in ${esc(tour.ausgangspunkt.name)}, ${tour.hoehenmeter} Höhenmeter, ${tour.tage > 1 ? tour.tage + ' Tage' : 'ca. ' + formatDuration(tour.dauerStunden)}.</p>
          <div class="tour-stats">
            <div class="stat"><span class="stat-label">Technik</span><span class="stat-value">${levelBars(tour.technischeSchwierigkeit)}</span></div>
            <div class="stat"><span class="stat-label">Kondition</span><span class="stat-value">${levelBars(tour.konditionelleSchwierigkeit)}</span></div>
            <div class="stat"><span class="stat-label">Max. Neigung</span><span class="stat-value">${tour.maxHangneigung}°</span></div>
            <div class="stat"><span class="stat-label">Anfahrt</span><span class="stat-value">${formatMinutes(travel)}</span></div>
          </div>
          <span class="btn btn-dark" style="align-self:flex-start;margin-top:6px">Details ansehen ${icon('next')}</span>
        </div>
      </a>
    </section>`;
}
