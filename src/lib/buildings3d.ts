import type { ExpressionSpecification } from "maplibre-gl";
import type { ResolvedMood } from "./map3d";

/**
 * 함양군 Overture Maps 3D 건축물 델타 인코딩 페이로드 디코더 및
 * LoD 1.5 옥상 코어(기계실·옥탑) 기하학 생성기.
 */

export type BuildingCatCode = "a" | "r" | "c" | "s" | "i" | "o";

export const BUILDING_CAT_LABEL: Record<BuildingCatCode, string> = {
  a: "아파트·공동주택",
  r: "주거·주택",
  c: "상업·업무",
  s: "학교·공공",
  i: "산업·물류",
  o: "일반 건축물",
};

type CompactBuildingTuple =
  | [number[], number, BuildingCatCode, number]
  | [number[], number, BuildingCatCode, number, number]
  | [number[], number, BuildingCatCode, number, number, string];

export interface CompactBuildingsPayload {
  v: number;
  release: string;
  origin: [number, number];
  scale: number;
  clip: [number, number][];
  count: number;
  buildings: CompactBuildingTuple[];
}

export interface DecodedBuildings3D {
  buildings: GeoJSON.FeatureCollection;
  roofs: GeoJSON.FeatureCollection;
  clipPolygon: GeoJSON.Feature<GeoJSON.Polygon>;
  count: number;
  release: string;
}

const METERS_PER_LNG = 90_620;
const METERS_PER_LAT = 111_132;

/** 볼록하고 일정 면적 이상인 고층 건물에 한해 지붕 안쪽으로 수렴한 옥탑 코어 링을 생성한다 */
function buildRooftopCoreRing(ring: [number, number][]): [number, number][] | null {
  const n = ring.length - 1;
  if (n < 4 || n > 14) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let area2 = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < n; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    if (x0 < minX) minX = x0;
    if (x0 > maxX) maxX = x0;
    if (y0 < minY) minY = y0;
    if (y0 > maxY) maxY = y0;
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }

  if (Math.abs(area2) < 1e-12) return null;
  const areaM2 = Math.abs(area2) * 0.5 * METERS_PER_LNG * METERS_PER_LAT;
  if (areaM2 < 210) return null;

  const bboxAreaM2 = (maxX - minX) * METERS_PER_LNG * (maxY - minY) * METERS_PER_LAT;
  if (bboxAreaM2 <= 0 || areaM2 / bboxAreaM2 < 0.62) return null;

  // 볼록성 검사: ㄱ자/ㄷ자 건물에서 옥탑이 지붕 밖으로 튀어나가지 않도록 보장
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const p0 = ring[i];
    const p1 = ring[(i + 1) % n];
    const p2 = ring[(i + 2) % n];
    const z = (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0]);
    if (Math.abs(z) < 1e-13) continue;
    const s = z > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return null;
  }

  const centerX = cx / (3 * area2);
  const centerY = cy / (3 * area2);
  const insetScale = 0.56;

  const core: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = ring[i];
    core.push([
      centerX + (x - centerX) * insetScale,
      centerY + (y - centerY) * insetScale,
    ]);
  }
  core.push(core[0]);
  return core;
}

export const FLOOR_HEIGHT_BUCKETS = [2.6, 3.0, 3.4, 3.8, 4.4] as const;
export type FloorHeightBucket = (typeof FLOOR_HEIGHT_BUCKETS)[number];
export type FloorHeightBucketTag = "fh26" | "fh30" | "fh34" | "fh38" | "fh44";

export const DEFAULT_AVG_FLOOR_HEIGHT_M = 3.1;

/** 건물 용도별 평균 층고(m) 기본값 */
export const CATEGORY_AVG_FLOOR_HEIGHT_M: Record<BuildingCatCode, number> = {
  a: 2.9,
  r: 2.8,
  c: 3.6,
  s: 3.5,
  i: 4.2,
  o: 3.1,
};

/** 건물 용도별 외벽 창문 1칸(베이) 평균 폭(m) */
export const CATEGORY_WINDOW_BAY_M: Record<BuildingCatCode, number> = {
  a: 3.6,
  r: 3.2,
  c: 2.6,
  s: 2.8,
  i: 5.0,
  o: 3.2,
};

