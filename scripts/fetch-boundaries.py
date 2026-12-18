#!/usr/bin/env python3
"""
함양군 행정경계 및 11개 읍·면 경계, 주요 랜드마크 좌표를
통계청 SGIS 행정동 경계(vuski/admdongkor) + Nominatim/Overture에서 받아 굳힌다.

실행:
  /tmp/duckdb-venv/bin/python scripts/fetch-boundaries.py
"""
from __future__ import annotations

import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent
ADMDONG_URL = (
    "https://raw.githubusercontent.com/vuski/admdongkor/master/"
    "ver20261001/HangJeongDong_ver20261001.geojson"
)
UA = "hamyanginside/1.0 (https://hamyanginside.minary.studio)"

EUP_MYEON = [
    "함양읍",
    "마천면",
    "휴천면",
    "유림면",
    "수동면",
    "지곡면",
    "안의면",
    "서하면",
    "서상면",
    "백전면",
    "병곡면",
]

LANDMARK_QUERIES = [
    ("상림공원", "상림공원 함양군"),
    ("함양군청", "함양군청"),
    ("남계서원", "남계서원 함양군"),
    ("개평한옥마을", "개평한옥마을 함양군"),
    ("대봉산 휴양밸리", "함양대봉산휴양밸리"),
    ("지리산 백무동", "백무동 함양군"),
    ("거연정·화림동계곡", "거연정 함양군"),
    ("함양시외버스터미널", "함양시외버스터미널"),
]


def fetch_json(url: str) -> object:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def ring_area_lnglat(ring: list[list[float]]) -> float:
    a = 0.0
    for i in range(len(ring)):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[(i + 1) % len(ring)][0], ring[(i + 1) % len(ring)][1]
        a += x1 * y2 - x2 * y1
    return abs(a * 0.5)


def outer_ring_latlng(geom_json: str) -> list[list[float]]:
    g = json.loads(geom_json)
    gtype = g["type"]
    if gtype == "Polygon":
        coords = g["coordinates"][0]
    elif gtype == "MultiPolygon":
        coords = max((p[0] for p in g["coordinates"]), key=ring_area_lnglat)
    else:
        raise ValueError(f"Unsupported geometry type: {gtype}")

    pts = [[round(float(lat), 6), round(float(lng), 6)] for lng, lat in coords]
    if len(pts) >= 2 and pts[0] == pts[-1]:
        pts.pop()
    return pts


