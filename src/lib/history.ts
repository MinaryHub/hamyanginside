/**
 * 함양의 시간 — 인구·고령화·산업 변화와 행정 연혁.
 *
 * 인구 이력은 scripts/fetch-history.mjs 가 행정안전부 원자료에서 굳힌
 * hamyang-history-data.ts 를 쓴다. 여기 손으로 적은 수치(산업·연혁)는
 * 출처를 함께 적고, 확인되지 않은 숫자는 넣지 않는다.
 */
import {
  CITY_HISTORY_KEY,
  HISTORY_FETCHED_AT,
  HISTORY_YEARS,
  POPULATION_HISTORY,
  type RegionHistory,
} from "./hamyang-history-data";

export { HISTORY_YEARS, HISTORY_FETCHED_AT, POPULATION_HISTORY, type RegionHistory };

export const CITY_HISTORY: RegionHistory = POPULATION_HISTORY[CITY_HISTORY_KEY];

export const POP_HISTORY_SOURCE =
  "행정안전부 주민등록 인구통계 (매년 12월 말, 외국인 제외)";

/** 비율(%) — 소수 첫째 자리 */
export function share(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
}

/** 시작 대비 증감률(%) */
export function changePct(from: number, to: number): number {
  return from > 0 ? Math.round(((to - from) / from) * 1000) / 10 : 0;
}

/**
 * 사업체·종사자 수 (함양군, 매년 말 기준).
 *
 * 출처: 통계청 전국사업체조사 · KOSIS e-지방지표 (함양군)
 * 2020년부터 사업체조사가 행정자료를 쓰는 등록 기반 조사로 전환되었다.
 */
export const INDUSTRY_HISTORY = {
  years: [2020, 2021, 2022, 2023, 2024],
  establishments: [4_500, 4_800, 5_000, 5_200, 5_600],
  workers: [15_000, 15_900, 15_800, 15_600, 17_100],
  /** 등록 기반 통계 기준 연도 */
  methodBreakYear: 2020,
  source: "통계청 전국사업체조사 (KOSIS e-지방지표 · 함양군)",
  sourceUrl: "https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1K52C01",
} as const;

export interface TimelineEvent {
  /** 표시용 시점 (연도 또는 연·월·일) */
  when: string;
  title: string;
  detail?: string;
}

/**
 * 행정 연혁.
 * 출처: 경상남도 함양군 행정구역 연혁 · 한국민족문화대백과사전 「함양군」
 */
export const TIMELINE: TimelineEvent[] = [
  {
    when: "757",
    title: "천령군 개칭",
    detail: "신라 경덕왕 16년, 속함군에서 천령군으로 이름 바뀜",
  },
  {
    when: "1010",
    title: "함양군 개칭",
    detail: "고려 현종 1년, 허주에서 함양군으로 개칭",
  },
  { when: "1895", title: "진주부 함양군", detail: "지방제도 개정으로 군 행정구역 정비" },
  { when: "1896", title: "경상남도 함양군", detail: "13도제 시행으로 경상남도에 편입" },
  {
    when: "1914",
    title: "안의군 7개 면 통합",
    detail: "군·면 폐합으로 옛 안의군 현내·서상·서하 등 7개 면 편입",
  },
  {
    when: "1933",
    title: "위성면 → 함양면 개칭",
  },
  {
    when: "1957",
    title: "함양읍 승격",
    detail: "석복면을 함양면에 통합하여 함양읍으로 승격",
  },
  {
    when: "1973",
    title: "1읍 10면 체제 정비",
    detail: "안의면 진목·춘전리 일부 행정구역 조정 후 현재 1읍 10면 유지",
  },
];

export const TIMELINE_SOURCE = "한국민족문화대백과사전 「함양군」";
export const TIMELINE_SOURCE_URL = "https://encykorea.aks.ac.kr/Article/E0062238";
