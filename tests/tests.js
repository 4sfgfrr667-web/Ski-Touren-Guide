/**
 * tests.js – automatische Tests (laufen im Browser unter /tests/)
 * ------------------------------------------------------------
 * Eine Mini-Testumgebung ohne externe Bibliothek:
 *   test('Beschreibung', () => { ... Prüfungen ... })
 *   eq(ist, soll)        prüft Gleichheit
 *   near(ist, soll, d)   prüft "ungefähr gleich" (Kommazahlen)
 *   ok(bedingung)        prüft, dass etwas wahr ist
 *
 * Schlägt eine Prüfung fehl, wird der Test rot markiert und die
 * Abweichung angezeigt.
 */

import { distanceKm, estimateTravelMinutes, UMWEGFAKTOR, TEMPO_KMH, ZUSCHLAG_MIN } from '../js/logic/travel.js';
import { exclusionReasons, applyFilters, effectiveSkill, TOLERANZ } from '../js/logic/filter.js';
import {
  WEIGHTS, scoreTour, rankTours, scoreTechnik, scoreKondition, scoreZeit, scoreAnfahrt,
  scoreHangneigung, scoreAbfahrt, scoreFrequentierung,
} from '../js/logic/matching.js';
import { runSearch } from '../js/logic/search.js';
import { pickTourOfDay, dayNumber } from '../js/logic/tourOfDay.js';
import { generatePacklist, drinkLiters } from '../js/logic/packlist.js';
import { elevationApplies, elevationText, toGermanAspects, getAvalancheReport } from '../js/services/avalanche.js';
import { windFromComponents, degToCompass, getGeoSphere, getOpenMeteo } from '../js/services/weather.js';
import { sanitizePreferences, sanitizeHint, sanitizeRecommendation } from '../js/logic/aiSanitize.js';
import { normalize, groupByCountry, searchTours } from '../js/logic/tourLookup.js';
import { addRoute, matchRoute } from '../js/router.js';
import { DEFAULT_PREFERENCES, cleanPreferences } from '../js/store/preferences.js';
import { safeUrl } from '../js/ui/components.js';
import { askAssistant, askRecommendation } from '../js/services/ai.js';
import { plainText, summitName, licenseAllowed, pickPhoto, getTourPhoto } from '../js/services/photo.js';

/* ---------------- Mini-Testumgebung ---------------- */
const groups = [];
let current = null;
function group(name, fn) { current = { name, tests: [] }; groups.push(current); fn(); }
function test(name, fn) { current.tests.push({ name, fn }); }
class AssertionError extends Error {}
function eq(actual, expected, msg = '') {
  const a = JSON.stringify(actual); const e = JSON.stringify(expected);
  if (a !== e) throw new AssertionError(`${msg} erwartet ${e}, erhalten ${a}`);
}
function near(actual, expected, delta = 0.01, msg = '') {
  if (Math.abs(actual - expected) > delta) throw new AssertionError(`${msg} erwartet ≈${expected} (±${delta}), erhalten ${actual}`);
}
function ok(cond, msg = 'Bedingung nicht erfüllt') { if (!cond) throw new AssertionError(msg); }

/* ---------------- Testdaten ---------------- */
const tours = await (await fetch('../data/tours.json')).json();
const startorte = await (await fetch('../data/startorte.json')).json();
const byId = (id) => tours.find((t) => t.id === id);
const innsbruck = startorte.find((s) => s.id === 'innsbruck');

/** Eine künstliche Tour, bei der jede Eigenschaft bewusst gesetzt ist. */
function fakeTour(over = {}) {
  return {
    id: 'test', name: 'Testtour', land: 'AT', region: 'Test', gebiet: 'Test',
    ausgangspunkt: { name: 'Start', hoehe: 1500, koordinaten: { lat: 47.2, lon: 11.4 } },
    gipfelhoehe: 2500, hoehenmeter: 1000, dauerStunden: 5, tage: 1,
    konditionelleSchwierigkeit: 2, technischeSchwierigkeit: 2, maxHangneigung: 30,
    exposition: ['N'], abfahrtscharakter: 'offen', frequentierung: 'mittel', gletscher: false,
    koordinaten: { lat: 47.2, lon: 11.4 }, lawinenregion: { id: 'AT-07-14-03', warndienst: 'AT-07' },
    ...over,
  };
}
const prefs = (over = {}) => ({ ...DEFAULT_PREFERENCES, ...over });

/* ================================================================
 * 1. Tourendatenbank
 * ================================================================ */
