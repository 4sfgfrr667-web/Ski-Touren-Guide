/**
 * config.js – Einstellungen der App
 * ------------------------------------------------------------
 * AI_PROXY_URL: Adresse des kleinen Servers (Cloudflare Worker, Ordner worker/),
 * der die Anfragen an das Sprachmodell weiterleitet. Dort liegt der geheime
 * API-Schlüssel – NIEMALS im Browser-Code oder im Repository.
 *
 * Leer lassen = KI-Assistent ist ausgeschaltet, die App läuft komplett
 * regelbasiert weiter. Eintragen nach dem Deployment, z. B.:
 *   export const AI_PROXY_URL = 'https://ski-touren-ki.DEINNAME.workers.dev';
 */
export const AI_PROXY_URL = 'https://ski-touren-ki.fleissigesskizourenbienchen.workers.dev';
