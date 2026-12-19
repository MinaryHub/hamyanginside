import type { WeatherPayload } from "./types";

/**
 * 함양군 산간 안전(산불·계곡·고개 결빙) · 5일장 자동 달력 · 시외/행복택시 · 광역 교통망 데이터.
 *
 * 출처:
 * - 산림청·함양군 산림녹지과 / 지리산국립공원 함양분소 / 기상 표준감률(0.65℃/100m)
 * - 한국민족문화대백과사전 · 함양군 고갯길 해발고도 · Nominatim/Overture 검증 좌표
 * - 함양군 100원 행복택시(2025.07.01 시행) · 함양시외버스터미널 · 함양~울산고속도로(2026.12.02 개통)
 */

export type SafetyTone = "ok" | "warn" | "danger" | "info";

export interface MountainPass {
  id: string;
  name: string;
  road: string;
  dong: string;
  borderNote: string;
  elevationM: number;
  lat: number;
  lng: number;
  desc: string;
}

export const HAMYANG_MOUNTAIN_PASSES: readonly MountainPass[] = [
  {
    id: "odojae",
    name: "오도재 (지리산제일문)",
    road: "지방도 1023호",
    dong: "휴천면",
    borderNote: "휴천·마천 경계",
    elevationM: 773,
    lat: 35.444514,
    lng: 127.700303,
    desc: "지리산 관문 고갯길 · 급커브·겨울 결빙 주의",
  },
  {
    id: "jianjae",
    name: "지안재",
    road: "지방도 1023호",
    dong: "함양읍",
    borderNote: "함양읍 구룡리",
    elevationM: 430,
    lat: 35.472859,
    lng: 127.702671,
    desc: "한국의 아름다운 길 100선 S자 굽이길 · 안개·결빙 유의",
  },
  {
    id: "yuksimnyeong",
    name: "육십령",
    road: "국도 26호",
    dong: "서상면",
    borderNote: "함양·장수 경계",
    elevationM: 734,
    lat: 35.718546,
    lng: 127.661132,
    desc: "백두대간 고갯길 · 적설·강풍·안개 잦은 구간",
  },
  {
    id: "wontongjae",
    name: "원통재 (빼빼재)",
    road: "지방도 1001호",
    dong: "백전면",
    borderNote: "함양·장수 경계",
    elevationM: 800,
    lat: 35.5955,
    lng: 127.6195,
    desc: "백운산 자락 고지대 고개 · 동절기 제설·결빙 주의",
  },
];

export interface PassCondition {
  tone: SafetyTone;
  status: string;
  estTempC: number | null;
  estMinC: number | null;
  detail: string;
}

const BASE_ELEVATION_M = 180;
const LAPSE_RATE_PER_100M = 0.65;

