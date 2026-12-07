"""
import_oeav.py – belegte österreichische Skitouren in data/tours.json übernehmen
===============================================================================

Gegenstück zu tools/import_swisstopo.py für Österreich.

Datenquelle
  Skitourenrouten Österreich, Südtirol, Bayern von Österreichischem Alpenverein
  (ÖAV), Deutschem Alpenverein (DAV) und Alpenverein Südtirol (AVS), über das
  Repository skitourenguru/Routes (fester Versionsstand, siehe COMMIT).
  Lizenz laut Datensatz: CC BY-ND 4.0. Die Nutzung abgeleiteter Daten in dieser
  App beruht auf der Angabe des Projektautors, über die Rechte zu verfügen
  (siehe docs/04_Datenmodell.md, Kapitel 4.8).

Ablauf
  1. Routen laden, Teilstücke zur Linie verketten (wie bei der Schweiz).
  2. Landeskoordinaten (EPSG:31287, MGI/Austria Lambert) in GPS-Koordinaten
     umrechnen (eigene Umrechnung, geprüft: Abweichung ca. 1 m).
  3. Nur Routen, deren Startpunkt in einer österreichischen Lawinenwarnregion
     liegt (der Datensatz enthält auch Südtirol und Bayern).
  4. Höhen aus dem europäischen Höhenmodell EU-DEM (25 m) über den freien
     Dienst OpenTopoData (höchstens 100 Punkte je Anfrage, 1 Anfrage/Sekunde).
  5. Daraus Höhenmeter, Steilheit, Exposition, Dauer – gleiche Regeln wie Schweiz.

Ausführen (Rechner mit Internet, nur Python 3):
  python3 tools/import_oeav.py
"""

import hashlib
import json
import math
import os
import sys
import time
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_swisstopo as ch  # gemeinsame Hilfsfunktionen  # noqa: E402
import assign_regions as ar  # noqa: E402

COMMIT = ch.COMMIT
RAW = "https://raw.githubusercontent.com/skitourenguru/Routes/" + COMMIT + "/Austria/"
DEM = "https://api.opentopodata.org/v1/eudem25m"
TARGET = {1: 10, 2: 16, 3: 9, 4: 5}  # Anzahl je technischer Stufe (40 Touren)
REPLACE = {3788: "glungezer"}        # ersetzt die Beispieltour Glungezer
AT_PROVIDERS = ["AT-02", "AT-03", "AT-04", "AT-05", "AT-06", "AT-07", "AT-08"]
ATTRIBUTION = "© ÖAV, DAV, AVS – Ski Touring Routes for Austria, Germany and South Tyrol, CC BY-ND 4.0"

# Kandidaten in Prioritätsreihenfolge (abwechselnd aus allen Gebieten und Stufen)
CANDIDATES = [3788, 4548, 842, 550, 3704, 481, 466, 901, 6528, 75, 569, 649, 5220, 533, 732, 441, 13, 5436, 1001, 71, 623, 651, 4417, 544, 727, 3925, 458, 6836, 10, 626, 3430, 6546, 7209, 449, 416, 4560, 3658, 3848, 3739, 3927, 3794, 5006, 570, 650, 5221, 534, 737, 483, 41, 5437, 72, 624, 721, 4418, 638, 798, 7069, 517, 78, 4534, 3497, 3828, 5010, 4561, 3728, 6763, 5501, 7113, 3835, 5014, 625, 720, 5223, 535, 873, 490, 528, 82, 4528, 790, 4419, 771, 4200, 7070, 3767, 80, 3621, 6668, 5024, 6874, 7159, 7120, 3836, 5017, 628, 789, 5224, 542, 4201, 511, 3769, 83, 4530, 797, 4421, 3846, 7535, 7115, 3770, 81, 3627, 5081, 7094, 7147, 3888, 5018, 629, 804, 6723, 543, 4241, 667, 3783, 84, 4531, 807, 5212, 3850, 7536, 7119, 3781, 91, 3639, 5130, 7130, 7208, 3904, 5027, 4532, 808, 545, 4594, 886, 3789, 86, 4536, 814, 5230, 3876, 7537, 7279, 3782, 99, 5131]


