/**
 * 함양군 생활쓰레기 배출 규정.
 *
 * 출처: 함양군 폐기물 관리에 관한 조례 · 함양군청 생활폐기물 문전수거 안내 (2025.1~)
 *
 * ⚠️ 읍·면·마을별 세부 수거 요일은 구역마다 다르며 군청 환경위생과 안내를 따른다.
 */

export interface WasteKind {
  id: string;
  label: string;
  emoji: string;
  color: string;
  /** 담는 방법 */
  container: string;
  /** 배출 시 주의사항 */
  notes: string[];
}

export const DISCHARGE_WINDOW = {
  /** 배출 가능 시각 */
  from: "수거 전날 18:00",
  to: "수거일 06:00",
  label: "전날 오후 6시 ~ 당일 오전 6시",
} as const;

export const COLLECTION_TIME = {
  normal: "06:00 ~ 15:00",
  summer: "05:00 ~ 14:00",
} as const;

export const WASTE_KINDS: WasteKind[] = [
  {
    id: "general",
    label: "일반쓰레기",
    emoji: "🗑️",
    color: "#64748b",
    container: "함양군 일반 종량제봉투",
    notes: [
      "함양읍·안의면 시가지는 대문·상가 앞 문전수거, 그 외 읍·면은 지정 거점 배출",
      "재활용 가능한 품목은 반드시 분리",
    ],
  },
  {
    id: "food",
    label: "음식물쓰레기",
    emoji: "🍚",
    color: "#f59e0b",
    container: "음식물 전용 수거용기 또는 전용 봉투",
    notes: [
      "물기와 이물질을 제거한 뒤 배출",
      "뼈·조개껍데기·달걀껍데기는 음식물이 아닌 일반쓰레기",
    ],
  },
  {
    id: "recycle",
    label: "재활용품",
    emoji: "♻️",
    color: "#16a34a",
    container: "품목별로 묶거나 투명봉투에 담아 배출",
    notes: [
      "종이·플라스틱·캔·병·비닐을 품목별로 분리",
      "내용물을 비우고 헹군 뒤 라벨 제거",
    ],
  },
  {
    id: "bulky",
    label: "대형폐기물",
    emoji: "🛋️",
    color: "#7c3aed",
    container: "읍·면사무소 또는 지정 신고 후 배출필증 부착",
    notes: [
      "품목별 수수료 납부 후 배출필증을 붙여 지정 장소에 배출",
      "소형 가전제품은 무상수거 또는 읍·면 거점 분리함 이용",
    ],
  },
];

export const WASTE_CONTACT = {
  dept: "함양군청 환경위생과",
  phone: "055-960-6130",
  bulkyUrl: "https://www.hygn.go.kr",
  guideUrl: "https://www.hygn.go.kr",
} as const;

/**
 * 읍·면별 세부 수거 요일표 미연동 안내.
 */
export const HAS_DONG_SCHEDULE = false;
