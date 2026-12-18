import {
  asArray,
  createInFlight,
  createTtlCache,
  normalizeServiceKey,
  timedFetch,
} from "./fetcher";
import { dongFor, isInsideHamyang as inHamyang } from "./geo";
import type { ShelterItem, ShelterKind, SheltersPayload } from "./types";

/**
 * 무더위·한파 쉼터 조회 (행정안전부 재난안전데이터공유플랫폼 DSSP-IF-10941).
 */
const SAFETY_ENDPOINT = "https://www.safetydata.go.kr/V2/api/DSSP-IF-10941";

const cache = createTtlCache<SheltersPayload>(6 * 3600_000, 2);
const inFlight = createInFlight<SheltersPayload>();

function mapSafetyKind(code: string | number | undefined): ShelterKind {
  const s = String(code ?? "").trim();
  if (s === "1") return "cold";
  if (s === "3") return "quake";
  return "heat";
}

async function fetchFromSafetyData(rawKey: string): Promise<SheltersPayload> {
  const key = normalizeServiceKey(rawKey);
  const url =
    `${SAFETY_ENDPOINT}?serviceKey=${key}&returnType=json&pageNo=1&numOfRows=300` +
    `&startLot=127.575&endLot=127.888&startLat=35.305&endLat=35.782`;
  const res = await timedFetch(url, {}, 12_000);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${text.slice(0, 160)}`);
  if (text.trimStart().startsWith("<")) {
    const m = /<(?:errorMsg|resultMsg)>([^<]+)<\/(?:errorMsg|resultMsg)>/.exec(text);
    throw new Error(m?.[1] ?? "재난안전데이터공유플랫폼 API 인증 오류");
  }

  const json = JSON.parse(text) as {
    header?: { resultCode?: string; resultMsg?: string; errorMsg?: string };
    body?: Record<string, unknown>[];
  };
  const code = json.header?.resultCode;
  if (code && code !== "00") {
    const hint =
      code === "30"
        ? " — SAFETY_DATA_KEY 를 확인하고 safetydata.go.kr 에서 쉼터 데이터 활용신청이 승인됐는지 보세요"
        : "";
    throw new Error(`${code}: ${json.header?.errorMsg ?? json.header?.resultMsg ?? "오류"}${hint}`);
  }

  const rows = asArray<Record<string, unknown>>(json.body);
  const shelters: ShelterItem[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const name = String(r.REARE_NM ?? r.RSTR_NM ?? r.SHLT_NM ?? "").trim();
    const addr = String(r.RONA_DADDR ?? r.DTL_ADRES ?? r.ADDR ?? "").trim();
    const lat = Number(r.LAT ?? r.LA);
    const lng = Number(r.LOT ?? r.LO);
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (!inHamyang(lat, lng)) continue;

    const kind = mapSafetyKind(r.SHLT_SE_CD as string | number | undefined);
    const cap = Number(r.USE_PSBL_NMPR ?? r.ACT_PSBL_NMPR);
    shelters.push({
      id: `sd:${kind}:${r.MNG_SN ?? r.RSTR_FCLTY_NO ?? i}`,
      kind,
      name,
      facilityType: String(r.FCLTY_TY_NM ?? r.SHLT_SE_NM ?? "").trim(),
      address: addr,
      lat,
      lng,
      dong: dongFor(lat, lng) ?? "",
      capacity: Number.isFinite(cap) && cap > 0 ? cap : null,
      useHours: String(r.WKDAY_OPER_BEGIN_TIME ?? "").trim(),
      coolingInfo: "",
    });
  }

  return {
    shelters,
    source: "safetydata",
    updatedAt: new Date().toISOString(),
  };
}

export async function fetchHamyangShelters(opts: {
  safetyKey?: string;
}): Promise<SheltersPayload> {
  const hit = cache.get("hamyang");
  if (hit) return hit;

  return inFlight("hamyang", async () => {
    if (!opts.safetyKey) throw new Error("SAFETY_DATA_KEY 가 설정되지 않았습니다");
    const data = await fetchFromSafetyData(opts.safetyKey);
    cache.set("hamyang", data);
    return data;
  });
}
