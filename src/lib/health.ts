import {
  timedFetch,
  normalizeServiceKey,
  createTtlCache,
  createInFlight,
  kstDateParts,
} from "./fetcher";
import { HAMYANG } from "./hamyang";
import { fetchAlerts } from "./alerts";
import { tileSpec } from "./mapShim";
import { resolveOdcloudEndpoint } from "./factoryApi";
import { HAMYANG_FACTORIES } from "./hamyang-factories";
import { fetchEvChargers } from "./evChargers";
import { fetchHamyangShelters } from "./shelters";
import { fetchHamyangLibraries } from "./libraries";
import { fetchLocalCurrency } from "./localCurrency";
import { fetchWithSharedCache } from "./sharedCache";
import { ensureSchema, hasDb } from "./db";
import { getVisitorCount } from "./visitCounter";

/**
 * 각 외부 API 를 실제로 1회씩 호출해 키 상태를 진단한다.
 * /api/health 와 /status 서버 컴포넌트가 함께 호출해 루프백 HTTP 없이 동작한다.
 */

export interface HealthCheck {
  id: string;
  label: string;
  envVars: string[];
  configured: boolean;
  status: "live" | "fallback" | "error" | "missing";
  detail: string;
  fallback?: string;
  howTo: string;
  latencyMs?: number;
}

export interface HealthReport {
  checks: HealthCheck[];
  summary: { live: number; total: number };
  checkedAt: string;
}

/** 외부 API 쿼터 남용을 막기 위해 45초간 진단 결과를 캐시한다 */
const healthCache = createTtlCache<HealthReport>(45_000, 4);
const healthInFlight = createInFlight<HealthReport>();

async function timed<T>(fn: () => Promise<T>): Promise<[T | null, number, unknown]> {
  const t0 = Date.now();
  try {
    return [await fn(), Date.now() - t0, null];
  } catch (e) {
    return [null, Date.now() - t0, e];
  }
}

function msg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

