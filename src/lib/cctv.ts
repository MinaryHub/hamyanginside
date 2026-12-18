import { timedFetch, asArray, createInFlight } from "./fetcher";
import { HAMYANG_BBOX } from "./hamyang-boundary";
import { HAMYANG_CCTV } from "./hamyang-cctv";
import { getSql, ensureSchema, hasDb } from "./db";
import type { Cctv } from "./cctvTypes";

/**
 * 도로 CCTV 영상 주소 찾기.
 *
 * 카메라가 어디에 무엇이 있는지는 hamyang-cctv.ts 에 두고,
 * ITS_API_KEY 가 있으면 국가교통정보센터(ITS)에서 실시간 좌표·스트림 주소를 함께 조회한다.
 */
const ITS = (process.env.ITS_PROXY_URL || "https://openapi.its.go.kr:9443").replace(/\/+$/, "");

/** 이보다 최근에 받은 주소면 다시 받지 않는다 */
const FRESH_MS = 5 * 60_000;
/** ITS 가 클라우드 IP 를 차단하는 동안 DB 에 저장된 서명 URL 로 최대한 버틴다 */
const STALE_MS = 6 * 60 * 60_000;

interface ItsCctv {
  cctvname?: string;
  cctvurl?: string;
  coordx?: string | number;
  coordy?: string | number;
}

export type CctvResolveReason = "ok" | "not-found" | "missing-key" | "its-blocked";

/** 프로세스가 살아 있는 동안의 캐시. DB 왕복을 줄인다. */
const mem = new Map<string, { url: string; at: number }>();
const refreshInFlight = createInFlight<Map<string, string>>();
let dynamicCctvs: Cctv[] = [];

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

async function refresh(schedule?: (work: () => Promise<void>) => void): Promise<Map<string, string>> {
  return refreshInFlight("its-cctv", async () => {
    const key = process.env.ITS_API_KEY;
    if (!key) throw new Error("ITS 인증키가 설정되지 않았습니다.");

    const { minLng, maxLng, minLat, maxLat } = HAMYANG_BBOX;
    const res = await timedFetch(
      `${ITS}/cctvInfo?apiKey=${encodeURIComponent(key)}&type=all&cctvType=3` +
        `&minX=${minLng}&maxX=${maxLng}&minY=${minLat}&maxY=${maxLat}&getType=json`,
      {},
      5_000,
    );
    if (!res.ok) throw new Error(`its ${res.status}`);

    const json = (await res.json()) as { response?: { data?: ItsCctv | ItsCctv[] } };
    const byRaw = new Map<string, string>();
    const liveList: Cctv[] = [];
    for (const [idx, c] of asArray(json.response?.data).entries()) {
      if (c.cctvname && c.cctvurl && isSafeHttpUrl(c.cctvurl)) {
        byRaw.set(c.cctvname, c.cctvurl);
        const lat = Number(c.coordy);
        const lng = Number(c.coordx);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          liveList.push({
            id: `its:${idx}`,
            name: c.cctvname,
            road: c.cctvname.includes("고속도로") ? "통영대전고속도로·광주대구고속도로" : "함양 관내 도로",
            lat,
            lng,
            category: "highway",
          });
        }
      }
    }
    if (liveList.length > 0) dynamicCctvs = liveList;

    const now = Date.now();
    const found = new Map<string, string>();
    for (const cam of HAMYANG_CCTV) {
      const url = byRaw.get(cam.raw);
      if (!url) continue;
      found.set(cam.id, url);
      mem.set(cam.id, { url, at: now });
    }
    for (const [idx, c] of asArray(json.response?.data).entries()) {
      if (c.cctvurl && isSafeHttpUrl(c.cctvurl)) {
        const id = `its:${idx}`;
        found.set(id, c.cctvurl);
        mem.set(id, { url: c.cctvurl, at: now });
      }
    }
    if (found.size > 0) {
      if (schedule) schedule(() => save(found));
      else await save(found);
    }
    return found;
  });
}

export async function fetchHamyangCctvs(): Promise<Cctv[]> {
  if (HAMYANG_CCTV.length > 0) return HAMYANG_CCTV;
  if (dynamicCctvs.length === 0 && process.env.ITS_API_KEY) {
    try {
      await refresh();
    } catch {
      /* 키 또는 ITS 접속 실패 시 빈 목록 유지 */
    }
  }
  return dynamicCctvs;
}

async function save(urls: Map<string, string>) {
  if (!hasDb() || urls.size === 0) return;
  try {
    await ensureSchema();
    const sql = getSql();
    const ids = [...urls.keys()];
    const vals = [...urls.values()];
    await sql`
      INSERT INTO cctv_urls (id, url, at)
      SELECT id, url, now()
      FROM unnest(${ids}::text[], ${vals}::text[]) AS t(id, url)
      ON CONFLICT (id) DO UPDATE SET url = EXCLUDED.url, at = now()
    `;
  } catch (e) {
    console.error("[cctv:save]", e);
  }
}

async function fromDb(id: string): Promise<{ url: string; age: number } | null> {
  if (!hasDb()) return null;
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT url, at FROM cctv_urls WHERE id = ${id}
    `) as { url: string; at: string }[];
    if (rows.length === 0 || !isSafeHttpUrl(rows[0].url)) return null;
    return { url: rows[0].url, age: Date.now() - new Date(rows[0].at).getTime() };
  } catch (e) {
    console.error("[cctv:load]", e);
    return null;
  }
}

const DOWN_MS = 5 * 60_000;
let itsDownUntil = 0;

/**
 * 이 카메라의 지금 영상 주소와 실패 사유를 함께 돌려준다.
 */
export async function resolveCctvUrl(
  id: string,
  schedule?: (work: () => Promise<void>) => void,
): Promise<{ url: string | null; reason: CctvResolveReason }> {
  const known = HAMYANG_CCTV.some((c) => c.id === id) || dynamicCctvs.some((c) => c.id === id);
  if (!known && !id.startsWith("its:")) return { url: null, reason: "not-found" };

  const hit = mem.get(id);
  if (hit && Date.now() - hit.at < FRESH_MS) return { url: hit.url, reason: "ok" };

  // 저장해 둔 것이 충분히 최근이면 ITS 를 부를 이유가 없다
  const saved = await fromDb(id);
  if (saved && saved.age < FRESH_MS) {
    mem.set(id, { url: saved.url, at: Date.now() - saved.age });
    return { url: saved.url, reason: "ok" };
  }

  if (!process.env.ITS_API_KEY) {
    return { url: null, reason: "missing-key" };
  }

  if (Date.now() >= itsDownUntil) {
    try {
      const fresh = await refresh(schedule);
      const url = fresh.get(id);
      if (url) return { url, reason: "ok" };
    } catch (e) {
      itsDownUntil = Date.now() + DOWN_MS;
      console.error("[cctv:refresh]", e);
    }
  }

  // ITS 가 막혔다. 마지막으로 받아둔 주소로 버틴다.
  if (hit && Date.now() - hit.at < STALE_MS) return { url: hit.url, reason: "ok" };
  if (saved && saved.age < STALE_MS) return { url: saved.url, reason: "ok" };
  return { url: null, reason: "its-blocked" };
}

/** 하위 호환 래퍼 */
export async function cctvUrl(
  id: string,
  schedule?: (work: () => Promise<void>) => void,
): Promise<string | null> {
  const { url } = await resolveCctvUrl(id, schedule);
  return url;
}
