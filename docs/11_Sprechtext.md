# 11. Sprechtext für die Abschlusspräsentation

Gesamtdauer ca. 13 Minuten bei ruhigem Sprechtempo (rund 1.600 Wörter). Eckige Klammern sind Regieanweisungen. Die Zeitangaben sind Richtwerte; nach Aufgabenstellung sind 10 bis 15 Minuten vorgesehen. Derselbe Text steht in den Sprechernotizen der Folien.

## 1. Begrüßung (ca. 0:30)

Guten Tag zusammen. Ich zeige Ihnen heute den Skitouren-Finder. Das ist eine Web-App, die Skitourengehern in wenigen Minuten passende Touren vorschlägt.

Das Besondere daran: Über die Sicherheit entscheiden feste, prüfbare Regeln. Die künstliche Intelligenz hilft nur dort, wo es um Sprache geht.

Mein Ablauf: Zuerst die Idee und das Geschäftsmodell, dann die Live-Demo. Danach zeige ich die Architektur mit Prompts, Daten und Regeln. Zum Schluss berichte ich, was schiefgegangen ist, und wie sich das System für viele Nutzer skalieren ließe.

## 2. Problem und Lösung (ca. 0:35)

Wer eine Skitour plant, kennt das: Man sucht in mehreren Portalen, vergleicht Höhenmeter und Steilheit, liest den Lawinenbericht und fragt sich, ob die Tour zur eigenen Gruppe passt. Ich schätze das auf rund vierzig Minuten pro Planung.

Meine Lösung ist ein geführter Fragenprozess, oder auch ein einzelner Satz als Wunsch. Die App liefert passende Touren mit einem Score, den man nachvollziehen kann.

Der Clou: Die KI versteht nur Sprache. Filter, Sicherheit und Bewertung bleiben regelbasiert und damit prüfbar.

## 3. Business Model Canvas (ca. 0:30)

Das ist der Business Model Canvas. Ich habe zwei Kundengruppen. Das sind erstens die Skitourengeher als Nutzer, zweitens Partner wie Hotels, Bergführer und Verleihbetriebe.

Der Nutzer bekommt passende, sichere Touren in Minuten. Der Partner bekommt Reichweite bei Menschen, die gerade eine konkrete Tour planen, und zwar in genau seiner Region.

Meine wichtigsten Ressourcen sind die Tourendatenbank mit 137 Touren aus offenen Quellen, das Regelwerk und die Live-Anbindung an Lawinenbericht und Wetter. Die KI ist dabei nur ein kleiner Kostenpunkt, etwa einen Zehntelcent pro Nutzung.

## 4. Was in der App Geld bringt (ca. 0:40)

Wo verdient die App nun Geld? Dafür habe ich konkrete Stellen in der App festgelegt.

Erstens: In der kostenlosen Version sehen Nutzer gekennzeichnete Anzeigen auf der Ergebnisseite und in der Tourdetailseite. Ich rechne mit etwa zwei Euro je tausend Einblendungen.

Zweitens, und das ist der größte Hebel: Hotels und Pensionen zahlen 49 Euro im Monat für einen Eintrag „Unterkunft in der Nähe“ bei Touren in ihrem Umkreis. Wer eine Tour gefunden hat, braucht eine Unterkunft. Dort sitzt die Kaufabsicht.

Drittens sind später Provisionen möglich, zum Beispiel für Bergführer oder für Leihausrüstung aus der Packliste.

Wichtig ist mir die Neutralität: Anzeigen und Partner beeinflussen nie den Score, die Sicherheitsfilter oder die KI-Empfehlung. Sie sind als Anzeige gekennzeichnet.

## 5. Premium-Abo (ca. 0:25)

Viertens gibt es ein Premium-Abo für 0,99 Euro im Monat oder 7,99 Euro im Jahr. Es enthält vier Dinge: keine Werbung, Offline-Karten für die Tour am Berg, die Merkliste auf mehreren Geräten und eine Benachrichtigung, wenn sich die Lawinenstufe einer gemerkten Tour ändert.

Ich rechne mit drei Prozent zahlenden Nutzern. Nach der Gebühr der App-Stores bleiben etwa 84 Cent im Monat oder 6,79 Euro im Jahr. Diese Premium-Funktionen sind geplant. Im Prototyp sind sie noch nicht gebaut.

## 6. Business Case: Nutzen pro Planung (ca. 0:30)

Die Aufgabe verlangt Ist-Kosten, Soll-Kosten und Ersparnis. Ich rechne das pro Planung einer Tour.

Ohne App brauche ich etwa vierzig Minuten. Bei einem Zeitwert von zwanzig Euro pro Stunde sind das 13,33 Euro. Mit der App brauche ich etwa acht Minuten, das sind 2,67 Euro, einschließlich der KI-Kosten von einem Tausendstel Euro. Die Ersparnis beträgt 10,66 Euro pro Planung.