export function quantizeFloorHeightBucket(floorHeightM: number): FloorHeightBucket {
  let best: FloorHeightBucket = FLOOR_HEIGHT_BUCKETS[0];
  let bestDiff = Math.abs(floorHeightM - best);
  for (let i = 1; i < FLOOR_HEIGHT_BUCKETS.length; i++) {
    const b = FLOOR_HEIGHT_BUCKETS[i];
    const diff = Math.abs(floorHeightM - b);
    if (diff < bestDiff) {
      best = b;
      bestDiff = diff;
    }
  }
  return best;
}

export function floorHeightBucketTag(bucket: FloorHeightBucket): FloorHeightBucketTag {
  switch (bucket) {
    case 2.6:
      return "fh26";
    case 3.0:
      return "fh30";
    case 3.4:
      return "fh34";
    case 3.8:
      return "fh38";
    case 4.4:
      return "fh44";
  }
}

export function computePolygonPerimeterM(ring: [number, number][]): number {
  let total = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const dx = (ring[i + 1][0] - ring[i][0]) * METERS_PER_LNG;
    const dy = (ring[i + 1][1] - ring[i][1]) * METERS_PER_LAT;
    total += Math.hypot(dx, dy);
  }
  return total;
}

export interface BuildingWindowMetrics {
  effectiveHeightM: number;
  avgFloorHeightM: number;
  windowRows: number;
  windowsPerFloor: number;
  totalWindows: number;
  bucket: FloorHeightBucket;
}

export function computeBuildingWindows(opts: {
  heightM: number;
  minHeightM?: number;
  floors?: number | null;
  category?: BuildingCatCode | null;
  perimeterM?: number | null;
  avgFloorHeightOverrideM?: number | null;
}): BuildingWindowMetrics {
  const effectiveHeightM = Math.max(2.4, opts.heightM - Math.max(0, opts.minHeightM ?? 0));
  const cat: BuildingCatCode =
    opts.category && opts.category in CATEGORY_AVG_FLOOR_HEIGHT_M ? opts.category : "o";
  let avgFloorHeightM: number;
  if (opts.avgFloorHeightOverrideM != null && opts.avgFloorHeightOverrideM > 0) {
    avgFloorHeightM = opts.avgFloorHeightOverrideM;
  } else if (opts.floors != null && opts.floors > 0) {
    avgFloorHeightM = Math.round(Math.min(4.8, Math.max(2.4, effectiveHeightM / opts.floors)) * 10) / 10;
  } else {
    avgFloorHeightM = CATEGORY_AVG_FLOOR_HEIGHT_M[cat];
  }
  const windowRows = Math.max(1, Math.round(effectiveHeightM / avgFloorHeightM));
  const bayM = CATEGORY_WINDOW_BAY_M[cat];
  const windowsPerFloor =
    opts.perimeterM != null && opts.perimeterM > 0
      ? Math.max(2, Math.round(opts.perimeterM / bayM))
      : Math.max(4, Math.round(windowRows <= 3 ? 6 : 12));
  const totalWindows = windowRows * windowsPerFloor;
  const bucket = quantizeFloorHeightBucket(avgFloorHeightM);
  return {
    effectiveHeightM,
    avgFloorHeightM,
    windowRows,
    windowsPerFloor,
    totalWindows,
    bucket,
  };
}

