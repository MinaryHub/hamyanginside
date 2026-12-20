/**
 * 3D 실시간·노선 대중교통(시내·농어촌 / 시외 / 고속버스) 기하학 엔진.
 *
 * 도로 접선 방향에 정확히 정렬되는 WebGL fill-extrusion 다중 파츠 3D 차량 모델을 생성해
 * 차종별 전장·전고·도색·하부 짐칸·지붕 공조기·스포일러·LED 행선판을 입체적으로 구분한다.
 */

const METERS_PER_LAT = 111_132;
const METERS_PER_LNG = 90_620;

export type Bus3DCategory = "city" | "village" | "intercity" | "express" | "airport";

/**
 * 중심 좌표·방위각(북=0° 시계방향)·길이(m)·폭(m)·전후/좌우 오프셋(m)으로
 * 정확히 회전된 GeoJSON 직사각형 링([lng, lat][])을 만든다.
 */
export function orientedBoxRing(
  lat: number,
  lng: number,
  headingDeg: number,
  lengthM: number,
  widthM: number,
  forwardOffsetM = 0,
  rightOffsetM = 0,
): [number, number][] {
  const rad = (headingDeg * Math.PI) / 180;
  const sinH = Math.sin(rad);
  const cosH = Math.cos(rad);
  const halfL = lengthM * 0.5;
  const halfW = widthM * 0.5;

  const corners: [number, number][] = [
    [forwardOffsetM + halfL, rightOffsetM - halfW],
    [forwardOffsetM + halfL, rightOffsetM + halfW],
    [forwardOffsetM - halfL, rightOffsetM + halfW],
    [forwardOffsetM - halfL, rightOffsetM - halfW],
  ];

  const ring: [number, number][] = corners.map(([f, r]) => {
    const eastM = f * sinH + r * cosH;
    const northM = f * cosH - r * sinH;
    return [lng + eastM / METERS_PER_LNG, lat + northM / METERS_PER_LAT];
  });
  ring.push(ring[0]);
  return ring;
}

/**
 * 진행 방향(headingDeg, 북=0° 시계방향)을 정면으로 가리키는 뾰족한 3D 화살촉(Chevron) 링을 생성한다.
 */
export function orientedChevronRing(
  lat: number,
  lng: number,
  headingDeg: number,
  tipForwardM: number,
  tailForwardM: number,
  notchForwardM: number,
  halfWidthM: number,
): [number, number][] {
  const rad = (headingDeg * Math.PI) / 180;
  const sinH = Math.sin(rad);
  const cosH = Math.cos(rad);
  const pts: [number, number][] = [
    [tipForwardM, 0],
    [tailForwardM, halfWidthM],
    [notchForwardM, 0],
    [tailForwardM, -halfWidthM],
  ];
  const ring: [number, number][] = pts.map(([f, r]) => {
    const eastM = f * sinH + r * cosH;
    const northM = f * cosH - r * sinH;
    return [lng + eastM / METERS_PER_LNG, lat + northM / METERS_PER_LAT];
  });
  ring.push(ring[0]);
  return ring;
}

const COMPASS_KO = ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"] as const;

/** 방위각(0~360°, 북=0° 시계방향)을 한글 8방위 진행 방향으로 변환한다 */
export function headingToKoreanDir(headingDeg: number): string {
  const norm = ((headingDeg % 360) + 360) % 360;
  const idx = Math.round(norm / 45) % 8;
  return COMPASS_KO[idx];
}

export function resolveBusCategory(
  routeName: string,
  category?: Bus3DCategory,
): Bus3DCategory {
  if (category) return category;
  if (/고속/.test(routeName)) return "express";
  if (/시외|직행/.test(routeName)) return "intercity";
  if (/^(M|G|P)\d/.test(routeName)) return "express";
  if (/^0\d|마을|순환/.test(routeName)) return "village";
  return "city";
}

export function busCategoryLabel(category?: Bus3DCategory): string {
  switch (category) {
    case "village":
      return "마을버스";
    case "intercity":
      return "시외버스";
    case "express":
      return "고속버스";
    case "airport":
      return "공항리무진";
    default:
      return "시내·농어촌버스";
  }
}

