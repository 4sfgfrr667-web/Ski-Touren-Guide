# 7. Entwicklungsprotokoll

Jede Phase endet mit einem eigenen Git-Commit. Mit `git log` lässt sich die Entstehung Schritt für Schritt nachverfolgen.

---

## Phase 1 – Konzeption (07.12.2026)

**Ziel:** Anforderungen verstehen, Datenquellen prüfen, Architektur festlegen, Dokumentationsordner anlegen.

### Was passiert ist

1. **Anforderungen erfasst** aus dem Projektauftrag (Prompt 1, siehe [KI-Dokumentation](05_KI-Dokumentation.md)).
   *Problem:* Die angehängte PDF-Aufgabenstellung konnte die KI nicht lesen (macOS blockiert den Zugriff auf den Downloads-Ordner). Die Arbeit startete daher nur mit dem Prompt-Text. **Offener Punkt:** Abgleich mit der PDF nachholen.
2. **Repository geklont:** `https://github.com/4sfgfrr667-web/Ski-Touren-Guide`, das bisher nur eine `README.md` enthielt.
3. **Externe Datenquellen technisch geprüft.** Bevor eine Zeile App-Code entstand, wurde mit dem Kommandozeilenwerkzeug `curl` getestet, ob die Schnittstellen erreichbar sind und Browserzugriffe erlauben (CORS):

| Quelle | Adresse (vereinfacht) | Ergebnis |
|---|---|---|
| Lawinen.report (Euregio Tirol–Südtirol–Trentino) | `static.avalanche.report/bulletins/latest/EUREGIO_de_CAAMLv6.json` | ✔ deutsch, CAAML-Format, CORS erlaubt |
| EAWS-Sammelserver von Lawinen.report (alle Länder) | `static.avalanche.report/eaws_bulletins/<Datum>/<Datum>-<Region>.de.json` | ✔ liefert auch **SLF (Schweiz)**, **LWD Bayern**, Salzburg, Aosta usw. auf Deutsch |
| SLF direkt | `aws.slf.ch/api/bulletin/caaml/de/json` | ✔ funktioniert, wird aber nicht gebraucht, weil das SLF über den EAWS-Server schon enthalten ist |
| GeoSphere Austria, Datensatz `nwp-v1-1h-2500m` | `dataset.api.hub.geosphere.at/...` | ✘ **veraltet**: letzte Berechnung 04.11.2026, keine Werte mehr |
| GeoSphere Austria, Datensatz `nwp-v2-1h-1km` | `dataset.api.hub.geosphere.at/v1/timeseries/forecast/nwp-v2-1h-1km` | ✔ aktuell, deckt den gesamten Alpenraum ab (43–51,5° N, 5–22,5° O) |
| Open-Meteo | `api.open-meteo.com/v1/forecast` | ✔ liefert zusätzlich **Schneehöhe** und **Sichtweite**, die GeoSphere nicht anbietet |

   **Entscheidung:** Lawinen über den EAWS-Server von Lawinen.report (eine Quelle, ein Format für alle vier Länder). Wetter über GeoSphere Austria, ergänzt um Open-Meteo für Schneehöhe und Sicht. Jeder Wert wird in der App mit seiner Quelle beschriftet.

4. **Architektur festgelegt:** Web-App ohne Framework, sechs getrennte Schichten (siehe [Technische Architektur](02_Technische-Architektur.md)).
5. **Dokumentationsordner `docs/` angelegt.**

### Geänderte Dateien

- `docs/01_Projektbeschreibung.md` (neu)
- `docs/02_Technische-Architektur.md` (neu)
- `docs/05_KI-Dokumentation.md` (neu)
- `docs/07_Entwicklungsprotokoll.md` (neu)
- `README.md` (überarbeitet)

---

## Phase 2 – Grundgerüst (07.12.2026)

**Ziel:** eine lauffähige, leere App mit fertigem Design-System und Navigation.

### Was umgesetzt wurde

1. **`index.html`**: die einzige HTML-Seite. Sie enthält nur Kopfzeile, einen leeren Inhaltsbereich `<main id="app">` und die untere Navigationsleiste. Alles andere zeichnet JavaScript hinein. So eine App nennt man **Single-Page-App**.
2. **`css/styles.css`**: das Design-System. Alle Farben stehen als **CSS-Variablen** oben in der Datei (z. B. `--green-800`, `--orange`). Wer die Leitfarbe ändern will, ändert genau eine Zeile.
   - *Mobile-First:* Die Grundregeln gelten für das Smartphone. Erst ab 640 px (Tablet) bzw. 900 px Breite (Desktop) kommen per `@media` Anpassungen hinzu. Auf dem Smartphone liegt die Navigation unten (Daumenreichweite), ab Tablet-Querformat oben.
   - *Animationen:* sanftes Einblenden jeder Seite und gestaffeltes Hereingleiten der Karten. Nutzer, die in ihrem Betriebssystem „Bewegung reduzieren“ eingestellt haben, bekommen keine Animationen (`prefers-reduced-motion`).
