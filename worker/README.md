# KI-Proxy (Cloudflare Worker)

Leitet Anfragen der App an die Claude-API weiter. Der API-Schlüssel liegt nur hier.

## Einrichten (einmalig, ca. 10 Minuten)

1. Kostenloses Konto auf <https://dash.cloudflare.com/> anlegen.
2. Im Terminal (Node.js nötig) im Ordner `worker/`:
   ```
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY     # Schlüssel einfügen, nicht ins Repo!
   npx wrangler deploy
   ```
3. Die ausgegebene Adresse (`https://ski-touren-ki.<name>.workers.dev`) in `js/config.js` bei `AI_PROXY_URL` eintragen und committen.
4. In `wrangler.toml` bei `ALLOWED_ORIGIN` die Adresse deiner Webseite prüfen.
5. In der Anthropic-Console ein **monatliches Ausgabenlimit** setzen.

## Kosten

Modell: Claude Haiku 5.5. Eine Assistenten-Anfrage hat ca. 5.800 Token Eingabe (Regeln + Tourenliste) und ca. 150 Token Ausgabe, das sind rund 0,0007 US-$. Eine KI-Empfehlung kostet rund 0,00025 US-$. Eine Nutzung mit beidem liegt bei ca. 0,001 US-$. Die Schutzgrenzen stehen in `worker.js` (6 Anfragen/Minute je IP, 3000/Tag insgesamt).