def mgi_lambert_to_wgs84(x, y):
    """EPSG:31287 (MGI / Austria Lambert) → WGS84 (lat, lon). Lambert-Kegelprojektion
    auf dem Bessel-Ellipsoid, danach 7-Parameter-Helmert-Transformation (Datum MGI → WGS84)."""
    a, f = 6377397.155, 1 / 299.1528128
    e = math.sqrt(2 * f - f * f)
    p1, p2, p0, l0 = map(math.radians, (49.0, 46.0, 47.5, 13 + 1 / 3))
    x0 = y0 = 400000.0
    m = lambda p: math.cos(p) / math.sqrt(1 - (e * math.sin(p)) ** 2)
    t = lambda p: math.tan(math.pi / 4 - p / 2) / ((1 - e * math.sin(p)) / (1 + e * math.sin(p))) ** (e / 2)
    n = (math.log(m(p1)) - math.log(m(p2))) / (math.log(t(p1)) - math.log(t(p2)))
    F = m(p1) / (n * t(p1) ** n)
    r0 = a * F * t(p0) ** n
    dx, dy = x - x0, r0 - (y - y0)
    r = math.copysign(math.hypot(dx, dy), n)
    tt = (r / (a * F)) ** (1 / n)
    theta = math.atan2(dx, dy)
    lon = theta / n + l0
    lat = math.pi / 2 - 2 * math.atan(tt)
    for _ in range(10):
        lat = math.pi / 2 - 2 * math.atan(tt * ((1 - e * math.sin(lat)) / (1 + e * math.sin(lat))) ** (e / 2))
    # geozentrisch (Bessel, Höhe 0)
    N = a / math.sqrt(1 - (e * math.sin(lat)) ** 2)
    X, Y, Z = N * math.cos(lat) * math.cos(lon), N * math.cos(lat) * math.sin(lon), N * (1 - e * e) * math.sin(lat)
    # Helmert MGI → WGS84 (EPSG:1618, Positionsvektor-Konvention)
    tx, ty, tz, rx, ry, rz, s = 577.326, 90.129, 463.919, 5.137, 1.474, 5.297, 2.4232
    rx, ry, rz = (math.radians(v / 3600) for v in (rx, ry, rz))
    k = 1 + s * 1e-6
    X2 = tx + k * (X - rz * Y + ry * Z)
    Y2 = ty + k * (rz * X + Y - rx * Z)
    Z2 = tz + k * (-ry * X + rx * Y + Z)
    a2, f2 = 6378137.0, 1 / 298.257223563
    e2 = 2 * f2 - f2 * f2
    lon2 = math.atan2(Y2, X2)
    pp = math.hypot(X2, Y2)
    lat2 = math.atan2(Z2, pp * (1 - e2))
    for _ in range(10):
        N2 = a2 / math.sqrt(1 - e2 * math.sin(lat2) ** 2)
        lat2 = math.atan2(Z2 + e2 * N2 * math.sin(lat2), pp)
    return round(math.degrees(lat2), 5), round(math.degrees(lon2), 5)



def heights(points):
    """Höhen (m) für eine Liste von (lat, lon), in Paketen zu 100 Punkten."""
    out = []
    for i in range(0, len(points), 100):
        chunk = points[i:i + 100]
        q = "|".join(f"{la:.5f},{lo:.5f}" for la, lo in chunk)
        name = "dem_" + hashlib.sha1(q.encode()).hexdigest()[:16] + ".json"
        data = ch.cached_json(name, DEM + "?locations=" + urllib.parse.quote(q, safe=",|"))
        if name not in _seen:
            _seen.add(name)
            time.sleep(1.1)  # Fair-Use-Grenze des Dienstes
        out += [r.get("elevation") for r in data["results"]]
    return out


_seen = set()


def resample(line, n):
    d = [0.0]
    for a, b in zip(line, line[1:]):
        d.append(d[-1] + ch.dist(a, b))
    out, j = [], 0
    for k in range(n):
        t = d[-1] * k / (n - 1)
        while j < len(d) - 2 and d[j + 1] < t:
            j += 1
        f = (t - d[j]) / ((d[j + 1] - d[j]) or 1e-9)
        out.append((line[j][0] + f * (line[j + 1][0] - line[j][0]), line[j][1] + f * (line[j + 1][1] - line[j][1]), t))
    return out