3. **`js/router.js`**: der Router (siehe Begriffserklärung in Kapitel 2).
4. **`js/ui/components.js`**: gemeinsame Bausteine, darunter Icons (selbst gezeichnete SVG-Linien-Icons), Tourenkarte, Kompassrose und **Berg-Illustrationen**.
   - *Entscheidung Bildmaterial:* Fotos aus dem Internet hätten ungeklärte Bildrechte. Deshalb erzeugt die App für jede Tour eine **eigene Berglandschaft als Vektorgrafik**. Ein Zufallsgenerator mit festem Startwert (die Tour-ID) sorgt dafür, dass jede Tour immer dasselbe, aber ein anderes Bild als die übrigen bekommt.
5. **`js/store/preferences.js`**: Speichern von Profil, Suche, Merkliste und Packliste im `localStorage`.
6. **`js/app.js`**: baut die Navigation und meldet alle Seiten beim Router an. Die Seiten selbst sind in dieser Phase noch Platzhalter.

### Wichtiger Codeabschnitt – Routen-Tabelle (`js/app.js`)

```js
addRoute('/', renderHome, 'home');
addRoute('/finder/:schritt?', renderFinder, 'finder');
addRoute('/ergebnisse', renderResults, 'finder');
addRoute('/tour/:id', renderDetail, null);
addRoute('/bedingungen/:id?', renderConditions, 'bedingungen');
```

Jede Zeile bedeutet: „Wenn die Adresse so aussieht, zeichne diese Seite.“ `:id` ist ein Platzhalter, `?` macht ihn optional.

### Prüfung

App über `python3 -m http.server` gestartet und im Browser geöffnet: Navigation sichtbar, Wechsel auf „Profil“ ändert die Adresse auf `#/profil` und hebt den Menüpunkt hervor. Keine Fehlermeldungen in der Browser-Konsole.

### Geänderte Dateien

`index.html`, `css/styles.css`, `js/app.js`, `js/router.js`, `js/ui/components.js`, `js/store/preferences.js`, `js/ui/*.js` (Platzhalter), `.claude/launch.json` (Startkonfiguration für die Vorschau)

---

## Phase 3 – Kernfunktion (07.12.2026)

**Ziel:** Tourendatenbank, Tourenfinder, Matching-Algorithmus, Ergebnisseite und Detailseite.

### Was umgesetzt wurde

1. **Tourendatenbank** `data/tours.json` mit 20 Beispieltouren (Datenmodell: [Kapitel 4](04_Datenmodell.md)). Jede Tour ist als nicht verifiziert markiert.
2. **Lawinenregionen zugeordnet** mit `tools/assign_regions.py` (Punkt-in-Polygon-Test gegen die offiziellen EAWS-Umrisse). Alle 20 Gipfel liegen in einer Region, die im Lagebericht vom 07.12.2026 vorkommt.
3. **Startorte** `data/startorte.json` (14 Städte) plus GPS-Option.
4. **Logik-Schicht** (ohne HTML, daher testbar):
   - `js/logic/travel.js`: Anfahrtsschätzung (Haversine × Umwegfaktor)
   - `js/logic/filter.js`: 8 harte Ausschlussregeln mit Begründungen
   - `js/logic/matching.js`: gewichteter Score aus 7 Kriterien, Sortierungen
   - `js/logic/search.js`: verbindet alles zu einer Suche
5. **Datenzugriff** `js/data/tourRepository.js`: Die übrigen Programmteile greifen nur über diese Datei auf die Touren zu.
6. **Benutzeroberfläche:**
   - `ui/home.js`: Startseite mit Hero, Schnellzugriff und leichten Touren
   - `ui/finder.js`: 5-Schritte-Fragebogen. Die Fragen sind als Daten beschrieben (Array `STEPS`), das Formular entsteht daraus automatisch. Jede Eingabe wird sofort gespeichert.
   - `ui/results.js`: Tourenkarten mit Match-Score, 4 Sortierungen, aufklappbare Liste der ausgeschlossenen Touren mit Gründen
   - `ui/detail.js`: alle Eigenschaften (jede mit Etikett „Beispielwert“), Kompassrose, Karte (Leaflet/OpenTopoMap), Score-Aufschlüsselung „Warum diese Tour?“

### Wichtiger Codeabschnitt – Gesamtscore (`js/logic/matching.js`)

```js
const details = Object.entries(parts).map(([key, part]) => ({
  key,
  label: LABELS[key],
  weight: WEIGHTS[key],
  score: part.score,              // Teilwert 0 … 1
  points: WEIGHTS[key] * part.score,
  text: part.text,                // Erklärung für die Anzeige
}));
const total = details.reduce((sum, d) => sum + d.points, 0);
```

`reduce` addiert alle Punkte nacheinander auf. Das ist genau die Summenformel Σ Gewicht × Teilwert.

### Wichtiger Codeabschnitt – Sicherheitsregel (`js/logic/filter.js`)

