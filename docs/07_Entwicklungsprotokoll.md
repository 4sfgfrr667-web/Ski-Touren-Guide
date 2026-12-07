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
