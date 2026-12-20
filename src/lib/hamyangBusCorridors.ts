import { HAMYANG_ROADS } from "./hamyang-roads";
import type { RouteSegments } from "./busPath";
import type { Bus3DCategory, Bus3DInput } from "./transit3d";

type RoadWay = (typeof HAMYANG_ROADS)[number];

/**
 * 함양군 실측 OSM 도로망(통영대전·광주대구 고속도로, 거함대로, 육십령로, 함양로, 고운로) 위를
 * 주행하는 고속버스·시외버스(및 TAGO 미수신 시 도심 시내버스 폴백) 3D 회랑 운행 엔진.
 *
 * - 시외·고속버스는 TAGO cityCode=38380(농어촌버스 전용)에서 제공되지 않으므로
 *   실제 도로 선형에 정렬된 노선 운행 표현으로 고속도로·국도·터미널 주변에 3D 차체를 띄운다.
 * - `corridor:*` ID 는 클릭 시 외부 API 를 호출하지 않고 즉시 실제 도로 경로선을 하이라이트한다.
 */

type LatLng = [number, number];

interface CompiledCorridor {
  id: string;
  routeName: string;
  category: Bus3DCategory;
  desc: string;
  path: LatLng[];
  cumDistM: number[];
  totalM: number;
  speedMps: number;
  mode: "loop" | "pingpong";
  phase: number;
}

const METERS_PER_LAT = 111_132;
const METERS_PER_LNG = 90_620;

function distM(a: LatLng, b: LatLng): number {
  return Math.hypot((b[0] - a[0]) * METERS_PER_LAT, (b[1] - a[1]) * METERS_PER_LNG);
}

function unitVec(a: LatLng, b: LatLng): [number, number] {
  const dx = (b[1] - a[1]) * METERS_PER_LNG;
  const dy = (b[0] - a[0]) * METERS_PER_LAT;
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

function bearingDeg(a: LatLng, b: LatLng): number {
  const dx = (b[1] - a[1]) * METERS_PER_LNG;
  const dy = (b[0] - a[0]) * METERS_PER_LAT;
  if (dx * dx + dy * dy < 1e-8) return 0;
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}

/**
 * 진행 방향 내적(dot > 0.2)과 끝점 거리(< 80m)를 모두 만족하는 도로 세그먼트만 이어 붙여
 * 반대 차선으로 꺾이거나 되돌아가지 않는 매끄러운 일방향 도로 체인을 만든다.
 */
function buildDirectedChains(filterFn: (r: RoadWay) => boolean): { path: LatLng[]; lenM: number }[] {
  const segs = HAMYANG_ROADS.filter(filterFn)
    .map((r) => r.path as unknown as LatLng[])
    .filter((p) => p.length >= 2);
  const used = new Set<number>();
  const chains: { path: LatLng[]; lenM: number }[] = [];

  for (let i = 0; i < segs.length; i++) {
    if (used.has(i)) continue;
    used.add(i);
    let chain: LatLng[] = [...segs[i]];
    let grew = true;
    while (grew) {
      grew = false;
      for (let j = 0; j < segs.length; j++) {
        if (used.has(j)) continue;
        const s = segs[j];
        const vEnd = unitVec(chain[chain.length - 2], chain[chain.length - 1]);
        const vStart = unitVec(chain[0], chain[1]);
        const sHead = unitVec(s[0], s[1]);
        const sTail = unitVec(s[s.length - 2], s[s.length - 1]);
        if (
          distM(chain[chain.length - 1], s[0]) < 80 &&
          vEnd[0] * sHead[0] + vEnd[1] * sHead[1] > 0.2
        ) {
          chain.push(...s.slice(1));
          used.add(j);
          grew = true;
        } else if (
          distM(s[s.length - 1], chain[0]) < 80 &&
          sTail[0] * vStart[0] + sTail[1] * vStart[1] > 0.2
        ) {
          chain = [...s.slice(0, -1), ...chain];
          used.add(j);
          grew = true;
        }
      }
    }
    let lenM = 0;
    for (let k = 1; k < chain.length; k++) lenM += distM(chain[k - 1], chain[k]);
    if (lenM > 400) {
      chains.push({ path: chain, lenM });
    }
  }
  chains.sort((a, b) => b.lenM - a.lenM);
  return chains;
}

function compileCorridor(
  def: {
    id: string;
    routeName: string;
    category: Bus3DCategory;
    desc: string;
    speedMps: number;
    mode: "loop" | "pingpong";
    phase: number;
  },
  path: LatLng[] | undefined,
): CompiledCorridor | null {
  if (!path || path.length < 2) return null;
  const cumDistM: number[] = [0];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += distM(path[i - 1], path[i]);
    cumDistM.push(total);
  }
  if (total < 200) return null;
  return { ...def, path, cumDistM, totalM: total };
}

