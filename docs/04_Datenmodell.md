# 4. Datenmodell

Die App arbeitet mit vier Arten von Daten:

| Datenart | Ort | Herkunft | verifiziert? |
|---|---|---|---|
| Touren | `data/tours.json` | Beispieldaten, von der KI erstellt | **nein** |
| Startorte | `data/startorte.json` | Stadtkoordinaten (gerundet) | Näherung |
| Nutzerpräferenzen | `localStorage` des Browsers | Eingaben des Nutzers | – |
| Live-Bedingungen | wird zur Laufzeit geladen, nicht gespeichert | offizielle Quellen | ja (Quelle angegeben) |

## 4.1 Tour (`data/tours.json`)

Jede Tour ist ein JSON-Objekt. Beispiel (gekürzt):

```json
{
  "id": "glungezer",
  "name": "Glungezer",
  "land": "AT",
  "region": "Tuxer Alpen",
  "gebiet": "Tirol",
  "ausgangspunkt": { "name": "Tulfes, Parkplatz Halsmarter", "hoehe": 1567,
                     "koordinaten": { "lat": 47.244, "lon": 11.539 } },
  "gipfelhoehe": 2677,
  "hoehenmeter": 1110,
  "dauerStunden": 5.0,
  "tage": 1,
  "konditionelleSchwierigkeit": 2,
  "technischeSchwierigkeit": 1,
  "maxHangneigung": 30,
  "exposition": ["N", "NW"],
  "abfahrtscharakter": "offen",
  "frequentierung": "hoch",
  "gletscher": false,
  "koordinaten": { "lat": 47.2203, "lon": 11.5478 },
  "lawinenregion": { "id": "AT-07-15", "warndienst": "AT-07" },
  "beschreibung": "Beispielbeschreibung: …",
  "datenstatus": { "verifiziert": false, "art": "Beispieldaten", "hinweis": "…", "erstellt": "2026-12-07" }
}
```

### Felder

| Feld | Typ | Bedeutung | Wertebereich |
|---|---|---|---|
| `id` | Text | eindeutiger Schlüssel, auch in der Adresse (`#/tour/glungezer`) | Kleinbuchstaben, Bindestriche |
| `name` | Text | Gipfel-/Tourenname | |
| `land` | Text | Ländercode | `AT`, `DE`, `CH`, `IT` |
| `region` | Text | Gebirgsgruppe | |
| `gebiet` | Text | Bundesland/Kanton/Provinz | |
| `ausgangspunkt` | Objekt | Name, Höhe (m), Koordinaten | |
| `gipfelhoehe` | Zahl | m über Meer | |
| `hoehenmeter` | Zahl | Aufstiegshöhenmeter | |
| `dauerStunden` | Zahl | geschätzte Gesamtdauer (Auf- + Abstieg) | |
| `tage` | Zahl | 1 = Tagestour, 2 = mit Hüttenübernachtung | 1–2 |
| `konditionelleSchwierigkeit` | Zahl | Anforderung an Ausdauer | 1 leicht … 4 sehr schwierig |
| `technischeSchwierigkeit` | Zahl | Anforderung an Skitechnik/Alpinkönnen | 1 leicht … 4 sehr schwierig |
| `maxHangneigung` | Zahl | steilste Stelle in Grad | |
| `exposition` | Liste | Himmelsrichtung(en) der Haupthänge | `N, NO, O, SO, S, SW, W, NW` |
| `abfahrtscharakter` | Text | Art der Abfahrt | `offen`, `wald`, `gletscher`, `steil` |
| `frequentierung` | Text | wie viele Menschen die Tour gehen | `niedrig`, `mittel`, `hoch` |
| `gletscher` | ja/nein | Gletscherkontakt | |
| `koordinaten` | Objekt | ungefährer Gipfelpunkt (WGS84) | |
| `lawinenregion` | Objekt | offizielle EAWS-Mikroregion des Gipfels (siehe 4.2) | |
| `beschreibung` | Text | allgemeine, aus den Feldern abgeleitete Beschreibung | |
| `datenstatus` | Objekt | **Kennzeichnung als nicht verifizierte Beispieldaten** | |

**Anfahrtszeit:** Sie ist **kein** gespeichertes Feld, weil sie vom Startort des Nutzers abhängt. Die App berechnet sie bei jeder Suche neu (`js/logic/travel.js`) und kennzeichnet sie als **simuliert**.

### Umgang mit nicht verifizierten Daten

