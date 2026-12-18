/**
 * 3D 실시간 대중교통(3D 버스) 기하학 엔진.
 *
 * 도로 접선 방향에 정확히 정렬되는 WebGL fill-extrusion 3D 차량 모델을 생성해
 * 3D 지형과 건물 사이를 부드럽게 주행하도록 60fps 로 렌더한다.
 */

const METERS_PER_LAT = 111_132;
const METERS_PER_LNG = 90_620;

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

/** 한국 버스 노선 분류·혼잡도에 맞춘 실제 도색 색상 */
export function busBodyColor(
  routeName: string,
  crowded?: number | null,
  category?: "city" | "village" | "express" | "airport",
): string {
  if (category === "village") return "#16a34a";
  if (category === "express") return "#dc2626";
  if (category === "airport") return "#d97706";
  if (category === "city") return "#1c7ed6";
  if (crowded === 4) return "#e11d48";
  if (crowded === 3) return "#ea580c";
  if (/^(M|G|P)\d|시외|고속/.test(routeName)) {
    return "#dc2626";
  }
  if (/^0\d|마을/.test(routeName)) {
    return "#16a34a";
  }
  return "#1c7ed6";
}

export interface Bus3DInput {
  key: string;
  routeId: string;
  routeName: string;
  category?: "city" | "village" | "express" | "airport";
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

/**
 * 실시간 버스 1대를 3D 버스(그림자 + 차체 + 지붕 + 전면 유리 + 진행방향 화살표 + 라벨)로 변환한다.
 */
export function appendBus3D(
  batch: Vehicle3DBatch,
  b: Bus3DInput,
  zoomScale = 1,
  compact = false,
): void {
  const s = Math.max(0.85, Math.min(3.4, zoomScale));
  const L = (compact ? 13.8 : 15.8) * s;
  const W = (compact ? 4.6 : 5.2) * s;
  const H = 1.15 * s;
  const bodyColor = busBodyColor(b.routeName, b.crowded, b.category);
  const headingRounded = Math.round(((b.heading % 360) + 360) % 360);

  const meta = {
    kind: "bus",
    routeId: b.routeId,
    routeName: b.routeName,
    nodeName: b.nodeName ?? "",
    heading: headingRounded,
    key: b.key,
  };

  batch.shadows.push({
    type: "Feature",
    properties: meta,
    geometry: {
      type: "Polygon",
      coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 1.08, W * 1.18, -0.5 * s, 0.7 * s)],
    },
  });

  if (!compact) {
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#1e293b", base: 0.2, height: 1.4 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.96, W * 0.94)],
      },
    });
  }

  batch.extrusions.push({
    type: "Feature",
    properties: { ...meta, color: bodyColor, base: compact ? 0.5 * H : 1.1 * H, height: 4.9 * H },
    geometry: {
      type: "Polygon",
      coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L, W)],
    },
  });

  if (!compact) {
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#132238", base: 2.5 * H, height: 4.35 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.88, W * 1.03, L * 0.03, 0)],
      },
    });
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#fef08a", base: 1.35 * H, height: 2.1 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.07, W * 0.9, L * 0.49, 0)],
      },
    });
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#ef4444", base: 1.45 * H, height: 2.15 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.06, W * 0.88, -L * 0.49, 0)],
      },
    });
  } else {
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#0f172a", base: 2.1 * H, height: 4.75 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.16, W * 1.04, L * 0.44, 0)],
      },
    });
  }

  if (!compact && b.lowPlate) {
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#f8fafc", base: 4.9 * H, height: 5.95 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.34, W * 0.68, L * 0.16, 0)],
      },
    });
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#e2e8f0", base: 4.9 * H, height: 5.85 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.28, W * 0.64, -L * 0.24, 0)],
      },
    });
  } else {
    batch.extrusions.push({
      type: "Feature",
      properties: { ...meta, color: "#f8fafc", base: 4.9 * H, height: 6.0 * H },
      geometry: {
        type: "Polygon",
        coordinates: [orientedBoxRing(b.lat, b.lng, b.heading, L * 0.5, W * 0.66, -L * 0.04, 0)],
      },
    });
  }

  batch.extrusions.push({
    type: "Feature",
    properties: { ...meta, color: bodyColor, base: 0.25 * H, height: 1.05 * H },
    geometry: {
      type: "Polygon",
      coordinates: [
        orientedChevronRing(b.lat, b.lng, b.heading, L * 0.92, L * 0.58, L * 0.66, W * 0.36),
      ],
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
