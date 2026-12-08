/**
 * components.js – wiederverwendbare Bausteine der Benutzeroberfläche
 * ------------------------------------------------------------
 * Alles, was auf mehreren Seiten gleich aussehen soll, steht hier:
 * Icons, Berg-Illustrationen, Tourenkarte, Schwierigkeitsbalken,
 * Kompassrose (Exposition) und kleine Formatierungshilfen.
 *
 * Die Bausteine liefern HTML als Text (Template-Strings). Die Seiten
 * setzen diesen Text dann in die Seite ein.
 */

import { isFavorite, toggleFavorite } from '../store/preferences.js';

/* ------------------------------------------------------------------
 * Sicherheit: Text, der aus Daten stammt, wird "escaped", damit z. B.
 * ein "<" im Tournamen nie als HTML-Befehl interpretiert wird.
 * ------------------------------------------------------------------ */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/* ------------------------------------------------------------------
 * Icons – schlichte Linien-Icons als SVG (eigene Zeichnung, keine
 * externe Bibliothek nötig).
 * ------------------------------------------------------------------ */
const ICON_PATHS = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  mountain: '<path d="m2.5 19.5 7-12 4.5 7.5 2.5-3.5 5 8z"/><path d="m7.4 11.2 2.1 1.6 1.8-1.4"/>',
  snow: '<path d="M12 2.5v19M4 7l16 10M20 7 4 17"/><path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/>',
  backpack: '<path d="M6 9a6 6 0 0 1 12 0v11.5H6z"/><path d="M9.5 4.5V3h5v1.5"/><path d="M9 14h6v3H9z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  up: '<path d="M4 19 10 9l3 5 2-3 5 8z"/><path d="M17 3v5M14.5 5.5 17 3l2.5 2.5"/>',
  car: '<path d="M4 16.5V12l2-5h12l2 5v4.5"/><path d="M3 16.5h18"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.1"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 14h15a3 3 0 1 1-3 3"/>',
  temp: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  back: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  next: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  slope: '<path d="M3 20h18L3 6z"/><path d="M8 20a5 5 0 0 0-1.6-3.6"/>',
  group: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.8-3.2 3.1-4.8 6-4.8s5.2 1.6 6 4.8"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17.5 14.9c1.8.6 3 2.1 3.5 4.6"/>',
  ski: '<path d="m4 20 16-16"/><path d="M8 20 20 8"/><path d="M3 19.5c.3 1 1 1.5 2 1.3M7 19.5c.3 1 1 1.5 2 1.3"/>',
  glacier: '<path d="m2.5 18 5-9 3 4 3-6 8 11z"/><path d="M6 18l2-3 2 3M13 18l2.5-4 2.5 4"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4.5V11h-6.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.1M4.5 12h.1M4.5 17.5h.1"/>',
  map: '<path d="m3 6 6-2.5 6 2.5 6-2.5V18l-6 2.5L9 18l-6 2.5z"/><path d="M9 3.5V18M15 6v14.5"/>',
};

export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

/* ------------------------------------------------------------------
 * Berg-Illustrationen
 * ------------------------------------------------------------------
 * Statt Fotos (Bildrechte!) zeichnet die App für jede Tour eine eigene
 * Berglandschaft als Vektorgrafik (SVG). Ein "Zufallsgenerator mit
 * Startwert" (seed) sorgt dafür, dass dieselbe Tour IMMER dasselbe
 * Bild bekommt, verschiedene Touren aber verschiedene Bilder.
 * ------------------------------------------------------------------ */

