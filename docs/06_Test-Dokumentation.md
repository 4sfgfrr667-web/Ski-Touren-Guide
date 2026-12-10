# 6. Test-Dokumentation

Die Qualität der App wird auf drei Ebenen geprüft:

| Ebene | Was wird geprüft? | Wie? |
|---|---|---|
| 1. Automatische Tests | Logik, Datenbank, Datendienste, Router | Testseite `tests/index.html` (87 Tests) |
| 2. Manuelle Funktionstests | Bedienabläufe aller Seiten | im Browser, nach jeder Phase |
| 3. Darstellungstests | Mobile-First, Tablet, Desktop | Browser mit 375 / 768 / 1280 px Breite |

## 6.1 Automatische Tests

### Ausführen

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000/tests/> öffnen. Die Tests laufen sofort. Ganz oben steht das Ergebnis (grün = alles bestanden, orange = Fehler mit Beschreibung).

**Warum im Browser?** Für Tests mit Node.js hätte man zusätzliche Software installieren müssen. Die App läuft ohnehin im Browser, also laufen auch die Tests dort, mit genau demselben Code. Die Testumgebung ist selbst geschrieben (ca. 20 Zeilen in `tests/tests.js`), damit nachvollziehbar bleibt, was sie tut:

```js
function eq(actual, expected, msg = '') {
  const a = JSON.stringify(actual); const e = JSON.stringify(expected);
  if (a !== e) throw new AssertionError(`${msg} erwartet ${e}, erhalten ${a}`);
}
```

### Testfälle

| Gruppe | Anzahl | Beispiele für geprüfte Aussagen |
|---|---:|---|
| Tourendatenbank | 10 | mindestens 20 Touren (aktuell 137), eindeutige IDs, alle Pflichtfelder, **jede Tour mit Quelle und Datenstatus**, gültige Wertebereiche, Koordinaten im Alpenraum, Höhenmeter plausibel (± 10 % zur Höhendifferenz), Lawinenregion vorhanden |
| Anfahrtsschätzung | 4 | Abstand eines Punktes zu sich selbst = 0, Innsbruck–München ≈ 97 km, Formel korrekt, ohne Startort keine erfundene Anfahrt |
| Ausschlussfilter | 12 | Gletscher nur mit Erfahrung, Toleranzgrenzen genau an der Kante (z. B. 1300 Hm erlaubt, 1301 nicht), Gruppe richtet sich nach dem Schwächsten |
| Matching | 13 | Gewichte = 100, perfekte Tour = 100 %, **Rechenbeispiel der Doku = 94,1 %**, Teilwerte immer zwischen 0 und 1, Sortierungen, ein Anfänger ohne Gletschererfahrung bekommt nie eine Gletschertour |
| Tour des Tages | 4 | gleiches Datum ergibt gleiche Tour, Folgetage ergeben verschiedene Touren, 30 Tage lang nur profil-passende Touren |
| Packliste | 7 | Grundausrüstung immer dabei, Gletscher bringt Seil/Gurt/Steigeisen, keine Duplikate, Trinkmenge |
| Datendienste | 7 | Höhen- und Expositionslogik, Windrichtung aus u/v, Auswertung eines simulierten Lageberichts, **Server liefert nichts bzw. ist offline → „nicht verfügbar“ statt erfundener Werte** |
| Router | 4 | Platzhalter, optionale Parameter, unbekannte Adressen |
| KI-Antwort prüfen | 6 | gültige Werte übernommen, unbekannte Felder und Startorte verworfen, Zahlen auf erlaubte Stufen gerundet, falsche Datentypen ignoriert |
| **Summe** | **67** | |

### Testen ohne Internet: simulierte Serverantworten

Die Datendienste rufen echte Server auf. In den Tests wird die Browser-Funktion `fetch` kurzzeitig durch eine Attrappe ersetzt (ein sogenannter **Mock**), die eine vorbereitete Antwort liefert:

