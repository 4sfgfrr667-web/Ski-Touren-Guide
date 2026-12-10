/**
 * conditions.js – Aktuelle Bedingungen (Live-Daten)
 * ------------------------------------------------------------
 * Zeigt für eine gewählte Tour:
 *   - Lawinenlagebericht (Lawinen.report / EAWS-Warndienste)
 *   - Wetter & Schnee (GeoSphere Austria, Open-Meteo)
 *   - Exposition der Tour im Vergleich zu den Lawinenproblemen
 *
 * Regeln der Darstellung:
 *   - Jeder Wert nennt seine Quelle und den Zeitpunkt.
 *   - Fehlende Werte heißen "nicht verfügbar" und werden unten aufgelistet.
 */

import { icon, esc, compassRose, formatDateTime, COUNTRY, dataBadge, safeUrl } from './components.js';
import { getAllTours, getTourById, getTrack } from '../data/tourRepository.js';
import { getFavorites } from '../store/preferences.js';
import { navigate } from '../router.js';
import { groupByCountry, searchTours } from '../logic/tourLookup.js';
import { getAvalancheReport, cleanText } from '../services/avalanche.js';
import { getGeoSphere, getOpenMeteo, degToCompass } from '../services/weather.js';

const DANGER_COLORS = ['#E2E9EE', 'var(--danger-1)', 'var(--danger-2)', 'var(--danger-3)', 'var(--danger-4)', 'var(--danger-5)'];
const NA = 'nicht verfügbar';

/* ------------------------------------------------------------------
 * Tourauswahl: Suchfeld, Auswahlliste (nach Ländern, alphabetisch), Karte
 * ------------------------------------------------------------------ */
