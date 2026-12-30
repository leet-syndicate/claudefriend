"""Builds src/features/weather/map/world.json: country shapes from Natural Earth (public domain)
and every place with more than 500 people from GeoNames (CC BY 4.0).

Usage: python scripts/build-map.py <ne_50m_admin_0_countries.geojson> <cities500.zip> <out.json>
"""
import io
import json
import sys
import zipfile


def ring(points):
    out = []
    for lon, lat in points:
        # Equirectangular: x = lon + 180, y = 90 - lat.
        p = f"{round(lon + 180, 2):g} {round(90 - lat, 2):g}"
        if not out or out[-1] != p:
            out.append(p)
    return "M" + "L".join(out) + "Z" if len(out) > 2 else ""


countries, places, target = sys.argv[1:4]
paths = []
for f in json.load(open(countries, encoding="utf-8"))["features"]:
    if f["properties"].get("ADMIN") == "Antarctica":
        continue
    g = f["geometry"]
    polygons = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    paths.append("".join(ring(r) for polygon in polygons for r in polygon))

found = []
with zipfile.ZipFile(places) as archive, archive.open("cities500.txt") as raw:
    for line in io.TextIOWrapper(raw, encoding="utf-8"):
        f = line.rstrip("\n").split("\t")
        # name, longitude, latitude, country; biggest first so the map labels those first.
        city = [f[1], round(float(f[5]), 2), round(float(f[4]), 2), f[8]]
        people = int(f[14] or 0)
        if people >= 250_000:
            # Spellings in Latin script ("München" for Munich), so search finds them.
            other = {n for n in f[3].split(",") if len(n) > 2 and all(c < "\u0250" for c in n)}
            other.discard(f[1])
            city.append("|".join(sorted(other)))
        found.append((people, city))
found.sort(key=lambda c: -c[0])
cities = [city for _, city in found]

with open(target, "w", encoding="utf-8") as out:
    json.dump({"paths": paths, "cities": cities}, out, ensure_ascii=False, separators=(",", ":"))
