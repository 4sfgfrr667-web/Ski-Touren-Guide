/**
 * preferences.js – Benutzerpräferenzen speichern und laden
 * ------------------------------------------------------------
 * Alle persönlichen Daten bleiben im Browser des Nutzers ("localStorage").
 * Es gibt keinen Server und kein Benutzerkonto.
 *
 * Gespeichert werden:
 *   - profil       → Standardwerte für den Tourenfinder (Können, Startort …)
 *   - suche        → die zuletzt im Finder eingegebenen Antworten
 *   - merkliste    → Liste der gemerkten Tour-IDs
 *   - packliste    → abgehakte Gegenstände pro Tour
 *
 * Jede Funktion hier ist klein und tut genau eine Sache.
 */

const KEY = 'skitouren-guide/v1';

/** Standardantworten, wenn noch nichts gespeichert ist. */
export const DEFAULT_PREFERENCES = {
  startort: 'innsbruck',      // ID aus data/startorte.json
  maxAnfahrtMin: 120,          // maximale Anfahrtszeit in Minuten
  laender: ['AT', 'DE', 'CH', 'IT'],
  koennen: 2,                  // 1 Anfänger … 4 Experte (technisch)
  maxHoehenmeter: 1200,        // Kondition: so viele Höhenmeter am Tag
  maxHangneigung: 35,          // ab dieser Steilheit fühlt man sich unsicher
  gletschererfahrung: false,
  zeitStunden: 7,              // verfügbare Zeit am Tourentag
  mehrtaegig: false,           // Hüttenübernachtung möglich?
  gruppengroesse: 1,
  gruppeKoennen: 4,            // Können des schwächsten Mitglieds (4 = keine Einschränkung)
  abfahrt: 'egal',             // offen | wald | gletscher | steil | egal
  frequentierung: 'egal',      // ruhig | egal | belebt
};

function readAll() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    // Nur ein echtes Objekt ist gültig (nicht null, Zahl, Text oder Liste)
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {}; // beschädigte Daten → neu beginnen
  }
}

/* ---------- Prüfung gespeicherter Werte ----------
 * Der Speicher des Browsers kann veraltet, beschädigt oder von Hand verändert
 * sein. Jeder Wert wird deshalb beim Lesen geprüft; ungültige Werte werden
 * durch den Standardwert ersetzt, statt die App abstürzen zu lassen. */
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const inList = (list) => (v) => list.includes(v);
const numIn = (min, max) => (v) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const RULES = {
  startort: (v) => typeof v === 'string' && v.length > 0 && v.length < 40,
  maxAnfahrtMin: numIn(30, 300),
  laender: (v) => Array.isArray(v) && v.every(inList(['AT', 'DE', 'CH', 'IT'])),
  koennen: inList([1, 2, 3, 4]),
  maxHoehenmeter: numIn(400, 2500),
  maxHangneigung: inList([25, 30, 35, 40]),
  gletschererfahrung: (v) => typeof v === 'boolean',
  zeitStunden: inList([3, 5, 7, 9]),
  mehrtaegig: (v) => typeof v === 'boolean',
  gruppengroesse: inList([1, 2, 4, 6]),
  gruppeKoennen: inList([1, 2, 3, 4]),
  abfahrt: inList(['offen', 'wald', 'gletscher', 'steil', 'egal']),
  frequentierung: inList(['ruhig', 'egal', 'belebt']),
};

/** Übernimmt aus `raw` nur gültige Werte; alles andere kommt aus `base`. */
export function cleanPreferences(raw, base = DEFAULT_PREFERENCES) {
  const out = { ...base };
  if (!isObj(raw)) return out;
  for (const [key, valid] of Object.entries(RULES)) {
    if (key in raw && valid(raw[key])) out[key] = raw[key];
  }
  const k = raw.startKoordinaten;
  if (isObj(k) && numIn(-90, 90)(k.lat) && numIn(-180, 180)(k.lon)) out.startKoordinaten = { lat: k.lat, lon: k.lon };
  return out;
}

function writeAll(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Speicher voll oder privat-Modus: App funktioniert trotzdem, nur ohne Speichern
  }
}

/* ---------- Profil ---------- */
export function getProfile() {
  return cleanPreferences(readAll().profil);
}
export function saveProfile(profile) {
  const all = readAll();
  all.profil = profile;
  writeAll(all);
}
export function hasProfile() {
  return isObj(readAll().profil);
}

/* ---------- Suche (Tourenfinder) ---------- */
/** Letzte Suche – oder, falls keine existiert, die Profilwerte als Vorbelegung. */
export function getSearch() {
  return cleanPreferences(readAll().suche, getProfile());
}
export function saveSearch(search) {
  const all = readAll();
  all.suche = search;
  writeAll(all);
}
export function hasSearch() {
  return isObj(readAll().suche);
}
export function clearSearch() {
  const all = readAll();
  delete all.suche;
  writeAll(all);
}

/* ---------- Merkliste ---------- */
export function getFavorites() {
  const list = readAll().merkliste;
  return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
}
export function isFavorite(id) {
  return getFavorites().includes(id);
}
/** Fügt hinzu bzw. entfernt – liefert den neuen Zustand (true = gemerkt). */
export function toggleFavorite(id) {
  const all = readAll();
  const list = getFavorites();
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
  else list.push(id);
  all.merkliste = list;
  writeAll(all);
  return index < 0;
}

/* ---------- Packliste ---------- */
export function getPackChecks(tourId) {
  const packliste = readAll().packliste;
  const list = isObj(packliste) && Object.hasOwn(packliste, tourId) ? packliste[tourId] : [];
  return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
}
export function setPackChecks(tourId, checkedIds) {
  const all = readAll();
  if (!isObj(all.packliste)) all.packliste = {};
  all.packliste[tourId] = checkedIds;
  writeAll(all);
}
