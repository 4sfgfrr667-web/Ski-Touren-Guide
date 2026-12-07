/**
 * tourOfDay.js – Tour des Tages
 * ------------------------------------------------------------
 * Regel: Jeden Tag wird eine andere Tour vorgestellt. Die Auswahl ist
 * NICHT zufällig, sondern aus dem Datum berechnet. So sieht jeder Nutzer
 * am selben Tag dieselbe Tour, und das Ergebnis ist reproduzierbar (testbar).
 *
 * Gibt es ein Profil, wird nur aus den Touren gewählt, die die
 * Ausschlussfilter für dieses Profil bestehen. Die Tour des Tages passt
 * dann also zum eigenen Können.
 */

import { exclusionReasons } from './filter.js';

/** Fortlaufende Tagesnummer (Tage seit 1.1.1970) für ein Datum. */
export function dayNumber(date) {
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor(utc / 86400000);
}

/**
 * @param {Array} tours   alle Touren
 * @param {Date} date     heutiges Datum
 * @param {object|null} profile  Profil (optional)
 */
export function pickTourOfDay(tours, date, profile = null) {
  if (!tours.length) return null;
  let pool = tours;
  if (profile) {
    // Anfahrt wird hier nicht geprüft (null), nur Können/Kondition/Sicherheit
    const suitable = tours.filter((t) => exclusionReasons(t, profile, null).length === 0);
    if (suitable.length) pool = suitable;
  }
  // Nach ID sortieren, damit die Reihenfolge nicht von der Datei abhängt
  const sorted = [...pool].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[dayNumber(date) % sorted.length];
}
