import {
  ok,
  fail,
  nowISO,
  createTtlCache,
  createInFlight,
  mapWithConcurrency,
} from "@/lib/fetcher";
import { fetchOverpassBusStops } from "@/lib/overpass";
import { fetchHamyangStations, nearestStations } from "@/lib/busStations";
import { fetchTagoArrivals } from "@/lib/tago";
import { HAMYANG } from "@/lib/hamyang";
import type { TransitPayload, BusStop, BusArrival } from "@/lib/types";

export const dynamic = "force-dynamic";

const CACHE_SEC = 25;
const transitCache = createTtlCache<{ payload: TransitPayload; notice?: string }>(25_000, 100);
const transitInFlight = createInFlight<{ payload: TransitPayload; notice?: string; allFailed: boolean }>();

const EMPTY: TransitPayload = { stops: [], source: "osm", updatedAt: "" };

async function osmOnly(lat: number, lng: number, limit: number, reason: string) {
  const osm = await fetchOverpassBusStops(lat, lng, 2500, limit);
  return ok(
    {
      stops: osm.map((s) => ({
        stationId: s.id,
        mobileNo: s.ref,
        name: s.name,
        lat: s.lat,
        lng: s.lng,
        distance: s.distance,
        arrivals: [],
      })),
      source: "osm" as const,
      updatedAt: nowISO(),
    } satisfies TransitPayload,
    `정류소 위치는 공개 지도 데이터입니다. 도착 시간은 표시할 수 없습니다. (${reason})`,
  );
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const tagoKey = process.env.TAGO_SERVICE_KEY;

  // 단일 정류소 온디맨드 도착 조회
  const singleStationId = (sp.get("stationId") ?? "").replace(/[^a-zA-Z0-9:_-]/g, "").slice(0, 36);
  if (singleStationId) {
    const all = await fetchHamyangStations(tagoKey);
    const st = all.find((s) => s.stationId === singleStationId);
    if (!st) return fail(EMPTY, "함양군 정류소 목록에서 해당 정류소를 찾지 못했습니다.");
    let arrivals: BusArrival[] = [];
    let failed = false;
    if (tagoKey && !st.stationId.startsWith("ov:")) {
      try {
        arrivals = await fetchTagoArrivals(tagoKey, st.stationId);
      } catch (e) {
        failed = true;
        console.error("[transit:single]", st.stationId, e);
      }
    } else {
      failed = true;
    }
    const stop: BusStop = {
      stationId: st.stationId,
      mobileNo: st.ars,
      name: st.name,
      lat: st.lat,
      lng: st.lng,
      distance: null,
      arrivals: arrivals.slice(0, 12),
      routes: st.routes,
    };
    return ok(
      {
        stops: [stop],
        source: failed ? "osm" : "tago",
        updatedAt: nowISO(),
      } satisfies TransitPayload,
      failed ? "TAGO 도착정보 키 미설정 또는 정적 정류소라 위치 정보만 표시합니다." : undefined,
      failed ? undefined : CACHE_SEC,
    );
  }

  const rawLat = Number(sp.get("lat") ?? HAMYANG.center.lat);
  const rawLng = Number(sp.get("lng") ?? HAMYANG.center.lng);
  const lat = Number.isFinite(rawLat) && rawLat >= 33 && rawLat <= 39 ? rawLat : HAMYANG.center.lat;
  const lng = Number.isFinite(rawLng) && rawLng >= 124 && rawLng <= 132 ? rawLng : HAMYANG.center.lng;
  const rawLimit = Number(sp.get("limit") ?? 6);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(12, Math.floor(rawLimit))) : 6;

  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)}|${limit}`;
  const hit = transitCache.get(cacheKey);
  if (hit) return ok(hit.payload, hit.notice, hit.notice ? undefined : CACHE_SEC);

  let near: Awaited<ReturnType<typeof nearestStations>>;
  try {
    const all = await fetchHamyangStations(tagoKey);
    near = nearestStations(all, lat, lng, limit);
  } catch (e) {
    console.error("[transit:stations]", e);
    const reason = e instanceof Error ? e.message : String(e);
    try {
      return await osmOnly(lat, lng, limit, reason);
    } catch (osmErr) {
      console.error("[transit:osm]", osmErr);
      return fail(EMPTY, `정류소 목록을 가져오지 못했습니다: ${reason}`);
    }
  }

  if (!tagoKey) {
    return ok(
      {
        stops: near.map((s) => ({
          stationId: s.stationId,
          mobileNo: s.ars,
          name: s.name,
          lat: s.lat,
          lng: s.lng,
          distance: s.distance,
          arrivals: [],
          routes: s.routes,
        })),
        source: "osm" as const,
        updatedAt: nowISO(),
      } satisfies TransitPayload,
      "TAGO_SERVICE_KEY 미등록으로 함양군 정류소·터미널 위치 데이터를 표시합니다.",
      CACHE_SEC,
    );
  }

  const res = await transitInFlight(cacheKey, async () => {
    const again = transitCache.get(cacheKey);
    if (again) return { ...again, allFailed: false };

    let arrivalErrors = 0;
    const stops: BusStop[] = await mapWithConcurrency(near, 3, async (s): Promise<BusStop> => {
      let arrivals: BusArrival[] = [];
      try {
        arrivals = await fetchTagoArrivals(tagoKey, s.stationId);
      } catch (e) {
        arrivalErrors++;
        console.error("[transit:arrival]", s.stationId, e);
      }
      return {
        stationId: s.stationId,
        mobileNo: s.ars,
        name: s.name,
        lat: s.lat,
        lng: s.lng,
        distance: s.distance,
        arrivals: arrivals.slice(0, 8),
        routes: s.routes,
      };
    });

    const allFailed = near.length > 0 && arrivalErrors === near.length;
    const notice = allFailed
      ? "실시간 버스 도착정보를 일시적으로 불러오지 못해 정류소 위치만 표시합니다."
      : undefined;
    const payload: TransitPayload = {
      stops,
      source: allFailed ? "osm" : "tago",
      updatedAt: nowISO(),
    };
    if (!allFailed) transitCache.set(cacheKey, { payload, notice });
    return { payload, notice, allFailed };
  });

  return ok(res.payload, res.notice, res.allFailed ? undefined : CACHE_SEC);
}
