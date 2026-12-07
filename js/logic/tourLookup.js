/**
 * tourLookup.js – Touren alphabetisch gruppieren und per Text suchen
 * ------------------------------------------------------------
 * Wird auf der Seite "Bedingungen" verwendet (Auswahlliste und Suchfeld).
 * Reine Funktionen ohne Seiteneffekte, daher gut testbar.
 */

const COUNTRY_NAMES = { AT: 'Österreich', DE: 'Deutschland', CH: 'Schweiz', IT: 'Italien' };
const byName = (a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' });

/** Vereinfacht Text für den Vergleich: klein, ohne Akzente, ä→ae usw. */
export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Touren nach Land gruppieren; Länder und Touren jeweils alphabetisch.
 * @returns {Array<{land: string, name: string, tours: object[]}>}
 */
export function groupByCountry(tours) {
  const groups = {};
  tours.forEach((t) => { (groups[t.land] = groups[t.land] || []).push(t); });
  return Object.keys(groups)
    .map((land) => ({ land, name: COUNTRY_NAMES[land] || land, tours: groups[land].slice().sort(byName) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/**
 * Sucht Touren nach Name, Ausgangspunkt, Region und Land. Alle Suchwörter müssen
 * vorkommen. Treffer am Namensanfang zuerst, sonst alphabetisch.
 * Umlaute dürfen ausgeschrieben werden ("Groessglockner" findet "Großglockner").
 */
export function searchTours(tours, query, limit = 8) {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const hits = tours.filter((t) => {
    const hay = normalize([t.name, t.ausgangspunkt && t.ausgangspunkt.name, t.region, t.gebiet, COUNTRY_NAMES[t.land]].join(' '));
    return words.every((w) => hay.includes(w));
  });
  const starts = (t) => (normalize(t.name).startsWith(words[0]) ? 0 : 1);
  return hits.sort((a, b) => starts(a) - starts(b) || byName(a, b)).slice(0, limit);
}
