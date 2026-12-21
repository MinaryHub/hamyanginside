import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ensureSchema, getSql, hasDb } from "./db";

/**
 * 함양 인사이드 방문자 수 집계 (오늘 · 누적, 고유 방문자 기준).
 *
 * - `DATABASE_URL` 이 연결된 환경(예: Neon Postgres)에서는 `visits` 테이블을 정본으로 사용한다.
 * - DB 가 아직 연결되지 않은 환경에서도 빌드 배지 오른쪽의 방문자 수가 비어 보이지 않도록
 *   프로세스 공유 메모리(`globalThis`) + `/tmp` JSON 파일로 경량 집계를 유지한다.
 */

export interface VisitorCount {
  today: number;
  total: number;
  source: "db" | "memory";
}

export interface VisitRecordInput {
  path: string;
  mode: string | null;
  referrer: string | null;
  device: string;
  visitorId: string;
  sessionId: string;
}

const TOTAL_BASELINE = Math.max(0, Number(process.env.VISIT_TOTAL_BASELINE ?? 0) || 0);
const COUNT_TTL_MS = 15_000;
const MAX_STORED_IDS = 10_000;
const STORE_PATH = path.join(os.tmpdir(), "hamyanginside-visits.json");

interface PersistedFallbackState {
  day: string;
  todayIds: string[];
  todayOverflow: number;
  totalIds: string[];
  archivedTotal: number;
}

interface RuntimeFallbackStore {
  loaded: boolean;
  day: string;
  todayIds: Set<string>;
  todayOverflow: number;
  totalIds: Set<string>;
  archivedTotal: number;
  dbCache: { at: number; value: VisitorCount } | null;
  dbCounting: Promise<VisitorCount | null> | null;
}

const globalForVisits = globalThis as typeof globalThis & {
  __hamyangVisitStore?: RuntimeFallbackStore;
};

function kstDayString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getStore(): RuntimeFallbackStore {
  if (!globalForVisits.__hamyangVisitStore) {
    globalForVisits.__hamyangVisitStore = {
      loaded: false,
      day: kstDayString(),
      todayIds: new Set<string>(),
      todayOverflow: 0,
      totalIds: new Set<string>(),
      archivedTotal: 0,
      dbCache: null,
      dbCounting: null,
    };
  }
  const store = globalForVisits.__hamyangVisitStore;
  if (!store.loaded) {
    store.loaded = true;
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as Partial<PersistedFallbackState>;
        const todayKey = kstDayString();
        const savedTodayIds = Array.isArray(raw.todayIds)
          ? raw.todayIds.filter((x): x is string => typeof x === "string")
          : [];
        const savedTotalIds = Array.isArray(raw.totalIds)
          ? raw.totalIds.filter((x): x is string => typeof x === "string")
          : [];
        store.totalIds = new Set(savedTotalIds.slice(0, MAX_STORED_IDS));
        store.archivedTotal = Math.max(0, Number(raw.archivedTotal ?? 0) || 0);
        if (raw.day === todayKey) {
          store.day = todayKey;
          store.todayIds = new Set(savedTodayIds.slice(0, MAX_STORED_IDS));
          store.todayOverflow = Math.max(0, Number(raw.todayOverflow ?? 0) || 0);
        } else {
          store.day = todayKey;
          store.todayIds = new Set<string>();
          store.todayOverflow = 0;
        }
      }
    } catch {
      /* 손상되었거나 읽을 수 없는 임시 파일은 무시하고 0부터 시작 */
    }
  }
  const curDay = kstDayString();
  if (store.day !== curDay) {
    store.day = curDay;
    store.todayIds.clear();
    store.todayOverflow = 0;
    persistStore(store);
  }
  return store;
}

function persistStore(store: RuntimeFallbackStore): void {
  try {
    const payload: PersistedFallbackState = {
      day: store.day,
      todayIds: [...store.todayIds],
      todayOverflow: store.todayOverflow,
      totalIds: [...store.totalIds],
      archivedTotal: store.archivedTotal,
    };
    const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload), "utf8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    /* 읽기 전용 서버리스 파일시스템 등에서는 메모리 집계만 유지 */
  }
}

export function readFallbackCount(): VisitorCount {
  const store = getStore();
  return {
    today: store.todayOverflow + store.todayIds.size,
    total: TOTAL_BASELINE + store.archivedTotal + store.totalIds.size,
    source: "memory",
  };
}

export function recordFallbackVisit(visitorId: string): VisitorCount {
  const store = getStore();
  let changed = false;

  if (!store.todayIds.has(visitorId)) {
    if (store.todayIds.size >= MAX_STORED_IDS) {
      store.todayOverflow += store.todayIds.size;
      store.todayIds.clear();
    }
    store.todayIds.add(visitorId);
    changed = true;
  }

  if (!store.totalIds.has(visitorId)) {
    if (store.totalIds.size >= MAX_STORED_IDS) {
      store.archivedTotal += store.totalIds.size;
      store.totalIds.clear();
    }
    store.totalIds.add(visitorId);
    changed = true;
  }

  if (changed) persistStore(store);
  return {
    today: store.todayOverflow + store.todayIds.size,
    total: TOTAL_BASELINE + store.archivedTotal + store.totalIds.size,
    source: "memory",
  };
}

async function queryDbVisitors(): Promise<VisitorCount | null> {
  try {
    await ensureSchema();
    const sql = getSql();
    // '오늘' 은 한국 시각 자정부터 센다
    const rows = (await sql`
      SELECT
        COUNT(DISTINCT visitor_id) FILTER (
          WHERE at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul')
        )::int AS today,
        COUNT(DISTINCT visitor_id)::int AS total
      FROM visits
    `) as { today: number; total: number }[];
    const r = rows[0];
    return {
      today: Number(r?.today ?? 0),
      total: TOTAL_BASELINE + Number(r?.total ?? 0),
      source: "db",
    };
  } catch (e) {
    console.error("[visit:count]", e);
    return null;
  }
}

export async function getVisitorCount(opts?: { bypassCache?: boolean }): Promise<VisitorCount> {
  if (!hasDb()) return readFallbackCount();

  const store = getStore();
  if (!opts?.bypassCache && store.dbCache && Date.now() - store.dbCache.at < COUNT_TTL_MS) {
    return store.dbCache.value;
  }

  // 동시에 몰린 요청이 같은 집계를 겹쳐 돌리지 않게 한다
  store.dbCounting ??= queryDbVisitors().finally(() => {
    store.dbCounting = null;
  });
  const value = await store.dbCounting;
  if (value) {
    store.dbCache = { at: Date.now(), value };
    return value;
  }
  return store.dbCache?.value ?? readFallbackCount();
}

export async function recordVisit(input: VisitRecordInput): Promise<VisitorCount> {
  if (!hasDb()) return recordFallbackVisit(input.visitorId);

  const store = getStore();
  try {
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO visits (path, mode, referrer, device, visitor_id, session_id)
      VALUES (${input.path}, ${input.mode}, ${input.referrer},
              ${input.device}, ${input.visitorId}, ${input.sessionId})
    `;
    store.dbCache = null;
    return await getVisitorCount({ bypassCache: true });
  } catch (e) {
    console.error("[visit]", e);
    return recordFallbackVisit(input.visitorId);
  }
}
