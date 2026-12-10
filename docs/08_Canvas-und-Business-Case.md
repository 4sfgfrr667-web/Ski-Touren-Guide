# 8. Business Model Canvas und Business Case

> **Wichtig:** Alle Zahlen in diesem Kapitel sind **Annahmen** für eine Modellrechnung, keine gemessenen Werte. Sie sind als solche gekennzeichnet und lassen sich in der Präsentation leicht anpassen.

## 8.1 Das Problem

Wer eine Skitour plant, sucht in mehreren Portalen, vergleicht Höhenmeter, Steilheit und Lawinenlage und schätzt ab, ob die Tour zur eigenen Gruppe passt. Anbieter wie **Alpenvereinssektionen, Bergsportgeschäfte, Skischulen und Hotels in Tourenregionen** beantworten solche Anfragen heute von Hand per Telefon oder E-Mail. Das kostet Personalzeit, und die Qualität hängt von der Person ab, die gerade antwortet.

**Lösung:** Der Ski-Touren-Guide führt Interessierte durch einen Fragenprozess (oder liest einen Freitext-Wunsch) und liefert eine nachvollziehbare, sicherheitsgeprüfte Auswahl mit Score und aktueller Lawinenlage.

## 8.2 Business Model Canvas

| Baustein | Inhalt |
|---|---|
| **Kundensegmente** | (1) Endnutzer: Skitourengeher (Anfänger bis Experte) im Alpenraum. (2) Zahlende Kunden (B2B): Alpenvereinssektionen, Skischulen, Bergsportshops, Hotels und Tourismusverbände. |
| **Wertversprechen** | Passende, sicherheitsgefilterte Touren in Minuten statt Stunden; jeder Score ist erklärbar; Lawinenlage und Wetter aus offiziellen Quellen; Entlastung der Beratung bei Anbietern. |
| **Kanäle** | Web-App (Mobile-First, ohne Installation); Einbindung als Widget auf Webseiten der Partner; Social Media und Vereinsmitteilungen. |
| **Kundenbeziehungen** | Selbstbedienung in der App; Beratung und Einrichtung für Partner; Feedback-Funktion für Tourenvorschläge. |
| **Einnahmequellen** | Freemium: Basisfunktionen kostenlos; Partnerlizenz für Widget und eigene Tourendatenbank (Annahme: 49 € pro Monat); optional Premium für Nutzer (Annahme: 3 € pro Monat) mit Merkliste-Sync und Offline-Karten. |
| **Schlüsselressourcen** | Geprüfte Tourendatenbank; Matching-Regelwerk; Anbindung an Lawinen.report, GeoSphere Austria und Open-Meteo; Sprachmodell (Claude Haiku) über API. |
| **Schlüsselaktivitäten** | Tourendaten pflegen und verifizieren; Regeln und Gewichte weiterentwickeln; Betrieb und Kostenkontrolle der KI-Schnittstelle. |
| **Schlüsselpartner** | Warndienste (Lawinen.report/EAWS, SLF, GeoSphere); Alpenvereine und Tourenportale als Datenlieferanten (Lizenz nötig); Anthropic (Sprachmodell); Cloudflare (Hosting des Proxys). |
| **Kostenstruktur** | Entwicklung (einmalig); Datenpflege und Lizenzen; Sprachmodell-API (ca. 0,001 US-$ je Nutzung); Hosting (Free-Tier); Support. |

## 8.3 Generative-AI-Komponenten (Ergänzung zum Canvas)