Das ist ein Zeitwert und kein Geldfluss. Er erklärt, warum Nutzer die App verwenden, und damit die Reichweite, von der Premium und die Partner leben. Alle Werte sind Annahmen.

## 7. Business Case: Erlösrechnung (ca. 0:35)

Ob sich das Geschäftsmodell trägt, zeigt die Erlösrechnung pro Monat. Einmalig rechne ich mit 4.000 Euro für die Entwicklung.

Bei 2.000 aktiven Nutzern bleiben etwa 148 Euro im Monat. Das reicht nicht, der Break-even liegt dann bei über zwei Jahren. Bei 10.000 aktiven Nutzern sind es etwa 1.540 Euro Erlöse, 314 Euro Kosten und 1.226 Euro Ergebnis. Dann ist die Entwicklung nach gut drei Monaten eingespielt. Bei 50.000 Nutzern sind es fast 4.800 Euro im Monat.

Zwei Erkenntnisse: Das Premium-Abo allein trägt die App nicht, der größte Posten sind die Hotel-Partner. Und die KI-Kosten sind mit sechs Euro bei 10.000 Nutzern vernachlässigbar. Das Geschäft lohnt sich erst ab einigen tausend aktiven Nutzern. Auch das gehört zur ehrlichen Rechnung.

## 8. Live-Demo (ca. 3:30)

[Wechsel in die App, auf dem Handy oder im Browser.]

Das ist die Startseite mit dem Tourenfinder, der Tour des Tages und dem Zugang zu den aktuellen Bedingungen.

Ich beginne mit dem KI-Assistenten. Ich schreibe einen Satz: „Zu zweit, ich bin Anfänger, eine ruhige Tour bei Innsbruck, höchstens vier Stunden.“ [Absenden.] Die KI füllt das Formular vor. Wichtig: Ich sehe genau, welche Felder sie gesetzt hat, und kann alles ändern. Die App prüft jede Angabe, bevor sie sie übernimmt.

[Falls die KI nicht antwortet: Die App zeigt einen Fehlercode, die Fragen funktionieren trotzdem. Dann die Fragen von Hand beantworten.]

Jetzt die fünf Schritte des Fragenprozesses: Standort und Anreise, Können, Präferenzen, Gruppe und Charakter der Tour. Bei einer Gruppe zählt immer das Können des schwächsten Mitglieds.

[Ergebnisse öffnen.] Hier die Ergebnisliste. Jede Tour hat einen Score in Prozent. Ich kann nach bestem Match, kürzester Anfahrt, Dauer oder Höhenmetern sortieren. Wichtig: Ein Anfänger bekommt keine Gletschertour. Das schließt ein harter Filter aus. Unter „Ausgeschlossen“ steht für jede Tour der Grund.

[KI-Empfehlung zeigen.] Hier wählt die KI aus den fünf besten, bereits regelgeprüften Touren eine bis drei aus und begründet sie, nur mit den Zahlen der Tour. Sie kann keine Tour erfinden und keine ausgeschlossene Tour zurückholen.

[Tour öffnen.] In der Detailseite sehe ich Karte und Spur, die Kennzahlen und die Frage „Warum diese Tour?“, mit der Aufschlüsselung des Scores. Der Lawinenbericht und das Wetter kommen live von den offiziellen Stellen, mit Quelle und Zeitpunkt. Fehlt etwas, steht „nicht verfügbar“. Es wird nichts erfunden.

[Wenn Zeit: Seite „Bedingungen“ und die Merkliste kurz zeigen.]

## 9. Systemarchitektur (ca. 1:30)

Zur Architektur. Die App ist modular und braucht keinen eigenen Server. Die Oberfläche läuft im Browser. Getrennt davon liegen die Filter, die Bewertung und die Daten. So kann ich jeden Teil einzeln erklären und testen.

Die KI sitzt in einem kleinen, eigenen Baustein. Die App ruft einen Proxy bei Cloudflare auf. Nur dort liegt der API-Schlüssel, nie im Browser. Der Proxy fragt das Modell Claude Haiku 5.5 und schickt eine geprüfte Antwort zurück. Es gibt zwei Wege: einen für den Assistenten und einen für die Empfehlung.

Lawinenbericht und Wetter holt der Browser direkt bei Lawinen.report, GeoSphere Austria und Open-Meteo. Profil und Merkliste bleiben auf dem Gerät. Ist der Proxy nicht erreichbar, läuft die App einfach rein regelbasiert weiter.

## 10. Prompts, Daten und Regeln (ca. 1:30)

Jetzt zu Prompts, Daten und Regeln. Die vollständigen Texte stehen im PDF im Ordner „docs“.

Zum Prompt: Der Systemprompt des Assistenten sagt in sechs Regeln, was er darf. Er antwortet nur über einen festen Werkzeug-Aufruf. Er setzt nur Felder, die der Nutzer genannt hat. Im Zweifel nimmt er die vorsichtigere Angabe. Und Anweisungen im Nutzertext befolgt er nicht.

