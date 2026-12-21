import { HAMYANG_BOUNDARY } from "./hamyang-boundary";
import type { ResolvedMood } from "./map3d";
import type { ResolvedSeason } from "./scenery";
import { orientedBoxRing } from "./transit3d";

/**
 * 지리산 · 백두대간 주능선 · 천왕봉 조망선 · 함양산양삼(500~950m) 생육 벨트 ·
 * 3D 랜드마크(지리산제일문·대봉산 산삼모노레일·상림 산삼 조형물) 데이터 및 기하학 엔진.
 */

const RAD = Math.PI / 180;
const HAMYANG_LAT = 35.5205;
const LAT_DEG_PER_M = 1 / 111_320;
const LNG_DEG_PER_M = 1 / (111_320 * Math.cos(HAMYANG_LAT * RAD));
const METERS_PER_LAT = 111_132;
const METERS_PER_LNG = 90_620;

export const CHEONWANGBONG = {
  name: "지리산 천왕봉",
  eleM: 1915,
  lat: 35.337216,
  lng: 127.730998,
} as const;

export interface RidgePeakItem {
  id: string;
  name: string;
  eleM: number;
  lat: number;
  lng: number;
  major: boolean;
}

export const JIRISAN_RIDGE_PEAKS: readonly RidgePeakItem[] = [
  { id: "rp-cheonwang", name: "천왕봉", eleM: 1915, lat: 35.337216, lng: 127.730998, major: true },
  { id: "rp-jeseok", name: "제석봉", eleM: 1808, lat: 35.335268, lng: 127.720306, major: false },
  { id: "rp-jangteo", name: "장터목", eleM: 1653, lat: 35.329392, lng: 127.713427, major: false },
  { id: "rp-seseok", name: "세석평전", eleM: 1550, lat: 35.322842, lng: 127.683751, major: false },
  { id: "rp-byeokso", name: "벽소령", eleM: 1350, lat: 35.33186, lng: 127.62286, major: false },
  { id: "rp-yeongchwi", name: "영취산", eleM: 1076, lat: 35.678935, lng: 127.63928, major: false },
];

/** 지리산 주능선(천왕봉~벽소령) 및 백두대간(백운산~육십령~남덕유산) 마루금 GeoJSON */
export function buildMountainRidgesGeoJSON(): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const jirisanCoords: [number, number][] = HAMYANG_BOUNDARY.slice(15, 42).map(([lat, lng]) => [
    lng,
    lat,
  ]);
  const baekduCoords: [number, number][] = HAMYANG_BOUNDARY.slice(126, 185).map(([lat, lng]) => [
    lng,
    lat,
  ]);

  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          id: "ridge-jirisan",
          kind: "jirisan",
          name: "지리산 주능선 (천왕봉~벽소령)",
          maxEleM: 1915,
        },
        geometry: {
          type: "LineString",
          coordinates: jirisanCoords,
        },
      },
      {
        type: "Feature",
        properties: {
          id: "ridge-baekdu",
          kind: "baekdu",
          name: "백두대간 (백운산~육십령~남덕유산)",
          maxEleM: 1507,
        },
        geometry: {
          type: "LineString",
          coordinates: baekduCoords,
        },
      },
    ],
  };
}

export function buildRidgePeaksGeoJSON(): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: JIRISAN_RIDGE_PEAKS.map((p) => ({
      type: "Feature",
      properties: {
        id: p.id,
        name: p.name,
        eleM: p.eleM,
        major: p.major,
        label: p.major
          ? `▲ ${p.name} ${p.eleM.toLocaleString("ko-KR")}m`
          : `△ ${p.name} ${p.eleM.toLocaleString("ko-KR")}m`,
      },
      geometry: {
        type: "Point",
        coordinates: [p.lng, p.lat],
      },
    })),
  };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * RAD;
  const dLng = (lng2 - lng1) * RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function bearingDeg(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const y = Math.sin((lng2 - lng1) * RAD) * Math.cos(lat2 * RAD);
  const x =
    Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD) -
    Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos((lng2 - lng1) * RAD);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const COMPASS_KO = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"] as const;

