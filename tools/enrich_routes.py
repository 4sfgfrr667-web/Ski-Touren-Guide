#!/usr/bin/env python3
"""Ergänzt Höhenwerte (Start, Gipfel, Höhenmeter) und eine Dauerschätzung.

Muss auf einem Rechner MIT Internet laufen (Mac), nicht in der Claude-Umgebung.
Höhenquelle: OpenTopoData, Datensatz eudem25m (Europa, 25 m Raster, gratis,
ca. 1 Anfrage/Sekunde, max. 100 Punkte pro Anfrage).

  python3 tools/enrich_routes.py data/routen_ch.json            # alle
  python3 tools/enrich_routes.py data/routen_ch.json --limit 50 # Test

Setzt pro Route: startHoehe, gipfelHoehe, hoehenmeter, dauerStunden
(+ datenstatus.hoeheErgaenzt = true). Wiederaufnahme möglich: Routen mit
hoeheErgaenzt=true werden übersprungen.
"""
import json, sys, time, math, urllib.request, urllib.parse

API = "https://api.opentopodata.org/v1/eudem25m"
N_PROFIL = 24          # Punkte pro Route für die Höhenmeter-Summe

def decode(s, prec=5):
    pts, i, lat, lon = [], 0, 0, 0
    while i < len(s):
        for k in (0, 1):
            shift = res = 0
            while True:
                b = ord(s[i]) - 63; i += 1
                res |= (b & 0x1f) << shift; shift += 5
                if b < 0x20: break
            d = ~(res >> 1) if res & 1 else res >> 1
            if k == 0: lat += d
            else: lon += d
        pts.append((lat / 10**prec, lon / 10**prec))
    return pts

def resample(pts, n):
    d = [0.0]
    for a, b in zip(pts, pts[1:]):
        d.append(d[-1] + math.hypot((b[0]-a[0])*111.2, (b[1]-a[1])*111.2*math.cos(math.radians(a[0]))))
    tot = d[-1] or 1e-9; out = []; j = 0
    for k in range(n):
        t = tot * k / (n - 1)
        while j < len(d) - 2 and d[j+1] < t: j += 1
        f = (t - d[j]) / ((d[j+1] - d[j]) or 1e-9)
        out.append((pts[j][0] + f*(pts[j+1][0]-pts[j][0]), pts[j][1] + f*(pts[j+1][1]-pts[j][1])))
    return out

def hoehen(points):
    res = []
    for i in range(0, len(points), 100):
        chunk = points[i:i+100]
        q = "|".join(f"{a:.5f},{b:.5f}" for a, b in chunk)
        url = API + "?locations=" + urllib.parse.quote(q, safe=",|")
        for versuch in range(4):
            try:
                with urllib.request.urlopen(url, timeout=30) as r:
                    res += [x["elevation"] for x in json.load(r)["results"]]
                break
            except Exception as e:
                if versuch == 3: raise
                time.sleep(3 * (versuch + 1))
        time.sleep(1.1)
    return res

def anstieg(profil, schwelle=3.0):
    """Summe der Anstiege; Schritte unter 'schwelle' m zählen nicht (Rauschen)."""
    s, ref = 0.0, profil[0]
    for h in profil[1:]:
        if h - ref >= schwelle: s += h - ref; ref = h
        elif ref - h >= schwelle: ref = h
    return s

def dauer(hm, km):
    """Dauer Auf- und Abstieg nach DIN-33466-artiger Faustformel (Schätzung)."""
    auf = max(hm / 300.0, km / 4.0) + min(hm / 300.0, km / 4.0) / 2
    ab = hm / 1000.0
    return round((auf + ab) * 2) / 2

def main():
    path = sys.argv[1]
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    routes = json.load(open(path))
    tracks = json.load(open(path.replace(".json", "_tracks.json")))
    n = 0
    for r in routes:
        if r["datenstatus"].get("hoeheErgaenzt"): continue
        if limit is not None and n >= limit: break
        pts = resample(decode(tracks[r["id"]]), N_PROFIL)
        h = hoehen(pts)
        r["startHoehe"], r["gipfelHoehe"] = round(h[0]), round(max(h[0], h[-1]))
        r["hoehenmeter"] = round(anstieg(h))
        r["dauerStunden"] = dauer(r["hoehenmeter"], r["laengeKm"])
        r["datenstatus"]["hoeheErgaenzt"] = True
        r["datenstatus"]["hoehenquelle"] = "OpenTopoData eudem25m (Copernicus EU-DEM)"
        n += 1
        if n % 25 == 0:
            json.dump(routes, open(path, "w"), ensure_ascii=False, indent=1); print(n, "fertig")
    json.dump(routes, open(path, "w"), ensure_ascii=False, indent=1)
    print("Fertig:", n, "Routen ergänzt")

if __name__ == "__main__":
    main()
