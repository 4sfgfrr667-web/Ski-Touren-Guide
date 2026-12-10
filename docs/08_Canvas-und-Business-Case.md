# 8. Business Model Canvas und Business Case

> **Wichtig:** Alle Zahlen in diesem Kapitel sind **Annahmen** für eine Modellrechnung, keine gemessenen Werte. Sie sind als solche gekennzeichnet und lassen sich in der Präsentation leicht anpassen.

## 8.1 Das Problem

Wer eine Skitour plant, sucht in mehreren Portalen, vergleicht Höhenmeter, Steilheit und Lawinenlage und schätzt ab, ob die Tour zur eigenen Gruppe passt. Das kostet Zeit, und die Qualität hängt davon ab, wie gut man sich auskennt. Gleichzeitig suchen Hotels, Bergführer, Skischulen und Verleihbetriebe genau diese Menschen, erreichen sie aber erst spät, nämlich wenn die Planung längst abgeschlossen ist.

**Lösung:** Der Skitouren-Finder führt Interessierte durch einen Fragenprozess (oder liest einen Freitext-Wunsch) und liefert eine nachvollziehbare, sicherheitsgeprüfte Auswahl mit Score, KI-Empfehlung und aktueller Lawinenlage. Wer eine Tour gefunden hat, braucht meist eine Unterkunft, eine Anreise und passende Ausrüstung. An dieser Stelle verdient die App.

## 8.2 Was in der App Geld bringt

| Nr. | Wo in der App? | Wer zahlt? | Was wird verkauft? | Erlösmodell (Annahme) |
|---|---|---|---|---|
| 1 | Einstellungen und Profil: Premium-Angebot | Nutzer:innen | Premium: **keine Werbung, Offline-Karten, Merkliste auf mehreren Geräten, Benachrichtigung bei Änderung der Lawinenstufe** | **0,99 € pro Monat oder 7,99 € pro Jahr** (nach 15 % Store-Gebühr bleiben 0,84 € bzw. 6,79 €) |
| 2 | Ergebnisseite und Tourdetail der kostenlosen Version | Werbetreibende | Gekennzeichnete Anzeigen („Anzeige“) | ca. 2 € je 1.000 Einblendungen |
| 3 | Tourdetail und Seite „Standort & Anreise“: Bereich „Unterkunft in der Nähe“ | Hotels und Pensionen | Gekennzeichneter Eintrag für Touren im Umkreis (z. B. 25 km um den Ausgangspunkt) | **49 € pro Monat** je Partner (Pauschale) |
| 4 | Tourdetail: „Mit Bergführer gehen“ | Bergführer, Skischulen | Buchungsanfrage direkt aus der Tour | 10 % Provision je Buchung (Ausbaustufe, nicht in der Rechnung) |
| 5 | Packliste: „LVS-Set und Ausrüstung leihen“ | Verleih und Shops | Verweis auf Leihe oder Kauf | Vermittlungsprovision (Ausbaustufe, nicht in der Rechnung) |
| 6 | Anreise: Bergbahn, Parkplatz, Bahn | Bergbahnen, Verkehrsanbieter | Kombitickets und Hinweise | Provision (Ausbaustufe, nicht in der Rechnung) |

**Grundregel Neutralität:** Anzeigen und Partner-Einträge beeinflussen **weder den Score noch die Sicherheitsfilter noch die KI-Empfehlung**. Sie stehen getrennt, sind als „Anzeige“ markiert und erscheinen nie in der Liste der Touren. Das ist wichtig für das Vertrauen und zugleich ein Unterschied zu Portalen, die Ergebnisse nach Werbebudget sortieren.

**Premium im Detail**

| Funktion | Nutzen | Technische Umsetzung (Ausbaustufe) |
|---|---|---|
| Keine Werbung | ruhige Oberfläche | Anzeigen werden bei aktivem Abo nicht geladen |
| Offline-Karten | Karte und Spur ohne Netz am Berg | Service Worker speichert Kartenkacheln der Merkliste-Touren |
| Merkliste auf mehreren Geräten | gleiche Daten auf Handy und Laptop | Anmeldung und kleine Datenbank statt nur `localStorage` |
| Benachrichtigung bei Änderung der Lawinenstufe | Warnung für gemerkte Touren | Push-Mitteilung, wenn sich die Gefahrenstufe der Region ändert (Quelle: Lawinen.report) |

Die Premium-Funktionen sind **noch nicht gebaut**. Der Prototyp zeigt Kern, KI und Live-Daten; das Geschäftsmodell ist eine Planung mit Annahmen.