function compassLabel(deg: number): string {
  return COMPASS_KO[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

interface SightlineOrigin {
  id: string;
  originShort: string;
  name: string;
  lat: number;
  lng: number;
  eleM: number;
  bowLng: number;
}

const SIGHTLINE_ORIGINS: readonly SightlineOrigin[] = [
  {
    id: "sight-odojae",
    originShort: "오도재",
    name: "오도재 지리산제일문",
    lat: 35.444514,
    lng: 127.700303,
    eleM: 773,
    bowLng: -0.011,
  },
  {
    id: "sight-sangnim",
    originShort: "상림",
    name: "천년숲 상림",
    lat: 35.527705,
    lng: 127.717528,
    eleM: 185,
    bowLng: 0.022,
  },
  {
    id: "sight-daebong",
    originShort: "대봉산",
    name: "대봉산 전망대",
    lat: 35.5955,
    lng: 127.6905,
    eleM: 1228,
    bowLng: -0.032,
  },
];

/** 오도재·상림·대봉산에서 천왕봉(1,915m)을 향하는 3D 조망선 및 거리 라벨 */
export function buildCheonwangbongSightlinesGeoJSON(): {
  lines: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  labels: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const lineFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  const labelFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [];

  for (const origin of SIGHTLINE_ORIGINS) {
    const km = haversineKm(origin.lat, origin.lng, CHEONWANGBONG.lat, CHEONWANGBONG.lng);
    const dir = compassLabel(bearingDeg(origin.lat, origin.lng, CHEONWANGBONG.lat, CHEONWANGBONG.lng));
    const coords: [number, number][] = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bow = 4 * t * (1 - t) * origin.bowLng;
      const lat = origin.lat + (CHEONWANGBONG.lat - origin.lat) * t;
      const lng = origin.lng + (CHEONWANGBONG.lng - origin.lng) * t + bow;
      coords.push([lng, lat]);
    }
    const labelT = 0.42;
    const labelBow = 4 * labelT * (1 - labelT) * origin.bowLng;
    const lLat = origin.lat + (CHEONWANGBONG.lat - origin.lat) * labelT;
    const lLng = origin.lng + (CHEONWANGBONG.lng - origin.lng) * labelT + labelBow;

    lineFeatures.push({
      type: "Feature",
      properties: {
        id: origin.id,
        name: `${origin.name} → 천왕봉`,
        distanceKm: Number(km.toFixed(1)),
        direction: dir,
      },
      geometry: {
        type: "LineString",
        coordinates: coords,
      },
    });
    labelFeatures.push({
      type: "Feature",
      properties: {
        id: `${origin.id}-label`,
        label: `${origin.originShort} → 천왕봉 ${km.toFixed(1)}km`,
        direction: dir,
        distanceKm: Number(km.toFixed(1)),
      },
      geometry: {
        type: "Point",
        coordinates: [lLng, lLat],
      },
    });
  }

  return {
    lines: { type: "FeatureCollection", features: lineFeatures },
    labels: { type: "FeatureCollection", features: labelFeatures },
  };
}

// ── 함양산양삼(500~950m 게르마늄 토양) 황금 생육 벨트 ──────────────────────

export interface SansamZone {
  id: string;
  name: string;
  shortLabel: string;
  lat: number;
  lng: number;
  eleRange: string;
  farms: number;
  rxM: number;
  ryM: number;
  rotDeg: number;
  desc: string;
}

/** 총 207임가 (AGRI_OVERVIEW.wildGinsengFarms 기준) */
export const SANSAM_ZONES: readonly SansamZone[] = [
  {
    id: "daebong-sansam",
    name: "대봉산·병곡 산양삼 특구",
    shortLabel: "대봉산 산양삼",
    lat: 35.593,
    lng: 127.694,
    eleRange: "550~900m",
    farms: 64,
    rxM: 2900,
    ryM: 2100,
    rotDeg: -18,
    desc: "대봉산 산삼휴양밸리·산삼주제관 · 게르마늄 토양 핵심 재배지",
  },
  {
    id: "baekjeon-sansam",
    name: "백운산·백전 산양삼 벨트",
    shortLabel: "백전 산양삼",
    lat: 35.588,
    lng: 127.638,
    eleRange: "520~880m",
    farms: 48,
    rxM: 2600,
    ryM: 2200,
    rotDeg: 14,
    desc: "백운산 북동 사면 청정 임간 재배 · 오미자 주산지 연계",
  },
  {
    id: "macheon-sansam",
    name: "지리산·마천 산양삼 청정대",
    shortLabel: "지리산 산양삼",
    lat: 35.378,
    lng: 127.674,
    eleRange: "550~950m",
    farms: 41,
    rxM: 3200,
    ryM: 2000,
    rotDeg: -10,
    desc: "지리산 칠선·백무동 숲속 산양삼 · 천연 부엽토",
  },
  {
    id: "seosang-sansam",
    name: "서상 산양삼자연휴양림 벨트",
    shortLabel: "서상 산양삼",
    lat: 35.694,
    lng: 127.658,
    eleRange: "600~920m",
    farms: 32,
    rxM: 2500,
    ryM: 1950,
    rotDeg: 22,
    desc: "남덕유산·육십령 고랭지 산삼자연휴양림 일대",
  },
  {
    id: "anui-sansam",
    name: "안의·기백산 약초·산양삼 구역",
    shortLabel: "기백산 산양삼",
    lat: 35.676,
    lng: 127.762,
    eleRange: "500~850m",
    farms: 22,
    rxM: 2300,
    ryM: 1800,
    rotDeg: -24,
    desc: "용추·심진동 계곡 자락 산양삼·약초 재배지",
  },
];

export const SANSAM_SEASON_STAGE: Record<
  ResolvedSeason,
  { stage: string; detail: string; color: string }
> = {
  spring: {
    stage: "새싹·출아기",
    detail: "해빙 후 500~900m 부엽토에서 연둣빛 산양삼 새순이 돋는 시기",
    color: "#15803d",
  },
  summer: {
    stage: "5엽 장엽 생장기",
    detail: "지리산 숲그늘 아래 사포닌·게르마늄 성분이 왕성하게 축적되는 시기",
    color: "#0f766e",
  },
  autumn: {
    stage: "붉은 열매(딸)·산삼축제",
    detail: "붉은 산삼 열매와 황엽이 물들며 9월 함양산삼축제가 열리는 절정기",
    color: "#dc2626",
  },
  winter: {
    stage: "휴면·게르마늄 축적기",
    detail: "능선 서리 아래 뿌리에 영양분을 응축해 다음 해를 준비하는 휴면기",
    color: "#b45309",
  },
};

export function sansamSeasonStage(season: ResolvedSeason) {
  return SANSAM_SEASON_STAGE[season];
}

export interface SansamSeasonPalette {
  outerFill: string;
  coreFill: string;
  lineColor: string;
  badgeBg: string;
  accent: string;
}

export function sansamSeasonPalette(
  mood: ResolvedMood,
  season: ResolvedSeason,
): SansamSeasonPalette {
  if (mood === "twin") {
    return {
      outerFill: "#06b6d4",
      coreFill: "#fbbf24",
      lineColor: "#fcd34d",
      badgeBg: "#0f766e",
      accent: "#fcd34d",
    };
  }
  if (mood === "night") {
    return {
      outerFill: "#059669",
      coreFill: "#f59e0b",
      lineColor: "#fbbf24",
      badgeBg: "#b45309",
      accent: "#fbbf24",
    };
  }
  switch (season) {
    case "spring":
      return {
        outerFill: "#34d399",
        coreFill: "#84cc16",
        lineColor: "#047857",
        badgeBg: "#047857",
        accent: "#65a30d",
      };
    case "summer":
      return {
        outerFill: "#10b981",
        coreFill: "#eab308",
        lineColor: "#0f766e",
        badgeBg: "#0f766e",
        accent: "#d97706",
      };
    case "autumn":
      return {
        outerFill: "#f59e0b",
        coreFill: "#dc2626",
        lineColor: "#b45309",
        badgeBg: "#b91c1c",
        accent: "#dc2626",
      };
    case "winter":
      return {
        outerFill: "#0d9488",
        coreFill: "#d97706",
        lineColor: "#92400e",
        badgeBg: "#92400e",
        accent: "#d97706",
      };
  }
}

/** 등고선처럼 자연스럽게 일그러뜨린 타원 링 생성 */
function buildOrganicContourRing(
  lat: number,
  lng: number,
  rxM: number,
  ryM: number,
  rotDeg: number,
  seed: number,
): [number, number][] {
  const rot = rotDeg * RAD;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const ring: [number, number][] = [];
  const segs = 32;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const harmonic =
      1 +
      0.11 * Math.sin(a * 2 + seed * 1.7) +
      0.08 * Math.cos(a * 3 - seed * 2.3) +
      0.05 * Math.sin(a * 5 + seed * 0.9);
    const lx = Math.cos(a) * rxM * harmonic;
    const ly = Math.sin(a) * ryM * harmonic;
    const eastM = lx * cosR - ly * sinR;
    const northM = lx * sinR + ly * cosR;
    ring.push([lng + eastM * LNG_DEG_PER_M, lat + northM * LAT_DEG_PER_M]);
  }
  ring.push(ring[0]);
  return ring;
}

