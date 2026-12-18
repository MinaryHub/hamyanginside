/**
 * 함양군 생활편의 시설을 공공데이터에서 받아 소스로 굳힌다.
 *   npm run facilities:fetch
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = readFileSync(join(root, ".env.local"), "utf8");
const pick = (k) => env.match(new RegExp(`^${k}="?([^"\\n]+)`, "m"))?.[1];
const DATA_KEY = pick("KMA_SERVICE_KEY");
const KAKAO_KEY = pick("KAKAO_REST_KEY");
if (!DATA_KEY) throw new Error("KMA_SERVICE_KEY 가 없습니다");

/* 경계 안인지 판정 — 주소 문자열만 믿으면 이웃 시군이 섞인다 */
const b = readFileSync(join(root, "src/lib/hamyang-boundary.ts"), "utf8");
const ring = [...b.split("HAMYANG_BOUNDARY")[1].split("];")[0]
  .matchAll(/\[(-?[\d.]+), (-?[\d.]+)\]/g)].map((m) => [Number(m[1]), Number(m[2])]);
const inside = (lat, lng) => {
  let hit = false;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [y1, x1] = ring[i];
    const [y2, x2] = ring[(i + 1) % n];
    if (y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
};

const PAGE = 1000;

/** 표준데이터 한 종류를 끝까지 받아 함양 것만 남긴다 */
async function collect(service, label) {
  const out = [];
  let total = Infinity;
  for (let page = 1; (page - 1) * PAGE < total; page++) {
    const url =
      `https://api.data.go.kr/openapi/${service}` +
      `?serviceKey=${DATA_KEY}&pageNo=${page}&numOfRows=${PAGE}&type=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${label} HTTP ${res.status}`);
    const body = (await res.json()).body;
    total = Number(body.totalCount);
    const items = body.items?.item ?? [];
    if (items.length === 0) break;
    for (const it of items) {
      const lat = Number(it.latitude);
      const lng = Number(it.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      if (!inside(lat, lng)) continue;
      out.push({ ...it, latitude: lat, longitude: lng });
    }
    process.stdout.write(`\r  ${label} ${Math.min(page * PAGE, total)}/${total} → 함양 ${out.length}건`);
  }
  console.log();
  return out;
}

/** 도로명주소 → 좌표 (카카오) */
async function geocode(addr) {
  if (!KAKAO_KEY || !addr) return null;
  const res = await fetch(
    `https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(addr)}`,
    { headers: { Authorization: `KakaoAK ${KAKAO_KEY}` } },
  );
  if (!res.ok) return null;
  const d = (await res.json()).documents?.[0];
  return d ? { lat: Number(d.y), lng: Number(d.x) } : null;
}

/** 화장실 CSV — 좌표가 없어 주소를 변환한다 */
async function toilets() {
  const candidates = [
    join(root, "data/공중화장실정보_경남함양군.csv"),
    "/Users/smic/Downloads/공중화장실정보_경남함양군.csv",
  ];
  const file = candidates.find((f) => existsSync(f));
  if (!file) {
    console.log("  화장실 CSV 를 찾지 못했습니다 — 건너뜁니다");
    return [];
  }
  const text = new TextDecoder("euc-kr").decode(readFileSync(file));
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const head = splitCsv(lines[0]);
  const col = (n) => head.indexOf(n);

  const out = [];
  for (const line of lines.slice(1)) {
    const c = splitCsv(line);
    const name = c[col("화장실명")]?.trim();
    const addr = c[col("소재지도로명주소")]?.trim() || c[col("소재지지번주소")]?.trim();
    if (!name || !addr) continue;
    const pos = await geocode(addr);
    if (!pos || !inside(pos.lat, pos.lng)) continue;
    out.push({
      name,
      addr,
      lat: Number(pos.lat.toFixed(6)),
      lng: Number(pos.lng.toFixed(6)),
      hours: readableHours(c[col("개방시간")], c[col("개방시간상세")]),
      diaper: /Y|있/.test(c[col("기저귀교환대유무")] ?? ""),
      bell: /Y|있/.test(c[col("비상벨설치여부")] ?? ""),
      cctv: /Y|있/.test(c[col("화장실입구CCTV설치유무")] ?? ""),
      disabled:
        Number(c[col("남성용-장애인용대변기수")] || 0) +
          Number(c[col("여성용-장애인용대변기수")] || 0) >
        0,
    });
    process.stdout.write(`\r  화장실 ${out.length}건`);
  }
  console.log();
  return out;
}

function readableHours(kind, detail) {
  const k = (kind ?? "").trim();
  const d = (detail ?? "").trim();
  if (k === "상시") return d && d !== "상시" ? `상시 개방 · ${d}` : "상시 개방";
  if (k === "정시") return d ? `개방시간 · ${d}` : "정해진 시간에만 개방";
  return d || "";
}

async function securityCams() {
  const candidates = [
    join(root, "data/전국CCTV정보_경남함양군.csv"),
    "/Users/smic/Downloads/전국CCTV정보_경남함양군.csv",
  ];
  const file = candidates.find((f) => existsSync(f));
  if (!file) {
    console.log("  CCTV CSV 를 찾지 못했습니다 — 건너뜁니다");
    return [];
  }
  const text = new TextDecoder("euc-kr").decode(readFileSync(file));
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const head = splitCsv(lines[0]);
  const col = (n) => head.indexOf(n);

  const out = [];
  for (const line of lines.slice(1)) {
    const c = splitCsv(line);
    const lat = Number(c[col("WGS84위도")]);
    const lng = Number(c[col("WGS84경도")]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (!inside(lat, lng)) continue;
    const road = (c[col("소재지도로명주소")] ?? "").trim();
    const jibun = (c[col("소재지지번주소")] ?? "").trim();
    out.push({
      purpose: (c[col("설치목적구분")] ?? "").trim() || "CCTV",
      addr: road.length > "경상남도 함양군".length ? road : jibun,
      cams: Number(c[col("카메라대수")]) || 1,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    });
  }
  return out;
}

function splitCsv(line) {
  const out = [];
  let cur = "";
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === "," && !q) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

const parks = await collect("tn_pubr_public_cty_park_info_api", "도시공원");
const lots = await collect("tn_pubr_prkplce_info_api", "주차장");
const wcs = await toilets();
const cams = await securityCams();

const j = (v) => JSON.stringify(v ?? "");
const num = (v) => Number(Number(v).toFixed(6));

writeFileSync(
  join(root, "src/lib/hamyang-facilities.ts"),
  `/**
 * 함양군 생활편의 시설 — 행정안전부 표준데이터.
 *
 * 손으로 고치지 말 것. \`npm run facilities:fetch\` 가 만든다.
 *
 * 공원 ${parks.length}곳 · 주차장 ${lots.length}곳 · 공중화장실 ${wcs.length}곳
 * 방범·단속 CCTV ${cams.length}곳 (카메라 ${cams.reduce((s, c) => s + c.cams, 0)}대)
 */

export interface Park {
  name: string;
  kind: string;
  addr: string;
  /** 면적 m² */
  area: number | null;
  lat: number;
  lng: number;
}

export interface ParkingLot {
  name: string;
  kind: string;
  addr: string;
  /** 주차 구획 수 */
  slots: number | null;
  /** 유료 / 무료 */
  fee: string;
  /** 평일 운영시간 "09:00~18:00" — 비어 있으면 정보 없음 */
  weekday: string;
  charge: string;
  lat: number;
  lng: number;
}

export interface SecurityCam {
  /** 생활방범 · 교통단속 · 쓰레기단속 … */
  purpose: string;
  addr: string;
  /** 이 지점의 카메라 대수 */
  cams: number;
  lat: number;
  lng: number;
}

export interface PublicToilet {
  name: string;
  addr: string;
  hours: string;
  diaper: boolean;
  bell: boolean;
  cctv: boolean;
  disabled: boolean;
  lat: number;
  lng: number;
}

export const HAMYANG_PARKS: Park[] = [
${parks
  .map(
    (p) =>
      `  { name: ${j(p.parkNm)}, kind: ${j(p.parkSe)}, addr: ${j(p.rdnmadr || p.lnmadr)}, ` +
      `area: ${Number(p.parkAr) || null}, lat: ${num(p.latitude)}, lng: ${num(p.longitude)} },`,
  )
  .join("\n")}
];

export const HAMYANG_PARKING: ParkingLot[] = [
${lots
  .map((p) => {
    const wd =
      p.weekdayOperOpenHhmm && p.weekdayOperColseHhmm
        ? `${p.weekdayOperOpenHhmm}~${p.weekdayOperColseHhmm}`
        : "";
    return (
      `  { name: ${j(p.prkplceNm)}, kind: ${j(p.prkplceSe)}, addr: ${j(p.rdnmadr || p.lnmadr)}, ` +
      `slots: ${Number(p.prkcmprt) || null}, fee: ${j(p.parkingchrgeInfo)}, weekday: ${j(wd)}, ` +
      `charge: ${j(p.basicCharge ? `${p.basicTime}분 ${p.basicCharge}원` : "")}, ` +
      `lat: ${num(p.latitude)}, lng: ${num(p.longitude)} },`
    );
  })
  .join("\n")}
];

export const HAMYANG_SECURITY_CAMS: SecurityCam[] = [
${cams
  .map(
    (c) =>
      `  { purpose: ${j(c.purpose)}, addr: ${j(c.addr)}, cams: ${c.cams}, ` +
      `lat: ${c.lat}, lng: ${c.lng} },`,
  )
  .join("\n")}
];

export const HAMYANG_TOILETS: PublicToilet[] = [
${wcs
  .map(
    (t) =>
      `  { name: ${j(t.name)}, addr: ${j(t.addr)}, hours: ${j(t.hours)}, ` +
      `diaper: ${t.diaper}, bell: ${t.bell}, cctv: ${t.cctv}, disabled: ${t.disabled}, ` +
      `lat: ${t.lat}, lng: ${t.lng} },`,
  )
  .join("\n")}
];
`,
);
console.log(`\nsrc/lib/hamyang-facilities.ts — 공원 ${parks.length} · 주차장 ${lots.length} · 화장실 ${wcs.length} · CCTV ${cams.length}`);
