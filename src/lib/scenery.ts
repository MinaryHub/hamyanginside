import type { ExpressionSpecification } from "maplibre-gl";
import type { MoodSpec, ResolvedMood } from "./map3d";
import { HERITAGE_3D_MONUMENTS } from "./heritage3dMesh";

/**
 * 함양군 사계절 풍광 · 천년숲 상림 3D 수목 · 백두대간 봉우리 · 산안개 연출 엔진.
 *
 * 지리산·덕유산·백운산에 둘러싸인 산악 분지와 위천·엄천강·화림동 계곡,
 * 상림공원 천년숲과 개평한옥마을의 분위기를 도시형 회색 지도가 아닌
 * 자연스럽고 깊이 있는 한국 산수 팔레트로 표현한다.
 */

export type HamyangSeason = "auto" | "spring" | "summer" | "autumn" | "winter";
export type ResolvedSeason = "spring" | "summer" | "autumn" | "winter";

export interface SeasonMeta {
  label: string;
  shortLabel: string;
  subtitle: string;
  emoji: string;
}

export const SEASON_META: Record<ResolvedSeason, SeasonMeta> = {
  spring: {
    label: "봄 · 벚꽃·신록",
    shortLabel: "봄",
    subtitle: "벚꽃과 연둣빛 신록",
    emoji: "🌸",
  },
  summer: {
    label: "여름 · 지리산 녹음",
    shortLabel: "여름",
    subtitle: "짙은 지리산 녹음·맑은 계곡",
    emoji: "🌿",
  },
  autumn: {
    label: "가을 · 상림 단풍",
    shortLabel: "가을",
    subtitle: "상림 단풍과 억새 금빛",
    emoji: "🍁",
  },
  winter: {
    label: "겨울 · 솔빛 설경",
    shortLabel: "겨울",
    subtitle: "푸른 소나무와 능선 서리",
    emoji: "❄️",
  },
};

export function resolveHamyangSeason(
  season: HamyangSeason,
  date: Date = new Date(),
): ResolvedSeason {
  if (season !== "auto") return season;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    month: "numeric",
  }).formatToParts(date);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 6);
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

interface SeasonDayOverride {
  background: string;
  residential: string;
  landMisc: string;
  wood: string;
  park: string;
  grass: string;
  water: string;
  waterLine: string;
  hillshadeHighlight: string;
  hillshadeShadow: string;
  hillshadeAccent: string;
  skyColor: string;
  horizonColor: string;
  fogColor: string;
  farFadeColor: string;
  borderCore: string;
  borderGlow: string;
  labelText: string;
  labelHalo: string;
  placeText: string;
  waterLabel: string;
}

