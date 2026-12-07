"""
assign_regions.py – ordnet jeder Tour ihre offizielle Lawinenwarnregion zu
==========================================================================

Warum?
  Lawinenlageberichte gelten nicht für "Tirol" allgemein, sondern für
  kleine "Mikroregionen" (z. B. AT-07-04-01 = ein Teil der Stubaier Alpen).
  Damit die App den passenden Bericht anzeigen kann, muss sie wissen, in
  welcher Mikroregion der Gipfel einer Tour liegt.

Wie?
  1. Die offiziellen Umrisse aller Mikroregionen werden von der Europäischen
     Lawinenwarndienste-Vereinigung (EAWS) geladen: regions.avalanches.org
  2. Für jeden Gipfel wird geprüft, in welchem Umriss (Polygon) sein
     Koordinatenpunkt liegt ("Punkt-in-Polygon-Test", Ray-Casting-Verfahren).
  3. Das Ergebnis wird in data/tours.json in das Feld "lawinenregion" geschrieben.

Das Skript wird nur einmal bei der Datenpflege ausgeführt, nicht in der App:
  python3 tools/assign_regions.py
"""

import json
import os
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOURS = os.path.join(ROOT, "data", "tours.json")
CACHE = os.path.join(ROOT, "tools", ".cache")

# Warndienste ("Regionen erster Ebene"), in denen die Beispieltouren liegen
PROVIDER_REGIONS = ["AT-07", "AT-05", "DE-BY", "CH", "IT-32-BZ", "IT-23"]
URL = "https://regions.avalanches.org/micro-regions/{}_micro-regions.geojson.json"


def load_geojson(region):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, region + ".geojson")
    if not os.path.exists(path):
        print("lade", URL.format(region))
        urllib.request.urlretrieve(URL.format(region), path)
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def point_in_ring(lon, lat, ring):
    """Ray-Casting: Zähle, wie oft ein waagrechter Strahl vom Punkt aus die
    Randlinie schneidet. Ungerade Anzahl = Punkt liegt innen."""
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def point_in_geometry(lon, lat, geometry):
    polygons = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
    for polygon in polygons:
        outer, holes = polygon[0], polygon[1:]
        if point_in_ring(lon, lat, outer) and not any(point_in_ring(lon, lat, h) for h in holes):
            return True
    return False


def main():
    with open(TOURS, encoding="utf-8") as f:
        tours = json.load(f)

    features = []
    for region in PROVIDER_REGIONS:
        for feat in load_geojson(region)["features"]:
            # nur aktuell gültige Regionen (end_date leer)
            if feat["properties"].get("end_date") is None and feat.get("geometry"):
                features.append((region, feat))

    for tour in tours:
        lat, lon = tour["koordinaten"]["lat"], tour["koordinaten"]["lon"]
        hit = next(((r, f) for r, f in features if point_in_geometry(lon, lat, f["geometry"])), None)
        if hit:
            tour["lawinenregion"] = {"id": hit[1]["properties"]["id"], "warndienst": hit[0]}
        else:
            tour["lawinenregion"] = None
        print(f'{tour["id"]:22s} -> {tour["lawinenregion"]}')

    with open(TOURS, "w", encoding="utf-8") as f:
        json.dump(tours, f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
