# 6. Test-Dokumentation

Die Qualität der App wird auf drei Ebenen geprüft:

| Ebene | Was wird geprüft? | Wie? |
|---|---|---|
| 1. Automatische Tests | Logik, Datenbank, Datendienste, Router | Testseite `tests/index.html` (67 Tests) |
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
| Tourendatenbank | 10 | genau 20 Touren, eindeutige IDs, alle Pflichtfelder, **jede Tour als nicht verifiziert gekennzeichnet**, gültige Wertebereiche, Koordinaten im Alpenraum, Höhenmeter plausibel (± 10 % zur Höhendifferenz), Lawinenregion vorhanden |
| Anfahrtsschätzung | 4 | Abstand eines Punktes zu sich selbst = 0, Innsbruck–München ≈ 97 km, Formel korrekt, ohne Startort keine erfundene Anfahrt |
| Ausschlussfilter | 12 | Gletscher nur mit Erfahrung, Toleranzgrenzen genau an der Kante (z. B. 1300 Hm erlaubt, 1301 nicht), Gruppe richtet sich nach dem Schwächsten |
| Matching | 13 | Gewichte = 100, perfekte Tour = 100 %, **Rechenbeispiel der Doku = 93,1 %**, Teilwerte immer zwischen 0 und 1, Sortierungen, ein Anfänger ohne Gletschererfahrung bekommt nie eine Gletschertour |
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
| 07.12.2026 | **61 von 61 Tests bestanden** |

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
| Tourendaten sind Beispieldaten | Empfehlungen sind nur so gut wie die Daten | Daten aus lizenzierter Quelle (z. B. Alpenverein) |
| Anfahrt aus Luftlinie geschätzt | kann bei Umwegen (Pässe, Täler) deutlich abweichen | Routing-Dienst anbinden |
| Wetter = Modellwerte | keine Stationsmessungen | Messstationen der Lawinenwarndienste einbinden |
| Lawinenregion über ungefähren Gipfelpunkt bestimmt | an Regionsgrenzen ist eine falsche Zuordnung möglich | exakte Koordinaten verwenden |
| Leaflet und Schriften über das Internet geladen | ohne Internet keine Karte und Ersatzschrift | lokal mitliefern |


### Zusätzlich manuell geprüft (Phase 6)

- Finder mit simuliertem Proxy: Freitext wird in Felder übernommen, unbekannte Felder werden ignoriert, Hinweis und Liste der übernommenen Felder erscheinen.
- Ohne eingetragenen Proxy ist der KI-Assistent unsichtbar.
- Proxy mit simulierter Claude-Antwort: richtige Modellwahl, Zugriff nur von der erlaubten Webseite (sonst 403), zu kurzer Text → 400, mehr als 6 Anfragen pro Minute → 429.
- Der echte Aufruf der Claude-API wurde noch **nicht** getestet, weil kein Schlüssel hinterlegt ist.
