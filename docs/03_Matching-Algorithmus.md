# 3. Funktionsweise des Matching-Algorithmus

## 3.1 Grundidee

Der Matching-Algorithmus beantwortet die Frage: **Wie gut passt Tour X zu Nutzer Y?**

Er arbeitet **regelbasiert** und **zweistufig**:

```
Alle 137 Touren
     │
     ▼
┌──────────────────────────────┐
│ Stufe 0: Anfahrt schätzen     │  travel.js
└──────────────┬───────────────┘
               ▼
┌──────────────────────────────┐   Touren, die eine harte Grenze
│ Stufe 1: Ausschlussfilter     │──► verletzen → "ausgeschlossen"
│ (Sicherheit & Machbarkeit)    │    (mit Begründung)
└──────────────┬───────────────┘   filter.js
               ▼
┌──────────────────────────────┐
│ Stufe 2: Gewichteter Score    │  matching.js
│ 7 Kriterien → 0–100 %         │
└──────────────┬───────────────┘
               ▼
        sortierte Ergebnisliste
```

**Warum zwei Stufen?** Ein reiner Punkte-Score hat eine gefährliche Schwäche: Eine Tour, die in sechs Kriterien perfekt passt, könnte trotz Gletscher bei fehlender Gletschererfahrung noch 85 % erreichen. Sicherheitsrelevante Kriterien dürfen sich nicht „wegmitteln“ lassen. Deshalb werden sie **vorher** als hartes Ausschlusskriterium geprüft.

## 3.2 Eingaben (Nutzerpräferenzen)

Die Eingaben stammen aus dem Tourenfinder (5 Schritte):

| Schritt | Feld | Bedeutung |
|---|---|---|
| 1 Standort & Anreise | `startort`, `maxAnfahrtMin`, `laender` | Startpunkt, maximale Fahrzeit, gewünschte Länder |
| 2 Persönliches Können | `koennen` (1–4), `maxHangneigung` (°), `gletschererfahrung` | technisches Niveau, Steilheits-Grenze |
| 3 Tourenpräferenzen | `maxHoehenmeter`, `zeitStunden`, `mehrtaegig` | Kondition und Zeitbudget |
| 4 Gruppe | `gruppengroesse`, `gruppeKoennen` | Größe und Können des schwächsten Mitglieds |
| 5 Tourencharakter | `abfahrt`, `frequentierung` | Geschmack |

**Maßgebliches Können:** Bei einer Gruppe gilt das Können des schwächsten Mitglieds:
`maßgeblichesKönnen = min(koennen, gruppeKoennen)`. Diese Regel steht in `filter.js` → `effectiveSkill()`.

## 3.3 Stufe 0 – Anfahrtsschätzung (simuliert)

Die App kennt kein Straßennetz. Die Anfahrt wird **geschätzt** und überall als „simuliert/geschätzt“ gekennzeichnet:

```
Luftlinie (km)    = Haversine-Formel(Startort, Ausgangspunkt)
Straßen-km        = Luftlinie × 1,35          (Umwegfaktor im Gebirge)
Fahrzeit (min)    = Straßen-km / 70 km/h × 60 + 10 min Zuschlag
                    → gerundet auf 5 Minuten
```

Die **Haversine-Formel** berechnet die kürzeste Entfernung zweier Punkte auf einer Kugel (der Erde). Die Faktoren 1,35 und 70 km/h sind vereinfachte Annahmen und können in `travel.js` zentral geändert werden.

## 3.4 Stufe 1 – Ausschlussfilter (`filter.js`)

Eine Tour wird **ausgeschlossen**, wenn mindestens eine Regel greift:

| Nr. | Regel | Begründung |
|---|---|---|
| A1 | Land nicht ausgewählt | Wunsch des Nutzers |
| A2 | Technische Schwierigkeit > maßgebliches Können **+ 1** | Sicherheit: höchstens eine Stufe Herausforderung |
| A3 | Max. Hangneigung > Wohlfühlgrenze **+ 5°** | Sicherheit: Steilheit ist ein Hauptfaktor bei Lawinen |
| A4 | Gletscher **und** keine Gletschererfahrung | Sicherheit: Spaltensturz |
| A5 | mehrtägig **und** nur Tagestouren gewünscht | Machbarkeit |
| A6 | Höhenmeter > Maximum × **1,3** | Kondition |
| A7 | Dauer > verfügbare Zeit × **1,5** (nur Tagestouren) | Zeitbudget |
| A8 | Anfahrt > Maximum × **1,25** | Wunsch des Nutzers |

Die Toleranzen (fett) stehen als Konstante `TOLERANZ` am Anfang von `filter.js`. Touren **innerhalb** der Toleranz bleiben im Rennen, werden aber in Stufe 2 schlechter bewertet. So sieht der Nutzer auch Touren knapp über seinem Wunsch, nur weiter unten.

**Transparenz:** Ausgeschlossene Touren werden auf der Ergebnisseite unter „X Tour(en) ausgeschlossen. Warum?“ mit allen Gründen aufgelistet.

## 3.5 Stufe 2 – Gewichteter Score (`matching.js`)

### Formel

```
Match-Score = Σ ( Gewichtᵢ × Teilwertᵢ )      mit Σ Gewichtᵢ = 100,  0 ≤ Teilwertᵢ ≤ 1
```

