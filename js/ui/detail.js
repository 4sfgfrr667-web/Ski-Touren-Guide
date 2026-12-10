/**
 * detail.js – Tourendetailseite
 * ------------------------------------------------------------
 * Zeigt alle Eigenschaften einer Tour, eine Karte mit dem Gipfelpunkt,
 * die Aufschlüsselung des Match-Scores (falls eine Suche existiert) und
 * Verknüpfungen zu Bedingungen und Packliste.
 */

import {
  icon, esc, mountainArt, favButton, bindFavButtons, levelBars, compassRose, simBadge,
  formatDuration, formatMinutes, COUNTRY, LEVEL_TEXT, DESCENT_TEXT, CROWD_TEXT, NO_DATA, isSourced, dataBadge, safeUrl,
} from './components.js';
import { getTourById, getStartorte, getTrack } from '../data/tourRepository.js';
import { getTourPhoto } from '../services/photo.js';
import { getSearch, hasSearch } from '../store/preferences.js';
import { resolveStart } from '../logic/search.js';
import { estimateTravelMinutes } from '../logic/travel.js';
import { exclusionReasons } from '../logic/filter.js';
import { scoreTour } from '../logic/matching.js';

function fact(iconName, label, value, badge = '') {
  return `<div class="card fact">${icon(iconName)}<div>
    <div class="fact-label">${label} ${badge}</div><div class="fact-value">${value}</div></div></div>`;
}

