import {
  ok,
  fail,
  nowISO,
  mapWithConcurrency,
} from "@/lib/fetcher";
import { fetchWithSharedCache } from "@/lib/sharedCache";
import { fetchBusPositions, fetchTagoRouteList } from "@/lib/tago";
import { isInsideHamyang } from "@/lib/geo";
import { HAMYANG_BUS_ROUTES } from "@/lib/hamyangTransitData";
import type { BusFleetPayload, BusPositionsPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

const CACHE_SEC = 15;
const SWR_SEC = 10;
const FLEET_CACHE_KEY = "hamyang:fleet:all:v1";

const EMPTY: BusPositionsPayload = {
  routeId: "",
  routeName: "",
  positions: [],
  cityName: "함양군",
  source: "tago",
  unresolved: 0,
  updatedAt: "",
};

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const tagoKey = process.env.TAGO_SERVICE_KEY;

  if (sp.get("all") === "1" || sp.get("scope") === "all") {
    if (!tagoKey) {
      return ok(
        {
          routes: [],
          totalRoutes: HAMYANG_BUS_ROUTES.length,
          totalBuses: 0,
          updatedAt: nowISO(),
        } satisfies BusFleetPayload,
        "TAGO_SERVICE_KEY 미등록으로 정류소 위치만 표시합니다.",
        60,
      );
    }

    try {
      const cached = await fetchWithSharedCache<BusFleetPayload>({
        key: FLEET_CACHE_KEY,
        ttlMs: 30_000,
        staleMaxMs: 5 * 60_000,
        failCooldownMs: 30_000,
        fetcher: async () => {
          const allRoutes = await fetchTagoRouteList(tagoKey);
          const scanList = allRoutes.slice(0, 30);
          const routes: BusPositionsPayload[] = [];
          await mapWithConcurrency(scanList, 4, async (r) => {
            try {
              const res = await fetchBusPositions(tagoKey, r.id, { ttlMs: 20_000 });
              if (!res || res.positions.length === 0) return;
              const inside = res.positions.filter((p) => isInsideHamyang(p.lat, p.lng));
              if (inside.length === 0) return;
              routes.push({
                routeId: r.id,
                routeName: r.name,
                category: r.category,
                positions: inside,
                cityName: res.cityName,
                source: "tago",
                unresolved: 0,
                observedAt: res.observedAt,
                updatedAt: new Date(res.observedAt).toISOString(),
              });
            } catch {
              /* 개별 노선 조회 실패 무시 */
            }
          });
          const observedAt = Date.now();
          return {
            value: {
              routes,
              totalRoutes: allRoutes.length || HAMYANG_BUS_ROUTES.length,
              totalBuses: routes.reduce((acc, r) => acc + r.positions.length, 0),
              observedAt,
              updatedAt: new Date(observedAt).toISOString(),
            },
          };
        },
      });
      return ok(cached.value, cached.notice, CACHE_SEC, SWR_SEC);
    } catch (e) {
      return fail(
        {
          routes: [],
          totalRoutes: HAMYANG_BUS_ROUTES.length,
          totalBuses: 0,
          updatedAt: nowISO(),
        } satisfies BusFleetPayload,
        `함양 버스 위치 조회 실패: ${e instanceof Error ? e.message : e}`,
      );
    }
  }

  const many = sp.get("routes");
  if (many) {
    if (!tagoKey) {
      return ok({ routes: [], totalRoutes: 0, totalBuses: 0, updatedAt: nowISO() } satisfies BusFleetPayload, undefined, CACHE_SEC);
    }
    const items = many
      .split(",")
      .map((pair) => {
        const i = pair.indexOf(":");
        if (i < 0) return null;
        return { id: pair.slice(0, i).trim(), name: pair.slice(i + 1).trim() };
      })
      .filter((x): x is { id: string; name: string } => !!x && !!x.id)
      .slice(0, 12);

    const routes: BusPositionsPayload[] = [];
    await mapWithConcurrency(items, 3, async (r) => {
      try {
        const res = await fetchBusPositions(tagoKey, r.id, { ttlMs: 15_000 });
        if (!res || res.positions.length === 0) return;
        routes.push({
          routeId: r.id,
          routeName: r.name || r.id,
          positions: res.positions.filter((p) => isInsideHamyang(p.lat, p.lng)),
          cityName: res.cityName,
          source: "tago",
          unresolved: 0,
          observedAt: res.observedAt,
          updatedAt: new Date(res.observedAt).toISOString(),
        });
      } catch {
        /* 무시 */
      }
    });
    return ok(
      {
        routes,
        totalRoutes: items.length,
        totalBuses: routes.reduce((acc, r) => acc + r.positions.length, 0),
        updatedAt: nowISO(),
      } satisfies BusFleetPayload,
      undefined,
      CACHE_SEC,
      SWR_SEC,
    );
  }

  const routeId = (sp.get("routeId") ?? "").trim().slice(0, 40);
  const routeName = (sp.get("routeName") ?? "").slice(0, 40);
  if (!routeId) return fail(EMPTY, "노선 정보가 없습니다.");
  if (!tagoKey) return fail({ ...EMPTY, routeId, routeName }, "TAGO_SERVICE_KEY가 설정되지 않았습니다.");

  try {
    const res = await fetchBusPositions(tagoKey, routeId, { ttlMs: 15_000 });
    return ok(
      {
        routeId,
        routeName,
        positions: res?.positions ?? [],
        cityName: res?.cityName ?? "함양군",
        source: "tago",
        unresolved: 0,
        observedAt: res?.observedAt,
        updatedAt: new Date(res?.observedAt ?? Date.now()).toISOString(),
      } satisfies BusPositionsPayload,
      undefined,
      CACHE_SEC,
      SWR_SEC,
    );
  } catch (e) {
    return fail(
      { ...EMPTY, routeId, routeName },
      `버스 실시간 위치 조회 실패: ${e instanceof Error ? e.message : e}`,
    );
  }
}