Ein **Teilwert** von 1 bedeutet „passt perfekt“, 0 bedeutet „passt gar nicht“. Weil die Gewichte zusammen 100 ergeben, ist der Score direkt ein Prozentwert.

### Gewichte und Begründung

| Kriterium | Gewicht | Begründung |
|---|---:|---|
| Technisches Können | 20 | sicherheitsrelevant, wichtigster Faktor für Freude und Sicherheit |
| Kondition (Höhenmeter) | 20 | Überforderung ist häufige Ursache für Erschöpfung und Fehler |
| Zeitbedarf | 15 | Tour muss ins Zeitfenster passen (Tageslicht im Winter!) |
| Anfahrt | 15 | wichtiges praktisches Kriterium |
| Hangneigung | 10 | zusätzlich zum harten Filter: Touren knapp über der Grenze abwerten |
| Abfahrtscharakter | 10 | Geschmack |
| Andrang | 10 | Geschmack |
| **Summe** | **100** | |

### Bewertungsregeln (Teilwerte)

| Kriterium | Regel |
|---|---|
| **Technik** | Differenz d = Tourstufe − Können. d = 0 → **1**; d < 0 (Tour leichter) → **1 − 0,15·\|d\|**; d = +1 → **0,3** |
| **Kondition** | Verhältnis r = Tour-Hm / Max-Hm. r ≤ 1 → **1** (bei r < 0,4 nur **0,8**, sehr kurze Touren sind weniger attraktiv); r > 1 → linear von 1 auf **0** bei r = 1,3 |
| **Zeit** | Tagestour: r = Dauer / Zeit. r ≤ 1 → **1**; sonst linear auf **0** bei r = 1,5. Mehrtagestour: **1**, wenn mehrtägig gewünscht |
| **Anfahrt** | r = Anfahrt / Max. r ≤ 1 → **1 − 0,5·r** (kürzer ist besser); darüber linear weiter fallend bis **0** |
| **Hangneigung** | innerhalb der Grenze → **1**; bis +5° darüber → **0,4** |
| **Abfahrt** | Wunsch „egal“ oder erfüllt → **1**; sonst **0,3** |
| **Andrang** | „egal“ → **1**. „ruhig“: niedrig **1** / mittel **0,6** / hoch **0,2**. „belebt“: niedrig **0,3** / mittel **0,7** / hoch **1** |

## 3.6 Rechenbeispiel

**Nutzer:** Beliebiger Startort, Anfahrt geschätzt 40 min, max. 120 min Anfahrt, Können „erfahren“ (3), max. 1200 Hm, Wohlfühlgrenze 35°, keine Gletschererfahrung, 7 h Zeit, Gruppe 3–4 Personen ohne Einschränkung, Abfahrt und Andrang egal.

**Tour:** Poncione Cavagnolo (Schweiz, belegt durch swisstopo/SAC): Technik 2, 1208 Hm, 5,0 h, 34°, Anfahrt geschätzt 40 min.

| Kriterium | Gewicht | Rechnung | Teilwert | Punkte |
|---|---:|---|---:|---:|
| Technik | 20 | d = 2 − 3 = −1 → 1 − 0,15 | 0,85 | 17,0 |
| Kondition | 20 | r = 1208/1200 = 1,007 → 1 − 0,007/0,3 | 0,978 | 19,6 |
| Zeit | 15 | 5,0 h ≤ 7 h | 1,0 | 15,0 |
| Anfahrt | 15 | r = 40/120 = 0,333 → 1 − 0,5·0,333 | 0,833 | 12,5 |
| Hangneigung | 10 | 34° ≤ 35° | 1,0 | 10,0 |
| Abfahrt | 10 | egal | 1,0 | 10,0 |
| Andrang | 10 | egal | 1,0 | 10,0 |
| **Gesamt** | **100** | | | **94,1 %** |

Genau diese Tabelle zeigt die App auf der Detailseite unter „Warum diese Tour?“. Das Beispiel ist zusätzlich als automatischer Test hinterlegt (siehe [Test-Dokumentation](06_Test-Dokumentation.md)).

## 3.7 Sortierung

Die Ergebnisseite bietet vier Sortierungen (`SORTERS` in `matching.js`): **Bestes Match**, **Kürzeste Anfahrt**, **Kürzeste Dauer**, **Wenigste Höhenmeter**. Bei Gleichstand wird alphabetisch nach Namen sortiert, damit die Reihenfolge immer gleich ist.

## 3.8 Grenzen des Verfahrens

- Die Gewichte sind **Expertenschätzungen**, nicht empirisch ermittelt. Eine Nutzerstudie könnte sie überprüfen.
- Die aktuelle **Lawinenlage fließt bewusst nicht** in den Score ein. Ein Score von 90 % bei Gefahrenstufe 4 wäre irreführend. Stattdessen zeigt die App die Lage getrennt und deutlich an, und die Entscheidung bleibt beim Menschen.
- Die Ergebnisse sind nur so gut wie die Tourendaten, und diese stammen aus offenen Routendaten mit **berechneten und geschätzten Werten** (Höhenmodell, Faustformel für die Dauer), nicht aus eigenen Messungen.
