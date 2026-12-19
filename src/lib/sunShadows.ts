import { azimuthToCardinal8Ko } from "./astronomy";
import type { ResolvedMood } from "./map3d";

/**
 * 함양군(35.5205°N) 3D 건축물 태양·달 기하학적 투영 그림자 엔진.
 *
 * 기존 MapLibre `fill-translate` 방식은 고정 픽셀 오프셋이라 줌 배율이나 건물 높이를
 * 반영하지 못한다. 각 건물 폴리곤을 태양 반대 방향(`azimuth + 180°`)으로
 * `건물 높이 / tan(태양 고도각)` 만큼 미터 단위로 투영해 볼록 껍질(Convex Hull)을
 * 구하면 실제 지형·줌·시간대에 맞는 입체 그림자가 그려진다.
 */

const RAD = Math.PI / 180;
const HAMYANG_LAT = 35.5205;
const LAT_DEG_PER_M = 1 / 111_320;
const LNG_DEG_PER_M = 1 / (111_320 * Math.cos(HAMYANG_LAT * RAD));

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 오늘 KST(UTC+9) 기준 시·분(0~1439)에 해당하는 Date 반환 */
export function dateForKstMinutes(minutesOfDay: number, baseDate: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(baseDate);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const clampedMin = clamp(Math.round(minutesOfDay), 0, 1439);
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0) - 9 * 3600_000 + clampedMin * 60_000);
}

/** 현재 KST 기준 하루 경과 분(0~1439) */
export function kstMinutesNow(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return clamp(h * 60 + m, 0, 1439);
}

/** 분(0~1439) → "HH:MM" */
export function formatMinutesHm(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export interface ShadowMetrics {
  /** 그림자 실제 투영 길이 (m) */
  lengthM: number;
  /** 높이 대비 그림자 배율 (1 / tan(alt)) */
  ratio: number;
  /** 그림자가 드리워지는 방위각 (정북 0° 시계방향) */
  shadowAzimuthDeg: number;
  /** 그림자가 드리워지는 8방위 한글 이름 */
  cardinalKo: string;
}

export function computeShadowMetrics(
  heightM: number,
  azimuthDeg: number,
  altitudeDeg: number,
  maxLengthM = 160,
): ShadowMetrics | null {
  if (!Number.isFinite(heightM) || heightM <= 0 || altitudeDeg <= 0.5) return null;
  const effAlt = clamp(altitudeDeg, 5.5, 82);
  const ratio = 1 / Math.tan(effAlt * RAD);
  const lengthM = Math.min(heightM * ratio, maxLengthM);
  const shadowAzimuthDeg = ((azimuthDeg + 180) % 360 + 360) % 360;
  return {
    lengthM,
    ratio,
    shadowAzimuthDeg,
    cardinalKo: azimuthToCardinal8Ko(shadowAzimuthDeg),
  };
}

/** Andrew's Monotone Chain — 2D 볼록 껍질 (닫힌 GeoJSON 링 반환) */
function convexHull2D(points: [number, number][]): [number, number][] {
  if (points.length <= 3) return points.length > 0 ? [...points, points[0]] : [];
  const pts = [...points].sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

  const lower: [number, number][] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: [number, number][] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  const hull = lower.concat(upper);
  if (hull.length < 3) return [];
  hull.push(hull[0]);
  return hull;
}

/**
 * 전체 3D 건물 GeoJSON 을 태양/달 방위·고도에 맞춰 미터 단위 투영 그림자 폴리곤으로 변환한다.
 * 8,014채 기준 수 ms 내로 연산되며, 방위·고도가 바뀔 때만 갱신하면 60fps 를 유지할 수 있다.
 */
export function buildBuildingSunShadows(
  buildings: GeoJSON.FeatureCollection,
  azimuthDeg: number,
  altitudeDeg: number,
  maxLengthM = 160,
): GeoJSON.FeatureCollection {
  if (altitudeDeg <= 0.5) {
    return { type: "FeatureCollection", features: [] };
  }
  const effAlt = clamp(altitudeDeg, 5.5, 82);
  const cot = 1 / Math.tan(effAlt * RAD);
  const shRad = ((azimuthDeg + 180) % 360) * RAD;
  const sinSh = Math.sin(shRad);
  const cosSh = Math.cos(shRad);

  const features: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  for (const f of buildings.features) {
    if (f.geometry?.type !== "Polygon") continue;
    const h = Number((f.properties as Record<string, unknown> | null)?.h ?? 0);
    if (!Number.isFinite(h) || h < 1.5) continue;
    const ring = f.geometry.coordinates[0];
    if (!ring || ring.length < 4) continue;

    const lenM = Math.min(h * cot, maxLengthM);
    const dLng = lenM * sinSh * LNG_DEG_PER_M;
    const dLat = lenM * cosSh * LAT_DEG_PER_M;

    const pts: [number, number][] = [];
    for (let i = 0; i < ring.length - 1; i++) {
      const x = ring[i][0];
      const y = ring[i][1];
      pts.push([x, y], [x + dLng, y + dLat]);
    }
    const hull = convexHull2D(pts);
    if (hull.length >= 4) {
      features.push({
        type: "Feature",
        properties: { h },
        geometry: { type: "Polygon", coordinates: [hull] },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

export function shadowStyleForScene(
  activeBody: "sun" | "moon",
  altitudeDeg: number,
  moodId: ResolvedMood,
  moonFraction: number,
): { color: string; opacity: number; visible: boolean } {
  if (activeBody === "sun" && altitudeDeg > 0.5) {
    if (moodId === "sunset" || altitudeDeg < 11) {
      return { color: "#1e1b4b", opacity: 0.34, visible: true };
    }
    return {
      color: "#0f172a",
      opacity: altitudeDeg > 48 ? 0.3 : 0.33,
      visible: true,
    };
  }
  if (activeBody === "moon" && altitudeDeg > 3) {
    return {
      color: "#020617",
      opacity: Number((0.1 + 0.12 * moonFraction).toFixed(3)),
      visible: true,
    };
  }
  return { color: "#0f172a", opacity: 0, visible: false };
}
