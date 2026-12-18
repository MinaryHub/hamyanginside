import { createInFlight, createTtlCache, normalizeServiceKey, nowISO, timedFetch } from "./fetcher";
import { dongFor, isInsideHamyang } from "./geo";
import { getOvertureLibraries } from "./overturePlaces";
import type { LibrariesPayload, LibraryItem } from "./types";

/**
 * 함양군 공공도서관 현황.
 *
 * 1순위: 공공데이터포털 전국도서관표준데이터 (`tn_pubr_public_lbrry_api`, LIBRARY_SERVICE_KEY / KMA_SERVICE_KEY)
 * 2순위(폴백): Overture Maps 검증 도서관 스냅샷 (`getOvertureLibraries()`)
 */

const PUBLIC_LIBRARY_URL = "https://api.data.go.kr/openapi/tn_pubr_public_lbrry_api";

interface StandardLibraryRow {
  lbrryNm?: string;
  lbrrySe?: string;
  ctprvnNm?: string;
  signguNm?: string;
  rdnmadr?: string;
  phoneNumber?: string;
  homepageUrl?: string;
  closeDay?: string;
  weekdayOperOpenHhmm?: string;
  weekdayOperColseHhmm?: string;
  satOperOperOpenHhmm?: string;
  satOperCloseHhmm?: string;
  seatCo?: string | number;
  bookCo?: string | number;
  latitude?: string | number;
  longitude?: string | number;
}

const cache = createTtlCache<LibrariesPayload>(12 * 3600_000, 2);
const inFlight = createInFlight<LibrariesPayload>();

function numOrNull(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function fmtHours(open?: string, close?: string): string {
  const o = (open ?? "").trim();
  const c = (close ?? "").trim();
  if (!o && !c) return "";
  if (o && c) return `${o} ~ ${c}`;
  return o || c;
}

export async function fetchHamyangLibraries(opts?: {
  odcloudKey?: string;
}): Promise<LibrariesPayload> {
  const odcloudKey = opts?.odcloudKey ?? process.env.LIBRARY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY;
  if (!odcloudKey) {
    return getOvertureLibraries();
  }

  const hit = cache.get("hamyang");
  if (hit) return hit;

  return inFlight("hamyang", async () => {
    const url =
      `${PUBLIC_LIBRARY_URL}?serviceKey=${normalizeServiceKey(odcloudKey)}` +
      `&type=json&pageNo=1&numOfRows=50&ctprvnNm=${encodeURIComponent("경상남도")}` +
      `&signguNm=${encodeURIComponent("함양군")}`;

    try {
      const res = await timedFetch(url, {}, 8_000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        response?: { body?: { items?: StandardLibraryRow[] } };
      };
      const rows = json?.response?.body?.items ?? [];
      const libraries: LibraryItem[] = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const name = (r.lbrryNm ?? "").trim();
        if (!name) continue;
        const lat = Number(r.latitude);
        const lng = Number(r.longitude);
        const hasCoord = Number.isFinite(lat) && Number.isFinite(lng) && isInsideHamyang(lat, lng);
        const addr = (r.rdnmadr ?? "").trim();
        if (!hasCoord && !addr.includes("함양")) continue;
        libraries.push({
          id: `lib:${i}:${name}`,
          name,
          kind: (r.lbrrySe ?? "").trim() || "공공도서관",
          address: addr,
          dong: (hasCoord ? dongFor(lat, lng) : null) || "함양군",
          lat: hasCoord ? lat : null,
          lng: hasCoord ? lng : null,
          phone: (r.phoneNumber ?? "").trim(),
          seats: numOrNull(r.seatCo),
          books: numOrNull(r.bookCo),
          weekdayHours: fmtHours(r.weekdayOperOpenHhmm, r.weekdayOperColseHhmm),
          weekendHours: fmtHours(r.satOperOperOpenHhmm, r.satOperCloseHhmm),
          closedDays: (r.closeDay ?? "").trim(),
          homepage: (r.homepageUrl ?? "").trim() || "https://hylib.gne.go.kr",
        });
      }

      if (libraries.length > 0) {
        const payload: LibrariesPayload = {
          libraries: libraries.sort((a, b) => a.name.localeCompare(b.name, "ko")),
          source: "odcloud",
          updatedAt: nowISO(),
        };
        cache.set("hamyang", payload);
        return payload;
      }
    } catch {
      /* 인증키 미승인/일시 오류 시 Overture 도서관 스냅샷으로 폴백 */
    }

    const fallback = getOvertureLibraries();
    cache.set("hamyang", fallback);
    return fallback;
  });
}
