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
import { sanitizePreferences, sanitizeHint } from '../logic/aiSanitize.js';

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

  let response;
  try {
    response = await fetch(`${AI_PROXY_URL}/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean }),
    });
  } catch {
    throw new Error('Der KI-Assistent ist gerade nicht erreichbar. Du kannst die Fragen unten selbst beantworten.');
  }
  if (response.status === 429) throw new Error('Zu viele Anfragen. Bitte warte einen Moment oder nutze die Fragen unten.');
  if (!response.ok) {
    // Fehlercode des Proxys anhängen, damit die Ursache erkennbar ist (z. B. "upstream 401")
    let code = String(response.status);
    try {
      const err = await response.json();
      code = [err.error, err.status, err.type].filter(Boolean).join(' ').slice(0, 80) || code;
    } catch { /* kein JSON */ }
    throw new Error(`Der KI-Assistent hat nicht geantwortet (Fehlercode: ${code}). Bitte nutze die Fragen unten.`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Der KI-Assistent hat eine unlesbare Antwort geschickt. Bitte nutze die Fragen unten.');
  }
  const ids = getStartorte().map((s) => s.id);
  return { eingaben: sanitizePreferences(data.eingaben, ids), hinweis: sanitizeHint(data.hinweis) };
}
