# 1. Projektbeschreibung

## 1.1 Ausgangslage und Idee

**Ski-Touren-Guide** ist eine Web-App, die Skitourengeherinnen und Skitourengehern im Alpenraum (Österreich, Deutschland, Schweiz, Italien) hilft, **passende Skitouren** zu finden.

Wer eine Skitour plant, muss viele Fragen gleichzeitig beantworten: Wie weit will ich fahren? Wie viele Höhenmeter schaffe ich? Wie steil darf es sein? Kommt meine Gruppe mit? Wie ist die aktuelle Lawinenlage? Die App bündelt diese Fragen in einem **geführten Frageprozess** und vergleicht die Antworten mit einer **Tourendatenbank**. Heraus kommt eine **sortierte Liste** von Touren, jede mit einem **nachvollziehbaren Übereinstimmungswert (Match-Score)** in Prozent.

## 1.2 Zielgruppe

| Gruppe | Bedürfnis | Antwort der App |
|---|---|---|
| Anfänger | sichere, einfache Einstiegstouren | harte Sicherheitsfilter (Steilheit, Technik, Gletscher), klare Erklärungen |
| Fortgeschrittene | Abwechslung, passende Herausforderung | gewichteter Score, Sortierung, Tour des Tages |
| Erfahrene | schnelle Übersicht, aktuelle Bedingungen | Filter nach Anfahrt und Höhenmetern, Lawinenbericht pro Tour |

## 1.3 Ziele

1. **Funktional:** Tourensuche, Matching, Ergebnisliste, Detailseite, aktuelle Bedingungen, Merkliste, Profil, Packliste, Tour des Tages.
2. **Nachvollziehbar:** Jeder Match-Score lässt sich in seine Teilpunkte zerlegen. Die App zeigt diese Aufschlüsselung selbst an.
3. **Ehrlich mit Daten:**
   - Die 137 Touren stammen aus **offenen Routendaten** (swisstopo/SAC, ÖAV, AVS, DAV). Höhenmeter, Steilheit und Dauer sind daraus berechnet und in der App als „aus Quelle berechnet“ gekennzeichnet.
   - Live-Daten (Lawinen, Wetter) kommen **ausschließlich aus offiziellen bzw. öffentlich dokumentierten Quellen**. Fehlt eine Angabe, steht in der App „nicht verfügbar“. Es wird **nie** ein Wert erfunden.
4. **Gestaltung:** modern, minimalistisch, Mobile-First. Dunkelgrün als Leitfarbe, Cremeweiß als Hintergrund, Orange als Akzent.
5. **Technik:** modular, ohne unnötige Komplexität, für Laien erklärbar.

## 1.4 Abgrenzung (was die App bewusst *nicht* ist)

- **Kein Ersatz für eigene Tourenplanung, Lawinenlagebericht oder Ausbildung.** Die App gibt Empfehlungen, keine Sicherheitsgarantie. Darauf weist sie sichtbar hin.
- **Keine redaktionell gepflegte Tourendatenbank.** Die Touren stammen aus offenen Datensätzen und sind nicht von Ortskundigen geprüft. In einem echten Produkt käme eine laufend gepflegte, lizenzierte Quelle hinzu.
- **Keine Routenführung (GPS-Track).** Die Karte zeigt nur den ungefähren Gipfelpunkt.
- **Kein Server und keine Benutzerkonten.** Profil und Merkliste werden lokal im Browser gespeichert.

## 1.5 Seitenstruktur

| Nr. | Seite | Zweck |
|---|---|---|
| 1 | Startseite | Einstieg, Tour des Tages, Schnellzugriff |
| 2 | Tourenfinder | Frageprozess in 5 Schritten |
| 3 | Matching | unsichtbar im Hintergrund: Filter + gewichtete Bewertung |
| 4 | Ergebnisse | Tourenkarten mit Match-Score, Sortierung |
| 5 | Tourdetail | alle Eigenschaften, Karte, Score-Aufschlüsselung |
| 6 | Bedingungen | Lawinenbericht + Wetter live, mit Quellen und Zeitstempeln |
| 7 | Merkliste, Profil, Packliste | Zusatzfunktionen |

## 1.6 Entwicklungsphasen

| Phase | Inhalt |
|---|---|
| 1 Konzeption | Ziele, Seiten, Datenquellen prüfen, Architektur planen, Dokumentationsordner |
| 2 Grundgerüst | HTML-Gerüst, Design-System (Farben, Schrift), Navigation (Router) |
| 3 Kernfunktion | Tourendatenbank, Tourenfinder, Filter + Matching, Ergebnisse, Detailseite |
| 4 Erweiterungen | Aktuelle Bedingungen (Live-Daten), Merkliste, Profil, Packliste, Tour des Tages |
| 5 Qualitätssicherung | automatische Tests für die Logik, Browsertest aller Seiten, Doku-Abschluss |

Details zu jeder Phase stehen im [Entwicklungsprotokoll](07_Entwicklungsprotokoll.md).
