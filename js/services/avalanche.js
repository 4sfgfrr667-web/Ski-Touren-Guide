/**
 * avalanche.js – offizieller Lawinenlagebericht
 * ------------------------------------------------------------
 * Quelle: Datenserver von Lawinen.report (static.avalanche.report).
 * Dort liegen die Lageberichte ALLER europäischen Lawinenwarndienste
 * (EAWS) im einheitlichen Format "CAAML" und auf Deutsch, z. B.:
 *   LWD Tirol, LWD Salzburg, LWD Bayern, SLF (Schweiz),
 *   Südtirol, Aostatal …
 *
 * Adresse eines Berichts:
 *   https://static.avalanche.report/eaws_bulletins/<Datum>/<Datum>-<Warndienst>.de.json
 *
 * Ein Bericht mit dem Datum D gilt vom Vortag 17 Uhr bis Tag D 17 Uhr.
 * Darum probieren wir nacheinander morgen, heute und gestern und nehmen
 * den Bericht, dessen Gültigkeitszeitraum JETZT umfasst.
 *
 * GRUNDSATZ: Diese Datei erfindet nie Werte. Findet sie keinen gültigen
 * Bericht, gibt sie { verfuegbar: false, grund: "…" } zurück.
 */

const BASE = 'https://static.avalanche.report/eaws_bulletins';

export const DANGER = {
  low: { level: 1, text: 'gering' },
  moderate: { level: 2, text: 'mäßig' },
  considerable: { level: 3, text: 'erheblich' },
  high: { level: 4, text: 'groß' },
  very_high: { level: 5, text: 'sehr groß' },
  no_snow: { level: 0, text: 'kein Schnee' },
  no_rating: { level: 0, text: 'keine Einstufung' },
};

export const PROBLEMS = {
  new_snow: 'Neuschnee',
  wind_slab: 'Triebschnee',
  persistent_weak_layers: 'Altschnee',
  wet_snow: 'Nassschnee',
  gliding_snow: 'Gleitschnee',
  cornices: 'Wechten',
  favourable_situation: 'Günstige Situation',
  no_distinct_problem: 'Kein ausgeprägtes Problem',
};

/** CAAML nutzt englische Himmelsrichtungen → deutsche Kürzel. */
const ASPECT_DE = { N: 'N', NE: 'NO', E: 'O', SE: 'SO', S: 'S', SW: 'SW', W: 'W', NW: 'NW' };
export const toGermanAspects = (list = []) => list.map((a) => ASPECT_DE[a] || a);

