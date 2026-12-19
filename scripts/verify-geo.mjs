/**
 * 행정경계 대비 좌표 검증.
 *   node scripts/verify-geo.mjs
 *
 * hamyang.ts 의 읍·면·랜드마크가 실제 함양군 경계 안에 있는지,
 * 인접 시군청이 바깥으로 판정되는지 확인한다.
 * 좌표를 손으로 추가할 때 경계 밖 좌표가 섞이는 것을 막는 용도다.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** TS 소스에서 좌표 배열만 뽑아낸다 (빌드 없이 실행하기 위함) */
function parseBoundary() {
  const src = readFileSync(join(root, "src/lib/hamyang-boundary.ts"), "utf8");
  const body = src.split("HAMYANG_BOUNDARY")[1].split("];")[0];
  return [...body.matchAll(/\[(-?[\d.]+), (-?[\d.]+)\]/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);
}

function parsePoints(file, exportName) {
  const src = readFileSync(join(root, file), "utf8");
  const body = src.split(`export const ${exportName}`)[1].split("];")[0];
  return [...body.matchAll(/\{[\s\S]*?\}/g)]
    .map((m) => {
      const name = m[0].match(/name:\s*"([^"]+)"/)?.[1];
      const lat = m[0].match(/lat:\s*(-?[\d.]+)/)?.[1];
      const lng = m[0].match(/lng:\s*(-?[\d.]+)/)?.[1];
      return name && lat && lng ? { name, lat: Number(lat), lng: Number(lng) } : null;
    })
    .filter(Boolean);
}

function parseDongRings() {
  const src = readFileSync(join(root, "src/lib/dong-boundaries.ts"), "utf8");
  const body = src.split("DONG_BOUNDARIES")[1];
  const rings = {};
  for (const m of body.matchAll(/"([^"]+)":\s*\[((?:\[[-\d.,]+\],?)+)\]/g)) {
    rings[m[1]] = [...m[2].matchAll(/\[(-?[\d.]+),(-?[\d.]+)\]/g)].map((p) => [
      Number(p[1]),
      Number(p[2]),
    ]);
  }
  return rings;
}

/** 폴리곤 무게중심 — population.ts 와 같은 방식이어야 한다 */
function centroid(ring) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < ring.length; i++) {
    const [y1, x1] = ring[i];
    const [y2, x2] = ring[(i + 1) % ring.length];
    const cross = x1 * y2 - x2 * y1;
    a += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }
  a *= 0.5;
  return { lat: cy / (6 * a), lng: cx / (6 * a) };
}

function inside(lat, lng, poly) {
  let c = false;
  for (let i = 0, n = poly.length; i < n; i++) {
    const [y1, x1] = poly[i];
    const [y2, x2] = poly[(i + 1) % n];
    if (y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) c = !c;
  }
  return c;
}

const ring = parseBoundary();
const OUTSIDE = [
  { name: "거창군청", lat: 35.6867, lng: 127.9095 },
  { name: "산청군청", lat: 35.4156, lng: 127.8735 },
  { name: "남원시청", lat: 35.4164, lng: 127.3904 },
  { name: "장수군청", lat: 35.6473, lng: 127.5214 },
];

let failed = 0;
const check = (label, ok, detail) => {
  if (!ok) failed++;
  console.log(`  ${ok ? "✓" : "✗"} ${label}${detail ? `  ${detail}` : ""}`);
};

console.log(`경계 꼭짓점 ${ring.length}개\n`);
console.log("경계 내부여야 하는 좌표");
const dongRings = parseDongRings();
const dongPoints = Object.entries(dongRings).map(([name, r]) => ({
  name,
  ...centroid(r),
}));
const points = [...dongPoints, ...parsePoints("src/lib/hamyang.ts", "LANDMARKS")];
for (const p of points) {
  check(p.name, inside(p.lat, p.lng, ring), `${p.lat}, ${p.lng}`);
}
console.log("\n경계 외부여야 하는 좌표");
for (const p of OUTSIDE) check(p.name, !inside(p.lat, p.lng, ring));

