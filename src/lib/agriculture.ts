import type { WeatherPayload } from "./types";

/**
 * 함양군 농업 · 임업 통계 및 주요 농업 거점 시설 데이터.
 *
 * 출처:
 * - 『제63회 함양군 통계연보』(2022년 작물 생산량·토지이용 현황)
 * - 한국민족문화대백과사전 (함양군 산업·전통시장 항목)
 * - 한국임업진흥원 산양삼 정보 다드림 (함양군 산양삼 재배 현황)
 * - 공공데이터포털 표준데이터 / Overture Maps / Nominatim 검증 좌표
 */

export const AGRI_OVERVIEW = {
  asOf: "제63회 함양군 통계연보(2022~2024)",
  farmlandKm2: 97.49,
  farmlandSharePct: 13.5,
  forestKm2: 556.24,
  forestSharePct: 76.8,
  primaryGrdpPct: 19.72,
  secondaryGrdpPct: 18.51,
  tertiaryGrdpPct: 61.76,
  annualAvgTempC: 12.8,
  annualRainfallMm: 1325,
  wildGinsengFarms: 207,
  wildGinsengAreaHa: 556.4,
  source: "함양군 통계연보 · 한국민족문화대백과사전 · 한국임업진흥원",
} as const;

export interface AgriCropItem {
  name: string;
  areaHa: number;
  productionTons: number;
  note?: string;
}

export interface AgriCropGroup {
  id: "vegetable" | "grain" | "fruit";
  label: string;
  emoji: string;
  color: string;
  totalAreaHa: number;
  totalTons: number;
  items: AgriCropItem[];
}

export const AGRI_CROP_GROUPS: readonly AgriCropGroup[] = [
  {
    id: "vegetable",
    label: "채소류",
    emoji: "🧅",
    color: "#ea580c",
    totalAreaHa: 970,
    totalTons: 60340,
    items: [
      { name: "양파", areaHa: 701, productionTons: 54678, note: "함양 대표 밭작물" },
      { name: "기타 채소", areaHa: 269, productionTons: 5662, note: "고추·딸기·배추·무" },
    ],
  },
  {
    id: "grain",
    label: "식량작물",
    emoji: "🌾",
    color: "#15803d",
    totalAreaHa: 3431,
    totalTons: 19865,
    items: [
      { name: "미곡(쌀)", areaHa: 3050, productionTons: 15840 },
      { name: "서류(감자·고구마)", areaHa: 175, productionTons: 3688 },
      { name: "두류(콩 등)", areaHa: 153, productionTons: 190 },
      { name: "맥류", areaHa: 28, productionTons: 94 },
      { name: "잡곡", areaHa: 25, productionTons: 53 },
    ],
  },
  {
    id: "fruit",
    label: "과실류",
    emoji: "🍎",
    color: "#dc2626",
    totalAreaHa: 1223,
    totalTons: 17318,
    items: [
      { name: "사과", areaHa: 829, productionTons: 14806, note: "수동·안의 주산지" },
      { name: "기타 과실", areaHa: 394, productionTons: 2512, note: "감·배·복숭아·포도" },
    ],
  },
];

export interface AgriSpecialty {
  name: string;
  tag: string;
  desc: string;
}

export const AGRI_SPECIALTIES: readonly AgriSpecialty[] = [
  { name: "함양산양삼", tag: "지리적표시", desc: "207임가 · 556.4ha 전국 대표 재배지" },
  { name: "고종시 곶감", tag: "지리적표시", desc: "지리산 청정 건조 임산물" },
  { name: "함양 양파", tag: "주산지", desc: "연 54,678톤 · 게르마늄 토양" },
  { name: "함양 사과", tag: "주산지", desc: "연 14,806톤 · 고랭지 일교차" },
  { name: "백전 오미자", tag: "지역특산", desc: "백운산 자락 고랭지 재배" },
  { name: "함양 흑돼지", tag: "축산특산", desc: "지리산 청정 브랜드 축산물" },
  { name: "더함양", tag: "공동상표", desc: "함양군 농특산물 인증 브랜드" },
];

export interface AgriCalendarItem {
  period: string;
  title: string;
  area: string;
}

export const AGRI_CALENDAR: readonly AgriCalendarItem[] = [
  { period: "1월", title: "지리산함양 고종시 곶감축제", area: "함양읍 상림" },
  { period: "5~6월", title: "함양 햇양파 수확 · 출하 성수기", area: "함양·수동·지곡" },
  { period: "9월", title: "함양산삼축제 · 백전 오미자축제", area: "상림공원 · 백전면" },
  { period: "10월", title: "수동 사과축제 · 햇사과 · 약초 출하", area: "수동면 · 안의면" },
];

export type AgriFacilityKind = "tech" | "apc" | "market";