function tourSelect(selectedId) {
  const groups = groupByCountry(getAllTours()).map((g) => `<optgroup label="${esc(g.name)}">
    ${g.tours.map((t) => `<option value="${t.id}" ${t.id === selectedId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
  </optgroup>`).join('');
  return `<div class="cond-picker">
    <div class="cond-search">
      <label class="visually-hidden" for="cond-search">Tour suchen</label>
      <input type="search" class="input" id="cond-search" placeholder="Tour suchen: Name, Ort oder Region" autocomplete="off"
        role="combobox" aria-expanded="false" aria-controls="cond-hits">
      <ul class="cond-hits" id="cond-hits" role="listbox" hidden></ul>
    </div>
    <label class="visually-hidden" for="cond-tour">Tour aus der Liste wählen</label>
    <select class="input" id="cond-tour">${selectedId ? '' : '<option value="">… oder aus der Liste wählen</option>'}${groups}</select>
  </div>`;
}

function mapHtml() {
  return `<section class="section">
    <div id="cond-map" class="map cond-map" role="region" aria-label="Karte aller Touren"></div>
    <p class="source-line">Alle Touren auf der Karte. Mit Mausrad oder zwei Fingern zoomen, Punkt antippen für die Bedingungen.
      Karte: © OpenStreetMap-Mitwirkende, OpenTopoMap (CC-BY-SA)</p>
  </section>`;
}

function bindPicker(container) {
  container.querySelector('#cond-tour').addEventListener('change', (e) => { if (e.target.value) navigate(`/bedingungen/${e.target.value}`); });
  const input = container.querySelector('#cond-search');
  const list = container.querySelector('#cond-hits');
  let hits = [];
  const show = () => {
    hits = searchTours(getAllTours(), input.value);
    list.hidden = input.value.trim() === '';
    input.setAttribute('aria-expanded', String(!list.hidden));
    list.innerHTML = hits.length
      ? hits.map((t) => `<li role="option"><a href="#/bedingungen/${t.id}"><strong>${esc(t.name)}</strong>
          <span class="muted">${esc(COUNTRY[t.land])} · ab ${esc(t.ausgangspunkt.name)}</span></a></li>`).join('')
      : '<li class="muted" style="padding:10px 14px">Keine Tour gefunden.</li>';
  };
  input.addEventListener('input', show);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && hits[0]) navigate(`/bedingungen/${hits[0].id}`);
    if (e.key === 'Escape') { input.value = ''; show(); }
  });
}

/** Karte mit allen Touren (Leaflet). Gewählte Tour orange, alle anderen blau. */
function drawOverviewMap(selected) {
  const el = document.getElementById('cond-map');
  if (!el) return;
  if (!window.L) {
    el.innerHTML = '<div class="empty">Karte nicht verfügbar (keine Internetverbindung?).</div>';
    return;
  }
  const map = window.L.map(el, { scrollWheelZoom: true });
  window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 16, attribution: '© OpenStreetMap, © OpenTopoMap',
  }).addTo(map);
  const points = [];
  getAllTours().forEach((t) => {
    const { lat, lon } = t.koordinaten;
    points.push([lat, lon]);
    const isSel = selected && t.id === selected.id;
    window.L.circleMarker([lat, lon], {
      radius: isSel ? 10 : 6, color: '#fff', weight: isSel ? 3 : 1.5,
      fillColor: isSel ? '#E2711D' : '#2E6E9E', fillOpacity: 0.95,
    }).addTo(map)
      .bindTooltip(esc(t.name))
      .on('click', () => navigate(`/bedingungen/${t.id}`));
  });
  if (selected) {
    map.setView([selected.koordinaten.lat, selected.koordinaten.lon], 9);
    getTrack(selected.id).then((track) => {
      if (track && document.body.contains(el)) {
        window.L.polyline(track, { color: '#E2711D', weight: 3, opacity: 0.9 }).addTo(map).bindTooltip('Spurverlauf laut Quelle');
      }
    });
  }
  else map.fitBounds(points, { padding: [24, 24] });
}

export function renderConditions(container, params) {
  const tour = params.id ? getTourById(params.id) : null;

  // Ohne Tour: Auswahl anbieten (Merkliste zuerst)
  if (!tour) {
    const favs = getFavorites().map(getTourById).filter(Boolean);
    container.innerHTML = `
    <div class="page" style="max-width:760px">
      <div class="page-head"><div><div class="eyebrow">Live-Daten</div>
      <h1>Aktuelle Bedingungen</h1></div><img class="page-art" src="assets/art-bedingungen.png" alt="" aria-hidden="true" width="446" height="520"></div>
      <p class="muted">Lawinenlage, Wetter und Schnee für den Gipfelbereich einer Tour. Ausschließlich aus offiziellen bzw. dokumentierten Quellen.</p>
      ${tourSelect(null)}
      ${mapHtml()}
      ${favs.length ? `<section class="section"><h3>Aus deiner Merkliste</h3><div class="chips">
        ${favs.map((t) => `<a class="chip chip-dark" href="#/bedingungen/${t.id}" style="text-decoration:none">${icon('heart')} ${esc(t.name)}</a>`).join('')}</div></section>` : ''}
      <section class="section card card-pad">
        <h3>Datenquellen</h3>
        <ul style="margin:0;padding-left:18px;font-size:.92rem">
          <li><strong>Lawinenlagebericht:</strong> <a href="https://lawinen.report" target="_blank" rel="noopener">Lawinen.report</a>, Datenserver mit den Berichten aller EAWS-Warndienste (u. a. LWD Tirol, LWD Salzburg, LWD Bayern, SLF, Südtirol, Aostatal)</li>
          <li><strong>Wetter:</strong> <a href="https://data.hub.geosphere.at" target="_blank" rel="noopener">GeoSphere Austria</a>, Modell im 1-km-Raster</li>
          <li><strong>Schneehöhe, Sicht, Vorschau:</strong> <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a>, Modellwerte</li>
        </ul>
      </section>
    </div>`;
    bindPicker(container);
    drawOverviewMap(null);
    return;
  }

  container.innerHTML = `
  <div class="page">
    <a class="back-link" href="#/tour/${tour.id}">${icon('back')} Zur Tour</a>
    <div class="page-head"><div><div class="eyebrow">Aktuelle Bedingungen</div>
    <h1 style="margin-bottom:4px">${esc(tour.name)}</h1></div><img class="page-art" src="assets/art-bedingungen.png" alt="" aria-hidden="true" width="446" height="520"></div>
    <p class="muted" style="margin-bottom:12px">${esc(tour.region)} · Gipfel ${tour.gipfelhoehe} m · Ausgangspunkt ${tour.ausgangspunkt.hoehe} m</p>
    <div style="margin-bottom:18px">${tourSelect(tour.id)}</div>
    <div class="cond-grid">
      <section class="card card-pad" id="avalanche"><h2>Lawinenlage</h2><div class="loader">Lagebericht wird geladen …</div></section>
      <section class="card card-pad" id="weather"><h2>Wetter & Schnee</h2><div class="loader">Wetterdaten werden geladen …</div></section>
    </div>
    <section class="card card-pad section" id="aspects"></section>
    ${mapHtml()}
    <section class="section" id="missing"></section>
    <p class="footer-note">Abgerufen: ${formatDateTime(new Date().toISOString())}. Die Daten werden bei jedem Aufruf neu geladen und nicht gespeichert.
      Die Beurteilung vor Ort und die eigene Tourenplanung ersetzt diese Seite nicht.</p>
  </div>`;

  bindPicker(container);
  drawOverviewMap(tour);
  // Kennzeichen dieses Aufrufs: Nur seine eigenen Antworten dürfen gezeichnet werden
  const token = String(Date.now()) + Math.random();
  container.dataset.loadToken = token;
  loadAll(container, tour, token);
}

async function loadAll(container, tour, token) {
  const { lat, lon } = tour.koordinaten;
  const [lawine, geo, om] = await Promise.all([
    getAvalancheReport(tour),
    getGeoSphere(lat, lon),
    getOpenMeteo(lat, lon, tour.gipfelhoehe),
  ]);
  // Hat der Nutzer inzwischen eine andere Seite oder Tour geöffnet, nichts mehr zeichnen –
  // sonst stünde z. B. der Lawinenbericht von Tour A auf der Seite von Tour B.
  if (container.dataset.loadToken !== token || !container.querySelector('#avalanche')) return;

  const missing = [];
  container.querySelector('#avalanche').innerHTML = avalancheHtml(lawine, tour, missing);
  container.querySelector('#weather').innerHTML = weatherHtml(geo, om, missing);
  container.querySelector('#aspects').innerHTML = aspectsHtml(lawine, tour);
  container.querySelector('#missing').innerHTML = missing.length
    ? `<div class="notice">${icon('info')}<div><strong>Fehlende Daten:</strong><ul style="margin:6px 0 0;padding-left:18px">
        ${missing.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div></div>`
    : `<div class="notice notice-green">${icon('check')}<div>Alle angezeigten Werte stammen aus den genannten Quellen. Es fehlen keine Daten.</div></div>`;
}

/* ---------------- Lawinen ---------------- */
function avalancheHtml(r, tour, missing) {
  if (!r.verfuegbar) {
    missing.push(`Lawinenlagebericht: ${r.grund}`);
    return `<h2>Lawinenlage</h2>
      <p><strong>Kein Lagebericht verfügbar.</strong> ${esc(r.grund)}</p>
      <p><a href="https://lawinen.report" target="_blank" rel="noopener">Lawinen.report öffnen</a></p>`;
  }
  const ratings = r.ratings.map((x) => `<li style="display:flex;gap:10px;align-items:center;padding:6px 0;${x.betrifftTour ? '' : 'opacity:.55'}">
      <span class="danger-badge" style="width:26px;height:26px;font-size:.95rem;border-radius:7px;background:${DANGER_COLORS[x.level]}">${x.level || '–'}</span>
      ${esc(x.text)} · ${esc(x.hoehe)}${x.tageszeit && x.tageszeit !== 'all_day' ? ` (${x.tageszeit === 'earlier' ? 'vormittags' : 'nachmittags'})` : ''}</li>`).join('');

  const problems = r.problems.length ? r.problems.map((p) => `
      <div class="problem">
        ${compassRose([], p.expositionen, 70)}
        <div><strong>${esc(p.typ)}</strong><div class="muted" style="font-size:.88rem">${esc(p.hoehe)} · ${esc(p.expositionen.join(', ')) || 'alle Expositionen'}</div>
        ${p.tourBetroffen ? `<span class="chip chip-orange" style="margin-top:6px">${icon('alert')} betrifft Exposition & Höhe der Tour</span>` : ''}</div>
      </div>`).join('') : '<p class="muted">Keine Lawinenprobleme angegeben.</p>';

  if (!r.highlights) missing.push('Lawinenlagebericht: keine Kurzzusammenfassung (Highlights) im Bericht enthalten');

  return `
    <h2>Lawinenlage</h2>
    <div class="danger-row">
      <span class="danger-badge" style="background:${DANGER_COLORS[r.maxStufe]}">${r.maxStufe || '–'}</span>
      <div><div style="font-weight:600;font-size:1.1rem">${r.maxStufe ? `Gefahrenstufe ${r.maxStufe}: ` : 'Ohne Gefahrenstufe: '}${esc(r.maxStufeText)}</div>
      <div class="muted" style="font-size:.88rem">höchste Stufe im Höhenbereich der Tour (${tour.ausgangspunkt.hoehe}–${tour.gipfelhoehe} m)</div></div>
    </div>
    <ul class="check-list" style="margin:12px 0">${ratings}</ul>
    ${r.highlights ? `<p class="bulletin-text"><strong>${esc(cleanText(r.highlights))}</strong></p>` : ''}
    <h3 style="margin-top:14px">Lawinenprobleme</h3>
    ${problems}
    ${r.tendenz ? `<p class="bulletin-text" style="margin-top:12px"><strong>Tendenz:</strong> ${esc(cleanText(r.tendenz))}</p>` : ''}
    ${r.kommentar || r.schneedecke ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:600;color:var(--green-800)">Ausführlicher Bericht</summary>
      ${r.kommentar ? `<p class="bulletin-text" style="white-space:pre-line;margin-top:8px">${esc(cleanText(r.kommentar))}</p>` : ''}
      ${r.schneedecke ? `<p class="bulletin-text" style="white-space:pre-line"><strong>Schneedecke:</strong> ${esc(cleanText(r.schneedecke))}</p>` : ''}</details>` : ''}
    <p class="source-line">Quelle: <a href="${safeUrl(r.quelleWebseite, 'https://lawinen.report')}" target="_blank" rel="noopener">${esc(r.quelle)}</a> über Lawinen.report ·
      Region ${esc(r.regionId)}${r.regionName ? ` (${esc(r.regionName)})` : ''} · veröffentlicht ${formatDateTime(r.veroeffentlicht)} ·
      gültig bis ${formatDateTime(r.gueltigBis)} · <a href="${safeUrl(r.datenUrl)}" target="_blank" rel="noopener">Rohdaten</a></p>`;
}

/* ---------------- Wetter ---------------- */
function wxTile(iconName, label, value, source) {
  const na = value == null;
  return `<div class="card wx">${icon(iconName)}
    <div class="fact-label" style="margin-top:6px">${label}</div>
    <div class="wx-value ${na ? 'na' : ''}">${na ? NA : value}</div>
    <div class="source-line" style="margin-top:2px">${source}</div></div>`;
}

const round = (v, d = 0) => (v == null ? null : Number(v).toFixed(d).replace('.', ','));

function weatherHtml(geo, om, missing) {
  if (!geo.verfuegbar) missing.push(`GeoSphere Austria: ${geo.grund}`);
  if (!om.verfuegbar) missing.push(`Open-Meteo: ${om.grund}`);
  const g = geo.verfuegbar ? geo : {};
  const o = om.verfuegbar ? om : {};

  // Fehlende Einzelwerte sammeln (nur wenn die Quelle grundsätzlich geantwortet hat)
  const geoFields = [['Temperatur', g.temperatur], ['Wind', g.windKmh], ['Böen', g.boeenKmh],
    ['Bewölkung', g.bewoelkung], ['Neuschnee-Prognose 24 h', g.neuschneePrognose24hMm]];
  const omFields = [['Schneehöhe', o.schneehoeheCm], ['Sichtweite', o.sichtM], ['Neuschnee letzte 24 h', o.neuschnee24hCm]];
  if (geo.verfuegbar) geoFields.filter(([, v]) => v == null).forEach(([n]) => missing.push(`${n}: GeoSphere liefert für diesen Punkt keinen Wert`));
  if (om.verfuegbar) omFields.filter(([, v]) => v == null).forEach(([n]) => missing.push(`${n}: Open-Meteo liefert für diesen Punkt keinen Wert`));

  const GS = 'GeoSphere · Modell';
  const OM = 'Open-Meteo · Modell';
  const tiles = [
    wxTile('temp', 'Temperatur', g.temperatur != null ? `${round(g.temperatur, 1)} °C` : null, GS),
    wxTile('wind', 'Wind', g.windKmh != null ? `${round(g.windKmh)} km/h <small style="font-family:var(--font-body)">aus ${degToCompass(g.windRichtungGrad)}</small>` : null, GS),
    wxTile('wind', 'Böen', g.boeenKmh != null ? `${round(g.boeenKmh)} km/h` : null, GS),
    wxTile('sun', 'Bewölkung', g.bewoelkung != null ? `${round(g.bewoelkung)} %` : null, GS),
    wxTile('snow', 'Neuschnee letzte 24 h', o.neuschnee24hCm != null ? `${round(o.neuschnee24hCm, 1)} cm` : null, OM),
    wxTile('snow', 'Neuschnee nächste 24 h', g.neuschneePrognose24hMm != null ? `${round(g.neuschneePrognose24hMm, 1)} mm <small style="font-family:var(--font-body)">Wasserwert</small>` : null, GS),
    wxTile('layers', 'Schneehöhe', o.schneehoeheCm != null ? `${round(o.schneehoeheCm)} cm` : null, OM),
    wxTile('eye', 'Sichtweite', o.sichtM != null ? (o.sichtM >= 10000 ? `> 10 km` : `${round(o.sichtM / 1000, 1)} km`) : null, OM),
  ].join('');

  const forecast = o.vorschau && o.vorschau.length ? `
    <h3 style="margin-top:18px">Vorschau Gipfelbereich</h3>
    <div class="forecast">${o.vorschau.map((d, i) => `<div>
      <div class="fact-label">${i === 0 ? 'Heute' : new Date(d.datum).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}</div>
      <div style="font-weight:600;margin:4px 0">${d.wetter ?? NA}</div>
      <div style="font-size:.85rem">${d.tMin != null ? `${round(d.tMin)}° / ${round(d.tMax)}°` : NA}</div>
      <div style="font-size:.85rem">${d.neuschneeCm != null ? `${round(d.neuschneeCm, 1)} cm Neuschnee` : ''}</div>
      <div style="font-size:.8rem" class="muted">${d.windMaxKmh != null ? `Wind bis ${round(d.windMaxKmh)} km/h${d.windRichtung ? ` aus ${d.windRichtung}` : ''}` : ''}</div>
    </div>`).join('')}</div>` : '';

  return `
    <h2>Wetter & Schnee</h2>
    <div class="wx-grid">${tiles}</div>
    ${forecast}
    <p class="source-line">GeoSphere Austria (Datensatz nwp-v2-1h-1km)${g.zeitpunkt ? `, Stundenwert ${formatDateTime(g.zeitpunkt)}, Modelllauf ${formatDateTime(g.modelllauf)}` : ''} ·
      <a href="${safeUrl(geo.url)}" target="_blank" rel="noopener">Rohdaten</a><br>
      Open-Meteo (Temperatur auf Gipfelhöhe umgerechnet)${o.zeitpunkt ? `, Stand ${formatDateTime(o.zeitpunkt)}` : ''} ·
      <a href="${safeUrl(om.url)}" target="_blank" rel="noopener">Rohdaten</a><br>
      Alle Wetterwerte sind berechnete Modellwerte, keine Messungen. GeoSphere-Werte gelten für die Höhe des nächstgelegenen Modell-Gitterpunkts (1-km-Raster) und können daher von der Gipfelhöhe abweichen. Die Open-Meteo-Vorschau ist auf die Gipfelhöhe umgerechnet.</p>`;
}

/* ---------------- Exposition ---------------- */
function aspectsHtml(r, tour) {
  const warn = r.verfuegbar ? [...new Set(r.problems.filter((p) => p.tourBetroffen).flatMap((p) => p.expositionen))] : [];
  const overlap = tour.exposition.filter((e) => warn.includes(e));
  return `
    <h2>Exposition der Hänge</h2>
    <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
      ${compassRose(tour.exposition, warn, 140)}
      <div style="flex:1;min-width:220px">
        <p style="margin-bottom:6px">Haupthänge der Tour: <strong>${tour.exposition.join(', ')}</strong> ${dataBadge(tour)}</p>
        ${!r.verfuegbar ? '<p class="muted">Ohne Lagebericht ist kein Abgleich möglich.</p>'
    : overlap.length
      ? `<p style="color:var(--orange-dark)"><strong>Achtung:</strong> Die Expositionen ${overlap.join(', ')} der Tour liegen laut Lagebericht in einem Bereich mit Lawinenproblem (orange markiert).</p>`
      : '<p>Die Haupt-Expositionen der Tour liegen laut Lagebericht nicht in den genannten Problembereichen. Das bedeutet <strong>nicht</strong>, dass die Tour sicher ist.</p>'}
        <p class="source-line">Blau: Exposition der Tour · Orange: Überschneidung mit Lawinenproblem im Höhenbereich der Tour</p>
      </div>
    </div>`;
}