/** Datum als JJJJ-MM-TT, verschoben um `offset` Tage. */
function isoDate(base, offset) {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Wandelt eine Höhengrenze ("2400" oder "treeline") in Text um. */
export function elevationText(elevation) {
  if (!elevation) return 'alle Höhenlagen';
  const fmt = (v) => (v === 'treeline' ? 'Waldgrenze' : `${v} m`);
  if (elevation.lowerBound && elevation.upperBound) return `${fmt(elevation.lowerBound)} – ${fmt(elevation.upperBound)}`;
  if (elevation.lowerBound) return `oberhalb ${fmt(elevation.lowerBound)}`;
  if (elevation.upperBound) return `unterhalb ${fmt(elevation.upperBound)}`;
  return 'alle Höhenlagen';
}

/**
 * Liegt der Höhenbereich [von, bis] einer Tour (ganz oder teilweise) im
 * Geltungsbereich einer Höhenangabe? "treeline" wird als ca. 2000 m angenommen.
 */
export function elevationApplies(elevation, von, bis) {
  if (!elevation) return true;
  const num = (v) => (v === 'treeline' ? 2000 : Number(v));
  if (elevation.lowerBound && bis < num(elevation.lowerBound)) return false;
  if (elevation.upperBound && von > num(elevation.upperBound)) return false;
  return true;
}

/** Lädt den aktuell gültigen Bericht eines Warndienstes (oder null). */
async function loadValidBulletinFile(warndienst, now = new Date()) {
  // Den Bericht für morgen gibt es erst ab ca. 17 Uhr (16 Uhr UTC) – vorher gar nicht erst anfragen
  const offsets = now.getUTCHours() >= 16 ? [1, 0, -1] : [0, -1];
  for (const offset of offsets) {
    const date = isoDate(now, offset);
    const url = `${BASE}/${date}/${date}-${warndienst}.de.json`;
    let response;
    try {
      response = await fetch(url);
    } catch {
      throw new Error('Keine Verbindung zum Server von Lawinen.report.');
    }
    if (!response.ok) continue; // Bericht für dieses Datum (noch) nicht vorhanden
    let data;
    try {
      data = await response.json();
    } catch {
      continue; // keine gültige JSON-Datei
    }
    const first = Array.isArray(data?.bulletins) ? data.bulletins[0] : null;
    const start = new Date(first?.validTime?.startTime);
    const end = new Date(first?.validTime?.endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue; // unvollständiger Bericht
    if (now >= start && now < end) return { data, url };
  }
  return null;
}

/**
 * Holt den Lawinenlagebericht für eine Tour.
 * @returns {Promise<object>} aufbereitete Daten oder { verfuegbar: false, grund }
 */
export async function getAvalancheReport(tour, now = new Date()) {
  const region = tour.lawinenregion;
  if (!region) return { verfuegbar: false, grund: 'Der Tour ist keine Lawinenwarnregion zugeordnet.' };

  let file;
  try {
    file = await loadValidBulletinFile(region.warndienst, now);
  } catch (error) {
    return { verfuegbar: false, grund: error.message };
  }
  if (!file) {
    return { verfuegbar: false, grund: `Für den Warndienst ${region.warndienst} ist derzeit kein gültiger Lagebericht veröffentlicht (z. B. außerhalb der Saison).` };
  }

  const bulletin = file.data.bulletins.find((b) => Array.isArray(b?.regions) && b.regions.some((r) => r?.regionID === region.id));
  if (!bulletin) {
    return { verfuegbar: false, grund: `Der aktuelle Bericht enthält die Region ${region.id} nicht.` };
  }

  const von = tour.ausgangspunkt.hoehe;
  const bis = tour.gipfelhoehe;

  const ratings = (Array.isArray(bulletin.dangerRatings) ? bulletin.dangerRatings : []).filter((r) => r && typeof r === 'object').map((r) => ({
    ...DANGER[r?.mainValue] || { level: 0, text: 'keine Einstufung' },
    hoehe: elevationText(r.elevation),
    tageszeit: r.validTimePeriod,
    betrifftTour: elevationApplies(r.elevation, von, bis),
  }));
  // Höchste Gefahrenstufe im Höhenbereich der Tour
  const relevant = ratings.filter((r) => r.betrifftTour);
  const pool = relevant.length ? relevant : ratings;
  const maxStufe = Math.max(0, ...pool.map((r) => r.level));
  // Text der höchsten Einstufung selbst (Stufe 0 kann "kein Schnee" ODER "keine Einstufung" heißen)
  const maxRating = pool.find((r) => r.level === maxStufe);

  const problems = (Array.isArray(bulletin.avalancheProblems) ? bulletin.avalancheProblems : []).filter((p) => p && typeof p === 'object').map((p) => {
    const aspects = toGermanAspects(Array.isArray(p?.aspects) ? p.aspects : []);
    const betrifftHoehe = elevationApplies(p.elevation, von, bis);
    return {
      typ: PROBLEMS[p.problemType] || p.problemType,
      expositionen: aspects,
      hoehe: elevationText(p.elevation),
      // Überschneidung: Tour-Exposition liegt in einer Problem-Exposition
      tourBetroffen: betrifftHoehe && tour.exposition.some((e) => aspects.includes(e)),
    };
  });

  return {
    verfuegbar: true,
    regionId: region.id,
    regionName: (bulletin.regions.find((r) => r.regionID === region.id) || {}).name || null,
    maxStufe,
    maxStufeText: maxRating ? maxRating.text : 'keine Einstufung',
    ratings,
    problems,
    highlights: bulletin.avalancheActivity?.highlights || null,
    kommentar: bulletin.avalancheActivity?.comment || null,
    schneedecke: bulletin.snowpackStructure?.comment || null,
    tendenz: (bulletin.tendency || []).map((t) => t.highlights).filter(Boolean).join(' ') || null,
    veroeffentlicht: bulletin.publicationTime,
    gueltigVon: bulletin.validTime?.startTime,
    gueltigBis: bulletin.validTime?.endTime,
    quelle: bulletin.source?.provider?.name || region.warndienst,
    quelleWebseite: bulletin.source?.provider?.website || 'https://lawinen.report',
    datenUrl: file.url,
  };
}

/** Entfernt HTML-Zeilenumbrüche aus den Berichtstexten (sie enthalten "<br/>"). */
export function cleanText(text) {
  return (text || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim();
}
