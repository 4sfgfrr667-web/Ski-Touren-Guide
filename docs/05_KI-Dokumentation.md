# 5. KI-Dokumentation

Dieses Kapitel beschreibt, **welche Rolle Künstliche Intelligenz (KI)** im Projekt spielt. Dabei gibt es zwei Fragen, die man klar trennen muss:

1. **KI im Entwicklungsprozess:** Wie wurde KI genutzt, um die App zu bauen?
2. **KI innerhalb der App:** Steckt in der fertigen App selbst eine KI?

---

## 5.1 KI im Entwicklungsprozess

### Eingesetztes Werkzeug

| Merkmal | Wert |
|---|---|
| Werkzeug | Claude Code (Desktop-App, „Code“-Bereich) |
| Sprachmodell | Claude Opus 5.5 (Anthropic) |
| Arbeitsweise | Das Modell liest und schreibt Dateien im Projektordner, führt Befehle aus (z. B. Testserver starten, `git commit`) und prüft die App in einem eingebauten Browser. |
| Zeitraum | ab 07.12.2026 |

### Rollenverteilung Mensch – KI

| Aufgabe | Mensch (Projektautor) | KI (Claude) |
|---|---|---|
| Idee, Zielgruppe, Seitenstruktur, Designvorgaben | ✔ legt fest | – |
| Anforderungen an Datenehrlichkeit („keine erfundenen Daten“) | ✔ legt fest | setzt um, prüft |
| Auswahl der Datenquellen | gibt Quellen vor (Lawinen.report, SLF, GeoSphere) | prüft die Erreichbarkeit der Schnittstellen, schlägt Ergänzung (Open-Meteo) vor |
| Architektur, Code, Tests | prüft, fragt nach, entscheidet | schlägt vor und schreibt |
| Beispieltouren | fordert „realistisch, aber gekennzeichnet“ | erstellt 20 Touren mit gerundeten Schätzwerten |
| Dokumentation | gibt Gliederung vor | schreibt und aktualisiert nach jeder Phase |

### Grenzen und Risiken der KI-Unterstützung

- **Halluzinationen:** Sprachmodelle können plausibel klingende, aber falsche Fakten erzeugen. Deshalb sind **alle Tourendaten als nicht verifizierte Beispieldaten gekennzeichnet** (Feld `datenstatus` in jeder Tour, Hinweis-Banner in der App). Die Werte (Höhenmeter, Dauer, Hangneigung …) sind gerundete Schätzungen des Modells und wurden **nicht** mit einem Tourenführer abgeglichen.
- **Live-Daten werden nicht von der KI erzeugt.** Lawinen- und Wetterdaten lädt die App zur Laufzeit direkt von den offiziellen Servern. Die KI hat nur den Code geschrieben, der diese Daten abholt und anzeigt.
- **Nachprüfbarkeit:** Jeder Entwicklungsschritt ist als eigener Git-Commit gespeichert und im [Entwicklungsprotokoll](07_Entwicklungsprotokoll.md) beschrieben.

### Prompts des Projektautors

Die Prompts sind wörtlich wiedergegeben. Kürzere Rückfragen und Antworten stehen im Entwicklungsprotokoll.

#### Prompt 1 – Projektauftrag (07.12.2026)