```js
window.fetch = async () => ({ ok: false, status: 404 });   // "Server hat keinen Bericht"
const r = await getAvalancheReport(fakeTour(), new Date('2026-07-01T10:00:00Z'));
eq(r.verfuegbar, false);       // App meldet "nicht verfügbar"
eq(r.maxStufe, undefined);     // … und erfindet keine Gefahrenstufe
```

So lässt sich die Anforderung „niemals Daten erfinden“ automatisch und wiederholbar prüfen.

### Ergebnis

| Datum | Ergebnis |
|---|---|
| 07.12.2026 | 61 von 61 Tests bestanden (Stand Phase 5) |
| 10.12.2026 | **87 von 87 Tests bestanden** (Stand nach Phase 16) |

## 6.2 Manuelle Funktionstests (07.12.2026)

| Nr. | Ablauf | Erwartung | Ergebnis |
|---|---|---|---|
| M1 | Startseite öffnen | Hero, Schnellzugriff, Tour des Tages, leichte Touren | ✔ |
| M2 | Finder Schritt 1–5 durchklicken | Fortschrittsbalken, Eingaben bleiben beim Zurückblättern erhalten | ✔ |
| M3 | Finder: Gruppengröße > 1 wählen | Frage „Können des schwächsten Mitglieds“ erscheint | ✔ |
| M4 | „Touren finden“ | Ergebnisliste mit Match-%, ausgeschlossene Touren mit Gründen | ✔ (13 / 7) |
| M5 | Sortierung wechseln | Reihenfolge ändert sich sofort | ✔ |
| M6 | Tour öffnen | alle Felder mit „Beispielwert“, Karte, Score-Tabelle | ✔ |
| M7 | Bedingungen Tirol (Zischgeles) | Lagebericht LWD Tirol, Wetter, Expositionsabgleich | ✔ |
| M8 | Bedingungen Schweiz (Allalinhorn) | Lagebericht SLF | ✔ |
| M9 | Bedingungen Bayern (Hirschberg) | Lagebericht LWD Bayern, Problem oberhalb 1800 m wird bei Gipfel 1670 m nicht als betroffen markiert | ✔ |
| M10 | Herz antippen | Tour in Merkliste | ✔ |
| M11 | Packliste Großvenediger | Gletscher-/Hüttenausrüstung mit Gründen, Fortschritt zählt mit | ✔ |
| M12 | Profil speichern → „Mit Profil suchen“ | Ergebnisseite mit Profilwerten | ✔ |
| M13 | Browser-Konsole | keine Programmfehler | ✔ |

## 6.3 Darstellungstests

| Breite | Gerät | Navigation | Ergebnis |
|---|---|---|---|
| ca. 400 px | Smartphone | untere Leiste mit 5 Symbolen | ✔ |
| 768 px | Tablet hochkant | untere Leiste, 2-spaltige Karten | ✔ |
| 1280 px | Desktop/Tablet quer | obere Leiste, 3-spaltige Karten, Detailseite zweispaltig | ✔ |

## 6.4 Bekannte Einschränkungen

| Punkt | Auswirkung | Mögliche Verbesserung |
|---|---|---|
| Tourendaten sind berechnet, Bayern mit geschätzter Schwierigkeit | Empfehlungen sind nur so gut wie die Daten | redaktionell gepflegte Quelle, genauere Geländemodelle |
| Anfahrt aus Luftlinie geschätzt | kann bei Umwegen (Pässe, Täler) deutlich abweichen | Routing-Dienst anbinden |
| Wetter = Modellwerte | keine Stationsmessungen | Messstationen der Lawinenwarndienste einbinden |
| Lawinenregion über ungefähren Gipfelpunkt bestimmt | an Regionsgrenzen ist eine falsche Zuordnung möglich | exakte Koordinaten verwenden |
| Leaflet und Schriften über das Internet geladen | ohne Internet keine Karte und Ersatzschrift | lokal mitliefern |


### Zusätzlich manuell geprüft (Phase 6)