## 8.3 Business Model Canvas

| Baustein | Inhalt |
|---|---|
| **Kundensegmente** | (1) Endnutzer: Skitourengeher (Anfänger bis Experte) im Alpenraum, kostenlos oder Premium. (2) Zahlende Partner: Hotels und Pensionen, Bergführer und Skischulen, Verleih und Shops, Bergbahnen. |
| **Wertversprechen** | Nutzer: passende, sicherheitsgefilterte Touren in Minuten, erklärbarer Score, Lawinenlage aus offiziellen Quellen. Partner: Reichweite bei Menschen mit konkreter Tourenabsicht in genau ihrer Region. |
| **Kanäle** | Web-App (Mobile-First, installierbar, ohne Store-Hürde), später App-Stores für Premium; Social Media, Alpenvereine, Partnerwebseiten. |
| **Kundenbeziehungen** | Selbstbedienung in der App; persönliche Betreuung und Auswertung für Partner; Feedback-Funktion. |
| **Einnahmequellen** | Premium-Abo (0,99 €/Monat oder 7,99 €/Jahr), Anzeigen in der kostenlosen Version, Hotel-Listings (49 €/Monat), später Provisionen (Bergführer, Verleih, Bergbahnen). |
| **Schlüsselressourcen** | Tourendatenbank (137 Touren mit Quelle), Matching-Regelwerk, Anbindung an Lawinen.report, GeoSphere Austria und Open-Meteo, Sprachmodell (Claude Haiku) über Proxy. |
| **Schlüsselaktivitäten** | Daten pflegen und lizenzieren, Regeln weiterentwickeln, Partner gewinnen, Betrieb und Kostenkontrolle der KI. |
| **Schlüsselpartner** | Warndienste (EAWS, SLF, GeoSphere), Datenlieferanten (swisstopo, Alpenvereine), Anthropic, Cloudflare, Zahlungsabwicklung der App-Stores. |
| **Kostenstruktur** | Entwicklung (einmalig), Datenpflege und Lizenzen, Partnerbetreuung, Sprachmodell (ca. 0,001 € je Nutzung), Hosting (Free-Tier), Store-Gebühren. |

## 8.4 Generative-AI-Komponenten (Ergänzung zum Canvas)

| Frage | Antwort |
|---|---|
| Welche Aufgabe übernimmt die KI? | (1) Assistent: wandelt einen freien Satz („zu zweit, Anfänger, ruhig, bei Innsbruck“) in die Felder des Tourenfinders um. (2) Empfehlung: wählt aus den fünf bestbewerteten, regelgeprüften Touren 1 bis 3 aus und begründet sie. |
| Welche Aufgabe übernimmt sie bewusst **nicht**? | Filter, Sicherheitsgrenzen, Bewertung, Lawinenlage und Werbung. Diese bleiben regelbasiert und prüfbar. |
| Welche **eigenen Daten** reichern das Modell an? | `data/tours.json` (137 Touren mit Region und Kennzahlen) und `data/startorte.json` liegen im Systemprompt; bei der Empfehlung liest der Proxy die Tourenfakten aus der eigenen Datenbank. |
| Wie wird Halluzination begrenzt? | Feste Antwortform über erzwungene Werkzeug-Aufrufe, Prüfung in `js/logic/aiSanitize.js`, nur Touren aus der Kandidatenliste. Die Nutzerin sieht, was übernommen wurde, und kann es ändern. |
| Welche Daten verlassen das Gerät? | Nur der eingegebene Freitext (max. 500 Zeichen) und ein Kurzprofil, mit Hinweis in der App. |

## 8.5 Business Case

Die Aufgabenstellung verlangt Ist-Kosten, Soll-Kosten und Ersparnis. Hier gibt es **zwei Sichten**: (A) den Nutzen pro Durchlauf für die Nutzer, der erklärt, warum sie die App verwenden, und (B) die Erlösrechnung, die zeigt, ob sich das Geschäftsmodell trägt.

### A) Nutzen pro Durchlauf (eine Tourenplanung)

| Annahme | Wert |
|---|---|
| Aufwand der Planung ohne App (mehrere Portale, Lawinenbericht, Karte, Vergleich) | 40 Minuten |
| Aufwand mit App (Fragen beantworten, Ergebnis prüfen, Lawinenlage lesen) | 8 Minuten |
| Wert der Zeit (Annahme) | 20 € pro Stunde |
| KI-Kosten je Nutzung (Haiku 5.5, 0,10 $ je Mio. Token ein, 0,50 $ aus; Assistent ca. 5.800 ein/150 aus, Empfehlung ca. 1.100 ein/250 aus) | ca. 0,001 € (1 US-$ ≈ 1 € angenommen) |