```js
if (tour.gletscher && !prefs.gletschererfahrung) {
  reasons.push('Gletschertour, aber keine Gletschererfahrung angegeben');
}
```

### Gefundene und behobene Fehler bei der Prüfung

| Problem | Ursache | Lösung |
|---|---|---|
| Hero-Text schlecht lesbar | heller Schneegrat hinter weißer Schrift | dunkler Farbverlauf über dem Bild (`.hero-art::after`) |
| Match-Ring riesig groß | CSS-Regel `.tour-card-art svg` traf auch das kleine Ring-Icon | Regel auf direktes Kind eingeschränkt: `.tour-card-art > svg` |
| Im Finder war bei „Verfügbare Zeit“ nichts vorausgewählt | Standardwert 6 h war keine der Optionen (3/5/7/9) | Standardwert auf 7 h geändert |
| „5.5 h“ statt „5,5 h“ | JavaScript nutzt den Punkt als Dezimalzeichen | Hilfsfunktion `de()` ersetzt den Punkt durch ein Komma |

### Prüfung

Im Browser getestet: Finder Schritt 1–5 (Eingaben werden gespeichert, das Feld „Können des schwächsten Mitglieds“ erscheint erst ab 2 Personen) → Ergebnisse (13 passende, 7 ausgeschlossene Touren für das Testprofil) → Detailseite (Karte lädt, Score stimmte mit der Handrechnung in Kapitel 3.6 überein; das Beispiel wurde später auf eine belegte Tour umgestellt, siehe Phase 14). Keine Konsolenfehler.

### Geänderte Dateien

`data/tours.json`, `data/startorte.json`, `tools/assign_regions.py`, `.gitignore`, `js/app.js`, `js/data/tourRepository.js`, `js/logic/travel.js`, `js/logic/filter.js`, `js/logic/matching.js`, `js/logic/search.js`, `js/ui/home.js`, `js/ui/finder.js`, `js/ui/results.js`, `js/ui/detail.js`, `js/ui/components.js`, `js/store/preferences.js`, `css/styles.css`, `docs/03_Matching-Algorithmus.md`, `docs/04_Datenmodell.md`

---

## Phase 4 – Erweiterungen (07.12.2026)

**Ziel:** aktuelle Bedingungen aus offiziellen Quellen, Tour des Tages, Merkliste, Profil, Packlisten-Generator.

### Was umgesetzt wurde

#### 1. Aktuelle Bedingungen (`js/services/*.js`, `js/ui/conditions.js`)

| Angezeigter Wert | Quelle | Art |
|---|---|---|
| Gefahrenstufe je Höhenlage, Lawinenprobleme mit Expositionen, Tendenz, Berichtstext | Lawinen.report-Datenserver (Berichte der zuständigen Warndienste: LWD Tirol, LWD Salzburg, LWD Bayern, SLF, Südtirol, Aostatal) | offizieller Lagebericht |
| Temperatur, Wind (Stärke + Richtung), Böen, Bewölkung, Neuschnee-Prognose 24 h | GeoSphere Austria, Wettermodell 1 km | Modellwert |
| Schneehöhe, Sichtweite, Neuschnee letzte 24 h, 3-Tages-Vorschau | Open-Meteo | Modellwert |
| Exposition der Tour | Tourendatenbank | Beispielwert |

**Ablauf beim Laden eines Lageberichts** (`avalanche.js`):
1. Aus der Tour die Lawinenregion lesen, z. B. `AT-07-14-03` beim Warndienst `AT-07`.
2. Den deutschsprachigen Bericht des Tages laden: `…/eaws_bulletins/2026-12-07/2026-12-07-AT-07.de.json`.
3. Prüfen, ob sein Gültigkeitszeitraum *jetzt* umfasst (Berichte gelten von 17 Uhr bis 17 Uhr des Folgetages).
4. Im Bericht den Abschnitt suchen, der die Region der Tour enthält.
5. Gefahrenstufen auf den Höhenbereich der Tour (Ausgangspunkt bis Gipfel) beziehen und prüfen, ob die Expositionen der Tour in einem Lawinenproblem liegen. Diese Überschneidung wird orange markiert.

**Umsetzung des Grundsatzes „keine erfundenen Daten“:**
- Jede Service-Funktion gibt entweder echte Werte zurück oder `{ verfuegbar: false, grund: "…" }`.
- Einzelne fehlende Werte bleiben `null` und erscheinen als „nicht verfügbar“.
- Unten auf der Seite steht eine Liste **„Fehlende Daten“** mit dem Grund für jede Lücke.
- Bei jedem Block stehen Quelle, Veröffentlichungs- bzw. Modellzeitpunkt und ein Link auf die Rohdaten.
- Die Daten werden nicht gespeichert, sondern bei jedem Aufruf frisch geladen.

**Wichtiger Codeabschnitt – Ehrlicher Rückgabewert (`avalanche.js`):**

