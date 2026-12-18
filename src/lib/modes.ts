import type { CategoryKey } from "./hamyang";

/**
 * 목적별 모드.
 *
 * 군민은 "전부" 가 아니라 "지금 필요한 것" 을 찾으러 온다. 목적을 고르면
 * 지도 레이어와 시트 내용이 함께 정해진다.
 */

export type ModeId =
  | "weather"
  | "medical"
  | "transit"
  | "food"
  | "life"
  | "waste"
  | "dong"
  | "news";

/** 시트에 띄울 내용 */
export type CardId =
  | "emergency"
  | "industry"
  | "compare"
  | "weather"
  | "air"
  | "shelter"
  | "medical"
  | "traffic"
  | "cctv"
  | "transit"
  | "ev"
  | "currency"
  | "libraries"
  | "waste"
  | "population"
  | "history"
  | "notices"
  | "news";

export interface MapLayers {
  places: boolean;
  bus: boolean;
  incidents: boolean;
  traffic: boolean;
  /** 도로 CCTV — 고속도로·국도 위라 교통 모드에서만 의미가 있다 */
  cctv: boolean;
}

export interface ModeDef {
  id: ModeId;
  label: string;
  /** 메뉴 그림. 글자를 못 읽어도 알아볼 수 있어야 한다 */
  icon: string;
  /** 메뉴 칸 바탕색 — 메뉴마다 다르게 해 위치로도 기억되게 한다 */
  tint: string;
  /** 시트 상단 한 줄 설명 */
  hint: string;
  categories: CategoryKey[];
  /**
   * categories 를 목록으로도 보일지. 기본은 보인다.
   * 함양 정보처럼 지도에 점만 찍고 내용은 통계로 보여줄 때 끈다.
   */
  list?: boolean;
  layers: MapLayers;
  cards: CardId[];
}

const NO_LAYERS: MapLayers = {
  places: false,
  bus: false,
  incidents: false,
  traffic: false,
  cctv: false,
};

export const MODES: ModeDef[] = [
  {
    id: "weather",
    label: "날씨·공기",
    icon: "☀️",
    tint: "#e6f4fe",
    hint: "지금 날씨 · 공기 · 무더위·한파 쉼터",
    categories: [],
    layers: NO_LAYERS,
    cards: ["air", "weather", "shelter"],
  },
  {
    id: "medical",
    label: "병원·약국",
    icon: "🏥",
    tint: "#fee9ee",
    hint: "응급실 병상 · 지금 문 연 병원·약국",
    categories: ["HP8", "PM9"],
    layers: { ...NO_LAYERS, places: true },
    cards: ["emergency", "medical"],
  },
  {
    id: "transit",
    label: "버스·교통",
    icon: "🚌",
    tint: "#dff1fd",
    hint: "농어촌버스 도착 · 도로 소통 · 전기차 충전",
    categories: ["SW8", "PKG"],
    layers: { places: true, bus: true, incidents: true, traffic: true, cctv: true },
    cards: ["traffic", "transit", "ev", "cctv"],
  },
  {
    id: "food",
    label: "맛집",
    icon: "🍜",
    tint: "#fef1e6",
    hint: "음식점 · 카페 · 함양사랑상품권",
    categories: ["FD6", "CE7"],
    layers: { ...NO_LAYERS, places: true },
    cards: ["currency"],
  },
  {
    id: "life",
    label: "생활소식",
    icon: "📢",
    tint: "#e2f5f1",
    hint: "군정·행사 소식 · 도서관 · 쓰레기 배출 · 함양사랑상품권",
    categories: [],
    layers: NO_LAYERS,
    cards: ["notices", "libraries", "waste", "currency"],
  },
  {
    id: "waste",
    label: "쓰레기",
    icon: "♻️",
    tint: "#e0f6f3",
    hint: "버리는 날과 버리는 법",
    categories: [],
    layers: NO_LAYERS,
    cards: ["waste"],
  },
  {
    id: "dong",
    label: "함양 정보",
    icon: "🏘️",
    tint: "#e5effc",
    hint: "인구 · 연도별 변화 · 11개 읍·면 현황 · 산업",
    categories: ["MFG"],
    list: false,
    layers: NO_LAYERS,
    cards: ["population", "history", "compare", "industry"],
  },
  {
    id: "news",
    label: "뉴스",
    icon: "📰",
    tint: "#eaf2fb",
    hint: "함양군 실시간 지역 뉴스",
    categories: [],
    layers: NO_LAYERS,
    cards: ["news"],
  },
];

export const MODE_MAP = Object.fromEntries(MODES.map((m) => [m.id, m])) as Record<
  ModeId,
  ModeDef
>;

export function isModeId(v: string | null): v is ModeId {
  return v !== null && v in MODE_MAP;
}