export function buildSansamZonesGeoJSON(season: ResolvedSeason): {
  polygons: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  points: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const stageMeta = SANSAM_SEASON_STAGE[season];
  const polygons: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const points: GeoJSON.Feature<GeoJSON.Point>[] = [];

  SANSAM_ZONES.forEach((zone, idx) => {
    const seed = idx + 1.3;
    polygons.push({
      type: "Feature",
      properties: {
        id: `${zone.id}-outer`,
        zoneId: zone.id,
        tier: "outer",
        name: zone.name,
        eleRange: zone.eleRange,
        farms: zone.farms,
        desc: zone.desc,
        seasonStage: stageMeta.stage,
      },
      geometry: {
        type: "Polygon",
        coordinates: [buildOrganicContourRing(zone.lat, zone.lng, zone.rxM, zone.ryM, zone.rotDeg, seed)],
      },
    });
    polygons.push({
      type: "Feature",
      properties: {
        id: `${zone.id}-core`,
        zoneId: zone.id,
        tier: "core",
        name: zone.name,
        eleRange: zone.eleRange,
        farms: zone.farms,
        desc: zone.desc,
        seasonStage: stageMeta.stage,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          buildOrganicContourRing(
            zone.lat,
            zone.lng,
            zone.rxM * 0.58,
            zone.ryM * 0.58,
            zone.rotDeg + 8,
            seed + 2.1,
          ),
        ],
      },
    });
    points.push({
      type: "Feature",
      properties: {
        id: zone.id,
        name: zone.name,
        shortLabel: `${zone.shortLabel}\n${zone.eleRange} · ${zone.farms}임가`,
        farms: zone.farms,
        eleRange: zone.eleRange,
        desc: `${zone.desc} (${stageMeta.stage})`,
        seasonStage: stageMeta.stage,
        lat: zone.lat,
        lng: zone.lng,
      },
      geometry: {
        type: "Point",
        coordinates: [zone.lng, zone.lat],
      },
    });
  });

  return {
    polygons: { type: "FeatureCollection", features: polygons },
    points: { type: "FeatureCollection", features: points },
  };
}