group('Tourendatenbank (data/tours.json)', () => {
  test('enthält mindestens 20 Touren', () => ok(tours.length >= 20, `${tours.length} Touren`));
  test('alle IDs sind eindeutig', () => eq(new Set(tours.map((t) => t.id)).size, tours.length));
  test('alle 4 Länder sind vertreten', () => eq([...new Set(tours.map((t) => t.land))].sort(), ['AT', 'CH', 'DE', 'IT']));
  test('jede Tour hat alle Pflichtfelder', () => {
    const fields = ['id', 'name', 'land', 'region', 'ausgangspunkt', 'hoehenmeter', 'dauerStunden', 'konditionelleSchwierigkeit',
      'technischeSchwierigkeit', 'maxHangneigung', 'exposition', 'abfahrtscharakter', 'frequentierung', 'gipfelhoehe', 'koordinaten', 'datenstatus'];
    const optionalBeiQuelle = ['abfahrtscharakter', 'frequentierung']; // fehlen in offenen Quellen → null erlaubt
    tours.forEach((t) => fields.forEach((f) => ok(t[f] !== undefined && (t[f] !== null || (optionalBeiQuelle.includes(f) && t.datenstatus.quelle)), `${t.id}: Feld ${f} fehlt`)));
  });
  test('jede Tour ist entweder Beispiel (nicht verifiziert) oder hat eine vollständige Quellenangabe', () => {
    tours.forEach((t) => {
      const d = t.datenstatus;
      if (d.art === 'Beispieldaten') { eq(d.verifiziert, false, t.id); return; }
      eq(d.art, 'Offene Daten', t.id);
      ok(d.verifiziert === true && d.quelle && d.quelle.name && d.quelle.lizenz && d.quelle.url && d.quelle.routeId, `${t.id}: Quelle unvollständig`);
    });
  });
  test('belegte Touren tragen die SAC-Skala und eine passende technische Stufe', () => {
    const stufe = (s) => (s.startsWith('L') ? 1 : s.startsWith('WS') ? 2 : s.startsWith('ZS') ? 3 : 4);
    tours.filter((t) => t.datenstatus.quelle && !t.technikGeschaetzt).forEach((t) => eq(t.technischeSchwierigkeit, stufe(t.sacSkala), t.id));
  });
  test('geschätzte technische Stufe folgt der Regel aus der Steilheit (≤30° 1, ≤35° 2, ≤40° 3, sonst 4)', () => {
    const regel = (g) => (g <= 30 ? 1 : g <= 35 ? 2 : g <= 40 ? 3 : 4);
    tours.filter((t) => t.technikGeschaetzt).forEach((t) => {
      eq(t.technischeSchwierigkeit, regel(t.maxHangneigung), t.id);
      eq(t.sacSkala, null, t.id);
    });
  });
  test('jede belegte Tour hat einen Spurverlauf, der am Ausgangspunkt beginnt (data/tracks.json)', async () => {
    const tracks = await (await fetch('../data/tracks.json')).json();
    tours.filter((t) => t.datenstatus.quelle).forEach((t) => {
      const tr = tracks[t.id];
      ok(Array.isArray(tr) && tr.length >= 2, `${t.id}: keine Spur`);
      const s = t.ausgangspunkt.koordinaten;
      ok(Math.abs(tr[0][0] - s.lat) < 0.002 && Math.abs(tr[0][1] - s.lon) < 0.003, `${t.id}: Spur beginnt nicht am Ausgangspunkt`);
    });
  });
  test('Wertebereiche sind gültig', () => {
    const DIRS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
    tours.forEach((t) => {
      ok([1, 2, 3, 4].includes(t.technischeSchwierigkeit), `${t.id} Technik`);
      ok([1, 2, 3, 4].includes(t.konditionelleSchwierigkeit), `${t.id} Kondition`);
      // bis 60°: belegte Touren können einen Gipfelaufbau oder eine Felsrinne enthalten (Kapitel 4.7 und 4.8)
      ok(t.maxHangneigung >= 15 && t.maxHangneigung <= 60, `${t.id} Hangneigung`);
      ok(t.exposition.length > 0 && t.exposition.every((e) => DIRS.includes(e)), `${t.id} Exposition`);
      ok(['offen', 'wald', 'gletscher', 'steil', null].includes(t.abfahrtscharakter), `${t.id} Abfahrt`);
      ok(['niedrig', 'mittel', 'hoch', null].includes(t.frequentierung), `${t.id} Frequentierung`);
    });
  });
  test('Koordinaten liegen im Alpenraum (43–48,5° N, 5–17° O)', () => {
    tours.forEach((t) => {
      ok(t.koordinaten.lat > 43 && t.koordinaten.lat < 48.5 && t.koordinaten.lon > 5 && t.koordinaten.lon < 17, t.id);
    });
  });
  test('Höhenmeter ≈ Gipfelhöhe − Ausgangshöhe (± 10 %)', () => {
    tours.forEach((t) => {
      const diff = t.gipfelhoehe - t.ausgangspunkt.hoehe;
      ok(Math.abs(t.hoehenmeter - diff) <= 0.1 * t.hoehenmeter, `${t.id}: ${t.hoehenmeter} vs. ${diff}`);
    });
  });
  test('jede Tour hat eine Lawinenregion', () => tours.forEach((t) => ok(t.lawinenregion && t.lawinenregion.id, t.id)));
  test('Gletschertouren haben Abfahrtscharakter "gletscher"', () => {
    tours.filter((t) => t.gletscher).forEach((t) => eq(t.abfahrtscharakter, 'gletscher', t.id));
  });
});

/* ================================================================
 * 2. Anfahrtsschätzung
 * ================================================================ */
group('Anfahrtsschätzung (travel.js)', () => {
  test('Abstand eines Punktes zu sich selbst = 0', () => near(distanceKm(innsbruck, innsbruck), 0, 1e-9));
  test('Luftlinie Innsbruck–München ≈ 97 km', () => {
    const muc = startorte.find((s) => s.id === 'muenchen');
    near(distanceKm(innsbruck, muc), 97, 3);
  });
  test('Formel: (km × Umwegfaktor / Tempo × 60 + Zuschlag), gerundet auf 5 min', () => {
    const tour = fakeTour({ ausgangspunkt: { name: 'X', hoehe: 1000, koordinaten: { lat: 47.5, lon: 11.4041 } } });
    const km = distanceKm(innsbruck, { lat: 47.5, lon: 11.4041 });
    const expected = Math.round(((km * UMWEGFAKTOR) / TEMPO_KMH * 60 + ZUSCHLAG_MIN) / 5) * 5;
    eq(estimateTravelMinutes(innsbruck, tour), expected);
  });
  test('ohne Startort → null (keine erfundene Anfahrt)', () => eq(estimateTravelMinutes(null, fakeTour()), null));
});

/* ================================================================
 * 3. Ausschlussfilter
 * ================================================================ */
