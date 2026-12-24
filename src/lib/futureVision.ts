import { HAMYANG_ROADS } from "./hamyang-roads";
import type { ResolvedMood } from "./map3d";
import { orientedBoxRing } from "./transit3d";

/**
 * 함양 지역색(천년 대관림·선비문화·산삼 항노화) 및 미래상(3대 고속도로·달빛철도·스마트물류·
 * 영호남 십자형 철도망) 3D 공간 시각화 데이터·기하학 엔진.
 *
 * 모든 사업·거점 정보는 검증된 공공 계획 및 개통 현황을 바탕으로 단계("개통·운영 중" /
 * "특별법·국책 확정" / "국가계획·복원 추진")를 명시해 사실과 구상을 명확히 구분한다.
 */

const METERS_PER_LAT = 111_132;
const METERS_PER_LNG = 90_620;

export type VisionStage = "live" | "confirmed" | "planned";
export type VisionPillar = "mobility" | "industry" | "ecology" | "wellness";

export const VISION_STAGE_META: Record<
  VisionStage,
  { label: string; color: string; tone: "ok" | "info" | "warn" }
> = {
  live: { label: "개통·운영 중", color: "#0f766e", tone: "ok" },
  confirmed: { label: "특별법·국책 확정", color: "#0284c7", tone: "info" },
  planned: { label: "국가계획·복원 추진", color: "#d97706", tone: "warn" },
};

export const VISION_PILLAR_META: Record<
  VisionPillar,
  { label: string; shortLabel: string; color: string }
> = {
  mobility: { label: "광역 교통·철도", shortLabel: "교통·철도", color: "#0284c7" },
  industry: { label: "스마트물류·미래산업", shortLabel: "물류·신산업", color: "#d97706" },
  ecology: { label: "대관림 생태·선비유산", shortLabel: "대관림·선비", color: "#10b981" },
  wellness: { label: "산삼 항노화·오르GO", shortLabel: "웰니스·명산", color: "#0f766e" },
};

export interface FutureVisionHub {
  id: string;
  name: string;
  shortLabel: string;
  pillar: VisionPillar;
  stage: VisionStage;
  period: string;
  dong: string;
  lat: number;
  lng: number;
  radiusM: number;
  desc: string;
  camera: {
    zoom: number;
    pitch: number;
    bearing: number;
  };
}

