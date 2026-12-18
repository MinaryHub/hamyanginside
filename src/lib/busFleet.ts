import type { BusPositionsPayload } from "./types";

/**
 * 지도에 실시간 위치를 띄울 버스 노선을 고른다.
 * 한 번 올린 노선은 함양군 경계 안에 차량이 없는 것으로 확인될 때까지 유지한다.
 */

/** 한 번에 띄우는 노선 수 — 노선마다 상류를 두드린다 */
export const FLEET_MAX = 6;
/** 함양군 안에 한 대도 없던 노선에 다시 자리를 주기까지 */
export const EMPTY_RETRY_MS = 10 * 60_000;

export interface FleetRoute {
  id: string;
  name: string;
}

export interface Fleet {
  routes: FleetRoute[];
  /** 노선id → 함양군 안이 비어 있던 시각 */
  emptyAt: Record<string, number>;
}

/**
 * 함양군 정류소 도착정보에서 동적으로 노선 후보를 받아 쓰므로 정적 ID 를 강제하지 않는다.
 */
export const HAMYANG_CORE_CANDIDATES = "";

const NO_ROUTES: FleetRoute[] = [];
export const EMPTY_FLEET: Fleet = { routes: NO_ROUTES, emptyAt: {} };

export function pickFleet(
  cur: Fleet,
  /** "노선id:이름" 을 도착이 이른 순으로 이어 붙인 것 */
  candidates: string,
  /** 방금 받은 응답. 아직 없으면 null */
  answered: BusPositionsPayload[] | null,
  now = Date.now(),
): Fleet {
  if (!candidates) {
    return cur.routes.length ? { routes: NO_ROUTES, emptyAt: cur.emptyAt } : cur;
  }

  let kept = cur.routes;
  const emptyAt = { ...cur.emptyAt };
  if (answered) {
    /*
     * 응답에 있으면서 비어 있는 노선만 내보낸다. 응답에 아예 없으면 방금
     * 넣어 아직 못 받은 것이므로 판단하지 않는다 — 여기서 성급하게 빼면
     * 노선이 들어왔다 나갔다 한다.
     */
    const count = new Map(answered.map((r) => [r.routeId, r.positions.length]));
    for (const r of kept) if (count.get(r.id) === 0) emptyAt[r.id] = now;
    kept = kept.filter((r) => count.get(r.id) !== 0);
  }

  const rested = now - EMPTY_RETRY_MS;
  const next = [...kept];
  for (const item of candidates.split(",")) {
    if (next.length >= FLEET_MAX) break;
    const i = item.indexOf(":");
    const id = item.slice(0, i);
    if (next.some((r) => r.id === id)) continue;
    // 방금 비어 있던 노선은 잠시 쉬게 둔다. 안 그러면 막차가 끊긴 시간에
    // 빈 노선만 16초마다 갈아끼우게 된다
    if ((emptyAt[id] ?? 0) > rested) continue;
    next.push({ id, name: item.slice(i + 1) });
  }

  // 바뀌지 않았으면 받은 배열을 그대로 돌려준다 — 조회 주소가 흔들리지
  // 않게 하려면 같음이 곧 같은 값이어야 한다
  const same =
    next.length === cur.routes.length && next.every((r, i) => r.id === cur.routes[i].id);
  return { routes: same ? cur.routes : next, emptyAt };
}