group('Ausschlussfilter (filter.js)', () => {
  test('passende Tour wird nicht ausgeschlossen', () => eq(exclusionReasons(fakeTour(), prefs(), 60), []));
  test('Gletschertour ohne Gletschererfahrung wird ausgeschlossen', () => {
    ok(exclusionReasons(fakeTour({ gletscher: true }), prefs({ gletschererfahrung: false }), 60).length === 1);
  });
  test('Gletschertour mit Gletschererfahrung bleibt', () => {
    eq(exclusionReasons(fakeTour({ gletscher: true }), prefs({ gletschererfahrung: true }), 60), []);
  });
  test(`Technik: +${TOLERANZ.technikStufen} Stufe erlaubt, +2 ausgeschlossen`, () => {
    eq(exclusionReasons(fakeTour({ technischeSchwierigkeit: 3 }), prefs({ koennen: 2 }), 60), []);
    eq(exclusionReasons(fakeTour({ technischeSchwierigkeit: 4 }), prefs({ koennen: 2 }), 60).length, 1);
  });
  test('Gruppe richtet sich nach dem schwächsten Mitglied', () => {
    eq(effectiveSkill(prefs({ koennen: 4, gruppengroesse: 3, gruppeKoennen: 1 })), 1);
    eq(effectiveSkill(prefs({ koennen: 4, gruppengroesse: 1, gruppeKoennen: 1 })), 4, 'allein zählt nur das eigene Können:');
    ok(exclusionReasons(fakeTour({ technischeSchwierigkeit: 3 }), prefs({ koennen: 4, gruppengroesse: 3, gruppeKoennen: 1 }), 60).length > 0);
  });
  test('Hangneigung: bis +5° erlaubt, darüber ausgeschlossen', () => {
    eq(exclusionReasons(fakeTour({ maxHangneigung: 35 }), prefs({ maxHangneigung: 30 }), 60), []);
    eq(exclusionReasons(fakeTour({ maxHangneigung: 36 }), prefs({ maxHangneigung: 30 }), 60).length, 1);
  });
  test('Höhenmeter: bis +30 % erlaubt', () => {
    eq(exclusionReasons(fakeTour({ hoehenmeter: 1300 }), prefs({ maxHoehenmeter: 1000 }), 60), []);
    eq(exclusionReasons(fakeTour({ hoehenmeter: 1301 }), prefs({ maxHoehenmeter: 1000 }), 60).length, 1);
  });
  test('Dauer: bis +50 % erlaubt', () => {
    eq(exclusionReasons(fakeTour({ dauerStunden: 7.5 }), prefs({ zeitStunden: 5 }), 60), []);
    eq(exclusionReasons(fakeTour({ dauerStunden: 8 }), prefs({ zeitStunden: 5 }), 60).length, 1);
  });
  test('Mehrtägige Tour nur, wenn gewünscht', () => {
    eq(exclusionReasons(fakeTour({ tage: 2 }), prefs({ mehrtaegig: false }), 60).length, 1);
    eq(exclusionReasons(fakeTour({ tage: 2 }), prefs({ mehrtaegig: true }), 60), []);
  });
  test('Anfahrt: bis +25 % erlaubt', () => {
    eq(exclusionReasons(fakeTour(), prefs({ maxAnfahrtMin: 100 }), 125), []);
    eq(exclusionReasons(fakeTour(), prefs({ maxAnfahrtMin: 100 }), 130).length, 1);
  });
  test('nicht gewähltes Land wird ausgeschlossen', () => {
    eq(exclusionReasons(fakeTour({ land: 'CH' }), prefs({ laender: ['AT'] }), 60).length, 1);
  });
  test('applyFilters teilt korrekt auf und liefert Gründe', () => {
    const r = applyFilters([{ tour: fakeTour(), travelMin: 60 }, { tour: fakeTour({ id: 'g', gletscher: true }), travelMin: 60 }], prefs());
    eq(r.passend.length, 1); eq(r.ausgeschlossen.length, 1); ok(r.ausgeschlossen[0].gruende.length > 0);
  });
});

/* ================================================================
 * 4. Matching
 * ================================================================ */