1. Jede Tour trägt `"datenstatus": { "verifiziert": false, "art": "Beispieldaten" }`.
2. Die App zeigt auf der Detailseite einen Hinweis und markiert jeden Wert mit dem Etikett **BEISPIELWERT**.
3. Die Beschreibungen enthalten **keine erfundenen Routendetails** (Wegpunkte, Hütten, Schlüsselstellen). Sie werden ausschließlich aus den strukturierten Feldern zusammengesetzt und verweisen auf aktuelle Fachliteratur.
4. Die Gipfelnamen sind real (damit die Zuordnung zu echten Lawinenregionen möglich ist), die Zahlenwerte sind aber gerundete Schätzungen und **ausdrücklich nicht als Tatsachen ausgegeben**.

**Verteilung der 20 Beispieltouren:** 9 × Österreich, 4 × Deutschland, 4 × Schweiz, 3 × Italien. Technische Stufe 1: 6, Stufe 2: 10, Stufe 3: 4. Gletschertouren: 4. Mehrtägig: 3.

## 4.2 Zuordnung zur Lawinenregion

Lawinenlageberichte gelten für kleine **Mikroregionen** (z. B. `AT-07-14-03` = ein Teil der Stubaier Alpen). Das Skript `tools/assign_regions.py`

1. lädt die offiziellen Regionsumrisse der EAWS (`regions.avalanches.org`),
2. prüft für jeden Gipfelpunkt, in welchem Umriss er liegt (**Punkt-in-Polygon-Test**: Man zieht gedanklich eine Linie vom Punkt nach rechts und zählt, wie oft sie die Grenze schneidet; bei einer ungeraden Zahl liegt der Punkt innen),
3. schreibt das Ergebnis ins Feld `lawinenregion`.

Ergebnis vom 07.12.2026: Alle 20 Touren wurden einer Region zugeordnet, und alle 20 Regionen kommen im Lagebericht des Tages vor.

## 4.3 Startort (`data/startorte.json`)

```json
{ "id": "innsbruck", "name": "Innsbruck", "land": "AT", "lat": 47.2692, "lon": 11.4041 }
```

14 Städte im und am Alpenraum. Alternativ kann der Nutzer seinen **GPS-Standort** verwenden. Dieser wird nur lokal gespeichert.

## 4.4 Nutzerpräferenzen (`localStorage`, Schlüssel `skitouren-guide/v1`)

```json
{
  "profil":    { "startort": "innsbruck", "koennen": 2, "maxHoehenmeter": 1200, … },
  "suche":     { … gleiche Felder wie profil, letzte Finder-Eingabe … },
  "merkliste": ["glungezer", "rotwand"],
  "packliste": { "glungezer": ["lvs", "schaufel"] }
}
```

Alle Felder und Standardwerte stehen in `js/store/preferences.js` (`DEFAULT_PREFERENCES`).

## 4.5 Live-Daten (nicht gespeichert)

Siehe Kapitel 2 und Phase 4 im Entwicklungsprotokoll. Lawinen- und Wetterdaten werden bei jedem Aufruf frisch geladen und nie dauerhaft gespeichert. Damit kann nie ein veralteter Wert als aktuell erscheinen.

## 4.6 Echte Routen (`data/routen_ch.json`)

Neben den 20 Beispieltouren gibt es eine Datenbank mit **echten Routen**. Sie wird aus den Rohdaten von [skitourenguru/Routes](https://github.com/skitourenguru/Routes) erzeugt (`tools/import_routes.py`).

| Datei | Inhalt |
|---|---|
| `data/routen_ch.json` | 2692 Schweizer Skirouten: Name, Start, Ziel, SAC-Schwierigkeit (F bis EX), Länge, Start- und Zielkoordinaten |
| `data/routen_ch_tracks.json` | Routenverlauf pro Route als kodierte Linie (Polyline, Genauigkeit 5 Stellen) |

**Quelle und Lizenz:** swisstopo/SAC-Skirouten, OGD-Lizenz. Quellenangabe ist Pflicht, kommerzielle Nutzung braucht Erlaubnis. Die Quelle steht in jedem Eintrag.

**Was fehlt noch:** Höhenwerte, Höhenmeter und Dauer. Die Rohdaten haben keine Höhen. `tools/enrich_routes.py` ergänzt sie aus einem Höhenmodell (läuft auf einem Rechner mit Internet). `trackVollstaendig: false` (757 Routen) heißt, dass die Segmente der Route Verzweigungen haben und der gezeichnete Linienzug nur ein Teil ist. Die Länge zählt trotzdem alle Segmente.

**Österreich, Südtirol, Bayern:** Diese Daten stehen unter CC BY-ND 4.0. Sie dürfen nur unverändert weitergegeben werden. Abgeleitete Daten gehören deshalb **nicht** in ein öffentliches Repository. Der Ordner `private/` ist in `.gitignore`, dort kann das Skript die Ausgabe für den Privatgebrauch ablegen. Für die Veröffentlichung braucht es eine Lizenz vom Alpenverein (Kontakt im README von skitourenguru/Routes).
