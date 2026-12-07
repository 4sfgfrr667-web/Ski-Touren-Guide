/**
 * matching.js – Stufe 2 des Matchings: gewichteter Match-Score
 * ------------------------------------------------------------
 * Jede Tour, die die Filter (filter.js) übersteht, wird in SIEBEN
 * Kriterien bewertet. Jedes Kriterium liefert einen Teilwert zwischen
 * 0 (passt gar nicht) und 1 (passt perfekt).
 *
 *   Match-Score = Σ (Gewicht × Teilwert)        → 0 bis 100 %
 *
 * Die Gewichte ergeben zusammen 100. Sie spiegeln wider, wie wichtig ein
 * Kriterium für eine gute und sichere Tourenwahl ist: Können und Kondition
 * wiegen am schwersten, Geschmacksfragen (Abfahrt, Andrang) am wenigsten.
 *
 * Jede Bewertungsfunktion gibt neben der Zahl auch einen kurzen Text zurück,
 * damit die App jeden Punkt erklären kann.
 */

import { effectiveSkill } from './filter.js';

export const WEIGHTS = {
  technik: 20,
  kondition: 20,
  zeit: 15,
  anfahrt: 15,
  hangneigung: 10,
  abfahrt: 10,
  frequentierung: 10,
};

export const LABELS = {
  technik: 'Technisches Können',
  kondition: 'Kondition (Höhenmeter)',
  zeit: 'Zeitbedarf',
  anfahrt: 'Anfahrt',
  hangneigung: 'Hangneigung',
  abfahrt: 'Abfahrtscharakter',
  frequentierung: 'Andrang',
};

/** Hilfsfunktion: begrenzt eine Zahl auf den Bereich 0 … 1. */
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Dezimalzahl mit deutschem Komma (5.5 → "5,5"). */
const de = (x) => String(x).replace('.', ',');

/* ------------------------------------------------------------------
 * Die sieben Bewertungsregeln
 * ------------------------------------------------------------------ */

/** Technik: genau passend = 1. Zu leicht kostet wenig, zu schwer viel. */
export function scoreTechnik(tour, prefs) {
  const skill = effectiveSkill(prefs);
  const diff = tour.technischeSchwierigkeit - skill;
  if (diff === 0) return { score: 1, text: 'entspricht genau dem Können' };
  if (diff < 0) return { score: clamp01(1 - 0.15 * -diff), text: `${-diff} Stufe(n) unter dem Können, also gut machbar` };
  return { score: 0.3, text: 'eine Stufe über dem Können, nur mit Reserve angehen' };
}

/** Kondition: bis zum Maximum = 1, darüber linear abnehmend bis 0 (bei +30 %). */
export function scoreKondition(tour, prefs) {
  const ratio = tour.hoehenmeter / prefs.maxHoehenmeter;
  if (ratio <= 1) {
    // Sehr kurze Touren (< 40 % des Möglichen) sind etwas weniger attraktiv
    const s = ratio < 0.4 ? 0.8 : 1;
    return { score: s, text: `${tour.hoehenmeter} von max. ${prefs.maxHoehenmeter} Hm` };
  }
  return { score: clamp01(1 - (ratio - 1) / 0.3), text: `${Math.round((ratio - 1) * 100)} % mehr Höhenmeter als gewünscht` };
}

/** Zeit: passt in die verfügbare Zeit = 1, sonst linear abnehmend. Mehrtägig nur bei Wunsch. */
export function scoreZeit(tour, prefs) {
  if (tour.tage > 1) {
    return { score: prefs.mehrtaegig ? 1 : 0, text: `${tour.tage}-tägige Tour mit Hüttenübernachtung` };
  }
  const ratio = tour.dauerStunden / prefs.zeitStunden;
  if (ratio <= 1) return { score: 1, text: `ca. ${de(tour.dauerStunden)} h bei ${prefs.zeitStunden} h verfügbar` };
  return { score: clamp01(1 - (ratio - 1) / 0.5), text: `ca. ${de(tour.dauerStunden)} h, länger als die verfügbaren ${prefs.zeitStunden} h` };
}

/** Anfahrt: kürzer ist besser. Innerhalb des Limits 1 → 0,5; darüber bis 0. */
export function scoreAnfahrt(travelMin, prefs) {
  if (travelMin == null) return { score: 0.5, text: 'kein Startort, also neutral bewertet' };
  const ratio = travelMin / prefs.maxAnfahrtMin;
  if (ratio <= 1) return { score: clamp01(1 - 0.5 * ratio), text: `ca. ${travelMin} min (geschätzt)` };
  return { score: clamp01(0.5 - (ratio - 1) * 2), text: `ca. ${travelMin} min, über dem Wunsch von ${prefs.maxAnfahrtMin} min` };
}

