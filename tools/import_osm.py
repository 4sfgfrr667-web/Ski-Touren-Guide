#!/usr/bin/env python3
"""Skitouren für Österreich und Deutschland aus OpenStreetMap (ODbL).

Muss auf einem Rechner MIT Internet laufen (Mac). Overpass ist in der
Claude-Umgebung gesperrt.

  python3 tools/import_osm.py data/routen_osm_atde.json
  python3 tools/import_osm.py data/routen_osm_atde.json --datei antwort.json   # Antwort aus Datei (Test)

Holt alle Relationen mit route=piste/ski und piste:type=skitour in AT und DE
und schreibt sie im gleichen Format wie tools/import_routes.py
(+ <name>_tracks.json). Höhen ergänzt danach tools/enrich_routes.py.

LIZENZ: © OpenStreetMap-Mitwirkende, ODbL 1.0. Quellenangabe ist Pflicht.
Eine veröffentlichte abgeleitete Datenbank muss ebenfalls unter ODbL stehen
(Share-Alike). Das ist hier erlaubt und passt für ein öffentliches Repo.
"""
import json, sys, math, urllib.request, urllib.parse
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from import_routes import polyline, rdp

OVERPASS = "https://overpass-api.de/api/interpreter"
QUERY = """[out:json][timeout:300];
(area["ISO3166-1"="AT"];area["ISO3166-1"="DE"];)->.a;
relation(area.a)["type"="route"]["route"~"^(piste|ski)$"]["piste:type"="skitour"];
out geom tags;"""
DIFF = {"novice": "F", "easy": "F+", "intermediate": "PD", "advanced": "AD", "expert": "D", "extreme": "TD"}
QUELLE = "© OpenStreetMap-Mitwirkende, ODbL 1.0"

def holen():
    req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": QUERY}).encode(),
                                 headers={"User-Agent": "Ski-Touren-Guide-Import/1.0"})
    with urllib.request.urlopen(req, timeout=330) as r:
        return json.load(r)

def linie(rel):
    ways = [[(p["lat"], p["lon"]) for p in m["geometry"]] for m in rel.get("members", [])
            if m["type"] == "way" and m.get("geometry")]
    if not ways: return [], 0.0
    km = sum(math.hypot((b[0]-a[0])*111.2, (b[1]-a[1])*111.2*math.cos(math.radians(a[0])))
             for w in ways for a, b in zip(w, w[1:]))
    # Ways der Reihe nach verketten (jeweils so gedreht, dass das Ende am nächsten liegt)
    line = list(ways[0])
    for w in ways[1:]:
        w = list(w)
        if math.dist(line[-1], w[-1]) < math.dist(line[-1], w[0]): w.reverse()
        line += w
    return line, km

def main():
    out = sys.argv[1]
    data = json.load(open(sys.argv[sys.argv.index("--datei") + 1])) if "--datei" in sys.argv else holen()
    routes, tracks = [], {}
    for rel in data["elements"]:
        t = rel.get("tags", {})
        line, km = linie(rel)
        if len(line) < 2 or km < 0.5: continue
        # grob vereinfachen (ca. 15 m) – RDP rechnet in Grad, 15 m ≈ 0.00013°
        simp = rdp(line, 0.00013)
        name = t.get("name") or t.get("ref")
        if not name: continue
        rid = f"osm-{rel['id']}"
        routes.append({
            "id": rid, "name": name, "start": t.get("from"), "ziel": t.get("to"),
            "land": None,  # Land bestimmt tools/assign_regions.py bzw. enrich
            "sacSchwierigkeit": DIFF.get(t.get("piste:difficulty")),
            "laengeKm": round(km, 2),
            "startpunkt": {"lat": round(line[0][0], 5), "lon": round(line[0][1], 5)},
            "zielpunkt": {"lat": round(line[-1][0], 5), "lon": round(line[-1][1], 5)},
            "quelle": QUELLE, "lizenz": "ODbL 1.0 (Quellenangabe, Share-Alike)",
            "datenstatus": {"verifiziert": False, "art": "Community-Daten (OpenStreetMap)",
                            "hoeheErgaenzt": False, "trackVollstaendig": True},
        })
        tracks[rid] = polyline(simp)
    json.dump(routes, open(out, "w"), ensure_ascii=False, indent=1)
    json.dump(tracks, open(out.replace(".json", "_tracks.json"), "w"), separators=(",", ":"))
    print(len(routes), "Routen ->", out)

if __name__ == "__main__":
    main()