export function computePassCondition(
  pass: MountainPass,
  weather: WeatherPayload | null,
): PassCondition {
  const now = weather?.now;
  const deltaC = ((pass.elevationM - BASE_ELEVATION_M) / 100) * LAPSE_RATE_PER_100M;
  const estTempC =
    typeof now?.temp === "number" ? Math.round((now.temp - deltaC) * 10) / 10 : null;

  const tempsToday = (weather?.forecast ?? [])
    .slice(0, 12)
    .map((h) => h.temp)
    .filter((t): t is number => typeof t === "number");
  const estMinC =
    tempsToday.length > 0
      ? Math.round((Math.min(...tempsToday) - deltaC) * 10) / 10
      : null;

  if (!now) {
    return {
      tone: "info",
      status: "기상 대기",
      estTempC: null,
      estMinC: null,
      detail: `해발 ${pass.elevationM}m · 함양읍 대비 약 ${deltaC.toFixed(1)}℃ 낮음`,
    };
  }

  const precip = now.precipitation ?? "없음";
  const hasPrecip = precip !== "없음" && precip !== "";
  const isSnow = /눈|진눈깨비/.test(precip);
  const humidity = typeof now.humidity === "number" ? now.humidity : null;

  if ((hasPrecip && estTempC != null && estTempC <= 1) || (isSnow && (estTempC == null || estTempC <= 2))) {
    return {
      tone: "danger",
      status: "결빙·적설 위험",
      estTempC,
      estMinC,
      detail: `추정 ${estTempC != null ? `${estTempC}℃` : "-"} · ${precip} · 월동장구·서행 필수`,
    };
  }
  if ((estTempC != null && estTempC <= 0) || (estMinC != null && estMinC <= -2)) {
    return {
      tone: "warn",
      status: "노면 결빙 주의",
      estTempC,
      estMinC,
      detail: `추정 ${estTempC != null ? `${estTempC}℃` : "-"} (최저 ${estMinC ?? "-"}℃) · 그늘·교량 블랙아이스 유의`,
    };
  }
  if (hasPrecip) {
    return {
      tone: "warn",
      status: "빗길·낙석 주의",
      estTempC,
      estMinC,
      detail: `${precip} 관측 · 급커브 감속 및 낙석 유의`,
    };
  }
  if (humidity != null && humidity >= 85) {
    return {
      tone: "warn",
      status: "산간 안개 유의",
      estTempC,
      estMinC,
      detail: `습도 ${Math.round(humidity)}% · 시야 확보·전조등 점등 권장`,
    };
  }
  return {
    tone: "ok",
    status: "통행 양호",
    estTempC,
    estMinC,
    detail: `추정 ${estTempC != null ? `${estTempC}℃` : "-"} · 읍내 대비 약 ${deltaC.toFixed(1)}℃ 낮음`,
  };
}

export interface SafetyAdvisory {
  id: string;
  label: string;
  tone: SafetyTone;
  status: string;
  detail: string;
}