group('Matching-Algorithmus (matching.js)', () => {
  test('Gewichte ergeben zusammen 100', () => eq(Object.values(WEIGHTS).reduce((a, b) => a + b, 0), 100));
  test('perfekt passende Tour erreicht 100 %', () => {
    const p = prefs({ koennen: 2, maxHoehenmeter: 1000, zeitStunden: 5, maxAnfahrtMin: 120, abfahrt: 'offen', frequentierung: 'egal' });
    near(scoreTour(fakeTour(), p, 0).total, 100, 0.001);
  });
  test('Rechenbeispiel aus der Dokumentation (Poncione Cavagnolo) = 94,1 %', () => {
    const p = prefs({ koennen: 3, maxHoehenmeter: 1200, maxHangneigung: 35, zeitStunden: 7, gruppengroesse: 4, gruppeKoennen: 4 });
    eq(scoreTour(byId('ch-poncione-cavagnolo'), p, 40).total, 94.1);
  });
  test('alle Teilwerte liegen zwischen 0 und 1', () => {
    tours.forEach((t) => scoreTour(t, prefs(), 90).details.forEach((d) => ok(d.score >= 0 && d.score <= 1, `${t.id} ${d.key}`)));
  });
  test('Technik: gleich = 1, eine Stufe leichter = 0,85, eine schwerer = 0,3', () => {
    near(scoreTechnik(fakeTour({ technischeSchwierigkeit: 2 }), prefs({ koennen: 2 })).score, 1);
    near(scoreTechnik(fakeTour({ technischeSchwierigkeit: 1 }), prefs({ koennen: 2 })).score, 0.85);
    near(scoreTechnik(fakeTour({ technischeSchwierigkeit: 3 }), prefs({ koennen: 2 })).score, 0.3);
  });
  test('Kondition: am Limit 1, bei +15 % = 0,5, bei +30 % = 0', () => {
    near(scoreKondition(fakeTour({ hoehenmeter: 1000 }), prefs({ maxHoehenmeter: 1000 })).score, 1);
    near(scoreKondition(fakeTour({ hoehenmeter: 1150 }), prefs({ maxHoehenmeter: 1000 })).score, 0.5);
    near(scoreKondition(fakeTour({ hoehenmeter: 1300 }), prefs({ maxHoehenmeter: 1000 })).score, 0);
  });
  test('Zeit: passt = 1, +25 % = 0,5', () => {
    near(scoreZeit(fakeTour({ dauerStunden: 4 }), prefs({ zeitStunden: 5 })).score, 1);
    near(scoreZeit(fakeTour({ dauerStunden: 6.25 }), prefs({ zeitStunden: 5 })).score, 0.5);
  });
  test('Anfahrt: 0 min = 1, am Limit = 0,5, unbekannt = 0,5 (neutral)', () => {
    near(scoreAnfahrt(0, prefs({ maxAnfahrtMin: 100 })).score, 1);
    near(scoreAnfahrt(100, prefs({ maxAnfahrtMin: 100 })).score, 0.5);
    near(scoreAnfahrt(null, prefs()).score, 0.5);
  });
  test('Hangneigung: innerhalb 1, darüber 0,4', () => {
    near(scoreHangneigung(fakeTour({ maxHangneigung: 30 }), prefs({ maxHangneigung: 30 })).score, 1);
    near(scoreHangneigung(fakeTour({ maxHangneigung: 33 }), prefs({ maxHangneigung: 30 })).score, 0.4);
  });
  test('Abfahrt und Andrang werten Wünsche korrekt', () => {
    near(scoreAbfahrt(fakeTour({ abfahrtscharakter: 'wald' }), prefs({ abfahrt: 'offen' })).score, 0.3);
    near(scoreFrequentierung(fakeTour({ frequentierung: 'hoch' }), prefs({ frequentierung: 'ruhig' })).score, 0.2);
    near(scoreFrequentierung(fakeTour({ frequentierung: 'hoch' }), prefs({ frequentierung: 'belebt' })).score, 1);
  });
  test('fehlende Angaben (Andrang, Abfahrt) werden neutral mit 0,6 bewertet', () => {
    near(scoreFrequentierung(fakeTour({ frequentierung: null }), prefs({ frequentierung: 'ruhig' })).score, 0.6);
    near(scoreAbfahrt(fakeTour({ abfahrtscharakter: null }), prefs({ abfahrt: 'wald' })).score, 0.6);
    near(scoreAbfahrt(fakeTour({ abfahrtscharakter: null }), prefs({ abfahrt: 'egal' })).score, 1);
  });
  test('Sortierung "match" absteigend, "hoehenmeter" aufsteigend', () => {
    const c = tours.slice(0, 8).map((t) => ({ tour: t, travelMin: 60 }));
    const m = rankTours(c, prefs(), 'match');
    for (let i = 1; i < m.length; i++) ok(m[i - 1].match.total >= m[i].match.total);
    const h = rankTours(c, prefs(), 'hoehenmeter');
    for (let i = 1; i < h.length; i++) ok(h[i - 1].tour.hoehenmeter <= h[i].tour.hoehenmeter);
  });
  test('Gesamtsuche: keine ausgeschlossene Tour taucht in den Ergebnissen auf', () => {
    const r = runSearch(tours, prefs({ startort: 'innsbruck' }), startorte);
    eq(r.results.length + r.excluded.length, tours.length);
    const ids = new Set(r.results.map((x) => x.tour.id));
    r.excluded.forEach((e) => ok(!ids.has(e.tour.id)));
  });
  test('Gesamtsuche: Anfänger ohne Gletschererfahrung erhält nie eine Gletschertour', () => {
    const r = runSearch(tours, prefs({ koennen: 1, gletschererfahrung: false, mehrtaegig: true, maxAnfahrtMin: 600, maxHoehenmeter: 2500 }), startorte);
    ok(r.results.every((x) => !x.tour.gletscher));
  });
});

/* ================================================================
 * 5. Tour des Tages und Packliste
 * ================================================================ */
group('Tour des Tages (tourOfDay.js)', () => {
  test('gleiches Datum → gleiche Tour', () => {
    eq(pickTourOfDay(tours, new Date(2026, 11, 7)).id, pickTourOfDay(tours, new Date(2026, 11, 7, 18)).id);
  });
  test('aufeinanderfolgende Tage → verschiedene Touren', () => {
    ok(pickTourOfDay(tours, new Date(2026, 11, 7)).id !== pickTourOfDay(tours, new Date(2026, 11, 8)).id);
  });
  test('mit Anfänger-Profil nur Touren, die die Filter bestehen', () => {
    const p = prefs({ koennen: 1, maxHangneigung: 25, maxHoehenmeter: 900 });
    for (let d = 0; d < 30; d++) {
      const t = pickTourOfDay(tours, new Date(2026, 0, 1 + d), p);
      eq(exclusionReasons(t, p, null), [], `Tag ${d}:`);
    }
  });
  test('Tagesnummer zählt korrekt weiter', () => eq(dayNumber(new Date(2026, 11, 8)) - dayNumber(new Date(2026, 11, 7)), 1));
});

group('Packlisten-Generator (packlist.js)', () => {
  test('Grundausrüstung (LVS, Schaufel, Sonde) ist immer dabei', () => {
    const ids = generatePacklist(fakeTour()).map((i) => i.id);
    ['lvs', 'schaufel', 'sonde'].forEach((x) => ok(ids.includes(x), x));
  });
  test('Gletschertour → Gurt, Seil, Steigeisen', () => {
    const ids = generatePacklist(fakeTour({ gletscher: true })).map((i) => i.id);
    ['gurt', 'seil', 'steigeisen'].forEach((x) => ok(ids.includes(x), x));
  });
  test('keine Gletschertour → kein Seil', () => ok(!generatePacklist(fakeTour()).some((i) => i.id === 'seil')));
  test('Mehrtagestour → Hüttenschlafsack und Stirnlampe', () => {
    const ids = generatePacklist(fakeTour({ tage: 2 })).map((i) => i.id);
    ok(ids.includes('huettenschlafsack') && ids.includes('stirnlampe'));
  });
  test('Zusatzgegenstände nennen einen Grund', () => {
    generatePacklist(fakeTour({ gletscher: true, tage: 2 }), 4)
      .filter((i) => !['lvs', 'schaufel'].includes(i.id) && i.grund !== undefined)
      .forEach((i) => ok(i.grund.length > 0, i.id));
  });
  test('keine doppelten Einträge', () => {
    const ids = generatePacklist(fakeTour({ gletscher: true, maxHangneigung: 40, tage: 2, gipfelhoehe: 4000 }), 5).map((i) => i.id);
    eq(new Set(ids).size, ids.length);
  });
  test('Trinkmenge: 0,5 l pro 2 h, mind. 1 l, auf 0,5 l aufgerundet', () => {
    eq(drinkLiters(fakeTour({ dauerStunden: 2 })), 1);
    eq(drinkLiters(fakeTour({ dauerStunden: 5 })), 1.5);
    eq(drinkLiters(fakeTour({ dauerStunden: 8 })), 2);
  });
});

