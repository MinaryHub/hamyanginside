import type { BusArrival, BusPosition } from "./types";
import {
  timedFetch,
  parseDataGoKr,
  retryTransient,
  normalizeServiceKey,
  asArray,
} from "./fetcher";
import { fetchWithSharedCache } from "./sharedCache";
import { HAMYANG_STATIC_STATION_MAP } from "./busStations";
import { HAMYANG_BUS_ROUTES } from "./hamyangTransitData";

export const HAMYANG_CITY_CODE = "38380";
const TAGO = "https://apis.data.go.kr/1613000";

const ROUTE_SEQ_MAP = new Map<string, readonly string[]>(
  HAMYANG_BUS_ROUTES.map((r) => [r.id, r.seq]),
);

function bearingDeg(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const cosLat = Math.cos(((lat1 + lat2) * 0.5 * Math.PI) / 180);
  const dx = (lng2 - lng1) * cosLat;
  const dy = lat2 - lat1;
  if (dx * dx + dy * dy < 1e-12) return 0;
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}

function normStopName(name: string): string {
  return name.replace(/[\s.·\-()]/g, "");
}

function estimateTagoProgression(
  routeId: string,
  lat: number,
  lng: number,
  nodeName?: string,
  nodeOrder?: number | null,
) {
  const seq = ROUTE_SEQ_MAP.get(routeId);
  if (!seq || seq.length < 2) return null;
  const wantName = nodeName ? normStopName(nodeName) : "";
  let bestIdx = -1;
  let bestScore = Infinity;
  for (let i = 0; i < seq.length; i++) {
    const st = HAMYANG_STATIC_STATION_MAP.get(seq[i]);
    if (!st) continue;
    const d = Math.hypot((lat - st.lat) * 111_000, (lng - st.lng) * 90_600);
    if (d > 160) continue;
    let score = d;
    if (wantName) {
      const candName = normStopName(st.name);
      if (candName === wantName) score -= 45;
      else if (candName.includes(wantName) || wantName.includes(candName)) score -= 20;
    }
    if (nodeOrder != null && nodeOrder > 0) {
      score += Math.min(30, Math.abs(i + 1 - nodeOrder) * 0.4);
    }
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  if (bestIdx < 0) return null;
  const cur = HAMYANG_STATIC_STATION_MAP.get(seq[bestIdx]);
  if (!cur) return null;
  const next = bestIdx + 1 < seq.length ? HAMYANG_STATIC_STATION_MAP.get(seq[bestIdx + 1]) : null;
  if (next) {
    const d = Math.hypot((cur.lat - next.lat) * 111_000, (cur.lng - next.lng) * 90_600);
    if (d >= 15 && d <= 5000) {
      return {
        heading: Math.round(bearingDeg(cur.lat, cur.lng, next.lat, next.lng)),
        nextLat: next.lat,
        nextLng: next.lng,
        stopGapM: Math.round(d),
      };
    }
  }
  const prev = bestIdx > 0 ? HAMYANG_STATIC_STATION_MAP.get(seq[bestIdx - 1]) : null;
  if (prev) {
    const d = Math.hypot((prev.lat - cur.lat) * 111_000, (prev.lng - cur.lng) * 90_600);
    if (d >= 15 && d <= 5000) {
      return {
        heading: Math.round(bearingDeg(prev.lat, prev.lng, cur.lat, cur.lng)),
        nextLat: null,
        nextLng: null,
        stopGapM: null,
      };
    }
  }
  return null;
}

interface RawTagoRoute {
  routeid?: string;
  routeno?: string | number;
  routetp?: string;
  endnodenm?: string;
  startnodenm?: string;
}

interface RawPos {
  vehicleno?: string;
  nodenm?: string;
  nodeord?: number | string;
  gpslati?: number | string;
  gpslong?: number | string;
}

interface RawTagoArrival {
  routeid?: string;
  routeno?: string | number;
  routetp?: string;
  arrtime?: number | string;
  arrprevstationcnt?: number | string;
  vehicletp?: string;
  nodenm?: string;
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export interface TagoRouteSummary {
  id: string;
  name: string;
  category: "city" | "village" | "intercity" | "express" | "airport";
}

function classifyTagoRoute(tp?: string, name?: string): TagoRouteSummary["category"] {
  const s = `${tp ?? ""} ${name ?? ""}`;
  if (/고속/.test(s)) return "express";
  if (/시외|직행/.test(s)) return "intercity";
  if (/마을|순환/.test(s)) return "village";
  return "city";
}

/** 함양군(cityCode=38380) 등록 노선 목록 조회 (24시간 공용 캐시) */
export async function fetchTagoRouteList(key: string): Promise<TagoRouteSummary[]> {
  const cached = await fetchWithSharedCache<TagoRouteSummary[]>({
    key: "tago:routes:hamyang:v1",
    ttlMs: 24 * 3600_000,
    staleMaxMs: 7 * 24 * 3600_000,
    failCooldownMs: 90_000,
    provider: "tago",
    fetcher: async () => {
      const url =
        `${TAGO}/BusRouteInfoInqireService/getRouteNoList` +
        `?serviceKey=${normalizeServiceKey(key)}&cityCode=${HAMYANG_CITY_CODE}&_type=json&numOfRows=500&pageNo=1`;
      const json = await retryTransient(async () => {
        const res = await timedFetch(url, {}, 7_000);
        return parseDataGoKr(await res.text()) as {
          response?: { body?: { items?: { item?: RawTagoRoute | RawTagoRoute[] } } };
        };
      }, "tago:routes");
      const routes: TagoRouteSummary[] = [];
      for (const r of asArray<RawTagoRoute>(json?.response?.body?.items?.item)) {
        const id = String(r.routeid ?? "").trim();
        const name = String(r.routeno ?? id).trim();
        if (!id) continue;
        routes.push({
          id,
          name,
          category: classifyTagoRoute(r.routetp, name),
        });
      }
      return { value: routes };
    },
  });
  return cached.value;
}

/** TAGO 정류소 도착예정 정보 조회 (cityCode=38380) */
export async function fetchTagoArrivals(key: string, nodeId: string): Promise<BusArrival[]> {
  if (!nodeId || nodeId.startsWith("ov:")) return [];
  const cached = await fetchWithSharedCache<BusArrival[]>({
    key: `tago:arr:${nodeId}`,
    ttlMs: 25_000,
    staleMaxMs: 3 * 60_000,
    failCooldownMs: 25_000,
    provider: "tago",
    fetcher: async () => {
      const url =
        `${TAGO}/ArvlInfoInqireService/getSttnAcctoArvlPrearngeInfoList` +
        `?serviceKey=${normalizeServiceKey(key)}&cityCode=${HAMYANG_CITY_CODE}` +
        `&nodeId=${encodeURIComponent(nodeId)}&_type=json&numOfRows=50&pageNo=1`;
      const json = await retryTransient(async () => {
        const res = await timedFetch(url, {}, 8_000);
        return parseDataGoKr(await res.text()) as {
          response?: { body?: { items?: { item?: RawTagoArrival | RawTagoArrival[] } } };
        };
      }, "tago:arrivals");
      const arrivals: BusArrival[] = [];
      for (const r of asArray<RawTagoArrival>(json?.response?.body?.items?.item)) {
        const routeName = String(r.routeno ?? "").trim();
        if (!routeName) continue;
        const sec = num(r.arrtime);
        arrivals.push({
          routeId: String(r.routeid ?? ""),
          routeName,
          destName: r.routetp ? String(r.routetp) : "",
          predictSec: sec !== null && sec >= 0 ? sec : null,
          predictSec2: null,
          remainSeats: null,
          crowded: null,
          stationsLeft: num(r.arrprevstationcnt),
          plateNo: "",
          lowPlate: String(r.vehicletp ?? "").includes("저상"),
        });
      }
      arrivals.sort((a, b) => (a.predictSec ?? 9e9) - (b.predictSec ?? 9e9));
      return { value: arrivals };
    },
  });
  return cached.value;
}

export interface BusPositionResult {
  positions: BusPosition[];
  cityName: string;
  observedAt: number;
}

/**
 * TAGO 노선ID 로 함양군(cityCode=38380) 운행 버스 위치를 조회한다.
 */
export async function fetchBusPositions(
  key: string,
  routeId: string,
  opts?: { useDb?: boolean; ttlMs?: number },
): Promise<BusPositionResult | null> {
  if (!routeId) return null;

  const cached = await fetchWithSharedCache<BusPositionResult>({
    key: `tago:pos:hamyang:${routeId}`,
    ttlMs: opts?.ttlMs ?? 18_000,
    staleMaxMs: 3 * 60_000,
    failCooldownMs: 15_000,
    providerCooldownMs: 25_000,
    provider: "tago-bus",
    useDb: opts?.useDb ?? true,
    fetcher: async () => {
      const url =
        `${TAGO}/BusLcInfoInqireService/getRouteAcctoBusLcList` +
        `?serviceKey=${normalizeServiceKey(key)}&cityCode=${HAMYANG_CITY_CODE}` +
        `&routeId=${encodeURIComponent(routeId)}&_type=json&numOfRows=100&pageNo=1`;
      const json = await retryTransient(async () => {
        const res = await timedFetch(url, {}, 6_500);
        return parseDataGoKr(await res.text()) as {
          response?: { body?: { items?: { item?: RawPos | RawPos[] } } };
        };
      }, "tago:positions");

      const observedAt = Date.now();
      const positions: BusPosition[] = [];
      for (const p of asArray<RawPos>(json?.response?.body?.items?.item)) {
        const lat = num(p.gpslati);
        const lng = num(p.gpslong);
        if (lat === null || lng === null) continue;
        const nodeName = String(p.nodenm ?? "");
        const nodeOrder = num(p.nodeord);
        const prog = estimateTagoProgression(routeId, lat, lng, nodeName, nodeOrder);
        positions.push({
          vehicleNo: String(p.vehicleno ?? ""),
          nodeName,
          nodeOrder,
          lat,
          lng,
          heading: prog?.heading ?? null,
          nextLat: prog?.nextLat ?? null,
          nextLng: prog?.nextLng ?? null,
          stopGapM: prog?.stopGapM ?? null,
        });
      }
      return {
        value: {
          positions,
          cityName: "함양군",
          observedAt,
        },
      };
    },
  });
  return cached.value;
}
