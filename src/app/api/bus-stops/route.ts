import { ok, nowISO } from "@/lib/fetcher";
import { fetchHamyangStations } from "@/lib/busStations";
import { isInsideHamyang } from "@/lib/geo";
import type { BusStop } from "@/lib/types";

export const dynamic = "force-dynamic";

const CACHE_SEC = 24 * 60 * 60;

/**
 * 함양군 경계 내부 버스정류소 조회.
 */
export async function GET() {
  const all = await fetchHamyangStations(process.env.TAGO_SERVICE_KEY);
  const stops: BusStop[] = all
    .filter((s) => isInsideHamyang(s.lat, s.lng))
    .map((s) => ({
      stationId: s.stationId,
      mobileNo: s.ars,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      distance: null,
      routes: s.routes,
    }));

  return ok(
    {
      stops,
      total: stops.length,
      updatedAt: nowISO(),
    },
    undefined,
    CACHE_SEC,
    CACHE_SEC,
  );
}
