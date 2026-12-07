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