/** Erzeugt aus einem Text eine feste Zahl (Hash). */
function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Einfacher, reproduzierbarer Zufallsgenerator (Mulberry32). */
function seededRandom(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Gebirgskamm per "Mittelpunkt-Verschiebung": ergibt natürlich wirkende Grate. */
function ridgePoints(rand, width, baseY, amplitude) {
  let pts = [[0, baseY - rand() * amplitude], [width, baseY - rand() * amplitude]];
  let spread = amplitude;
  for (let level = 0; level < 7; level++) {
    const next = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      next.push(pts[i], [(x1 + x2) / 2, (y1 + y2) / 2 + (rand() - 0.5) * spread]);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
    spread *= 0.52;
  }
  return pts;
}

const PALETTES = [
  { name: 'morgen', sky: ['#182F40', '#738694', '#F1C9A1'], sun: '#FBE7D5', layers: ['#8696A2', '#476377', '#182F40'], snow: '#FFF8EE' },
  { name: 'mittag', sky: ['#5E8695', '#B9CDCF', '#F2EEE4'], sun: '#FFFDF6', layers: ['#9BABB7', '#597385', '#1D384C'], snow: '#FFFFFF' },
  { name: 'abend', sky: ['#112635', '#475762', '#E2711D'], sun: '#FBD3A8', layers: ['#586772', '#2E4556', '#112635'], snow: '#F7E6D6' },
  { name: 'daemmerung', sky: ['#0C1922', '#1D384C', '#698395'], sun: '#EFE8DA', layers: ['#486071', '#253E50', '#0C1922'], snow: '#E2E9EE' },
];

let artCounter = 0;

/**
 * Liefert eine SVG-Berglandschaft.
 * @param {string} seedText  z. B. die Tour-ID
 * @param {object} opts      { height: Höhe des Bildes, foreground: Schneefeld vorne }
 */
export function mountainArt(seedText, opts = {}) {
  const W = 800;
  const H = opts.height || 400;
  const rand = seededRandom(hashString(seedText));
  const pal = opts.palette != null ? PALETTES[opts.palette] : PALETTES[Math.floor(rand() * PALETTES.length)];
  const id = `art${++artCounter}`;

  const sunX = 120 + rand() * 560;
  const sunY = H * (0.18 + rand() * 0.16);

  const layerSvg = pal.layers.map((color, i) => {
    const baseY = H * (0.55 + i * 0.13);
    const amp = H * (0.5 - i * 0.1);
    const pts = ridgePoints(rand, W, baseY, amp);
    const top = Math.min(...pts.map((p) => p[1]));
    const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L') + ` L${W},${H} L0,${H} Z`;
    // Verlauf: oben Schnee, unten Fels/Wald → wirkt wie verschneite Gipfel
    const snowEnd = i === pal.layers.length - 1 ? 0.18 : 0.32;
    return `
      <linearGradient id="${id}g${i}" x1="0" y1="${top}" x2="0" y2="${baseY + 40}" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="${pal.snow}" stop-opacity="${0.95 - i * 0.12}"/>
        <stop offset="${snowEnd}" stop-color="${color}"/>
        <stop offset="1" stop-color="${color}"/>
      </linearGradient>
      <path d="${d}" fill="url(#${id}g${i})"/>`;
  }).join('');

  const foreground = opts.foreground
    ? `<path d="M0,${H * 0.9} C${W * 0.3},${H * 0.8} ${W * 0.6},${H * 0.95} ${W},${H * 0.84} L${W},${H} L0,${H} Z" fill="${opts.foreground}"/>`
    : '';

  return `
  <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration einer Berglandschaft">
    <defs>
      <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal.sky[0]}"/>
        <stop offset="0.6" stop-color="${pal.sky[1]}"/>
        <stop offset="1" stop-color="${pal.sky[2]}"/>
      </linearGradient>
      <radialGradient id="${id}glow">
        <stop offset="0" stop-color="${pal.sun}" stop-opacity="0.9"/>
        <stop offset="1" stop-color="${pal.sun}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${id}sky)"/>
    <circle cx="${sunX}" cy="${sunY}" r="${H * 0.28}" fill="url(#${id}glow)"/>
    <circle cx="${sunX}" cy="${sunY}" r="${H * 0.055}" fill="${pal.sun}"/>
    ${layerSvg}
    ${foreground}
  </svg>`;
}

/* ------------------------------------------------------------------
 * Kleine Darstellungshilfen
 * ------------------------------------------------------------------ */

export const LEVEL_TEXT = { 1: 'leicht', 2: 'mittel', 3: 'schwierig', 4: 'sehr schwierig' };
export const COUNTRY = { AT: 'Österreich', DE: 'Deutschland', CH: 'Schweiz', IT: 'Italien' };
export const DESCENT_TEXT = { offen: 'Offene Hänge', wald: 'Wald & Lichtungen', gletscher: 'Gletscher', steil: 'Steil & Rinnen' };
export const CROWD_TEXT = { niedrig: 'wenig begangen', mittel: 'mäßig begangen', hoch: 'stark begangen' };
/**
 * Sichere Linkadresse für Daten von außen (Lageberichte, Datensätze):
 * nur http(s)-Adressen, sonst ein harmloser Ersatz. Verhindert, dass eine
 * manipulierte Quelle z. B. einen "javascript:"-Link einschleust.
 */
export function safeUrl(url, fallback = '#') {
  try {
    const u = new URL(String(url));
    return u.protocol === 'https:' || u.protocol === 'http:' ? esc(u.href) : fallback;
  } catch {
    return fallback;
  }
}

export const NO_DATA = 'keine Angabe in der Quelle';

/** Stammt die Tour aus einer belegten Quelle (statt Beispieldaten)? */
export function isSourced(tour) {
  return Boolean(tour.datenstatus && tour.datenstatus.verifiziert && tour.datenstatus.quelle);
}

/** Kennzeichnung je nach Herkunft: Beispielwert oder aus Quelle berechnet. */
export function dataBadge(tour, sourcedText = 'berechnet') {
  return isSourced(tour)
    ? `<span class="badge-src" title="Aus offener Quelle abgeleitet – siehe Datenquelle">${esc(sourcedText)}</span>`
    : simBadge('Beispielwert');
}

/** Schwierigkeit als 4 Balken (z. B. ▮▮▯▯). */
export function levelBars(value, max = 4) {
  let html = '<span class="level" aria-hidden="true">';
  for (let i = 1; i <= max; i++) html += `<i class="${i <= value ? 'on' : ''}"></i>`;
  return html + `</span> <span class="visually-hidden">${value} von ${max}</span>`;
}

export function formatDuration(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m ? `${h}:${String(m).padStart(2, '0')} h` : `${h} h`;
}

export function formatMinutes(min) {
  if (min == null) return '–';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

export function formatDateTime(iso) {
  if (!iso) return 'unbekannt';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unbekannt';
  return d.toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
}

/** Kennzeichnung für Beispiel- oder geschätzte Werte. */
export function simBadge(text = 'Beispielwert') {
  return `<span class="badge-sim" title="Nicht verifiziert – siehe Datenhinweis">${esc(text)}</span>`;
}

/** Kreisförmige Prozentanzeige für den Match-Score. */
export function scoreRing(percent) {
  const r = 10;
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, percent)) / 100) * c;
  return `<svg class="score-ring" viewBox="0 0 26 26" aria-hidden="true">
    <circle class="bg" cx="13" cy="13" r="${r}"/>
    <circle class="fg" cx="13" cy="13" r="${r}" stroke-dasharray="${filled} ${c}"/>
  </svg>`;
}