export const FUTURE_VISION_HUBS: readonly FutureVisionHub[] = [
  {
    id: "hub-bukhamyang-jc",
    name: "함양~울산 고속도로 기점 (북함양JC · 지곡IC)",
    shortLabel: "북함양JC·지곡IC",
    pillar: "mobility",
    stage: "live",
    period: "2026.12.02 개통",
    dong: "지곡면",
    lat: 35.5938,
    lng: 127.7752,
    radiusM: 420,
    desc: "고속국도 제14호선 함양~창녕 구간 개통으로 영호남 내륙과 동남권(울산·밀양)을 직결하는 동서2축 대동맥 완성",
    camera: { zoom: 13.9, pitch: 55, bearing: 65 },
  },
  {
    id: "hub-hamyang-jc",
    name: "함양분기점(JC) 3대 고속도로 허브",
    shortLabel: "함양JC 3대 축",
    pillar: "mobility",
    stage: "live",
    period: "운영 중",
    dong: "지곡면·함양읍",
    lat: 35.5348,
    lng: 127.77,
    radiusM: 380,
    desc: "통영~대전(남북)·광주~대구(동서)·함양~울산 고속도로가 교차하는 남부내륙 광역 교통 결절점",
    camera: { zoom: 14.0, pitch: 54, bearing: -35 },
  },
  {
    id: "hub-dalbit-station",
    name: "달빛철도 함양역 복합환승센터 (구상)",
    shortLabel: "달빛철도 함양역",
    pillar: "mobility",
    stage: "confirmed",
    period: "특별법 공포 · 2030 목표",
    dong: "함양읍 신관리 일원",
    lat: 35.5055,
    lng: 127.7355,
    radiusM: 280,
    desc: "광주~함양~대구 198.8km 달빛철도 특별법(예타 면제) 확정 · 영호남 1시간대 연결 미래 광역 철도 거점",
    camera: { zoom: 15.6, pitch: 58, bearing: -24 },
  },
  {
    id: "hub-cross-rail",
    name: "영호남 내륙 십자형(十字) 광역철도 교차 구상",
    shortLabel: "십자형 철도망",
    pillar: "mobility",
    stage: "planned",
    period: "제5차 국가철도망 추진",
    dong: "함양읍",
    lat: 35.5085,
    lng: 127.7375,
    radiusM: 520,
    desc: "달빛철도(동서)와 대전~남해선(203km)·울산~전주 고속철도(244km)를 함양에서 십자형으로 연결하는 제5차 국가철도망 반영 추진",
    camera: { zoom: 11.9, pitch: 52, bearing: -16 },
  },
  {
    id: "hub-shingwan-logistics",
    name: "함양 e-커머스 전략산업 투자선도지구",
    shortLabel: "스마트물류 선도지구",
    pillar: "industry",
    stage: "confirmed",
    period: "국토부 투자선도지구",
    dong: "함양읍 신관리",
    lat: 35.5018,
    lng: 127.7315,
    radiusM: 320,
    desc: "전국 유일 농촌형 투자선도지구 선정 · 스마트 물류·유통·농특산물 콜드체인과 근로자 주거·생활SOC 결합 거점",
    camera: { zoom: 15.4, pitch: 58, bearing: 32 },
  },
  {
    id: "hub-sudong-emobility",
    name: "수동 일반산단 · 농공단지 e-모빌리티·항노화 벨트",
    shortLabel: "수동 신산업 벨트",
    pillar: "industry",
    stage: "live",
    period: "가동·확장 중",
    dong: "수동면",
    lat: 35.5365,
    lng: 127.793,
    radiusM: 640,
    desc: "친환경 전기버스·자동차 부품 제조(수동 일반산단)와 죽염·산양삼 항노화 바이오 가공(수동 농공단지, 분양률 100%) 산업축",
    camera: { zoom: 13.7, pitch: 54, bearing: -20 },
  },
  {
    id: "hub-daegwanrim-eco",
    name: "천년 대관림(상림~위천~하림) 도시생태축 복원",
    shortLabel: "대관림 생태축",
    pillar: "ecology",
    stage: "planned",
    period: "도시생태축 복원 추진",
    dong: "함양읍",
    lat: 35.5188,
    lng: 127.7285,
    radiusM: 460,
    desc: "통일신라 최치원 선생이 조성한 옛 대관림(상림공원~위천~하림공원 3.2km)을 잇는 수변 생태녹지축 복원 프로젝트",
    camera: { zoom: 13.9, pitch: 52, bearing: -28 },
  },
  {
    id: "hub-wellness-oreugo",
    name: "대봉산 산삼항노화 휴양밸리 & 오르GO 15대 명산",
    shortLabel: "산삼·오르GO 웰니스",
    pillar: "wellness",
    stage: "live",
    period: "휴양밸리사업소 운영",
    dong: "병곡·서하면",
    lat: 35.6037,
    lng: 127.6955,
    radiusM: 520,
    desc: "해발 500~950m 산양삼 특구(207임가·556.4ha), 3.93km 산악 모노레일, 1,000m 이상 15대 명산 완등 체류형 웰니스 거점",
    camera: { zoom: 14.0, pitch: 56, bearing: -145 },
  },
];

// ── 달빛철도 · 십자형 철도망 · 대관림 · 선비문화 코리더 ────────────────────

const DALBIT_MAIN_CONTROL: readonly [number, number][] = [
  [35.468, 127.618],
  [35.485, 127.675],
  [35.5055, 127.7355],
  [35.54, 127.802],
  [35.588, 127.868],
];

const FIFTH_PLAN_CROSS_CONTROL: readonly [number, number][] = [
  [35.755, 127.668],
  [35.635, 127.708],
  [35.5055, 127.7355],
  [35.432, 127.778],
];

