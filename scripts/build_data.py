"""Build data/deck.json and data/maps.json for the presentation.

Usage: build_data.py <aei_claude_ai.csv> <ne_110m_countries.geojson> <skorea-provinces-geo.json> <out_dir>
"""
import json
import math
import sys

import pandas as pd
from shapely.geometry import shape
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

csv_path, world_path, korea_path, out_dir = sys.argv[1:5]

USE = {"use_case_work_pct": "work", "use_case_coursework_pct": "coursework", "use_case_personal_pct": "personal"}
REGIONS = {
    "KR-11": ("Seoul", "서울"), "KR-26": ("Busan", "부산"), "KR-27": ("Daegu", "대구"), "KR-28": ("Incheon", "인천"),
    "KR-29": ("Gwangju", "광주"), "KR-30": ("Daejeon", "대전"), "KR-31": ("Ulsan", "울산"), "KR-41": ("Gyeonggi", "경기"),
    "KR-42": ("Gangwon", "강원"), "KR-43": ("N. Chungcheong", "충북"), "KR-44": ("S. Chungcheong", "충남"),
    "KR-45": ("N. Jeolla", "전북"), "KR-46": ("S. Jeolla", "전남"), "KR-47": ("N. Gyeongsang", "경북"),
    "KR-48": ("S. Gyeongsang", "경남"), "KR-49": ("Jeju", "제주"), "KR-50": ("Sejong", "세종"),
}
KOSTAT_TO_ISO = {"11": "KR-11", "21": "KR-26", "22": "KR-27", "23": "KR-28", "24": "KR-29", "25": "KR-30", "26": "KR-31",
                 "29": "KR-50", "31": "KR-41", "32": "KR-42", "33": "KR-43", "34": "KR-44", "35": "KR-45", "36": "KR-46",
                 "37": "KR-47", "38": "KR-48", "39": "KR-49"}
CAPITAL = ["KR-11", "KR-41", "KR-28"]
SHORT_NAMES = {"KOR": ("Korea", "한국"), "USA": ("United States", "미국"), "AUS": ("Australia", "호주")}

df = pd.read_csv(csv_path)
may = df[df["date_start"] == "2026-05-01"]

overall = may[may["category_name"] == "overall"].pivot(index="geo_id", columns="metric_id", values="value")
use = overall[["usage_per_capita_index", *USE]].rename(columns={"usage_per_capita_index": "index", **USE})
request = may[(may["category_name"] == "request") & (may["hierarchy_level"] == 2) & (may["metric_id"] == "pct")]
topics = request.pivot(index="geo_id", columns="node_name", values="value")

country_ids = may.loc[may["geo_level"] == "country", "geo_id"].unique()
use_c = use.loc[country_ids]
topics_c = topics.loc[country_ids]

X = use_c[["work", "coursework", "personal"]]
silhouette = {}
for k in range(2, 7):
    labels = KMeans(n_clusters=k, n_init=10, random_state=0).fit_predict(X)
    silhouette[k] = round(float(silhouette_score(X, labels)), 3)
groups = use_c.copy()
groups["cluster"] = KMeans(n_clusters=3, n_init=10, random_state=0).fit_predict(X)
profile = groups.groupby("cluster")[["work", "coursework", "personal"]].mean()
groups["type"] = groups["cluster"].map((profile - X.mean()).idxmax(axis=1))

world_topics = topics.loc["GLOBAL"].sort_values(ascending=False)
ranks = topics_c.rank(ascending=False)
regions = use.loc[list(REGIONS), ["work", "coursework", "personal"]].copy()
regions["education"] = topics.loc[list(REGIONS), "Education & Learning"]
regions["research"] = topics.loc[list(REGIONS), "Research & Intelligence"]
capital = regions.index.isin(CAPITAL)


def row(series, keys):
    return {k: round(float(series[k]), 2) for k in keys}


