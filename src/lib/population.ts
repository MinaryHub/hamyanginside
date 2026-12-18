/**
 * 함양군 인구 통계 (정적 스냅샷).
 *
 * 인구는 월 단위로만 갱신되고 공공 API 는 모두 인증키가 필요해,
 * 검증된 수치를 저장소에 번들하고 기준 시점을 함께 노출한다.
 * 수치를 갱신할 때는 반드시 11개 읍·면을 같은 기준월로 함께 교체할 것.
 * 시점이 섞이면 합계가 군 전체와 어긋난다.
 *
 * 출처
 * - 읍·면별 인구 및 세대수: 행정안전부 주민등록인구통계 2025년 12월 기준
 * - 면적: 위키백과 함양군 행정구역 표 (면적은 거의 변하지 않음)
 */

import { DONG_BOUNDARIES } from "./dong-boundaries";

/**
 * 폴리곤 무게중심. 읍·면을 대표하는 지점으로 쓴다.
 * 좌표를 손으로 적으면 경계와 어긋날 수 있어 경계에서 유도한다.
 */
function centroid(ring: readonly (readonly [number, number])[]) {
  let a = 0;
  let cy = 0;
  let cx = 0;
  for (let i = 0; i < ring.length; i++) {
    const [y1, x1] = ring[i];
    const [y2, x2] = ring[(i + 1) % ring.length];
    const cross = x1 * y2 - x2 * y1;
    a += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }
  a *= 0.5;
  return { lat: cy / (6 * a), lng: cx / (6 * a) };
}

export interface DongPopulation {
  name: string;
  population: number;
  /** km² */
  area: number;
  /** 소속 법정리 */
  legalDongs: string[];
  lat: number;
  lng: number;
}

/** 읍·면별 인구 기준 시점 — UI 에 반드시 함께 표시한다 */
export const POPULATION_AS_OF = "2025년 12월";

const RAW: Omit<DongPopulation, "lat" | "lng">[] = [
  {
    name: "함양읍",
    population: 16_843,
    area: 69.35,
    legalDongs: [
      "교산리",
      "운림리",
      "구룡리",
      "백연리",
      "용평리",
      "이은리",
      "신관리",
      "백천리",
      "난평리",
      "신천리",
      "대덕리",
      "삼산리",
      "죽곡리",
      "웅곡리",
      "죽림리",
    ],
  },
  {
    name: "마천면",
    population: 1_958,
    area: 107.52,
    legalDongs: ["창원리", "강청리", "추성리", "가흥리", "구양리", "삼정리", "덕전리", "군자리", "의탄리"],
  },
  {
    name: "휴천면",
    population: 1_416,
    area: 61.91,
    legalDongs: ["금반리", "목현리", "운서리", "문정리", "동강리", "월평리", "태관리", "호산리", "대천리", "송전리", "남호리"],
  },
  {
    name: "유림면",
    population: 1_523,
    area: 29.54,
    legalDongs: ["국계리", "장항리", "손곡리", "서주리", "대궁리", "화촌리", "옥매리", "웅평리", "유평리"],
  },
  {
    name: "수동면",
    population: 2_141,
    area: 49.09,
    legalDongs: ["내백리", "도북리", "상백리", "우명리", "원평리", "죽산리", "화산리", "하교리"],
  },
  {
    name: "지곡면",
    population: 1_912,
    area: 41.97,
    legalDongs: ["보산리", "개평리", "공배리", "마산리", "덕암리", "남효리", "도촌리", "시목리", "창평리", "평촌리"],
  },
  {
    name: "안의면",
    population: 3_959,
    area: 99.15,
    legalDongs: [
      "교북리",
      "상원리",
      "신안리",
      "하원리",
      "귀곡리",
      "대대리",
      "봉산리",
      "월림리",
      "금천리",
      "석천리",
      "당본리",
      "이전리",
      "도림리",
      "초동리",
      "황곡리",
    ],
  },
  {
    name: "서하면",
    population: 1_296,
    area: 71.96,
    legalDongs: ["다곡리", "봉전리", "황산리", "송계리", "운곡리"],
  },
  {
    name: "서상면",
    population: 1_645,
    area: 90.13,
    legalDongs: ["금당리", "대남리", "도천리", "옥산리", "상남리", "중남리"],
  },
  {
    name: "백전면",
    population: 1_557,
    area: 55.91,
    legalDongs: ["경백리", "오천리", "구산리", "대안리", "평정리", "백운리", "양백리", "운산리"],
  },
  {
    name: "병곡면",
    population: 1_222,
    area: 48.35,
    legalDongs: ["옥계리", "연덕리", "도천리", "월암리", "광평리", "원산리", "송평리"],
  },
];

/** 좌표는 읍·면 경계에서 유도한다 (하드코딩하지 않는다) */
export const DONG_POPULATION: DongPopulation[] = RAW.map((d) => ({
  ...d,
  ...centroid(DONG_BOUNDARIES[d.name]),
}));

/** 군 세대수 */
export const HOUSEHOLDS = {
  count: 20_242,
  asOf: "2025년 12월",
  source: "행정안전부 주민등록인구통계",
} as const;

/** 함양군 공식 면적 (km²) */
export const CITY_AREA = 724.88;

export const TOTAL_POPULATION = DONG_POPULATION.reduce(
  (sum, d) => sum + d.population,
  0,
);

/** 명/km² */
export function density(population: number, area: number) {
  return Math.round(population / area);
}