export function decodeBuildings3D(payload: CompactBuildingsPayload): DecodedBuildings3D {
  const [ox, oy] = payload.origin;
  const invScale = 1 / payload.scale;
  const buildings: GeoJSON.Feature[] = [];
  const roofs: GeoJSON.Feature[] = [];

  for (let idx = 0; idx < payload.buildings.length; idx++) {
    const tuple = payload.buildings[idx];
    const flat = tuple[0];
    const h = tuple[1];
    const c = tuple[2];
    const f = tuple[3];
    const mh = tuple.length >= 5 ? (tuple[4] as number) : 0;
    const n = tuple.length >= 6 ? (tuple[5] as string) : "";

    if (!flat || flat.length < 6) continue;
    const ring: [number, number][] = [];
    let x = flat[0];
    let y = flat[1];
    ring.push([ox + x * invScale, oy + y * invScale]);
    for (let i = 2; i < flat.length; i += 2) {
      x += flat[i];
      y += flat[i + 1];
      ring.push([ox + x * invScale, oy + y * invScale]);
    }
    ring.push(ring[0]);

    const perim = Math.round(computePolygonPerimeterM(ring));
    const wm = computeBuildingWindows({
      heightM: h,
      minHeightM: mh,
      floors: f,
      category: c,
      perimeterM: perim,
    });

    buildings.push({
      type: "Feature",
      id: idx + 1,
      properties: {
        h,
        mh,
        c,
        f,
        n,
        perim,
        fh: wm.avgFloorHeightM,
        wr: wm.windowRows,
        wf: wm.windowsPerFloor,
        wc: wm.totalWindows,
        fhb: floorHeightBucketTag(wm.bucket),
      },
      geometry: {
        type: "Polygon",
        coordinates: [ring],
      },
    });

    // 22m 이상(약 7층+) 중·고층 아파트/타워/공공건물에 입체 옥상 기계실(코어) 디테일 추가
    if (h >= 22) {
      const coreRing = buildRooftopCoreRing(ring);
      if (coreRing) {
        const capAdd = Math.min(3.4, Math.max(2.0, Math.round(h * 0.055 * 10) / 10));
        roofs.push({
          type: "Feature",
          properties: {
            base: h,
            h: h + capAdd,
            c,
          },
          geometry: {
            type: "Polygon",
            coordinates: [coreRing],
          },
        });
      }
    }
  }

  return {
    buildings: { type: "FeatureCollection", features: buildings },
    roofs: { type: "FeatureCollection", features: roofs },
    clipPolygon: {
      type: "Feature",
      properties: {},
      geometry: {
        type: "Polygon",
        coordinates: [payload.clip],
      },
    },
    count: buildings.length,
    release: payload.release,
  };
}

let cachedBuildingsPromise: Promise<DecodedBuildings3D> | null = null;

export function loadHamyangBuildings3D(): Promise<DecodedBuildings3D> {
  if (!cachedBuildingsPromise) {
    cachedBuildingsPromise = fetch("/geo/hamyang-buildings.json")
      .then((res) => {
        if (!res.ok) throw new Error(`건축물 데이터 로드 실패 (${res.status})`);
        return res.json() as Promise<CompactBuildingsPayload>;
      })
      .then(decodeBuildings3D)
      .catch((err) => {
        cachedBuildingsPromise = null;
        throw err;
      });
  }
  return cachedBuildingsPromise;
}

/**
 * 건축 용도(c: 아파트·주거·상업·학교/공공·산업·일반)와 높이(h)를 결합한
 * 시간대별(낮·노을·야경) 고디테일 3D 건축 자재 팔레트 표현식.
 */