// 읍·면 경계 — 대표점이 자기 읍·면 안에 있고 다른 읍·면에는 없어야 한다
console.log("\n읍·면 경계");
{
  const names = Object.keys(dongRings);
  check(`경계 11개`, names.length === 11, `${names.length}개`);

  for (const d of dongPoints) {
    const own = dongRings[d.name];
    const inOwn = inside(d.lat, d.lng, own);
    const alsoIn = names.filter((n) => n !== d.name && inside(d.lat, d.lng, dongRings[n]));
    check(
      `${d.name} (${own.length}점)`,
      inOwn && alsoIn.length === 0,
      inOwn ? (alsoIn.length ? `다른 읍·면에도 포함: ${alsoIn.join(",")}` : "") : "자기 읍·면 밖",
    );
  }

  const outsideCity = dongPoints.filter((d) => !inside(d.lat, d.lng, ring));
  check(
    `대표점 전부 군 경계 내부`,
    outsideCity.length === 0,
    outsideCity.map((d) => d.name).join(",") || "",
  );

  const popNames = [
    ...readFileSync(join(root, "src/lib/population.ts"), "utf8").matchAll(
      /name:\s*"([^"]+)"/g,
    ),
  ].map((m) => m[1]);
  const missing = popNames.filter((n) => !names.includes(n));
  check(`인구 데이터의 읍·면 이름과 경계 키 일치`, missing.length === 0, missing.join(","));
}

// 인구 데이터 정합성
console.log("\n인구 데이터");
{
  const src = readFileSync(join(root, "src/lib/population.ts"), "utf8");
  const body = src.split("const RAW")[1].split("];")[0];
  const pops = [...body.matchAll(/population:\s*([\d_]+)/g)].map((m) =>
    Number(m[1].replace(/_/g, "")),
  );
  const areas = [...body.matchAll(/area:\s*([\d.]+)/g)].map((m) => Number(m[1]));
  const total = pops.reduce((a, b) => a + b, 0);
  const areaSum = areas.reduce((a, b) => a + b, 0);

  check(`읍·면 11개`, pops.length === 11, `${pops.length}개`);
  check(`인구 전부 양수`, pops.every((p) => p > 0));
  check(
    `합계 ${total.toLocaleString("ko-KR")}명 (3만~4.5만 범위)`,
    total > 30_000 && total < 45_000,
  );
  check(
    `면적 합 ${areaSum.toFixed(2)}km² ≈ 공식 724.88km²`,
    Math.abs(areaSum - 724.88) < 2.0,
  );
}

// 농업 거점 시설 좌표 검증
console.log("\n농업 거점 시설");
{
  const src = readFileSync(join(root, "src/lib/agriculture.ts"), "utf8");
  const body = src.split("export const HAMYANG_AGRI_FACILITIES")[1].split("];")[0];
  const agri = [...body.matchAll(/\{[\s\S]*?\}/g)]
    .map((m) => {
      const name = m[0].match(/name:\s*"([^"]+)"/)?.[1];
      const dong = m[0].match(/dong:\s*"([^"]+)"/)?.[1];
      const lat = m[0].match(/lat:\s*(-?[\d.]+)/)?.[1];
      const lng = m[0].match(/lng:\s*(-?[\d.]+)/)?.[1];
      return name && dong && lat && lng ? { name, dong, lat: Number(lat), lng: Number(lng) } : null;
    })
    .filter(Boolean);

  check(`시설 수 ${agri.length}개`, agri.length >= 10, `${agri.length}개`);
  for (const f of agri) {
    const inCounty = inside(f.lat, f.lng, ring);
    const dongPoly = dongRings[f.dong];
    const inDong = dongPoly ? inside(f.lat, f.lng, dongPoly) : false;
    check(
      `${f.name} (${f.dong})`,
      inCounty && inDong,
      inCounty ? (inDong ? "" : `${f.dong} 경계 밖`) : "함양군 경계 밖",
    );
  }
}

