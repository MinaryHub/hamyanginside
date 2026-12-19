import {
  HAMYANG_PARKS,
  HAMYANG_PARKING,
  HAMYANG_TOILETS,
  HAMYANG_SECURITY_CAMS,
} from "./hamyang-facilities";
import { haversine } from "./geo";
import { HAMYANG_FACTORIES } from "./hamyang-factories";
import { industryGroup } from "./factories";
import { AGRI_KIND_LABEL, HAMYANG_AGRI_FACILITIES } from "./agriculture";
import type { FactoryItem, Place } from "./types";

/**
 * 표준데이터로 온 시설을 장소로 바꾼다.
 *
 * 지도 마커·목록·상세 카드는 이미 Place 를 다룬다. 새 자료마다 새 레이어를
 * 만드는 대신 Place 로 맞추면 그 모든 것이 그대로 동작한다.
 */
export type FacilityKind = "PARK" | "PKG" | "WC" | "SEC" | "MFG" | "AGRI";

function fmtArea(m2: number | null): string {
  if (!m2) return "";
  return m2 >= 10_000 ? `${(m2 / 10_000).toFixed(1)}만m²` : `${Math.round(m2).toLocaleString("ko-KR")}m²`;
}

/**
 * 방범 CCTV — 화면 안만 거리순으로 준다.
 */
const SEC_LIMIT = 120;

function inRect(lat: number, lng: number, rect: string | null): boolean {
  if (rect === null) return false;
  const parts = rect.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return false;
  const [minX, minY, maxX, maxY] = parts;
  return lng >= minX && lng <= maxX && lat >= minY && lat <= maxY;
}

export function facilityPlaces(
  kinds: FacilityKind[],
  center: { lat: number; lng: number },
  rect: string | null = null,
  dynamicFactories?: FactoryItem[],
): Place[] {
  const out: Place[] = [];

  if (kinds.includes("PARK")) {
    for (const [i, p] of HAMYANG_PARKS.entries()) {
      out.push({
        id: `park:${i}`,
        name: p.name,
        category: "PARK",
        categoryName: [p.kind, fmtArea(p.area)].filter(Boolean).join(" · "),
        phone: "",
        address: p.addr,
        roadAddress: p.addr,
        lat: p.lat,
        lng: p.lng,
        distance: haversine(center.lat, center.lng, p.lat, p.lng),
        url: "",
      });
    }
  }

  if (kinds.includes("PKG")) {
    for (const [i, p] of HAMYANG_PARKING.entries()) {
      const free = p.fee.includes("무료");
      const bits = [
        p.fee,
        free ? "" : p.charge,
        p.slots ? `${p.slots}면` : "",
        p.weekday === "00:00~23:59" ? "24시간" : p.weekday,
      ].filter(Boolean);
      out.push({
        id: `pkg:${i}`,
        name: p.name,
        category: "PKG",
        categoryName: bits.join(" · "),
        phone: "",
        address: p.addr,
        roadAddress: p.addr,
        lat: p.lat,
        lng: p.lng,
        distance: haversine(center.lat, center.lng, p.lat, p.lng),
        url: "",
      });
    }
  }

  if (kinds.includes("WC")) {
    for (const [i, t] of HAMYANG_TOILETS.entries()) {
      const bits = [
        t.hours,
        t.diaper ? "기저귀교환대" : "",
        t.disabled ? "장애인용" : "",
        t.bell ? "비상벨" : "",
        t.cctv ? "CCTV" : "",
      ].filter(Boolean);
      out.push({
        id: `wc:${i}`,
        name: t.name,
        category: "WC",
        categoryName: bits.join(" · "),
        phone: "",
        address: t.addr,
        roadAddress: t.addr,
        lat: t.lat,
        lng: t.lng,
        distance: haversine(center.lat, center.lng, t.lat, t.lng),
        url: "",
      });
    }
  }

  if (kinds.includes("SEC")) {
    const near = HAMYANG_SECURITY_CAMS.map((c, i) => ({ c, i }))
      .filter(({ c }) => inRect(c.lat, c.lng, rect))
      .map((x) => ({ ...x, d: haversine(center.lat, center.lng, x.c.lat, x.c.lng) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, SEC_LIMIT);
    for (const { c, i } of near) {
      out.push({
        id: `sec:${i}`,
        name: c.purpose,
        category: "SEC",
        categoryName: [c.addr, c.cams > 1 ? `카메라 ${c.cams}대` : "카메라 1대"]
          .filter(Boolean)
          .join(" · "),
        phone: "",
        address: c.addr,
        roadAddress: c.addr,
        lat: c.lat,
        lng: c.lng,
        distance: haversine(center.lat, center.lng, c.lat, c.lng),
        url: "",
      });
    }
  }

  /*
   * 등록 제조시설 — 함양군의 농공단지·산업 분포를 지도에 찍는다.
   * 정적 스냅샷이 있으면 우선 쓰고, 없으면 공공 API 로 받아 지오코딩된 자료를 쓴다.
   */
  if (kinds.includes("MFG")) {
    const factories: FactoryItem[] =
      HAMYANG_FACTORIES.length > 0 ? HAMYANG_FACTORIES : (dynamicFactories ?? []);
    for (const [i, f] of factories.entries()) {
      if (f.lat == null || f.lng == null) continue;
      if (!inRect(f.lat, f.lng, rect)) continue;
      const g = industryGroup(f.industry);
      out.push({
        id: `mfg:${i}`,
        name: f.name,
        category: "MFG",
        categoryName: [
          `${g.emoji} ${g.label}`,
          f.employees != null ? `종업원 ${f.employees}명` : "",
          f.product,
        ]
          .filter(Boolean)
          .join(" · "),
        phone: "",
        address: f.address,
        roadAddress: f.address,
        lat: f.lat,
        lng: f.lng,
        distance: haversine(center.lat, center.lng, f.lat, f.lng),
        url: "",
      });
    }
  }

  /*
   * 농업·임업 거점 시설 — 농업기술센터, 농기계임대사업소, 농협 APC, 로컬푸드·전통시장.
   */
  if (kinds.includes("AGRI")) {
    for (const f of HAMYANG_AGRI_FACILITIES) {
      out.push({
        id: `agri:${f.id}`,
        name: f.name,
        category: "AGRI",
        categoryName: `${AGRI_KIND_LABEL[f.kind]} · ${f.specialty}`,
        phone: f.phone,
        address: f.addr,
        roadAddress: f.addr,
        lat: f.lat,
        lng: f.lng,
        distance: haversine(center.lat, center.lng, f.lat, f.lng),
        url: "",
      });
    }
  }

  return out.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
}