const DAY_OVERRIDES: Record<ResolvedSeason, SeasonDayOverride> = {
  summer: {
    background: "#b7d3b4",
    residential: "#e7e1d5",
    landMisc: "#c7d9c2",
    wood: "#6fa67c",
    park: "#5b9a6c",
    grass: "#9ec998",
    water: "#5bb2d1",
    waterLine: "#3896ba",
    hillshadeHighlight: "#f6fce8",
    hillshadeShadow: "#1b3a2f",
    hillshadeAccent: "#2f5d4b",
    skyColor: "#3d95df",
    horizonColor: "#d3eef5",
    fogColor: "#daece6",
    farFadeColor: "#dce9e4",
    borderCore: "#0f766e",
    borderGlow: "#5eead4",
    labelText: "#284239",
    labelHalo: "#f3f7f2",
    placeText: "#183329",
    waterLabel: "#1e6180",
  },
  spring: {
    background: "#c3dab6",
    residential: "#eae4d8",
    landMisc: "#d0e0c6",
    wood: "#7eb37d",
    park: "#6ca970",
    grass: "#afd49b",
    water: "#63b7d4",
    waterLine: "#3f9cc0",
    hillshadeHighlight: "#fcfff0",
    hillshadeShadow: "#224234",
    hillshadeAccent: "#3b6b52",
    skyColor: "#4da3e8",
    horizonColor: "#e2f2f7",
    fogColor: "#e5f0ea",
    farFadeColor: "#e3ece6",
    borderCore: "#0d9488",
    borderGlow: "#99f6e4",
    labelText: "#31473a",
    labelHalo: "#f7f8f4",
    placeText: "#1d382e",
    waterLabel: "#236884",
  },
  autumn: {
    background: "#b9c5a6",
    residential: "#e6dfd2",
    landMisc: "#c8ceb5",
    wood: "#8f8d58",
    park: "#ba6d42",
    grass: "#c7bf8c",
    water: "#57a6c6",
    waterLine: "#3789ad",
    hillshadeHighlight: "#fff4d9",
    hillshadeShadow: "#2e3526",
    hillshadeAccent: "#595238",
    skyColor: "#3888db",
    horizonColor: "#e8ecf2",
    fogColor: "#e4e3d4",
    farFadeColor: "#dfe0d0",
    borderCore: "#b45309",
    borderGlow: "#fdba74",
    labelText: "#3f3828",
    labelHalo: "#f7f4ec",
    placeText: "#2c251a",
    waterLabel: "#236180",
  },
  winter: {
    background: "#c4d6d1",
    residential: "#e5e3dc",
    landMisc: "#cddad6",
    wood: "#6e9485",
    park: "#5e8779",
    grass: "#a9bfb8",
    water: "#5caac8",
    waterLine: "#3b8eb2",
    hillshadeHighlight: "#ffffff",
    hillshadeShadow: "#1f3a4a",
    hillshadeAccent: "#3a5a6e",
    skyColor: "#4091dc",
    horizonColor: "#dcedf8",
    fogColor: "#dce9ee",
    farFadeColor: "#d8e5ea",
    borderCore: "#0f766e",
    borderGlow: "#67e8f9",
    labelText: "#2c424b",
    labelHalo: "#f3f7f8",
    placeText: "#19303b",
    waterLabel: "#226584",
  },
};

const SUNSET_WOOD: Record<ResolvedSeason, string> = {
  spring: "#74946e",
  summer: "#698a6c",
  autumn: "#8a7a4f",
  winter: "#67827d",
};

const SUNSET_PARK: Record<ResolvedSeason, string> = {
  spring: "#648a64",
  summer: "#5a7f60",
  autumn: "#a6623d",
  winter: "#5b7773",
};

const SUNSET_GRASS: Record<ResolvedSeason, string> = {
  spring: "#9ab288",
  summer: "#8ca684",
  autumn: "#b3a074",
  winter: "#93a8a3",
};

const NIGHT_WOOD: Record<ResolvedSeason, string> = {
  spring: "#152b28",
  summer: "#132c27",
  autumn: "#222429",
  winter: "#14262e",
};

const NIGHT_PARK: Record<ResolvedSeason, string> = {
  spring: "#16302b",
  summer: "#14312b",
  autumn: "#26262a",
  winter: "#152932",
};

/** 기본 조명 스펙에 함양 사계절 자연 팔레트를 입힌다 */
export function applySeasonToMood(mood: MoodSpec, season: ResolvedSeason): MoodSpec {
  if (mood.id === "twin") return mood;

  if (mood.id === "night") {
    return {
      ...mood,
      base: {
        ...mood.base,
        wood: NIGHT_WOOD[season],
        park: NIGHT_PARK[season],
        water: "#123452",
        waterLine: "#235a85",
      },
    };
  }

  if (mood.id === "sunset") {
    return {
      ...mood,
      skyColor: "#2b427a",
      horizonColor: "#f59d6e",
      fogColor: "#eed4c4",
      farFadeColor: "#ead6cb",
      hillshadeHighlight: "#ffdfb4",
      hillshadeShadow: "#2c3252",
      hillshadeAccent: "#525072",
      borderCore: "#d97706",
      borderGlow: "#fdba74",
      base: {
        ...mood.base,
        background: season === "autumn" ? "#b8b9a0" : "#b8c5b6",
        residential: "#eae0d7",
        landMisc: season === "autumn" ? "#c5c3ab" : "#c7cfc4",
        wood: SUNSET_WOOD[season],
        park: SUNSET_PARK[season],
        grass: SUNSET_GRASS[season],
        water: "#6c96bd",
        waterLine: "#4f7ba6",
        labelText: "#564952",
        labelHalo: "#f5eee8",
        placeText: "#362b38",
        waterLabel: "#3e648a",
      },
    };
  }

  const ov = DAY_OVERRIDES[season];
  return {
    ...mood,
    skyColor: ov.skyColor,
    horizonColor: ov.horizonColor,
    fogColor: ov.fogColor,
    farFadeColor: ov.farFadeColor,
    hillshadeHighlight: ov.hillshadeHighlight,
    hillshadeShadow: ov.hillshadeShadow,
    hillshadeAccent: ov.hillshadeAccent,
    borderCore: ov.borderCore,
    borderGlow: ov.borderGlow,
    fogGroundBlend: season === "winter" ? 0.58 : 0.6,
    base: {
      ...mood.base,
      background: ov.background,
      residential: ov.residential,
      landMisc: ov.landMisc,
      wood: ov.wood,
      park: ov.park,
      grass: ov.grass,
      water: ov.water,
      waterLine: ov.waterLine,
      labelText: ov.labelText,
      labelHalo: ov.labelHalo,
      placeText: ov.placeText,
      waterLabel: ov.waterLabel,
      roadMajorCasing: "#cbd0c8",
      roadMidCasing: "#d7dcd2",
      roadMinorCasing: "#dde1d8",
    },
  };
}

