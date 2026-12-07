/**
 * filter.js – Stufe 1 des Matchings: harte Ausschlusskriterien
 * ------------------------------------------------------------
 * Bevor Touren bewertet werden, werden alle Touren aussortiert, die
 * eine klare Grenze überschreiten. Das sind vor allem Sicherheitsgrenzen:
 * Eine Gletschertour ohne Gletschererfahrung darf niemals empfohlen werden,
 * egal wie gut sie sonst passt.
 *
 * Wichtig für die Nachvollziehbarkeit: Ausgeschlossene Touren verschwinden
 * nicht stillschweigend. Jede bekommt eine Liste von Gründen, die die
 * Ergebnisseite anzeigt.
 */

/**
 * Toleranzen: Um wie viel darf eine Tour den Wunsch des Nutzers übertreffen,
 * bevor sie ganz ausgeschlossen wird? Innerhalb der Toleranz wird sie nur
 * schlechter bewertet (siehe matching.js).
 */
export const TOLERANZ = {
  technikStufen: 1,        // max. 1 Stufe über dem eigenen Können
  hangneigungGrad: 5,      // max. 5° steiler als die Wohlfühlgrenze
  hoehenmeterFaktor: 1.3,  // max. 30 % mehr Höhenmeter
  dauerFaktor: 1.5,        // max. 50 % länger als verfügbare Zeit
  anfahrtFaktor: 1.25,     // max. 25 % längere Anfahrt
};

/**
 * Das für die Tour maßgebliche Können: Bei einer Gruppe richtet sich
 * die Tourenwahl nach dem schwächsten Mitglied (alpine Grundregel).
 */
export function effectiveSkill(prefs) {
  if (prefs.gruppengroesse > 1) return Math.min(prefs.koennen, prefs.gruppeKoennen);
  return prefs.koennen;
}

/**
 * Prüft eine Tour gegen alle Ausschlussregeln.
 * @returns {string[]} Liste der Gründe (leer = Tour bleibt im Rennen)
 */
export function exclusionReasons(tour, prefs, travelMin) {
  const reasons = [];
  const skill = effectiveSkill(prefs);

  if (prefs.laender && !prefs.laender.includes(tour.land)) {
    reasons.push(`Land ${tour.land} nicht ausgewählt`);
  }
  if (tour.technischeSchwierigkeit > skill + TOLERANZ.technikStufen) {
    reasons.push(`technisch zu schwierig (Stufe ${tour.technischeSchwierigkeit}, maßgebliches Können ${skill})`);
  }
  if (tour.maxHangneigung > prefs.maxHangneigung + TOLERANZ.hangneigungGrad) {
    reasons.push(`zu steil (${tour.maxHangneigung}° statt max. ${prefs.maxHangneigung}°)`);
  }
  if (tour.gletscher && !prefs.gletschererfahrung) {
    reasons.push('Gletschertour, aber keine Gletschererfahrung angegeben');
  }
  if (tour.tage > 1 && !prefs.mehrtaegig) {
    reasons.push(`mehrtägige Tour (${tour.tage} Tage), aber nur Tagestouren gewünscht`);
  }
  if (tour.hoehenmeter > prefs.maxHoehenmeter * TOLERANZ.hoehenmeterFaktor) {
    reasons.push(`zu viele Höhenmeter (${tour.hoehenmeter} statt max. ${prefs.maxHoehenmeter})`);
  }
  if (tour.tage === 1 && tour.dauerStunden > prefs.zeitStunden * TOLERANZ.dauerFaktor) {
    reasons.push(`zu lang (${String(tour.dauerStunden).replace('.', ',')} h statt max. ${prefs.zeitStunden} h)`);
  }
  if (travelMin != null && travelMin > prefs.maxAnfahrtMin * TOLERANZ.anfahrtFaktor) {
    reasons.push(`Anfahrt zu weit (ca. ${travelMin} min statt max. ${prefs.maxAnfahrtMin} min)`);
  }
  return reasons;
}

/**
 * Teilt alle Touren in "passend" und "ausgeschlossen".
 * @param {Array<{tour, travelMin}>} candidates
 */
export function applyFilters(candidates, prefs) {
  const passend = [];
  const ausgeschlossen = [];
  for (const candidate of candidates) {
    const gruende = exclusionReasons(candidate.tour, prefs, candidate.travelMin);
    if (gruende.length === 0) passend.push(candidate);
    else ausgeschlossen.push({ ...candidate, gruende });
  }
  return { passend, ausgeschlossen };
}
