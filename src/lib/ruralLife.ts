/**
 * 함양군 면 단위 의료(보건소·보건지소·권역응급 이송) · 필수생활(무인민원발급기·주유소·학교) · 정주 지원 데이터.
 *
 * 출처:
 * - 보건복지부 전국 지역보건의료기관 현황(2025.12.31) · 국립중앙의료원 치매안심센터(2026.10.27)
 * - Overture Maps (OL7 주유소·LPG, SC4 학교) · 함양군청 행정 안내
 */

export interface HealthCenter {
  id: string;
  name: string;
  kind: "main" | "branch";
  dong: string;
  addr: string;
  phone: string;
  lat: number;
  lng: number;
  note?: string;
}

export const HAMYANG_HEALTH_CENTERS: readonly HealthCenter[] = [
  {
    id: "hc-main",
    name: "함양군보건소",
    kind: "main",
    dong: "함양읍",
    addr: "경상남도 함양군 함양읍 한들로 141",
    phone: "055-960-5340",
    lat: 35.514961,
    lng: 127.729366,
    note: "치매안심센터 055-960-8080 · 예방접종·보건증",
  },
  {
    id: "hc-macheon",
    name: "마천면보건지소",
    kind: "branch",
    dong: "마천면",
    addr: "경상남도 함양군 마천면 천왕봉로 1144-1",
    phone: "055-960-5360",
    lat: 35.406547,
    lng: 127.686354,
  },
  {
    id: "hc-hyucheon",
    name: "휴천면보건지소",
    kind: "branch",
    dong: "휴천면",
    addr: "경상남도 함양군 휴천면 함양남서로 513",
    phone: "055-960-5361",
    lat: 35.480321,
    lng: 127.749347,
  },
  {
    id: "hc-yurim",
    name: "유림면보건지소",
    kind: "branch",
    dong: "유림면",
    addr: "경상남도 함양군 유림면 천왕봉로 2872-4",
    phone: "055-960-5362",
    lat: 35.466663,
    lng: 127.791818,
  },
  {
    id: "hc-sudong",
    name: "수동면보건지소",
    kind: "branch",
    dong: "수동면",
    addr: "경상남도 함양군 수동면 수동내동길 15",
    phone: "055-960-5363",
    lat: 35.54527,
    lng: 127.796808,
  },
  {
    id: "hc-jigok",
    name: "지곡면보건지소",
    kind: "branch",
    dong: "지곡면",
    addr: "경상남도 함양군 지곡면 병곡지곡로 959",
    phone: "055-960-5364",
    lat: 35.564989,
    lng: 127.773863,
  },
  {
    id: "hc-anui",
    name: "안의면보건지소",
    kind: "branch",
    dong: "안의면",
    addr: "경상남도 함양군 안의면 금성길 16",
    phone: "055-960-5365",
    lat: 35.62822,
    lng: 127.811358,
  },
  {
    id: "hc-seoha",
    name: "서하면보건지소",
    kind: "branch",
    dong: "서하면",
    addr: "경상남도 함양군 서하면 송계앞길 7",
    phone: "055-960-5366",
    lat: 35.647545,
    lng: 127.697471,
  },
  {
    id: "hc-seosang",
    name: "서상면보건지소",
    kind: "branch",
    dong: "서상면",
    addr: "경상남도 함양군 서상면 서상로 307",
    phone: "055-960-5367",
    lat: 35.667823,
    lng: 127.684877,
  },
  {
    id: "hc-baekjeon",
    name: "백전면보건지소",
    kind: "branch",
    dong: "백전면",
    addr: "경상남도 함양군 백전면 함양남서로 2355",
    phone: "055-960-5368",
    lat: 35.55169,
    lng: 127.635635,
  },
  {
    id: "hc-byeonggok",
    name: "병곡면보건지소",
    kind: "branch",
    dong: "병곡면",
    addr: "경상남도 함양군 병곡면 함양남서로 1737",
    phone: "055-960-5369",
    lat: 35.528541,
    lng: 127.68224,
  },
];

export interface RegionalEmergencyTransfer {
  id: string;
  name: string;
  role: string;
  addr: string;
  phone: string;
  driveMin: string;
  km: number;
  lat: number;
  lng: number;
  inHamyang: boolean;
}