/** 3D 수목 수관 색상 표현식 — 상록 소나무(evergreen=1)는 사계절 내내 푸르고 활엽수(0)는 계절을 탄다 */
export function canopyColorExpr(
  mood: ResolvedMood,
  season: ResolvedSeason,
): ExpressionSpecification {
  if (mood === "twin") {
    return [
      "case",
      ["==", ["get", "evergreen"], 1],
      "#0a4658",
      ["match", ["get", "v"], 0, "#0c4a5e", 1, "#0f5c70", "#0b3d4f"],
    ];
  }
  if (mood === "night") {
    return [
      "case",
      ["==", ["get", "evergreen"], 1],
      "#132623",
      ["match", ["get", "v"], 0, "#182c2a", 1, "#1f3330", "#162826"],
    ];
  }
  if (mood === "sunset") {
    switch (season) {
      case "spring":
        return [
          "case",
          ["==", ["get", "evergreen"], 1],
          "#2d5041",
          ["match", ["get", "v"], 0, "#648e58", 1, "#799f62", "#e0a3ad"],
        ];
      case "summer":
        return [
          "case",
          ["==", ["get", "evergreen"], 1],
          "#284a3c",
          ["match", ["get", "v"], 0, "#396e4b", 1, "#4a7f56", "#2c5b40"],
        ];
      case "autumn":
        return [
          "case",
          ["==", ["get", "evergreen"], 1],
          "#2c4c3d",
          ["match", ["get", "v"], 0, "#b8452e", 1, "#cc7432", "#d69c40"],
        ];
      case "winter":
        return [
          "case",
          ["==", ["get", "evergreen"], 1],
          "#2d4a43",
          ["match", ["get", "v"], 0, "#5a726c", 1, "#758886", "#bdcad0"],
        ];
    }
  }

  switch (season) {
    case "spring":
      return [
        "case",
        ["==", ["get", "evergreen"], 1],
        "#2f5d47",
        ["match", ["get", "v"], 0, "#6fb365", 1, "#88c474", "#f3b6c6"],
      ];
    case "summer":
      return [
        "case",
        ["==", ["get", "evergreen"], 1],
        "#2b5842",
        ["match", ["get", "v"], 0, "#3b8054", 1, "#4c9462", "#2f6e49"],
      ];
    case "autumn":
      return [
        "case",
        ["==", ["get", "evergreen"], 1],
        "#2f5d47",
        ["match", ["get", "v"], 0, "#c84b31", 1, "#df8534", "#e6b347"],
      ];
    case "winter":
      return [
        "case",
        ["==", ["get", "evergreen"], 1],
        "#325d4c",
        ["match", ["get", "v"], 0, "#5a7c70", 1, "#7a958b", "#cbd8d9"],
      ];
  }
}

export interface OreuGoPeak {
  id: string;
  rank: number;
  name: string;
  eleM: number;
  dong: string;
  lat: number;
  lng: number;
  desc: string;
}

