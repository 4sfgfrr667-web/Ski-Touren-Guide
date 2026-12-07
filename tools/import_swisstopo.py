"""
import_swisstopo.py – belegte Schweizer Skitouren in data/tours.json übernehmen
==============================================================================

Was macht das Skript?
  1. Es lädt die Skirouten der Schweiz (swisstopo in Zusammenarbeit mit dem
     Schweizer Alpen-Club SAC) aus dem öffentlichen Repository von
     Skitourenguru (fester Versionsstand, siehe COMMIT).
  2. Für eine feste Auswahl an Routen (SELECTION) setzt es den Routenverlauf
     aus den Teilstücken ("Segmenten") zusammen.
  3. Höhen, Steilheit und Exposition werden aus dem offiziellen Höhenmodell
     von swisstopo berechnet (Dienste von api3.geo.admin.ch).
  4. Ob die Route einen Gletscher berührt, wird im Gletscher-Layer von
     geo.admin nachgeschaut. Ist das nicht möglich, gilt eine vorsichtige
     Ersatzregel (siehe GLACIER_FALLBACK_M) und das wird in der Tour vermerkt.
  5. Die Touren werden in data/tours.json geschrieben. Die Beispieltouren der
     anderen Länder bleiben unverändert erhalten. Die vier bisherigen
     Schweizer Beispieltouren werden durch belegte Versionen ersetzt.
  6. Jede Tour bekommt ihre Lawinenwarnregion (wie tools/assign_regions.py).

Ausführen (einmalig, auf einem Rechner mit Internet, nur Python 3 nötig):
  python3 tools/import_swisstopo.py

Alle Antworten der Dienste werden in tools/.cache/ gespeichert. Ein zweiter
Lauf schickt also keine neuen Anfragen.

Lizenz der Routen: Open Geo Data (OGD) von swisstopo, Quellenangabe Pflicht,
kommerzielle Nutzung nur mit Erlaubnis des Dateninhabers.
"""

import json
import math
import os
import sys
import time
import urllib.parse
import urllib.request
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOURS = os.path.join(ROOT, "data", "tours.json")
CACHE = os.path.join(ROOT, "tools", ".cache")

COMMIT = "fbc0ba8dc6736cb08f820c98f4c72facd5b76625"  # Stand vom 12.11.2026
RAW = "https://raw.githubusercontent.com/skitourenguru/Routes/" + COMMIT + "/Switzerland/"
API = "https://api3.geo.admin.ch/rest/services"
PAUSE_S = 0.25            # Pause zwischen Anfragen (Rücksicht auf den Dienst)
GLACIER_FALLBACK_M = 3000  # Ersatzregel: Gipfel ab 3000 m gilt als Gletschertour
TODAY = time.strftime("%Y-%m-%d")

# Route-ID im Datensatz → ID in der App. Ein Eintrag mit einer bisherigen
# Beispiel-ID ersetzt diese Beispieltour.
SELECTION = {
    184: "flueela-schwarzhorn", 189: "piz-lunghin", 111: "allalinhorn", 66: "sustenhorn",
    87: None, 103: None, 63: None, 96: None, 71: None, 303: None, 79: None, 89: None,
    61: None, 67: None, 57: None, 857: None, 329: None, 912: None, 24: None, 29: None,
    110: None, 273: None, 311: None, 5: None, 8: None, 4: None, 418: None, 7199: None,
    134: None, 541: None, 335: None, 3: None, 136: None, 265: None, 12: None, 14: None,
    17: None, 275: None, 185: None, 1507: None, 160: None, 162: None, 164: None, 137: None,
    193: None, 115: None, 120: None, 118: None, 697: None,
}

# SAC-Skitourenskala (Feld "mdiff" im Datensatz)
SAC = {1: "L", 2: "L+", 3: "WS-", 4: "WS", 5: "WS+", 6: "ZS-", 7: "ZS", 8: "ZS+",
       9: "S-", 10: "S", 11: "S+", 12: "SS-", 13: "SS"}
DIRS = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"]