const DAEGWANRIM_ECO_PATH: readonly [number, number][] = [
  [35.5322, 127.7169],
  [35.5277, 127.7175],
  [35.521, 127.7222],
  [35.5162, 127.7305],
  [35.511328, 127.739131],
];

const SEONBI_HERITAGE_BELT: readonly [number, number][] = [
  [35.527705, 127.717528], // 상림공원
  [35.56465, 127.76553], // 개평한옥마을
  [35.548977, 127.783512], // 남계서원
  [35.627962, 127.737277], // 거연정
  [35.620529, 127.751836], // 동호정
  [35.628697, 127.784104], // 농월정
  [35.629244, 127.812889], // 안의 광풍루
];

/** 제어점 배열을 부드러운 Catmull-Rom 곡선으로 보간 */
function interpolateSmooth(
  pts: readonly [number, number][],
  totalSteps: number,
): [number, number][] {
  if (pts.length < 2) return pts.map(([lat, lng]) => [lat, lng]);
  const out: [number, number][] = [];
  const segs = pts.length - 1;
  for (let i = 0; i <= totalSteps; i++) {
    const u = (i / totalSteps) * segs;
    const idx = Math.min(segs - 1, Math.floor(u));
    const t = u - idx;
    const p0 = pts[Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[Math.min(segs, idx + 1)];
    const p3 = pts[Math.min(segs, idx + 2)];
    const t2 = t * t;
    const t3 = t2 * t;
    const lat =
      0.5 *
      (2 * p1[0] +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
    const lng =
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
    out.push([lat, lng]);
  }
  return out;
}

export const DALBIT_MAIN_SMOOTH: readonly [number, number][] = interpolateSmooth(
  DALBIT_MAIN_CONTROL,
  36,
);

const FIFTH_PLAN_CROSS_SMOOTH: readonly [number, number][] = interpolateSmooth(
  FIFTH_PLAN_CROSS_CONTROL,
  28,
);

interface PathMetrics {
  cumDistM: number[];
  totalM: number;
}

function buildPathMetrics(path: readonly [number, number][]): PathMetrics {
  const cumDistM: number[] = [0];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const dEast = (path[i][1] - path[i - 1][1]) * METERS_PER_LNG;
    const dNorth = (path[i][0] - path[i - 1][0]) * METERS_PER_LAT;
    total += Math.hypot(dEast, dNorth);
    cumDistM.push(total);
  }
  return { cumDistM, totalM: total };
}

const DALBIT_METRICS = buildPathMetrics(DALBIT_MAIN_SMOOTH);

function samplePathAt(
  path: readonly [number, number][],
  metrics: PathMetrics,
  distM: number,
): { lat: number; lng: number; headingDeg: number } {
  const clamped = Math.max(0, Math.min(metrics.totalM, distM));
  const cum = metrics.cumDistM;
  let segIdx = 0;
  for (let i = 1; i < cum.length; i++) {
    if (clamped <= cum[i]) {
      segIdx = i - 1;
      break;
    }
  }
  const d0 = cum[segIdx];
  const d1 = cum[segIdx + 1] ?? metrics.totalM;
  const frac = d1 > d0 ? (clamped - d0) / (d1 - d0) : 0;
  const [lat1, lng1] = path[segIdx];
  const [lat2, lng2] = path[segIdx + 1] ?? path[segIdx];
  const dEast = (lng2 - lng1) * METERS_PER_LNG;
  const dNorth = (lat2 - lat1) * METERS_PER_LAT;
  const headingDeg = ((Math.atan2(dEast, dNorth) * 180) / Math.PI + 360) % 360;
  return {
    lat: lat1 + (lat2 - lat1) * frac,
    lng: lng1 + (lng2 - lng1) * frac,
    headingDeg,
  };
}

/** 3대 고속도로 · 달빛철도 · 제5차 십자형 철도 · 대관림 생태축 · 선비문화 벨트 GeoJSON */
export function buildFutureCorridorsGeoJSON(): {
  expressways: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  railways: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  ecoBelts: GeoJSON.FeatureCollection<GeoJSON.LineString>;
} {
  const expFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  for (const r of HAMYANG_ROADS) {
    if (!r.expressway || r.path.length < 2) continue;
    let corridorKind: "exp-ulsan" | "exp-gwangju-daegu" | "exp-tongyeong-daejeon" | null = null;
    if (r.name.includes("함양울산")) corridorKind = "exp-ulsan";
    else if (r.name.includes("광주대구")) corridorKind = "exp-gwangju-daegu";
    else if (r.name.includes("통영대전") || r.name.includes("Tongyeong")) {
      corridorKind = "exp-tongyeong-daejeon";
    }
    if (!corridorKind) continue;
    expFeatures.push({
      type: "Feature",
      properties: {
        name:
          corridorKind === "exp-ulsan"
            ? "함양~울산고속도로 (2026.12 개통)"
            : corridorKind === "exp-gwangju-daegu"
              ? "광주~대구고속도로"
              : "통영~대전고속도로",
        corridorKind,
      },
      geometry: {
        type: "LineString",
        coordinates: r.path.map(([lat, lng]) => [lng, lat]),
      },
    });
  }

  const railFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [
    {
      type: "Feature",
      properties: {
        id: "dalbit-main",
        railKind: "dalbit-main",
        name: "달빛철도 본선 (광주~함양~대구, 특별법 확정 · 노선 구상)",
      },
      geometry: {
        type: "LineString",
        coordinates: DALBIT_MAIN_SMOOTH.map(([lat, lng]) => [lng, lat]),
      },
    },
    {
      type: "Feature",
      properties: {
        id: "fifth-plan-cross",
        railKind: "fifth-plan-cross",
        name: "제5차 국가철도망 남북 십자형 연계선 (대전~남해·울산~전주 구상)",
      },
      geometry: {
        type: "LineString",
        coordinates: FIFTH_PLAN_CROSS_SMOOTH.map(([lat, lng]) => [lng, lat]),
      },
    },
  ];

  const ecoFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [
    {
      type: "Feature",
      properties: {
        id: "belt-daegwanrim",
        beltKind: "daegwanrim",
        name: "천년 대관림 생태축 (상림~위천~하림 3.2km 복원 구상)",
      },
      geometry: {
        type: "LineString",
        coordinates: DAEGWANRIM_ECO_PATH.map(([lat, lng]) => [lng, lat]),
      },
    },
    {
      type: "Feature",
      properties: {
        id: "belt-seonbi",
        beltKind: "seonbi",
        name: "함양 선비문화 유산 벨트 (상림~개평~남계서원~화림동~광풍루)",
      },
      geometry: {
        type: "LineString",
        coordinates: SEONBI_HERITAGE_BELT.map(([lat, lng]) => [lng, lat]),
      },
    },
  ];

  return {
    expressways: { type: "FeatureCollection", features: expFeatures },
    railways: { type: "FeatureCollection", features: railFeatures },
    ecoBelts: { type: "FeatureCollection", features: ecoFeatures },
  };
}

function makeCircleRing(lat: number, lng: number, radiusM: number, segs = 28): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    ring.push([
      lng + (Math.cos(a) * radiusM) / METERS_PER_LNG,
      lat + (Math.sin(a) * radiusM) / METERS_PER_LAT,
    ]);
  }
  ring.push(ring[0]);
  return ring;
}