function kstNow(date: Date = new Date()): { month: number; day: number; year: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

export function computeMountainSafety(
  weather: WeatherPayload | null,
  nowDate: Date = new Date(),
): SafetyAdvisory[] {
  const { month } = kstNow(nowDate);
  const isWildfireSeason = (month >= 2 && month <= 5) || month === 11 || month === 12;
  const now = weather?.now;

  const humidity = typeof now?.humidity === "number" ? now.humidity : null;
  const wind = typeof now?.windSpeed === "number" ? now.windSpeed : null;
  const precip = now?.precipitation ?? "없음";
  const hasPrecip = precip !== "없음" && precip !== "";
  const rainMm = typeof now?.rain1h === "number" ? now.rain1h : 0;

  // 1) 산불 위험도 (임야 76.8%)
  let fireTone: SafetyTone = isWildfireSeason ? "warn" : "ok";
  let fireStatus = isWildfireSeason ? "산불조심기간" : "안정";
  let fireDetail = isWildfireSeason
    ? "임야 76.8% · 산림 인접 100m 내 소각 금지"
    : "습도·계절상 산불 위험 낮음";

  if (hasPrecip) {
    fireTone = "ok";
    fireStatus = "위험 낮음";
    fireDetail = `${precip} 영향으로 지표 건조 완화`;
  } else if (
    (humidity != null && humidity <= 35 && wind != null && wind >= 5) ||
    (isWildfireSeason && humidity != null && humidity <= 30)
  ) {
    fireTone = "danger";
    fireStatus = "산불 경계";
    fireDetail = `습도 ${Math.round(humidity!)}% · 풍속 ${wind?.toFixed(1) ?? "-"}m/s · 입산·화기 각별 유의`;
  } else if (humidity != null && humidity <= 45) {
    fireTone = "warn";
    fireStatus = "건조 주의";
    fireDetail = `습도 ${Math.round(humidity)}% · 논·밭두렁 및 쓰레기 소각 금지`;
  }

  // 2) 계곡 · 세월교 호우 안전
  let valleyTone: SafetyTone = "ok";
  let valleyStatus = "양호";
  let valleyDetail = "칠선·백무동·화림동·용추계곡 및 위천 수위 안정";
  if (rainMm >= 10 || /폭우|호우/.test(precip)) {
    valleyTone = "danger";
    valleyStatus = "계곡 통제 유의";
    valleyDetail = `시간당 강수 ${rainMm}mm · 계곡·하천변·세월교 접근 금지`;
  } else if (hasPrecip && !/눈/.test(precip)) {
    valleyTone = "warn";
    valleyStatus = "수위 상승 유의";
    valleyDetail = `${precip} 관측 · 계곡 야영·급류 및 세월교 우회 권장`;
  }

  // 3) 산간 고개 종합
  const passStatuses = HAMYANG_MOUNTAIN_PASSES.map((p) => ({
    pass: p,
    cond: computePassCondition(p, weather),
  }));
  const dangerPass = passStatuses.find((x) => x.cond.tone === "danger");
  const warnPasses = passStatuses.filter((x) => x.cond.tone === "warn");

  let passTone: SafetyTone = "ok";
  let passStatus = "전 구간 양호";
  let passDetail = "오도재·지안재·육십령·원통재 기상 특이사항 없음";
  if (!now) {
    passTone = "info";
    passStatus = "기상 대기";
    passDetail = "실시간 기상 수신 후 고개별 추정 기온 계산";
  } else if (dangerPass) {
    passTone = "danger";
    passStatus = dangerPass.cond.status;
    passDetail = `${dangerPass.pass.name} 등 고지대 구간 서행·우회 권장`;
  } else if (warnPasses.length > 0) {
    passTone = "warn";
    passStatus = warnPasses[0].cond.status;
    passDetail = `${warnPasses.map((x) => x.pass.name.split(" ")[0]).join("·")} 구간 주의`;
  }

  return [
    { id: "wildfire", label: "산불 위험도", tone: fireTone, status: fireStatus, detail: fireDetail },
    { id: "valley", label: "계곡·세월교", tone: valleyTone, status: valleyStatus, detail: valleyDetail },
    { id: "pass", label: "산간 고개", tone: passTone, status: passStatus, detail: passDetail },
  ];
}

export const SAFETY_CONTACTS: readonly { label: string; phone: string; role: string }[] = [
  { label: "산불·긴급신고", phone: "119", role: "화재·구조·구급" },
  { label: "함양국유림관리소", phone: "055-960-2531", role: "국유림 산불·입산" },
  { label: "지리산국립공원 함양분소", phone: "055-962-5354", role: "칠선·백무동 탐방" },
  { label: "함양군청 당직실", phone: "055-960-4222", role: "도로·제설·재난" },
];

export interface MarketDef {
  id: string;
  name: string;
  days: readonly number[];
  daysLabel: string;
  dong: string;
  lat: number;
  lng: number;
  addr: string;
}

export const HAMYANG_5DAY_MARKETS: readonly MarketDef[] = [
  {
    id: "market-hamyang",
    name: "지리산함양시장",
    days: [2, 7],
    daysLabel: "2·7일장",
    dong: "함양읍",
    lat: 35.5183,
    lng: 127.727,
    addr: "경상남도 함양군 함양읍 중앙시장길 17",
  },
  {
    id: "market-anui",
    name: "안의시장 · 토종약초시장",
    days: [5, 10],
    daysLabel: "5·10일장",
    dong: "안의면",
    lat: 35.6295,
    lng: 127.8118,
    addr: "경상남도 함양군 안의면 광풍로 일대",
  },
  {
    id: "market-seosang",
    name: "서상시장",
    days: [4, 9],
    daysLabel: "4·9일장",
    dong: "서상면",
    lat: 35.6833,
    lng: 127.686,
    addr: "경상남도 함양군 서상면 대남리 일대",
  },
  {
    id: "market-macheon",
    name: "마천시장",
    days: [5, 10],
    daysLabel: "5·10일장",
    dong: "마천면",
    lat: 35.401,
    lng: 127.6615,
    addr: "경상남도 함양군 마천면 가흥리 일대",
  },
];

export interface UpcomingMarket extends MarketDef {
  isToday: boolean;
  daysUntil: number;
  nextLabel: string;
}

export function getUpcomingMarketDays(nowDate: Date = new Date()): UpcomingMarket[] {
  const { year, month, day } = kstNow(nowDate);
  const baseUtc = Date.UTC(year, month - 1, day);

  return HAMYANG_5DAY_MARKETS.map((m) => {
    let foundOffset = 0;
    let nextMonth = month;
    let nextDay = day;
    for (let offset = 0; offset <= 12; offset++) {
      const d = new Date(baseUtc + offset * 86_400_000);
      const dm = d.getUTCMonth() + 1;
      const dd = d.getUTCDate();
      const tail = dd % 10;
      const matches = m.days.some((target) => target % 10 === tail);
      if (matches) {
        foundOffset = offset;
        nextMonth = dm;
        nextDay = dd;
        break;
      }
    }
    return {
      ...m,
      isToday: foundOffset === 0,
      daysUntil: foundOffset,
      nextLabel: foundOffset === 0 ? "오늘 장날!" : `D-${foundOffset} (${nextMonth}/${nextDay})`,
    };
  }).sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name, "ko"));
}