/**
 * 「오르GO 함양」 해발 1,000m 이상 15대 명산 정본 목록.
 * 함양군 산악관광 완등 인증 대상 15봉(경계·능선 검증 좌표).
 */
export const OREUGO_15_PEAKS: readonly OreuGoPeak[] = [
  { id: "oreugo-jirisan", rank: 1, name: "지리산 천왕봉", eleM: 1915, dong: "마천면", lat: 35.337216, lng: 127.730998, desc: "국립공원 1호 최고봉 · 백무동·칠선계곡 기점" },
  { id: "oreugo-namdeogyu", rank: 2, name: "남덕유산", eleM: 1507, dong: "서상면", lat: 35.766, lng: 127.671, desc: "덕유산국립공원 최고봉 · 영각사 기점 설경·운해" },
  { id: "oreugo-geumwon", rank: 3, name: "금원산", eleM: 1353, dong: "안의면", lat: 35.7285, lng: 127.758, desc: "용추·유안청계곡과 기암괴석이 어우러진 고봉" },
  { id: "oreugo-gibaek", rank: 4, name: "기백산", eleM: 1331, dong: "안의면", lat: 35.7146, lng: 127.7728, desc: "누룩덤 바위 능선과 용추계곡 심진동을 품은 명산" },
  { id: "oreugo-wolbong", rank: 5, name: "월봉산", eleM: 1279, dong: "서상면", lat: 35.7292, lng: 127.7162, desc: "남덕유산과 수망령으로 이어지는 암릉 조망봉" },
  { id: "oreugo-baegun", rank: 6, name: "백운산", eleM: 1279, dong: "백전면", lat: 35.621, lng: 127.6429, desc: "백두대간 주능선 · 백전 오미자·산양삼 주산지" },
  { id: "oreugo-samjeong", rank: 7, name: "삼정산", eleM: 1261, dong: "마천면", lat: 35.3685, lng: 127.6415, desc: "영원사·상무주암 등 지리산 7암자 순례길 명산" },
  { id: "oreugo-daebong", rank: 8, name: "대봉산", eleM: 1254, dong: "병곡·서하면", lat: 35.5968, lng: 127.689, desc: "산삼휴양밸리 3.93km 모노레일과 천왕봉·계관봉" },
  { id: "oreugo-hwangseok", rank: 9, name: "황석산", eleM: 1190, dong: "서하면", lat: 35.662, lng: 127.7795, desc: "사적 황석산성 호국 유적과 가을 억새 암릉" },
  { id: "oreugo-sambong", rank: 10, name: "삼봉산", eleM: 1187, dong: "함양읍", lat: 35.4478, lng: 127.6685, desc: "금강소나무숲과 오도재·지리산 주능선 파노라마" },
  { id: "oreugo-geomang", rank: 11, name: "거망산", eleM: 1184, dong: "서하면", lat: 35.6757, lng: 127.7423, desc: "화림동 계곡 상류 · 은빛 억새 능선 종주 코스" },
  { id: "oreugo-wabul", rank: 12, name: "와불산", eleM: 1161, dong: "휴천면", lat: 35.4051, lng: 127.7585, desc: "벽송사·서암정사를 품은 누운 부처 형상 능선" },
  { id: "oreugo-yeongchwi", rank: 13, name: "영취산", eleM: 1076, dong: "서상면", lat: 35.678935, lng: 127.63928, desc: "백두대간·금남호남정맥 분기점 · 덕유~백운 조망" },
  { id: "oreugo-dosung", rank: 14, name: "도숭산", eleM: 1044, dong: "지곡·병곡면", lat: 35.597, lng: 127.7185, desc: "대봉산 동측 울창한 소나무 숲 산림욕 능선" },
  { id: "oreugo-gamtu", rank: 15, name: "감투산", eleM: 1036, dong: "병곡·백전면", lat: 35.5977, lng: 127.6614, desc: "원통재(빼빼재) 인접 백두대간 최단 조망 봉우리" },
];

export interface ScenicPeak {
  id: string;
  name: string;
  eleM: number;
  lat: number;
  lng: number;
  kind: "peak" | "valley";
  oreugo?: boolean;
  rank?: number;
  dong?: string;
  desc?: string;
}