/* ================================================================
 * 6. Externe Datendienste (mit simulierten Server-Antworten)
 * ================================================================ */
group('Datendienste (avalanche.js, weather.js)', () => {
  test('Höhenbereiche werden korrekt ausgewertet', () => {
    ok(elevationApplies({ lowerBound: '2400' }, 1700, 3000));
    ok(!elevationApplies({ lowerBound: '2400' }, 1000, 2000));
    ok(!elevationApplies({ upperBound: '1800' }, 2000, 2800));
    eq(elevationText({ lowerBound: '2400' }), 'oberhalb 2400 m');
    eq(elevationText({ upperBound: 'treeline' }), 'unterhalb Waldgrenze');
  });
  test('Expositionen werden ins Deutsche übersetzt', () => eq(toGermanAspects(['N', 'NE', 'E', 'SW']), ['N', 'NO', 'O', 'SW']));
  test('Wind aus u/v-Komponenten: Nordwind (v = −5 m/s) → 18 km/h aus N', () => {
    const w = windFromComponents(0, -5);
    near(w.kmh, 18, 0.01); eq(degToCompass(w.grad), 'N');
  });
  test('Westwind (u = +10 m/s) kommt aus W', () => eq(degToCompass(windFromComponents(10, 0).grad), 'W'));

  test('Lagebericht wird korrekt ausgewertet (simulierte Antwort)', async () => {
    const now = new Date('2026-12-07T10:00:00Z');
    const fakeBulletin = { bulletins: [{
      validTime: { startTime: '2026-12-06T16:00:00Z', endTime: '2026-12-07T16:00:00Z' },
      publicationTime: '2026-12-06T16:00:00Z',
      regions: [{ regionID: 'AT-07-14-03', name: 'Testregion' }],
      dangerRatings: [{ mainValue: 'low', elevation: { upperBound: '2400' } }, { mainValue: 'considerable', elevation: { lowerBound: '2400' } }],
      avalancheProblems: [{ problemType: 'wind_slab', aspects: ['N', 'NE'], elevation: { lowerBound: '2400' } }],
      source: { provider: { name: 'LWD Test', website: 'https://example.org' } },
    }] };
    const realFetch = window.fetch;
    window.fetch = async () => ({ ok: true, json: async () => fakeBulletin });
    try {
      const r = await getAvalancheReport(fakeTour({ exposition: ['N'] }), now);
      eq(r.verfuegbar, true); eq(r.maxStufe, 3); eq(r.problems[0].typ, 'Triebschnee'); eq(r.problems[0].tourBetroffen, true);
      eq(r.quelle, 'LWD Test');
    } finally { window.fetch = realFetch; }
  });
  test('kein Bericht vorhanden → "nicht verfügbar" statt erfundener Werte', async () => {
    const realFetch = window.fetch;
    window.fetch = async () => ({ ok: false, status: 404 });
    try {
      const r = await getAvalancheReport(fakeTour(), new Date('2026-07-01T10:00:00Z'));
      eq(r.verfuegbar, false); ok(r.grund.length > 0); eq(r.maxStufe, undefined);
    } finally { window.fetch = realFetch; }
  });
  test('Wetterserver nicht erreichbar → "nicht verfügbar" statt erfundener Werte', async () => {
    const realFetch = window.fetch;
    window.fetch = async () => { throw new Error('offline'); };
    try {
      const g = await getGeoSphere(47, 11); const o = await getOpenMeteo(47, 11, 2500);
      eq(g.verfuegbar, false); eq(o.verfuegbar, false); eq(g.temperatur, undefined);
    } finally { window.fetch = realFetch; }
  });
});

/* ================================================================
 * 7. Router
 * ================================================================ */
group('Router (router.js)', () => {
  const v = () => {};
  addRoute('/', v, 'home'); addRoute('/tour/:id', v, null); addRoute('/finder/:schritt?', v, 'finder');
  test('Startseite wird erkannt', () => eq(matchRoute('#/').route.navKey, 'home'));
  test('Platzhalter :id wird ausgelesen', () => eq(matchRoute('#/tour/glungezer').params, { id: 'glungezer' }));
  test('optionaler Platzhalter funktioniert mit und ohne Wert', () => {
    eq(matchRoute('#/finder').params, {}); eq(matchRoute('#/finder/3').params, { schritt: '3' });
  });
  test('unbekannte Adresse → null', () => eq(matchRoute('#/gibtsnicht/1/2'), null));
});

/* ================================================================
 * 8. KI-Assistent: Bereinigung der Modellantwort
 * ================================================================ */