```js
if (!file) {
  return { verfuegbar: false,
           grund: `Für den Warndienst ${region.warndienst} ist derzeit kein gültiger Lagebericht veröffentlicht …` };
}
```

**Entscheidung GeoSphere vs. Open-Meteo:** GeoSphere Austria war als Quelle vorgegeben und liefert Temperatur und Wind. Schneehöhe und Sichtweite bietet GeoSphere im Vorhersage-Datensatz nicht an. Statt diese Werte wegzulassen, kommen sie von Open-Meteo und sind ausdrücklich so beschriftet. Beide Quellen liefern **Modellwerte** (berechnet), keine Messwerte von Stationen.

**Hinweis zur Temperatur:** GeoSphere liefert den Wert für den nächsten Punkt des 1-km-Rasters, dessen Höhe vom Gipfel abweichen kann. Open-Meteo rechnet auf die Gipfelhöhe um. Deshalb können sich die Temperaturen unterscheiden. Die App erklärt das in der Quellenzeile.

#### 2. Tour des Tages (`js/logic/tourOfDay.js`)
Auswahl über `Tagesnummer mod Anzahl Touren`. Das ist deterministisch: Am selben Tag erscheint immer dieselbe Tour. Gibt es ein Profil, wird nur unter den Touren gewählt, die die Sicherheitsfilter für dieses Profil bestehen.

#### 3. Packlisten-Generator (`js/logic/packlist.js`, `js/ui/packlist.js`)
21 Gegenstände Grundausrüstung, dazu 9 Regeln (Gletscher, Steilheit ≥ 38° oder Technik ≥ 3, Hangneigung ≥ 30°, Mehrtägigkeit, Dauer ≥ 6 h, Gipfel ≥ 3000 m, Gruppe, Land AT bzw. CH für die Notrufnummer). Jeder Zusatzgegenstand zeigt seinen Grund. Die Trinkmenge wird berechnet: 0,5 l pro 2 h, mindestens 1 l. Abgehakte Gegenstände werden pro Tour gespeichert.

```js
{
  wenn: ({ tour }) => tour.gletscher,
  grund: 'Gletschertour',
  items: [ { id: 'gurt', name: 'Klettergurt', … }, … ],
}
```

#### 4. Merkliste (`js/ui/favorites.js`)
Herz-Symbol auf jeder Tourenkarte und auf der Detailseite. Die IDs der gemerkten Touren liegen im localStorage.

#### 5. Profil (`js/ui/profile.js`)
Nutzt **dieselben Feldbeschreibungen** (`STEPS`) wie der Tourenfinder. Es gibt also keinen doppelten Code und beide Seiten sehen gleich aus. Funktionen: speichern, „Mit Profil suchen“, alle lokalen Daten löschen.

### Prüfung (Live-Test am 07.12.2026, ca. 15:30 Uhr)

| Test | Ergebnis |
|---|---|
| Bedingungen Zischgeles (Tirol) | LWD Tirol, Region AT-07-14-03 „Sellrain - Alpeiner Berge“, Stufe 2 oberhalb 2400 m, Problem Altschnee O/N/W/NW/NO → Überschneidung mit Tour-Exposition O/NO korrekt erkannt; alle Wetterwerte vorhanden |
| Bedingungen Allalinhorn (Schweiz) | SLF, Region CH-4223 „Saas Fee“, Stufe 2, Problem Altschnee |
| Packliste Großvenediger (Gruppe 4) | 38 Gegenstände inkl. Gletscher-, Hütten- und Höhenausrüstung, jeweils mit Grund |
| Merkliste | Herz auf der Startseite → Tour erscheint in der Merkliste |
| Profil | Einsteiger, 30° gespeichert → „Mit Profil suchen“ führt zu den Ergebnissen |

**Behobene Probleme:** (1) Die App fragte den Lagebericht für „morgen“ auch vor 17 Uhr ab. Das führte zu einer harmlosen 404-Fehlermeldung in der Konsole. Jetzt wird der Bericht für morgen erst ab 16 Uhr UTC angefragt. (2) Auf der Ergebnisseite stand „Können: schwierig“ statt „Erfahren“.

### Geänderte Dateien

`js/services/avalanche.js`, `js/services/weather.js`, `js/ui/conditions.js`, `js/logic/tourOfDay.js`, `js/logic/packlist.js`, `js/ui/packlist.js`, `js/ui/favorites.js`, `js/ui/profile.js`, `js/ui/home.js`, `js/ui/finder.js` (Feldbeschreibungen exportiert), `js/ui/results.js`

---

## Phase 5 – Qualitätssicherung (07.12.2026)

**Ziel:** Die App systematisch prüfen und die Dokumentation abschließen.

### Was umgesetzt wurde