// ── 지안재 12굽이 S자 도로 곡선 ─────────────────────────────────────────────

const JIANJAE_SCURVE_POINTS: readonly [number, number][] = [
  [35.4758, 127.7042],
  [35.4753, 127.7031],
  [35.4748, 127.70435],
  [35.47425, 127.70245],
  [35.4737, 127.70415],
  [35.47315, 127.70195],
  [35.472859, 127.702671],
  [35.47235, 127.70385],
  [35.4718, 127.7017],
  [35.4712, 127.70355],
  [35.47065, 127.70145],
  [35.47005, 127.70295],
  [35.4694, 127.7016],
];

const JIANJAE_TO_ODOJAE_DRIVE: readonly [number, number][] = [
  [35.4694, 127.7016],
  [35.4652, 127.7019],
  [35.4606, 127.7028],
  [35.4558, 127.7014],
  [35.4512, 127.7022],
  [35.4472, 127.7009],
  [35.444514, 127.700303],
];

export function buildJianjaeCurveGeoJSON(): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          id: "jianjae-s-curve",
          kind: "curve",
          name: "지안재 12굽이 S자 도로 (한국의 아름다운 길 100선)",
        },
        geometry: {
          type: "LineString",
          coordinates: JIANJAE_SCURVE_POINTS.map(([lat, lng]) => [lng, lat]),
        },
      },
      {
        type: "Feature",
        properties: {
          id: "jianjae-odojae-link",
          kind: "approach",
          name: "지안재 → 오도재 지리산제일문 연결길",
        },
        geometry: {
          type: "LineString",
          coordinates: JIANJAE_TO_ODOJAE_DRIVE.map(([lat, lng]) => [lng, lat]),
        },
      },
    ],
  };
}

// ── 대봉산 산삼모노레일 순환 궤도 & 3D 랜드마크 ─────────────────────────────

/** 하부 승강장(35.603682, 127.695533) ~ 대봉산 전망대(35.5956, 127.6908) 순환 궤도 */
export const DAEBONG_MONORAIL_LOOP: readonly [number, number][] = [
  [35.603682, 127.695533],
  [35.60312, 127.69468],
  [35.60238, 127.69395],
  [35.60152, 127.69325],
  [35.60058, 127.69262],
  [35.59962, 127.69205],
  [35.59862, 127.69155],
  [35.5976, 127.69105],
  [35.59655, 127.69072],
  [35.5956, 127.6908],
  [35.59538, 127.69168],
  [35.59595, 127.69242],
  [35.59695, 127.69292],
  [35.59802, 127.69338],
  [35.59912, 127.69386],
  [35.60022, 127.69436],
  [35.60128, 127.69488],
  [35.60224, 127.69538],
  [35.60306, 127.69572],
  [35.603682, 127.695533],
];

interface LoopMetrics {
  cumDistM: number[];
  totalM: number;
}

function buildLoopMetrics(loop: readonly [number, number][]): LoopMetrics {
  const cumDistM: number[] = [0];
  let total = 0;
  for (let i = 1; i < loop.length; i++) {
    const [lat1, lng1] = loop[i - 1];
    const [lat2, lng2] = loop[i];
    const dEast = (lng2 - lng1) * METERS_PER_LNG;
    const dNorth = (lat2 - lat1) * METERS_PER_LAT;
    total += Math.hypot(dEast, dNorth);
    cumDistM.push(total);
  }
  return { cumDistM, totalM: total };
}

