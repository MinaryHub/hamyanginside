#!/usr/bin/env python3
"""
함양군 실측 Overture Maps (2026-11-18.0) 도로 · 장소 · 도서관 · 시설 · 정류소 · 제조업 추출기.

실행:
  /tmp/duckdb-venv/bin/python scripts/fetch-overture-hamyang.py
"""
from __future__ import annotations

import json
import math
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent
BOUNDARY_TS = ROOT / "src" / "lib" / "hamyang-boundary.ts"
DONG_TS = ROOT / "src" / "lib" / "dong-boundaries.ts"

OVERTURE_RELEASE = "2026-11-18.0"
S3_BASE = f"s3://overturemaps-us-west-2/release/{OVERTURE_RELEASE}"
UA = "hamyanginside/1.0 (https://hamyanginside.minary.studio)"


def load_county_ring_lnglat() -> list[tuple[float, float]]:
    text = BOUNDARY_TS.read_text(encoding="utf-8")
    body = text.split("HAMYANG_BOUNDARY")[1].split("];")[0]
    pts = re.findall(r"\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]", body)
    ring = [(float(lng), float(lat)) for lat, lng in pts]
    if ring[0] != ring[-1]:
        ring.append(ring[0])
    return ring


def load_dong_rings_latlng() -> dict[str, list[tuple[float, float]]]:
    text = DONG_TS.read_text(encoding="utf-8")
    body = text.split("DONG_BOUNDARIES")[1]
    rings: dict[str, list[tuple[float, float]]] = {}
    for m in re.finditer(r'"([^"]+)":\s*\[((?:\[[-\d.,]+\],?)+)\]', body):
        rings[m.group(1)] = [
            (float(p.group(1)), float(p.group(2)))
            for p in re.finditer(r"\[(-?[\d.]+),(-?[\d.]+)\]", m.group(2))
        ]
    return rings


def point_in_ring(ring_latlng: list[tuple[float, float]], lat: float, lng: float) -> bool:
    inside = False
    n = len(ring_latlng)
    for i in range(n):
        y1, x1 = ring_latlng[i]
        y2, x2 = ring_latlng[(i + 1) % n]
        if (y1 > lat) != (y2 > lat) and lng < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def dong_for(dong_rings: dict[str, list[tuple[float, float]]], lat: float, lng: float) -> str:
    for name, ring in dong_rings.items():
        if point_in_ring(ring, lat, lng):
            return name
    return ""


def thin_latlng(pts: list[list[float]], min_m: float = 15.0) -> list[list[float]]:
    if len(pts) < 3:
        return pts
    out = [pts[0]]
    for p in pts[1:-1]:
        q = out[-1]
        if math.hypot((p[1] - q[1]) * 90_600, (p[0] - q[0]) * 111_000) > min_m:
            out.append(p)
    out.append(pts[-1])
    return out


def map_category(basic: str | None, tax: str | None, name: str) -> tuple[str, str] | None:
    b = (basic or "").lower()
    t = (tax or "").lower()
    hay = f"{b} {t}"

    if any(k in hay for k in ("pharmacy", "drugstore")) or name.endswith("약국"):
        return ("PM9", "약국")
    if any(k in hay for k in ("hospital", "clinic", "doctor", "dentist", "medical", "health", "veterinary", "oriental_medicine", "public_health")):
        return ("HP8", "병원")
    if any(k in hay for k in ("school", "kindergarten", "university", "college", "preschool", "high_school", "middle_school", "elementary_school")) and "driving" not in hay:
        return ("SC4", "학교")
    if any(k in hay for k in ("cafe", "coffee", "tea_house", "bakery", "dessert", "ice_cream")) and "restaurant" not in b:
        return ("CE7", "카페")
    if any(k in hay for k in ("restaurant", "eatery", "fast_food", "bar", "pub", "food", "pizza", "chicken", "noodle", "bbq", "steakhouse", "seafood", "korean_restaurant", "chinese_restaurant", "japanese_restaurant")):
        return ("FD6", "음식점")
    if "convenience_store" in hay:
        return ("CS2", "편의점")
    if any(k in hay for k in ("supermarket", "grocery", "shopping", "market", "department_store", "food_and_beverage_store", "retail")):
        return ("MT1", "마트")
    if any(k in hay for k in ("bank", "credit_union", "atm", "financial")):
        return ("BK9", "은행")
    if "parking" in hay:
        return ("PK6", "주차장")
    if any(k in hay for k in ("gas_station", "fuel", "petrol")):
        return ("OL7", "주유소")
    if any(k in hay for k in ("bus_station", "train_station", "transit_station", "terminal")):
        return ("SW8", "터미널·역")
    if any(k in hay for k in ("government", "town_hall", "city_hall", "police", "fire_station", "post_office", "courthouse", "community_center")):
        return ("PO3", "공공기관")
    if any(k in hay for k in ("library", "museum", "historic", "theater", "cinema", "arts", "gallery", "temple", "buddhist", "landmark", "cultural", "attraction", "tourist")):
        return ("CT1", "문화시설")
    return None