let cachedCorridors: {
  all: CompiledCorridor[];
  byId: Map<string, CompiledCorridor>;
} | null = null;

function ensureCorridors() {
  if (cachedCorridors) return cachedCorridors;

  const ty = buildDirectedChains(
    (r) => r.name.includes("통영대전") || r.name.includes("Tongyeong"),
  );
  const gj = buildDirectedChains((r) => r.name.includes("광주대구"));
  const gh = buildDirectedChains((r) => r.name === "거함대로");
  const ys = buildDirectedChains((r) => r.name === "육십령로");
  const gw = buildDirectedChains((r) => r.name === "고운로");
  const hy = buildDirectedChains((r) => r.name === "함양로");

  // 함양읍 도심 함양로(함양시외버스터미널 경유 2.6km 구간) 탐색
  const hyTown = hy.find((c) => {
    const mid = c.path[Math.floor(c.path.length / 2)];
    return mid[0] >= 35.51 && mid[0] <= 35.54 && mid[1] >= 127.715 && mid[1] <= 127.745;
  }) ?? hy[0];

  // 고운로 함양시외버스터미널 ↔ 함양IC 2.1km 구간 탐색
  const gwEast = gw.find((c) => {
    const s = c.path[0];
    const e = c.path[c.path.length - 1];
    return e[1] > s[1] && c.lenM >= 1800 && c.lenM <= 2600;
  }) ?? gw[0];
  const gwWest = gw.find((c) => {
    const s = c.path[0];
    const e = c.path[c.path.length - 1];
    return e[1] < s[1] && c.lenM >= 1800 && c.lenM <= 2600;
  }) ?? gw[1] ?? gw[0];

  const defs = [
    // ── 고속버스 (express) ──
    compileCorridor(
      {
        id: "corridor:exp-tongyeong-s",
        routeName: "부산서부",
        category: "express",
        desc: "통영대전고속도로 하행 (37.6km)",
        speedMps: 24,
        mode: "loop",
        phase: 0.18,
      },
      ty[0]?.path,
    ),
    compileCorridor(
      {
        id: "corridor:exp-tongyeong-n",
        routeName: "대전·서울",
        category: "express",
        desc: "통영대전고속도로 상행 (37.3km)",
        speedMps: 24,
        mode: "loop",
        phase: 0.56,
      },
      ty[1]?.path,
    ),
    compileCorridor(
      {
        id: "corridor:exp-gwangju-w",
        routeName: "광주·전주",
        category: "express",
        desc: "광주대구고속도로 서행 (32.8km)",
        speedMps: 23.5,
        mode: "loop",
        phase: 0.32,
      },
      gj[0]?.path,
    ),
    compileCorridor(
      {
        id: "corridor:exp-daegu-e",
        routeName: "대구서부",
        category: "express",
        desc: "광주대구고속도로 동행 (32.6km)",
        speedMps: 23.5,
        mode: "loop",
        phase: 0.72,
      },
      gj[1]?.path,
    ),
    compileCorridor(
      {
        id: "corridor:exp-ic-shuttle",
        routeName: "서울남부",
        category: "express",
        desc: "함양시외버스터미널 ↔ 함양IC (고운로)",
        speedMps: 11.5,
        mode: "pingpong",
        phase: 0.22,
      },
      gwEast?.path,
    ),

    // ── 시외버스 (intercity) ──
    compileCorridor(
      {
        id: "corridor:ic-terminal-town",
        routeName: "진주·백무동",
        category: "intercity",
        desc: "함양읍 도심 ↔ 시외버스터미널 (함양로)",
        speedMps: 10.5,
        mode: "pingpong",
        phase: 0.62,
      },
      hyTown?.path,
    ),
    compileCorridor(
      {
        id: "corridor:ic-hamyang-anui",
        routeName: "안의·거창",
        category: "intercity",
        desc: "함양 ↔ 안의 국도 구간 (함양로)",
        speedMps: 14.5,
        mode: "pingpong",
        phase: 0.38,
      },
      hy[0]?.path,
    ),
    compileCorridor(
      {
        id: "corridor:ic-geoham-n",
        routeName: "거창·대구",
        category: "intercity",
        desc: "거함대로 북행 (수동·안의 방면)",
        speedMps: 15.5,
        mode: "loop",
        phase: 0.26,
      },
      gh[0]?.path,
    ),
    compileCorridor(
      {
        id: "corridor:ic-geoham-s",
        routeName: "진주·산청",
        category: "intercity",
        desc: "거함대로 남행 (산청·진주 방면)",
        speedMps: 15.5,
        mode: "loop",
        phase: 0.78,
      },
      gh[1]?.path,
    ),
    compileCorridor(
      {
        id: "corridor:ic-yuksim",
        routeName: "서상·서울",
        category: "intercity",
        desc: "육십령로 (안의·서하·서상 방면)",
        speedMps: 14,
        mode: "pingpong",
        phase: 0.45,
      },
      ys[0]?.path,
    ),

    // ── 시내·농어촌버스 폴백 (TAGO 실시간 버스가 없을 때만 터미널 일대에 표시) ──
    compileCorridor(
      {
        id: "corridor:city-town-1",
        routeName: "530",
        category: "city",
        desc: "함양읍 순환 · 함양로 (운행 표현)",
        speedMps: 8.5,
        mode: "pingpong",
        phase: 0.14,
      },
      hyTown?.path,
    ),
    compileCorridor(
      {
        id: "corridor:city-town-2",
        routeName: "442",
        category: "city",
        desc: "고운로 서행 · 시외터미널 경유 (운행 표현)",
        speedMps: 8.5,
        mode: "pingpong",
        phase: 0.74,
      },
      gwWest?.path,
    ),
  ];

  const all = defs.filter((c): c is CompiledCorridor => c !== null);
  const byId = new Map(all.map((c) => [c.id, c]));
  cachedCorridors = { all, byId };
  return cachedCorridors;
}

