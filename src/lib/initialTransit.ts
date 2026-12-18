import { isInsideHamyang } from "./geo";
import { peekSharedCacheMany } from "./sharedCache";
import { HAMYANG_BUS_STOPS } from "./hamyangTransitData";
import type {
  ApiEnvelope,
  BusFleetPayload,
  BusStop,
  SubwayPayload,
} from "./types";

export interface BusStopsPayload {
  stops: BusStop[];
  total: number;
  updatedAt: string;
}

export interface InitialTransitData {
  busStops: ApiEnvelope<BusStopsPayload>;
  busFleet?: ApiEnvelope<BusFleetPayload>;
  subway?: ApiEnvelope<SubwayPayload>;
}

const STATIC_STOPS: BusStop[] = HAMYANG_BUS_STOPS.filter((s) =>
  isInsideHamyang(s.lat, s.lng),
).map((s) => ({
  stationId: s.stationId,
  mobileNo: s.ars,
  name: s.name,
  lat: s.lat,
  lng: s.lng,
  distance: null,
  routes: s.routes,
}));

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(null);
      });
  });
}

/**
 * 첫 화면 SSR 단계에서 함양군 버스정류소 및 캐시된 운행 스냅샷을 즉시 주입한다.
 */
export async function getInitialTransit(): Promise<InitialTransitData> {
  const nowIso = new Date().toISOString();
  const busStops: ApiEnvelope<BusStopsPayload> = {
    ok: true,
    data: {
      stops: STATIC_STOPS,
      total: STATIC_STOPS.length,
      updatedAt: nowIso,
    },
  };

  const hits = await withTimeout(
    peekSharedCacheMany([{ key: "hamyang:fleet:all:v1", maxAgeMs: 60 * 60_000 }]),
    750,
  );

  const result: InitialTransitData = { busStops };
  const fleetVal = hits?.get("hamyang:fleet:all:v1")?.value as BusFleetPayload | undefined;
  if (fleetVal?.routes?.length) {
    result.busFleet = {
      ok: true,
      data: fleetVal,
    };
  }
  return result;
}