# ---------------------------------------------------------------- Netzwerk
def cached_json(name, url):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name)
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Ski-Touren-Guide Uni-Projekt (einmaliger Import)"})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.loads(r.read().decode("utf-8"))
            break
        except Exception as e:  # noqa: BLE001 – Netzwerkfehler: kurz warten, erneut versuchen
            if attempt == 3:
                raise RuntimeError(f"Abruf fehlgeschlagen: {url[:120]} ({e})") from e
            time.sleep(2 * (attempt + 1))
    time.sleep(PAUSE_S)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)
    return data


# ---------------------------------------------------------------- Geometrie
def lv95_to_wgs84(e, n):
    """Näherungsformel von swisstopo (Genauigkeit ca. 1 m)."""
    y = (e - 2600000) / 1e6
    x = (n - 1200000) / 1e6
    lam = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3
    phi = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x ** 3
    return round(phi * 100 / 36, 5), round(lam * 100 / 36, 5)


def chain(segment_ids, segments):
    """Setzt die Teilstücke zu einer durchgehenden Linie zusammen.
    Die Reihenfolge im Datensatz ist nicht die Wegreihenfolge: Teilstücke
    hängen über gemeinsame Endpunkte zusammen. Begonnen wird an einem
    Endpunkt, an dem nur ein Teilstück hängt."""
    lines = {s: [(p[0], p[1]) for p in segments[s]] for s in segment_ids}
    key = lambda pt: (round(pt[0]), round(pt[1]))
    ends = Counter(key(pt) for l in lines.values() for pt in (l[0], l[-1]))
    loose = [s for s, l in lines.items() if ends[key(l[0])] == 1 or ends[key(l[-1])] == 1]
    first = loose[0] if loose else segment_ids[0]
    line = lines.pop(first)
    if len(lines) and ends[key(line[0])] != 1 and ends[key(line[-1])] == 1:
        line = line[::-1]
    out = list(line)
    while lines:
        # nächstes Teilstück: das mit dem nächstgelegenen Ende (normalerweise 0 m entfernt)
        s, flip = min(((s, f) for s in lines for f in (False, True)),
                      key=lambda sf: dist(out[-1], lines[sf[0]][-1] if sf[1] else lines[sf[0]][0]))
        nxt = lines.pop(s)
        nxt = nxt[::-1] if flip else nxt
        out.extend(nxt[1:] if dist(out[-1], nxt[0]) < 1 else nxt)
    return out


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def length(line):
    return sum(dist(line[i], line[i + 1]) for i in range(len(line) - 1))


def simplify(line, max_points=90):
    """Für die URL der Profilabfrage: höchstens max_points Stützpunkte."""
    if len(line) <= max_points:
        return line
    step = (len(line) - 1) / (max_points - 1)
    return [line[round(i * step)] for i in range(max_points)]


# ---------------------------------------------------------------- Höhenmodell
def profile(route_id, line):
    geom = json.dumps({"type": "LineString", "coordinates": [[round(e, 1), round(n, 1)] for e, n in simplify(line)]})
    url = f"{API}/profile.json?" + urllib.parse.urlencode({"geom": geom, "sr": 2056, "nb_points": 200})
    data = cached_json(f"profile_{route_id}.json", url)
    pts = []
    for p in data:
        alts = p.get("alts") or {}
        h = alts.get("DTM2") or alts.get("COMB") or alts.get("DTM25")
        if h is not None:
            pts.append({"e": p["easting"], "n": p["northing"], "h": float(h), "d": float(p["dist"])})
    if len(pts) < 10:
        raise RuntimeError(f"Route {route_id}: Höhenprofil unbrauchbar")
    return pts


def height(e, n):
    e, n = round(e), round(n)
    data = cached_json(f"h_{e}_{n}.json", f"{API}/height?easting={e}&northing={n}&sr=2056")
    return float(data["height"])