| | Rechnung | Ergebnis |
|---|---|---|
| **Ist-Kosten** (ohne App) | 40 min × 20 €/h ÷ 60 | **13,33 €** |
| **Soll-Kosten** (mit App) | 8 min × 20 €/h ÷ 60 + 0,001 € KI | **2,67 €** |
| **Ersparnis / Impact** | 13,33 € − 2,67 € | **10,66 €** je Planung |

Das ist ein Zeitwert, kein Geldfluss. Er begründet, warum Nutzer die App verwenden, und damit die Reichweite, von der Premium und Partner leben.

### B) Erlösrechnung pro Monat

**Annahmen:** 3 % der aktiven Nutzer zahlen Premium (je zur Hälfte monatlich und jährlich), die übrigen sehen Werbung (6 Sitzungen je Monat, 3 Einblendungen je Sitzung, 2 € je 1.000), Hotels zahlen 49 € im Monat. Kosten: KI, Datenpflege, Partnerbetreuung und 8 € im Monat für das Entwicklerkonto der Stores (ca. 99 € im Jahr).

| Aktive Nutzer pro Monat | 2.000 | 10.000 | 50.000 |
|---|---:|---:|---:|
| Premium-Abos (3 %) | 60 | 300 | 1.500 |
| Erlös Premium (netto nach Store-Gebühr) | 42 € | 211 € | 1.056 € |
| Erlös Anzeigen | 70 € | 349 € | 1.746 € |
| Hotel-Partner (Anzahl) | 5 | 20 | 60 |
| Erlös Hotel-Listings (49 €) | 245 € | 980 € | 2.940 € |
| **Erlöse gesamt** | **357 €** | **1.540 €** | **5.742 €** |
| KI-Kosten | 1 € | 6 € | 30 € |
| Datenpflege | 100 € | 100 € | 300 € |
| Partnerbetreuung | 100 € | 200 € | 600 € |
| Store-Konto | 8 € | 8 € | 8 € |
| **Laufende Kosten gesamt** | **209 €** | **314 €** | **938 €** |
| **Ergebnis pro Monat** | **148 €** | **1.226 €** | **4.804 €** |
| Break-even der Entwicklung (4.000 €) | ca. 27 Monate | ca. 3,3 Monate | ca. 0,8 Monate |

**Einmalige Entwicklung (Annahme):** 4.000 €. Das sind 2.000 € für den Prototyp (40 h × 50 €) und 2.000 € für Premium-Funktionen, Konten und Partnerbereich (40 h × 50 €).

**Aussagen:**
- Das **Premium-Abo allein trägt die App nicht**. Es ist der kleinste Posten. Der größte Hebel sind die **Hotel-Listings**, weil Partner mit konkretem Kaufinteresse zahlen.
- Die **KI-Kosten sind vernachlässigbar** (6 € bei 10.000 Nutzern). Das Modell wird nicht von der KI getrieben, sondern von Reichweite und Partnern.
- Die Rechnung ist **empfindlich** gegenüber der Zahl der Hotels und dem Anteil der Premium-Nutzer. Kleine Nutzerzahlen bringen kaum Erlös; das Geschäft lohnt sich erst ab einigen tausend aktiven Nutzern.

### Grenzen der Rechnung

- Alle Werte (Konversion 3 %, Anzeigenpreis, Hotel-Pauschale, Zeitwert) sind Annahmen und sollten durch Tests mit echten Nutzern und Gespräche mit Partnern belegt werden.
- **Datenlizenz:** Die Touren stammen aus offenen Datensätzen (swisstopo/SAC: kommerzielle Nutzung nur mit Erlaubnis; ÖAV/AVS/DAV: CC BY-ND 4.0). Für ein kommerzielles Angebot muss die Nutzung geklärt oder lizenziert werden; die Lizenzkosten fehlen in der Rechnung.
- **Haftung und Recht:** Die App gibt Empfehlungen, keine Sicherheitsgarantie. Für den kommerziellen Betrieb sind Haftung, Datenschutz (Anmeldung, Benachrichtigungen), Kennzeichnung von Werbung und Steuern zu klären.
- Premium-Funktionen, Partnerbereich und Anzeigen sind **nicht Teil des Prototyps**.