group('KI-Antwort prüfen (aiSanitize.js)', () => {
  const ids = ['innsbruck', 'salzburg'];
  test('gültige Werte werden übernommen', () => {
    eq(sanitizePreferences({ startort: 'innsbruck', koennen: 1, abfahrt: 'wald' }, ids), { startort: 'innsbruck', koennen: 1, abfahrt: 'wald' });
  });
  test('unbekannte Felder und Startorte werden verworfen', () => {
    eq(sanitizePreferences({ startort: 'mars', hack: true, __proto__: { x: 1 } }, ids), {});
  });
  test('Zahlen werden auf erlaubte Werte gerundet', () => {
    const r = sanitizePreferences({ maxHangneigung: 33, zeitStunden: 4, maxAnfahrtMin: 1000, koennen: 9, gruppengroesse: 3 }, ids);
    eq(r, { maxAnfahrtMin: 300, koennen: 4, maxHangneigung: 35, zeitStunden: 3, gruppengroesse: 2 });
  });
  test('Länderliste: nur gültige, nie leer', () => {
    eq(sanitizePreferences({ laender: ['AT', 'XX', 'AT'] }, ids), { laender: ['AT'] });
    eq(sanitizePreferences({ laender: ['XX'] }, ids), {});
  });
  test('falsche Datentypen werden ignoriert', () => {
    eq(sanitizePreferences({ koennen: '3', mehrtaegig: 'ja', gletschererfahrung: 1 }, ids), {});
    eq(sanitizePreferences(null, ids), {});
  });
  test('Hinweistext wird gekürzt, Nicht-Text ergibt leeren Text', () => {
    eq(sanitizeHint('  Hallo  '), 'Hallo');
    eq(sanitizeHint('x'.repeat(1000)).length, 400);
    eq(sanitizeHint({}), '');
  });
});

/* ================================================================
 * 9. Tourensuche auf der Seite "Bedingungen"
 * ================================================================ */
group('Tourensuche und Sortierung (tourLookup.js)', () => {
  test('Länder und Touren sind alphabetisch sortiert', () => {
    const g = groupByCountry(tours);
    eq(g.map((x) => x.name), [...g.map((x) => x.name)].sort((a, b) => a.localeCompare(b, 'de')));
    g.forEach((x) => {
      const names = x.tours.map((t) => t.name);
      eq(names, [...names].sort((a, b) => a.localeCompare(b, 'de', { sensitivity: 'base' })), x.name);
    });
    eq(g.reduce((n, x) => n + x.tours.length, 0), tours.length);
  });
  test('Umlaute und Groß-/Kleinschreibung spielen keine Rolle', () => {
    eq(normalize('Großer Bärenkopf'), 'grosser baerenkopf');
    const t = [{ name: 'Flüela Schwarzhorn', land: 'CH', ausgangspunkt: { name: 'Flüelapass' }, region: 'x' }];
    eq(searchTours(t, 'flueela').length, 1);
    eq(searchTours(t, 'FLÜELA schwarz').length, 1);
    eq(searchTours(t, 'piz').length, 0);
  });
  test('Suche findet auch über Ausgangspunkt und Land; leere Suche ergibt nichts', () => {
    const t = [{ name: 'Gilfert', land: 'AT', ausgangspunkt: { name: 'Innerst' }, region: 'Tuxer Alpen' }]; // frei erfundenes Testobjekt für die Suchfunktion
    eq(searchTours(t, 'innerst').length, 1);
    eq(searchTours(t, 'österreich').length, 1);
    eq(searchTours(t, '   ').length, 0);
  });
  test('Treffer am Namensanfang stehen vorne, höchstens 8 Treffer', () => {
    const t = ['Ahorn', 'Zahn', 'Hornspitze'].map((n) => ({ name: n, land: 'AT', ausgangspunkt: { name: 'x' }, region: 'y' }));
    eq(searchTours(t, 'horn').map((x) => x.name), ['Hornspitze', 'Ahorn']);
    ok(searchTours(tours, 'a').length <= 8);
  });
});

/* ================================================================
 * 10. Regressionstests aus der Fehlersuche (Phase 13)
 * ================================================================ */