> Anbei siehst du die Anforderungen zur Erstellung einer App für einen Kurs in meinem Masterstudium. Erarbeite nun bitte zusammen mit mir eine App, die passend zu dieser Aufgabenstellung ist. Ich habe daran gedacht, eine moderne und intelligente Skitouren-App zu entwickeln. Diese soll nicht nur optisch ansprechend, sondern auch technisch sauber aufgebaut und funktional und wissenschaftlich nachvollziehbar sein.
> WICHTIG: Die App ist Teil eines universitären Projekts. Deshalb muss der gesamte Entwicklungsprozess transparent und dokumentierbar sein. Ich muss später erklären können, wie die App entstanden ist, wie die einzelnen Funktionen programmiert wurden, wie das dahinterliegende System funktioniert und welche Rolle KI bei der Entwicklung und innerhalb der App spielt.
> Arbeite deshalb strukturiert, erkläre technische Entscheidungen verständlich und dokumentiere jeden wesentlichen Entwicklungsschritt.
> Die App soll eine intelligente Plattform zur Suche und Empfehlung von Skitouren sein.
> Das Ziel ist, dass Nutzer anhand ihrer persönlichen Fähigkeiten, Wünsche, zeitlichen Möglichkeiten und Präferenzen die bestmöglich passenden Skitouren finden.
> Der Nutzer gibt verschiedene Informationen ein. Anschließend analysiert das System die Angaben und vergleicht sie mit einer Datenbank vorhandener Skitouren.
> Das Ergebnis ist eine individuelle Auswahl passender Touren, sortiert nach ihrer Übereinstimmung mit den Nutzerpräferenzen.
> Die App soll zunächst für den gesamten Alpenraum konzipiert werden, also Österreich, Deutschland, Schweiz und Italien.
> Die Zielgruppe umfasst Anfänger, Fortgeschrittene und erfahrene Skitourengeher.
> Die App soll ein hochwertiges, modernes und minimalistisches Design erhalten. Dunkelgrün als zentrale Designfarbe. Cremeweisse und dezente helle Kontraste. Orange als Akzentfarbe für wichtige Informationen. Hochwertige Berg- und Winterlandschaften als Bildmaterial. Schlichte Karten und moderne Benutzeroberflächen, klare Icons und gut lesbare Schrift. Außerdem dezente Animationen und flüssige Übergänge. Sie soll professionell wirken und nicht wie ein technischer Prototyp. Achte zudem auf folgende Dinge: mobile-First-Design, responsive Darstellung für das Smartphone und Tablett, intuitive Navigation, übersichtliche Filter, möglichst wenige unnötige Klicks und einheitliche Gestaltung aller Seiten.
> Der Aufbau und die Funktionen der App sollen klar sein. Ich habe an einen Aufbau gedacht, der sich wie folgt gestaltet:
>
> 1. Startseite
> 2. Intelligenter Tourenfinder (der Nutzer soll über einen strukturierten Frageprozess seine persönlichen Anforderungen eingeben, bspw: Standort und Anreise, persönliches Können, tourenpräferenzen, gruppeninformationen, Tourencharakter)
> 3. Touren-Matching-System (hier sollen die nutzereingaben mit den Eigenschaften der vorhandenen skitouren verglichen werden. Da habe ich an einen transparenten, regelbasierten Matching-Algorithmus gedacht. Es soll auch ein nachvollziehbares gewichtetes Bewertungssystem verwendet werden.)
> 4. Ergebnisseite (Hier sollen die Ergebnisse übersichtlich als Tourenkarte angezeigt werden. Außerdem auch Sortiermöglichkeiten wie höchstes Match, kürzeste Anfahrt, kürzeste Dauer, wenigste Höhenmeter)
> 5. Tourendetailseite (beim Anklicken einer Tour soll hier eine ausführliche Detailseite erscheinen. Hier sollen also die ganzen wichtigen Informationen zu der Skitour aufgelistet werden)
> 6. Aktuelle Bedingungen (aktueller Lawinenlagebericht, Wettervorhersage, Temperatur, Windstärke und Windrichtung, Neuschnee, Schneehöhe, Sichtverhältnisse, Exposition der Hänge. Hier sollen offizielle Quellen wie Lawinen.report, SFL und GeoSphere Austria berücksichtigt werden. Es sollen niemals Daten erfunden werden, wenn keine echten verfügbar sind!!! Quellen, Akutalisierungszeitpunkte und fehlende Daten sollen transparent angezeigt werden.)
> 7. Weitere Funktionen (folgende zusätzliche Funktionen sollen auch in der App dargestellt werden: Tour des Tages, Merkliste, Persönliches Profil, Packlisten-Generator)
>
> Insgesamt soll die Technologie der App nachvollziehbar für mich als Laien sein, da ich den Aufbau der App erklären können muss. Die Architektur soll zudem modular sein. Es sollen also insbesondere getrennt sein: Benutzeroberfläche, Filterlogik, Matching-Algorithmus, Tourendatenbank, Externe Datenquellen und Benutzerpräferenzen. Vermeide unnötig komplizierte technische Strukturen.
> Dafür habe ich mir gedacht dass zunächst eine Tourendatenbank mit 20 realistisch aufgebauten Beispieltouren aus dem Alpenraum erstellt werden soll. Jede Tour soll strukturierte Eigenschaften besitzen: ID, Name, Land, Region, Ausgangspunkt, Höhenmeter, geschätzte Dauer, konditionelle Schwierigkeit, technische Schwierigkeit, maximale Hangneigung, Exposition, Abfahrtscharakter, Tourenfrequentierung, Gipfelhöhe, Koordinaten, Anfahrtszeit (bei beispieldaten sind diese als simuliert zu kennzeichnen). Es sollen immer nachvollziehbare beispieldaten verwendet werden und sämtliche nicht verifizierten Angaben eindeutig als solche gekennzeichnet sein. Und ganz wichtig: es sollen keine erfundenen realen Toureninformationen als vermeintlich verifizierte Tatsachen verwendet werden!!!
> Parallel zur App soll eine vollständige technische Dokumentation erstellt werden (siehe auch die Angaben im Anhang). Lege dafür extra einen Order an, den du aktualisierst, sobald etwas Neues dazu kommt. Inhalt sollen unter anderem sein:
>
> 1. Projektbeschreibung
> 2. Technische Architektur
> 3. Funktionsweise des Matching-Algorithmus
> 4. Datenmodell
> 5. KI-Dokumentation inkl. Promts von mir
> 6. Test-Dokumentation
> 7. Entwicklungsprotokoll
>
> Gehe in klar definierten Entwicklungsphasen vor, die für mich nachvollziehbar sind, also bspw:
>
> 1. Konzeption
> 2. Grundgerüst
> 3: Kernfunktion
> 3. Erweiterungen
> 4. Qualitätssicherung
>
> Erkläre mir zu jeder Phase was du umgesetzt hast und wie die technische Umsetzung funktioniert. Nenne mir die veränderten Dateien und zeige mir wichtige Codeabschnitte. Aktualisiere die Dokumentation und prüfe ob die App noch funktioniert. Vermeide unnötig komplexe Codes und erkläre wichtige technische Begriffe in verständlicher Sprache.
>
> Ich möchte also nicht nur eine App, die funktioniert.
> Insgesamt möchte ich eine App, deren Aufbau, Funktionsweise, Datenverarbeitung und Entwicklungsprozess ich im Rahmen meiner universitären Arbeit vollständig erklären und begründen kann. Und tu das in meinem git ins Repository Ski-Touren-Guide

