/**
 * results.js – Ergebnisseite
 * ------------------------------------------------------------
 * Führt die Suche aus (logic/search.js) und zeigt die passenden Touren
 * als Tourenkarten. Oben kann umsortiert werden. Unten stehen die
 * ausgeschlossenen Touren mit ihren Gründen (Transparenz).
 */

import { icon, esc, tourCard, bindFavButtons, COUNTRY } from './components.js';
import { getSearch, hasSearch } from '../store/preferences.js';
import { getAllTours, getStartorte } from '../data/tourRepository.js';
import { runSearch } from '../logic/search.js';
import { SORTERS } from '../logic/matching.js';
import { effectiveSkill } from '../logic/filter.js';

let currentSort = 'match';
const SKILL_TEXT = { 1: 'Einsteiger', 2: 'Fortgeschritten', 3: 'Erfahren', 4: 'Experte' };

export function renderResults(container) {
  if (!hasSearch()) {
    container.innerHTML = `<div class="page empty">${icon('compass')}
      <h2>Noch keine Suche</h2><p>Beantworte ein paar Fragen und wir finden passende Touren.</p>
      <a class="btn btn-primary" href="#/finder/1">Tourenfinder starten</a></div>`;
    return;
  }
  draw(container);
}

function draw(container) {
  const prefs = getSearch();
  const { start, results, excluded } = runSearch(getAllTours(), prefs, getStartorte(), currentSort);

  const summary = [
    start ? `ab ${esc(start.name)}` : 'ohne Startort',
    `max. ${prefs.maxAnfahrtMin} min Anfahrt`,
    `Können: ${SKILL_TEXT[effectiveSkill(prefs)]}`,
    `≤ ${prefs.maxHoehenmeter} Hm`,
    prefs.laender.map((l) => COUNTRY[l]).join(', '),
  ].map((t) => `<span class="chip">${t}</span>`).join('');

  const sortButtons = Object.entries(SORTERS)
    .map(([key, s]) => `<button class="seg ${key === currentSort ? 'active' : ''}" data-sort="${key}">${s.label}</button>`).join('');

  const cards = results.length
    ? `<div class="grid cols-2 cols-3 stagger">${results.map((r) => tourCard(r.tour, { score: r.match.total, travelMin: r.travelMin })).join('')}</div>`
    : `<div class="card empty">${icon('mountain')}<h3>Keine passende Tour</h3>
        <p>Versuche, die Anfahrt, die Höhenmeter oder die Länderauswahl zu erweitern.</p>
        <a class="btn btn-dark" href="#/finder/1">Angaben ändern</a></div>`;

  const excludedHtml = excluded.length ? `
    <details class="excluded">
      <summary>${excluded.length} Tour(en) ausgeschlossen. Warum?</summary>
      <ul>${excluded.map((e) => `<li><strong>${esc(e.tour.name)}</strong>: ${e.gruende.map(esc).join('; ')}</li>`).join('')}</ul>
    </details>` : '';

  container.innerHTML = `
  <div class="page">
    <div class="results-head">
      <div>
        <div class="eyebrow">Deine Ergebnisse</div>
        <h1 style="margin-bottom:6px">${results.length} passende Tour${results.length === 1 ? '' : 'en'}</h1>
        <div class="chips">${summary}</div>
      </div>
      <div class="toolbar" role="group" aria-label="Sortierung">${sortButtons}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn btn-ghost" href="#/finder/1" style="padding:9px 16px">${icon('compass')} Angaben ändern</a>
      </div>
    </div>
    <div class="notice" style="margin-bottom:18px">${icon('info')}
      <div><strong>Datenherkunft.</strong> Schweizer Touren stammen aus den Skirouten von swisstopo und SAC (Höhenwerte berechnet), alle anderen sind nicht verifizierte Beispieldaten. Anfahrtszeiten sind aus der Luftlinie geschätzt (simuliert).
      Prüfe vor jeder Tour den aktuellen <a href="#/bedingungen">Lawinenlagebericht</a>.</div>
    </div>
    ${cards}
    ${excludedHtml}
  </div>`;

  container.querySelectorAll('[data-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSort = btn.dataset.sort;
      draw(container);
    });
  });
  bindFavButtons(container);
}
