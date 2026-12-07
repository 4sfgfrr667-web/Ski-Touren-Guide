"""
build_tracks.py – Spurverläufe der belegten Touren für die Karte erzeugen
========================================================================

Liest für jede belegte Tour in data/tours.json (Feld datenstatus.quelle) die
Teilstücke aus dem Datensatz von skitourenguru/Routes, verkettet sie zur Spur,
vereinfacht sie (Douglas-Peucker, Toleranz 10 m) und rechnet sie in GPS-
Koordinaten um. Ergebnis: data/tracks.json  { "<tour-id>": [[lat, lon], ...] }

Die Spur beginnt am Ausgangspunkt der Tour. Höhen werden nicht gebraucht,
daher braucht das Skript nur Zugriff auf GitHub.

  python3 tools/build_tracks.py
"""

import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_swisstopo as ch  # noqa: E402
import import_oeav as at  # noqa: E402

OUT = os.path.join(ch.ROOT, "data", "tracks.json")
TOLERANCE_M = 10.0


def simplify(points, tol):
    """Douglas-Peucker: lässt Punkte weg, die weniger als tol Meter von der Linie abweichen."""
    if len(points) < 3:
        return points
    a, b = points[0], points[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy) or 1e-9
    best, idx = -1.0, 0
    for i in range(1, len(points) - 1):
        p = points[i]
        d = abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / length
        if d > best:
            best, idx = d, i
    if best <= tol:
        return [a, b]
    return simplify(points[:idx + 1], tol)[:-1] + simplify(points[idx:], tol)


def load(folder, name, url):
    feats = ch.cached_json(name, url)["features"]
    return feats


def main():
    sources = {
        "Switzerland": {
            "comps": load("Switzerland", "Switzerland_Compositions.geojson", ch.RAW + "Switzerland_Compositions.geojson"),
            "segs": load("Switzerland", "Switzerland_Segments.geojson", ch.RAW + "Switzerland_Segments.geojson"),
            "to_wgs": ch.lv95_to_wgs84,
        },
        "Austria": {
            "comps": load("Austria", "Austria_Compositions.geojson", at.RAW + "Austria_Compositions.geojson"),
            "segs": load("Austria", "Austria_Segments.geojson", at.RAW + "Austria_Segments.geojson"),
            "to_wgs": at.mgi_lambert_to_wgs84,
        },
    }
    for src in sources.values():
        src["byId"] = {c["properties"]["id"]: c["properties"] for c in src["comps"]}
        src["segments"] = {f["properties"]["id"]: f["geometry"]["coordinates"] for f in src["segs"] if f.get("geometry")}

    with open(ch.TOURS, encoding="utf-8") as f:
        tours = json.load(f)
    tracks, points = {}, 0
    for t in tours:
        q = t.get("datenstatus", {}).get("quelle")
        if not q:
            continue
        src = sources["Switzerland" if "/Switzerland" in q["url"] else "Austria"]
        comp = src["byId"].get(q["routeId"])
        if not comp:
            print("Route nicht gefunden:", t["id"])
            continue
        line = ch.chain([int(s) for s in str(comp["segments"]).split(",")], src["segments"])
        line = simplify(line, TOLERANCE_M)
        coords = [list(src["to_wgs"](x, y)) for x, y in line]
        s = t["ausgangspunkt"]["koordinaten"]
        d = lambda p: (p[0] - s["lat"]) ** 2 + (p[1] - s["lon"]) ** 2
        if d(coords[-1]) < d(coords[0]):
            coords.reverse()  # Spur soll am Ausgangspunkt beginnen
        tracks[t["id"]] = coords
        points += len(coords)

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(tracks, f, separators=(",", ":"))
        f.write("\n")
    print(f"{len(tracks)} Spuren, {points} Punkte, {os.path.getsize(OUT) // 1024} KB → data/tracks.json")


if __name__ == "__main__":
    main()