export interface IntercityRoute {
  dest: string;
  duration: string;
  freq: string;
  via: string;
}

export const HAMYANG_TERMINAL = {
  name: "함양시외버스터미널",
  addr: "경상남도 함양군 함양읍 한들로 159",
  lat: 35.521049,
  lng: 127.732955,
  bookingUrl: "https://www.bustago.or.kr",
} as const;

export const HAMYANG_INTERCITY_ROUTES: readonly IntercityRoute[] = [
  { dest: "서울남부", duration: "약 3시간", freq: "1일 5회", via: "거창·안의·서상 경유" },
  { dest: "동서울", duration: "약 3시간 10분", freq: "수시 운행", via: "백무동·수동·안의·서상" },
  { dest: "진주", duration: "약 50분", freq: "약 10~20분 간격", via: "산청·원지 방면" },
  { dest: "부산서부(사상)", duration: "약 2시간 10분", freq: "1일 6회 직통", via: "대전통영고속도로" },
  { dest: "대구서부", duration: "약 1시간 20분", freq: "수시 운행", via: "거창 경유" },
  { dest: "대전복합", duration: "약 1시간 20분", freq: "직통 운행", via: "대전통영고속도로" },
  { dest: "광주 · 전주", duration: "약 1시간 10~30분", freq: "연계 운행", via: "인월·남원 방면" },
];

export const HAMYANG_HAPPY_TAXI = {
  title: "함양군 100원 행복택시",
  fare: "주민 부담 100원",
  coverage: "11개 읍·면 45개 오지마을",
  effectiveSince: "2025년 7월 1일",
  desc: "농어촌버스 접근이 어려운 마을 주민이 읍·면 소재지·병원·5일장 이동 시 호출 이용",
  inquiry: "함양군청 건설교통과 / 해당 읍·면사무소",
} as const;

export interface InfraProject {
  id: string;
  name: string;
  status: string;
  tone: SafetyTone;
  date: string;
  desc: string;
}

export const HAMYANG_INFRA_PROJECTS: readonly InfraProject[] = [
  {
    id: "hamyang-ulsan-exp",
    name: "함양~울산 고속도로 (함양·지곡~창녕)",
    status: "개통 완료",
    tone: "ok",
    date: "2026.12.02",
    desc: "통영대전고속도로 지곡IC 연계 개통 · 함양 3대 고속도로 교차 거점화",
  },
  {
    id: "moonlight-rail",
    name: "달빛철도 (광주~함양~대구)",
    status: "추진 확정",
    tone: "info",
    date: "특별법 통과",
    desc: "예비타당성조사 면제 특별법 통과 · 영호남 내륙 동서 철도 함양역 추진",
  },
  {
    id: "daejeon-namhae-rail",
    name: "대전~남해선 철도",
    status: "반영 추진",
    tone: "warn",
    date: "제5차 국가철도망",
    desc: "충북·전북·경남 7개 지자체 공동 건의 · 달빛철도와 함양 십자형 교차 목표",
  },
];