group('Regression: Fehler aus der Fehlersuche', () => {
  test('kaputte %-Kodierung in der Adresse stürzt nicht ab', () => {
    eq(matchRoute('#/tour/%').params, { id: '%' });
    eq(matchRoute('#/tour/%E0%A4%A').params, { id: '%E0%A4%A' });
  });
  test('gespeicherte Einstellungen: ungültige Werte werden durch Standardwerte ersetzt', () => {
    const r = cleanPreferences({ koennen: 'abc', maxHoehenmeter: 0, zeitStunden: -1, laender: 'AT', maxHangneigung: null,
      gruppengroesse: 'x', abfahrt: '<img>', gletschererfahrung: 'ja', maxAnfahrtMin: Infinity });
    eq(r, DEFAULT_PREFERENCES);
  });
  test('gespeicherte Einstellungen: gültige Werte bleiben, leere Länderliste ist erlaubt', () => {
    const r = cleanPreferences({ koennen: 3, laender: [], maxHoehenmeter: 1550, startort: 'gps', startKoordinaten: { lat: 47.2, lon: 11.4 } });
    eq([r.koennen, r.laender, r.maxHoehenmeter, r.startort, r.startKoordinaten], [3, [], 1550, 'gps', { lat: 47.2, lon: 11.4 }]);
  });
  test('gespeicherte Einstellungen: kein Objekt (Zahl, Text, Liste, null) → Standardwerte', () => {
    [5, 'x', [], null, undefined].forEach((raw) => eq(cleanPreferences(raw), DEFAULT_PREFERENCES));
    eq(cleanPreferences({ startKoordinaten: { lat: 'x', lon: 11 } }).startKoordinaten, undefined);
  });
  test('Lagebericht "keine Einstufung" wird nicht als "kein Schnee" angezeigt', async () => {
    const now = new Date('2026-12-07T10:00:00Z');
    const bulletin = { bulletins: [{ validTime: { startTime: '2026-12-06T16:00:00Z', endTime: '2026-12-07T16:00:00Z' },
      regions: [{ regionID: 'AT-07-14-03' }], dangerRatings: [{ mainValue: 'no_rating' }] }] };
    const realFetch = window.fetch;
    window.fetch = async () => ({ ok: true, json: async () => bulletin });
    try {
      const r = await getAvalancheReport(fakeTour(), now);
      eq([r.maxStufe, r.maxStufeText], [0, 'keine Einstufung']);
    } finally { window.fetch = realFetch; }
  });
  test('Lagebericht mit leeren Einträgen in Einstufungen und Problemen → kein Programmfehler', async () => {
    const bulletin = { bulletins: [{ validTime: { startTime: '2026-12-06T16:00:00Z', endTime: '2026-12-07T16:00:00Z' },
      regions: [{ regionID: 'AT-07-14-03' }], dangerRatings: [null, 5, { mainValue: 'moderate' }], avalancheProblems: [null, 'x', { problemType: 'wind_slab', aspects: ['N'] }] }] };
    const realFetch = window.fetch;
    window.fetch = async () => ({ ok: true, json: async () => bulletin });
    try {
      const r = await getAvalancheReport(fakeTour({ exposition: ['N'] }), new Date('2026-12-07T10:00:00Z'));
      eq([r.verfuegbar, r.maxStufe, r.problems.length], [true, 2, 1]);
    } finally { window.fetch = realFetch; }
  });
  test('unvollständiger oder unlesbarer Lagebericht → "kein Bericht", ohne Programmfehlermeldung', async () => {
    const realFetch = window.fetch;
    try {
      for (const json of [async () => ({ bulletins: [{ regions: [] }] }), async () => { throw new SyntaxError('Unexpected token'); }, async () => null]) {
        window.fetch = async () => ({ ok: true, json });
        const r = await getAvalancheReport(fakeTour(), new Date('2026-12-07T10:00:00Z'));
        eq(r.verfuegbar, false);
        ok(!/Cannot read|undefined|Unexpected/.test(r.grund), r.grund);
      }
    } finally { window.fetch = realFetch; }
  });
  const commonsPage = (title, over = {}, index = 1) => ({ title, index, imageinfo: [{
    mime: 'image/jpeg', width: 3000, height: 2000, thumburl: 'https://upload.wikimedia.org/x/' + encodeURIComponent(title), descriptionurl: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title),
    extmetadata: { Artist: { value: '<a href="https://x">Max <b>Muster</b></a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } }, ...over }] });
  test('Fotos: Lizenzen, Gipfelname und Text aus HTML', () => {
    ['CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 2.5 CH', 'CC0', 'Public domain', 'PD-old'].forEach((l) => ok(licenseAllowed(l), l));
    ['CC BY-NC 2.0', 'CC BY-ND 4.0', 'GFDL', 'All rights reserved', '', null].forEach((l) => ok(!licenseAllowed(l), String(l)));
    eq(summitName('Heimgarten (von Ohlstadt)'), 'heimgarten');
    eq(summitName('Flüela Schwarzhorn'), 'flueela schwarzhorn');
    eq(plainText('<a href="x">Max <b>Muster</b></a><img src=x onerror=window.__fotoXss=1>'), 'Max Muster');
    ok(!window.__fotoXss);
  });
  test('Fotos: Auswahl nach Gipfelname, Entfernung und Regeln', () => {
    const tour = { id: 't', name: 'Schwarzhorn' };
    const resp = (...pages) => ({ query: { pages: Object.fromEntries(pages.map((p, i) => [i, p])) } });
    eq(pickPhoto(resp(commonsPage('File:Hütte.jpg', {}, 1), commonsPage('File:Schwarzhorn Nordseite.jpg', {}, 5)), tour).title, 'Schwarzhorn Nordseite.jpg');
    eq(pickPhoto(resp(commonsPage('File:A.jpg', {}, 3), commonsPage('File:B.jpg', {}, 1)), tour).title, 'B.jpg');
    eq(pickPhoto(resp(commonsPage('File:A.jpg', {}, 1)), tour).nameHit, false);
    const nope = [
      commonsPage('File:Karte Schwarzhorn.jpg'), commonsPage('File:x.png', { mime: 'image/png' }), commonsPage('File:klein.jpg', { width: 640 }),
      commonsPage('File:nc.jpg', { extmetadata: { LicenseShortName: { value: 'CC BY-NC 4.0' } } }),
      commonsPage('File:ns.jpg', { extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Restrictions: { value: 'personality' } } }),
      commonsPage('File:fremd.jpg', { thumburl: 'https://evil.example/a.jpg' }), commonsPage('File:fremd2.jpg', { descriptionurl: 'javascript:alert(1)' }),
    ];
    eq(pickPhoto(resp(...nope), tour), null);
    [null, {}, { query: {} }, { query: { pages: 'x' } }, { query: { pages: { 1: null, 2: { title: 5 } } } }].forEach((r) => eq(pickPhoto(r, tour), null));
    eq(pickPhoto(resp(commonsPage('File:Z.jpg', { extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Artist: { value: '<script>alert(1)</script>' } } })), tour).artist, 'unbekannt');
  });
  test('Fotos: Abruf mit Zwischenspeicher, Fehler werfen nicht', async () => {
    const realFetch = window.fetch;
    const saved = localStorage.getItem('skitouren-guide/fotos-v1');
    localStorage.removeItem('skitouren-guide/fotos-v1');
    const tour = { id: 'foto-test', name: 'Schwarzhorn', koordinaten: { lat: 46.7, lon: 9.9 } };
    try {
      let calls = 0; let url = '';
      window.fetch = async (u) => { calls++; url = String(u); return { ok: true, json: async () => ({ query: { pages: { 1: commonsPage('File:Schwarzhorn.jpg') } } }) }; };
      eq((await getTourPhoto(tour)).license, 'CC BY-SA 4.0');
      await getTourPhoto(tour);
      eq(calls, 1);
      ok(url.includes('ggscoord=46.7%7C9.9') && url.includes('origin=*') && url.includes('ggsradius=2500'), url);
      window.fetch = async () => { throw new TypeError('offline'); };
      eq(await getTourPhoto({ ...tour, id: 'foto-test-2' }), null);
      window.fetch = async () => ({ ok: false, status: 500 });
      eq(await getTourPhoto({ ...tour, id: 'foto-test-3' }), null);
      calls = 0; window.fetch = async () => { calls++; return { ok: true, json: async () => ({}) }; };
      eq(await getTourPhoto({ ...tour, id: 'foto-test-4' }), null); await getTourPhoto({ ...tour, id: 'foto-test-4' });
      eq(calls, 1); // "nichts gefunden" wird gemerkt, Fehler nicht
      eq(await getTourPhoto({ id: 'x', name: 'y' }), null);
      localStorage.setItem('skitouren-guide/fotos-v1', JSON.stringify({ 'foto-test': { url: 'https://evil.example/a.jpg', page: 'x', artist: 'a', license: 'l', ts: Date.now() } }));
      calls = 0; window.fetch = async () => { calls++; return { ok: true, json: async () => ({}) }; };
      await getTourPhoto(tour); eq(calls, 1); // manipulierter Zwischenspeicher wird verworfen
    } finally {
      window.fetch = realFetch;
      if (saved === null) localStorage.removeItem('skitouren-guide/fotos-v1'); else localStorage.setItem('skitouren-guide/fotos-v1', saved);
    }
  });
  test('KI-Empfehlung: nur Touren aus der Kandidatenliste, höchstens 3, keine Dubletten, Texte begrenzt', () => {
    const raw = { auswahl: [{ id: 'a', begruendung: 'x'.repeat(900) }, { id: 'erfunden', begruendung: 'y' }, { id: 'a', begruendung: 'doppelt' },
      { id: 'b', begruendung: 'ok' }, { id: 'c', begruendung: 'ok' }, { id: 'd', begruendung: 'zu viele' }, 42, null], fazit: 'z'.repeat(900) };
    const r = sanitizeRecommendation(raw, ['a', 'b', 'c', 'd']);
    eq(r.auswahl.map((x) => x.id), ['a', 'b', 'c']);
    eq(r.auswahl[0].begruendung.length, 400);
    eq(r.fazit.length, 400);
    eq(sanitizeRecommendation(null, ['a']), { auswahl: [], fazit: '' });
    eq(sanitizeRecommendation({ auswahl: 'kaputt', fazit: 5 }, ['a']), { auswahl: [], fazit: '' });
  });
  test('KI-Empfehlung: erfundene Touren aus der Proxy-Antwort werden verworfen', async () => {
    const realFetch = window.fetch;
    try {
      let sent;
      window.fetch = async (url, init) => { sent = JSON.parse(init.body); return { ok: true, status: 200, json: async () => ({ auswahl: [{ id: 'gibt-es-nicht', begruendung: 'x' }, { id: 'a', begruendung: 'passt' }], fazit: 'f' }) }; };
      const r = await askRecommendation({ wunsch: 'chillig', profil: 'p', kandidaten: [{ id: 'a', punkte: 90 }, { id: 'b', punkte: 80 }] });
      eq(r.auswahl.map((x) => x.id), ['a']);
      eq(sent.kandidaten.length, 2);
      let msg = '';
      try { await askRecommendation({ kandidaten: [] }); } catch (e) { msg = e.message; }
      ok(msg.length > 0);
    } finally { window.fetch = realFetch; }
  });
  test('KI-Assistent: Fehler des Proxys erscheinen mit Fehlercode in der Meldung', async () => {
    const realFetch = window.fetch;
    try {
      window.fetch = async () => ({ ok: false, status: 502, json: async () => ({ error: 'upstream', status: 401, type: 'authentication_error' }) });
      let msg = '';
      try { await askAssistant('Ich bin Anfänger und möchte eine Tagestour'); } catch (e) { msg = e.message; }
      ok(msg.includes('upstream 401 authentication_error'), msg);
      window.fetch = async () => ({ ok: false, status: 500, json: async () => { throw new SyntaxError('x'); } });
      msg = '';
      try { await askAssistant('Ich bin Anfänger und möchte eine Tagestour'); } catch (e) { msg = e.message; }
      ok(msg.includes('Fehlercode: 500'), msg);
    } finally { window.fetch = realFetch; }
  });
  test('unvollständige Wetterdaten → verständliche Meldung statt Programmfehler', async () => {
    const realFetch = window.fetch;
    window.fetch = async () => ({ ok: true, json: async () => ({ timestamps: ['x'], features: [{ properties: { parameters: { '2t': {} } } }], daily: { time: ['a', 'b'] } }) });
    try {
      const g = await getGeoSphere(47, 11);
      const o = await getOpenMeteo(47, 11, 2000);
      eq([g.verfuegbar, g.grund], [false, 'GeoSphere hat unvollständige Daten geliefert.']);
      eq([o.verfuegbar, o.grund], [false, 'Open-Meteo hat unvollständige Daten geliefert.']);
    } finally { window.fetch = realFetch; }
  });
  test('Links aus fremden Daten: nur http(s), kein "javascript:"', () => {
    eq(safeUrl('javascript:alert(1)'), '#');
    eq(safeUrl(' JavaScript:alert(1)'), '#');
    eq(safeUrl('data:text/html,x'), '#');
    eq(safeUrl('kein link', 'https://lawinen.report'), 'https://lawinen.report');
    eq(safeUrl('https://lawinen.report/?a=1&b=2'), 'https://lawinen.report/?a=1&amp;b=2');
  });
});

/* ---------------- Ausführen und anzeigen ---------------- */
let passed = 0; let failed = 0;
const out = document.getElementById('results');
for (const g of groups) {
  const items = [];
  for (const t of g.tests) {
    try { await t.fn(); passed++; items.push(`<li class="pass">${t.name}</li>`); }
    catch (e) { failed++; items.push(`<li class="failed">${t.name}<br><code>${e.message}</code></li>`); }
  }
  out.insertAdjacentHTML('beforeend', `<h2>${g.name}</h2><ul>${items.join('')}</ul>`);
}
const summary = document.getElementById('summary');
summary.className = failed ? 'fail' : 'ok';
summary.textContent = failed ? `${failed} von ${passed + failed} Tests fehlgeschlagen` : `Alle ${passed} Tests bestanden ✔`;
window.testResult = { passed, failed };