/** Hangneigung: innerhalb der Wohlfühlgrenze = 1, bis +5° nur noch 0,4. */
export function scoreHangneigung(tour, prefs) {
  if (tour.maxHangneigung <= prefs.maxHangneigung) {
    return { score: 1, text: `max. ${tour.maxHangneigung}°, innerhalb der Grenze von ${prefs.maxHangneigung}°` };
  }
  return { score: 0.4, text: `max. ${tour.maxHangneigung}°, etwas steiler als ${prefs.maxHangneigung}°` };
}

/** Abfahrtscharakter: Wunsch erfüllt oder "egal" = 1, sonst 0,3. */
export function scoreAbfahrt(tour, prefs) {
  if (prefs.abfahrt === 'egal') return { score: 1, text: 'kein besonderer Wunsch' };
  if (!tour.abfahrtscharakter) return { score: 0.6, text: 'Abfahrtscharakter nicht bekannt, neutral bewertet' };
  if (prefs.abfahrt === tour.abfahrtscharakter) return { score: 1, text: 'entspricht dem Wunsch' };
  return { score: 0.3, text: 'anderer Abfahrtscharakter als gewünscht' };
}

/** Andrang: "ruhig" bevorzugt wenig begangene Touren, "belebt" bevorzugt gespurte. */
export function scoreFrequentierung(tour, prefs) {
  const table = {
    ruhig: { niedrig: 1, mittel: 0.6, hoch: 0.2 },
    belebt: { niedrig: 0.3, mittel: 0.7, hoch: 1 },
  };
  if (prefs.frequentierung === 'egal' || !table[prefs.frequentierung]) {
    return { score: 1, text: 'kein besonderer Wunsch' };
  }
  if (!tour.frequentierung) return { score: 0.6, text: 'Andrang nicht bekannt, neutral bewertet' };
  const score = table[prefs.frequentierung][tour.frequentierung];
  const wish = prefs.frequentierung === 'ruhig' ? 'ruhige Tour gewünscht' : 'gespurte, belebte Tour gewünscht';
  return { score, text: `${wish}, Tour ist ${tour.frequentierung} frequentiert` };
}

/* ------------------------------------------------------------------
 * Gesamtbewertung
 * ------------------------------------------------------------------ */

/**
 * Berechnet den Match-Score einer Tour inkl. Aufschlüsselung.
 * @returns {{ total: number, details: Array }}
 */
export function scoreTour(tour, prefs, travelMin) {
  const parts = {
    technik: scoreTechnik(tour, prefs),
    kondition: scoreKondition(tour, prefs),
    zeit: scoreZeit(tour, prefs),
    anfahrt: scoreAnfahrt(travelMin, prefs),
    hangneigung: scoreHangneigung(tour, prefs),
    abfahrt: scoreAbfahrt(tour, prefs),
    frequentierung: scoreFrequentierung(tour, prefs),
  };

  const details = Object.entries(parts).map(([key, part]) => ({
    key,
    label: LABELS[key],
    weight: WEIGHTS[key],
    score: part.score,
    points: WEIGHTS[key] * part.score,
    text: part.text,
  }));

  const total = details.reduce((sum, d) => sum + d.points, 0);
  return { total: Math.round(total * 10) / 10, details };
}

/** Sortierfunktionen für die Ergebnisseite. */
export const SORTERS = {
  match: { label: 'Bestes Match', fn: (a, b) => b.match.total - a.match.total },
  anfahrt: { label: 'Kürzeste Anfahrt', fn: (a, b) => (a.travelMin ?? 1e9) - (b.travelMin ?? 1e9) },
  dauer: { label: 'Kürzeste Dauer', fn: (a, b) => a.tour.dauerStunden - b.tour.dauerStunden },
  hoehenmeter: { label: 'Wenigste Höhenmeter', fn: (a, b) => a.tour.hoehenmeter - b.tour.hoehenmeter },
};

/**
 * Gesamter Ablauf: Kandidaten bewerten und sortieren.
 * Bei Gleichstand entscheidet der Name (damit die Reihenfolge stabil ist).
 */
export function rankTours(candidates, prefs, sortKey = 'match') {
  const scored = candidates.map((c) => ({ ...c, match: scoreTour(c.tour, prefs, c.travelMin) }));
  const sorter = (SORTERS[sortKey] || SORTERS.match).fn;
  return scored.sort((a, b) => sorter(a, b) || a.tour.name.localeCompare(b.tour.name, 'de'));
}