export function renderDetail(container, params) {
  const tour = getTourById(params.id);
  if (!tour) {
    container.innerHTML = `<div class="page empty">${icon('mountain')}<h2>Tour nicht gefunden</h2><a href="#/">Zur Startseite</a></div>`;
    return;
  }

  const prefs = getSearch();
  const start = resolveStart(prefs, getStartorte());
  const travelMin = estimateTravelMinutes(start, tour);

  /* ---- Match-Aufschlüsselung (nur wenn der Nutzer schon gesucht hat) ---- */
  let matchHtml = '';
  if (hasSearch()) {
    const reasons = exclusionReasons(tour, prefs, travelMin);
    const match = scoreTour(tour, prefs, travelMin);
    const rows = match.details.map((d) => `
      <tr><td>${esc(d.label)}<div class="muted" style="font-size:.8rem">${esc(d.text)}</div>
        <div class="bar"><span style="width:${d.score * 100}%"></span></div></td>
        <td>${d.points.toFixed(1)} / ${d.weight}</td></tr>`).join('');
    matchHtml = `
    <section class="card card-pad section">
      <div class="section-head"><h2>Warum diese Tour?</h2><span class="chip chip-orange">${Math.round(match.total)} % Match</span></div>
      ${reasons.length ? `<div class="notice" style="margin-bottom:12px">${icon('alert')}<div><strong>Für deine Angaben ausgeschlossen:</strong> ${reasons.map(esc).join('; ')}</div></div>` : ''}
      <table class="breakdown"><tbody>${rows}
        <tr><td><strong>Gesamt</strong></td><td>${match.total.toFixed(1)} / 100</td></tr></tbody></table>
      <p class="source-line">Regelbasierte Bewertung, siehe Dokumentation „Matching-Algorithmus“.</p>
    </section>`;
  }

  const sim = dataBadge(tour);
  const src = dataBadge(tour, 'Quelle');
  const q = tour.datenstatus.quelle;
  const dataNotice = isSourced(tour)
    ? `<div class="notice" style="margin:12px 0 20px">${icon('info')}
      <div><strong>Belegte Daten: ${esc(q.name)}</strong> (Route ${esc(String(q.routeId))}${q.sacId ? `, SAC-Nr. ${esc(String(q.sacId))}` : ''}).
      ${esc(tour.datenstatus.hinweis)} Lizenz: ${esc(q.lizenz)}.${q.attribution ? ` ${esc(q.attribution)}.` : ''} <a href="${safeUrl(q.url)}" target="_blank" rel="noopener">Datensatz ansehen</a></div></div>`
    : `<div class="notice" style="margin:12px 0 20px">${icon('info')}
      <div><strong>Nicht verifizierte Beispieldaten.</strong> ${esc(tour.datenstatus.hinweis)}</div></div>`;
  container.innerHTML = `
  <div class="page">
    <a class="back-link" href="${hasSearch() ? '#/ergebnisse' : '#/'}">${icon('back')} ${hasSearch() ? 'Zu den Ergebnissen' : 'Zur Startseite'}</a>
    <div class="detail-hero" id="detail-hero">${mountainArt(tour.id, { height: 450 })}${favButton(tour.id)}</div>

    <div class="detail-head">
      <div>
        <div class="eyebrow">${esc(COUNTRY[tour.land])} · ${esc(tour.gebiet)}</div>
        <h1 style="margin:0">${esc(tour.name)}</h1>
        <div class="muted">${esc(tour.region)}</div>
      </div>
    </div>

    ${dataNotice}

    <div class="detail-layout">
      <div>
        <div class="facts stagger">
          ${fact('up', 'Höhenmeter', `${tour.hoehenmeter} Hm`, sim)}
          ${fact('clock', 'Dauer', tour.tage > 1 ? `${tour.tage} Tage (ca. ${formatDuration(tour.dauerStunden)})` : `ca. ${formatDuration(tour.dauerStunden)}`, isSourced(tour) ? dataBadge(tour, 'Faustformel') : sim)}
          ${fact('flag', 'Gipfelhöhe', `${tour.gipfelhoehe} m`, sim)}
          ${fact('pin', 'Ausgangspunkt', `${esc(tour.ausgangspunkt.name)}<br><span class="muted" style="font-weight:400">${tour.ausgangspunkt.hoehe} m</span>`, isSourced(tour) ? src : sim)}
          ${fact('car', 'Anfahrt', travelMin != null ? `ca. ${formatMinutes(travelMin)}<br><span class="muted" style="font-weight:400">ab ${esc(start.name)}</span>` : 'kein Startort', simBadge('simuliert'))}
          ${fact('slope', 'Max. Hangneigung', `${tour.maxHangneigung}°`, sim)}
          ${fact('ski', 'Technik', `${levelBars(tour.technischeSchwierigkeit)} ${LEVEL_TEXT[tour.technischeSchwierigkeit]}${tour.sacSkala ? `<br><span class="muted" style="font-weight:400">SAC-Skala ${esc(tour.sacSkala)}</span>` : ''}${tour.technikGeschaetzt ? '<br><span class="muted" style="font-weight:400">aus der Steilheit geschätzt</span>' : ''}`, tour.technikGeschaetzt ? dataBadge(tour, 'geschätzt') : isSourced(tour) ? src : sim)}
          ${fact('group', 'Kondition', `${levelBars(tour.konditionelleSchwierigkeit)} ${LEVEL_TEXT[tour.konditionelleSchwierigkeit]}`, sim)}
          ${fact(tour.gletscher ? 'glacier' : 'mountain', 'Abfahrt', `${DESCENT_TEXT[tour.abfahrtscharakter] || NO_DATA}${tour.gletscher ? '<br><span style="color:var(--orange-dark)">Gletscher!</span>' : ''}`, tour.abfahrtscharakter ? sim : '')}
          ${fact('eye', 'Andrang', CROWD_TEXT[tour.frequentierung] || NO_DATA, tour.frequentierung ? sim : '')}
        </div>

        <section class="section">
          <h2>Beschreibung</h2>
          <p>${esc(tour.beschreibung)}</p>
        </section>

        ${matchHtml}
      </div>

      <aside>
        <section class="card card-pad section" style="margin-top:0">
          <h3>Exposition ${sim}</h3>
          <div style="display:flex;gap:16px;align-items:center">
            ${compassRose(tour.exposition)}
            <p class="muted" style="margin:0;font-size:.9rem">Hauptausrichtung der Hänge: <strong>${tour.exposition.join(', ')}</strong>.
            Die aktuelle Lawinengefahr je Exposition zeigt die Seite „Bedingungen“.</p>
          </div>
        </section>

        <section class="section">
          <h3>Lage ${isSourced(tour) ? dataBadge(tour, 'Quelle') : simBadge('Koordinaten ungefähr')}</h3>
          <div id="map" class="map card" role="region" aria-label="Karte"></div>
          <p class="source-line"><span id="map-note"></span> Karte: © OpenStreetMap-Mitwirkende, OpenTopoMap (CC-BY-SA)</p>
        </section>

        <div class="section" style="display:grid;gap:10px">
          <a class="btn btn-primary btn-block" href="#/bedingungen/${encodeURIComponent(tour.id)}">${icon('snow')} Aktuelle Bedingungen</a>
          <a class="btn btn-ghost btn-block" href="#/packliste/${encodeURIComponent(tour.id)}">${icon('backpack')} Packliste erstellen</a>
        </div>
      </aside>
    </div>
  </div>`;

  bindFavButtons(container);
  showPhoto(container, tour);
  drawMap(tour);
}