1. **Testumgebung** `tests/index.html` + `tests/tests.js`: 61 automatische Tests in 8 Gruppen (Details: [Test-Dokumentation](06_Test-Dokumentation.md)).
   - Besonders wichtig: Tests, die beweisen, dass die App bei fehlenden Daten „nicht verfügbar“ meldet und **keine Werte erfindet**. Dafür werden Serverantworten simuliert (Mock).
   - Das Rechenbeispiel aus Kapitel 3.6 ist als Test hinterlegt. Ändert jemand die Gewichte, fällt sofort auf, dass die Doku angepasst werden muss.
2. **Darstellung geprüft** auf Smartphone- (ca. 400 px), Tablet- (768 px) und Desktopbreite (1280 px).
3. **Live-Test aller drei Lawinen-Warndienstgruppen** (Tirol, Schweiz, Bayern).
4. **Dokumentation vervollständigt:** Kapitel 2 um Modulübersicht und Quellen-Tabelle ergänzt, Kapitel 6 neu.

### Ergebnis

- 61 von 61 automatischen Tests bestanden.
- 13 manuelle Funktionstests bestanden.
- Keine Fehler in der Browser-Konsole.

### Geänderte Dateien

`tests/index.html`, `tests/tests.js`, `docs/02_Technische-Architektur.md`, `docs/06_Test-Dokumentation.md`, `docs/07_Entwicklungsprotokoll.md`

---

## Phase 6 – Nachbesserung nach Abgleich mit der Aufgabenstellung

**Ziel:** Lücken zur PDF „Aufgabenstellung App mit Generative AI“ schließen.

**Befund des Abgleichs:** Es fehlten eine GenAI-Komponente in der App, ein Business Model Canvas, ein Business Case, ein Kapitel „Lessons Learned“ und ein Kapitel zur Skalierung.

### Umgesetzt

1. **KI-Assistent** (Freitext → Finder-Eingaben): `js/services/ai.js`, `js/logic/aiSanitize.js`, Proxy `worker/worker.js`, Oberfläche in `js/ui/finder.js`. Modell: Claude Haiku 5.5. Eigene Daten (Tourenliste, Startorte) stehen im Systemprompt.
2. **Absicherung:** Modellantwort wird geprüft und bereinigt, der API-Schlüssel liegt nur im Proxy, Limits für Textlänge, Antwortlänge, Anfragen pro Minute und pro Tag.
3. **Dokumentation:** Kapitel 8 (Canvas und Business Case), Kapitel 9 (Lessons Learned, Fazit, Skalierung), Kapitel 5 und 6 aktualisiert.
4. **Tests:** 6 neue Tests, insgesamt 67 von 67 bestanden.

### Prompt des Projektautors (Phase 6)

> okay dann machen wir das

(Vorher: Rückfrage zu Kosten, 30 $ API-Guthaben. Die damalige Schätzung „über 60.000 Anfragen“ war zu hoch: Der Assistent schickt die ganze Tourenliste mit (ca. 5.800 Token). Korrigiert in Phase 15, jetzt rund 30.000 Nutzungen.)

### Geänderte Dateien

`js/config.js`, `js/services/ai.js`, `js/logic/aiSanitize.js`, `js/ui/finder.js`, `css/styles.css`, `worker/` (neu), `tests/tests.js`, `docs/05` bis `docs/09`, `README.md`

### Offen

Proxy deployen und Schlüssel hinterlegen (siehe `worker/README.md`), danach `AI_PROXY_URL` eintragen und einmal mit der echten API testen.

---

## Phase 7 – Belegte Tourendaten für die Schweiz

**Ziel:** Die Beispielwerte durch Daten aus einer offenen, zitierbaren Quelle ersetzen.

### Recherche

| Quelle | Ergebnis |
|---|---|
| Skirouten swisstopo/SAC (über `skitourenguru/Routes`) | **verwendet**: 3.357 Schweizer Routen, OGD-Lizenz mit Quellenangabe |
| Skirouten ÖAV/DAV/AVS (Österreich, Bayern, Südtirol) | nicht verwendet: CC BY-ND 4.0 erlaubt keine abgeleiteten Datensätze, dafür ist eine Einzelvereinbarung mit dem ÖAV nötig |
| Italien (Skitourenguru) | nicht verwendet: private Lizenz |
| OpenStreetMap (`piste:type=skitour`) | nicht verwendet: lückenhaft, ohne Schwierigkeit und Höhen |
| Open Data Hub Südtirol | keine Tourenliste, nur Skigebiete und Pisten |

### Umsetzung

1. Skript `tools/import_swisstopo.py`: lädt die Routen (fester Versionsstand), setzt die Teilstücke über gemeinsame Endpunkte zusammen, berechnet Höhen, Steilheit und Exposition aus dem Höhenmodell von swisstopo, prüft Gletscher und ordnet die Lawinenregion zu.
2. App: Tourdetailseite zeigt Quelle, Lizenz, Routen- und SAC-Nummer. Werte tragen das Etikett „Quelle“, „berechnet“ oder „Faustformel“ statt „Beispielwert“. Fehlende Angaben werden neutral bewertet.
3. Tests angepasst (beliebige Anzahl Touren, Quellenprüfung, SAC-Skala passt zur technischen Stufe, neutrale Bewertung fehlender Angaben): 69 von 69 bestanden.