/** 한국 버스 노선 분류·혼잡도에 맞춘 실제 도색 색상 */
export function busBodyColor(
  routeName: string,
  crowded?: number | null,
  category?: Bus3DCategory,
): string {
  const cat = resolveBusCategory(routeName, category);
  if (cat === "village") return "#16a34a";
  if (cat === "intercity") return "#7c3aed";
  if (cat === "express") return "#b91c1c";
  if (cat === "airport") return "#d97706";
  if (crowded === 4) return "#e11d48";
  if (crowded === 3) return "#ea580c";
  return "#1c7ed6";
}

export interface Bus3DInput {
  key: string;
  routeId: string;
  routeName: string;
  category?: Bus3DCategory;
  sourceMode?: "live" | "corridor";
  corridorDesc?: string;
  lat: number;
  lng: number;
  heading: number;
  crowded?: number | null;
  lowPlate?: boolean;
  nodeName?: string;
}

export interface Vehicle3DBatch {
  shadows: GeoJSON.Feature[];
  extrusions: GeoJSON.Feature[];
  labels: GeoJSON.Feature[];
}

function pushBox(
  out: GeoJSON.Feature[],
  meta: Record<string, unknown>,
  lat: number,
  lng: number,
  heading: number,
  color: string,
  base: number,
  height: number,
  lengthM: number,
  widthM: number,
  forwardOffsetM = 0,
  rightOffsetM = 0,
): void {
  out.push({
    type: "Feature",
    properties: { ...meta, color, base, height },
    geometry: {
      type: "Polygon",
      coordinates: [orientedBoxRing(lat, lng, heading, lengthM, widthM, forwardOffsetM, rightOffsetM)],
    },
  });
}

function addWheelPair(
  out: GeoJSON.Feature[],
  meta: Record<string, unknown>,
  lat: number,
  lng: number,
  heading: number,
  baseLiftM: number,
  wheelBase: number,
  wheelTop: number,
  wheelLen: number,
  wheelThick: number,
  forwardM: number,
  trackHalfW: number,
): void {
  pushBox(out, meta, lat, lng, heading, "#0f172a", baseLiftM + wheelBase, baseLiftM + wheelTop, wheelLen, wheelThick, forwardM, -trackHalfW);
  pushBox(out, meta, lat, lng, heading, "#0f172a", baseLiftM + wheelBase, baseLiftM + wheelTop, wheelLen, wheelThick, forwardM, trackHalfW);
}

/**
 * 버스 1대를 차종별 다중 파츠 3D 모델로 변환한다.
 * - 시내·농어촌 / 마을버스: 컴팩트 저상 비율, 4륜, 흰색 하단 웨이브 띠, 승하차문 2개, 주황 LED, 2분할 루프 팟
 * - 시외버스: 중장거리 코치, 4륜 대형, 메탈릭 그레이 하부 짐칸, 크림 상부 + 퍼플 벨트, 전면 승차문, 통합 장형 루프 공조덕트
 * - 고속버스 / 공항리무진: 하이데커(HD) 장축 코치, 6륜(전륜+후륜 복축), 높은 다크 짐칸, 크림슨+골드 투톤, 에어로 페어링, 리어 스포일러
 */