*Anhang zum Prompt:* PDF „Aufgabenstellung App mit Generative AI“. **Hinweis:** Die KI konnte die PDF nicht öffnen, weil macOS den Zugriff auf den Downloads-Ordner blockiert hat. Die Arbeit erfolgte deshalb zunächst nur auf Grundlage des Prompt-Textes (siehe Entwicklungsprotokoll).

#### Prompt 2 – Hinweis auf das Repository (07.12.2026)

> auf meinem github du solltest eigentlich zugriff haben https://github.com/4sfgfrr667-web/Ski-Touren-Guide

*Reaktion:* Das Repository wurde geklont nach `~/Uniprojekte Laptop/Ski-Touren-Guide`.

---

## 5.2 KI innerhalb der App

**Die fertige App enthält kein KI-Modell und kein maschinelles Lernen.** Das ist eine bewusste Entscheidung:

| Kriterium | Regelbasiertes Matching (gewählt) | Maschinelles Lernen (verworfen) |
|---|---|---|
| Nachvollziehbarkeit | jeder Punkt im Score ist erklärbar | „Black Box“, schwer zu begründen |
| Datenbedarf | keine Trainingsdaten nötig | bräuchte viele echte Nutzerbewertungen |
| Sicherheit | harte Grenzen (z. B. Steilheit) sind garantiert | Modell könnte gefährliche Touren empfehlen |
| Prüfbarkeit | mit festen Testfällen prüfbar | nur statistisch prüfbar |

Die „Intelligenz“ der App ist ein **Expertensystem im klassischen Sinn**: Fachwissen über Skitouren (z. B. „Gletschertouren nur mit Gletschererfahrung“, „die Gruppe richtet sich nach dem schwächsten Mitglied“) ist als feste Regeln programmiert. Wie das genau funktioniert, steht in [03_Matching-Algorithmus.md](03_Matching-Algorithmus.md).

**Mögliche KI-Erweiterung (Ausblick):** Ein Sprachmodell könnte den Lawinenlagebericht in einfacher Sprache zusammenfassen oder Freitext-Wünsche („etwas Ruhiges mit Pulver in der Nähe von Innsbruck“) in die Finder-Eingaben übersetzen. Wichtig wäre dabei: Das Modell darf nur formulieren, nicht entscheiden. Die Bewertung bliebe regelbasiert.
