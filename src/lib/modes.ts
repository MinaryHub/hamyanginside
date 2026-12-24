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
  | "agri"
  | "tour"
  | "vision"
  | "life"
  | "waste"
  | "dong"
  | "news";

/** 시트에 띄울 내용 */
export type CardId =
  | "emergency"
  | "industry"
  | "agriculture"
  | "mountainSafety"
  | "ruralTransit"
  | "ruralHealth"
  | "ruralEssentials"
  | "tourism"
  | "futureVision"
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
    hint: "지금 날씨 · 공기 · 산불·고개 결빙 · 무더위·한파 쉼터",
    categories: [],
    layers: NO_LAYERS,
    cards: ["air", "weather", "mountainSafety", "shelter"],
  },
  {
    id: "medical",
    label: "병원·약국",
    icon: "🏥",
    tint: "#fee9ee",
    hint: "응급실 병상 · 문 연 병원·약국 · 보건지소 · 권역 이송",
    categories: ["HP8", "PM9"],
    layers: { ...NO_LAYERS, places: true },
    cards: ["emergency", "medical", "ruralHealth"],
  },
  {
    id: "transit",
    label: "버스·교통",
    icon: "🚌",
    tint: "#dff1fd",
    hint: "농어촌버스 · 시외·행복택시 · 5일장 · 도로 소통 · 전기차",
    categories: ["SW8", "PKG"],
    layers: { places: true, bus: true, incidents: true, traffic: true, cctv: true },
    cards: ["traffic", "transit", "ruralTransit", "ev", "cctv"],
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
    id: "agri",
    label: "농업",
    icon: "🌾",
    tint: "#e3f5e8",
    hint: "영농 기상 · 작물 통계 · 농기계임대 · APC · 5일장",
    categories: ["AGRI"],
    list: false,
    layers: { ...NO_LAYERS, places: true },
    cards: ["agriculture"],
  },
  {
    id: "tour",
    label: "관광·길",
    icon: "⛰️",
    tint: "#e0f2fe",
    hint: "선비문화 · 화림동 정자길 · 지리산 둘레길 · 칠선계곡",
    categories: ["CT1"],
    list: false,
    layers: { ...NO_LAYERS, places: true },
    cards: ["tourism"],
  },
  {
    id: "vision",
    label: "미래·비전",
    icon: "🚀",
    tint: "#ccfbf1",
    hint: "3대 고속도로·달빛철도·스마트물류·대관림 생태축·오르GO 15산",
    categories: [],
    layers: NO_LAYERS,
    cards: ["futureVision"],
  },
  {
    id: "life",
    label: "생활소식",
    icon: "📢",
    tint: "#e2f5f1",
    hint: "군정 소식 · 무인발급기·주유소·작은학교 · 도서관 · 쓰레기",
    categories: [],
    layers: NO_LAYERS,
    cards: ["notices", "ruralEssentials", "libraries", "waste", "currency"],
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