- Finder mit simuliertem Proxy: Freitext wird in Felder übernommen, unbekannte Felder werden ignoriert, Hinweis und Liste der übernommenen Felder erscheinen.
- Ohne eingetragenen Proxy ist der KI-Assistent unsichtbar.
- Proxy mit simulierter Claude-Antwort: richtige Modellwahl, Zugriff nur von der erlaubten Webseite (sonst 403), zu kurzer Text → 400, mehr als 6 Anfragen pro Minute → 429.
- Der echte Aufruf der Claude-API wurde noch **nicht** getestet, weil kein Schlüssel hinterlegt ist.


## Ausführliche Fehlersuche (Phase 13, 9. Dezember 2026)

Zusätzlich zu den automatischen Tests wurde die App mit eigens geschriebenen Prüfprogrammen (Playwright im Browser, Node.js für die Logik) systematisch auf Fehler untersucht. Externe Dienste (Lawinen.report, GeoSphere, Open-Meteo, KI-Proxy) wurden dabei nachgebildet, auch mit Ausfällen, Serverfehlern, unvollständigen und absichtlich manipulierten Antworten.

| Prüfung | Umfang | Ergebnis |
|---|---|---|
| Alle Seiten aller Touren (Detail, Bedingungen, Packliste), Desktop und Handy (375 px) | ca. 900 Seitenaufrufe | nach Korrektur fehlerfrei |
| Kaputte und ungewöhnliche Adressen | 16 Fälle | 2 Fehler gefunden, behoben |
| Beschädigter oder unsinniger Browserspeicher | 22 Fälle | 4 Fehler gefunden, behoben |
| Gesperrter Speicher (privater Modus) | alle Hauptseiten | fehlerfrei |
| Dienste offline, Serverfehler, unvollständige Daten, „keine Einstufung“ | 4 Modi | 3 Fehler gefunden, behoben |
| Schneller Tourwechsel mit verzögerter Antwort | gezielt | **1 sicherheitsrelevanter Fehler**, behoben |
| Rechenlogik mit Zufallseingaben | 5.000 Suchen | Sicherheitsregeln immer eingehalten |
| Bedienabläufe (Finder, Zurück, Sortierung, Merkliste, Packliste, Profil, Links, Navigation) | Desktop und Handy | 1 Fehler gefunden, behoben |
| Einschleusen von Schadcode (Adresse, Suche, Speicher, manipulierte Datendienste) | 10 Wege | 1 Lücke gefunden, behoben |
| KI-Proxy mit Grenzfällen | 13 Fälle | 1 Fehler gefunden, behoben |

### Gefundene und behobene Fehler

| # | Fehler | Auswirkung | Behebung |
|---|---|---|---|
| 1 | Unter „Bedingungen“ konnte bei schnellem Tourwechsel die verspätete Antwort der vorigen Tour die neue Seite überschreiben | **Lawinenbericht einer anderen Region bei der falschen Tour** | Jeder Ladevorgang bekommt ein Kennzeichen; nur der aktuelle darf zeichnen |
| 2 | Tourenfinder mit unveränderten Voreinstellungen durchgeklickt → „Noch keine Suche“ | Finder scheinbar kaputt | Suche wird beim Klick auf „Touren finden“ immer gespeichert |
| 3 | Lagebericht „keine Einstufung“ wurde als „kein Schnee“ angezeigt | falsche Aussage zur Lage | Text kommt aus der Einstufung selbst |
| 4 | Handy: Wetterkacheln machten die Bedingungen-Seite breiter als den Bildschirm; die untere Navigation verschwand aus dem Bild | Navigation nicht erreichbar | Gitterspalten dürfen schrumpfen, lange Wörter umbrechen |
| 5 | Adresse mit einzelnem „%“ (z. B. `#/tour/%`) | leere Seite, Absturz | fehlertolerante Dekodierung |
| 6 | Finder-Schritt „abc“ oder „1.5“ in der Adresse | Absturz | Schritt wird als ganze Zahl gelesen und begrenzt |
| 7 | Beschädigte Merkliste/Packliste im Speicher | fast alle Seiten stürzten ab | Werte werden beim Lesen geprüft |
| 8 | Unsinnige gespeicherte Sucheinstellungen | Anzeige „Infinity“, „undefined“, Absturz der Ergebnisse | jede Einstellung wird beim Lesen gegen erlaubte Werte geprüft (`cleanPreferences`) |
| 9 | Unvollständige Daten der Dienste | technische Meldungen wie „Cannot read properties of undefined“ | verständliche Meldungen („unvollständige Daten geliefert“) |
| 10 | Manipulierter Lawinendienst konnte einen `javascript:`-Link einschleusen | fremder Code beim Klick | Links aus fremden Daten nur noch als http(s) (`safeUrl`) |
| 11 | Unlesbare Antwort des KI-Proxys | technische Meldung | verständliche Meldung |
| 12 | KI-Proxy verwarf gültige Antworten, wenn das Modell danach Text mit Klammern schrieb | Assistent meldete Fehler | genaue Auswertung des ersten JSON-Objekts (`firstJsonObject`) |