const MONORAIL_METRICS = buildLoopMetrics(DAEBONG_MONORAIL_LOOP);

function sampleLoopAt(phase01: number): { lat: number; lng: number; headingDeg: number } {
  const norm = ((phase01 % 1) + 1) % 1;
  const dist = norm * MONORAIL_METRICS.totalM;
  const cum = MONORAIL_METRICS.cumDistM;
  let segIdx = 0;
  for (let i = 1; i < cum.length; i++) {
    if (dist <= cum[i]) {
      segIdx = i - 1;
      break;
    }
  }
  const d0 = cum[segIdx];
  const d1 = cum[segIdx + 1] ?? MONORAIL_METRICS.totalM;
  const frac = d1 > d0 ? (dist - d0) / (d1 - d0) : 0;
  const [lat1, lng1] = DAEBONG_MONORAIL_LOOP[segIdx];
  const [lat2, lng2] = DAEBONG_MONORAIL_LOOP[segIdx + 1] ?? DAEBONG_MONORAIL_LOOP[0];
  const dEast = (lng2 - lng1) * METERS_PER_LNG;
  const dNorth = (lat2 - lat1) * METERS_PER_LAT;
  const headingDeg = ((Math.atan2(dEast, dNorth) * 180) / Math.PI + 360) % 360;
  return {
    lat: lat1 + (lat2 - lat1) * frac,
    lng: lng1 + (lng2 - lng1) * frac,
    headingDeg,
  };
}

function makeRegularPolyRing(
  lat: number,
  lng: number,
  radiusM: number,
  sides: number,
  rotRad = 0,
): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotRad + (i / sides) * Math.PI * 2;
    ring.push([
      lng + (Math.cos(a) * radiusM) / METERS_PER_LNG,
      lat + (Math.sin(a) * radiusM) / METERS_PER_LAT,
    ]);
  }
  ring.push(ring[0]);
  return ring;
}

export interface ExtrusionPart {
  landmarkId: string;
  name: string;
  desc: string;
  lat: number;
  lng: number;
  color: string;
  base: number;
  height: number;
}

/**
 * 함양 3대 상징 3D 다중 파츠 랜드마크 & 대봉산 모노레일 교각·궤도 생성
 * - 지리산제일문(오도재 773m) 전통 성문
 * - 대봉산 산삼주제관 & 모노레일 승강장 + 교각 14기
 * - 상림공원 함양산삼축제광장 3D 산삼 조형물(5엽·붉은 열매)
 */