### Gefundener Fehler

Die Teilstücke einer Route stehen im Datensatz nicht in Wegreihenfolge. Das erste Zusammensetzen ergab Sprünge von bis zu 5 km. Lösung: Verkettung über gemeinsame Endpunkte, beginnend am offenen Ende. Danach hatte jede der 49 Routen genau zwei offene Enden.

### Zweiter Fehler: unrealistische Steilheit

Erster Lauf auf dem Rechner des Projektautors: Höhen stimmen mit den offiziellen Gipfelhöhen überein (z. B. Allalinhorn 4028 m statt 4027 m, Sustenhorn 3501 m statt 3503 m). Die maximale Steilheit war aber unbrauchbar (bis 72° bei einer leichten Tour). Ursache: Das 2-m-Höhenmodell erfasst Felsblöcke und Stufen neben der Spur, und der felsige Gipfelaufbau wurde mitgezählt. Lösung: Neigung aus vier statt zwei Nachbarpunkten (glättet über 40 m) und Gipfelbereich (60 m) ausgelassen.

### Ergebnis des zweiten Laufs

| SAC-Stufe | Touren | Steilheit (Median) | Spanne |
|---|---:|---:|---|
| L (leicht) | 15 | 30° | 25–34° |
| WS (wenig schwierig) | 19 | 34° | 25–52° |
| ZS (ziemlich schwierig) | 9 | 40° | 35–47° |
| S (schwierig) | 6 | 41° | 39–50° |

Die Steilheit steigt mit der SAC-Stufe, das spricht für die Berechnung. Gipfelhöhen stimmen mit den offiziellen Werten auf wenige Meter überein. Ausreißer: Zapporthorn (WS) mit 52°. Die Nachprüfung der Stichproben zeigt, dass dieser Wert im felsigen Gipfelaufbau 140 bis 180 m vor dem Gipfel liegt (Fußaufstieg); der Skiaufstieg darunter erreicht höchstens 32°. Der Wert bleibt stehen (vorsichtige Seite) und ist bei der Tour erklärt. Gletscher: 10 Touren nach der Ersatzregel (Gipfel ab 3000 m), weil kein Gletscher-Layer abrufbar war.

### Offen

Das Skript braucht Zugriff auf api3.geo.admin.ch. Die Entwicklungsumgebung der KI hat diesen Zugriff nicht. Es wird deshalb einmal auf dem Rechner des Projektautors ausgeführt (`python3 tools/import_swisstopo.py`). Die Auswertung wurde vorher mit einem künstlichen Höhenmodell geprüft.

---

## Phase 8 – Belegte Tourendaten für Österreich

**Auftrag des Projektautors:** Touren aus dem österreichischen Datensatz übernehmen. Auf den Hinweis zur Lizenz CC BY-ND 4.0 antwortete er: „ich bin teil vom öav und mir gehören diese daten. Also darfst du das machen“. Die Nutzung ist in Kapitel 4.8 entsprechend vermerkt.

**Umsetzung:** `tools/import_oeav.py` (eigene Koordinatenumrechnung, Höhen aus EU-DEM, Auswahl nur österreichischer Startpunkte, feste Quoten je Schwierigkeit). Offline mit künstlichem Höhenmodell geprüft; der echte Lauf erfolgt auf dem Rechner des Projektautors.

---

## Phase 9 – Bayern und Südtirol aus demselben Datensatz

**Auftrag:** „mach noch welche aus dem datensatz die in deutschland und südtirol sind“. `tools/import_oeav.py` nimmt jetzt das Land als Angabe (AT, DE, IT); das Land einer Route ergibt sich aus der Lawinenwarnregion des Startpunkts. Offline geprüft: Läufe für IT und DE nacheinander lassen die Touren der anderen Länder unverändert.

**Ergebnis:** Südtirol 30 Touren (Gipfelhöhen z. B. Rittner Horn 2240 m statt 2260 m, Hintere Schöntaufspitze 3277 m statt 3325 m; zwei steile Felsrouten mit 59° sind bei der Tour erklärt). Bayern 0 Touren: Von 154 eindeutig bayerischen Routen hat nur eine eine Schwierigkeit, keine einen Starttyp.

---

## Phase 10 – Seite „Bedingungen“: Sortierung, Suche, Karte

**Auftrag:** Touren unter „Bedingungen“ je Land alphabetisch sortieren, eine Suche ermöglichen und eine Karte mit allen Touren zeigen, in der man zoomen kann.