def main() -> None:
    t0 = time.time()
    county_ring = load_county_ring_lnglat()
    dong_rings = load_dong_rings_latlng()
    county_wkt = "POLYGON((" + ", ".join(f"{x} {y}" for x, y in county_ring) + "))"

    xmin = min(x for x, _ in county_ring) - 0.01
    xmax = max(x for x, _ in county_ring) + 0.01
    ymin = min(y for _, y in county_ring) - 0.01
    ymax = max(y for _, y in county_ring) + 0.01

    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;")
    con.execute("SET s3_region='us-west-2'; SET geometry_always_xy=true;")

    # ── 1) Roads (theme=transportation/type=segment) ─────────────────────────
    print("1. Overture transportation 도로 추출 중...")
    road_rows = con.execute(
        f"""
        WITH county AS (SELECT ST_GeomFromText('{county_wkt}') AS g)
        SELECT
          COALESCE(names.common['ko'], names.primary) AS name,
          class,
          ST_AsGeoJSON(ST_SimplifyPreserveTopology(geometry, 0.00015)) AS gj
        FROM read_parquet('{S3_BASE}/theme=transportation/type=segment/*'), county
        WHERE bbox.xmin <= {xmax} AND bbox.xmax >= {xmin}
          AND bbox.ymin <= {ymax} AND bbox.ymax >= {ymin}
          AND subtype = 'road'
          AND class IN ('motorway', 'trunk', 'primary', 'secondary', 'tertiary')
          AND names.primary IS NOT NULL
          AND ST_Intersects(geometry, county.g)
        """
    ).fetchall()

    ways = []
    for name, cls, gj in road_rows:
        if not name or not gj:
            continue
        geom = json.loads(gj)
        lines = (
            [geom["coordinates"]]
            if geom["type"] == "LineString"
            else geom["coordinates"]
            if geom["type"] == "MultiLineString"
            else []
        )
        for coords in lines:
            if len(coords) < 2:
                continue
            pts = thin_latlng([[round(p[1], 5), round(p[0], 5)] for p in coords], 15.0)
            if len(pts) >= 2:
                ways.append({
                    "name": str(name).strip(),
                    "expressway": cls in ("motorway", "trunk"),
                    "path": pts,
                })

    road_names = sorted({w["name"] for w in ways})
    road_lines = [
        f'  {{ name: {json.dumps(w["name"], ensure_ascii=False)}, expressway: {"true" if w["expressway"] else "false"}, path: [{",".join(f"[{a},{b}]" for a, b in w["path"])}] }},'
        for w in ways
    ]
    total_pts = sum(len(w["path"]) for w in ways)
    (ROOT / "src/lib/hamyang-roads.ts").write_text(
        f"""/**
 * 함양군 주요도로 형상 — Overture Maps ({OVERTURE_RELEASE}, OpenStreetMap 기반).
 *
 * 손으로 고치지 말 것. `scripts/fetch-overture-hamyang.py` 가 생성한다.
 * ITS 소통정보에는 좌표가 없어, 도로명으로 이 형상에 속도를 입혀 그린다.
 *
 * way {len(ways)}개 · 도로명 {len(road_names)}개 · 좌표 {total_pts}점
 */
import type {{ RoadWay }} from "./types";

export const HAMYANG_ROADS: RoadWay[] = [
{chr(10).join(road_lines)}
];

/** 소통정보에서 이웃 시군 도로를 걸러내는 데 쓴다 */
export const HAMYANG_ROAD_NAMES: ReadonlySet<string> = new Set({json.dumps(road_names, ensure_ascii=False)});
""",
        encoding="utf-8",
    )
    print(f"✓ src/lib/hamyang-roads.ts (way {len(ways)}개 · 도로명 {len(road_names)}개 · 좌표 {total_pts}점)")

    # ── 2) Places, Libraries, Factories (theme=places/type=place) ──────────
    print("2. Overture places POI 추출 중...")
    place_rows = con.execute(
        f"""
        WITH county AS (SELECT ST_GeomFromText('{county_wkt}') AS g)
        SELECT
          id,
          COALESCE(names.common['ko'], names.primary) AS name,
          basic_category,
          taxonomy.primary AS tax,
          phones[1] AS phone,
          websites[1] AS website,
          addresses[1].freeform AS addr,
          ST_Y(geometry) AS lat,
          ST_X(geometry) AS lng
        FROM read_parquet('{S3_BASE}/theme=places/type=place/*'), county
        WHERE bbox.xmin <= {xmax} AND bbox.xmax >= {xmin}
          AND bbox.ymin <= {ymax} AND bbox.ymax >= {ymin}
          AND ST_Within(geometry, county.g)
        """
    ).fetchall()

    places = []
    libraries = []
    lib_names_seen = set()
    parks_from_places = []
    factories = []

    for pid, raw_name, basic, tax, phone, website, addr, lat, lng in place_rows:
        name = (raw_name or "").strip()
        if not name or lat is None or lng is None:
            continue
        lat_r = round(float(lat), 6)
        lng_r = round(float(lng), 6)
        addr_s = (addr or "").strip()
        phone_s = (phone or "").strip()
        url_s = (website or "").strip()

        b_low = (basic or "").lower()
        t_low = (tax or "").lower()

        if "library" in b_low or "library" in t_low or "도서관" in name:
            if name not in lib_names_seen:
                lib_names_seen.add(name)
                libraries.append({
                    "id": f"ov-lib-{str(pid)[:10]}",
                    "name": name,
                    "address": addr_s or "경상남도 함양군",
                    "phone": phone_s,
                    "lat": lat_r,
                    "lng": lng_r,
                    "homepage": url_s or "https://hylib.gne.go.kr",
                })

        if b_low == "park" or "park" in t_low:
            parks_from_places.append({
                "name": name,
                "kind": "공원",
                "addr": addr_s,
                "area": None,
                "lat": lat_r,
                "lng": lng_r,
            })

        if b_low == "manufacturer" or "manufacturer" in t_low or "factory" in t_low:
            dong = dong_for(dong_rings, lat_r, lng_r) or "함양읍"
            factories.append({
                "name": name,
                "industry": (tax or "제조업").replace("_", " "),
                "employees": None,
                "product": "",
                "address": addr_s or f"경상남도 함양군 {dong}",
                "dong": dong,
                "lat": lat_r,
                "lng": lng_r,
            })

        mapped = map_category(basic, tax, name)
        if mapped:
            cat, cat_name = mapped
            places.append({
                "id": f"ov-{str(pid)[:10]}",
                "name": name,
                "category": cat,
                "categoryName": cat_name,
                "phone": phone_s,
                "address": addr_s,
                "lat": lat_r,
                "lng": lng_r,
                "url": url_s,
            })

    # Ensure official 경상남도교육청 함양도서관 is included via Nominatim if not present
    if not any("함양도서관" in l["name"] for l in libraries):
        try:
            req = urllib.request.Request(
                "https://nominatim.openstreetmap.org/search?q="
                + urllib.parse.quote("함양도서관 함양군")
                + "&format=jsonv2&limit=3",
                headers={"User-Agent": UA},
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                hits = json.loads(resp.read().decode("utf-8"))
            if hits:
                h0 = hits[0]
                libraries.append({
                    "id": "hy-lib-main",
                    "name": "경상남도교육청 함양도서관",
                    "address": "경상남도 함양군 함양읍 교산리 753-1",
                    "phone": "055-963-3186",
                    "lat": round(float(h0["lat"]), 6),
                    "lng": round(float(h0["lon"]), 6),
                    "homepage": "https://hylib.gne.go.kr",
                })
        except Exception as exc:
            print(f"  [warn] 함양도서관 Nominatim lookup skipped: {exc}")

    (ROOT / "src/lib/hamyang-overture-places.json").write_text(
        json.dumps(
            {
                "release": OVERTURE_RELEASE,
                "places": places,
                "libraries": libraries,
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"✓ src/lib/hamyang-overture-places.json ({len(places)} places · {len(libraries)} libraries)")

    # ── 3) Facilities & Bus Stops (theme=base) ─────────────────────────────
    print("3. Overture base/infrastructure & land_use 시설·정류소 추출 중...")
    infra_rows = con.execute(
        f"""
        WITH county AS (SELECT ST_GeomFromText('{county_wkt}') AS g)
        SELECT
          id,
          subtype,
          class,
          COALESCE(names.common['ko'], names.primary) AS name,
          ST_Y(ST_Centroid(geometry)) AS lat,
          ST_X(ST_Centroid(geometry)) AS lng
        FROM read_parquet('{S3_BASE}/theme=base/type=infrastructure/*'), county
        WHERE bbox.xmin <= {xmax} AND bbox.xmax >= {xmin}
          AND bbox.ymin <= {ymax} AND bbox.ymax >= {ymin}
          AND (
            (subtype = 'transit' AND class IN ('parking', 'bus_stop', 'bus_station'))
            OR (subtype = 'pedestrian' AND class = 'toilets')
          )
          AND ST_Intersects(geometry, county.g)
        """
    ).fetchall()

    landuse_parks = con.execute(
        f"""
        WITH county AS (SELECT ST_GeomFromText('{county_wkt}') AS g)
        SELECT
          COALESCE(names.common['ko'], names.primary) AS name,
          class,
          ST_Area_Spheroid(geometry) AS area_m2,
          ST_Y(ST_Centroid(geometry)) AS lat,
          ST_X(ST_Centroid(geometry)) AS lng
        FROM read_parquet('{S3_BASE}/theme=base/type=land_use/*'), county
        WHERE bbox.xmin <= {xmax} AND bbox.xmax >= {xmin}
          AND bbox.ymin <= {ymax} AND bbox.ymax >= {ymin}
          AND class IN ('park', 'garden', 'recreation_ground')
          AND names.primary IS NOT NULL
          AND ST_Intersects(geometry, county.g)
        """
    ).fetchall()

    parks = list(parks_from_places)
    for nm, cls, area_m2, lat, lng in landuse_parks:
        if not nm or lat is None or lng is None:
            continue
        lat_r, lng_r = round(float(lat), 6), round(float(lng), 6)
        if any(math.hypot((p["lat"] - lat_r) * 111_000, (p["lng"] - lng_r) * 90_600) < 120 for p in parks):
            continue
        parks.append({
            "name": str(nm).strip(),
            "kind": "근린공원" if cls == "park" else "휴양·녹지",
            "addr": f"경상남도 함양군 {dong_for(dong_rings, lat_r, lng_r) or ''}".strip(),
            "area": round(float(area_m2)) if area_m2 else None,
            "lat": lat_r,
            "lng": lng_r,
        })

    parking_lots = []
    toilets = []
    bus_stops = []

    for iid, subtype, cls, raw_name, lat, lng in infra_rows:
        if lat is None or lng is None:
            continue
        lat_r, lng_r = round(float(lat), 6), round(float(lng), 6)
        dong = dong_for(dong_rings, lat_r, lng_r)
        if not dong:
            continue
        nm = (raw_name or "").strip()
        if subtype == "transit" and cls == "parking":
            parking_lots.append({
                "name": nm or f"{dong} 공영주차장",
                "kind": "공영/노외",
                "addr": f"경상남도 함양군 {dong}",
                "slots": None,
                "fee": "정보 없음",
                "weekday": "",
                "charge": "",
                "lat": lat_r,
                "lng": lng_r,
            })
        elif subtype == "pedestrian" and cls == "toilets":
            toilets.append({
                "name": nm or f"{dong} 공중화장실",
                "addr": f"경상남도 함양군 {dong}",
                "hours": "",
                "diaper": False,
                "bell": False,
                "cctv": False,
                "disabled": False,
                "lat": lat_r,
                "lng": lng_r,
            })
        elif subtype == "transit" and cls in ("bus_stop", "bus_station"):
            bus_stops.append({
                "stationId": f"ov:{str(iid)[:12]}",
                "name": nm or f"{dong} 정류소",
                "ars": "",
                "lat": lat_r,
                "lng": lng_r,
                "routes": [],
            })

    # Also add bus terminals from places if not in bus_stops
    for p in places:
        if p["category"] == "SW8" and not any(
            math.hypot((b["lat"] - p["lat"]) * 111_000, (b["lng"] - p["lng"]) * 90_600) < 80
            for b in bus_stops
        ):
            bus_stops.append({
                "stationId": p["id"],
                "name": p["name"],
                "ars": "",
                "lat": p["lat"],
                "lng": p["lng"],
                "routes": [],
            })

    # Deduplicate parking_lots / toilets too closely spaced
    def dedup_pts(items: list[dict], min_m: float = 25.0) -> list[dict]:
        kept = []
        for it in items:
            if any(
                math.hypot((k["lat"] - it["lat"]) * 111_000, (k["lng"] - it["lng"]) * 90_600) < min_m
                and k["name"] == it["name"]
                for k in kept
            ):
                continue
            kept.append(it)
        return kept

    parking_lots = dedup_pts(parking_lots)
    toilets = dedup_pts(toilets)

    (ROOT / "src/lib/hamyang-facilities.ts").write_text(
        f"""/**
 * 함양군 생활편의 시설 — Overture Maps ({OVERTURE_RELEASE}) 및 공개 표준데이터.
 *
 * 손으로 고치지 말 것. `scripts/fetch-overture-hamyang.py` / `npm run facilities:fetch` 가 만든다.
 *
 * 공원 {len(parks)}곳 · 주차장 {len(parking_lots)}곳 · 공중화장실 {len(toilets)}곳
 */

export interface Park {{
  name: string;
  kind: string;
  addr: string;
  /** 면적 m² */
  area: number | null;
  lat: number;
  lng: number;
}}

export interface ParkingLot {{
  name: string;
  kind: string;
  addr: string;
  /** 주차 구획 수 */
  slots: number | null;
  /** 유료 / 무료 */
  fee: string;
  /** 평일 운영시간 "09:00~18:00" — 비어 있으면 정보 없음 */
  weekday: string;
  charge: string;
  lat: number;
  lng: number;
}}

export interface SecurityCam {{
  purpose: string;
  addr: string;
  cams: number;
  lat: number;
  lng: number;
}}

export interface PublicToilet {{
  name: string;
  addr: string;
  hours: string;
  diaper: boolean;
  bell: boolean;
  cctv: boolean;
  disabled: boolean;
  lat: number;
  lng: number;
}}

export const HAMYANG_PARKS: Park[] = {json.dumps(parks, ensure_ascii=False, indent=2)};

export const HAMYANG_PARKING: ParkingLot[] = {json.dumps(parking_lots, ensure_ascii=False, indent=2)};

export const HAMYANG_SECURITY_CAMS: SecurityCam[] = [];

export const HAMYANG_TOILETS: PublicToilet[] = {json.dumps(toilets, ensure_ascii=False, indent=2)};
""",
        encoding="utf-8",
    )
    print(f"✓ src/lib/hamyang-facilities.ts (공원 {len(parks)} · 주차장 {len(parking_lots)} · 화장실 {len(toilets)})")

    # ── 4) Transit catalog & empty routes JSON ─────────────────────────────
    (ROOT / "src/lib/hamyangTransitData.ts").write_text(
        f"""/**
 * 함양군 정류소·노선 카탈로그 (Overture Maps {OVERTURE_RELEASE} + TAGO cityCode=38380 연동용).
 *
 * - 함양군 경계 내부 정류소·터미널 {len(bus_stops)}곳을 정적으로 내장한다.
 * - TAGO_SERVICE_KEY 설정 시 국토교통부 TAGO (cityCode=38380) 실시간 도착·버스 위치와 결합된다.
 */

export type BusRouteCategory = "city" | "village" | "express" | "airport";

export interface HamyangBusRouteMeta {{
  id: string;
  name: string;
  category: BusRouteCategory;
  seq: string[];
}}

export interface HamyangBusStopStatic {{
  stationId: string;
  name: string;
  ars: string;
  lat: number;
  lng: number;
  routes: string[];
}}

export const HAMYANG_BUS_ROUTES: readonly HamyangBusRouteMeta[] = [];

export const HAMYANG_BUS_STOPS: readonly HamyangBusStopStatic[] = {json.dumps(bus_stops, ensure_ascii=False)};

export const HAMYANG_BORDER_STATIONS: Readonly<Record<string, readonly [number, number, string]>> = {{}};
""",
        encoding="utf-8",
    )
    (ROOT / "public/geo/hamyang-bus-routes.json").write_text(
        json.dumps(
            {
                "v": 1,
                "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "routeCount": 0,
                "routes": {},
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"✓ src/lib/hamyangTransitData.ts ({len(bus_stops)} 정류소) + public/geo/hamyang-bus-routes.json")

    # ── 5) Factories, Hours, CCTV stubs ────────────────────────────────────
    factories.sort(key=lambda x: (x["dong"], x["name"]))
    (ROOT / "src/lib/hamyang-factories.ts").write_text(
        f"""/**
 * 함양군 제조업·공장 현황 (Overture Maps {OVERTURE_RELEASE} 실측 POI).
 * 공공데이터포털 공장 현황 CSV/API 연동 시 `npm run factories:fetch` 로 대체할 수 있다.
 */

export interface Factory {{
  name: string;
  industry: string;
  employees: number | null;
  product: string;
  address: string;
  /** 읍·면 — DONG_BOUNDARIES 이름과 같다 */
  dong: string;
  lat: number;
  lng: number;
}}

export const FACTORIES_AS_OF: string | null = {json.dumps(OVERTURE_RELEASE[:10]) if factories else "null"};

export const HAMYANG_FACTORIES: Factory[] = {json.dumps(factories, ensure_ascii=False, indent=2)};
""",
        encoding="utf-8",
    )

    (ROOT / "src/lib/hamyang-hours.ts").write_text(
        """/**
 * 함양군 안에서 영업시간이 적힌 곳 — OpenStreetMap (© OpenStreetMap contributors, ODbL).
 * `npm run hours:fetch` 로 갱신한다.
 */
export interface OsmHours {
  name: string;
  hours: string;
  lat: number;
  lng: number;
}

export const HAMYANG_HOURS: OsmHours[] = [];
""",
        encoding="utf-8",
    )

    (ROOT / "src/lib/hamyang-cctv.ts").write_text(
        """/**
 * 함양군 도로 CCTV — 국가교통정보센터(ITS).
 * `ITS_API_KEY=... npm run cctv:fetch` 또는 런타임 `/api/cctv` 로 조회한다.
 */
import type { Cctv } from "./cctvTypes";

export const HAMYANG_CCTV: (Cctv & { raw: string })[] = [];
""",
        encoding="utf-8",
    )

    print(f"✓ 완료 ({time.time() - t0:.1f}s)")


if __name__ == "__main__":
    main()