export function buildHamyangLandmarks3DGeoJSON(
  season: ResolvedSeason,
  mood: ResolvedMood,
  terrainLiftM: number,
): {
  extrusions: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  tracks: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  labels: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const lift = Math.max(0, terrainLiftM * 0.55);
  const extrusions: GeoJSON.Feature<GeoJSON.Polygon>[] = [];

  const pushBox = (
    props: Omit<ExtrusionPart, "base" | "height">,
    lat: number,
    lng: number,
    headingDeg: number,
    lengthM: number,
    widthM: number,
    baseM: number,
    heightM: number,
    fwdOffset = 0,
    rightOffset = 0,
  ) => {
    extrusions.push({
      type: "Feature",
      properties: {
        ...props,
        base: Number((baseM + lift).toFixed(2)),
        height: Number((heightM + lift).toFixed(2)),
      },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(lat, lng, headingDeg, lengthM, widthM, fwdOffset, rightOffset)],
      },
    });
  };

  const pushPoly = (
    props: Omit<ExtrusionPart, "base" | "height">,
    ring: [number, number][],
    baseM: number,
    heightM: number,
  ) => {
    extrusions.push({
      type: "Feature",
      properties: {
        ...props,
        base: Number((baseM + lift).toFixed(2)),
        height: Number((heightM + lift).toFixed(2)),
      },
      geometry: { type: "Polygon", coordinates: [ring] },
    });
  };

  // 1) 지리산제일문 (오도재 773m) — 전통 한옥 성문 다중 파츠
  const gateLat = 35.444514;
  const gateLng = 127.700303;
  const gateHead = 12;
  const gateMeta = {
    landmarkId: "landmark-jirisan-gate",
    name: "지리산제일문 (오도재 773m)",
    desc: "함양읍에서 지안재·오도재를 넘어 지리산으로 진입하는 상징 한옥 성문",
    lat: gateLat,
    lng: gateLng,
  };
  const stoneColor = mood === "night" ? "#64748b" : "#94a3b8";
  const timberColor = mood === "night" ? "#92400e" : "#9a3412";
  const roofDark = mood === "night" ? "#1e293b" : "#27272a";
  const goldTrim = "#f59e0b";

  // 좌·우 성곽 석축
  pushBox({ ...gateMeta, color: stoneColor }, gateLat, gateLng, gateHead, 13, 10.5, 0, 9.0, 0, -13.5);
  pushBox({ ...gateMeta, color: stoneColor }, gateLat, gateLng, gateHead, 13, 10.5, 0, 9.0, 0, 13.5);
  // 중앙 상부 석조 아치 들보
  pushBox({ ...gateMeta, color: "#cbd5e1" }, gateLat, gateLng, gateHead, 11.5, 22, 6.8, 9.0);
  // 목조 누각
  pushBox({ ...gateMeta, color: timberColor }, gateLat, gateLng, gateHead, 10.5, 26, 9.0, 14.5);
  // 금빛 현판('지리산제일문')
  pushBox({ ...gateMeta, color: goldTrim }, gateLat, gateLng, gateHead, 1.8, 9.5, 11.2, 13.6, 5.4, 0);
  pushBox({ ...gateMeta, color: goldTrim }, gateLat, gateLng, gateHead, 1.8, 9.5, 11.2, 13.6, -5.4, 0);
  // 3단 곡선 기와지붕 & 용마루
  pushBox({ ...gateMeta, color: roofDark }, gateLat, gateLng, gateHead, 16.5, 36, 14.5, 16.8);
  pushBox({ ...gateMeta, color: "#3f3f46" }, gateLat, gateLng, gateHead, 12.2, 30, 16.8, 19.0);
  pushBox({ ...gateMeta, color: "#52525b" }, gateLat, gateLng, gateHead, 7.2, 23, 19.0, 20.5);
  pushBox({ ...gateMeta, color: goldTrim }, gateLat, gateLng, gateHead, 2.2, 25, 20.5, 21.4);

  // 2) 대봉산 산삼주제관 & 모노레일 승강장 + 교각 14기
  const stLat = 35.603682;
  const stLng = 127.695533;
  const stMeta = {
    landmarkId: "landmark-daebong-station",
    name: "대봉산 산삼주제관 · 모노레일 승강장",
    desc: "국내 최장급 3.93km 대봉산 산악 모노레일 하부 승강장 · 산삼휴양밸리",
    lat: stLat,
    lng: stLng,
  };
  pushBox({ ...stMeta, color: "#d6d3d1" }, stLat, stLng, -38, 28, 18, 0, 2.6);
  pushBox({ ...stMeta, color: "#92400e" }, stLat, stLng, -38, 22, 13, 2.6, 8.8);
  pushBox({ ...stMeta, color: "#38bdf8" }, stLat, stLng, -38, 22.8, 3.2, 5.0, 7.6, 0, 6.2);
  pushBox({ ...stMeta, color: "#0f766e" }, stLat, stLng, -38, 26, 16.5, 8.8, 10.6);
  pushBox({ ...stMeta, color: "#dc2626" }, stLat, stLng, -38, 8, 5, 10.6, 12.2, 5, 0);

  // 전망대 상부 승강장
  const topMeta = {
    landmarkId: "landmark-daebong-summit",
    name: "대봉산 전망대 (상부 승강장)",
    desc: "천왕봉·지리산 능선과 함양 산양삼 특구를 조망하는 정상 데크",
    lat: 35.5956,
    lng: 127.6908,
  };
  pushBox({ ...topMeta, color: "#78716c" }, 35.5956, 127.6908, -18, 18, 14, 0, 2.8);
  pushBox({ ...topMeta, color: "#b45309" }, 35.5956, 127.6908, -18, 13, 10, 2.8, 7.6);
  pushBox({ ...topMeta, color: "#f59e0b" }, 35.5956, 127.6908, -18, 16, 12.5, 7.6, 9.0);

  // 14 elevated monorail concrete piers along loop
  for (let i = 0; i < 14; i++) {
    const pt = sampleLoopAt((i + 0.35) / 14);
    pushBox(
      {
        landmarkId: "landmark-daebong-pier",
        name: "대봉산 모노레일 교각",
        desc: "대봉산 능선을 따라 놓인 산악 모노레일 고가 궤도 교각",
        lat: pt.lat,
        lng: pt.lng,
        color: "#64748b",
      },
      pt.lat,
      pt.lng,
      pt.headingDeg,
      2.6,
      2.4,
      0,
      4.4,
    );
  }

  // 3) 상림공원 함양산삼축제광장 3D 산삼 조형물 (5엽·붉은 열매)
  const sgLat = 35.52405;
  const sgLng = 127.7191;
  const sgMeta = {
    landmarkId: "landmark-sangnim-sansam",
    name: "함양산삼축제광장 · 산삼 3D 조형물",
    desc: "매년 9월 함양산삼축제가 열리는 상림공원 잔디광장 상징 조형물(5엽·붉은 열매)",
    lat: sgLat,
    lng: sgLng,
  };
  const leafColor = season === "autumn" ? "#d97706" : season === "winter" ? "#0f766e" : "#16a34a";
  const leafAccent = season === "autumn" ? "#f59e0b" : "#22c55e";

  // 팔각 화강암 기단
  pushPoly({ ...sgMeta, color: "#e2e8f0" }, makeRegularPolyRing(sgLat, sgLng, 11.5, 8, 0.2), 0, 1.4);
  pushPoly({ ...sgMeta, color: "#94a3b8" }, makeRegularPolyRing(sgLat, sgLng, 7.2, 8, 0.2), 1.4, 2.4);
  // 중앙 산삼 줄기
  pushPoly({ ...sgMeta, color: "#065f46" }, makeRegularPolyRing(sgLat, sgLng, 1.8, 8), 2.4, 10.2);
  // 5엽(五葉) 방사형 산삼 잎
  for (let i = 0; i < 5; i++) {
    const deg = i * 72 + 18;
    pushBox(
      { ...sgMeta, color: i % 2 === 0 ? leafColor : leafAccent },
      sgLat,
      sgLng,
      deg,
      10.5,
      4.4,
      7.2,
      8.8,
      7.4,
      0,
    );
  }
  // 붉은 산삼 열매(딸) 크라운
  pushPoly({ ...sgMeta, color: "#dc2626" }, makeRegularPolyRing(sgLat, sgLng, 3.0, 8), 10.2, 13.8);
  pushPoly({ ...sgMeta, color: "#ef4444" }, makeRegularPolyRing(sgLat, sgLng, 1.6, 8), 13.8, 15.2);

  const tracks: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          id: "daebong-monorail-track",
          name: "대봉산 산삼모노레일 궤도 (3.93km 순환)",
        },
        geometry: {
          type: "LineString",
          coordinates: DAEBONG_MONORAIL_LOOP.map(([lat, lng]) => [lng, lat]),
        },
      },
    ],
  };

  const labels: GeoJSON.FeatureCollection<GeoJSON.Point> = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          landmarkId: "landmark-jirisan-gate",
          label: "지리산제일문 · 오도재 773m",
          name: gateMeta.name,
          desc: gateMeta.desc,
          lat: gateLat,
          lng: gateLng,
        },
        geometry: { type: "Point", coordinates: [gateLng, gateLat] },
      },
      {
        type: "Feature",
        properties: {
          landmarkId: "landmark-daebong-station",
          label: "대봉산 산삼모노레일 · 주제관",
          name: stMeta.name,
          desc: stMeta.desc,
          lat: stLat,
          lng: stLng,
        },
        geometry: { type: "Point", coordinates: [stLng, stLat] },
      },
      {
        type: "Feature",
        properties: {
          landmarkId: "landmark-sangnim-sansam",
          label: "상림 함양산삼축제광장",
          name: sgMeta.name,
          desc: sgMeta.desc,
          lat: sgLat,
          lng: sgLng,
        },
        geometry: { type: "Point", coordinates: [sgLng, sgLat] },
      },
      {
        type: "Feature",
        properties: {
          landmarkId: "landmark-jianjae",
          label: "지안재 12굽이 전망대",
          name: "지안재 12굽이 전망대",
          desc: "한국의 아름다운 길 100선 S자 굽이길 · 일출·야간 빛궤적 명소",
          lat: 35.472859,
          lng: 127.702671,
        },
        geometry: { type: "Point", coordinates: [127.702671, 35.472859] },
      },
    ],
  };

  return {
    extrusions: { type: "FeatureCollection", features: extrusions },
    tracks,
    labels,
  };
}