def terrain(e, n, h, step=20.0):
    """Hangneigung (Grad) und Exposition (Richtung, in die der Hang abfällt).
    Zentrale Differenzen aus vier Nachbarpunkten im Abstand von 20 m (Basis 40 m):
    Felsblöcke und kleine Stufen im sehr feinen Höhenmodell werden so geglättet."""
    dzdx = (height(e + step, n) - height(e - step, n)) / (2 * step)
    dzdy = (height(e, n + step) - height(e, n - step)) / (2 * step)
    slope = math.degrees(math.atan(math.hypot(dzdx, dzdy)))
    bearing = (math.degrees(math.atan2(-dzdx, -dzdy)) + 360) % 360
    return slope, DIRS[int((bearing + 22.5) // 45) % 8]


# ---------------------------------------------------------------- Gletscher
def glacier_layer():
    """Sucht einen Gletscher-Layer und prüft ihn an zwei bekannten Punkten:
    Konkordiaplatz (Aletschgletscher) muss Gletscher sein, Bern nicht."""
    try:
        meta = cached_json("layers_gletscher.json", f"{API}/api/MapServer?searchText=gletscher&lang=de")
    except RuntimeError:
        return None
    ids = [l.get("layerBodId") or l.get("idBod") or l.get("id") for l in meta.get("layers", [])]
    for layer in [i for i in ids if i]:
        try:
            if identify(layer, 2646500, 1145600) and not identify(layer, 2600000, 1200000):
                print("Gletscher-Layer:", layer)
                return layer
        except RuntimeError:
            continue
    return None


def identify(layer, e, n):
    params = {"geometry": f"{round(e)},{round(n)}", "geometryType": "esriGeometryPoint", "sr": 2056,
              "layers": "all:" + layer, "tolerance": 0, "returnGeometry": "false",
              "mapExtent": f"{round(e) - 50},{round(n) - 50},{round(e) + 50},{round(n) + 50}", "imageDisplay": "100,100,96"}
    data = cached_json(f"id_{layer}_{round(e)}_{round(n)}.json", f"{API}/api/MapServer/identify?" + urllib.parse.urlencode(params))
    return len(data.get("results", [])) > 0


# ---------------------------------------------------------------- Ableitungen
def technik(mdiff):
    """SAC-Skala → Stufe 1–4 der App: L → 1, WS → 2, ZS → 3, ab S → 4."""
    return 1 if mdiff <= 2 else 2 if mdiff <= 5 else 3 if mdiff <= 8 else 4


def kondition(hm):
    return 1 if hm < 850 else 2 if hm < 1200 else 3 if hm < 1600 else 4


def dauer(hm, km):
    """Faustformel (angelehnt an DIN 33466, Werte für Skitouren):
    Aufstieg 350 Hm/h und 4 km/h; die größere Zeit plus die Hälfte der kleineren.
    Abfahrt pauschal ein Viertel der Aufstiegszeit. Auf halbe Stunden gerundet."""
    t_v, t_h = hm / 350, km / 4
    auf = max(t_v, t_h) + min(t_v, t_h) / 2
    return round((auf * 1.25) * 2) / 2


def main_aspects(samples):
    for limit in (30, 20, 0):
        dirs = [d for s, d in samples if s >= limit]
        if len(dirs) >= 3:
            break
    count = Counter(dirs)
    total = sum(count.values())
    main = [d for d, c in count.most_common() if c / total >= 0.2][:3]
    return sorted(main or [count.most_common(1)[0][0]], key=DIRS.index)


def slug(text):
    t = text.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("à", "a"), ("á", "a"), ("è", "e"), ("é", "e"), ("ß", "ss")):
        t = t.replace(a, b)
    return "-".join("".join(c if c.isalnum() else " " for c in t).split())


# ---------------------------------------------------------------- Hauptteil
def build_tour(comp, segments, glayer):
    p = comp["properties"]
    line = chain([int(s) for s in p["segments"].split(",")], segments)
    prof = profile(p["id"], line)
    if prof[0]["h"] > prof[-1]["h"]:  # Start soll unten liegen
        prof = prof[::-1]
        top = prof[0]["d"]
        for q in prof:
            q["d"] = top - q["d"]
    start, summit = prof[0], max(prof, key=lambda q: q["h"])
    hm = round(summit["h"] - start["h"])
    km = length(line) / 1000

    # Steilheit/Exposition: die 15 entlang der Spur steilsten Stellen + Gipfelbereich
    steep = sorted(range(1, len(prof)), key=lambda i: -(prof[i]["h"] - prof[i - 1]["h"]) / max(prof[i]["d"] - prof[i - 1]["d"], 1))[:15]
    upper = [i for i in range(len(prof)) if prof[i]["h"] >= start["h"] + 0.6 * hm][::8]
    # Gipfelbereich (60 m um den Gipfelpunkt) auslassen: dort meist Fußaufstieg über Fels
    near_top = lambda q: math.hypot(q["e"] - summit["e"], q["n"] - summit["n"]) < 60
    idx = [i for i in sorted(set(steep + upper)) if not near_top(prof[i])]
    samples = [terrain(prof[i]["e"], prof[i]["n"], prof[i]["h"]) for i in idx]
    max_slope = round(max(s for s, _ in samples))

    if glayer:
        pts = [prof[i] for i in range(0, len(prof), 25)] + [summit]
        gletscher = any(identify(glayer, q["e"], q["n"]) for q in pts)
        g_note = f"Gletscher-Layer von geo.admin ({glayer}), {len(pts)} Punkte entlang der Route geprüft"
    else:
        gletscher = summit["h"] >= GLACIER_FALLBACK_M
        g_note = f"Ersatzregel (Gletscher-Layer nicht abrufbar): Gipfel ab {GLACIER_FALLBACK_M} m gilt als Gletschertour"

    s_lat, s_lon = lv95_to_wgs84(start["e"], start["n"])
    g_lat, g_lon = lv95_to_wgs84(summit["e"], summit["n"])
    mdiff = int(p["mdiff"])
    abfahrt = "gletscher" if gletscher else "steil" if max_slope >= 38 else None
    return {
        "id": None,
        "name": p["stop"],
        "land": "CH",
        "region": "Schweizer Alpen",
        "gebiet": "Schweizer Alpen",
        "ausgangspunkt": {"name": p["start"], "hoehe": round(start["h"]), "koordinaten": {"lat": s_lat, "lon": s_lon}},
        "gipfelhoehe": round(summit["h"]),
        "hoehenmeter": hm,
        "dauerStunden": dauer(hm, km),
        "tage": 1,
        "konditionelleSchwierigkeit": kondition(hm),
        "technischeSchwierigkeit": technik(mdiff),
        "sacSkala": SAC.get(mdiff, str(mdiff)),
        "maxHangneigung": max_slope,
        "exposition": main_aspects(samples),
        "abfahrtscharakter": abfahrt,
        "frequentierung": None,
        "gletscher": gletscher,
        "streckeKm": round(km, 1),
        "koordinaten": {"lat": g_lat, "lon": g_lon},
        "lawinenregion": None,
        "beschreibung": f"{p['name']}. Route von {p['start']} auf {p['stop']}, SAC-Skitourenskala {SAC.get(mdiff, mdiff)}. "
                        "Routenverlauf aus den Skirouten von swisstopo und SAC; Höhen, Steilheit und Exposition aus dem Höhenmodell von swisstopo berechnet. "
                        "Vor der Tour aktuelle Verhältnisse und Fachliteratur prüfen.",
        "datenstatus": {
            "verifiziert": True,
            "art": "Offene Daten",
            "hinweis": "Route und Schwierigkeit aus den Skirouten von swisstopo/SAC. Höhenwerte, Steilheit und Exposition aus dem Höhenmodell von swisstopo berechnet, Dauer nach Faustformel geschätzt. Andrang und Abfahrtscharakter sind in der Quelle nicht enthalten.",
            "erstellt": TODAY,
            "quelle": {
                "name": "Skirouten der Schweiz (swisstopo in Zusammenarbeit mit dem SAC), über skitourenguru/Routes",
                "lizenz": "Open Geo Data (OGD) swisstopo – Quellenangabe Pflicht, kommerzielle Nutzung mit Erlaubnis",
                "url": "https://github.com/skitourenguru/Routes/tree/" + COMMIT + "/Switzerland",
                "routeId": p["id"],
                "sacId": p["sacid"],
                "hoehenmodell": "swisstopo, Dienste profile.json und height (api3.geo.admin.ch)",
            },
            "felder": {
                "name, ausgangspunkt.name, sacSkala, technischeSchwierigkeit": "Quelle (Routendaten); technische Stufe aus SAC-Skala abgeleitet",
                "hoehenmeter, gipfelhoehe, ausgangspunkt.hoehe": "berechnet aus Höhenprofil",
                "maxHangneigung, exposition": "berechnet aus dem Höhenmodell an Stichprobenpunkten entlang der Spur (vier Nachbarpunkte je 20 m, ohne Gipfelbereich 60 m)",
                "dauerStunden, konditionelleSchwierigkeit": "Faustformel aus Höhenmetern und Strecke",
                "gletscher": g_note,
                "abfahrtscharakter": "nur gesetzt bei Gletscher oder ab 38° Steilheit, sonst keine Angabe",
                "frequentierung": "keine Angabe in der Quelle",
                "koordinaten": "aus LV95 umgerechnet (Näherungsformel swisstopo)",
            },
        },
    }


def main():
    comps = cached_json("Switzerland_Compositions.geojson", RAW + "Switzerland_Compositions.geojson")["features"]
    segs = cached_json("Switzerland_Segments.geojson", RAW + "Switzerland_Segments.geojson")["features"]
    segments = {f["properties"]["id"]: f["geometry"]["coordinates"] for f in segs if f.get("geometry")}
    by_id = {c["properties"]["id"]: c for c in comps}
    glayer = glacier_layer()
    if not glayer:
        print(f"Hinweis: kein Gletscher-Layer gefunden, Ersatzregel ab {GLACIER_FALLBACK_M} m wird verwendet.")

    with open(TOURS, encoding="utf-8") as f:
        tours = json.load(f)
    replaced = {v for v in SELECTION.values() if v}
    keep = [t for t in tours if t["id"] not in replaced and t.get("datenstatus", {}).get("art") != "Offene Daten"]

    new, names = [], Counter(by_id[r]["properties"]["stop"] for r in SELECTION)
    for i, (route_id, app_id) in enumerate(SELECTION.items(), 1):
        comp = by_id[route_id]
        print(f"[{i}/{len(SELECTION)}] {comp['properties']['stop']} ({comp['properties']['start']})", flush=True)
        tour = build_tour(comp, segments, glayer)
        if names[tour["name"]] > 1:
            tour["name"] = f"{tour['name']} (von {comp['properties']['start']})"
        tour["id"] = app_id or "ch-" + slug(comp["properties"]["stop"])
        new.append(tour)

    ids = [t["id"] for t in keep + new]
    assert len(ids) == len(set(ids)), "doppelte Tour-IDs"

    # Lawinenwarnregion wie in assign_regions.py
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import assign_regions as ar
    features = [("CH", f) for f in ar.load_geojson("CH")["features"]
                if f["properties"].get("end_date") is None and f.get("geometry")]
    for t in new:
        hit = next((f for _, f in features if ar.point_in_geometry(t["koordinaten"]["lon"], t["koordinaten"]["lat"], f["geometry"])), None)
        t["lawinenregion"] = {"id": hit["properties"]["id"], "warndienst": "CH"} if hit else None
        if hit:
            t["region"] = "SLF-Warnregion " + hit["properties"]["id"]

    with open(TOURS, "w", encoding="utf-8") as f:
        json.dump(keep + new, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"\nFertig: {len(new)} belegte Schweizer Touren, {len(keep)} Beispieltouren behalten.")
    for t in new:
        print(f"  {t['id']:28s} {t['hoehenmeter']:5d} Hm  {t['maxHangneigung']:2d}°  {','.join(t['exposition']):10s} "
              f"{t['sacSkala']:4s} Gletscher={'ja ' if t['gletscher'] else 'nein'} Region={(t['lawinenregion'] or {}).get('id')}")


if __name__ == "__main__":
    main()
