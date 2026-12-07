#!/usr/bin/env python3
"""Baut aus den Rohdaten von github.com/skitourenguru/Routes eine Tourenliste.

Aufruf:
  python3 tools/import_routes.py <pfad-zum-Routes-Repo> Switzerland data/routen_ch.json
  python3 tools/import_routes.py <pfad-zum-Routes-Repo> Austria   private/routen_at_de.json

Pro Route entstehen nur Werte, die direkt aus den Rohdaten stammen oder
daraus gerechnet sind (Länge, Koordinaten). Höhenmeter, Gipfelhöhe und
Lawinenregion fehlen bewusst: Das erledigt tools/enrich_routes.py.

LIZENZ: Schweiz = swisstopo OGD (Quellenangabe, darf abgeleitet werden).
Österreich/Südtirol/Bayern = CC BY-ND 4.0: abgeleitete Daten NICHT
veröffentlichen (nicht in ein öffentliches Repo einchecken).
"""
import json, sys, math
from pyproj import Transformer

SAC = {1: "F", 2: "F+", 3: "PD-", 4: "PD", 5: "PD+", 6: "AD-", 7: "AD", 8: "AD+",
       9: "D-", 10: "D", 11: "D+", 12: "TD-", 13: "TD", 14: "TD+", 15: "ED-",
       16: "ED", 17: "ED+", 18: "EX"}
REGIONS = {
    "Switzerland": dict(crs="EPSG:2056", land="CH", suffix="ch",
        quelle="© swisstopo / SAC – Skirouten (Auswahl von Skitourenguru), OGD-Lizenz",
        lizenz="swisstopo OGD, Quellenangabe Pflicht"),
    "Austria": dict(crs="EPSG:31287", land=None, suffix="atde",
        quelle="© ÖAV, DAV, AVS – Ski Touring Routes for Austria, Germany and South Tyrol, CC BY-ND 4.0",
        lizenz="CC BY-ND 4.0 (keine Veröffentlichung abgeleiteter Daten)"),
}

def polyline(points, prec=5):
    out, plat, plon = [], 0, 0
    for lat, lon in points:
        la, lo = round(lat * 10**prec), round(lon * 10**prec)
        for v in (la - plat, lo - plon):
            v = ~(v << 1) if v < 0 else v << 1
            while v >= 0x20:
                out.append(chr((0x20 | (v & 0x1f)) + 63)); v >>= 5
            out.append(chr(v + 63))
        plat, plon = la, lo
    return "".join(out)

def rdp(pts, eps):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1; n = math.hypot(dx, dy) or 1e-9
    d, idx = max(((abs(dy*(p[0]-x1) - dx*(p[1]-y1)) / n), i) for i, p in enumerate(pts[1:-1], 1))
    if d > eps:
        return rdp(pts[:idx+1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]

def chain(segs):
    """Ordnet die (ungeordnete) Segmentliste einer Route zu einem Linienzug.

    Segmente sind laut Spezifikation meist von unten nach oben digitalisiert.
    Wir folgen deshalb den Endpunkten: Start = Segment, dessen Anfang bei
    keinem anderen endet. Reicht das nicht, wird ungerichtet verkettet."""
    key = lambda pt: (round(pt[0]), round(pt[1]))
    by_start = {}
    for i, sg in enumerate(segs): by_start.setdefault(key(sg[0]), []).append(i)
    ends = {key(sg[-1]) for sg in segs}
    firsts = [i for i, sg in enumerate(segs) if key(sg[0]) not in ends]
    order, used = [], set()
    cur = firsts[0] if firsts else 0
    while cur is not None and cur not in used:
        used.add(cur); order.append(cur)
        nxt = [j for j in by_start.get(key(segs[cur][-1]), []) if j not in used]
        cur = nxt[0] if nxt else None
    line = []
    for i in order: line += list(segs[i])
    return line, sum(len(sg) for sg in segs) == len(line)

def main(repo, region, out):
    cfg = REGIONS[region]
    comp = json.load(open(f"{repo}/{region}/{region}_Compositions.geojson"))["features"]
    seg = {}
    for f in json.load(open(f"{repo}/{region}/{region}_Segments.geojson"))["features"]:
        if not f.get("geometry"): continue
        seg[f["properties"]["id"]] = [tuple(c[:2]) for c in f["geometry"]["coordinates"]]
    tr = Transformer.from_crs(cfg["crs"], "EPSG:4326", always_xy=True)
    routes, tracks = [], {}
    for c in comp:
        p = c["properties"]
        ids = [int(x) for x in str(p["segments"]).split(",") if x.strip()]
        if not ids or any(i not in seg for i in ids): continue
        if p.get("type") not in (0, None): continue        # nur normale Routen
        if p.get("ski") not in (1, None): continue
        parts = [seg[i] for i in ids]
        line, komplett = chain(parts)
        length = sum(math.dist(a, b) for sg in parts for a, b in zip(sg, sg[1:]))
        if length < 500: continue
        simp = rdp(line, 15.0)
        ll = [tr.transform(x, y)[::-1] for x, y in simp]
        rid = f"{cfg['suffix']}-{p['id']}"
        gip = ll[-1]; start = ll[0]
        md = p.get("mdiff") or 0
        name = p.get("name") or (f"{p['stop']} von {p['start']}" if p.get("stop") and p.get("start") else p.get("stop"))
        routes.append({
            "id": rid, "name": name, "start": p.get("start"), "ziel": p.get("stop"),
            "land": cfg["land"], "sacSchwierigkeit": SAC.get(md),
            "laengeKm": round(length / 1000, 2),
            "startpunkt": {"lat": round(start[0], 5), "lon": round(start[1], 5)},
            "zielpunkt": {"lat": round(gip[0], 5), "lon": round(gip[1], 5)},
            "quelle": cfg["quelle"], "lizenz": cfg["lizenz"],
            "datenstatus": {"verifiziert": True, "art": "Realdaten (Alpenverein/SAC)",
                            "hoeheErgaenzt": False, "trackVollstaendig": komplett},
        })
        tracks[rid] = polyline(ll)
    json.dump(routes, open(out, "w"), ensure_ascii=False, indent=1)
    tout = out.replace(".json", "_tracks.json")
    json.dump(tracks, open(tout, "w"), separators=(",", ":"))
    print(len(routes), "Routen ->", out, "| Tracks ->", tout)

if __name__ == "__main__":
    main(*sys.argv[1:4])