export const REGIONAL_EMERGENCY_TRANSFERS: readonly RegionalEmergencyTransfer[] = [
  {
    id: "er-hamyang",
    name: "함양성심병원",
    role: "관내 지역응급의료기관",
    addr: "경상남도 함양군 함양읍 고운로 70",
    phone: "055-964-7777",
    driveMin: "3~5분",
    km: 1,
    lat: 35.520492,
    lng: 127.729259,
    inHamyang: true,
  },
  {
    id: "er-geochang",
    name: "거창적십자병원",
    role: "인접 지역응급의료기관",
    addr: "경상남도 거창군 거창읍",
    phone: "055-940-3114",
    driveMin: "25~30분",
    km: 26,
    lat: 35.6869,
    lng: 127.9102,
    inHamyang: false,
  },
  {
    id: "er-namwon",
    name: "남원의료원",
    role: "전북 동부권 지역거점",
    addr: "전북특별자치도 남원시 충정로",
    phone: "063-620-1114",
    driveMin: "35~40분",
    km: 38,
    lat: 35.4244,
    lng: 127.3924,
    inHamyang: false,
  },
  {
    id: "er-jinju",
    name: "경상국립대학교병원",
    role: "진주 권역응급의료센터 · 상급종합",
    addr: "경상남도 진주시 강남로 79",
    phone: "055-750-8000",
    driveMin: "50~55분",
    km: 56,
    lat: 35.1763,
    lng: 128.0956,
    inHamyang: false,
  },
];

export type RuralEssentialKind = "kiosk" | "fuel" | "school";

export const RURAL_ESSENTIAL_LABEL: Record<RuralEssentialKind, string> = {
  kiosk: "무인민원발급기",
  fuel: "주유소·LPG",
  school: "작은학교·교육",
};

export interface RuralEssential {
  id: string;
  name: string;
  kind: RuralEssentialKind;
  dong: string;
  addr: string;
  detail: string;
  lat: number;
  lng: number;
}

