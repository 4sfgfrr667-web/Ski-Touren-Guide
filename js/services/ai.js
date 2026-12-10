/**
 * ai.js – KI-Assistent (Freitext → Finder-Eingaben)
 * ------------------------------------------------------------
 * Schickt die Beschreibung des Nutzers an den Proxy (worker/worker.js).
 * Der Proxy ruft das Sprachmodell auf und liefert Vorschläge für die
 * Finder-Felder zurück. Diese werden hier geprüft (aiSanitize.js).
 *
 * WICHTIG: Das Modell formuliert nur Eingaben. Filter, Sicherheitsgrenzen
 * und Bewertung bleiben regelbasiert (js/logic/).
 */

import { AI_PROXY_URL } from '../config.js';
import { getStartorte } from '../data/tourRepository.js';
import { sanitizePreferences, sanitizeHint, sanitizeRecommendation } from '../logic/aiSanitize.js';

export const MAX_TEXT_LENGTH = 500;

export function isAiAvailable() {
  return Boolean(AI_PROXY_URL);
}

/**
 * @param {string} text freie Beschreibung der Wunschtour
 * @returns {Promise<{eingaben: object, hinweis: string}>}
 * @throws Error mit verständlicher deutscher Meldung
 */
export async function askAssistant(text) {
  const clean = String(text || '').trim().slice(0, MAX_TEXT_LENGTH);
  if (clean.length < 5) throw new Error('Bitte beschreibe deine Wunschtour in einem Satz.');
  if (!isAiAvailable()) throw new Error('Der KI-Assistent ist nicht eingerichtet.');

  const data = await postToProxy('/parse', { text: clean });
  const ids = getStartorte().map((s) => s.id);
  return { eingaben: sanitizePreferences(data.eingaben, ids), hinweis: sanitizeHint(data.hinweis) };
}

/** Schickt eine Anfrage an den Proxy und übersetzt Fehler in verständliche Meldungen. */
async function postToProxy(path, payload) {
  let response;
  try {
    response = await fetch(`${AI_PROXY_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Der KI-Assistent ist gerade nicht erreichbar. Du kannst die Fragen unten selbst beantworten.');
  }
  if (response.status === 429) throw new Error('Zu viele Anfragen. Bitte warte einen Moment und versuche es dann noch einmal.');
  if (!response.ok) {
    // Fehlercode des Proxys anhängen, damit die Ursache erkennbar ist (z. B. "upstream 401")
    let code = String(response.status);
    try {
      const err = await response.json();
      code = [err.error, err.status, err.type].filter(Boolean).join(' ').slice(0, 80) || code;
    } catch { /* kein JSON */ }
    throw new Error(`Der KI-Assistent hat nicht geantwortet (Fehlercode: ${code}). Bitte versuche es später noch einmal.`);
  }
  try {
    return await response.json();
  } catch {
    throw new Error('Der KI-Assistent hat eine unlesbare Antwort geschickt. Bitte versuche es später noch einmal.');
  }
}

/**
 * KI-Empfehlung: Auswahl und Begründung aus den bereits regelbasiert passenden Touren.
 * @param {{wunsch?: string, profil?: string, kandidaten: {id: string, punkte: number}[]}} input
 * @returns {Promise<{auswahl: {id: string, begruendung: string}[], fazit: string}>}
 */
export async function askRecommendation({ wunsch = '', profil = '', kandidaten = [] }) {
  if (!isAiAvailable()) throw new Error('Der KI-Assistent ist nicht eingerichtet.');
  const cands = kandidaten.slice(0, 5);
  if (cands.length === 0) throw new Error('Es gibt keine passenden Touren, aus denen die KI auswählen könnte.');
  const data = await postToProxy('/recommend', { wunsch: String(wunsch).slice(0, MAX_TEXT_LENGTH), profil: String(profil).slice(0, 600), kandidaten: cands });
  return sanitizeRecommendation(data, cands.map((c) => c.id));
}

// Der Wunschtext aus dem Assistenten bleibt für die Ergebnisseite erhalten (nur in dieser Sitzung)
let wish = '';
export function rememberWish(text) {
  wish = String(text || '').trim().slice(0, MAX_TEXT_LENGTH);
  try { sessionStorage.setItem('skitouren-wunsch', wish); } catch { /* Speicher gesperrt */ }
}
export function getWish() {
  if (wish) return wish;
  try { return String(sessionStorage.getItem('skitouren-wunsch') || '').slice(0, MAX_TEXT_LENGTH); } catch { return ''; }
}
