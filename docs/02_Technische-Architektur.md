# 2. Technische Architektur

## 2.1 Technologiewahl – und warum

| Entscheidung | Gewählt | Begründung (für Laien) |
|---|---|---|
| Art der App | **Web-App** (läuft im Browser, auf Handy, Tablet und PC) | Eine Codebasis für alle Geräte, keine App-Store-Hürden. |
| Sprachen | **HTML, CSS, JavaScript** (ohne Framework) | Die drei Grundsprachen des Webs. HTML = Inhalt/Struktur, CSS = Aussehen, JavaScript = Verhalten/Logik. Ohne Framework (wie React) gibt es keine „Magie“, die man erst erklären müsste. |
| Module | **ES-Module** (`import` / `export`) | Jede Datei hat genau eine Aufgabe und gibt nur das nach außen, was andere brauchen. So bleibt die Trennung UI / Logik / Daten sichtbar. |
| Daten | **JSON-Datei** (`data/tours.json`) | JSON ist ein einfaches Textformat für strukturierte Daten, lesbar für Mensch und Maschine. Für 20 Touren braucht es keine Datenbank-Software. |
| Speicherung Nutzerdaten | **localStorage** des Browsers | Profil, Merkliste und Packlisten-Haken werden nur auf dem eigenen Gerät gespeichert. Kein Server und kein Login, also auch kein Datenschutzproblem. |
| Karte | **Leaflet** + OpenStreetMap / OpenTopoMap | Freie, weit verbreitete Kartenbibliothek, wird per CDN geladen. |
| Live-Daten | direkte Abfragen per `fetch` an offizielle Schnittstellen | Die Quellen erlauben Browser-Zugriffe (CORS), daher braucht es keinen eigenen Server. |
| Build-Werkzeuge | **keine** | Der Code, den man liest, ist genau der Code, der läuft. |

**Begriffe kurz erklärt**

- **API / Schnittstelle:** eine Internetadresse, die statt einer Webseite Rohdaten (meist JSON) liefert.
- **fetch:** JavaScript-Befehl, der Daten von einer Internetadresse lädt.
- **CORS:** Sicherheitsregel der Browser. Eine Webseite darf Daten von fremden Servern nur laden, wenn diese es ausdrücklich erlauben. Alle verwendeten Quellen erlauben es (geprüft am 07.12.2026).
- **Router:** kleiner Programmteil, der anhand der Adresse (z. B. `#/tour/glungezer`) entscheidet, welche Seite angezeigt wird.
- **localStorage:** kleiner Speicher im Browser, der auch nach dem Schließen erhalten bleibt.

## 2.2 Schichtenmodell

Die App ist in **sechs klar getrennte Schichten** aufgeteilt, genau die in der Aufgabenstellung geforderte Trennung:

```
┌─────────────────────────────────────────────────────────────┐
│  BENUTZEROBERFLÄCHE   js/ui/*.js, css/styles.css, index.html │  zeigt an, nimmt Eingaben an
└──────────────┬───────────────────────────────┬──────────────┘
               │ ruft auf                      │ ruft auf
┌──────────────▼──────────────┐   ┌────────────▼──────────────┐
│  LOGIK                      │   │  EXTERNE DATENQUELLEN     │
│  js/logic/filter.js         │   │  js/services/avalanche.js │
│  js/logic/matching.js       │   │  js/services/weather.js   │
│  js/logic/travel.js         │   └────────────┬──────────────┘
│  js/logic/packlist.js       │                │ fetch (Internet)
│  js/logic/tourOfDay.js      │   Lawinen.report/EAWS, GeoSphere,
└──────────────┬──────────────┘   Open-Meteo
               │ liest
┌──────────────▼──────────────┐   ┌───────────────────────────┐
│  TOURENDATENBANK            │   │  BENUTZERPRÄFERENZEN      │
│  data/tours.json            │   │  js/store/preferences.js  │
│  data/startorte.json        │   │  (localStorage)           │
│  js/data/tourRepository.js  │   └───────────────────────────┘
└─────────────────────────────┘
```

**Wichtige Regel:** Die Logik-Dateien kennen **kein HTML**. Sie bekommen Daten hinein und geben Daten heraus. Dadurch lassen sie sich automatisch testen (siehe [Test-Dokumentation](06_Test-Dokumentation.md)) und könnten unverändert in einer anderen Oberfläche (z. B. einer nativen App) weiterverwendet werden.

## 2.3 Ordnerstruktur

```
Ski-Touren-Guide/
├── index.html               Einstiegsseite (lädt CSS und js/app.js)
├── css/styles.css           komplettes Design-System
├── data/
│   ├── tours.json           20 Beispieltouren (Tourendatenbank)
│   └── startorte.json       Startorte für die Anfahrtsschätzung
├── js/
│   ├── app.js               Startpunkt: lädt Daten, startet Router
│   ├── router.js            Seitenwechsel anhand der Adresse (#/...)
│   ├── data/tourRepository.js  Zugriff auf die Tourendatenbank
│   ├── logic/               reine Fachlogik (ohne HTML)
│   ├── services/            Abfragen externer Datenquellen
│   ├── store/preferences.js Speichern von Profil, Merkliste, Suche
│   └── ui/                  eine Datei pro Seite + gemeinsame Bausteine
├── tests/                   automatische Tests (im Browser ausführbar)
├── tools/assign_regions.py  Hilfsskript: ordnet Touren Lawinenregionen zu
└── docs/                    diese Dokumentation
```

## 2.4 Ablauf einer Tourensuche (Datenfluss)

1. Nutzer beantwortet im **Tourenfinder** (`ui/finder.js`) fünf Fragenblöcke.
2. Die Antworten werden als ein Objekt `praeferenzen` in `store/preferences.js` gespeichert (damit „Zurück“ und „Neu laden“ funktionieren).
3. Die **Ergebnisseite** (`ui/results.js`) holt alle Touren aus `tourRepository.js`.
4. `logic/travel.js` schätzt für jede Tour die Anfahrtszeit vom gewählten Startort.
5. `logic/filter.js` sortiert Touren aus, die eine **harte Sicherheitsgrenze** verletzen (mit Begründung).
6. `logic/matching.js` berechnet für die übrigen Touren den **gewichteten Match-Score** (0–100 %).
7. Die Ergebnisseite sortiert nach Wahl (Match, Anfahrt, Dauer, Höhenmeter) und zeigt Tourenkarten.

## 2.5 Starten der App

Weil die App Daten per `fetch` lädt, muss sie über einen kleinen lokalen Webserver geöffnet werden. Ein Doppelklick auf `index.html` reicht nicht, weil Browser das Laden lokaler Dateien aus Sicherheitsgründen blockieren:

```bash
cd Ski-Touren-Guide
python3 -m http.server 8000
```

Danach im Browser `http://localhost:8000` öffnen. Die Tests laufen unter `http://localhost:8000/tests/`.