export function buildArchitecturalColorExpr(mood: ResolvedMood): ExpressionSpecification {
  if (mood === "twin") {
    // 디지털 트윈: 짙은 유리 매스. 높을수록 시안이 차오른다. 용도 차이는 아주 약하게만 둔다
    return [
      "match",
      ["get", "c"],
      "a",
      ["interpolate", ["linear"], ["get", "h"], 15, "#0b2236", 45, "#0f3a5a", 90, "#1a6b96"],
      "r",
      ["interpolate", ["linear"], ["get", "h"], 4, "#081a2a", 18, "#0c2638"],
      "c",
      ["interpolate", ["linear"], ["get", "h"], 8, "#0b2a40", 35, "#0f4c70", 70, "#1b86b8"],
      "s",
      ["interpolate", ["linear"], ["get", "h"], 6, "#0a2a33", 24, "#0e4250"],
      "i",
      ["interpolate", ["linear"], ["get", "h"], 5, "#091a26", 20, "#0d2534"],
      ["interpolate", ["linear"], ["get", "h"], 4, "#0a1d2e", 22, "#0f3350", 60, "#1a5f8a"],
    ];
  }

  if (mood === "night") {
    return [
      "match",
      ["get", "c"],
      "a",
      ["interpolate", ["linear"], ["get", "h"], 15, "#324d78", 45, "#4572ab", 80, "#619ee0"],
      "r",
      ["interpolate", ["linear"], ["get", "h"], 4, "#293c5c", 18, "#355078"],
      "c",
      ["interpolate", ["linear"], ["get", "h"], 8, "#295e82", 35, "#368abb", 70, "#52bff0"],
      "s",
      ["interpolate", ["linear"], ["get", "h"], 6, "#2d5866", 24, "#3b7a8a"],
      "i",
      ["interpolate", ["linear"], ["get", "h"], 5, "#26354c", 20, "#324865"],
      ["interpolate", ["linear"], ["get", "h"], 4, "#293f5f", 22, "#3b5e8c", 60, "#5a8fca"],
    ];
  }

  if (mood === "sunset") {
    return [
      "match",
      ["get", "c"],
      "a",
      ["interpolate", ["linear"], ["get", "h"], 15, "#ece4e2", 40, "#dbe0ed", 75, "#b3c9ea"],
      "r",
      ["interpolate", ["linear"], ["get", "h"], 4, "#f0e3dc", 18, "#e3d6d4"],
      "c",
      ["interpolate", ["linear"], ["get", "h"], 8, "#cfe2f2", 35, "#a4c8e8", 70, "#7ab0e0"],
      "s",
      ["interpolate", ["linear"], ["get", "h"], 6, "#ddece8", 24, "#c5ded9"],
      "i",
      ["interpolate", ["linear"], ["get", "h"], 5, "#d2dae3", 20, "#bcc9d9"],
      ["interpolate", ["linear"], ["get", "h"], 4, "#ede5e0", 22, "#d8dfeb", 60, "#a8c1e3"],
    ];
  }

  // 낮(day): 화이트 건축 모형. 흰색 한 계열에 높이만큼 아이스블루가 스민다.
  // 용도별 색 차이는 가까이 봐야 느껴질 만큼만 남긴다 — 색이 많으면 도시가 지저분해 보인다.
  return [
    "match",
    ["get", "c"],
    "a",
    ["interpolate", ["linear"], ["get", "h"], 15, "#f7f9fc", 40, "#eaf1f8", 80, "#d3e3f3"],
    "r",
    ["interpolate", ["linear"], ["get", "h"], 4, "#fafbfd", 20, "#eff3f8"],
    // 상업·오피스: 유리 느낌으로 조금 더 푸르게
    "c",
    ["interpolate", ["linear"], ["get", "h"], 8, "#f1f6fb", 30, "#dcebf7", 70, "#bcd8f0"],
    "s",
    ["interpolate", ["linear"], ["get", "h"], 6, "#f3f8f7", 24, "#e4efee"],
    "i",
    ["interpolate", ["linear"], ["get", "h"], 5, "#eef1f5", 20, "#e1e6ec"],
    ["interpolate", ["linear"], ["get", "h"], 4, "#f8fafc", 25, "#ecf1f7", 60, "#d6e4f2"],
  ];
}

export function buildRoofColorExpr(mood: ResolvedMood): ExpressionSpecification {
  if (mood === "twin") {
    // 옥탑은 발광 포인트 — 트윈 장면에서 도시의 높낮이를 빛점으로 읽게 한다
    return ["match", ["get", "c"], "c", "#67e8f9", "a", "#38bdf8", "s", "#2dd4bf", "#22d3ee"];
  }
  if (mood === "night") {
    // 옥탑(계단실·기계실)은 밤에 어둡다 — 밝은 하늘색 상자로 튀지 않게 옥상 판보다 한 톤 밝게만
    return ["match", ["get", "c"], "c", "#36435f", "a", "#313d57", "#2d3851"];
  }
  if (mood === "sunset") {
    return [
      "match",
      ["get", "c"],
      "c",
      "#94bee6",
      "a",
      "#cfd9eb",
      "#dce0e8",
    ];
  }
  return ["match", ["get", "c"], "c", "#d4e6f6", "a", "#ffffff", "s", "#eef6f4", "#f7f9fc"];
}