/** 함양군 「오르GO 함양」 15대 명산 · 주요 고개 · 대관림/계곡 라벨 */
export const HAMYANG_SCENIC_PEAKS: readonly ScenicPeak[] = [
  ...OREUGO_15_PEAKS.map((p) => ({
    id: p.id,
    name: p.name,
    eleM: p.eleM,
    lat: p.lat,
    lng: p.lng,
    kind: "peak" as const,
    oreugo: true,
    rank: p.rank,
    dong: p.dong,
    desc: p.desc,
  })),
  { id: "peak-odojae", name: "오도재", eleM: 773, lat: 35.444514, lng: 127.700303, kind: "peak" },
  { id: "peak-yuksim", name: "육십령", eleM: 734, lat: 35.718546, lng: 127.661132, kind: "peak" },
  { id: "val-sangnim", name: "천년숲 상림", eleM: 185, lat: 35.527705, lng: 127.717528, kind: "valley" },
  { id: "val-harim", name: "하림공원 (대관림)", eleM: 170, lat: 35.511328, lng: 127.739131, kind: "valley" },
  { id: "val-hwarimdong", name: "화림동 계곡", eleM: 300, lat: 35.6245, lng: 127.758, kind: "valley" },
  { id: "val-eomcheon", name: "엄천강 · 지리산 계곡", eleM: 280, lat: 35.424, lng: 127.744, kind: "valley" },
];

export function buildScenicPeaksGeoJSON(): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: HAMYANG_SCENIC_PEAKS.map((p) => ({
      type: "Feature",
      properties: {
        id: p.id,
        name: p.name,
        eleM: p.eleM,
        kind: p.kind,
        oreugo: Boolean(p.oreugo),
        rank: p.rank ?? 0,
        dong: p.dong ?? "",
        desc: p.oreugo
          ? `[오르GO 함양 ${p.rank}봉] ${p.dong} · 해발 ${p.eleM.toLocaleString("ko-KR")}m · ${p.desc}`
          : p.kind === "peak"
            ? `해발 ${p.eleM.toLocaleString("ko-KR")}m · 함양 대표 고개·봉우리`
            : `해발 ${p.eleM.toLocaleString("ko-KR")}m · 함양 대표 숲·계곡`,
        lat: p.lat,
        lng: p.lng,
        label:
          p.kind === "peak"
            ? `▲ ${p.name}\n${p.eleM.toLocaleString("ko-KR")}m`
            : p.name,
      },
      geometry: {
        type: "Point",
        coordinates: [p.lng, p.lat],
      },
    })),
  };
}

/** 「오르GO 함양」 15대 명산 클릭·호버 마커용 GeoJSON Point 소스 */
export function buildOreuGoPeaksGeoJSON(): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: OREUGO_15_PEAKS.map((p) => ({
      type: "Feature",
      properties: {
        id: p.id,
        rank: p.rank,
        name: p.name,
        eleM: p.eleM,
        dong: p.dong,
        desc: `[오르GO 함양 ${p.rank}봉] ${p.dong} · 해발 ${p.eleM.toLocaleString("ko-KR")}m · ${p.desc}`,
        shortDesc: `${p.dong} · 해발 ${p.eleM.toLocaleString("ko-KR")}m · ${p.desc}`,
        lat: p.lat,
        lng: p.lng,
      },
      geometry: {
        type: "Point",
        coordinates: [p.lng, p.lat],
      },
    })),
  };
}

/** 산안개·운해가 머무는 함양 대표 계곡·능선 앵커 좌표 */
export interface ValleyMistAnchor {
  id: string;
  name: string;
  lat: number;
  lng: number;
  scale: number;
  alpha: number;
}