export const HAMYANG_RURAL_ESSENTIALS: readonly RuralEssential[] = [
  // 무인민원발급기 (6)
  {
    id: "kiosk-county",
    name: "함양군청 옥외부스",
    kind: "kiosk",
    dong: "함양읍",
    addr: "경상남도 함양군 함양읍 고운로 35",
    detail: "24시간 운영 · 등초본·가족관계증명",
    lat: 35.520542,
    lng: 127.725184,
  },
  {
    id: "kiosk-hamyang-eup",
    name: "함양읍행정복지센터",
    kind: "kiosk",
    dong: "함양읍",
    addr: "경상남도 함양군 함양읍 학사루길 11",
    detail: "24시간 운영 · 12개 분야 31종 발급",
    lat: 35.51974,
    lng: 127.724834,
  },
  {
    id: "kiosk-anui",
    name: "안의면사무소 발급기",
    kind: "kiosk",
    dong: "안의면",
    addr: "경상남도 함양군 안의면 광풍로 일대",
    detail: "평일·상시 확인 권장",
    lat: 35.628734,
    lng: 127.810323,
  },
  {
    id: "kiosk-seosang",
    name: "서상면사무소 발급기",
    kind: "kiosk",
    dong: "서상면",
    addr: "경상남도 함양군 서상면 서상로 260",
    detail: "북부권 서류 발급 거점",
    lat: 35.683332,
    lng: 127.685927,
  },
  {
    id: "kiosk-jigok",
    name: "지곡면사무소 발급기",
    kind: "kiosk",
    dong: "지곡면",
    addr: "경상남도 함양군 지곡면 창평리 518",
    detail: "지곡면 행정 거점",
    lat: 35.566223,
    lng: 127.774043,
  },
  {
    id: "kiosk-baekjeon",
    name: "백전면사무소 발급기",
    kind: "kiosk",
    dong: "백전면",
    addr: "경상남도 함양군 백전면 평정리 373-4",
    detail: "백전면 행정 거점",
    lat: 35.55169,
    lng: 127.635635,
  },
  // 주유소·LPG (7, Overture OL7 실측)
  {
    id: "fuel-goun",
    name: "GS칼텍스 고운로",
    kind: "fuel",
    dong: "함양읍",
    addr: "경상남도 함양군 함양읍 고운로 104",
    detail: "주유소 · 터미널 인접",
    lat: 35.52129,
    lng: 127.732784,
  },
  {
    id: "fuel-handeul",
    name: "GS칼텍스 한들로",
    kind: "fuel",
    dong: "함양읍",
    addr: "경상남도 함양군 함양읍 한들로 246",
    detail: "주유소 · 읍내 북부",
    lat: 35.528531,
    lng: 127.734997,
  },
  {
    id: "fuel-lpg-tongyeong",
    name: "GS충전소 (함양통영방향)",
    kind: "fuel",
    dong: "지곡면",
    addr: "경상남도 함양군 지곡면 보산리 278-6",
    detail: "LPG 충전소 · 통영대전고속도로",
    lat: 35.550098,
    lng: 127.759642,
  },
  {
    id: "fuel-sudong-1",
    name: "GS칼텍스 거함대로(남)",
    kind: "fuel",
    dong: "수동면",
    addr: "경상남도 함양군 수동면 거함대로 136-23",
    detail: "주유소 · 국도 3호선",
    lat: 35.511341,
    lng: 127.811928,
  },
  {
    id: "fuel-anui-nh",
    name: "안의농협주유소",
    kind: "fuel",
    dong: "안의면",
    addr: "경상남도 함양군 안의면 이전리 271-8",
    detail: "농협 직영 주유소",
    lat: 35.624639,
    lng: 127.808219,
  },
  {
    id: "fuel-sudong-2",
    name: "GS칼텍스 거함대로(북)",
    kind: "fuel",
    dong: "수동면",
    addr: "경상남도 함양군 수동면 거함대로 1133",
    detail: "주유소 · 안의 방면",
    lat: 35.587853,
    lng: 127.792344,
  },
  {
    id: "fuel-seoha",
    name: "GS칼텍스 서하",
    kind: "fuel",
    dong: "서하면",
    addr: "경상남도 함양군 서하면 육십령로 2005",
    detail: "주유소 · 화림동·육십령 방면",
    lat: 35.654221,
    lng: 127.690143,
  },
  // 작은학교·교육 (5, Overture SC4 실측)
  {
    id: "school-seoha",
    name: "서하초등학교",
    kind: "school",
    dong: "서하면",
    addr: "경상남도 함양군 서하면 육십령로 2117",
    detail: "작은학교 살리기 전국 모델 · 농촌유학",
    lat: 35.64922,
    lng: 127.698254,
  },
  {
    id: "school-baekjeon",
    name: "백전초등학교",
    kind: "school",
    dong: "백전면",
    addr: "경상남도 함양군 백전면 평정리 481",
    detail: "백운산 자락 작은학교",
    lat: 35.552482,
    lng: 127.634933,
  },
  {
    id: "school-geumban",
    name: "금반초등학교",
    kind: "school",
    dong: "휴천면",
    addr: "경상남도 함양군 휴천면 휴천로 371",
    detail: "남부권 면 단위 초등학교",
    lat: 35.4774,
    lng: 127.737261,
  },
  {
    id: "school-byeonggok",
    name: "병곡초등학교",
    kind: "school",
    dong: "병곡면",
    addr: "경상남도 함양군 병곡면 송평리 80",
    detail: "대봉산 인접 면 단위 초등학교",
    lat: 35.528877,
    lng: 127.689541,
  },
  {
    id: "school-anui",
    name: "안의초등학교",
    kind: "school",
    dong: "안의면",
    addr: "경상남도 함양군 안의면 당본리 203",
    detail: "북부권 거점 초등학교",
    lat: 35.629635,
    lng: 127.80923,
  },
];

export interface SettlementProgram {
  id: string;
  title: string;
  tag: string;
  desc: string;
  contact: string;
}

export const HAMYANG_SETTLEMENT_PROGRAMS: readonly SettlementProgram[] = [
  {
    id: "seoha-model",
    title: "서하초 작은학교 살리기",
    tag: "교육·유학",
    desc: "전학 가정 주거·일자리 연계로 폐교 위기를 극복한 전국 대표 농촌유학 모델",
    contact: "서하초등학교 / 경상남도교육청",
  },
  {
    id: "agri-startup",
    title: "체류형 농업창업지원센터",
    tag: "귀농·귀촌",
    desc: "예비 귀농인 체류 주거·실습포·영농기술 교육 원스톱 지원",
    contact: "함양군농업기술센터 055-960-8110",
  },
  {
    id: "dementia-center",
    title: "함양군치매안심센터",
    tag: "어르신 돌봄",
    desc: "치매 조기검진·상담·등록 및 맞춤형 쉼터·가족지원 프로그램 운영",
    contact: "함양군보건소 내 055-960-8080",
  },
  {
    id: "happy-taxi-life",
    title: "100원 행복택시",
    tag: "오지 교통",
    desc: "11개 읍·면 45개 버스 소외 마을 주민 대상 100원 호출형 교통 복지",
    contact: "함양군청 건설교통과 / 읍·면사무소",
  },
];
