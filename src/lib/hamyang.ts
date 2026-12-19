import { DONG_POPULATION } from "./population";

export const HAMYANG = {
  name: "함양군",
  center: { lat: 35.5205, lng: 127.7252 },
  /** 기상청 단기예보·초단기 격자 (함양군청 기준, 35.5205 / 127.7252) */
  grid: { nx: 74, ny: 82 },
  /** 함양군 행정구역 외접 사각형 (WGS84) */
  bbox: { minX: 127.575, maxX: 127.888, minY: 35.305, maxY: 35.782 },
  defaultRadius: 6000,
} as const;

/** 인접 시·군 포함 탐색 범위 (거창·산청·남원·장수) */
export const NEIGHBOR_BBOX = {
  minX: 127.44,
  maxX: 128.02,
  minY: 35.2,
  maxY: 35.87,
} as const;

export function clampToNeighbor(
  lat: number,
  lng: number,
): { lat: number; lng: number } {
  return {
    lat: Math.min(NEIGHBOR_BBOX.maxY, Math.max(NEIGHBOR_BBOX.minY, lat)),
    lng: Math.min(NEIGHBOR_BBOX.maxX, Math.max(NEIGHBOR_BBOX.minX, lng)),
  };
}

/** 3D 지도 벡터 레이어·건물 필터링용 인접 포함 경계 폴리곤 */
export const NEIGHBOR_POLYGON: GeoJSON.Feature<GeoJSON.Polygon> = {
  type: "Feature",
  properties: {},
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [NEIGHBOR_BBOX.minX, NEIGHBOR_BBOX.minY],
        [NEIGHBOR_BBOX.maxX, NEIGHBOR_BBOX.minY],
        [NEIGHBOR_BBOX.maxX, NEIGHBOR_BBOX.maxY],
        [NEIGHBOR_BBOX.minX, NEIGHBOR_BBOX.maxY],
        [NEIGHBOR_BBOX.minX, NEIGHBOR_BBOX.minY],
      ],
    ],
  },
};

/** 함양군 11개 읍·면 목록 및 무게중심·인구 */
export const DONGS = DONG_POPULATION;

/** 함양군 주요 랜드마크 (Nominatim 실측 좌표 검증) */
export const LANDMARKS: { name: string; lat: number; lng: number; desc: string }[] = [
  { name: "상림공원", lat: 35.527705, lng: 127.717528, desc: "천년 숲 · 함양 대표 공원" },
  { name: "함양군청", lat: 35.520542, lng: 127.725184, desc: "함양군 행정 중심" },
  { name: "남계서원", lat: 35.548977, lng: 127.783512, desc: "유네스코 세계유산 서원" },
  { name: "개평한옥마을", lat: 35.56465, lng: 127.76553, desc: "일두 정여창 고택 · 한옥마을" },
  { name: "대봉산 휴양밸리", lat: 35.603682, lng: 127.695533, desc: "산악 모노레일 · 짚라인" },
  { name: "지리산 백무동", lat: 35.350935, lng: 127.678128, desc: "지리산 천왕봉 북부 탐방 기점" },
  { name: "거연정·화림동계곡", lat: 35.626552, lng: 127.737587, desc: "선비문화탐방로 정자 · 계곡" },
  { name: "함양시외버스터미널", lat: 35.521049, lng: 127.732955, desc: "광역·군내버스 교통 허브" },
];

export type CategoryKey =
  | "FD6"
  | "CE7"
  | "MT1"
  | "CS2"
  | "SC4"
  | "HP8"
  | "PM9"
  | "PO3"
  | "CT1"
  | "PK6"
  | "PKG"
  | "OL7"
  | "BK9"
  | "SW8"
  | "MFG"
  | "PARK"
  | "WC"
  | "SEC"
  | "AGRI";

export interface CategoryDef {
  code: CategoryKey;
  label: string;
  emoji: string;
  color: string;
}

export const CATEGORIES: CategoryDef[] = [
  { code: "FD6", label: "음식점", emoji: "🍽️", color: "#f97316" },
  { code: "CE7", label: "카페", emoji: "☕", color: "#b45309" },
  { code: "MT1", label: "마트·슈퍼", emoji: "🛒", color: "#16a34a" },
  { code: "CS2", label: "편의점", emoji: "🏪", color: "#0ea5e9" },
  { code: "SC4", label: "학교", emoji: "🏫", color: "#6366f1" },
  { code: "HP8", label: "병원·의원", emoji: "🏥", color: "#ef4444" },
  { code: "PM9", label: "약국", emoji: "💊", color: "#10b981" },
  { code: "PO3", label: "공공기관", emoji: "🏛️", color: "#2563eb" },
  { code: "CT1", label: "문화·관광", emoji: "🎭", color: "#8b5cf6" },
  { code: "PK6", label: "주차장", emoji: "🅿️", color: "#0284c7" },
  { code: "PKG", label: "공영주차장", emoji: "🅿️", color: "#0284c7" },
  { code: "OL7", label: "주유소", emoji: "⛽", color: "#eab308" },
  { code: "BK9", label: "은행·금융", emoji: "🏦", color: "#0f766e" },
  { code: "SW8", label: "터미널·역", emoji: "🚉", color: "#7c3aed" },
  { code: "MFG", label: "제조·농공단지", emoji: "🏭", color: "#475569" },
  { code: "AGRI", label: "농업·유통", emoji: "🌾", color: "#15803d" },
  { code: "PARK", label: "공원", emoji: "🌳", color: "#16a34a" },
  { code: "WC", label: "공중화장실", emoji: "🚻", color: "#0284c7" },
  { code: "SEC", label: "방범 CCTV", emoji: "📹", color: "#64748b" },
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((c) => [c.code, c]),
) as Record<CategoryKey, CategoryDef>;