/** 실시간 운행 애니메이션용 대봉산 3D 산삼모노레일 2편성(각 2량 연결) */
export function buildDaebongMonorailCars3D(
  timeMs: number,
  zoomScale: number,
  baseLiftM: number,
): {
  extrusions: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  labels: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const scale = Math.max(0.9, Math.min(2.2, zoomScale));
  const extrusions: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const labels: GeoJSON.Feature<GeoJSON.Point>[] = [];
  const basePhase = (timeMs / 95_000) % 1;

  const trains = [
    { id: "mono-1", label: "대봉산 산삼모노레일 1호", phase: basePhase },
    { id: "mono-2", label: "대봉산 산삼모노레일 2호", phase: (basePhase + 0.5) % 1 },
  ];

  for (const train of trains) {
    const center = sampleLoopAt(train.phase);
    const propsBase = {
      landmarkId: "landmark-daebong-monorail",
      trainId: train.id,
      name: train.label,
      desc: "대봉산 산삼휴양밸리 능선을 순환하는 산악 모노레일 열차(2량 편성)",
      lat: center.lat,
      lng: center.lng,
    };

    const carLen = 6.2 * scale;
    const carW = 3.0 * scale;
    const offsets = [3.6 * scale, -3.6 * scale];
    const carBase = 4.2 + baseLiftM;

    for (const fwd of offsets) {
      // 하부 붉은 차체
      extrusions.push({
        type: "Feature",
        properties: {
          ...propsBase,
          color: "#dc2626",
          base: Number(carBase.toFixed(2)),
          height: Number((carBase + 1.5 * scale).toFixed(2)),
        },
        geometry: {
          type: "Polygon",
          coordinates: [orientedBoxRing(center.lat, center.lng, center.headingDeg, carLen, carW, fwd, 0)],
        },
      });
      // 파노라마 다크 글라스 객실
      extrusions.push({
        type: "Feature",
        properties: {
          ...propsBase,
          color: "#1e293b",
          base: Number((carBase + 1.5 * scale).toFixed(2)),
          height: Number((carBase + 2.75 * scale).toFixed(2)),
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            orientedBoxRing(center.lat, center.lng, center.headingDeg, carLen * 0.96, carW * 0.96, fwd, 0),
          ],
        },
      });
      // 황금빛 산삼 지붕 띠
      extrusions.push({
        type: "Feature",
        properties: {
          ...propsBase,
          color: "#f59e0b",
          base: Number((carBase + 2.75 * scale).toFixed(2)),
          height: Number((carBase + 3.2 * scale).toFixed(2)),
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            orientedBoxRing(center.lat, center.lng, center.headingDeg, carLen * 0.86, carW * 0.88, fwd, 0),
          ],
        },
      });
    }

    // 선두부 LED 라이트바
    extrusions.push({
      type: "Feature",
      properties: {
        ...propsBase,
        color: "#fef08a",
        base: Number((carBase + 1.1 * scale).toFixed(2)),
        height: Number((carBase + 1.85 * scale).toFixed(2)),
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          orientedBoxRing(
            center.lat,
            center.lng,
            center.headingDeg,
            0.9 * scale,
            carW * 0.78,
            6.75 * scale,
            0,
          ),
        ],
      },
    });

    labels.push({
      type: "Feature",
      properties: {
        ...propsBase,
        label: train.label,
      },
      geometry: {
        type: "Point",
        coordinates: [center.lng, center.lat],
      },
    });
  }

  return {
    extrusions: { type: "FeatureCollection", features: extrusions },
    labels: { type: "FeatureCollection", features: labels },
  };
}