/** Zeichnet die Karte mit Leaflet (falls die Bibliothek geladen werden konnte). */
function drawMap(tour) {
  const el = document.getElementById('map');
  if (!window.L) {
    el.innerHTML = '<div class="empty">Karte nicht verfügbar (keine Internetverbindung?).</div>';
    return;
  }
  const { lat, lon } = tour.koordinaten;
  const map = window.L.map(el, { scrollWheelZoom: false }).setView([lat, lon], 12);
  window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 16,
    attribution: '© OpenStreetMap, © OpenTopoMap',
  }).addTo(map);
  window.L.circleMarker([lat, lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#E2711D', fillOpacity: 1 })
    .addTo(map).bindPopup(`${esc(tour.name)} (${tour.gipfelhoehe} m)`);
  const s = tour.ausgangspunkt.koordinaten;
  if (s) {
    window.L.circleMarker([s.lat, s.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#182F40', fillOpacity: 1 })
      .addTo(map).bindPopup(`Ausgangspunkt: ${esc(tour.ausgangspunkt.name)}`);
    map.fitBounds([[lat, lon], [s.lat, s.lon]], { padding: [40, 40], maxZoom: 13 });
  }
  // Spurverlauf aus der Quelle (nur bei belegten Touren)
  getTrack(tour.id).then((track) => {
    if (!track || !document.body.contains(el)) return;
    const line = window.L.polyline(track, { color: '#E2711D', weight: 4, opacity: 0.9 }).addTo(map)
      .bindTooltip('Spurverlauf laut Quelle');
    line.bringToBack();
    map.fitBounds(line.getBounds(), { padding: [30, 30] });
    const note = document.getElementById('map-note');
    if (note) note.textContent = 'Orange: Spurverlauf laut Quelle (vereinfacht auf ca. 10 m). Die Spur im Gelände richtet sich nach den aktuellen Verhältnissen.';
  });
}

/** Foto aus Wikimedia Commons über die gezeichnete Landschaft legen, sobald eines gefunden und geladen ist. */
function showPhoto(container, tour) {
  const hero = container.querySelector('#detail-hero');
  if (!hero) return;
  getTourPhoto(tour).then((photo) => {
    if (!photo || !hero.isConnected) return;
    const img = new Image();
    img.onload = () => {
      if (!hero.isConnected || hero.querySelector('.hero-photo')) return;
      img.className = 'hero-photo';
      img.alt = `Foto: ${tour.name}`;
      hero.insertAdjacentElement('afterbegin', img);
      hero.insertAdjacentHTML('beforeend', `<div class="photo-credit">Foto${photo.nameHit ? '' : ' aus der Umgebung des Gipfels'}: ${esc(photo.artist)} · ${esc(photo.license)} · <a href="${safeUrl(photo.page)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a></div>`);
    };
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.src = photo.url;
  });
}
