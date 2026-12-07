/**
 * search.js – verbindet Anfahrt, Filter und Matching zu einer Suche
 * ------------------------------------------------------------
 * Ablauf (siehe Kapitel 3 der Dokumentation):
 *   1. Startpunkt bestimmen (Startort aus Liste oder GPS-Position)
 *   2. Für jede Tour die Anfahrtszeit schätzen     → travel.js
 *   3. Harte Ausschlusskriterien anwenden          → filter.js
 *   4. Übrige Touren bewerten und sortieren        → matching.js
 */

import { estimateTravelMinutes } from './travel.js';
import { applyFilters } from './filter.js';
import { rankTours } from './matching.js';

/** Liefert die Koordinaten des Startpunkts oder null. */
export function resolveStart(prefs, startorte) {
  if (prefs.startort === 'gps' && prefs.startKoordinaten) {
    return { name: 'Aktueller Standort', ...prefs.startKoordinaten };
  }
  return startorte.find((s) => s.id === prefs.startort) || null;
}

export function runSearch(tours, prefs, startorte, sortKey = 'match') {
  const start = resolveStart(prefs, startorte);
  const candidates = tours.map((tour) => ({ tour, travelMin: estimateTravelMinutes(start, tour) }));
  const { passend, ausgeschlossen } = applyFilters(candidates, prefs);
  return {
    start,
    results: rankTours(passend, prefs, sortKey),
    excluded: ausgeschlossen,
  };
}
