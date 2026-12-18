import { asArray, normalizeServiceKey, parseDataGoKr, timedFetch } from "./fetcher";
import { fetchWithSharedCache } from "./sharedCache";
import { haversine, isInsideHamyang } from "./geo";
import {
  HAMYANG_BUS_STOPS,
  HAMYANG_BORDER_STATIONS,
} from "@/lib/hamyangTransitData";

export { haversine };

/**
 * 함양군 버스정류소 목록.
 *
 * - Overture Maps 기반 정적 카탈로그(23곳)를 즉시 0ms 로 공급한다.
 * - TAGO_SERVICE_KEY 가 설정되면 국토교통부 TAGO (cityCode=38380) 전체 정류소를 병합한다.
 */

export const HAMYANG_CITY_CODE = "38380";
const TAGO_STTN = "https://apis.data.go.kr/1613000/BusSttnInfoInqireService/getSttnNoList";

export interface BusStation {
  /** 정류소 ID (TAGO nodeId 또는 Overture ID) */
  stationId: string;
  name: string;
  /** 정류소 번호(ARS) */
  ars: string;
  lat: number;
  lng: number;
  /** 경유 노선 번호 목록 */
  routes?: string[];
}

export const HAMYANG_STATIC_STATION_MAP: ReadonlyMap<string, BusStation> = (() => {
  const m = new Map<string, BusStation>();
  for (const s of HAMYANG_BUS_STOPS) {
    m.set(s.stationId, {
      stationId: s.stationId,
      name: s.name,
      ars: s.ars,
      lat: s.lat,
      lng: s.lng,
      routes: s.routes,
    });
  }
  for (const [sid, [lat, lng, name]] of Object.entries(HAMYANG_BORDER_STATIONS)) {
    if (!m.has(sid)) {
      m.set(sid, { stationId: sid, name, ars: "", lat, lng });
    }
  }
  return m;
})();

const STATIC_HAMYANG_STATIONS: BusStation[] = HAMYANG_BUS_STOPS.map((s) => ({
  stationId: s.stationId,
  name: s.name,
  ars: s.ars,
  lat: s.lat,
  lng: s.lng,
  routes: s.routes,
}));

interface RawTagoStation {
  nodeid?: string;
  nodenm?: string;
  nodeno?: string | number;
  gpslati?: string | number;
  gpslong?: string | number;
}

async function fetchTagoStations(key: string): Promise<BusStation[]> {
  const url =
    `${TAGO_STTN}?serviceKey=${normalizeServiceKey(key)}` +
    `&cityCode=${HAMYANG_CITY_CODE}&_type=json&numOfRows=500&pageNo=1`;
  const res = await timedFetch(url, {}, 10_000);
  const text = await res.text();
  if (!res.ok) throw new Error(`TAGO stations HTTP ${res.status}`);
  const json = parseDataGoKr(text) as {
    response?: { body?: { items?: { item?: RawTagoStation | RawTagoStation[] } } };
  };
  const out: BusStation[] = [];
  for (const r of asArray<RawTagoStation>(json?.response?.body?.items?.item)) {
    const id = r.nodeid ? String(r.nodeid).trim() : "";
    const lat = Number(r.gpslati);
    const lng = Number(r.gpslong);
    if (!id || !r.nodenm || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (!isInsideHamyang(lat, lng)) continue;
    out.push({
      stationId: id,
      name: String(r.nodenm).trim(),
      ars: r.nodeno != null ? String(r.nodeno) : "",
      lat,
      lng,
    });
  }
  return out;
}

/** 함양군 전체 정류소 — 정적 카탈로그 기반 + TAGO_SERVICE_KEY 시 실시간 목록 병합 */
export async function fetchHamyangStations(key?: string): Promise<BusStation[]> {
  const tagoKey = key || process.env.TAGO_SERVICE_KEY;
  if (!tagoKey) return STATIC_HAMYANG_STATIONS;
  try {
    const cached = await fetchWithSharedCache<BusStation[]>({
      key: "tago:stations:hamyang:v1",
      ttlMs: 24 * 3600_000,
      staleMaxMs: 7 * 24 * 3600_000,
      failCooldownMs: 90_000,
      provider: "tago",
      fetcher: async () => {
        const live = await fetchTagoStations(tagoKey);
        return { value: live.length > 0 ? live : STATIC_HAMYANG_STATIONS };
      },
    });
    return cached.value.length > 0 ? cached.value : STATIC_HAMYANG_STATIONS;
  } catch {
    return STATIC_HAMYANG_STATIONS;
  }
}

let memoIndexMap: { ref: Record<string, BusStation>; map: Map<string, BusStation> } | null = null;

export async function fetchStationIndex(key?: string): Promise<Map<string, BusStation>> {
  const tagoKey = key || process.env.TAGO_SERVICE_KEY;
  if (!tagoKey) {
    return new Map(HAMYANG_STATIC_STATION_MAP);
  }
  try {
    const cached = await fetchWithSharedCache<Record<string, BusStation>>({
      key: "tago:stations:index:hamyang:v1",
      ttlMs: 24 * 3600_000,
      staleMaxMs: 7 * 24 * 3600_000,
      failCooldownMs: 90_000,
      provider: "tago",
      fetcher: async () => {
        const live = await fetchTagoStations(tagoKey);
        const obj: Record<string, BusStation> = {};
        for (const [id, st] of HAMYANG_STATIC_STATION_MAP) obj[id] = st;
        for (const st of live) obj[st.stationId] = st;
        return { value: obj };
      },
    });

    if (memoIndexMap && memoIndexMap.ref === cached.value) {
      return memoIndexMap.map;
    }
    const map = new Map<string, BusStation>(HAMYANG_STATIC_STATION_MAP);
    for (const [id, st] of Object.entries(cached.value)) {
      map.set(id, st);
    }
    memoIndexMap = { ref: cached.value, map };
    return map;
  } catch {
    return new Map(HAMYANG_STATIC_STATION_MAP);
  }
}

/** 좌표에서 가까운 정류소 */
export function nearestStations(
  all: BusStation[],
  lat: number,
  lng: number,
  limit: number,
): (BusStation & { distance: number })[] {
  const safeLimit = Math.max(1, Math.min(Math.floor(limit), 50));
  return all
    .map((s) => ({ ...s, distance: haversine(lat, lng, s.lat, s.lng) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, safeLimit);
}