export const AGRI_KIND_LABEL: Record<AgriFacilityKind, string> = {
  tech: "기술·농기계임대",
  apc: "산지유통(APC)·가공",
  market: "로컬푸드·전통시장",
};

export interface AgriFacility {
  id: string;
  name: string;
  kind: AgriFacilityKind;
  dong: string;
  lat: number;
  lng: number;
  addr: string;
  phone: string;
  specialty: string;
}

export const HAMYANG_AGRI_FACILITIES: readonly AgriFacility[] = [
  {
    id: "tech-center",
    name: "함양군농업기술센터",
    kind: "tech",
    dong: "함양읍",
    lat: 35.519726,
    lng: 127.731346,
    addr: "경상남도 함양군 함양읍 함양남서로 996-76",
    phone: "055-960-8110",
    specialty: "기술지도 · 토양검정 · 귀농창업지원",
  },
  {
    id: "rental-main",
    name: "함양군농기계임대사업소(본소)",
    kind: "tech",
    dong: "함양읍",
    lat: 35.518953,
    lng: 127.721674,
    addr: "경상남도 함양군 함양읍 함양남서로 일대",
    phone: "055-960-8110",
    specialty: "중부권 농기계 임대 · 안전교육",
  },
  {
    id: "rental-south",
    name: "함양군농기계임대사업소(남부권)",
    kind: "tech",
    dong: "휴천면",
    lat: 35.480321,
    lng: 127.749347,
    addr: "경상남도 함양군 휴천면 천왕봉로 2426",
    phone: "055-960-5570",
    specialty: "남부권(휴천·유림·마천) 농기계 임대",
  },
  {
    id: "rental-north",
    name: "함양군농기계임대사업소(북부권)",
    kind: "tech",
    dong: "안의면",
    lat: 35.624639,
    lng: 127.808219,
    addr: "경상남도 함양군 안의면 일대",
    phone: "055-960-5297",
    specialty: "북부권(안의·서하·서상) 농기계 임대",
  },
  {
    id: "apc-sudong",
    name: "수동농협 농산물산지유통센터(APC)",
    kind: "apc",
    dong: "수동면",
    lat: 35.524677,
    lng: 127.801894,
    addr: "경상남도 함양군 수동면 수남로 106",
    phone: "055-960-8323",
    specialty: "양파 · 사과 선별 · 저온저장",
  },
  {
    id: "apc-anui",
    name: "안의농협 농산물산지유통센터(APC)",
    kind: "apc",
    dong: "안의면",
    lat: 35.6279,
    lng: 127.8126,
    addr: "경상남도 함양군 안의면 광풍로 82-28",
    phone: "055-964-0690",
    specialty: "농산물 산지유통 · 저장 · 공동출하",
  },
  {
    id: "apc-macheon",
    name: "마천농협 농산물산지유통센터(APC)",
    kind: "apc",
    dong: "마천면",
    lat: 35.406547,
    lng: 127.686354,
    addr: "경상남도 함양군 마천면 천왕봉로 1162-3",
    phone: "",
    specialty: "지리산 산나물 · 곶감 · 흑돼지 유통",
  },
  {
    id: "nh-processing",
    name: "함양농협 가공사업소",
    kind: "apc",
    dong: "함양읍",
    lat: 35.529823,
    lng: 127.735301,
    addr: "경상남도 함양군 함양읍 한들로 264",
    phone: "055-963-9600",
    specialty: "지역 농특산물 가공 · 유통",
  },
  {
    id: "hanwoo-baekjeon",
    name: "함양축협 백전한우특화사업장",
    kind: "apc",
    dong: "백전면",
    lat: 35.587938,
    lng: 127.649314,
    addr: "경상남도 함양군 백전면 양백리 1067-3",
    phone: "",
    specialty: "한우 · 축산물 특화 유통",
  },
  {
    id: "nh-hanaro-main",
    name: "함양농협 본점 · 하나로마트",
    kind: "market",
    dong: "함양읍",
    lat: 35.514925,
    lng: 127.723412,
    addr: "경상남도 함양군 함양읍 함양로 1119-1",
    phone: "055-962-8833",
    specialty: "지역 농축산물 판매 · 영농자재",
  },
  {
    id: "localfood-sangnim",
    name: "상림 로컬푸드 행복장터",
    kind: "market",
    dong: "함양읍",
    lat: 35.527705,
    lng: 127.717528,
    addr: "경상남도 함양군 함양읍 상림공원 일대",
    phone: "",
    specialty: "군 직영 로컬푸드 직매장 (5호점)",
  },
  {
    id: "localfood-sansamgol",
    name: "산삼골휴게소 로컬푸드 행복장터",
    kind: "market",
    dong: "수동면",
    lat: 35.55088,
    lng: 127.804643,
    addr: "경상남도 함양군 수동면 우명하교로 174",
    phone: "",
    specialty: "광주대구고속도로 군 직영 로컬푸드",
  },
  {
    id: "market-hamyang",
    name: "지리산함양시장 (2·7일장)",
    kind: "market",
    dong: "함양읍",
    lat: 35.5183,
    lng: 127.727,
    addr: "경상남도 함양군 함양읍 용평중앙로 20",
    phone: "",
    specialty: "상설 · 정기5일장 농특산물 시장",
  },
  {
    id: "market-anui",
    name: "안의시장 · 함양토종약초시장 (5·10일장)",
    kind: "market",
    dong: "안의면",
    lat: 35.628476,
    lng: 127.813337,
    addr: "경상남도 함양군 안의면 석천리 · 이전리 일대",
    phone: "",
    specialty: "5일장 · 지리산 토종약초 특화시장",
  },
  {
    id: "market-seosang",
    name: "서상시장 (4·9일장)",
    kind: "market",
    dong: "서상면",
    lat: 35.680315,
    lng: 127.687708,
    addr: "경상남도 함양군 서상면 도천리 일대",
    phone: "",
    specialty: "북부권 5일장 전통시장",
  },
];