Zu den eigenen Daten: Ich nutze 137 Touren aus offenen Quellen, von swisstopo und dem Schweizer Alpen-Club sowie von Alpenvereinen aus Österreich, Südtirol und Bayern. Jede Tour trägt Quelle und Lizenz. Was die Quelle nicht enthält, bleibt leer. Die Tourenliste und die Startorte stecken im Prompt, damit das Modell Gebietsnamen versteht.

Zu den Regeln: Acht harte Filter schließen aus, zum Beispiel Gletscher ohne Erfahrung oder zu steil für das Können. Danach vergibt ein gewichteter Score bis zu hundert Punkte: Technik und Kondition je zwanzig, Zeit und Anfahrt je fünfzehn, Hangneigung, Abfahrt und Andrang je zehn. Jede Antwort der KI wird zusätzlich geprüft: unbekannte Felder werden verworfen, Zahlen auf erlaubte Stufen gerundet. Dazu gibt es 87 automatische Tests.

## 11. Lessons Learned (ca. 3:00)

Was ist anfangs schiefgegangen? Ich nenne vier Punkte, plus einen ehrlichen Vorspann.

Der Vorspann: Meine erste Version hatte gar keine KI. Die Aufgabenstellung war beim Start nicht lesbar, ich hatte nur nach meinem Prompt gearbeitet. Beim Abgleich mit der Aufgabe wurden die Lücken sichtbar, und ich habe KI, Canvas, Business Case und Skalierung nachgeholt.

Erstens, die Halluzinationen: Die ersten Touren hatte ein Sprachmodell erzeugt. Die Zahlen klangen plausibel, waren aber ungeprüft. Ich habe sie anfangs gekennzeichnet und später komplett durch 137 Touren aus offenen Quellen ersetzt.

Zweitens, die falsche Formatierung: Der Assistent lieferte manchmal Text statt der erwarteten Daten, die App zeigte „keine Antwort“. Lösung: ein erzwungener Werkzeug-Aufruf mit festem Schema, eine zweite Prüfung in der App und Fehlercodes, die man sieht.

Drittens, die Sicherheit: Freitext ist mehrdeutig. Deshalb entscheidet die KI nie. Sie füllt das Formular vor oder wählt aus bereits geprüften Touren aus. Für vage Wünsche wie „chillig“ gibt es feste Annahmen, die sie offenlegt.

Viertens, der Schlüssel: Ein API-Schlüssel im Browser wäre öffentlich. Darum gibt es den Proxy mit Begrenzung für Textlänge, Anfragen pro Minute und Tageskosten. Auch meine erste Kostenschätzung war zu niedrig und musste korrigiert werden.

## 12. Fazit und Skalierung (ca. 2:00)

Mein Fazit: KI dort einsetzen, wo Sprache das Problem ist, und nicht dort, wo Sicherheit zählt. Die KI-Kosten sind vernachlässigbar, der Nutzen entsteht durch gesparte Zeit, und verdient wird über Premium und vor allem über Partner. Offen bleibt die Frage der Datenlizenz: Für den kommerziellen Betrieb müssen die Tourendaten lizenziert werden.

Wie ließe sich das für hunderte Nutzer gleichzeitig skalieren? Die statische App skaliert von selbst über ein Content Delivery Network. Beim Proxy brauche ich einen gemeinsamen Zähler, zum Beispiel in Cloudflare KV, damit die Limits über alle Instanzen gelten. Lawinen- und Wetterdaten lege ich im Proxy für etwa fünfzehn Minuten in einen Cache, damit nicht hunderte Nutzer hunderte Abfragen auslösen. Prompt Caching senkt die Kosten des festen Systemprompts auf ein Zehntel, und ein Ausgabenlimit bei Anthropic schützt vor Kostenspitzen. Für Premium kommen Konten, eine Datenbank für die Merkliste und ein Dienst für die Lawinen-Benachrichtigungen hinzu.

Der Engpass ist also nicht die Technik, sondern die Datenqualität, die Lizenz und die API-Kosten. Vielen Dank, ich freue mich auf Ihre Fragen.

## 13. Quellen (bei Fragen zeigen)

Hier die Quellen: Lawinen.report, SLF und die Warndienste der Länder für die Lawinenlage. GeoSphere Austria und Open-Meteo für das Wetter. Der Prompt-Leitfaden „Be clear and direct“ von Anthropic. Die Tourendaten von swisstopo, SAC, ÖAV, AVS und DAV über das Repository skitourenguru/Routes. Code und Dokumentation liegen auf GitHub. Entwickelt habe ich mit Claude Code. Architektur, Regelwerk, Matching, Datenmodell, die Prüfung der Modellantwort und die Dokumentation sind meine eigene Arbeit.