function safeJson(text: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function checkKakaoJs(origin: string): Promise<Partial<HealthCheck>> {
  const key = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
  if (!key) {
    return {
      status: "fallback",
      detail: "키 없음 — OpenStreetMap 지도로 대신 그리는 중",
      fallback: "OpenStreetMap",
    };
  }

  const [res, latencyMs, err] = await timed(() =>
    timedFetch(`https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`, {
      headers: { Referer: `${origin}/` },
    }),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };

  const text = await res!.text();
  if (res!.ok && !text.trimStart().startsWith("{")) {
    return { status: "live", detail: `정상 · ${origin} 도메인 허용됨`, latencyMs };
  }
  if (text.includes("domain mismatched")) {
    return {
      status: "error",
      detail: `도메인 미등록 — 카카오 개발자 콘솔 → 앱 설정 → 플랫폼 → Web 에 ${origin} 등록 필요`,
      latencyMs,
    };
  }
  if (text.includes("OPEN_MAP_AND_LOCAL")) {
    return {
      status: "error",
      detail: "카카오맵 제품이 비활성 상태 — 제품 설정 → 카카오맵 → 활성화 ON",
      latencyMs,
    };
  }
  return { status: "error", detail: `HTTP ${res!.status} — ${text.slice(0, 140)}`, latencyMs };
}

async function checkMapTiles(): Promise<Partial<HealthCheck>> {
  const t = tileSpec();
  const url = t.url
    .replace("{s}", t.subdomains ? t.subdomains[0] : "")
    .replace("{z}", "13")
    .replace("{x}", "6985")
    .replace("{y}", "3179")
    .replace("{r}", "");
  const [res, latencyMs, err] = await timed(() => timedFetch(url));
  if (err) return { status: "error", detail: `타일 서버에 닿지 않습니다: ${msg(err)}`, latencyMs };
  const type = res!.headers.get("content-type") ?? "";
  if (!res!.ok || !type.startsWith("image/")) {
    return { status: "error", detail: `HTTP ${res!.status} (${type || "형식 미상"})`, latencyMs };
  }
  return { status: "live", detail: `정상 · ${new URL(url).hostname}`, latencyMs };
}

async function checkKakaoRest(): Promise<Partial<HealthCheck>> {
  const key = process.env.KAKAO_REST_KEY;
  if (!key) {
    return {
      status: "fallback",
      detail: "키 없음 — Overture Maps / OpenStreetMap 실제 데이터로 대체 동작 중",
      fallback: "Overture Maps / OpenStreetMap",
    };
  }
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      `https://dapi.kakao.com/v2/local/search/category.json?category_group_code=CS2&x=${HAMYANG.center.lng}&y=${HAMYANG.center.lat}&radius=500&size=1`,
      { headers: { Authorization: `KakaoAK ${key}` } },
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  if (!res!.ok) {
    const body = await res!.text();
    if (body.includes("OPEN_MAP_AND_LOCAL")) {
      return {
        status: "error",
        detail:
          "카카오맵 서비스가 앱에서 비활성 상태입니다 — developers.kakao.com → 내 애플리케이션 → 제품 설정 → 카카오맵 → 활성화 ON",
        fallback: "Overture Maps / OpenStreetMap",
        latencyMs,
      };
    }
    return { status: "error", detail: `HTTP ${res!.status} — ${body.slice(0, 140)}`, latencyMs };
  }
  const j = safeJson(await res!.text());
  const meta = j?.meta as { total_count?: number } | undefined;
  return {
    status: "live",
    detail: `정상 · 반경 500m 편의점 ${meta?.total_count ?? "?"}건 조회됨`,
    latencyMs,
  };
}

async function checkKma(): Promise<Partial<HealthCheck>> {
  const key = process.env.KMA_SERVICE_KEY;
  if (!key) {
    return {
      status: "fallback",
      detail: "키 없음 — Open-Meteo 실시간 함양 날씨로 대체 동작 중",
      fallback: "Open-Meteo",
    };
  }
  const prev = kstDateParts(-3600_000);
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      `https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst?serviceKey=${normalizeServiceKey(key)}&dataType=JSON&numOfRows=1&pageNo=1&base_date=${prev.ymd}&base_time=${prev.hh}00&nx=${HAMYANG.grid.nx}&ny=${HAMYANG.grid.ny}`,
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  const text = await res!.text();
  if (text.trimStart().startsWith("<")) {
    return { status: "error", detail: "XML 오류 응답 (키 무효 가능)", latencyMs };
  }
  const parsed = safeJson(text);
  const h = (parsed?.response as { header?: { resultCode?: string; resultMsg?: string } } | undefined)
    ?.header;
  if (!h) return { status: "error", detail: `예상 밖 응답: ${text.slice(0, 100)}`, latencyMs };
  if (h.resultCode !== "00") {
    return { status: "error", detail: `${h.resultCode}: ${h.resultMsg}`, latencyMs };
  }
  try {
    const alerts = await fetchAlerts();
    return {
      status: "live",
      detail: `정상 · 실황 + 특보 (지금 발효 ${alerts.length}건)`,
      latencyMs,
    };
  } catch (e) {
    return {
      status: "fallback",
      detail: `실황은 정상, 특보 조회 실패: ${msg(e)}`,
      fallback: "특보 없이 동작",
      latencyMs,
    };
  }
}

async function checkNaver(): Promise<Partial<HealthCheck>> {
  const id = process.env.NAVER_CLIENT_ID;
  const secret = process.env.NAVER_CLIENT_SECRET;
  if (!id || !secret) {
    return {
      status: "fallback",
      detail: "키 없음 — Google 뉴스 RSS 로 함양 소식 제공 중",
      fallback: "Google 뉴스 RSS",
    };
  }
  const useNcp = secret.length > 20 || id.length === 10;
  const q = encodeURIComponent("함양");
  const url = useNcp
    ? `https://naverapihub.apigw.ntruss.com/search/v1/news?query=${q}&display=1&format=json`
    : `https://openapi.naver.com/v1/search/news.json?query=${q}&display=1`;

  const [res, latencyMs, err] = await timed(() =>
    timedFetch(url, {
      headers: useNcp
        ? { "X-NCP-APIGW-API-KEY-ID": id, "X-NCP-APIGW-API-KEY": secret }
        : { "X-Naver-Client-Id": id, "X-Naver-Client-Secret": secret },
    }),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  if (!res!.ok) {
    const body = (await res!.text()).slice(0, 160);
    return {
      status: "error",
      detail: `HTTP ${res!.status} (${useNcp ? "NCP NAVER API HUB" : "구 개발자센터"}) — ${body}`,
      latencyMs,
    };
  }
  const j = safeJson(await res!.text());
  const total = typeof j?.total === "number" ? j.total.toLocaleString("ko-KR") : String(j?.total ?? "?");
  return {
    status: "live",
    detail: `정상 · ${useNcp ? "NCP NAVER API HUB" : "개발자센터"} · 총 ${total}건 색인됨`,
    latencyMs,
  };
}

async function checkIts(): Promise<Partial<HealthCheck>> {
  const key = process.env.ITS_API_KEY;
  if (!key) return { status: "missing", detail: "키 없음 — 사고·정체가 표시되지 않습니다" };
  const { minX, maxX, minY, maxY } = HAMYANG.bbox;
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      `https://openapi.its.go.kr:9443/eventInfo?apiKey=${encodeURIComponent(key)}&type=all&eventType=all&minX=${minX}&maxX=${maxX}&minY=${minY}&maxY=${maxY}&getType=json`,
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  if (!res!.ok) return { status: "error", detail: `HTTP ${res!.status}`, latencyMs };
  const text = await res!.text();
  const j = safeJson(text);
  if (!j) return { status: "error", detail: `예상 밖 응답: ${text.slice(0, 120)}`, latencyMs };
  const header = j.header as { resultCode?: string; resultMsg?: string } | undefined;
  const code = header?.resultCode ?? j.resultCode;
  const items = (j.body as { items?: unknown } | undefined)?.items;
  const count = Array.isArray(items) ? items.length : items ? 1 : 0;
  if (code != null && String(code) !== "00" && String(code) !== "0") {
    return { status: "error", detail: `${code}: ${header?.resultMsg ?? ""}`, latencyMs };
  }
  return { status: "live", detail: `정상 · 함양 범위 돌발 ${count}건`, latencyMs };
}

async function checkTagoTransit(): Promise<Partial<HealthCheck>> {
  const key = process.env.TAGO_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY;
  if (!key) {
    return {
      status: "fallback",
      detail: "키 없음 — Overture 정류소 위치로 대체 동작 중",
      fallback: "Overture 정류소",
    };
  }
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      "https://apis.data.go.kr/1613000/BusSttnInfoInqireService/getSttnNoList" +
        `?serviceKey=${normalizeServiceKey(key)}&cityCode=38380&numOfRows=1&pageNo=1&_type=json`,
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  const text = await res!.text();
  if (text.includes("SERVICE_KEY_IS_NOT_REGISTERED")) {
    return {
      status: "error",
      detail: "TAGO 버스정류소정보 활용신청이 안 되어 있습니다 — data.go.kr 에서 신청 필요",
      latencyMs,
    };
  }
  const j = safeJson(text);
  const header = (j?.response as { header?: { resultCode?: string; resultMsg?: string } } | undefined)
    ?.header;
  if (header?.resultCode && header.resultCode !== "00") {
    return { status: "error", detail: `${header.resultCode}: ${header.resultMsg ?? ""}`, latencyMs };
  }
  const total =
    (j?.response as { body?: { totalCount?: number } } | undefined)?.body?.totalCount ?? "?";
  return { status: "live", detail: `정상 · TAGO 함양군 정류소 ${total}곳`, latencyMs };
}

async function checkEmergency(): Promise<Partial<HealthCheck>> {
  const key = process.env.EMERGENCY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY;
  if (!key) return { status: "missing", detail: "키 없음 — 진료중 병원·약국이 비어 있습니다" };
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      `https://apis.data.go.kr/B552657/HsptlAsembySearchService/getHsptlMdcncListInfoInqire` +
        `?serviceKey=${normalizeServiceKey(key)}&Q0=${encodeURIComponent("경상남도")}` +
        `&Q1=${encodeURIComponent("함양군")}&pageNo=1&numOfRows=1`,
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  const text = await res!.text();
  if (text.includes("SERVICE_KEY_IS_NOT_REGISTERED")) {
    return {
      status: "error",
      detail: "이 서비스에 활용신청이 안 되어 있습니다 — data.go.kr 에서 신청 필요",
      latencyMs,
    };
  }
  const code = (text.match(/<resultCode>([^<]+)</) ?? [])[1];
  if (code && code !== "00") {
    const m = (text.match(/<resultMsg>([^<]+)</) ?? [])[1] ?? "";
    return { status: "error", detail: `${code}: ${m}`, latencyMs };
  }
  const total = (text.match(/<totalCount>(\d+)</) ?? [])[1] ?? "?";
  return { status: "live", detail: `정상 · 함양군 의료기관 ${total}곳`, latencyMs };
}

async function checkEmergencyRoom(): Promise<Partial<HealthCheck>> {
  const key = process.env.EMERGENCY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY;
  if (!key) return { status: "missing", detail: "키 없음 — 응급실 병상이 표시되지 않습니다" };
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      "https://apis.data.go.kr/B552657/ErmctInfoInqireService/getEmrrmRltmUsefulSckbdInfoInqire" +
        `?serviceKey=${normalizeServiceKey(key)}&STAGE1=${encodeURIComponent("경상남도")}&pageNo=1&numOfRows=3`,
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  const text = await res!.text();
  if (text.includes("SERVICE_KEY_IS_NOT_REGISTERED")) {
    return {
      status: "error",
      detail: "응급의료정보 조회서비스 활용신청이 안 되어 있습니다 (승인 후 1~2시간 반영)",
      latencyMs,
    };
  }
  const code = (text.match(/<resultCode>([^<]+)</) ?? [])[1];
  if (code && code !== "00") {
    const m = (text.match(/<resultMsg>([^<]+)</) ?? [])[1] ?? "";
    return { status: "error", detail: `${code}: ${m}`, latencyMs };
  }
  const total = (text.match(/<totalCount>(\d+)</) ?? [])[1] ?? "?";
  if (!text.includes("<hvec>")) {
    return {
      status: "error",
      detail: `응답은 오지만 가용병상(hvec) 필드가 없습니다 — 명세 변경 확인 필요 (경남 ${total}곳)`,
      latencyMs,
    };
  }
  return { status: "live", detail: `정상 · 경상남도 응급실 ${total}곳 실시간 병상`, latencyMs };
}

async function checkAir(): Promise<Partial<HealthCheck>> {
  const key = process.env.AIRKOREA_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY;
  if (!key) {
    return {
      status: "fallback",
      detail: "키 없음 — Open-Meteo 실시간 대기질로 대체 동작 중",
      fallback: "Open-Meteo Air Quality",
    };
  }
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      `https://apis.data.go.kr/B552584/ArpltnInforInqireSvc/getMsrstnAcctoRltmMesureDnsty` +
        `?serviceKey=${normalizeServiceKey(key)}&returnType=json&numOfRows=1&pageNo=1&dataTerm=DAILY&ver=1.3` +
        `&stationName=${encodeURIComponent("함양읍")}`,
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  const text = await res!.text();
  if (text.includes("SERVICE_KEY_IS_NOT_REGISTERED")) {
    return { status: "error", detail: "활용신청이 안 되어 있습니다", latencyMs };
  }
  const parsed = safeJson(text);
  const h = (parsed?.response as { header?: { resultCode?: string; resultMsg?: string } } | undefined)
    ?.header;
  if (!h) return { status: "error", detail: `예상 밖 응답: ${text.slice(0, 80)}`, latencyMs };
  if (h.resultCode === "00") {
    return { status: "live", detail: "정상 · 함양읍 측정소", latencyMs };
  }
  return { status: "error", detail: `${h.resultCode}: ${h.resultMsg}`, latencyMs };
}

async function checkNeis(): Promise<Partial<HealthCheck>> {
  const [res, latencyMs, err] = await timed(() =>
    timedFetch(
      `https://open.neis.go.kr/hub/schoolInfo?Type=json&pIndex=1&pSize=100` +
        `&ATPT_OFCDC_SC_CODE=S10${process.env.NEIS_API_KEY ? `&KEY=${encodeURIComponent(process.env.NEIS_API_KEY)}` : ""}`,
    ),
  );
  if (err) return { status: "error", detail: msg(err), latencyMs };
  const j = safeJson(await res!.text());
  const block = j?.schoolInfo as [unknown, { row?: unknown[] }] | undefined;
  const rows = block?.[1]?.row ?? [];
  if (!block) return { status: "error", detail: "예상 밖 응답", latencyMs };
  if (rows.length <= 5) {
    return {
      status: "fallback",
      detail: `키 없이 동작 중 (요청당 ${rows.length}행) — 학급 수는 표시되지 않습니다`,
      fallback: "인증키 없는 호출",
      latencyMs,
    };
  }
  return { status: "live", detail: `정상 · 한 번에 ${rows.length}행`, latencyMs };
}

async function checkFactories(): Promise<Partial<HealthCheck>> {
  if (HAMYANG_FACTORIES.length > 0) {
    return { status: "live", detail: `정상 · 정적 스냅샷 ${HAMYANG_FACTORIES.length}곳` };
  }
  const key = process.env.FACTORY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY;
  if (!key) return { status: "missing", detail: "키 없음 — 제조업 분포가 표시되지 않습니다" };
  const [res, latencyMs, err] = await timed(async () => {
    const { path } = await resolveOdcloudEndpoint();
    return timedFetch(
      `https://api.odcloud.kr/api${path}?page=1&perPage=1&serviceKey=${normalizeServiceKey(key)}`,
    );
  });
  if (err) return { status: "error", detail: msg(err), latencyMs };
  if (!res!.ok) {
    const body = (await res!.text()).slice(0, 140);
    return {
      status: "error",
      detail: `HTTP ${res!.status} — data.go.kr 함양군 공장 현황 오픈API 활용신청 확인 필요 (${body})`,
      latencyMs,
    };
  }
  const j = safeJson(await res!.text());
  return {
    status: "live",
    detail: `정상 · 공공 API 함양군 공장 ${j?.totalCount ?? "?"}곳`,
    latencyMs,
  };
}

async function checkEvChargers(): Promise<Partial<HealthCheck>> {
  const key = process.env.EV_CHARGER_SERVICE_KEY || process.env.KMA_SERVICE_KEY;
  if (!key) return { status: "missing", detail: "EV_CHARGER_SERVICE_KEY / KMA_SERVICE_KEY 없음" };
  const t0 = Date.now();
  try {
    const data = await fetchEvChargers(key);
    const avail = data.stations.reduce((n, s) => n + s.available, 0);
    return {
      status: "live",
      detail: `함양 전기차 충전소 ${data.stations.length}곳 · 충전 가능 ${avail}기`,
      latencyMs: Date.now() - t0,
    };
  } catch (e) {
    return { status: "error", detail: msg(e), latencyMs: Date.now() - t0 };
  }
}

async function checkShelters(): Promise<Partial<HealthCheck>> {
  const safetyKey = process.env.SAFETY_DATA_KEY;
  if (!safetyKey) {
    return {
      status: "missing",
      detail: "SAFETY_DATA_KEY 없음 — 쉼터는 safetydata.go.kr 에서만 제공됩니다",
    };
  }
  const t0 = Date.now();
  try {
    const data = await fetchHamyangShelters({ safetyKey });
    return {
      status: "live",
      detail: `함양 쉼터 ${data.shelters.length}곳 (${data.source})`,
      latencyMs: Date.now() - t0,
    };
  } catch (e) {
    return { status: "error", detail: msg(e), latencyMs: Date.now() - t0 };
  }
}

async function checkLibraries(): Promise<Partial<HealthCheck>> {
  const odcloudKey = process.env.LIBRARY_SERVICE_KEY || process.env.KMA_SERVICE_KEY;
  const t0 = Date.now();
  try {
    const data = await fetchHamyangLibraries({ odcloudKey });
    if (!odcloudKey || data.source === "overture") {
      return {
        status: "fallback",
        detail: `함양 공공도서관 ${data.libraries.length}곳 (${data.source} 폴백)`,
        fallback: "Overture Maps",
        latencyMs: Date.now() - t0,
      };
    }
    return {
      status: "live",
      detail: `함양 공공도서관 ${data.libraries.length}곳 (${data.source})`,
      latencyMs: Date.now() - t0,
    };
  } catch (e) {
    return { status: "error", detail: msg(e), latencyMs: Date.now() - t0 };
  }
}

async function checkLocalCurrency(): Promise<Partial<HealthCheck>> {
  const t0 = Date.now();
  try {
    const data = await fetchLocalCurrency();
    if (data.merchants.length > 0) {
      return {
        status: "live",
        detail: `함양사랑상품권 가맹점 ${data.merchants.length}곳 로드 (전체 ${data.totalCount.toLocaleString("ko-KR")}곳)`,
        latencyMs: Date.now() - t0,
      };
    }
    return {
      status: "fallback",
      detail: "함양사랑상품권 이용 안내 제공 중 (실시간 가맹점 API 미연동)",
      fallback: "상품권 안내",
      latencyMs: Date.now() - t0,
    };
  } catch (e) {
    return { status: "error", detail: msg(e), latencyMs: Date.now() - t0 };
  }
}

interface Spec extends Omit<HealthCheck, "status" | "detail" | "configured"> {
  isConfigured: () => boolean;
}

const SPECS: Spec[] = [
  {
    id: "kakao-js",
    label: "카카오맵 (지도 렌더링)",
    envVars: ["NEXT_PUBLIC_KAKAO_JS_KEY"],
    isConfigured: () => !!process.env.NEXT_PUBLIC_KAKAO_JS_KEY,
    howTo:
      "developers.kakao.com → 앱 키 → JavaScript 키. 플랫폼 > Web 에 도메인 등록 필수. " +
      "안 되면 OpenStreetMap 지도로 대신 그린다",
  },
  {
    id: "map-tiles",
    label: "대체 지도 (OpenStreetMap)",
    envVars: ["NEXT_PUBLIC_MAP_TILES (선택)"],
    isConfigured: () => true,
    howTo: "키가 필요 없습니다. 카카오맵을 못 불러올 때 쓰입니다",
  },
  {
    id: "kakao-rest",
    label: "카카오 로컬 (장소 검색)",
    envVars: ["KAKAO_REST_KEY"],
    isConfigured: () => !!process.env.KAKAO_REST_KEY,
    howTo: "위와 같은 카카오 애플리케이션의 REST API 키. 없으면 Overture Maps / OSM 으로 대체",
  },
  {
    id: "emergency",
    label: "응급의료 (진료중 병원·약국)",
    envVars: ["EMERGENCY_SERVICE_KEY", "KMA_SERVICE_KEY"],
    isConfigured: () => !!(process.env.EMERGENCY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY),
    howTo:
      "data.go.kr → 국립중앙의료원_전국 병·의원 찾기 서비스 + 약국정보 서비스 각각 활용신청. " +
      "키는 기존 것을 그대로 쓴다 (서비스별 신청이 따로 필요할 뿐)",
  },
  {
    id: "emergency-room",
    label: "응급실 실시간 가용병상",
    envVars: ["EMERGENCY_SERVICE_KEY", "KMA_SERVICE_KEY"],
    isConfigured: () => !!(process.env.EMERGENCY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY),
    howTo: "data.go.kr → 국립중앙의료원_전국 응급의료기관 정보 조회 서비스 활용신청. 키는 기존 것 그대로",
  },
  {
    id: "air",
    label: "대기질 (에어코리아 / Open-Meteo)",
    envVars: ["AIRKOREA_SERVICE_KEY", "KMA_SERVICE_KEY"],
    isConfigured: () => !!(process.env.AIRKOREA_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY),
    howTo: "data.go.kr → 한국환경공단_에어코리아_대기오염정보 활용신청 (키 없을 때 Open-Meteo 폴백)",
  },
  {
    id: "neis",
    label: "나이스 (경상남도교육청 학교·급식)",
    envVars: ["NEIS_API_KEY"],
    isConfigured: () => !!process.env.NEIS_API_KEY,
    howTo: "open.neis.go.kr → 인증키 신청 (즉시 발급). 없어도 동작하지만 요청당 5행 제한",
  },
  {
    id: "factories",
    label: "함양군 공장·산업 현황",
    envVars: ["FACTORY_SERVICE_KEY", "KMA_SERVICE_KEY"],
    isConfigured: () =>
      HAMYANG_FACTORIES.length > 0 || !!(process.env.FACTORY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY),
    howTo: "Overture Maps 검증 스냅샷 기본 내장 (data.go.kr ODCloud 공장 API 선택 연동)",
  },
  {
    id: "ev-chargers",
    label: "전기차 충전소 (한국환경공단)",
    envVars: ["EV_CHARGER_SERVICE_KEY", "KMA_SERVICE_KEY"],
    isConfigured: () => !!(process.env.EV_CHARGER_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY),
    howTo: "data.go.kr → '한국환경공단_전기자동차 충전소 정보' 활용신청 (zcode=48, zscode=48870)",
  },
  {
    id: "shelters",
    label: "무더위 · 한파 쉼터",
    envVars: ["SAFETY_DATA_KEY"],
    isConfigured: () => !!process.env.SAFETY_DATA_KEY,
    howTo:
      "safetydata.go.kr 회원가입 → 쉼터(DSSP-IF-10941) 활용신청 후 인증키를 SAFETY_DATA_KEY 로 등록.",
  },
  {
    id: "libraries",
    label: "함양군 공공도서관",
    envVars: ["LIBRARY_SERVICE_KEY", "KMA_SERVICE_KEY"],
    isConfigured: () => !!(process.env.LIBRARY_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY),
    howTo:
      "data.go.kr → 전국도서관표준데이터(tn_pubr_public_lbrry_api) 활용신청 (키 없을 때 Overture Maps 폴백)",
  },
  {
    id: "local-currency",
    label: "함양사랑상품권 안내",
    envVars: ["LOCAL_CURRENCY_KEY (선택)"],
    isConfigured: () => true,
    howTo: "함양사랑상품권(Chak·지류·카드) 구매·이용 안내를 기본 제공합니다",
  },
  {
    id: "kma",
    label: "날씨·특보 (기상청 / Open-Meteo)",
    envVars: ["KMA_SERVICE_KEY"],
    isConfigured: () => !!process.env.KMA_SERVICE_KEY,
    howTo: "data.go.kr → 기상청_단기예보 조회서비스 + 기상특보 조회서비스 활용신청 (키 없을 때 Open-Meteo 폴백)",
  },
  {
    id: "naver",
    label: "함양 뉴스·공지 (네이버 / RSS)",
    envVars: ["NAVER_CLIENT_ID", "NAVER_CLIENT_SECRET"],
    isConfigured: () => !!(process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET),
    howTo:
      "NCP 콘솔 → NAVER API HUB → 검색 이용 신청 (미설정 시 Google 뉴스 RSS 로 함양 소식 제공)",
  },
  {
    id: "its",
    label: "ITS 국가교통정보센터 (사고·정체)",
    envVars: ["ITS_API_KEY"],
    isConfigured: () => !!process.env.ITS_API_KEY,
    howTo: "openapi.its.go.kr 회원가입 → 인증키 발급",
  },
  {
    id: "tago-transit",
    label: "함양군 농어촌버스 (TAGO)",
    envVars: ["TAGO_SERVICE_KEY", "KMA_SERVICE_KEY"],
    isConfigured: () => !!(process.env.TAGO_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY),
    howTo:
      "data.go.kr → 국토교통부_(TAGO)_버스도착정보·정류소정보·노선정보 활용신청 (cityCode=38380, 키 없을 때 Overture 정류소 위치 폴백)",
  },
  {
    id: "database",
    label: "방문 통계 · 공유 캐시 DB (Neon Postgres)",
    envVars: ["DATABASE_URL", "POSTGRES_URL"],
    isConfigured: () => hasDb(),
    howTo:
      "Vercel 프로젝트 → Storage → Neon Postgres 연결(DATABASE_URL 자동 등록) 후 재배포. 미연결 시 서버리스 재시작마다 방문자 수가 초기화됩니다.",
  },
];

async function checkDatabase(): Promise<Partial<HealthCheck>> {
  if (!hasDb()) {
    return {
      status: "fallback",
      fallback: "임시 메모리(/tmp)",
      detail: "DATABASE_URL 미설정 — 서버리스 환경에서는 방문자 수가 재시작마다 0으로 초기화됩니다",
    };
  }
  const [count, latencyMs, err] = await timed(async () => {
    await ensureSchema();
    return getVisitorCount({ bypassCache: true });
  });
  if (err || !count) {
    const msg = err instanceof Error ? err.message : String(err ?? "알 수 없는 오류");
    return { status: "error", latencyMs, detail: `DB 접속 실패: ${msg}` };
  }
  return {
    status: "live",
    latencyMs,
    detail: `정상 · Neon Postgres (오늘 ${count.today.toLocaleString("ko-KR")} · 누적 ${count.total.toLocaleString("ko-KR")})`,
  };
}

export function resolvePublicOrigin(headersLike: Headers, fallbackUrl?: string): string {
  const configured = process.env.PUBLIC_URL;
  if (configured) return configured.replace(/\/$/, "");
  const host = headersLike.get("x-forwarded-host") ?? headersLike.get("host");
  if (host && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(host)) {
    const protoRaw = headersLike.get("x-forwarded-proto");
    const proto =
      protoRaw === "http" || protoRaw === "https"
        ? protoRaw
        : host.startsWith("localhost") || host.startsWith("127.0.0.1")
          ? "http"
          : "https";
    return `${proto}://${host}`;
  }
  if (fallbackUrl) {
    try {
      return new URL(fallbackUrl).origin;
    } catch {
      /* ignore */
    }
  }
  return "http://localhost:3000";
}

export async function runHealthChecks(origin: string, bypassCache = false): Promise<HealthReport> {
  if (!bypassCache) {
    const cached = await fetchWithSharedCache<HealthReport>({
      key: `health:hamyang:v1:${origin}`,
      ttlMs: 90_000,
      staleMaxMs: 10 * 60_000,
      failCooldownMs: 30_000,
      fetcher: async () => ({ value: await executeHealthChecks(origin) }),
    });
    return cached.value;
  }
  return executeHealthChecks(origin);
}

async function executeHealthChecks(origin: string): Promise<HealthReport> {
  const key = origin;
  return healthInFlight(key, async () => {
    const [
      kakaoJs,
      mapTiles,
      kakaoRest,
      emergency,
      emergencyRoom,
      air,
      neis,
      factories,
      evChargers,
      shelters,
      libraries,
      localCurrency,
      kma,
      naver,
      its,
      tagoTransit,
      database,
    ] = await Promise.all([
      checkKakaoJs(origin),
      checkMapTiles(),
      checkKakaoRest(),
      checkEmergency(),
      checkEmergencyRoom(),
      checkAir(),
      checkNeis(),
      checkFactories(),
      checkEvChargers(),
      checkShelters(),
      checkLibraries(),
      checkLocalCurrency(),
      checkKma(),
      checkNaver(),
      checkIts(),
      checkTagoTransit(),
      checkDatabase(),
    ]);

    const results: Record<string, Partial<HealthCheck>> = {
      "kakao-js": kakaoJs,
      "map-tiles": mapTiles,
      "kakao-rest": kakaoRest,
      emergency,
      "emergency-room": emergencyRoom,
      air,
      neis,
      factories,
      "ev-chargers": evChargers,
      shelters,
      libraries,
      "local-currency": localCurrency,
      kma,
      naver,
      its,
      "tago-transit": tagoTransit,
      database,
    };

    const checks: HealthCheck[] = SPECS.map((spec) => ({
      id: spec.id,
      label: spec.label,
      envVars: spec.envVars,
      howTo: spec.howTo,
      configured: spec.isConfigured(),
      status: (results[spec.id]?.status ?? "missing") as HealthCheck["status"],
      detail: results[spec.id]?.detail ?? "",
      fallback: results[spec.id]?.fallback,
      latencyMs: results[spec.id]?.latencyMs,
    }));

    const live = checks.filter((c) => c.status === "live").length;
    const report: HealthReport = {
      checks,
      summary: { live, total: checks.length },
      checkedAt: new Date().toISOString(),
    };
    healthCache.set(key, report);
    return report;
  });
}
