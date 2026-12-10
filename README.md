# Skitouren-Finder von Cosi

Intelligente Web-App zur Suche und Empfehlung von Skitouren im Alpenraum (AT, DE, CH, IT). Entstanden als Projekt im Masterstudium („App mit Generative AI“).

> ⚠️ **Datenherkunft:** Alle 137 Touren stammen aus offenen Routendaten: Schweiz von swisstopo und SAC (Import mit `tools/import_swisstopo.py`, Kapitel 4.6), Österreich, Südtirol und Bayern von ÖAV, AVS und DAV (`tools/import_oeav.py`, Kapitel 4.8). Beispieldaten gibt es nicht mehr. Lawinen- und Wetterdaten werden live aus offiziellen Quellen geladen. Die App ersetzt keine eigene Tourenplanung.

## Starten

```bash
python3 -m http.server 8000
```

Dann im Browser öffnen: <http://localhost:8000>. Die Tests laufen unter <http://localhost:8000/tests/>.

## Dokumentation

| Nr. | Dokument |
|---|---|
| 1 | [Projektbeschreibung](docs/01_Projektbeschreibung.md) |
| 2 | [Technische Architektur](docs/02_Technische-Architektur.md) |
| 3 | [Matching-Algorithmus](docs/03_Matching-Algorithmus.md) |
| 4 | [Datenmodell](docs/04_Datenmodell.md) |
| 5 | [KI-Dokumentation](docs/05_KI-Dokumentation.md) |
| 6 | [Test-Dokumentation](docs/06_Test-Dokumentation.md) |
| 7 | [Entwicklungsprotokoll](docs/07_Entwicklungsprotokoll.md) |
| 8 | [Business Model Canvas und Business Case](docs/08_Canvas-und-Business-Case.md) |
| 9 | [Lessons Learned, Fazit, Skalierung](docs/09_Lessons-Learned-und-Skalierung.md) |
| 10 | [PDF: Prompts, Tools, Datenstrukturen und Regeln](docs/10_Prompts-Tools-Datenstrukturen-Regeln.pdf) |
| 11 | [Sprechtext für die Präsentation](docs/11_Sprechtext.md) |

## KI-Assistent (optional)

Im Tourenfinder kann ein Sprachmodell (Claude Haiku 5.5) einen Freitext-Wunsch in die Fragen übersetzen. Die Auswahl der Touren bleibt regelbasiert. Der Assistent braucht einen kleinen Proxy (Ordner `worker/`, Anleitung dort). Ohne Proxy ist er ausgeschaltet.


## Bildnachweis

Das Hintergrundfoto der Startseite (`assets/startseite.jpg`), die Zeichnung des Skifahrers (App-Symbol und Logo in der Kopfzeile), die Zeichnung der Tourengeher (`assets/tourengeher.png`, Tour des Tages) die Ski-Zeichnung (`assets/ski-weiss.png`, Profil) und vier weitere weiße Zeichnungen (`assets/art-*.png`: Startseite, Standort & Anreise, Bedingungen, Merkliste) stammen vom Projektautor (eigene Werke, alle Rechte beim Autor).