function checkExportedDongPoints(title, file, exportName) {
  console.log(`\n${title}`);
  const src = readFileSync(join(root, file), "utf8");
  const body = src.split(`export const ${exportName}`)[1].split("];")[0];
  const rows = [...body.matchAll(/\{[\s\S]*?\}/g)]
    .map((m) => {
      const name = m[0].match(/name:\s*"([^"]+)"/)?.[1];
      const dong = m[0].match(/dong:\s*"([^"]+)"/)?.[1];
      const lat = m[0].match(/lat:\s*(-?[\d.]+)/)?.[1];
      const lng = m[0].match(/lng:\s*(-?[\d.]+)/)?.[1];
      return name && dong && lat && lng ? { name, dong, lat: Number(lat), lng: Number(lng) } : null;
    })
    .filter(Boolean);
  check(`${title} ${rows.length}개`, rows.length > 0, `${rows.length}개`);
  for (const r of rows) {
    const inCounty = inside(r.lat, r.lng, ring);
    const dongPoly = dongRings[r.dong];
    const inDong = dongPoly ? inside(r.lat, r.lng, dongPoly) : false;
    check(
      `${r.name} (${r.dong})`,
      inCounty && inDong,
      inCounty ? (inDong ? "" : `${r.dong} 경계 밖`) : "함양군 경계 밖",
    );
  }
}

checkExportedDongPoints("산간 고개", "src/lib/mountainSafety.ts", "HAMYANG_MOUNTAIN_PASSES");
checkExportedDongPoints("5일장", "src/lib/mountainSafety.ts", "HAMYANG_5DAY_MARKETS");
checkExportedDongPoints("보건소·보건지소", "src/lib/ruralLife.ts", "HAMYANG_HEALTH_CENTERS");
checkExportedDongPoints("면 단위 필수생활", "src/lib/ruralLife.ts", "HAMYANG_RURAL_ESSENTIALS");
checkExportedDongPoints("함양 8경·선비문화", "src/lib/tourism.ts", "HAMYANG_HERITAGE_SPOTS");

console.log("\n3D 트레일 경유지");
{
  const src = readFileSync(join(root, "src/lib/tourism.ts"), "utf8");
  const body = src.split("export const HAMYANG_TRAILS")[1].split("export const CHILSEON")[0];
  const wps = [...body.matchAll(/name:\s*"([^"]+)",\s*lat:\s*(-?[\d.]+),\s*lng:\s*(-?[\d.]+)/g)].map(
    (m) => ({ name: m[1], lat: Number(m[2]), lng: Number(m[3]) }),
  );
  check(`경유지 ${wps.length}개`, wps.length >= 10, `${wps.length}개`);
  for (const wp of wps) {
    check(`${wp.name}`, inside(wp.lat, wp.lng, ring), `${wp.lat}, ${wp.lng}`);
  }
}

console.log("\n명산·계곡 풍광 라벨");
{
  const src = readFileSync(join(root, "src/lib/scenery.ts"), "utf8");
  const body = src.split("export const HAMYANG_SCENIC_PEAKS")[1].split("];")[0];
  const peaks = [...body.matchAll(/name:\s*"([^"]+)",\s*eleM:\s*\d+,\s*lat:\s*(-?[\d.]+),\s*lng:\s*(-?[\d.]+)/g)].map(
    (m) => ({ name: m[1], lat: Number(m[2]), lng: Number(m[3]) }),
  );
  check(`명산·계곡 ${peaks.length}개`, peaks.length >= 9, `${peaks.length}개`);
  for (const pk of peaks) {
    check(`${pk.name}`, inside(pk.lat, pk.lng, ring), `${pk.lat}, ${pk.lng}`);
  }
}

console.log(failed === 0 ? "\n전부 통과" : `\n${failed}건 실패`);
process.exit(failed === 0 ? 0 : 1);