export const VALLEY_MIST_ANCHORS: readonly ValleyMistAnchor[] = [
  { id: "mist-baekmudong", name: "지리산 백무동", lat: 35.3509, lng: 127.6781, scale: 1.25, alpha: 0.9 },
  { id: "mist-chilseon", name: "칠선계곡", lat: 35.3894, lng: 127.6962, scale: 1.15, alpha: 0.85 },
  { id: "mist-odojae", name: "오도재·지안재", lat: 35.458, lng: 127.7015, scale: 1.05, alpha: 0.82 },
  { id: "mist-sangnim", name: "상림 위천변", lat: 35.5277, lng: 127.7175, scale: 0.9, alpha: 0.58 },
  { id: "mist-hwarimdong", name: "화림동 계곡", lat: 35.6265, lng: 127.752, scale: 1.05, alpha: 0.72 },
  { id: "mist-yongchu", name: "용추계곡", lat: 35.6871, lng: 127.7639, scale: 1.1, alpha: 0.8 },
  { id: "mist-daebong", name: "대봉산 능선", lat: 35.6037, lng: 127.6955, scale: 1.2, alpha: 0.86 },
];

/** 일출·새벽 골짜기에 층층이 깔리는 지리산·대봉산 운해(Sea of Clouds) 앵커 */
export const SEA_OF_CLOUDS_ANCHORS: readonly ValleyMistAnchor[] = [
  { id: "cloud-odojae-south", name: "오도재 남측 계곡", lat: 35.432, lng: 127.698, scale: 1.35, alpha: 0.92 },
  { id: "cloud-macheon-eomcheon", name: "마천 엄천강", lat: 35.402, lng: 127.676, scale: 1.5, alpha: 0.88 },
  { id: "cloud-chilseon-baekmu", name: "칠선·백무동", lat: 35.365, lng: 127.688, scale: 1.4, alpha: 0.95 },
  { id: "cloud-daebong-valley", name: "대봉산 골짜기", lat: 35.595, lng: 127.71, scale: 1.25, alpha: 0.8 },
];

const RAD = Math.PI / 180;
const HAMYANG_LAT = 35.5205;
const LAT_DEG_PER_M = 1 / 111_320;
const LNG_DEG_PER_M = 1 / (111_320 * Math.cos(HAMYANG_LAT * RAD));

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildBuildingHash(buildings?: GeoJSON.FeatureCollection | null) {
  const map = new Map<string, [number, number][]>();
  if (!buildings) return map;
  const CELL = 0.00025;
  for (const f of buildings.features) {
    if (f.geometry?.type !== "Polygon") continue;
    const ring = f.geometry.coordinates[0];
    if (!ring || ring.length < 4) continue;
    let sx = 0;
    let sy = 0;
    const n = ring.length - 1;
    for (let i = 0; i < n; i++) {
      sx += ring[i][0];
      sy += ring[i][1];
    }
    const cx = sx / n;
    const cy = sy / n;
    const key = `${Math.floor(cx / CELL)},${Math.floor(cy / CELL)}`;
    let bucket = map.get(key);
    if (!bucket) {
      bucket = [];
      map.set(key, bucket);
    }
    bucket.push([cx, cy]);
  }
  return map;
}

function isNearBuilding(
  hash: Map<string, [number, number][]>,
  lng: number,
  lat: number,
  minDistM = 16,
): boolean {
  if (hash.size === 0) return false;
  const CELL = 0.00025;
  const ix = Math.floor(lng / CELL);
  const iy = Math.floor(lat / CELL);
  const minDistSq = minDistM * minDistM;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const bucket = hash.get(`${ix + dx},${iy + dy}`);
      if (!bucket) continue;
      for (const [bx, by] of bucket) {
        const mx = (lng - bx) / LNG_DEG_PER_M;
        const my = (lat - by) / LAT_DEG_PER_M;
        if (mx * mx + my * my < minDistSq) return true;
      }
    }
  }
  return false;
}

export interface ForestTreeInstance {
  id: number;
  lat: number;
  lng: number;
  /** 0=적송(소나무), 1=느티나무(활엽 거목), 2=단풍나무(계절/봄꽃), 3=구상나무·전나무(고산 침엽) */
  species: 0 | 1 | 2 | 3;
  radiusM: number;
  heightM: number;
  yawRad: number;
  hueVar: number;
  blossomSeed: number;
}

function pickSpecies(
  rand: () => number,
  w0: number,
  w1: number,
  w2: number,
  w3: number,
): 0 | 1 | 2 | 3 {
  const total = w0 + w1 + w2 + w3;
  const x = rand() * total;
  if (x < w0) return 0;
  if (x < w0 + w1) return 1;
  if (x < w0 + w1 + w2) return 2;
  return 3;
}