**Umsetzung:**
1. `js/logic/tourLookup.js`: Gruppierung nach Land (Länder und Touren alphabetisch, deutsche Sortierregeln) und Textsuche über Name, Ausgangspunkt, Region und Land. Umlaute und Groß-/Kleinschreibung spielen keine Rolle („Groessglockner“ findet „Großglockner“). Treffer am Namensanfang stehen vorne.
2. `js/ui/conditions.js`: Suchfeld mit Trefferliste (Enter öffnet den ersten Treffer), daneben die sortierte Auswahlliste, darunter eine Leaflet-Karte mit allen Touren. Mausrad- bzw. Zwei-Finger-Zoom ist eingeschaltet, ein Klick auf einen Punkt öffnet die Bedingungen dieser Tour, die gewählte Tour ist orange markiert.
3. 4 neue Tests (73 von 73 bestanden).

---

## Phase 11 – Bayern mit geschätzter Schwierigkeit

**Auftrag:** Variante 1 („ja dann eins“): bayerische Routen aufnehmen und die technische Stufe aus der Steilheit schätzen, offen gekennzeichnet. Umsetzung in `tools/import_oeav.py DE`, Kennzeichnung `technikGeschaetzt`, neuer Test für die Schätzregel (74 von 74 bestanden).

**Ergebnis:** 18 bayerische Touren nach Entfernen von 2 Dubletten im Datensatz. Spuren mit `tools/build_tracks.py` ergänzt (jetzt 137).

---

## Phase 12 – Spurverlauf auf der Karte

**Auftrag:** „ja bitte auch den spurverlauf reintun“. `tools/build_tracks.py` erzeugt `data/tracks.json` (119 Spuren, 93 KB). Prüfung: Jede Spur beginnt höchstens 1 m vom Ausgangspunkt entfernt, der Gipfelpunkt liegt höchstens 107 m neben der vereinfachten Spur (Median 0 m). Anzeige auf der Detailkarte und unter „Bedingungen“; neuer Test (75 von 75 bestanden).

---

## Phase 13 – Ausführliche Fehlersuche

**Auftrag:** „kontrollier mal die App ausführlich auf bugs und mach schwierige tests um alle bugs rauszufiltern und behebe die dann“.

**Vorgehen:** Code der Logik und Dienste gelesen, dann eigene Prüfprogramme: ca. 900 Seitenaufrufe (alle Touren, Desktop und Handy), kaputte Adressen, beschädigter und gesperrter Speicher, Ausfälle und manipulierte Antworten aller Datendienste, schneller Tourwechsel mit verzögerten Antworten, 5.000 Zufallssuchen gegen die Sicherheitsregeln, Klickabläufe, Einschleusen von Schadcode, Grenzfälle des KI-Proxys.

**Ergebnis:** 12 Fehler gefunden und behoben (Liste in Kapitel 6). Der wichtigste: Bei schnellem Tourwechsel konnte unter „Bedingungen“ der Lawinenbericht einer anderen Region erscheinen. Die Sicherheitsfilter selbst hielten in allen 5.000 Zufallssuchen. 8 neue Regressionstests, 83 von 83 bestanden.

**Lehre:** Ein eigener Test kann selbst fehlerhaft sein: Die erste Breitenmessung im Handymodus übersah überstehende Inhalte, weil der Browser herauszoomt. Erst ein Gegentest mit einem absichtlich zu breiten Element zeigte die Lücke.

---

## Offene Punkte

| Punkt | Status |
|---|---|
| Abgleich mit der PDF-Aufgabenstellung | **erledigt** in Phase 6 |
| Proxy deployen | **erledigt** (Cloudflare Worker `ski-touren-ki`, Adresse in `js/config.js`) |
| Echter API-Test im Browser über GitHub Pages | offen |
| Echte, lizenzierte Tourendaten | Schweiz: Quelle gefunden, Import-Skript fertig (Phase 7). Andere Länder: weitere Datensätze suchen |
| Routing für echte Anfahrtszeiten | Ausblick |


## Phase 14 – Beispieltouren entfernt, Startseite mit eigenem Foto

- Die 13 verbliebenen Beispieltouren (je 8 Österreich, 4 Deutschland, 1 Italien) wurden aus `data/tours.json` gelöscht. Die App enthält nur noch die 137 belegten Touren (CH 49, AT 40, IT 30, DE 18).
- Die Texte auf Startseite und Ergebnisseite, das README und die Dokumentation wurden angepasst.
- Das Rechenbeispiel der Matching-Doku (Kapitel 3.6) nutzt jetzt die belegte Tour Poncione Cavagnolo: Gesamtwert 94,1 %. Der zugehörige Test wurde angepasst.
- Gespeicherte Merklisten mit entfernten Touren werden von der App bereits beim Lesen bereinigt (Phase 13).
- Startseite: eigenes Foto als halbtransparenter Hintergrund (`assets/startseite.jpg`).
- KI-Assistent: Der Proxy meldet bei einem Fehler der Claude-API jetzt Status und Fehlertyp (ohne Schlüssel, ohne Nutzertext) und schreibt Details ins Log (`wrangler tail`). Die App hängt den Fehlercode an die Meldung an. Neuer Test.
- KI-Assistent: Der Proxy lieferte `bad_model_output`, weil die Antwort des Modells als Text nicht lesbar war. Der Proxy erzwingt jetzt einen Werkzeugaufruf (`tool_choice`, Schema mit erlaubten Werten); die Antwort kommt dadurch als fertige Struktur und muss nicht mehr als Text zerlegt werden. Der alte Textweg bleibt als Rückfall, bei Fehlschlag steht die Modellantwort im Log (`wrangler tail`).
- KI-Empfehlung: neuer Proxy-Weg `/recommend`. Die KI wählt aus den 5 bestbewerteten, regelbasiert zulässigen Touren 1–3 aus und begründet sie. Erfundene Touren werden im Proxy und in der App verworfen (`sanitizeRecommendation`). Der Assistent übersetzt Stimmungswörter („chillig“) jetzt vorsichtig in Werte und nennt die Annahme. 86 Tests.
- Phase 15 (zweite Fehlersuche): 7 Fehler behoben, siehe Test-Dokumentation. Proxy-Tests liegen jetzt im Repo (`node worker/worker.test.mjs`). Kostenangaben im Business Case an die tatsächliche Promptgröße angepasst (Assistent ca. 5.800 Token ein).

