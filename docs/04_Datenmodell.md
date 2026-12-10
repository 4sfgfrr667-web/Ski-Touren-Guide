# 4. Datenmodell

Die App arbeitet mit vier Arten von Daten:

| Datenart | Ort | Herkunft | verifiziert? |
|---|---|---|---|
| Touren | `data/tours.json` | Offene Routendaten (swisstopo/SAC, ÖAV/AVS/DAV), Werte berechnet. Seit Phase 14 keine Beispieldaten mehr. | ja, mit Quellenangabe |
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

## 4.7 Belegte Schweizer Touren in der App (`data/tours.json`)

Kapitel 4.6 beschreibt die große Routenliste ohne Höhen. Dieses Kapitel beschreibt die 49 Schweizer Touren, die vollständig ausgewertet in der App erscheinen.

Die Schweizer Touren stammen nicht mehr aus Beispieldaten, sondern aus einer offenen, zitierbaren Quelle. Auch die Touren der anderen Länder stammen inzwischen aus belegten Quellen (4.8, 4.9). Die früheren Beispieltouren wurden in Phase 14 entfernt, die App enthält nur noch belegte Touren.

### Quelle

| Merkmal | Wert |
|---|---|
| Datensatz | Skirouten der Schweiz, herausgegeben von swisstopo in Zusammenarbeit mit dem Schweizer Alpen-Club (SAC) |
| Bezug | Repository `skitourenguru/Routes` auf GitHub, Ordner `Switzerland`, fester Stand `fbc0ba8` (12.11.2026) |
| Lizenz | Open Geo Data (OGD) von swisstopo: freie Nutzung mit Quellenangabe, kommerzielle Nutzung nur mit Erlaubnis |
| Inhalt | 3.357 Routen mit Start, Ziel, Name, SAC-Skitourenskala (von Fachleuten vergeben) und Routenverlauf |
| Nicht enthalten | Höhen, Steilheit, Exposition, Dauer, Andrang, Abfahrtscharakter |
| Höhenmodell | swisstopo, Dienste `profile.json` und `height` von api3.geo.admin.ch |

### Auswahl

49 Routen, die von einem Ort mit Straße, Bahn oder Seilbahn starten (`type = 0`), eine SAC-Nummer haben und höchstens die Schwierigkeit S- erreichen. Sie sind gleichmäßig auf acht Teilgebiete der Schweizer Alpen und vier Schwierigkeitsstufen verteilt. Dazu kommen die vier bisherigen Schweizer Beispieltouren (Flüela Schwarzhorn, Piz Lunghin, Allalinhorn, Sustenhorn), die jetzt durch ihre belegte Version ersetzt sind. Die Liste steht in `tools/import_swisstopo.py` (`SELECTION`).

### Herkunft jedes Feldes

| Feld | Herkunft |
|---|---|
| `name`, `ausgangspunkt.name`, `sacSkala` | direkt aus der Quelle |
| `technischeSchwierigkeit` | aus der SAC-Skala: L → 1, WS → 2, ZS → 3, ab S → 4 |
| `hoehenmeter`, `gipfelhoehe`, `ausgangspunkt.hoehe` | Höhenprofil entlang der Route (200 Punkte) |
| `maxHangneigung`, `exposition` | Geländeneigung und Hangrichtung an Stichprobenpunkten (steilste Stellen der Spur und oberer Teil), berechnet aus vier Nachbarpunkten im Abstand von 20 m (zentrale Differenzen über 40 m), ohne den Gipfelbereich (60 m um den Gipfelpunkt) |
| `dauerStunden` | Faustformel: Aufstieg 350 Hm/h und 4 km/h (größere Zeit plus halbe kleinere), Abfahrt ein Viertel davon |
| `konditionelleSchwierigkeit` | aus den Höhenmetern: unter 850 → 1, unter 1200 → 2, unter 1600 → 3, sonst 4 |
| `gletscher` | Gletscher-Layer von geo.admin an Punkten entlang der Route. Ist er nicht abrufbar, gilt vorsichtig: Gipfel ab 3000 m = Gletschertour. Welche Methode verwendet wurde, steht in `datenstatus.felder.gletscher`. |
| `abfahrtscharakter` | nur „gletscher“ oder „steil“ (ab 38°), sonst `null` |
| `frequentierung` | `null` (nicht in der Quelle) |
| `koordinaten` | aus Schweizer Landeskoordinaten (LV95) umgerechnet, Näherungsformel von swisstopo |
| `lawinenregion`, `region` | Mikroregion des SLF, wie in Kapitel 4.2 |

`datenstatus` enthält zusätzlich `quelle` (Name, Lizenz, Link, Routen- und SAC-Nummer) und `felder` (Herkunft je Feld). Die App zeigt diese Angaben auf der Tourdetailseite an.