def main() -> None:
    print("1. SGIS HangJeongDong_ver20261001.geojson 다운로드 중...")
    fc = fetch_json(ADMDONG_URL)
    assert isinstance(fc, dict)
    features = [
        f
        for f in fc["features"]
        if str(f.get("properties", {}).get("sgg", "")) == "48870"
    ]
    print(f"  함양군(48870) 피처 {len(features)}개 발견")
    if len(features) != 11:
        raise RuntimeError(f"11개 읍·면이 아닙니다: {len(features)}")

    con = duckdb.connect()
    con.execute("INSTALL spatial; LOAD spatial; SET geometry_always_xy=true;")

    dong_rings: dict[str, list[list[float]]] = {}
    adm_codes: list[str] = []
    geom_sql_parts: list[str] = []

    for f in features:
        props = f["properties"]
        short_name = str(props["adm_nm"]).split()[-1]
        adm_codes.append(f"{short_name} {props.get('adm_cd2', '')}")
        g_str = json.dumps(f["geometry"])
        simp_json = con.execute(
            "SELECT ST_AsGeoJSON(ST_SimplifyPreserveTopology(ST_GeomFromGeoJSON(?), 0.0004))",
            [g_str],
        ).fetchone()[0]
        dong_rings[short_name] = outer_ring_latlng(simp_json)
        geom_sql_parts.append(f"SELECT ST_GeomFromGeoJSON('{g_str}') AS g")

    missing = [n for n in EUP_MYEON if n not in dong_rings]
    if missing:
        raise RuntimeError(f"누락된 읍·면: {missing}")

    # Union all 11 eup-myeon polygons to produce a topologically consistent county ring
    union_sql = " UNION ALL ".join(geom_sql_parts)
    county_json = con.execute(
        f"""
        WITH all_dongs AS ({union_sql}),
        u AS (SELECT ST_Union_Agg(g) AS ug FROM all_dongs)
        SELECT ST_AsGeoJSON(ST_SimplifyPreserveTopology(ug, 0.0004)) FROM u
        """
    ).fetchone()[0]
    county_ring = outer_ring_latlng(county_json)

    lats = [p[0] for p in county_ring]
    lngs = [p[1] for p in county_ring]
    bbox = {
        "minLat": round(min(lats), 6),
        "maxLat": round(max(lats), 6),
        "minLng": round(min(lngs), 6),
        "maxLng": round(max(lngs), 6),
    }

    (ROOT / "src/lib/hamyang-boundary.ts").write_text(
        f"""/**
 * 함양군 행정경계 (통계청 SGIS 행정동 경계 ver20261001 · 11개 읍·면 통합)
 * 데이터: 통계청 SGIS (공공누리 제1유형 · vuski/admdongkor)
 *
 * 경계는 거의 바뀌지 않으므로 런타임 API 호출 대신 저장소에 번들한다.
 * 좌표는 카카오맵/geo.ts 순서에 맞춰 [위도, 경도] 이며, 닫는 점은 제외했다.
 */

export const HAMYANG_BOUNDARY: [number, number][] = [
{chr(10).join(f"  [{la}, {ln}]," for la, ln in county_ring)}
];

/** 경계 기준 실제 bbox */
export const HAMYANG_BBOX = {{
  minLat: {bbox['minLat']},
  maxLat: {bbox['maxLat']},
  minLng: {bbox['minLng']},
  maxLng: {bbox['maxLng']},
}} as const;
""",
        encoding="utf-8",
    )
    print(f"✓ src/lib/hamyang-boundary.ts ({len(county_ring)}점, bbox={bbox})")

    dong_lines = []
    for n in EUP_MYEON:
        coords_str = ",".join(f"[{la},{ln}]" for la, ln in dong_rings[n])
        dong_lines.append(f'  "{n}": [{coords_str}],')
        print(f"  ✓ {n}: {len(dong_rings[n])}점")

    (ROOT / "src/lib/dong-boundaries.ts").write_text(
        f"""/**
 * 함양군 1읍 10면 행정경계 (통계청 SGIS ver20261001 · vuski/admdongkor)
 * 행정동코드: {" · ".join(adm_codes)}
 *
 * 좌표는 카카오맵/geo.ts 순서에 맞춘 [위도, 경도] 이며 닫는 점은 제외했다.
 * 키는 population.ts 의 DONG_POPULATION 이름과 일치해야 한다.
 */

export const DONG_BOUNDARIES: Record<string, [number, number][]> = {{
{chr(10).join(dong_lines)}
}};

export interface LatLngBox {{
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}}

/**
 * 읍·면별 경계 bbox.
 * 면적이 크게 달라(마천면 107.52km² vs 유림면 29.54km²) 경계에 맞춰 확대하기 위한 값이다.
 */
export const DONG_BBOX: Record<string, LatLngBox> = Object.fromEntries(
  Object.entries(DONG_BOUNDARIES).map(([name, ring]) => {{
    const lats = ring.map(([la]) => la);
    const lngs = ring.map(([, ln]) => ln);
    return [
      name,
      {{
        minLat: Math.min(...lats),
        maxLat: Math.max(...lats),
        minLng: Math.min(...lngs),
        maxLng: Math.max(...lngs),
      }},
    ];
  }}),
);
""",
        encoding="utf-8",
    )
    print("✓ src/lib/dong-boundaries.ts (11개 읍·면 완료)")

    print("\n2. 주요 랜드마크 좌표 검증 (Nominatim)...")
    for label, q in LANDMARK_QUERIES:
        time.sleep(1.15)
        url = (
            "https://nominatim.openstreetmap.org/search?q="
            + urllib.parse.quote(q)
            + "&format=jsonv2&limit=3"
        )
        try:
            res = fetch_json(url)
            hit = next(
                (
                    x
                    for x in res
                    if bbox["minLat"] <= float(x["lat"]) <= bbox["maxLat"]
                    and bbox["minLng"] <= float(x["lon"]) <= bbox["maxLng"]
                ),
                res[0] if res else None,
            )
            if hit:
                print(
                    f"  LANDMARK {label}: lat={round(float(hit['lat']), 6)}, "
                    f"lng={round(float(hit['lon']), 6)} ({hit.get('display_name', '')})"
                )
            else:
                print(f"  LANDMARK {label}: NOT FOUND in Nominatim")
        except Exception as exc:
            print(f"  LANDMARK {label}: ERROR {exc}")


if __name__ == "__main__":
    main()
