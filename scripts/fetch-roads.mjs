/**
 * 함양군 주요도로 형상을 OpenStreetMap 에서 받아 소스로 굳힌다.
 *   npm run roads:fetch
 *
 * 길은 정적 자료다. 행정경계(hamyang-boundary.ts)·읍면 경계와 같은 성격이라
 * 같은 방식으로 저장소에 둔다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const b = readFileSync(join(root, "src/lib/hamyang-boundary.ts"), "utf8");
const ring = [...b.split("HAMYANG_BOUNDARY")[1].split("];")[0].matchAll(/\[(-?[\d.]+),\s*(-?[\d.]+)\]/g)].map((m) => [
  Number(m[1]),
  Number(m[2]),
]);
const inside = (lat, lng) => {
  let hit = false;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [y1, x1] = ring[i];
    const [y2, x2] = ring[(i + 1) % n];
    if (y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
};
const bb = b.match(/HAMYANG_BBOX = \{([^}]+)\}/)[1];
const num = (k) => Number(bb.match(new RegExp(k + ":\\s*(-?[\\d.]+)"))[1]);
const box = `${num("minLat")},${num("minLng")},${num("maxLat")},${num("maxLng")}`;

const QUERY = `[out:json][timeout:120];
way(${box})["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link)$"]["name"];
out geom;`;

const MIRRORS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

/** 15m 보다 촘촘한 점은 화면에서 구분되지 않는다 */
function thin(points) {
  if (points.length < 3) return points;
  const out = [points[0]];
  for (const p of points.slice(1, -1)) {
    const q = out[out.length - 1];
    if (Math.hypot((p[1] - q[1]) * 90_600, (p[0] - q[0]) * 111_000) > 15) out.push(p);
  }
  out.push(points[points.length - 1]);
  return out;
}

let elements = null;
for (const ep of MIRRORS) {
  try {
    const res = await fetch(ep, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "hamyanginside/1.0",
      },
      body: `data=${encodeURIComponent(QUERY)}`,
    });
    if (!res.ok) continue;
    const j = await res.json();
    if (j.elements?.length) {
      elements = j.elements;
      console.log(`받음: ${ep}`);
      break;
    }
  } catch {
    /* next mirror */
  }
}
if (!elements) throw new Error("Overpass 미러가 모두 응답하지 않습니다");

const ways = [];
for (const el of elements) {
  const name = el.tags?.name?.trim();
  if (!name || !el.geometry || el.geometry.length < 2) continue;
  const pts = el.geometry.map((p) => [Number(p.lat.toFixed(5)), Number(p.lon.toFixed(5))]);
  const mid = pts[Math.floor(pts.length / 2)];
  if (!inside(mid[0], mid[1]) && !pts.some(([la, ln]) => inside(la, ln))) continue;
  ways.push({
    name,
    expressway: /^(motorway|trunk)/.test(el.tags.highway ?? ""),
    path: thin(pts),
  });
}
if (ways.length === 0) throw new Error("도로를 하나도 받지 못했습니다");

const names = [...new Set(ways.map((w) => w.name))].sort();
const body = ways
  .map(
    (w) =>
      `  { name: ${JSON.stringify(w.name)}, expressway: ${w.expressway}, path: [` +
      w.path.map(([a, b2]) => `[${a},${b2}]`).join(",") +
      `] },`,
  )
  .join("\n");

writeFileSync(
  join(root, "src/lib/hamyang-roads.ts"),
  `/**
 * 함양군 주요도로 형상 — OpenStreetMap (© OpenStreetMap contributors, ODbL).
 *
 * 손으로 고치지 말 것. \`node scripts/fetch-roads.mjs\` 가 만든다.
 * ITS 소통정보에는 좌표가 없어, 도로명으로 이 형상에 속도를 입혀 그린다.
 *
 * way ${ways.length}개 · 도로명 ${names.length}개 · 좌표 ${ways.reduce((s, w) => s + w.path.length, 0)}점
 */
import type { RoadWay } from "./types";

export const HAMYANG_ROADS: RoadWay[] = [
${body}
];

/** 소통정보에서 이웃 시군 도로를 걸러내는 데 쓴다 */
export const HAMYANG_ROAD_NAMES: ReadonlySet<string> = new Set(${JSON.stringify(names)});
`,
);

console.log(
  `src/lib/hamyang-roads.ts — way ${ways.length}개 · 도로명 ${names.length}개 · ` +
    `좌표 ${ways.reduce((s, w) => s + w.path.length, 0)}점`,
);
