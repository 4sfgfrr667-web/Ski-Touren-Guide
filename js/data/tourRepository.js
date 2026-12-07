/**
 * tourRepository.js – Zugriff auf die Tourendatenbank
 * ------------------------------------------------------------
 * "Repository" (deutsch: Lager) ist ein übliches Muster: Alle anderen
 * Programmteile fragen NUR hier nach Touren. Woher die Daten kommen
 * (heute eine JSON-Datei, später vielleicht ein Server), muss außer
 * dieser Datei niemand wissen.
 */

let tours = [];
let startorte = [];

/** Lädt beide Datendateien einmalig beim Start der App. */
export async function loadDatabase() {
  const [tourResponse, startResponse] = await Promise.all([
    fetch('data/tours.json'),
    fetch('data/startorte.json'),
  ]);
  if (!tourResponse.ok || !startResponse.ok) {
    throw new Error('Tourendatenbank konnte nicht geladen werden.');
  }
  tours = await tourResponse.json();
  startorte = await startResponse.json();
}

/** Für Tests: Daten direkt setzen, ohne Datei zu laden. */
export function setDatabase(newTours, newStartorte = []) {
  tours = newTours;
  startorte = newStartorte;
}

export function getAllTours() {
  return tours;
}

export function getTourById(id) {
  return tours.find((t) => t.id === id) || null;
}

export function getStartorte() {
  return startorte;
}

export function getStartortById(id) {
  return startorte.find((s) => s.id === id) || null;
}
