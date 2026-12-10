/**
 * aiSanitize.js – Antwort des Sprachmodells prüfen und bereinigen
 * ------------------------------------------------------------
 * Das Sprachmodell darf nur VORSCHLÄGE für die Finder-Eingaben machen.
 * Bevor irgendein Wert in die App übernommen wird, läuft er durch diese
 * Funktion: Unbekannte Felder werden verworfen, Zahlen auf erlaubte Werte
 * gerundet, ungültige Werte ignoriert. So kann das Modell weder die
 * Sicherheitsfilter umgehen noch die App mit Unsinn füttern.
 *
 * Die Funktion ist "rein" (keine Netzwerkzugriffe) und daher gut testbar.
 */

const LAENDER = ['AT', 'DE', 'CH', 'IT'];
const ABFAHRT = ['offen', 'wald', 'gletscher', 'steil', 'egal'];
const FREQ = ['ruhig', 'egal', 'belebt'];
const HANG = [25, 30, 35, 40];
const ZEIT = [3, 5, 7, 9];
const GRUPPE = [1, 2, 4, 6];

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const nearest = (v, allowed) => allowed.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
const clampStep = (v, min, max, step) => Math.min(max, Math.max(min, Math.round(v / step) * step));

/**
 * @param {object} raw        Rohdaten des Modells (Feld "eingaben")
 * @param {string[]} startortIds  erlaubte Startort-IDs aus data/startorte.json
 * @returns {object} nur gültige, bereinigte Felder
 */
export function sanitizePreferences(raw, startortIds = []) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;

  if (typeof raw.startort === 'string' && startortIds.includes(raw.startort)) out.startort = raw.startort;
  if (isNum(raw.maxAnfahrtMin)) out.maxAnfahrtMin = clampStep(raw.maxAnfahrtMin, 30, 300, 15);
  if (Array.isArray(raw.laender)) {
    const l = [...new Set(raw.laender.filter((x) => LAENDER.includes(x)))];
    if (l.length > 0) out.laender = l;
  }
  if (isNum(raw.koennen)) out.koennen = clampStep(raw.koennen, 1, 4, 1);
  if (isNum(raw.maxHoehenmeter)) out.maxHoehenmeter = clampStep(raw.maxHoehenmeter, 400, 2500, 50);
  if (isNum(raw.maxHangneigung)) out.maxHangneigung = nearest(raw.maxHangneigung, HANG);
  if (typeof raw.gletschererfahrung === 'boolean') out.gletschererfahrung = raw.gletschererfahrung;
  if (isNum(raw.zeitStunden)) out.zeitStunden = nearest(raw.zeitStunden, ZEIT);
  if (typeof raw.mehrtaegig === 'boolean') out.mehrtaegig = raw.mehrtaegig;
  if (isNum(raw.gruppengroesse)) out.gruppengroesse = nearest(raw.gruppengroesse, GRUPPE);
  if (isNum(raw.gruppeKoennen)) out.gruppeKoennen = clampStep(raw.gruppeKoennen, 1, 4, 1);
  if (ABFAHRT.includes(raw.abfahrt)) out.abfahrt = raw.abfahrt;
  if (FREQ.includes(raw.frequentierung)) out.frequentierung = raw.frequentierung;
  return out;
}

/** Hinweistext des Modells: nur Text, begrenzt, ohne HTML-Zeichen-Probleme (Ausgabe erfolgt escaped). */
export function sanitizeHint(hint) {
  return typeof hint === 'string' ? hint.trim().slice(0, 400) : '';
}

/**
 * Empfehlung des Modells prüfen: nur Touren aus der Kandidatenliste, höchstens 3, Texte begrenzt.
 * @param {object} raw          Antwort des Proxys ({auswahl, fazit})
 * @param {string[]} allowedIds IDs der Touren, die der App als passend vorlagen
 */
export function sanitizeRecommendation(raw, allowedIds = []) {
  const out = { auswahl: [], fazit: '' };
  if (!raw || typeof raw !== 'object') return out;
  const seen = new Set();
  for (const a of Array.isArray(raw.auswahl) ? raw.auswahl : []) {
    if (!a || typeof a.id !== 'string' || !allowedIds.includes(a.id) || seen.has(a.id)) continue;
    seen.add(a.id);
    out.auswahl.push({ id: a.id, begruendung: typeof a.begruendung === 'string' ? a.begruendung.trim().slice(0, 400) : '' });
    if (out.auswahl.length === 3) break;
  }
  out.fazit = typeof raw.fazit === 'string' ? raw.fazit.trim().slice(0, 400) : '';
  return out;
}