/**
 * 상림 천년숲 · 개평한옥마을 · 남계서원 · 화림동 정자숲 · 주요 계곡/고산 능선에
 * 실제 건물 및 정밀 3D 건축물과 겹치지 않는 다종(적송·느티·단풍·구상나무) 3D 수목 인스턴스를 생성한다.
 */
export function buildScenicForestTrees(
  buildings?: GeoJSON.FeatureCollection | null,
): ForestTreeInstance[] {
  const rand = seededRng(20261221);
  const bHash = buildBuildingHash(buildings);
  const trees: ForestTreeInstance[] = [];
  let nextId = 1;

  const isInsideMonument = (lng: number, lat: number): boolean => {
    for (const m of HERITAGE_3D_MONUMENTS) {
      // 정밀 3D 건축물 외곽 바로 바깥부터 자연스럽게 감싸도록 최소 여유(footprintRadiusM + 12m)만 둔다
      const clearM = m.footprintRadiusM + 12;
      const dx = (lng - m.lng) / LNG_DEG_PER_M;
      const dy = (lat - m.lat) / LAT_DEG_PER_M;
      if (dx * dx + dy * dy < clearM * clearM) return true;
    }
    return false;
  };

  const sampleSize = (isOldGrowthProb: number) => {
    const roll = rand();
    if (roll < isOldGrowthProb) {
      // 노거수·상층 수관
      return { r: 6.2 + rand() * 3.1, h: 12.6 + rand() * 5.0 };
    }
    if (roll < isOldGrowthProb + 0.56) {
      // 중층 성목
      return { r: 4.4 + rand() * 2.4, h: 8.2 + rand() * 3.8 };
    }
    // 하층 어린 나무(자연스러운 층위감)
    return { r: 3.1 + rand() * 1.8, h: 4.8 + rand() * 2.6 };
  };

  const pushTree = (
    lat: number,
    lng: number,
    species: 0 | 1 | 2 | 3,
    oldGrowthProb = 0.28,
  ) => {
    if (isInsideMonument(lng, lat)) return;
    const { r, h } = sampleSize(oldGrowthProb);
    const bClear = Math.max(12, r * 1.1 + 4.5);
    if (isNearBuilding(bHash, lng, lat, bClear)) return;

    const adjH = species === 3 ? h * 1.18 : species === 2 ? h * 0.88 : h;
    const adjR = species === 3 ? r * 0.72 : species === 1 ? r * 1.08 : r;

    trees.push({
      id: nextId++,
      lat,
      lng,
      species,
      radiusM: Number(adjR.toFixed(2)),
      heightM: Number(adjH.toFixed(2)),
      yawRad: rand() * Math.PI * 2,
      hueVar: rand() * 2 - 1,
      blossomSeed: rand(),
    });
  };

  // 1) 천년숲 상림공원 회랑 — 위천 동쪽 제방을 따라 이어지는 울창한 1.6km 숲 띠 (~310그루)
  for (let i = 0; i < 310; i++) {
    const t = rand();
    const lat = 35.5228 + t * (35.5328 - 35.5228);
    const centerLng = 127.71725 - t * 0.00055 + Math.sin(t * Math.PI) * 0.00028;
    const lng = centerLng + (rand() - 0.5) * 0.00165;
    const sp = pickSpecies(rand, 0.2, 0.45, 0.35, 0);
    pushTree(lat, lng, sp, 0.34);
  }

  // 2) 개평한옥마을 외곽 송림·대숲 둘레 (~58그루)
  const gpLat = 35.56465;
  const gpLng = 127.76553;
  for (let i = 0; i < 58; i++) {
    const ang = rand() * Math.PI * 2;
    const distM = 62 + rand() * 175;
    const lat = gpLat + Math.sin(ang) * distM * LAT_DEG_PER_M;
    const lng = gpLng + Math.cos(ang) * distM * LNG_DEG_PER_M;
    const sp = pickSpecies(rand, 0.55, 0.25, 0.2, 0);
    pushTree(lat, lng, sp, 0.26);
  }

  // 3) 남계서원 주변 송림·단풍숲 (~54그루, 담장 바깥 54m부터 자연스럽게 감쌈)
  const ngLat = 35.548977;
  const ngLng = 127.783512;
  for (let i = 0; i < 54; i++) {
    const ang = rand() * Math.PI * 2;
    const distM = 55 + rand() * 120;
    const lat = ngLat + Math.sin(ang) * distM * LAT_DEG_PER_M;
    const lng = ngLng + Math.cos(ang) * distM * LNG_DEG_PER_M;
    const sp = pickSpecies(rand, 0.5, 0.2, 0.3, 0);
    pushTree(lat, lng, sp, 0.28);
  }

  // 4) 화림동 계곡 정자숲 (거연정·군자정·동호정·농월정·광풍루, 각 ~19그루)
  const hwarimCenters: [number, number][] = [
    [35.627962, 127.737277],
    [35.625643, 127.738585],
    [35.620529, 127.751836],
    [35.628697, 127.784104],
    [35.629244, 127.812889],
  ];
  for (const [clat, clng] of hwarimCenters) {
    for (let i = 0; i < 19; i++) {
      const ang = rand() * Math.PI * 2;
      const distM = 36 + rand() * 98;
      const lat = clat + Math.sin(ang) * distM * LAT_DEG_PER_M;
      const lng = clng + Math.cos(ang) * distM * LNG_DEG_PER_M;
      const sp = pickSpecies(rand, 0.45, 0.2, 0.35, 0);
      pushTree(lat, lng, sp, 0.25);
    }
  }

  // 5) 대봉산 · 용추계곡 · 칠선계곡 · 오도재 · 지리산 백무동 고산 산림 (~180그루)
  const scenicHubs: [number, number][] = [
    [35.603682, 127.695533],
    [35.687084, 127.763939],
    [35.389438, 127.696191],
    [35.444514, 127.700303],
    [35.350935, 127.678128],
  ];
  for (const [clat, clng] of scenicHubs) {
    for (let i = 0; i < 36; i++) {
      const ang = rand() * Math.PI * 2;
      const distM = 46 + rand() * 165;
      const lat = clat + Math.sin(ang) * distM * LAT_DEG_PER_M;
      const lng = clng + Math.cos(ang) * distM * LNG_DEG_PER_M;
      const sp = pickSpecies(rand, 0.35, 0.0, 0.25, 0.4);
      pushTree(lat, lng, sp, 0.3);
    }
  }

  // 6) 하림공원(수구막이숲) & 위천 대관림 수변 회랑 (~85그루)
  const harimLat = 35.511328;
  const harimLng = 127.739131;
  for (let i = 0; i < 45; i++) {
    const ang = rand() * Math.PI * 2;
    const distM = 25 + rand() * 90;
    const lat = harimLat + Math.sin(ang) * distM * LAT_DEG_PER_M;
    const lng = harimLng + Math.cos(ang) * distM * LNG_DEG_PER_M;
    const sp = pickSpecies(rand, 0.25, 0.45, 0.3, 0);
    pushTree(lat, lng, sp, 0.32);
  }
  // 상림 남단(35.5228, 127.7185) → 하림공원(35.5115, 127.7385) 위천 제방 대관림 생태축 연결 띠
  for (let i = 0; i < 40; i++) {
    const t = rand();
    const baseLat = 35.5228 + t * (35.5115 - 35.5228);
    const baseLng = 127.7185 + t * (127.7385 - 127.7185) + Math.sin(t * Math.PI) * 0.0009;
    const lat = baseLat + (rand() - 0.5) * 0.00075;
    const lng = baseLng + (rand() - 0.5) * 0.00095;
    const sp = pickSpecies(rand, 0.2, 0.5, 0.3, 0);
    pushTree(lat, lng, sp, 0.26);
  }

  return trees;
}

/** 부드러운 블러 원형 바닥 그림자용 GeoJSON Point 소스 */
export function buildScenicForestShadowsGeoJSON(
  trees: readonly ForestTreeInstance[],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: trees.map((t) => ({
      type: "Feature",
      properties: {
        r: Number(t.radiusM.toFixed(1)),
      },
      geometry: {
        type: "Point",
        coordinates: [t.lng, t.lat],
      },
    })),
  };
}
