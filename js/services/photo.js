/**
 * photo.js – Foto zu einer Tour aus Wikimedia Commons
 * ------------------------------------------------------------
 * Wikimedia Commons (commons.wikimedia.org) sammelt freie Fotos, viele mit
 * Ortsangabe. Die App fragt Fotos in der Umgebung des Gipfels ab (Geosuche,
 * Radius 2,5 km) und wählt eines aus:
 *
 *   - nur JPEG-Fotos ab 1000 px Breite,
 *   - nur Lizenzen, die eine Nutzung mit Namensnennung erlauben
 *     (CC BY, CC BY-SA, CC0, gemeinfrei), keine NC/ND-Lizenzen, keine Einschränkungen,
 *   - Fotos, deren Dateiname den Gipfelnamen enthält, kommen zuerst,
 *     sonst das dem Gipfel nächste Foto,
 *   - Urheber und Lizenz werden unter dem Foto angezeigt.
 *
 * Es wird KEIN Foto zugeordnet oder erfunden: Findet die Suche nichts
 * Passendes, bleibt die gezeichnete Berglandschaft stehen.
 * Das Foto zeigt unter Umständen nicht genau diesen Berg, sondern seine Umgebung.
 */
import { normalize } from '../logic/tourLookup.js';

const API = 'https://commons.wikimedia.org/w/api.php';
const CACHE_KEY = 'skitouren-guide/fotos-v1';
const TTL_FOUND_MS = 30 * 24 * 3600 * 1000; // Treffer: 30 Tage
const TTL_NONE_MS = 7 * 24 * 3600 * 1000;   // "nichts gefunden": 7 Tage
const TIMEOUT_MS = 8000;
const BAD_TITLE = /(karte|map|diagram|logo|plan|schild|sign|poster|wappen|flag|panorama_?map|route|tracks?|gpx)/i;
const LICENSE_OK = /^(CC[ -]BY(-SA)?[ -]\d(\.\d)?( [A-Za-z]{2,3})?|CC0.*|Public domain.*|PD[ -].*|PD)$/i;

/** Text ohne HTML (Urheberangaben von Commons enthalten Links und Tags). Das Parsen ist inaktiv: Skripte und Bilder laufen nicht. */
export function plainText(html, max = 80) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Gipfelname ohne Klammerzusatz, z. B. "Heimgarten (von Ohlstadt)" → "heimgarten". */
export function summitName(tourName) {
  return normalize(String(tourName || '').replace(/\(.*?\)/g, '').replace(/\s+von\s+.*$/i, '')).trim();
}

export function licenseAllowed(name) {
  return LICENSE_OK.test(String(name || '').trim());
}

/**
 * Wählt aus der Antwort der Commons-Geosuche das beste Foto.
 * @returns {{url:string, page:string, title:string, artist:string, license:string, nameHit:boolean}|null}
 */
export function pickPhoto(apiResponse, tour) {
  const pages = apiResponse && apiResponse.query && apiResponse.query.pages;
  if (!pages || typeof pages !== 'object') return null;
  const name = summitName(tour.name);
  let best = null;
  for (const page of Object.values(pages)) {
    const info = page && Array.isArray(page.imageinfo) ? page.imageinfo[0] : null;
    if (!info || typeof page.title !== 'string') continue;
    const meta = info.extmetadata || {};
    const val = (k) => (meta[k] && typeof meta[k].value === 'string' ? meta[k].value : '');
    if (info.mime !== 'image/jpeg' || !(info.width >= 1000)) continue;
    if (BAD_TITLE.test(page.title)) continue;
    if (val('NonFree') === 'true' || val('Restrictions').trim()) continue;
    const license = plainText(val('LicenseShortName'), 40);
    if (!licenseAllowed(license)) continue;
    if (!String(info.thumburl || '').startsWith('https://upload.wikimedia.org/')) continue;
    if (!String(info.descriptionurl || '').startsWith('https://commons.wikimedia.org/')) continue;
    const nameHit = name.length >= 4 && normalize(page.title).includes(name);
    const order = Number.isFinite(page.index) ? page.index : 99; // Geosuche sortiert nach Entfernung
    const score = (nameHit ? 1000 : 0) - order;
    if (!best || score > best.score) {
      best = { score, url: info.thumburl, page: info.descriptionurl, title: page.title.replace(/^File:/, ''), artist: plainText(val('Artist')) || 'unbekannt', license, nameHit };
    }
  }
  if (!best) return null;
  const { score, ...photo } = best;
  return photo;
}

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

function writeCache(id, entry) {
  try {
    const cache = readCache();
    cache[id] = { ...entry, ts: Date.now() };
    const keys = Object.keys(cache);
    if (keys.length > 200) delete cache[keys[0]]; // Speicher begrenzen
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch { /* Speicher gesperrt oder voll: dann eben ohne Zwischenspeicher */ }
}

function validPhoto(p) {
  return p && typeof p === 'object' && typeof p.url === 'string' && p.url.startsWith('https://upload.wikimedia.org/')
    && typeof p.page === 'string' && p.page.startsWith('https://commons.wikimedia.org/')
    && typeof p.artist === 'string' && typeof p.license === 'string';
}

/** Foto für eine Tour oder null. Fehler (kein Netz, Zeitüberschreitung) werfen nicht und werden nicht zwischengespeichert. */
export async function getTourPhoto(tour) {
  const lat = tour && tour.koordinaten && tour.koordinaten.lat;
  const lon = tour && tour.koordinaten && tour.koordinaten.lon;
  if (!tour || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const hit = readCache()[tour.id];
  if (hit && Number.isFinite(hit.ts)) {
    if (hit.none && Date.now() - hit.ts < TTL_NONE_MS) return null;
    if (!hit.none && validPhoto(hit) && Date.now() - hit.ts < TTL_FOUND_MS) return hit;
  }

  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', generator: 'geosearch',
    ggscoord: `${lat}|${lon}`, ggsradius: '2500', ggsnamespace: '6', ggslimit: '30',
    prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '1000',
    iiextmetadatafilter: 'Artist|LicenseShortName|NonFree|Restrictions',
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API}?${params}`, { signal: controller.signal });
    if (!response.ok) return null;
    const photo = pickPhoto(await response.json(), tour);
    writeCache(tour.id, photo ? photo : { none: true });
    return photo;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