/**
 * Kompassrose mit 8 Sektoren (N, NO, O, SO, S, SW, W, NW).
 * on   = Expositionen der Tour (grün)
 * warn = Expositionen mit Lawinenproblem laut Lagebericht (orange)
 */
const DIRS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
export function compassRose(on = [], warn = [], size = 120) {
  const cx = 60, cy = 60, rOut = 54, rIn = 18;
  const sectors = DIRS.map((dir, i) => {
    const a1 = ((i * 45 - 22.5 - 90) * Math.PI) / 180;
    const a2 = ((i * 45 + 22.5 - 90) * Math.PI) / 180;
    const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    const cls = warn.includes(dir) && on.includes(dir) ? 'warn' : warn.includes(dir) && !on.length ? 'warn' : on.includes(dir) ? 'on' : '';
    const d = `M${p(rIn, a1)} L${p(rOut, a1)} A${rOut},${rOut} 0 0 1 ${p(rOut, a2)} L${p(rIn, a2)} A${rIn},${rIn} 0 0 0 ${p(rIn, a1)} Z`;
    const la = ((i * 45 - 90) * Math.PI) / 180;
    return `<path class="sector ${cls}" d="${d}"><title>${dir}</title></path>
            <text x="${(cx + 36 * Math.cos(la)).toFixed(1)}" y="${(cy + 36 * Math.sin(la)).toFixed(1)}" ${cls ? 'fill="#fff"' : ''}>${dir}</text>`;
  }).join('');
  return `<svg class="compass" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Exposition: ${on.join(', ') || 'keine Angabe'}">${sectors}</svg>`;
}