| Frage | Antwort |
|---|---|
| Welche Aufgabe übernimmt die KI? | Sie wandelt einen freien Satz („zu zweit, Anfänger, ruhig, bei Innsbruck“) in die Felder des Tourenfinders um. |
| Welche Aufgabe übernimmt sie bewusst **nicht**? | Filter, Sicherheitsgrenzen und Bewertung. Diese bleiben regelbasiert und prüfbar. |
| Welche **eigenen Daten** reichern das Modell an? | `data/tours.json` (Tourenliste mit Region und Kennzahlen) und `data/startorte.json` (gültige Startorte) liegen im Systemprompt. So versteht das Modell Gebietsnamen und kennt die erlaubten Werte. |
| Wie wird Halluzination begrenzt? | Das Modell setzt nur ausdrücklich genannte Felder, im Zweifel die vorsichtigere Angabe. Jede Antwort wird in `js/logic/aiSanitize.js` geprüft; unbekannte oder ungültige Werte werden verworfen. Die Nutzerin sieht, was übernommen wurde, und kann es ändern. |
| Welche Daten verlassen das Gerät? | Nur der eingegebene Freitext (max. 500 Zeichen), mit Hinweis in der App. |

## 8.4 Business Case

Betrachtet wird ein **Durchlauf = eine Tourenanfrage**, die bei einem Anbieter (z. B. Alpenvereinssektion) heute per Hand beantwortet wird.

### Annahmen

| Annahme | Wert |
|---|---|
| Aufwand pro Anfrage von Hand (Recherche, Abgleich, Antwort) | 20 Minuten |
| Personalkosten inkl. Nebenkosten | 35 € pro Stunde |
| Aufwand mit App (Stichprobenkontrolle bei Sonderfällen) | 3 Minuten |
| API-Kosten pro Anfrage (Haiku 5.5, 0,10 $ je Million Token ein, 0,50 $ aus): Assistent ca. 5.800 Token ein und 150 aus, Empfehlung ca. 1.100 ein und 250 aus | ca. 0,001 € für beides (1 US-$ ≈ 1 € angenommen) |
| Einmalige Entwicklung (Annahme als Dienstleistung: 40 h × 50 €) | 2.000 € |
| Laufende Kosten: Pflege der Tourendaten (2 h/Monat × 50 €), Hosting kostenlos | 100 € pro Monat |

### Rechnung pro Durchlauf

| | Rechnung | Ergebnis |
|---|---|---|
| **Ist-Kosten** (manuell) | 20 min × 35 €/h ÷ 60 | **11,67 €** |
| **Soll-Kosten** (App) | 3 min × 35 €/h ÷ 60 + 0,001 € API | **1,75 €** |
| **Ersparnis / Impact** | 11,67 € − 1,75 € | **9,92 €** |

### Hochrechnung pro Monat

| Anfragen pro Monat | Ersparnis | − Laufende Kosten (100 €) | Netto pro Monat | Break-even der Entwicklung (2.000 €) |
|---|---|---|---|---|
| 100 | 991,64 € | 100 € | 891,64 € | ca. 2,2 Monate |
| 200 | 1.983,27 € | 100 € | 1.883,27 € | ca. 1,1 Monate |
| 500 | 4.958,18 € | 100 € | 4.858,18 € | ca. 0,4 Monate |

**Aussage:** Die KI-Kosten sind vernachlässigbar (rund 0,001 € je Nutzung). Der wirtschaftliche Effekt hängt fast vollständig von der **eingesparten Beratungszeit** ab, also von der Annahme, wie viele Anfragen ein Anbieter hat. Mit den 30 $ API-Guthaben ließen sich rechnerisch rund 30.000 solcher Nutzungen bezahlen (siehe Kapitel 5).

### Grenzen der Rechnung

- Die Minutenwerte und Stundensätze sind Schätzungen und sollten bei einem echten Anbieter erhoben werden.
- Die 137 Touren stammen aus offenen Datensätzen. Für den Betrieb wäre eine **laufend gepflegte, lizenzierte Tourendatenbank** nötig; ihre Kosten fehlen in der Rechnung.
- Haftung: Die App gibt Empfehlungen, keine Sicherheitsgarantie. Für einen kommerziellen Einsatz müsste die rechtliche Seite (Haftung, Datenschutz, Lizenzen) geklärt werden.
