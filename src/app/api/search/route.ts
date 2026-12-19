import { timedFetch, ok, createTtlCache, createInFlight } from "@/lib/fetcher";
import { HAMYANG_BBOX } from "@/lib/hamyang-boundary";
import { isInsideHamyang, haversine } from "@/lib/geo";
import { HAMYANG, CATEGORIES, CATEGORY_MAP, type CategoryKey } from "@/lib/hamyang";
import { queryOverturePlaces } from "@/lib/overturePlaces";
import { facilityPlaces } from "@/lib/facilities";
import type { Place } from "@/lib/types";

export const dynamic = "force-dynamic";

const CACHE_SEC = 600;
const STALE_MAX_MS = 60 * 60_000;
const MAX = 12;

interface KakaoDoc {
  id: string;
  place_name: string;
  category_group_code: string;
  category_name: string;
  phone: string;
  address_name: string;
  road_address_name: string;
  x: string;
  y: string;
  place_url: string;
}

const cache = createTtlCache<Place[]>(CACHE_SEC * 1000, 300);
const searchInFlight = createInFlight<Place[]>();

function withDistance(places: Place[], lat: number, lng: number): Place[] {
  return places
    .map((p) => ({
      ...p,
      distance: haversine(lat, lng, p.lat, p.lng),
    }))
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
}

const OVERTURE_SEARCH_CODES: CategoryKey[] = CATEGORIES.map((c) => c.code);
const FULL_RECT = `${HAMYANG_BBOX.minLng},${HAMYANG_BBOX.minLat},${HAMYANG_BBOX.maxLng},${HAMYANG_BBOX.maxLat}`;

function searchOfflinePlaces(q: string, lat: number, lng: number): Place[] {
  const ql = q.toLowerCase();
  const ov = queryOverturePlaces(OVERTURE_SEARCH_CODES, FULL_RECT, { lat, lng });
  const fac = facilityPlaces(["PARK", "PKG", "WC", "MFG", "AGRI"], { lat, lng }, FULL_RECT);
  const seen = new Set<string>();
  const matches: Place[] = [];
  for (const p of [...ov, ...fac]) {
    if (seen.has(p.name + p.lat.toFixed(4))) continue;
    const hay = `${p.name} ${p.categoryName} ${p.address} ${p.roadAddress}`.toLowerCase();
    if (!hay.includes(ql)) continue;
    seen.add(p.name + p.lat.toFixed(4));
    matches.push(p);
  }
  return withDistance(matches, lat, lng).slice(0, MAX);
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  const rawLat = Number(sp.get("lat") ?? HAMYANG.center.lat);
  const rawLng = Number(sp.get("lng") ?? HAMYANG.center.lng);
  const lat = Number.isFinite(rawLat) && rawLat >= 33 && rawLat <= 39 ? rawLat : HAMYANG.center.lat;
  const lng = Number.isFinite(rawLng) && rawLng >= 124 && rawLng <= 132 ? rawLng : HAMYANG.center.lng;

  if (q.length < 2) return ok({ places: [] as Place[] }, undefined, CACHE_SEC);

  const normKey = q.toLowerCase();
  const cached = cache.get(normKey);
  if (cached) return ok({ places: withDistance(cached, lat, lng) }, undefined, CACHE_SEC);

  const key = process.env.KAKAO_REST_KEY;
  if (!key) {
    const places = searchOfflinePlaces(q, lat, lng);
    return ok(
      { places },
      "Overture Maps 함양군 실측 장소 데이터에서 검색했습니다.",
      CACHE_SEC,
    );
  }

  const { minLng, minLat, maxLng, maxLat } = HAMYANG_BBOX;
  const url =
    `https://dapi.kakao.com/v2/local/search/keyword.json` +
    `?query=${encodeURIComponent(q)}` +
    `&rect=${minLng},${minLat},${maxLng},${maxLat}&size=15`;

  try {
    const places = await searchInFlight(normKey, async () => {
      const again = cache.get(normKey);
      if (again) return again;

      try {
        const res = await timedFetch(url, { headers: { Authorization: `KakaoAK ${key}` } }, 8000);
        if (!res.ok) throw new Error(`kakao ${res.status}: ${(await res.text()).slice(0, 120)}`);

        const json = (await res.json()) as { documents?: KakaoDoc[] };
        const out: Place[] = [];
        for (const d of json.documents ?? []) {
          const y = Number(d.y);
          const x = Number(d.x);
          if (!isInsideHamyang(y, x)) continue;
          out.push({
            id: d.id,
            name: d.place_name,
            category: (d.category_group_code in CATEGORY_MAP
              ? d.category_group_code
              : "PO3") as CategoryKey,
            categoryName: d.category_name,
            phone: d.phone,
            address: d.address_name,
            roadAddress: d.road_address_name,
            lat: y,
            lng: x,
            distance: null,
            url: d.place_url,
          });
          if (out.length >= MAX) break;
        }
        cache.set(normKey, out);
        return out;
      } catch (err) {
        const stale = cache.getStale(normKey, STALE_MAX_MS);
        if (stale) return stale;
        const offline = searchOfflinePlaces(q, lat, lng);
        if (offline.length > 0) return offline;
        throw err;
      }
    });

    return ok({ places: withDistance(places, lat, lng) }, undefined, CACHE_SEC);
  } catch {
    const offline = searchOfflinePlaces(q, lat, lng);
    return ok(
      { places: offline },
      "Overture Maps 함양군 실측 장소 데이터에서 검색했습니다.",
      CACHE_SEC,
    );
  }
}