def build(p, segments, region):
    line = ch.chain([int(s) for s in str(p["segments"]).split(",")], segments)
    pts = resample(line, 150)
    hs = heights([mgi_lambert_to_wgs84(x, y) for x, y, _ in pts])
    prof = [{"e": x, "n": y, "d": d, "h": h} for (x, y, d), h in zip(pts, hs) if h is not None]
    if len(prof) < 20:
        raise RuntimeError("zu wenige Höhenwerte")
    if prof[0]["h"] > prof[-1]["h"]:
        prof = prof[::-1]
    start, summit = prof[0], max(prof, key=lambda q: q["h"])
    hm = round(summit["h"] - start["h"])
    km = ch.length(line) / 1000

    # Steilheit/Exposition: zentrale Differenzen mit 25 m (Rasterweite des EU-DEM),
    # an den steilsten Stellen der Spur und im oberen Teil, ohne Gipfelbereich (60 m)
    steep = sorted(range(1, len(prof)), key=lambda i: -(prof[i]["h"] - prof[i - 1]["h"]) / max(prof[i]["d"] - prof[i - 1]["d"], 1))[:15]
    upper = [i for i in range(len(prof)) if prof[i]["h"] >= start["h"] + 0.6 * hm][::6]
    idx = [i for i in sorted(set(steep + upper)) if math.hypot(prof[i]["e"] - summit["e"], prof[i]["n"] - summit["n"]) >= 60]
    step = 25.0
    nb = [(prof[i]["e"] + dx, prof[i]["n"] + dy) for i in idx for dx, dy in ((step, 0), (-step, 0), (0, step), (0, -step))]
    nh = heights([mgi_lambert_to_wgs84(x, y) for x, y in nb])
    samples = []
    for k in range(len(idx)):
        e1, e2, n1, n2 = nh[4 * k:4 * k + 4]
        if None in (e1, e2, n1, n2):
            continue
        dzdx, dzdy = (e1 - e2) / (2 * step), (n1 - n2) / (2 * step)
        slope = math.degrees(math.atan(math.hypot(dzdx, dzdy)))
        bearing = (math.degrees(math.atan2(-dzdx, -dzdy)) + 360) % 360
        samples.append((slope, ch.DIRS[int((bearing + 22.5) // 45) % 8]))
    max_slope = round(max(s for s, _ in samples)) if samples else None

    mdiff = int(p["mdiff"])
    gletscher = summit["h"] >= ch.GLACIER_FALLBACK_M
    s_lat, s_lon = mgi_lambert_to_wgs84(start["e"], start["n"])
    g_lat, g_lon = mgi_lambert_to_wgs84(summit["e"], summit["n"])
    return {
        "id": REPLACE.get(p["id"]) or "at-" + ch.slug(p["stop"]),
        "name": p["stop"],
        "land": "AT",
        "region": "Lawinenwarnregion " + region["id"],
        "gebiet": "Österreichische Alpen",
        "ausgangspunkt": {"name": p["start"], "hoehe": round(start["h"]), "koordinaten": {"lat": s_lat, "lon": s_lon}},
        "gipfelhoehe": round(summit["h"]),
        "hoehenmeter": hm,
        "dauerStunden": ch.dauer(hm, km),
        "tage": 1,
        "konditionelleSchwierigkeit": ch.kondition(hm),
        "technischeSchwierigkeit": ch.technik(mdiff),
        "sacSkala": ch.SAC.get(mdiff, str(mdiff)),
        "maxHangneigung": max_slope,
        "exposition": ch.main_aspects(samples) if samples else [],
        "abfahrtscharakter": "gletscher" if gletscher else "steil" if (max_slope or 0) >= 38 else None,
        "frequentierung": None,
        "gletscher": gletscher,
        "streckeKm": round(km, 1),
        "koordinaten": {"lat": g_lat, "lon": g_lon},
        "lawinenregion": {"id": region["id"], "warndienst": region["warndienst"]},
        "beschreibung": f"Route von {p['start']} auf {p['stop']}, Schwierigkeit {ch.SAC.get(mdiff, mdiff)} (SAC-Skala). "
                        "Routenverlauf aus den Skitourenrouten von ÖAV, DAV und AVS; Höhen, Steilheit und Exposition aus dem europäischen Höhenmodell EU-DEM berechnet. "
                        "Vor der Tour aktuelle Verhältnisse und Fachliteratur prüfen.",
        "datenstatus": {
            "verifiziert": True,
            "art": "Offene Daten",
            "hinweis": "Route und Schwierigkeit aus den Skitourenrouten von ÖAV, DAV und AVS. Höhenwerte, Steilheit und Exposition aus dem Höhenmodell EU-DEM (25 m) berechnet, Dauer nach Faustformel geschätzt. Andrang und Abfahrtscharakter sind in der Quelle nicht enthalten.",
            "erstellt": ch.TODAY,
            "quelle": {
                "name": "Skitourenrouten Österreich (ÖAV, DAV, AVS), über skitourenguru/Routes",
                "lizenz": "CC BY-ND 4.0; Nutzung abgeleiteter Daten mit Rechten des ÖAV laut Projektautor",
                "attribution": ATTRIBUTION,
                "url": "https://github.com/skitourenguru/Routes/tree/" + COMMIT + "/Austria",
                "routeId": p["id"],
                "sacId": None,
                "hoehenmodell": "EU-DEM v1.1 (Copernicus), 25 m, über api.opentopodata.org",
            },
            "felder": {
                "name, ausgangspunkt.name, sacSkala, technischeSchwierigkeit": "Quelle (Routendaten, Feld mdiff); technische Stufe aus der Skala abgeleitet",
                "hoehenmeter, gipfelhoehe, ausgangspunkt.hoehe": "berechnet aus Höhenprofil (150 Punkte, EU-DEM)",
                "maxHangneigung, exposition": "berechnet aus EU-DEM an Stichprobenpunkten entlang der Spur (vier Nachbarpunkte je 25 m, ohne Gipfelbereich 60 m)",
                "dauerStunden, konditionelleSchwierigkeit": "Faustformel aus Höhenmetern und Strecke",
                "gletscher": f"Ersatzregel: Gipfel ab {ch.GLACIER_FALLBACK_M} m gilt als Gletschertour",
                "abfahrtscharakter": "nur gesetzt bei Gletscher oder ab 38° Steilheit, sonst keine Angabe",
                "frequentierung": "keine Angabe in der Quelle",
                "koordinaten": "aus EPSG:31287 umgerechnet (Lambert-Projektion, Datum MGI → WGS84)",
            },
        },
    }


def main():
    comps = {c["properties"]["id"]: c["properties"] for c in ch.cached_json("Austria_Compositions.geojson", RAW + "Austria_Compositions.geojson")["features"]}
    segs = ch.cached_json("Austria_Segments.geojson", RAW + "Austria_Segments.geojson")["features"]
    segments = {f["properties"]["id"]: f["geometry"]["coordinates"] for f in segs if f.get("geometry")}
    regions = [(pr, f) for pr in AT_PROVIDERS for f in ar.load_geojson(pr)["features"]
               if f["properties"].get("end_date") is None and f.get("geometry")]

    with open(ch.TOURS, encoding="utf-8") as f:
        tours = json.load(f)
    is_at_source = lambda t: t.get("land") == "AT" and t.get("datenstatus", {}).get("art") == "Offene Daten"
    keep = [t for t in tours if not is_at_source(t) and t["id"] not in REPLACE.values()]

    done, count, used = [], {1: 0, 2: 0, 3: 0, 4: 0}, {t["id"] for t in keep}
    for rid in CANDIDATES:
        if all(count[b] >= TARGET[b] for b in TARGET):
            break
        p = comps.get(rid)
        if not p:
            continue
        band = ch.technik(int(p["mdiff"]))
        if count[band] >= TARGET[band]:
            continue
        first = segments[int(str(p["segments"]).split(",")[0])][0]
        lat, lon = mgi_lambert_to_wgs84(first[0], first[1])
        hit = next(((pr, f) for pr, f in regions if ar.point_in_geometry(lon, lat, f["geometry"])), None)
        if not hit:
            continue  # Start nicht in Österreich (Südtirol oder Bayern)
        print(f"[{len(done) + 1}] {p['stop']} ({p['start']})", flush=True)
        try:
            tour = build(p, segments, {"id": hit[1]["properties"]["id"], "warndienst": hit[0]})
        except RuntimeError as e:
            print("   übersprungen:", e)
            continue
        if tour["maxHangneigung"] is None or tour["hoehenmeter"] < 200:
            print("   übersprungen: Höhenwerte unvollständig")
            continue
        if tour["id"] in used:
            tour["id"] += "-" + ch.slug(p["start"])
        used.add(tour["id"])
        done.append(tour)
        count[band] += 1

    with open(ch.TOURS, "w", encoding="utf-8") as f:
        json.dump(keep + done, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"\nFertig: {len(done)} belegte österreichische Touren.")
    for t in done:
        print(f"  {t['id']:30s} {t['hoehenmeter']:5d} Hm  {t['maxHangneigung']:2d}°  {','.join(t['exposition']):10s} "
              f"{t['sacSkala']:4s} Gipfel {t['gipfelhoehe']} m  Region={t['lawinenregion']['id']}")


if __name__ == "__main__":
    main()