### Fehlende Angaben in der Bewertung

Andrang und Abfahrtscharakter fehlen in der Quelle. Statt sie zu erfinden, sind sie `null`. Die Bewertung behandelt fehlende Werte neutral mit 0,6 Teilpunkten, wenn der Nutzer einen Wunsch angegeben hat (bei „egal“ volle Punkte). So wird eine Tour weder bevorzugt noch benachteiligt, nur weil eine Angabe fehlt.

### Grenzen

- Bei Routen mit Fußaufstieg zum Gipfel kann die steilste Stelle im Gipfelaufbau liegen (Beispiel Zapporthorn, 52°). Der Datensatz enthält für die Schweiz kein Skidepot, deshalb lässt sich der Fußteil nicht abtrennen.
- Die Steilheit stammt aus Stichproben entlang der Spur. Steilere Stellen direkt neben der Spur oder zwischen zwei Stichproben können fehlen.
- Die Dauer ist eine Schätzung, keine Messung.
- Die Route ist belegt, aber nicht vor Ort überprüft. Aktuelle Verhältnisse, Lawinenlage und Fachliteratur bleiben Pflicht.

## 4.8 Belegte Touren aus Österreich, Bayern und Südtirol (`data/tours.json`)

Import mit `tools/import_oeav.py`, gleiche Regeln wie für die Schweiz (Kapitel 4.7), mit diesen Unterschieden:

| Merkmal | Schweiz | Österreich |
|---|---|---|
| Routen | swisstopo/SAC | Skitourenrouten von ÖAV, DAV und AVS (über `skitourenguru/Routes`, Stand `fbc0ba8`) |
| Lizenz | Open Geo Data swisstopo | CC BY-ND 4.0 (siehe unten) |
| Koordinaten | LV95 | EPSG:31287 (MGI/Austria Lambert), eigene Umrechnung nach WGS84, geprüft gegen die Bibliothek pyproj: Abweichung ca. 1 m |
| Höhenmodell | swisstopo (2 m) | EU-DEM v1.1 (Copernicus, 25 m) über OpenTopoData |
| Steilheit | Nachbarpunkte je 20 m | Nachbarpunkte je 25 m (Rasterweite des EU-DEM) |
| SAC-Nummer | vorhanden | keine |

**Auswahl:** 40 Touren mit Schwierigkeitsangabe, Start an Straße oder Bahn, verteilt über alle Gebiete des Datensatzes: 10 × leicht, 16 × wenig schwierig, 9 × ziemlich schwierig, 5 × schwierig. Der Datensatz enthält auch Südtirol und Bayern; aufgenommen werden nur Routen, deren Startpunkt in einer österreichischen Lawinenwarnregion liegt. Die Beispieltour Glungezer ist durch die belegte Route von Tulfes ersetzt.

**Ergebnis des Laufs:** 40 Touren. Die Steilheit steigt mit der Schwierigkeit (leicht 26–33°, schwierig 38–53°).

**Bekannte Ungenauigkeiten:**
- Das EU-DEM (25 m) glättet Gipfel. Stichprobe gegen die Karte: Glungezer −30 m, Hochkönig −78 m, Großglockner −77 m, Birnhorn −96 m, Salzburger Hochthron −15 m. Gipfelhöhe und Höhenmeter sind also meist etwas zu niedrig. Genauer wäre das Geländemodell Österreich (10 m, data.gv.at).
- Drei Routen im Wilden Kaiser (Goinger Törl, Kleines Törl, Regalpscharte) führen durch enge Rinnen zwischen Felswänden. Dort ergibt die Berechnung 59°, weil die Wände mitgemessen werden. Der Wert bleibt stehen (sicherere Seite) und ist bei der Tour erklärt.

**Lücke im Datensatz:** Bei rund 4.000 der 5.094 Routen fehlt die Schwierigkeit, darunter bekannte Touren wie Zischgeles, Lampsenspitze oder Pirchkogel. Sie wurden deshalb nicht übernommen (die früheren Beispieltouren dazu sind entfernt).

**Bayern und Südtirol:** Derselbe Datensatz enthält Routen des DAV (Bayern) und des AVS (Südtirol). Aufruf je Land: `python3 tools/import_oeav.py DE` bzw. `IT`. Ziel: Südtirol 30 Touren (8/12/7/3 je Stufe), Bayern 20 Touren (6/8/4/2). **Ergebnis:** Südtirol 30 Touren. Bayern 0 Touren: Von 154 eindeutig bayerischen Routen hat nur eine eine Schwierigkeitsangabe, und bei keiner ist eingetragen, ob der Start mit Auto oder Bahn erreichbar ist. Ohne diese Angaben lässt sich die technische Stufe nicht belegen.