## Phase 16 – Design: eigene Zeichnungen und Berg-Fotos

- Tour des Tages: statt der gezeichneten Landschaft jetzt die Zeichnung der Tourengeher (transparent, dunkelblaue Tinte auf hellblauem Grund).
- Kopfzeile: neben „Skitouren-Finder“ steht jetzt das Skifahrer-Bild des App-Symbols.
- Profil: Ski-Zeichnung rechts neben der Überschrift, weiß und ohne Hintergrund. Zuerst war sie so hoch wie ein „l“ (ca. 35 px), das war zu klein zum Erkennen. Jetzt ist sie 104–150 px hoch (je nach Bildschirm) und steht im Kopfbereich der Seite.
- Fotos zu den Touren (Wikimedia Commons) wurden ausprobiert und auf Wunsch wieder entfernt. Es gibt keine Fotos auf den Tourenseiten.
- Weitere eigene Zeichnungen (weiß, ohne Hintergrund) im Seitenkopf rechts neben der Überschrift, wie beim Profil: Startseite (Spuren, oben rechts im Kopfbereich), Finder Schritt 1 „Standort & Anreise“, Aktuelle Bedingungen (Übersicht und Tourenansicht) und Merkliste. Auf der Startseite liegt ein dunkler Schatten unter der Zeichnung, damit sie auf dem hellen Fels sichtbar bleibt.

## Phase 17 – Abschlussprüfung gegen die Aufgabenstellung (10.12.2026)

- Alle Punkte der Aufgabenstellung (Canvas, Business Case, Live-Demo, Systemarchitektur mit Prompts/Tools/Datenstrukturen/Regeln, Lessons Learned, Skalierung, Quellenangaben) gegen App, Doku und Präsentation geprüft.
- Veraltete Stellen korrigiert: Datenmodell und KI-Dokumentation sprachen noch von Beispieldaten, KI-Kosten waren an mehreren Stellen mit 0,0003 € statt rund 0,001 € je Nutzung angegeben, Testanzahl und Tourenzahl waren überholt.
- Lessons Learned um drei Zeilen ergänzt (falsche Formatierung der Modellantwort, vage Wünsche, Kostenschätzung).
- Neu: [PDF „Prompts, Tools, Datenstrukturen und Regeln“](10_Prompts-Tools-Datenstrukturen-Regeln.pdf) (Antwort auf die Frage der Aufgabenstellung zur Systemarchitektur).
- Persönliche Namensangaben aus README, Doku und Präsentation entfernt.
- Tests: 87 von 87 Browser-Tests bestanden.

## Phase 18 – Business Case neu: Premium, Werbung, Partner (10.12.2026)

- Auf Wunsch des Projektautors wurde das Erlösmodell geändert: statt Beratungszeit von Anbietern jetzt **Premium-Abo** (0,99 € im Monat oder 7,99 € im Jahr: keine Werbung, Offline-Karten, Merkliste auf mehreren Geräten, Benachrichtigung bei Änderung der Lawinenstufe), **Anzeigen** in der kostenlosen Version und **Hotel-Listings** (49 € im Monat). Provisionen für Bergführer und Verleih sind als Ausbaustufe genannt.
- Kapitel 8 enthält jetzt die Tabelle „Was in der App Geld bringt“, einen neuen Canvas, den Nutzen pro Planung (Ist 13,33 €, Soll 2,67 €, Ersparnis 10,66 €) und eine Erlösrechnung für 2.000, 10.000 und 50.000 aktive Nutzer. Alle Zahlen sind Annahmen.
- Offene Annahmen, die ich gewählt habe: Hotels zahlen eine Pauschale statt Provision; Premium-Funktionen sind geplant und nicht Teil des Prototyps.
- Folien: neue Folien „Was in der App Geld bringt“, „Premium“ und „Erlösrechnung“; der Sprechtext steht in `docs/11_Sprechtext.md` und in den Sprechernotizen.