/* ------------------------------------------------------------------
 * Merk-Button (Herz) – funktioniert überall gleich
 * ------------------------------------------------------------------ */
export function favButton(tourId) {
  const fav = isFavorite(tourId);
  return `<button class="fav-btn ${fav ? 'is-fav' : ''}" data-fav="${esc(tourId)}"
            aria-pressed="${fav}" aria-label="${fav ? 'Von Merkliste entfernen' : 'Auf Merkliste setzen'}">${icon('heart')}</button>`;
}

/** Aktiviert alle Merk-Buttons innerhalb eines Bereichs. */
export function bindFavButtons(root, onChange) {
  root.querySelectorAll('[data-fav]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const nowFav = toggleFavorite(btn.dataset.fav);
      btn.classList.toggle('is-fav', nowFav);
      btn.setAttribute('aria-pressed', nowFav);
      btn.setAttribute('aria-label', nowFav ? 'Von Merkliste entfernen' : 'Auf Merkliste setzen');
      if (onChange) onChange(btn.dataset.fav, nowFav);
    });
  });
}

/* ------------------------------------------------------------------
 * Tourenkarte – einheitliche Darstellung einer Tour in Listen
 * @param tour     Tour-Objekt aus der Datenbank
 * @param extra    { score: 0–100, travelMin: Minuten }
 * ------------------------------------------------------------------ */
export function tourCard(tour, extra = {}) {
  const score = extra.score != null
    ? `<span class="score score-pill">${scoreRing(extra.score)}${Math.round(extra.score)} % Match</span>`
    : '';
  const travel = extra.travelMin != null ? formatMinutes(extra.travelMin) : '–';
  return `
  <a class="card tour-card" href="#/tour/${encodeURIComponent(tour.id)}">
    <div class="tour-card-art">
      ${mountainArt(tour.id, { height: 400 })}
      ${score}
      ${favButton(tour.id)}
    </div>
    <div class="tour-card-body">
      <div class="tour-card-title">
        <h3>${esc(tour.name)}</h3>
        <span class="chip">${esc(tour.land)}</span>
      </div>
      <div class="tour-card-sub">${esc(tour.region)} · ab ${esc(tour.ausgangspunkt.name)}</div>
      <div class="tour-stats">
        <div class="stat"><span class="stat-label">Höhenm.</span><span class="stat-value">${tour.hoehenmeter}</span></div>
        <div class="stat"><span class="stat-label">Dauer</span><span class="stat-value">${tour.tage > 1 ? tour.tage + ' Tage' : formatDuration(tour.dauerStunden)}</span></div>
        <div class="stat"><span class="stat-label">Technik</span><span class="stat-value">${levelBars(tour.technischeSchwierigkeit)}</span></div>
        <div class="stat"><span class="stat-label">Anfahrt</span><span class="stat-value">${travel}</span></div>
      </div>
    </div>
  </a>`;
}
