# 9. Lessons Learned, Fazit und Skalierung

## 9.1 Lessons Learned

| # | Wo ist es anfangs gescheitert? | Ursache | Was wurde dagegen getan? |
|---|---|---|---|
| 1 | **Die Aufgabenstellung wurde nicht eingehalten.** Die erste Version hatte keine KI in der App. | Die PDF war beim Projektstart nicht lesbar (macOS blockierte den Ordner), die Arbeit lief nur nach Prompt-Text. | Abgleich mit der PDF nachgeholt, Lücken benannt (KI-Komponente, Canvas, Business Case, Skalierung) und geschlossen. Lehre: **Anforderungsdokument zuerst prüfen und die Lesbarkeit bestätigen lassen.** |
| 2 | **Halluzinationsgefahr bei Tourendaten.** Die ersten Touren stammten von einem Sprachmodell und waren nicht verifiziert. Sie sind inzwischen durch belegte Daten ersetzt. | Sprachmodelle erzeugen plausible, aber ungeprüfte Zahlen. | Jede Tour trägt das Feld `datenstatus`, die App kennzeichnet die Herkunft jeder Zahl; die Beispieltouren wurden entfernt. Live-Daten kommen nur aus offiziellen Quellen, fehlende Werte zeigt die App als „nicht verfügbar“ an. |
| 3 | **Ein Sprachmodell darf nicht über Sicherheit entscheiden.** | Freitext kann mehrdeutig sein („nicht so steil“), und das Modell kann Werte falsch deuten oder erfinden. | Der Assistent füllt nur das Formular vor. `aiSanitize.js` verwirft ungültige Werte und rundet auf erlaubte Stufen. Bei Unklarheit gilt die vorsichtigere Angabe. Die Bewertung bleibt regelbasiert. 6 automatische Tests prüfen das. |
| 4 | **API-Schlüssel im Browser wäre öffentlich.** | Eine reine Browser-App kann keine Geheimnisse halten. | Ein Proxy (Cloudflare Worker) hält den Schlüssel. Er begrenzt Textlänge, Antwortlänge, Anfragen pro Minute und pro Tag. |
| 5 | **Zugriff auf Browserdaten (CORS) und leere Lawinenberichte.** | Die Abfrage des Berichts „für morgen“ vor 17 Uhr ergab einen 404. | Quellen vorab per `curl` auf Erreichbarkeit geprüft; Bericht für morgen erst ab 16 Uhr UTC angefragt (siehe Entwicklungsprotokoll, Phase 4). |
| 6 | **Falsche Anzeige:** „Können: schwierig“ statt „Erfahren“ und abweichende Temperaturen aus zwei Quellen. | Unterschiedliche Bezeichnungen und Höhenbezug der Modelle. | Bezeichnungen vereinheitlicht; die App erklärt in der Quellenzeile, warum Werte abweichen. |
| 7 | **Falsche Formatierung der Modellantwort** („KI-Assistent hat nicht geantwortet“, Fehlercode `bad_model_output`). | Das Modell lieferte Text statt des erwarteten JSON; der Proxy konnte ihn nicht zerlegen. | Feste Antwortform über einen erzwungenen Werkzeugaufruf (`tool_choice`, Schema mit erlaubten Werten). Der Textweg bleibt als Rückfallebene. Der Proxy meldet jetzt Diagnosecodes, die die App anzeigt. |
| 8 | **Wunsch ohne Zahlen füllte nichts aus** („ich will ne chillige Tour“). | Der Assistent setzte bewusst nur ausdrücklich genannte Felder. | Stimmungswörter werden vorsichtig übersetzt und im Hinweis als „Angenommen: …“ offengelegt. Zusätzlich wählt die **KI-Empfehlung** 1 bis 3 Touren aus den regelbasiert zulässigen Top 5 und begründet sie; erfundene Touren werden verworfen. |
| 9 | **Kostenschätzung zu niedrig.** | Der Systemprompt enthält die komplette Tourenliste (ca. 5.800 Token). | Rechnung korrigiert: rund 0,001 US-$ je Nutzung, Prompt Caching aktiv, Tageslimit im Proxy. |

**Wichtigste Erkenntnisse**

1. KI dort einsetzen, wo Sprache das Problem ist (Freitext verstehen), und nicht dort, wo Sicherheit und Nachvollziehbarkeit zählen (Bewertung).
2. Jede Modellantwort wie fremde Eingabe behandeln: prüfen, begrenzen, erst dann verwenden.
3. Dokumentation und Tests nach jeder Phase halten den Entwicklungsprozess erklärbar.

## 9.2 Fazit

Der Ski-Touren-Guide verbindet ein erklärbares Expertensystem mit einem schmalen KI-Baustein. Der Nutzen ist ein schnellerer Einstieg in die Tourensuche, bei unverändert strengen Sicherheitsfiltern. Der Business Case (Kapitel 8) zeigt, dass die KI-Kosten vernachlässigbar sind, der Nutzen für Nutzer in der gesparten Planungszeit liegt und das Geld über Premium-Abos und vor allem über Partner (z. B. Hotels) verdient wird. Für den echten Betrieb fehlen vor allem verifizierte Tourendaten und eine rechtliche Prüfung.

## 9.3 Skalierung für hunderte gleichzeitige Anwender

| Bereich | Heute | Für hunderte Nutzer gleichzeitig |
|---|---|---|
| **Webseite** | Statische Dateien auf GitHub Pages, Logik läuft im Browser jedes Nutzers. | Skaliert von selbst; bei Bedarf über ein CDN (Cloudflare) ausliefern. |
| **KI-Anfragen** | Ein Proxy (Cloudflare Worker), Rate-Limit je IP im Arbeitsspeicher. | Limits in einem gemeinsamen Speicher (Cloudflare KV oder Durable Objects) führen, damit sie über alle Instanzen gelten. Worker skalieren automatisch. |
| **Kosten** | Tageslimit 3000 Anfragen. | Ausgabenlimit in der Anthropic-Console, Tageslimit je Nutzer, Prompt Caching für den festen Systemprompt (Cache-Treffer kosten ein Zehntel der Eingabe), einfache Wünsche ohne KI per Formular. |
| **API-Grenzen** | Eine Organisation mit Standardlimits. | Anfragen pro Minute der Organisation beachten, bei Spitzen Warteschlange und Wiederholung mit Wartezeit, höhere Limits beantragen. |
| **Externe Quellen** | Jeder Browser fragt Lawinen.report, GeoSphere und Open-Meteo direkt ab. | Eigener Cache (z. B. 15 Minuten) im Proxy, damit hunderte Nutzer nicht hunderte Abfragen auslösen. Das schont die Quellen und beschleunigt die App. |
| **Daten** | Zwei JSON-Dateien. | Datenbank (z. B. PostgreSQL mit Geo-Erweiterung) für tausende Touren, mit Datenpflege-Prozess und Lizenzen. |
| **Nutzerkonten** | Alles lokal im Browser. | Optional Login für Merkliste-Sync; dann Datenschutz (DSGVO) und Backups beachten. |
| **Überwachung** | Keine. | Logging (ohne Personenbezug), Fehler- und Kostenanzeige, Alarm bei Kostenspitzen. |
| **Qualität** | 87 automatische Tests im Browser und rund 60 Prüfungen des Proxys (`node worker/worker.test.mjs`). | Tests in der Build-Pipeline (GitHub Actions) bei jeder Änderung ausführen. |

**Engpass:** Nicht die Technik, sondern die **API-Kosten und -Limits** und die **Qualität der Tourendaten** begrenzen das Wachstum.
