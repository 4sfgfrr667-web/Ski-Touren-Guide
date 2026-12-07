/**
 * travel.js – Schätzung der Anfahrtszeit
 * ------------------------------------------------------------
 * ACHTUNG: Das ist KEINE Routenberechnung. Die App kennt kein Straßennetz.
 * Die Anfahrtszeit wird SIMULIERT aus der Luftlinie geschätzt und in der
 * App immer als "geschätzt" gekennzeichnet.
 *
 * Formel:
 *   Straßenkilometer ≈ Luftlinie × UMWEGFAKTOR
 *   Fahrzeit (min)   ≈ Straßenkilometer / TEMPO × 60 + ZUSCHLAG
 *
 * Die drei Konstanten sind bewusst einfache, dokumentierte Annahmen.
 */

export const UMWEGFAKTOR = 1.35;   // Straßen sind im Gebirge länger als die Luftlinie
export const TEMPO_KMH = 70;        // Mischung aus Autobahn und Bergstraße
export const ZUSCHLAG_MIN = 10;     // Parkplatzsuche, letzte Kilometer

/**
 * Luftlinie zwischen zwei Punkten auf der Erdkugel in km
 * ("Haversine-Formel" – Standardformel der Navigation).
 */
export function distanceKm(a, b) {
  const R = 6371; // Erdradius in km
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Geschätzte Anfahrtszeit in Minuten (gerundet auf 5 Minuten). */
export function estimateTravelMinutes(start, tour) {
  if (!start) return null;
  const ziel = tour.ausgangspunkt.koordinaten || tour.koordinaten;
  const km = distanceKm(start, ziel) * UMWEGFAKTOR;
  const minutes = (km / TEMPO_KMH) * 60 + ZUSCHLAG_MIN;
  return Math.round(minutes / 5) * 5;
}