Für die Fehler 1, 3, 5, 7–10 gibt es neue automatische Tests (Gruppe „Regression“): **83 von 83 bestanden.**


## Phase 15: zweite Fehlersuche (Dezember 2026)

Geprüft wurden die Änderungen seit Phase 13: Entfernen der Beispieltouren, KI-Empfehlung, neuer Proxy, Startseiten-Foto.

| Prüfung | Umfang | Ergebnis |
|---|---|---|
| Tourendaten | 137 Touren: Pflichtfelder, Wertebereiche, Koordinaten, Spuren, Dubletten, Texte | keine Fehler |
| Zufallssuchen | 36.000 Suchen (6.000 Profile × 6 Sortierungen, auch mit ungültigen Werten) | keine Fehler: keine Gletschertour ohne Erfahrung, nie zu schwer, Punkte immer 0–100 |
| Alle Seiten | 15 Adressen auf 320, 390 und 1280 px, alle 137 Tourenseiten, Bedingungen und Packliste | 1 Fehler (siehe unten) |
| KI-Empfehlung im Browser | Erfolg, Fehler 502, 429, leere Auswahl, Nicht-JSON, Netz weg, Sortieren während des Ladens, Zurücknavigieren, Schadcode in Wunsch und Begründung | keine Fehler |
| Proxy | `node worker/worker.test.mjs`: Routen, Herkunft, kaputte Bodys, falsche Typen, Upstream-Ausfälle, Modellantworten, Limits | 5 Fehler (siehe unten) |

| Nr. | Fehler | Auswirkung | Behebung |
|---|---|---|---|
| 1 | Proxy: Netzwerkfehler oder kaputte Antwort von Claude lösten eine unbehandelte Ausnahme aus | Antwort ohne CORS-Kopf, die App meldete „nicht erreichbar“ statt eines Fehlercodes | Fehler werden abgefangen, Antwort `upstream_unreachable` bzw. `bad_model_output` |
| 2 | Proxy: doppelte Kandidaten-IDs ergaben doppelte Werte im Schema | die Claude-API hätte die Anfrage abgelehnt | Kandidaten werden entdoppelt |
| 3 | Proxy: dieselbe Tour konnte in der Auswahl doppelt vorkommen | Dublette in der Anzeige (die App filterte sie bereits) | Dubletten im Proxy entfernt |
| 4 | Proxy: Speicher für das IP-Limit wuchs ohne Grenze | langfristig unnötiger Speicherverbrauch | abgelaufene Einträge werden ab 5.000 Adressen entfernt |
| 5 | Lagebericht: leere Einträge in Einstufungen oder Problemen | Programmfehler bei unvollständigem Bericht | leere Einträge werden übersprungen (neuer Test) |
| 6 | Sehr schmale Handys (320 px): Überschrift „Tourenpräferenzen“ breiter als der Bildschirm | Seite 6 px zu breit | Überschriften dürfen umbrechen und trennen |
| 7 | KI-Empfehlung: ein alter Wunsch aus einer früheren Suche blieb dauerhaft aktiv | KI bekam einen nicht mehr passenden Wunsch | Knopf „Wunsch entfernen“ |

Nicht getestet: echte Antworten der Claude-API, Safari/iPhone, echte Kartenkacheln.