export function appendBus3D(
  batch: Vehicle3DBatch,
  b: Bus3DInput,
  zoomScale = 1,
  compact = false,
  baseLiftM = 0,
): void {
  const s = Math.max(0.85, Math.min(3.4, zoomScale));
  const cat = resolveBusCategory(b.routeName, b.category);
  const bodyColor = busBodyColor(b.routeName, b.crowded, cat);
  const headingRounded = Math.round(((b.heading % 360) + 360) % 360);
  const sourceMode = b.sourceMode ?? "live";

  const meta = {
    kind: "bus",
    category: cat,
    sourceMode,
    corridorDesc: b.corridorDesc ?? "",
    routeId: b.routeId,
    routeName: b.routeName,
    nodeName: b.nodeName ?? "",
    heading: headingRounded,
    key: b.key,
  };

  if (cat === "express" || cat === "airport") {
    // ── 고속버스 / 공항리무진 (High-Decker 6륜 장축 프리미엄 코치) ──
    const L = (compact ? 16.4 : 18.6) * s;
    const W = (compact ? 4.9 : 5.3) * s;
    const H = 1.38 * s;
    const isAirport = cat === "airport";
    const upperColor = isAirport ? "#d97706" : bodyColor; // #b91c1c
    const trimColor = isAirport ? "#fef3c7" : "#f59e0b";
    const trimUpper = isAirport ? "#fde68a" : "#fbbf24";
    const fairingColor = isAirport ? "#b45309" : "#991b1b";

    batch.shadows.push({
      type: "Feature",
      properties: meta,
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 1.1, W * 1.24, -0.65 * s, 0.85 * s)],
      },
    });

    if (!compact) {
      // 6륜 스탠스: 전륜 1축 + 후륜 복축(드라이브/태그)
      addWheelPair(batch.extrusions, meta, b.lat, b.lng, b.heading, baseLiftM, 0.05 * H, 1.15 * H, L * 0.13, W * 0.12, L * 0.31, W * 0.48);
      addWheelPair(batch.extrusions, meta, b.lat, b.lng, b.heading, baseLiftM, 0.05 * H, 1.15 * H, L * 0.13, W * 0.12, -L * 0.21, W * 0.48);
      addWheelPair(batch.extrusions, meta, b.lat, b.lng, b.heading, baseLiftM, 0.05 * H, 1.15 * H, L * 0.12, W * 0.12, -L * 0.35, W * 0.48);
      // 섀시 & 높은 다크 메탈릭 하부 짐칸(트렁크 베이)
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#1e293b", baseLiftM + 0.35 * H, baseLiftM + 1.15 * H, L * 0.96, W * 0.96);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#334155", baseLiftM + 1.15 * H, baseLiftM + 2.35 * H, L * 0.98, W * 0.99);
      // 측면 짐칸 도어 음영 분할 (중앙 3칸)
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#1e293b", baseLiftM + 1.25 * H, baseLiftM + 2.25 * H, L * 0.38, W * 1.015, L * 0.04, 0);
      // 상부 하이데커 크림슨 본체
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, upperColor, baseLiftM + 2.35 * H, baseLiftM + 5.55 * H, L, W);
      // 골드 프리미엄 벨트라인 & 상단 골드 트리밍
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, trimColor, baseLiftM + 2.32 * H, baseLiftM + 2.8 * H, L * 1.005, W * 1.028);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, trimUpper, baseLiftM + 4.92 * H, baseLiftM + 5.14 * H, L * 0.99, W * 1.022);
      // 고지대 짙은 파노라마 유리창
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#090f1a", baseLiftM + 2.9 * H, baseLiftM + 4.82 * H, L * 0.91, W * 1.032, L * 0.028, 0);
      // 우측 전방 고속버스 출입문(접이식 스윙도어)
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#1e293b", baseLiftM + 1.0 * H, baseLiftM + 4.25 * H, L * 0.09, W * 0.08, L * 0.38, W * 0.49);
      // 전면 크롬 그릴 바 & 듀얼 헤드라이트
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#e2e8f0", baseLiftM + 1.35 * H, baseLiftM + 1.85 * H, L * 0.05, W * 0.56, L * 0.49, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fef08a", baseLiftM + 1.45 * H, baseLiftM + 2.05 * H, L * 0.06, W * 0.22, L * 0.49, -W * 0.36);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fef08a", baseLiftM + 1.45 * H, baseLiftM + 2.05 * H, L * 0.06, W * 0.22, L * 0.49, W * 0.36);
      // 전면 골드-앰버 LED 행선판
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fde047", baseLiftM + 4.92 * H, baseLiftM + 5.38 * H, L * 0.05, W * 0.62, L * 0.495, 0);
      // 후면 와이드 LED 테일 바
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#ef4444", baseLiftM + 1.55 * H, baseLiftM + 2.1 * H, L * 0.055, W * 0.9, -L * 0.495, 0);
      // 지붕 전방 에어로 페어링, 중앙 장형 화이트 공조 유닛, 후방 블랙 스포일러 윙
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, fairingColor, baseLiftM + 5.55 * H, baseLiftM + 6.18 * H, L * 0.22, W * 0.88, L * 0.34, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#f8fafc", baseLiftM + 5.55 * H, baseLiftM + 6.38 * H, L * 0.48, W * 0.68, -L * 0.02, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#cbd5e1", baseLiftM + 6.38 * H, baseLiftM + 6.52 * H, L * 0.32, W * 0.46, -L * 0.02, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#0f172a", baseLiftM + 5.55 * H, baseLiftM + 6.22 * H, L * 0.1, W * 0.96, -L * 0.44, 0);
    } else {
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#1e293b", baseLiftM + 0.4 * H, baseLiftM + 2.2 * H, L * 0.96, W * 0.98);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, upperColor, baseLiftM + 2.2 * H, baseLiftM + 5.5 * H, L, W);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, trimColor, baseLiftM + 2.25 * H, baseLiftM + 2.85 * H, L * 1.01, W * 1.04);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#090f1a", baseLiftM + 2.95 * H, baseLiftM + 5.0 * H, L * 0.18, W * 1.04, L * 0.43, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#f8fafc", baseLiftM + 5.5 * H, baseLiftM + 6.35 * H, L * 0.56, W * 0.7, -L * 0.02, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#0f172a", baseLiftM + 5.5 * H, baseLiftM + 6.18 * H, L * 0.12, W * 0.96, -L * 0.44, 0);
    }

    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: upperColor, base: baseLiftM + 0.25 * H, height: baseLiftM + 1.05 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedChevronRing(b.lat, b.lng, b.heading, L * 0.92, L * 0.56, L * 0.65, W * 0.4)],
      },
    });
    batch.labels.push({
      type: "Feature",
      properties: {
        ...meta,
        label: isAirport ? `공항 ${b.routeName}` : `고속 ${b.routeName}`,
        bg: upperColor,
      },
      geometry: { type: "Point", coordinates: [b.lng, b.lat] },
    });
    return;
  }

  if (cat === "intercity") {
    // ── 시외버스 (중장거리 투톤 코치: 메탈릭 그레이 짐칸 + 크림 상부 + 퍼플 벨트) ──
    const L = (compact ? 14.8 : 16.8) * s;
    const W = (compact ? 4.7 : 5.1) * s;
    const H = 1.22 * s;
    const beltColor = "#7c3aed";
    const stripeColor = "#c4b5fd";

    batch.shadows.push({
      type: "Feature",
      properties: meta,
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 1.08, W * 1.2, -0.58 * s, 0.78 * s)],
      },
    });

    if (!compact) {
      // 4륜 대형 코치 휠
      addWheelPair(batch.extrusions, meta, b.lat, b.lng, b.heading, baseLiftM, 0.05 * H, 1.08 * H, L * 0.14, W * 0.12, L * 0.3, W * 0.48);
      addWheelPair(batch.extrusions, meta, b.lat, b.lng, b.heading, baseLiftM, 0.05 * H, 1.08 * H, L * 0.14, W * 0.12, -L * 0.28, W * 0.48);
      // 하부 섀시 & 3베이 메탈릭 그레이 짐칸
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#334155", baseLiftM + 0.35 * H, baseLiftM + 1.05 * H, L * 0.96, W * 0.96);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#475569", baseLiftM + 1.05 * H, baseLiftM + 2.05 * H, L * 0.98, W * 0.99);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#334155", baseLiftM + 1.15 * H, baseLiftM + 1.95 * H, L * 0.14, W * 1.015, L * 0.12, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#334155", baseLiftM + 1.15 * H, baseLiftM + 1.95 * H, L * 0.14, W * 1.015, -L * 0.07, 0);
      // 크림-화이트 상부 선체
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#f8fafc", baseLiftM + 2.05 * H, baseLiftM + 5.15 * H, L, W);
      // 시외버스 로열 퍼플 리버리 벨트 & 라벤더 핀스트라이프
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, beltColor, baseLiftM + 2.05 * H, baseLiftM + 2.65 * H, L * 1.005, W * 1.026);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, stripeColor, baseLiftM + 2.65 * H, baseLiftM + 2.82 * H, L * 1.002, W * 1.022);
      // 스모크 파노라마 코치 유리창
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#111c30", baseLiftM + 2.85 * H, baseLiftM + 4.55 * H, L * 0.9, W * 1.032, L * 0.025, 0);
      // 우측 전면 1도어 코치 승차문
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#334155", baseLiftM + 0.9 * H, baseLiftM + 4.05 * H, L * 0.095, W * 0.08, L * 0.37, W * 0.49);
      // 전면 라벤더 LED 행선판 & 헤드라이트 / 후면 테일라이트
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#ddd6fe", baseLiftM + 4.62 * H, baseLiftM + 5.0 * H, L * 0.05, W * 0.56, L * 0.495, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fef08a", baseLiftM + 1.3 * H, baseLiftM + 1.85 * H, L * 0.06, W * 0.22, L * 0.49, -W * 0.34);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fef08a", baseLiftM + 1.3 * H, baseLiftM + 1.85 * H, L * 0.06, W * 0.22, L * 0.49, W * 0.34);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#ef4444", baseLiftM + 1.35 * H, baseLiftM + 1.9 * H, L * 0.055, W * 0.24, -L * 0.49, -W * 0.33);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#ef4444", baseLiftM + 1.35 * H, baseLiftM + 1.9 * H, L * 0.055, W * 0.24, -L * 0.49, W * 0.33);
      // 중앙 통합형 장형 루프 공조 덕트
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#e2e8f0", baseLiftM + 5.15 * H, baseLiftM + 5.88 * H, L * 0.56, W * 0.64, -L * 0.04, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#94a3b8", baseLiftM + 5.88 * H, baseLiftM + 6.02 * H, L * 0.34, W * 0.44, -L * 0.04, 0);
    } else {
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#475569", baseLiftM + 0.4 * H, baseLiftM + 1.95 * H, L * 0.96, W * 0.98);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#f8fafc", baseLiftM + 1.95 * H, baseLiftM + 5.1 * H, L, W);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, beltColor, baseLiftM + 2.0 * H, baseLiftM + 2.75 * H, L * 1.01, W * 1.04);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#111c30", baseLiftM + 2.9 * H, baseLiftM + 4.7 * H, L * 0.17, W * 1.04, L * 0.43, 0);
      pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#e2e8f0", baseLiftM + 5.1 * H, baseLiftM + 5.85 * H, L * 0.58, W * 0.66, -L * 0.03, 0);
    }

    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: beltColor, base: baseLiftM + 0.25 * H, height: baseLiftM + 1.05 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedChevronRing(b.lat, b.lng, b.heading, L * 0.9, L * 0.56, L * 0.65, W * 0.38)],
      },
    });
    batch.labels.push({
      type: "Feature",
      properties: {
        ...meta,
        label: `시외 ${b.routeName}`,
        bg: beltColor,
      },
      geometry: { type: "Point", coordinates: [b.lng, b.lat] },
    });
    return;
  }

  // ── 시내·농어촌 / 마을버스 (컴팩트 저상 4륜 · 2도어 · 흰색 하단 띠 · 주황 LED · 2분할 루프 팟) ──
  const L = (compact ? 12.6 : 14.2) * s;
  const W = (compact ? 4.4 : 4.9) * s;
  const H = 1.06 * s;

  batch.shadows.push({
    type: "Feature",
    properties: meta,
    geometry: {
      type: "Polygon",
      coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 1.08, W * 1.18, -0.5 * s, 0.7 * s)],
    },
  });

  if (!compact) {
    // 4륜 컴팩트 휠
    addWheelPair(batch.extrusions, meta, b.lat, b.lng, b.heading, baseLiftM, 0.04 * H, 1.0 * H, L * 0.145, W * 0.12, L * 0.29, W * 0.48);
    addWheelPair(batch.extrusions, meta, b.lat, b.lng, b.heading, baseLiftM, 0.04 * H, 1.0 * H, L * 0.145, W * 0.12, -L * 0.29, W * 0.48);
    // 섀시 & 저상 차체
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#1e293b", baseLiftM + 0.22 * H, baseLiftM + 0.95 * H, L * 0.96, W * 0.95);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, bodyColor, baseLiftM + 0.9 * H, baseLiftM + 4.85 * H, L, W);
    // 하단 화이트 웨이브 띠
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#f1f5f9", baseLiftM + 1.15 * H, baseLiftM + 1.65 * H, L * 1.005, W * 1.022);
    // 넓은 도시형 랩어라운드 유리창
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#132238", baseLiftM + 2.35 * H, baseLiftM + 4.28 * H, L * 0.89, W * 1.032, L * 0.03, 0);
    // 우측 전·중문 2개 승하차 도어 홈
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#0f172a", baseLiftM + 0.65 * H, baseLiftM + 3.95 * H, L * 0.09, W * 0.08, L * 0.34, W * 0.49);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#0f172a", baseLiftM + 0.65 * H, baseLiftM + 3.95 * H, L * 0.11, W * 0.08, -L * 0.04, W * 0.49);
    // 전면 주황색 노선 LED 표시등 & 분리형 좌/우 헤드라이트·테일라이트
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fb923c", baseLiftM + 4.32 * H, baseLiftM + 4.7 * H, L * 0.05, W * 0.52, L * 0.495, 0);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fef08a", baseLiftM + 1.2 * H, baseLiftM + 1.72 * H, L * 0.06, W * 0.2, L * 0.49, -W * 0.34);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#fef08a", baseLiftM + 1.2 * H, baseLiftM + 1.72 * H, L * 0.06, W * 0.2, L * 0.49, W * 0.34);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#ef4444", baseLiftM + 1.25 * H, baseLiftM + 1.78 * H, L * 0.055, W * 0.2, -L * 0.49, -W * 0.34);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#ef4444", baseLiftM + 1.25 * H, baseLiftM + 1.78 * H, L * 0.055, W * 0.2, -L * 0.49, W * 0.34);
    // 화이트 루프 데크 & 전/후 2분할 CNG·전기 배터리/에어컨 팟
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#f8fafc", baseLiftM + 4.85 * H, baseLiftM + 5.1 * H, L * 0.94, W * 0.9);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#e2e8f0", baseLiftM + 5.1 * H, baseLiftM + 5.82 * H, L * 0.32, W * 0.68, L * 0.17, 0);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#cbd5e1", baseLiftM + 5.1 * H, baseLiftM + 5.72 * H, L * 0.26, W * 0.64, -L * 0.23, 0);
  } else {
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, bodyColor, baseLiftM + 0.45 * H, baseLiftM + 4.85 * H, L, W);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#0f172a", baseLiftM + 2.1 * H, baseLiftM + 4.6 * H, L * 0.16, W * 1.04, L * 0.44, 0);
    pushBox(batch.extrusions, meta, b.lat, b.lng, b.heading, "#f8fafc", baseLiftM + 4.85 * H, baseLiftM + 5.75 * H, L * 0.5, W * 0.66, -L * 0.03, 0);
  }

  batch.extrusions.push({
    type: "Feature",
    properties: { ...meta, color: bodyColor, base: baseLiftM + 0.25 * H, height: baseLiftM + 1.0 * H },
    geometry: {
      type: "Polygon",
      coordinates: [orientedChevronRing(b.lat, b.lng, b.heading, L * 0.9, L * 0.58, L * 0.66, W * 0.36)],
    },
  });

  batch.labels.push({
    type: "Feature",
    properties: {
      ...meta,
      label: !compact && b.lowPlate ? `${b.routeName} 저상` : b.routeName,
      bg: bodyColor,
    },
    geometry: { type: "Point", coordinates: [b.lng, b.lat] },
  });
}