/**
 * 8개 미래 전략 거점 영역 + 신관리 오픈 부지(반경 90m 내 기존 건물 0동 검증)의
 * 「달빛철도 함양역 복합환승센터(구상 3D)」 및 「e-커머스 스마트물류 캠퍼스(구상 3D)」 생성.
 */
export function buildFutureHubs3DGeoJSON(
  mood: ResolvedMood,
  terrainLiftM: number,
): {
  zones: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  extrusions: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  points: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const lift = Math.max(0, terrainLiftM * 0.5);
  const isDark = mood === "night" || mood === "twin";

  const zones: GeoJSON.Feature<GeoJSON.Polygon>[] = FUTURE_VISION_HUBS.map((hub) => ({
    type: "Feature",
    properties: {
      id: hub.id,
      name: hub.name,
      pillar: hub.pillar,
      stage: hub.stage,
      color: VISION_PILLAR_META[hub.pillar].color,
    },
    geometry: {
      type: "Polygon",
      coordinates: [makeCircleRing(hub.lat, hub.lng, hub.radiusM, 28)],
    },
  }));

  const extrusions: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const pushBox = (
    props: {
      hubId: string;
      name: string;
      desc: string;
      stageLabel: string;
      lat: number;
      lng: number;
      color: string;
    },
    lat: number,
    lng: number,
    headingDeg: number,
    lenM: number,
    widthM: number,
    baseM: number,
    heightM: number,
    fwdOffset = 0,
    rightOffset = 0,
  ) => {
    extrusions.push({
      type: "Feature",
      properties: {
        ...props,
        base: Number((baseM + lift).toFixed(2)),
        height: Number((heightM + lift).toFixed(2)),
      },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(lat, lng, headingDeg, lenM, widthM, fwdOffset, rightOffset)],
      },
    });
  };

  // 1) 달빛철도 함양역 복합환승센터 (35.5055, 127.7355, 방위각 64°)
  const stLat = 35.5055;
  const stLng = 127.7355;
  const stHdg = 64;
  const stBaseProps = {
    hubId: "hub-dalbit-station",
    name: "달빛철도 함양역 복합환승센터 (구상 3D)",
    desc: "지리산 3연봉을 형상화한 3단 곡선 캐노피와 고가 선로·파노라마 대합실을 갖춘 미래 함양역 구상 모델",
    stageLabel: VISION_STAGE_META.confirmed.label,
    lat: stLat,
    lng: stLng,
  };

  // 환승 광장 기단 (96m x 54m)
  pushBox(
    { ...stBaseProps, color: isDark ? "#1e293b" : "#cbd5e1" },
    stLat,
    stLng,
    stHdg,
    96,
    54,
    0,
    1.8,
  );
  // 고가 철도 승강장 데크 (130m x 18m)
  pushBox(
    { ...stBaseProps, color: isDark ? "#334155" : "#94a3b8" },
    stLat,
    stLng,
    stHdg,
    130,
    18,
    5.6,
    8.2,
    0,
    -11,
  );
  // 승강장 지지 교각 5기
  for (let i = -2; i <= 2; i++) {
    pushBox(
      { ...stBaseProps, color: isDark ? "#475569" : "#64748b" },
      stLat,
      stLng,
      stHdg,
      5.2,
      11.5,
      1.8,
      5.6,
      i * 25,
      -11,
    );
  }
  // 파노라마 글래스 대합실 (68m x 32m) — 야간/트윈 시 밝은 비취-골드 발광
  pushBox(
    { ...stBaseProps, color: isDark ? "#2dd4bf" : "#0ea5e9" },
    stLat,
    stLng,
    stHdg,
    68,
    32,
    1.8,
    11.8,
    0,
    5,
  );
  // 전면 목재 루버 처마
  pushBox(
    { ...stBaseProps, color: isDark ? "#b45309" : "#c2783e" },
    stLat,
    stLng,
    stHdg,
    74,
    7.5,
    10.6,
    12.5,
    0,
    21,
  );
  // 지리산 3연봉 형상 3단 곡선 에메랄드-실버 웨이브 캐노피 루프 (최고 21m)
  pushBox(
    { ...stBaseProps, color: isDark ? "#0d9488" : "#0f766e" },
    stLat,
    stLng,
    stHdg,
    88,
    39,
    11.8,
    14.6,
    0,
    4,
  );
  pushBox(
    { ...stBaseProps, color: isDark ? "#5eead4" : "#e2e8f0" },
    stLat,
    stLng,
    stHdg,
    48,
    32,
    14.6,
    17.8,
    0,
    4,
  );
  pushBox(
    { ...stBaseProps, color: isDark ? "#fbbf24" : "#f59e0b" },
    stLat,
    stLng,
    stHdg,
    22,
    24,
    17.8,
    21.0,
    0,
    4,
  );

  // 2) 함양 e-커머스 스마트물류 투자선도지구 캠퍼스 (35.5018, 127.7315, 방위각 64°)
  const lgLat = 35.5018;
  const lgLng = 127.7315;
  const lgHdg = 64;
  const lgBaseProps = {
    hubId: "hub-shingwan-logistics",
    name: "함양 e-커머스 스마트물류 투자선도지구 (구상 3D)",
    desc: "스마트 풀필먼트 허브·농특산물 콜드체인 센터·청년·근로자 복합지원 코어 타워로 구성된 신관리 투자선도지구 구상",
    stageLabel: VISION_STAGE_META.confirmed.label,
    lat: lgLat,
    lng: lgLng,
  };

  // 캠퍼스 베이스
  pushBox(
    { ...lgBaseProps, color: isDark ? "#1e293b" : "#dbe4e0" },
    lgLat,
    lgLng,
    lgHdg,
    166,
    98,
    0,
    1.2,
  );
  // 스마트 풀필먼트 허브동 (82m x 42m)
  pushBox(
    { ...lgBaseProps, color: isDark ? "#334155" : "#e2e8f0" },
    lgLat,
    lgLng,
    lgHdg,
    82,
    42,
    1.2,
    13.5,
    -30,
    -14,
  );
  // 옥상 태양광 블루-틸 패널 어레이 (3열)
  for (let row = -1; row <= 1; row++) {
    pushBox(
      { ...lgBaseProps, color: isDark ? "#0284c7" : "#0f766e" },
      lgLat,
      lgLng,
      lgHdg,
      68,
      7.5,
      13.5,
      14.3,
      -30,
      -14 + row * 12,
    );
  }
  // 농특산물 콜드체인 센터동 (56m x 32m)
  pushBox(
    { ...lgBaseProps, color: isDark ? "#1e3a5f" : "#cbd5e1" },
    lgLat,
    lgLng,
    lgHdg,
    56,
    32,
    1.2,
    11.5,
    42,
    -16,
  );
  pushBox(
    { ...lgBaseProps, color: isDark ? "#38bdf8" : "#0ea5e9" },
    lgLat,
    lgLng,
    lgHdg,
    48,
    24,
    11.5,
    12.4,
    42,
    -16,
  );
  // 청년·근로자 복합지원 코어 타워 (28m x 24m, 높이 24m)
  pushBox(
    { ...lgBaseProps, color: isDark ? "#0f766e" : "#115e59" },
    lgLat,
    lgLng,
    lgHdg,
    28,
    24,
    1.2,
    20.0,
    36,
    22,
  );
  pushBox(
    { ...lgBaseProps, color: isDark ? "#fbbf24" : "#f59e0b" },
    lgLat,
    lgLng,
    lgHdg,
    24,
    20,
    20.0,
    24.0,
    36,
    22,
  );

  const points: GeoJSON.Feature<GeoJSON.Point>[] = FUTURE_VISION_HUBS.map((hub) => {
    const st = VISION_STAGE_META[hub.stage];
    return {
      type: "Feature",
      properties: {
        id: hub.id,
        name: hub.name,
        shortLabel: `${hub.shortLabel}\n[${st.label}]`,
        pillar: hub.pillar,
        stage: hub.stage,
        stageLabel: st.label,
        period: hub.period,
        dong: hub.dong,
        desc: `[${st.label} · ${hub.period}] ${hub.dong} · ${hub.desc}`,
        color: st.color,
        lat: hub.lat,
        lng: hub.lng,
      },
      geometry: {
        type: "Point",
        coordinates: [hub.lng, hub.lat],
      },
    };
  });

  return {
    zones: { type: "FeatureCollection", features: zones },
    extrusions: { type: "FeatureCollection", features: extrusions },
    points: { type: "FeatureCollection", features: points },
  };
}