deck = {
    "rows": int(len(df)),
    "nCountries": int(len(country_ids)),
    "nRegions": int(df.loc[df["geo_level"] == "subregion", "geo_id"].nunique()),
    "nMetrics": int(df["metric_id"].nunique()),
    "world": {
        "use": row(use.loc["GLOBAL"], ["work", "coursework", "personal"]),
        "topics": [{"name": name, "pct": round(float(v), 1)} for name, v in world_topics.head(8).items()],
    },
    "countries": {
        iso: {**row(r, ["index", "work", "coursework", "personal"]), "type": r["type"], "top": topics_c.loc[iso].idxmax()}
        for iso, r in groups.iterrows()
    },
    "topTopic": {k: int(v) for k, v in topics_c.idxmax(axis=1).value_counts().items()},
    "types": {
        t: {"n": int((groups["type"] == t).sum()),
            **row(groups[groups["type"] == t][["index", "work", "coursework", "personal"]].mean(), ["index", "work", "coursework", "personal"])}
        for t in ["coursework", "work", "personal"]
    },
    "silhouette": silhouette,
    "korea": {
        **row(use.loc["KOR"], ["index", "work", "coursework", "personal"]),
        "indexRank": int(use_c["index"].rank(ascending=False)["KOR"]),
        "topics": [
            {"name": name, "korea": round(float(topics.loc["KOR", name]), 1), "world": round(float(v), 1),
             "rank": int(ranks.loc["KOR", name])}
            for name, v in world_topics.head(6).items()
        ],
    },
    "regions": {
        iso: {"en": REGIONS[iso][0], "ko": REGIONS[iso][1], "capital": iso in CAPITAL,
              **row(r, ["work", "coursework", "personal", "education", "research"])}
        for iso, r in regions.iterrows()
    },
    "capital": row(regions[capital].mean(), ["work", "coursework", "personal", "education"]),
    "rest": row(regions[~capital].mean(), ["work", "coursework", "personal", "education"]),
}

# --- maps: geometry projected once here, so the page needs no map library ---
A1, A2, A3, A4, M = 1.340264, -0.081106, 0.000893, 0.003796, math.sqrt(3) / 2


def equal_earth(lon, lat):
    t = math.asin(M * math.sin(math.radians(lat)))
    t2, t6 = t * t, t ** 6
    x = math.radians(lon) * math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))
    y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))
    return 500 + x * 184.0, 243 - y * 184.0


def korea_xy(lon, lat):
    return (lon - 124.5) * math.cos(math.radians(36)) * 100, (38.75 - lat) * 100


def path(geom, project, min_area):
    polys = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
    biggest = max(p.area for p in polys)
    d = []
    for p in polys:
        if p.area < min_area and p.area < biggest:
            continue
        pts = [project(x, y) for x, y in p.exterior.coords]
        d.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z")
    return "".join(d)


world = {}
for f in json.load(open(world_path))["features"]:
    p = f["properties"]
    iso = p["ISO_A3_EH"] if p["ISO_A3_EH"] != "-99" else p["ADM0_A3"]
    if iso == "ATA":
        continue
    geom = shape(f["geometry"])
    main = max(geom.geoms, key=lambda g: g.area) if geom.geom_type == "MultiPolygon" else geom
    c = main.representative_point()
    cx, cy = equal_earth(c.x, c.y)
    en, ko = SHORT_NAMES.get(iso, (p["NAME"], p["NAME_KO"]))
    world[iso] = {"d": path(geom, equal_earth, 0.6), "c": [round(cx, 1), round(cy, 1)], "en": en, "ko": ko}

korea = {}
for f in json.load(open(korea_path))["features"]:
    iso = KOSTAT_TO_ISO[f["properties"]["code"]]
    geom = shape(f["geometry"]).simplify(0.004)
    main = max(geom.geoms, key=lambda g: g.area) if geom.geom_type == "MultiPolygon" else geom
    c = main.representative_point()
    cx, cy = korea_xy(c.x, c.y)
    korea[iso] = {"d": path(geom, korea_xy, 0.012), "c": [round(cx, 1), round(cy, 1)]}

deck["unmapped"] = sorted(set(country_ids) - set(world))
json.dump(deck, open(f"{out_dir}/deck.json", "w"), ensure_ascii=False, indent=1)
json.dump({"world": world, "korea": korea}, open(f"{out_dir}/maps.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("unmapped:", deck["unmapped"])