export type AgriAdvisoryTone = "ok" | "warn" | "danger" | "info";

export interface AgriAdvisory {
  id: string;
  label: string;
  status: string;
  tone: AgriAdvisoryTone;
  detail: string;
}

/** 실시간 날씨(/api/weather)로부터 영농 현장 유의 지표를 산출한다 */
export function computeAgriWeatherAdvisories(weather?: WeatherPayload | null): AgriAdvisory[] {
  if (!weather?.now) return [];
  const { temp, humidity, windSpeed, precipitation } = weather.now;
  const forecastTemps = (weather.forecast ?? [])
    .slice(0, 12)
    .map((f) => f.temp)
    .filter((t): t is number => t != null && Number.isFinite(t));
  const minTemp = forecastTemps.length > 0 ? Math.min(temp ?? 99, ...forecastTemps) : temp;
  const raining = !!precipitation && precipitation !== "없음";

  const frost: AgriAdvisory =
    minTemp != null && minTemp <= -3
      ? { id: "frost", label: "동해·냉해", status: "주의", tone: "danger", detail: `최저 ${minTemp.toFixed(1)}℃ 예상 · 시설 보온·관수배관 점검` }
      : minTemp != null && minTemp <= 2
        ? { id: "frost", label: "서리·저온", status: "유의", tone: "warn", detail: `최저 ${minTemp.toFixed(1)}℃ 예상 · 하우스·노지 월동작물 보온` }
        : { id: "frost", label: "서리·저온", status: "안정", tone: "ok", detail: minTemp != null ? `최저 ${minTemp.toFixed(1)}℃ 수준` : "특이사항 없음" };

  const humidityAdv: AgriAdvisory =
    humidity != null && humidity >= 80
      ? { id: "humidity", label: "병해충·습도", status: "환기 필요", tone: "warn", detail: `습도 ${humidity}% · 곰팡이병 예방 환기 권장` }
      : humidity != null && humidity <= 35
        ? { id: "humidity", label: "건조·관수", status: "건조", tone: "info", detail: `습도 ${humidity}% · 과수·양파 토양 수분 및 산불 유의` }
        : { id: "humidity", label: "습도 관리", status: "적정", tone: "ok", detail: humidity != null ? `상대습도 ${humidity}%` : "보통" };

  const windAdv: AgriAdvisory =
    windSpeed != null && windSpeed >= 8
      ? { id: "wind", label: "강풍·시설", status: "점검 필요", tone: "danger", detail: `풍속 ${windSpeed}m/s · 비닐하우스·지주대 고정 확인` }
      : windSpeed != null && windSpeed >= 4.5
        ? { id: "wind", label: "바람·비산", status: "유의", tone: "warn", detail: `풍속 ${windSpeed}m/s · 농약 비산 주의` }
        : { id: "wind", label: "시설·바람", status: "안정", tone: "ok", detail: windSpeed != null ? `풍속 ${windSpeed}m/s · 비산 우려 낮음` : "잔잔함" };

  const sprayAdv: AgriAdvisory = raining
    ? { id: "spray", label: "방제·야외작업", status: "보류 권장", tone: "warn", detail: `현재 강수(${precipitation}) · 배수로 점검 우선` }
    : windSpeed != null && windSpeed >= 4
      ? { id: "spray", label: "방제·살포", status: "비산 유의", tone: "warn", detail: "바람이 다소 강해 약제 살포 시 시간 조절" }
      : { id: "spray", label: "농작업·방제", status: "적합", tone: "ok", detail: "강수 없음 · 야외 작업·수확 여건 양호" };

  return [frost, humidityAdv, windAdv, sprayAdv];
}