**Bayern mit geschätzter Schwierigkeit:** Auf Wunsch des Projektautors werden bayerische Routen trotzdem aufgenommen. Die technische Stufe wird aus der berechneten maximalen Steilheit geschätzt (bis 30° → 1, bis 35° → 2, bis 40° → 3, darüber 4). Solche Touren haben `technikGeschaetzt: true` und `sacSkala: null`; die App zeigt bei der Technik „geschätzt“. Weil der Starttyp fehlt, werden Routen ausgeschlossen, deren Start nach Hütte, Haus oder Biwak benannt ist. Höchstens 60 Routen werden durchgerechnet (Tagesgrenze des Höhendienstes). Die Schätzung ist grob: Steilheit allein erfasst weder Ausgesetztheit noch Kletterstellen.

**Ergebnis Bayern:** 20 Routen berechnet, davon 2 Dubletten entfernt (Spitzstein und Karspitze von Sachrang stehen im Datensatz je zweimal unter verschiedenen Routennummern, mit gleichem Start, Ziel und Verlauf). Bleiben 18 Touren (6 leicht, 6 mittel, 4 schwierig, 2 sehr schwierig, jeweils geschätzt). Zwei Routen auf den Heimgarten sind nach ihrem Startort benannt. Die bayerischen Beispieltouren (Hirschberg, Rotwand, Seekarkreuz, Schneibstein) haben im Datensatz keine Schwierigkeit und bleiben Beispieldaten. In Südtirol werden die Beispieltouren Rittner Horn und Hintere Schöntaufspitze durch belegte Routen ersetzt.

**Rechte:** Der Datensatz steht laut Herausgeber unter CC BY-ND 4.0, das abgeleitete Datensätze nicht abdeckt. Die Nutzung in dieser App beruht auf der Angabe des Projektautors, Mitglied des ÖAV zu sein und über die Rechte an diesen Daten zu verfügen. Für eine Veröffentlichung über das Uni-Projekt hinaus sollte eine schriftliche Zustimmung des ÖAV vorliegen (Ansprechpartner laut Datensatz: Projektleitung Skitourenrouten, ÖAV). Namensnennung: © ÖAV, DAV, AVS – Ski Touring Routes for Austria, Germany and South Tyrol, CC BY-ND 4.0.

## 4.9 Spurverläufe (`data/tracks.json`)

Für jede belegte Tour enthält `data/tracks.json` den Spurverlauf aus der Quelle als Liste von `[Breite, Länge]`, beginnend am Ausgangspunkt. Erzeugt mit `tools/build_tracks.py`: Teilstücke verketten, mit dem Douglas-Peucker-Verfahren auf 10 m Abweichung vereinfachen, in GPS-Koordinaten umrechnen. Für 119 Touren sind das rund 4.800 Punkte (93 KB). Die App lädt die Datei erst, wenn eine Karte geöffnet wird, und zeichnet die Spur orange auf der Tourdetailseite und bei der gewählten Tour unter „Bedingungen“ ein. Nach jedem Import wird das Skript erneut ausgeführt. Beispieltouren haben keine Spur.


## 4.10 Fotos zu den Touren (Wikimedia Commons)

Auf der Tourenseite zeigt die App ein Foto aus der Umgebung des Gipfels, wenn eines gefunden wird. Das Foto wird erst beim Öffnen der Seite aus Wikimedia Commons geladen und im Browser zwischengespeichert (`js/services/photo.js`). Es liegt kein Foto im Repository.

| Punkt | Regel |
|---|---|
| Suche | Geosuche in 2,5 km Umkreis um den Gipfel (Commons-API, ohne Schlüssel) |
| Auswahl | nur JPEG ab 1000 px Breite, nur Lizenzen CC BY, CC BY-SA, CC0 und gemeinfrei (keine NC/ND-Lizenzen, keine Einschränkungen), keine Karten, Pläne oder Logos; Fotos mit dem Gipfelnamen im Dateinamen zuerst, sonst das nächstgelegene |
| Quellenangabe | Urheber, Lizenz und Link zur Commons-Seite unter jedem Foto |
| Ehrlichkeit | Ohne Gipfelnamen im Dateinamen steht „Foto aus der Umgebung des Gipfels“, denn es zeigt nicht zwingend diesen Berg |
| Kein Treffer | Es bleibt die gezeichnete Berglandschaft, es wird nichts erfunden |
| Datenschutz | Beim Laden der Fotos erhält Wikimedia die IP-Adresse des Nutzers (kein Referrer, keine Cookies von uns) |
| Schutz | Texte aus Commons werden als reiner Text gelesen, Adressen nur von `upload.wikimedia.org` und `commons.wikimedia.org` angenommen |
