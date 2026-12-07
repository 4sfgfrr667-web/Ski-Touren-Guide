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
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {}; // beschädigte Daten → neu beginnen
  }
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
  return { ...DEFAULT_PREFERENCES, ...(readAll().profil || {}) };
}
export function saveProfile(profile) {
  const all = readAll();
  all.profil = profile;
  writeAll(all);
}
export function hasProfile() {
  return Boolean(readAll().profil);
}

/* ---------- Suche (Tourenfinder) ---------- */
/** Letzte Suche – oder, falls keine existiert, die Profilwerte als Vorbelegung. */
export function getSearch() {
  const all = readAll();
  return { ...getProfile(), ...(all.suche || {}) };
}
export function saveSearch(search) {
  const all = readAll();
  all.suche = search;
  writeAll(all);
}
export function hasSearch() {
  return Boolean(readAll().suche);
}
export function clearSearch() {
  const all = readAll();
  delete all.suche;
  writeAll(all);
}

/* ---------- Merkliste ---------- */
export function getFavorites() {
  return readAll().merkliste || [];
}
export function isFavorite(id) {
  return getFavorites().includes(id);
}
/** Fügt hinzu bzw. entfernt – liefert den neuen Zustand (true = gemerkt). */
export function toggleFavorite(id) {
  const all = readAll();
  const list = all.merkliste || [];
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
  else list.push(id);
  all.merkliste = list;
  writeAll(all);
  return index < 0;
}

/* ---------- Packliste ---------- */
export function getPackChecks(tourId) {
  return (readAll().packliste || {})[tourId] || [];
}
export function setPackChecks(tourId, checkedIds) {
  const all = readAll();
  all.packliste = all.packliste || {};
  all.packliste[tourId] = checkedIds;
  writeAll(all);
}
