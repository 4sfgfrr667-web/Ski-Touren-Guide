# 2. Technische Architektur

## 2.1 Technologiewahl – und warum

| Entscheidung | Gewählt | Begründung (für Laien) |
|---|---|---|
| Art der App | **Web-App** (läuft im Browser, auf Handy, Tablet und PC) | Eine Codebasis für alle Geräte, keine App-Store-Hürden. |
| Sprachen | **HTML, CSS, JavaScript** (ohne Framework) | Die drei Grundsprachen des Webs. HTML = Inhalt/Struktur, CSS = Aussehen, JavaScript = Verhalten/Logik. Ohne Framework (wie React) gibt es keine „Magie“, die man erst erklären müsste. |
| Module | **ES-Module** (`import` / `export`) | Jede Datei hat genau eine Aufgabe und gibt nur das nach außen, was andere brauchen. So bleibt die Trennung UI / Logik / Daten sichtbar. |
| Daten | **JSON-Datei** (`data/tours.json`) | JSON ist ein einfaches Textformat für strukturierte Daten, lesbar für Mensch und Maschine. Für 137 Touren braucht es keine Datenbank-Software. |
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
│  js/logic/tourOfDay.js      │
│  js/logic/search.js         │   Lawinen.report/EAWS, GeoSphere,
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
│   ├── tours.json           137 belegte Touren (Tourendatenbank)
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

## 2.5 Übersicht aller Module

| Datei | Schicht | Aufgabe |
|---|---|---|
| `js/app.js` | Start | Navigation bauen, Daten laden, Routen anmelden |
| `js/router.js` | Start | Seitenwechsel über die Adresse (#/…) |
| `js/ui/components.js` | Oberfläche | Icons, Berg-Illustrationen, Tourenkarte, Kompassrose |
| `js/ui/home.js` | Oberfläche | Startseite inkl. Tour des Tages |
| `js/ui/finder.js` | Oberfläche | Tourenfinder (5 Schritte) |
| `js/ui/results.js` | Oberfläche | Ergebnisliste, Sortierung, ausgeschlossene Touren |
| `js/ui/detail.js` | Oberfläche | Tourdetail, Karte, Score-Aufschlüsselung |
| `js/ui/conditions.js` | Oberfläche | Aktuelle Bedingungen |
| `js/ui/favorites.js` | Oberfläche | Merkliste |
| `js/ui/profile.js` | Oberfläche | Profil |
| `js/ui/packlist.js` | Oberfläche | Packliste zum Abhaken |
| `js/logic/travel.js` | Logik | Anfahrtsschätzung |
| `js/logic/filter.js` | Logik (Filterlogik) | harte Ausschlusskriterien |
| `js/logic/matching.js` | Logik (Matching-Algorithmus) | gewichteter Score, Sortierung |
| `js/logic/search.js` | Logik | verbindet Anfahrt → Filter → Matching |
| `js/logic/tourOfDay.js` | Logik | Tour des Tages |
| `js/logic/packlist.js` | Logik | Packlisten-Regeln |
| `js/data/tourRepository.js` | Tourendatenbank | Zugriff auf `data/*.json` |
| `js/services/avalanche.js` | Externe Datenquellen | Lawinenlagebericht |
| `js/services/weather.js` | Externe Datenquellen | Wetter und Schnee |
| `js/store/preferences.js` | Benutzerpräferenzen | Profil, Suche, Merkliste, Packliste speichern |

## 2.6 Externe Datenquellen im Detail

| Quelle | Adresse | Inhalt | Aktualisierung |
|---|---|---|---|
| Lawinen.report (EAWS-Datenserver) | `static.avalanche.report/eaws_bulletins/<Datum>/<Datum>-<Warndienst>.de.json` | Lageberichte der Warndienste AT-05 (Salzburg), AT-07 (Tirol), DE-BY (Bayern), CH (SLF), IT-32-BZ (Südtirol), IT-23 (Aostatal) | täglich ca. 17 Uhr, bei Bedarf zusätzlich morgens |
| GeoSphere Austria | `dataset.api.hub.geosphere.at/v1/timeseries/forecast/nwp-v2-1h-1km` | Temperatur, Wind, Böen, Bewölkung, Schneefall | neuer Modelllauf alle paar Stunden |
| Open-Meteo | `api.open-meteo.com/v1/forecast` | Schneehöhe, Sicht, Neuschnee, 3-Tages-Vorschau | stündlich |
| OpenTopoMap | `tile.opentopomap.org` | Kartenkacheln | – |

Alle Adressen wurden am 07.12.2026 auf Erreichbarkeit und Browserzugriff (CORS) geprüft. Keine Quelle verlangt einen Zugangsschlüssel.

## 2.7 Starten der App

Weil die App Daten per `fetch` lädt, muss sie über einen kleinen lokalen Webserver geöffnet werden. Ein Doppelklick auf `index.html` reicht nicht, weil Browser das Laden lokaler Dateien aus Sicherheitsgründen blockieren:

```bash
cd Ski-Touren-Guide
python3 -m http.server 8000
```

Danach im Browser `http://localhost:8000` öffnen. Die Tests laufen unter `http://localhost:8000/tests/`.