/** 실시간 주행 3D 「달빛철도 미래 고속열차」 (3량 편성, 46초 왕복/순환) */
export function buildDalbitTrain3D(
  timeMs: number,
  zoomScale: number,
  baseLiftM: number,
): {
  extrusions: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  labels: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const scale = Math.max(0.95, Math.min(2.6, zoomScale));
  const rawPhase = (timeMs / 46_000) % 2;
  const forward = rawPhase < 1;
  const t01 = forward ? rawPhase : 2 - rawPhase;
  const distM = t01 * DALBIT_METRICS.totalM;
  const center = samplePathAt(DALBIT_MAIN_SMOOTH, DALBIT_METRICS, distM);
  const headingDeg = forward ? center.headingDeg : (center.headingDeg + 180) % 360;

  const propsBase = {
    hubId: "hub-dalbit-station",
    name: "달빛철도 미래 고속열차 (구상 시뮬레이션)",
    desc: "광주~함양~대구 198.8km 달빛철도 본선을 달리는 영호남 동서 고속열차 3D 연출",
    stageLabel: VISION_STAGE_META.confirmed.label,
    lat: center.lat,
    lng: center.lng,
  };

  const extrusions: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const carLen = 15.5 * scale;
  const carW = 3.8 * scale;
  const gap = 1.4 * scale;
  const baseH = 8.4 + baseLiftM;

  for (const idx of [-1, 0, 1]) {
    const fwd = idx * (carLen + gap);
    // 화이트 에어로 차체
    extrusions.push({
      type: "Feature",
      properties: {
        ...propsBase,
        color: "#f8fafc",
        base: Number(baseH.toFixed(2)),
        height: Number((baseH + 3.2 * scale).toFixed(2)),
      },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(center.lat, center.lng, headingDeg, carLen, carW, fwd, 0)],
      },
    });
    // 상림 비취 포인트 측면 띠
    extrusions.push({
      type: "Feature",
      properties: {
        ...propsBase,
        color: "#0f766e",
        base: Number((baseH + 0.6 * scale).toFixed(2)),
        height: Number((baseH + 1.55 * scale).toFixed(2)),
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          orientedBoxRing(center.lat, center.lng, headingDeg, carLen * 0.99, carW * 1.03, fwd, 0),
        ],
      },
    });
    // 다크 파노라마 창문 띠
    extrusions.push({
      type: "Feature",
      properties: {
        ...propsBase,
        color: "#0f172a",
        base: Number((baseH + 1.8 * scale).toFixed(2)),
        height: Number((baseH + 2.75 * scale).toFixed(2)),
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          orientedBoxRing(center.lat, center.lng, headingDeg, carLen * 0.92, carW * 1.02, fwd, 0),
        ],
      },
    });
    // 산양삼 골드 지붕 라인
    extrusions.push({
      type: "Feature",
      properties: {
        ...propsBase,
        color: "#f59e0b",
        base: Number((baseH + 3.2 * scale).toFixed(2)),
        height: Number((baseH + 3.65 * scale).toFixed(2)),
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          orientedBoxRing(center.lat, center.lng, headingDeg, carLen * 0.88, carW * 0.72, fwd, 0),
        ],
      },
    });
  }

  // 선두 LED 헤드라이트
  extrusions.push({
    type: "Feature",
    properties: {
      ...propsBase,
      color: "#fef08a",
      base: Number((baseH + 1.0 * scale).toFixed(2)),
      height: Number((baseH + 2.1 * scale).toFixed(2)),
    },
    geometry: {
      type: "Polygon",
      coordinates: [
        orientedBoxRing(
          center.lat,
          center.lng,
          headingDeg,
          1.4 * scale,
          carW * 0.82,
          carLen * 1.5 + gap + 0.2 * scale,
          0,
        ),
      ],
    },
  });

  const labels: GeoJSON.FeatureCollection<GeoJSON.Point> = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          ...propsBase,
          label: "달빛철도 (미래 구상)",
        },
        geometry: {
          type: "Point",
          coordinates: [center.lng, center.lat],
        },
      },
    ],
  };

  return {
    extrusions: { type: "FeatureCollection", features: extrusions },
    labels,
  };
}