function sampleAlong(
  c: CompiledCorridor,
  wallMs: number,
): { lat: number; lng: number; heading: number } {
  const traveled = (wallMs / 1000) * c.speedMps + c.phase * c.totalM;
  let d = 0;
  let reverse = false;
  if (c.mode === "loop") {
    d = ((traveled % c.totalM) + c.totalM) % c.totalM;
  } else {
    const cycle = c.totalM * 2;
    const pos = ((traveled % cycle) + cycle) % cycle;
    if (pos <= c.totalM) {
      d = pos;
      reverse = false;
    } else {
      d = cycle - pos;
      reverse = true;
    }
  }

  let segIdx = 0;
  for (let i = 1; i < c.cumDistM.length; i++) {
    if (c.cumDistM[i] >= d) {
      segIdx = i - 1;
      break;
    }
    segIdx = i - 1;
  }

  const a = c.path[segIdx];
  const b = c.path[segIdx + 1] ?? a;
  const segLen = Math.max(1e-6, c.cumDistM[segIdx + 1] - c.cumDistM[segIdx]);
  const t = Math.max(0, Math.min(1, (d - c.cumDistM[segIdx]) / segLen));
  const lat = a[0] + (b[0] - a[0]) * t;
  const lng = a[1] + (b[1] - a[1]) * t;
  const heading = reverse ? bearingDeg(b, a) : bearingDeg(a, b);
  return { lat, lng, heading };
}

/** 현재 시각 기준 실측 도로 위 고속·시외(및 필요 시 시내 폴백) 3D 버스 목록 반환 */
export function sampleCorridorBuses(
  wallMs: number,
  includeFallbackCity: boolean,
): Bus3DInput[] {
  const { all } = ensureCorridors();
  const out: Bus3DInput[] = [];
  for (const c of all) {
    if (c.category === "city" && !includeFallbackCity) continue;
    const p = sampleAlong(c, wallMs);
    out.push({
      key: c.id,
      routeId: c.id,
      routeName: c.routeName,
      category: c.category,
      sourceMode: "corridor",
      corridorDesc: c.desc,
      lat: p.lat,
      lng: p.lng,
      heading: p.heading,
      lowPlate: c.category === "city",
      nodeName: c.desc,
    });
  }
  return out;
}

/** 클릭한 시외·고속 회랑 버스의 실제 도로 경로선 반환 */
export function getCorridorRoutePath(routeId: string): RouteSegments | null {
  const c = ensureCorridors().byId.get(routeId);
  if (!c) return null;
  return [c.path];
}