// ── 지리산 고도별 특산물 생태 단면 데이터 ───────────────────────────────────

export interface AltitudeEcologyBand {
  id: "basin" | "midslope" | "sansam" | "alpine";
  eleRange: string;
  zoneLabel: string;
  cropLabel: string;
  desc: string;
  color: string;
  highlight?: boolean;
  focus: {
    lat: number;
    lng: number;
    zoom: number;
    pitch: number;
    bearing: number;
  };
}

export const ALTITUDE_ECOLOGY_BANDS: readonly AltitudeEcologyBand[] = [
  {
    id: "basin",
    eleRange: "180~300m",
    zoneLabel: "위천 분지·평야",
    cropLabel: "함양 양파 · 쌀",
    desc: "연 54,678톤 · 게르마늄 평야",
    color: "#ea580c",
    focus: { lat: 35.524, lng: 127.765, zoom: 13.0, pitch: 52, bearing: -14 },
  },
  {
    id: "midslope",
    eleRange: "300~550m",
    zoneLabel: "중산간·구릉",
    cropLabel: "수동 사과 · 오미자 · 곶감",
    desc: "고랭지 큰 일교차 · 고당도",
    color: "#dc2626",
    focus: { lat: 35.575, lng: 127.785, zoom: 12.8, pitch: 54, bearing: 10 },
  },
  {
    id: "sansam",
    eleRange: "500~950m",
    zoneLabel: "게르마늄 깊은 숲",
    cropLabel: "함양 산양삼 (지리적표시)",
    desc: "207임가 · 556.4ha 전국 대표",
    color: "#d97706",
    highlight: true,
    focus: { lat: 35.6015, lng: 127.6942, zoom: 13.8, pitch: 58, bearing: -145 },
  },
  {
    id: "alpine",
    eleRange: "1,200~1,915m",
    zoneLabel: "백두대간·아고산",
    cropLabel: "지리산 천왕봉 · 칠선계곡",
    desc: "국립공원 원시림 · 운해",
    color: "#0f766e",
    focus: { lat: 35.362, lng: 127.702, zoom: 12.4, pitch: 60, bearing: 162 },
  },
];
