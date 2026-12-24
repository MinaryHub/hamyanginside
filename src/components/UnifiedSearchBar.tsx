"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import Icon, { type IconName } from "@/components/Icon";
import Logo from "@/components/Logo";
import { swrFetcher } from "@/lib/fetcher";
import { formatDistance } from "@/lib/format";
import { useDebounced } from "@/lib/useDebounced";
import { LANDMARKS } from "@/lib/hamyang";
import type { LandmarkItem } from "@/components/KakaoMap";
import { DONG_BBOX } from "@/lib/dong-boundaries";
import { CAMERA_PRESETS, type CameraPreset } from "@/lib/map3d";
import { HAMYANG_BUS_ROUTES } from "@/lib/hamyangTransitData";
import { AGRI_KIND_LABEL, HAMYANG_AGRI_FACILITIES } from "@/lib/agriculture";
import { HAMYANG_MOUNTAIN_PASSES } from "@/lib/mountainSafety";
import { HAMYANG_HEALTH_CENTERS, HAMYANG_RURAL_ESSENTIALS, RURAL_ESSENTIAL_LABEL } from "@/lib/ruralLife";
import { HAMYANG_HERITAGE_SPOTS, HERITAGE_KIND_LABEL } from "@/lib/tourism";
import { FUTURE_VISION_HUBS, VISION_STAGE_META } from "@/lib/futureVision";
import { OREUGO_15_PEAKS } from "@/lib/scenery";
import { pushRecent } from "@/components/SearchOverlay";
import type { Cctv } from "@/lib/cctvTypes";
import type {
  ApiEnvelope,
  BusPositionsPayload,
  BusStop,
  EmergencyRoom,
  EvStation,
  LibraryItem,
  MedicalPlace,
  Place,
  SearchPayload,
  ShelterItem,
} from "@/lib/types";

const RECENT_KEY = "hamyang.recent";
const RECENT_MAX = 4;

function readRecent(): Place[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as Place[]).slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
}

type SearchCategory = "all" | "bus" | "stop" | "cctv" | "medical" | "ev" | "place";

const SEARCH_CAT_LABEL: Record<SearchCategory, string> = {
  all: "전체",
  bus: "버스",
  stop: "정류소",
  cctv: "CCTV",
  medical: "의료",
  ev: "충전",
  place: "장소",
};

type UnifiedHit =
  | {
      kind: "busRoute";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      routeId: string;
      routeName: string;
    }
  | {
      kind: "stop";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      stop: BusStop;
    }
  | {
      kind: "cctv";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      cctv: Cctv;
    }
  | {
      kind: "medical";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      place: MedicalPlace;
    }
  | {
      kind: "emergency";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      room: EmergencyRoom;
    }
  | {
      kind: "ev";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      station: EvStation;
    }
  | {
      kind: "library";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      icon: IconName;
      library: LibraryItem;
    }
  | {
      kind: "shelter";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      icon: IconName;
      shelter: ShelterItem;
    }
  | {
      kind: "dong";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      icon: IconName;
      dongName: string;
    }
  | {
      kind: "landmark";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      landmark: LandmarkItem;
    }
  | {
      kind: "place";
      cat: SearchCategory;
      key: string;
      title: string;
      subtitle: string;
      badge?: string;
      icon: IconName;
      place: Place;
    };

const DONG_NAMES = Object.keys(DONG_BBOX);
const ROUTE_CAT_LABEL: Record<string, string> = {
  city: "시내버스",
  village: "마을버스",
  express: "광역·직행버스",
  airport: "공항버스",
};

/**
 * 지도 좌상단 통합 검색 + 메뉴 허브.
 *
 * - 검색어 입력 시 함양 전 정보(버스·정류소·CCTV·병원·충전소·장소)를 0ms 매칭하고,
 *   결과 상단 카테고리 칩으로 원하는 종류만 즉시 좁혀 볼 수 있다.
 * - 검색어가 없을 때는 함양 정보 메뉴와 지역 이동 바로가기를 깔끔하게 보여준다.
 */
export default function UnifiedSearchBar({
  center,
  liveBusRoutes,
  busStops,
  cctvs,
  medicalPlaces,
  emergencyRooms,
  evStations,
  libraries,
  shelters,
  onResetHome,
  onSelectPreset,
  onTrackBus,
  onSelectStop,
  onSelectCctv,
  onSelectMedical,
  onSelectEmergency,
  onSelectEv,
  onSelectLibrary,
  onSelectShelter,
  onSelectDong,
  onSelectLandmark,
  onPickPlace,
}: {
  center: { lat: number; lng: number };
  liveBusRoutes: BusPositionsPayload[];
  busStops: BusStop[];
  cctvs: Cctv[];
  medicalPlaces: MedicalPlace[];
  emergencyRooms: EmergencyRoom[];
  evStations: EvStation[];
  libraries: LibraryItem[];
  shelters: ShelterItem[];
  onResetHome: () => void;
  onSelectPreset: (preset: CameraPreset) => void;
  onTrackBus: (routeId: string, routeName: string) => void;
  onSelectStop: (stop: BusStop) => void;
  onSelectCctv: (cctv: Cctv) => void;
  onSelectMedical: (place: MedicalPlace) => void;
  onSelectEmergency: (room: EmergencyRoom) => void;
  onSelectEv: (station: EvStation) => void;
  onSelectLibrary: (library: LibraryItem) => void;
  onSelectShelter: (shelter: ShelterItem) => void;
  onSelectDong: (name: string) => void;
  onSelectLandmark: (landmark: LandmarkItem) => void;
  onPickPlace: (place: Place) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState<SearchCategory>("all");
  const [activeIdx, setActiveIdx] = useState(0);
  const [recent, setRecent] = useState<Place[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const openPanel = useCallback(() => {
    setRecent(readRecent());
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const trimmed = q.trim();
  const dq = useDebounced(trimmed, 280);
  const remoteSearch = useSWR<ApiEnvelope<SearchPayload>>(
    open && dq.length >= 2
      ? `/api/search?q=${encodeURIComponent(dq)}&lat=${center.lat.toFixed(3)}&lng=${center.lng.toFixed(3)}`
      : null,
    swrFetcher,
    { keepPreviousData: true, revalidateOnFocus: false, dedupingInterval: 60_000 },
  );

  const liveCountByRouteId = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of liveBusRoutes) {
      if (r.positions.length > 0) m.set(r.routeId, r.positions.length);
    }
    return m;
  }, [liveBusRoutes]);

  const allHits = useMemo<UnifiedHit[]>(() => {
    if (!trimmed) return [];
    const ql = trimmed.toLowerCase();
    const out: UnifiedHit[] = [];

    // 1. 버스 노선
    const routeMatches = HAMYANG_BUS_ROUTES.filter((r) => {
      const nl = r.name.toLowerCase();
      const cat = ROUTE_CAT_LABEL[r.category] ?? "";
      return (
        nl.includes(ql) ||
        (ql === "버스" && (liveCountByRouteId.get(r.id) ?? 0) > 0) ||
        cat.toLowerCase().includes(ql)
      );
    })
      .sort((a, b) => {
        const aExact = a.name.toLowerCase() === ql ? 0 : a.name.toLowerCase().startsWith(ql) ? 1 : 2;
        const bExact = b.name.toLowerCase() === ql ? 0 : b.name.toLowerCase().startsWith(ql) ? 1 : 2;
        if (aExact !== bExact) return aExact - bExact;
        return (liveCountByRouteId.get(b.id) ?? 0) - (liveCountByRouteId.get(a.id) ?? 0);
      })
      .slice(0, 6);

    for (const r of routeMatches) {
      const liveCnt = liveCountByRouteId.get(r.id) ?? 0;
      out.push({
        kind: "busRoute",
        cat: "bus",
        key: `route:${r.id}`,
        title: `${r.name}번 버스`,
        subtitle: ROUTE_CAT_LABEL[r.category] ?? "버스 노선",
        badge: liveCnt > 0 ? `${liveCnt}대 운행` : "경로",
        icon: "bus",
        routeId: r.id,
        routeName: r.name,
      });
    }

    // 2. CCTV
    const cctvMatches = cctvs
      .filter(
        (c) =>
          ql === "cctv" ||
          ql === "씨씨티비" ||
          c.name.toLowerCase().includes(ql) ||
          c.road.toLowerCase().includes(ql),
      )
      .slice(0, 6);
    for (const c of cctvMatches) {
      out.push({
        kind: "cctv",
        cat: "cctv",
        key: `cctv:${c.id}`,
        title: c.name,
        subtitle: `${c.road} · 실시간 영상`,
        badge: "LIVE",
        icon: "cctv",
        cctv: c,
      });
    }

    // 3. 행정동 & 명소
    for (const d of DONG_NAMES) {
      if (d.includes(trimmed)) {
        out.push({
          kind: "dong",
          cat: "place",
          key: `dong:${d}`,
          title: d,
          subtitle: "함양군 읍·면",
          icon: "mapHome",
          dongName: d,
        });
      }
    }
    for (const lm of LANDMARKS) {
      if (lm.name.toLowerCase().includes(ql) || lm.desc.toLowerCase().includes(ql)) {
        out.push({
          kind: "landmark",
          cat: "place",
          key: `lm:${lm.name}`,
          title: lm.name,
          subtitle: lm.desc,
          icon: "landmark",
          landmark: lm,
        });
      }
    }
    const visionKeyword =
      ql.includes("미래") || ql.includes("달빛") || ql.includes("철도") || ql.includes("물류") || ql.includes("대관림") || ql.includes("고속도로");
    for (const hub of FUTURE_VISION_HUBS) {
      if (
        visionKeyword ||
        hub.name.toLowerCase().includes(ql) ||
        hub.shortLabel.toLowerCase().includes(ql) ||
        hub.dong.toLowerCase().includes(ql) ||
        hub.desc.toLowerCase().includes(ql)
      ) {
        const st = VISION_STAGE_META[hub.stage];
        out.push({
          kind: "landmark",
          cat: "place",
          key: `vision:${hub.id}`,
          title: hub.name,
          subtitle: `[${st.label} · ${hub.period}] ${hub.dong}`,
          badge: st.label,
          icon: "compass",
          landmark: {
            name: hub.name,
            desc: `[${st.label} · ${hub.period}] ${hub.dong} · ${hub.desc}`,
            lat: hub.lat,
            lng: hub.lng,
          },
        });
      }
    }
    const oreugoKeyword = ql.includes("오르") || ql.includes("oreugo") || ql.includes("명산") || ql.includes("등산");
    for (const pk of OREUGO_15_PEAKS) {
      if (
        oreugoKeyword ||
        pk.name.toLowerCase().includes(ql) ||
        pk.dong.toLowerCase().includes(ql) ||
        pk.desc.toLowerCase().includes(ql)
      ) {
        out.push({
          kind: "landmark",
          cat: "place",
          key: `oreugo:${pk.id}`,
          title: `${pk.name} (${pk.eleM.toLocaleString("ko-KR")}m)`,
          subtitle: `오르GO 함양 ${pk.rank}봉 · ${pk.dong}`,
          badge: "명산",
          icon: "mountain",
          landmark: {
            name: `${pk.name} (${pk.eleM.toLocaleString("ko-KR")}m)`,
            desc: `[오르GO 함양 ${pk.rank}봉] ${pk.dong} · ${pk.desc}`,
            lat: pk.lat,
            lng: pk.lng,
          },
        });
      }
    }

    // 4. 버스 정류소
    if (trimmed.length >= 2) {
      const stopMatches = busStops
        .filter(
          (s) =>
            s.name.toLowerCase().includes(ql) ||
            (s.mobileNo && s.mobileNo.includes(trimmed)),
        )
        .slice(0, 6);
      for (const s of stopMatches) {
        out.push({
          kind: "stop",
          cat: "stop",
          key: `stop:${s.stationId}`,
          title: s.name,
          subtitle: s.routes?.length
            ? `${s.mobileNo || ""} · ${s.routes.slice(0, 4).join(", ")}`
            : `정류소 ${s.mobileNo || ""}`,
          badge: "정류소",
          icon: "bus",
          stop: s,
        });
      }
    }

    // 5. 응급실 & 병원·약국
    if (trimmed.length >= 2) {
      for (const er of emergencyRooms) {
        if (
          ql.includes("응급") ||
          er.name.toLowerCase().includes(ql) ||
          er.address.toLowerCase().includes(ql)
        ) {
          out.push({
            kind: "emergency",
            cat: "medical",
            key: `er:${er.id}`,
            title: er.name,
            subtitle: er.address || "응급실",
            badge: er.beds != null ? `${er.beds}병상` : "응급",
            icon: "medical",
            room: er,
          });
        }
      }
      const medMatches = medicalPlaces
        .filter(
          (m) =>
            m.lat != null &&
            m.lng != null &&
            (ql.includes("병원") ||
              ql.includes("약국") ||
              m.name.toLowerCase().includes(ql) ||
              m.address.toLowerCase().includes(ql)),
        )
        .slice(0, 5);
      for (const m of medMatches) {
        out.push({
          kind: "medical",
          cat: "medical",
          key: `med:${m.id}`,
          title: m.name,
          subtitle: m.address || (m.kind === "pharmacy" ? "약국" : "병·의원"),
          badge: m.openNow ? "진료중" : undefined,
          icon: "medical",
          place: m,
        });
      }
    }

    // 6. 충전소 · 도서관 · 쉼터
    if (trimmed.length >= 2) {
      const evMatches = evStations
        .filter(
          (e) =>
            ql.includes("충전") ||
            ql === "ev" ||
            e.name.toLowerCase().includes(ql) ||
            e.address.toLowerCase().includes(ql),
        )
        .slice(0, 4);
      for (const e of evMatches) {
        out.push({
          kind: "ev",
          cat: "ev",
          key: `ev:${e.id}`,
          title: e.name,
          subtitle: e.address || "전기차 충전소",
          badge: e.available > 0 ? `${e.available}기 가능` : "사용중",
          icon: "zap",
          station: e,
        });
      }

      const libMatches = libraries
        .filter(
          (l) =>
            l.lat != null &&
            l.lng != null &&
            (ql.includes("도서관") || l.name.toLowerCase().includes(ql)),
        )
        .slice(0, 3);
      for (const l of libMatches) {
        out.push({
          kind: "library",
          cat: "place",
          key: `lib:${l.id}`,
          title: l.name,
          subtitle: l.address || "공공도서관",
          icon: "landmark",
          library: l,
        });
      }

      const shelterMatches = shelters
        .filter(
          (s) =>
            ql.includes("쉼터") ||
            ql.includes("대피") ||
            s.name.toLowerCase().includes(ql),
        )
        .slice(0, 3);
      for (const s of shelterMatches) {
        out.push({
          kind: "shelter",
          cat: "place",
          key: `sh:${s.id}`,
          title: s.name,
          subtitle: s.address || "함양군 쉼터",
          icon: "shield",
          shelter: s,
        });
      }

      const agriKeyword =
        ql.includes("농업") ||
        ql.includes("농기계") ||
        ql.includes("로컬푸드") ||
        ql.includes("apc") ||
        ql.includes("산지유통") ||
        ql.includes("시장") ||
        ql.includes("산양삼");
      const agriMatches = HAMYANG_AGRI_FACILITIES.filter(
        (f) =>
          agriKeyword ||
          f.name.toLowerCase().includes(ql) ||
          f.dong.toLowerCase().includes(ql) ||
          f.specialty.toLowerCase().includes(ql) ||
          f.addr.toLowerCase().includes(ql),
      ).slice(0, 6);
      for (const f of agriMatches) {
        out.push({
          kind: "place",
          cat: "place",
          key: `agri:${f.id}`,
          title: f.name,
          subtitle: `${AGRI_KIND_LABEL[f.kind]} · ${f.specialty}`,
          badge: f.dong,
          icon: "sprout",
          place: {
            id: `agri:${f.id}`,
            name: f.name,
            category: "AGRI",
            categoryName: `${AGRI_KIND_LABEL[f.kind]} · ${f.specialty}`,
            phone: f.phone,
            address: f.addr,
            roadAddress: f.addr,
            lat: f.lat,
            lng: f.lng,
            distance: null,
            url: "",
          },
        });
      }

      const hcKeyword = ql.includes("보건") || ql.includes("치매");
      const hcMatches = HAMYANG_HEALTH_CENTERS.filter(
        (hc) =>
          hcKeyword ||
          hc.name.toLowerCase().includes(ql) ||
          hc.dong.toLowerCase().includes(ql),
      ).slice(0, 5);
      for (const hc of hcMatches) {
        out.push({
          kind: "place",
          cat: "medical",
          key: `hc:${hc.id}`,
          title: hc.name,
          subtitle: hc.note ?? hc.addr,
          badge: hc.dong,
          icon: "medical",
          place: {
            id: `hc:${hc.id}`,
            name: hc.name,
            category: "HP8",
            categoryName: hc.note ?? "지역보건의료기관",
            phone: hc.phone,
            address: hc.addr,
            roadAddress: hc.addr,
            lat: hc.lat,
            lng: hc.lng,
            distance: null,
            url: "",
          },
        });
      }

      const essKeyword =
        ql.includes("무인") || ql.includes("발급") || ql.includes("주유") || ql.includes("lpg") || ql.includes("학교");
      const essMatches = HAMYANG_RURAL_ESSENTIALS.filter(
        (e) =>
          essKeyword ||
          e.name.toLowerCase().includes(ql) ||
          e.detail.toLowerCase().includes(ql),
      ).slice(0, 5);
      for (const e of essMatches) {
        out.push({
          kind: "place",
          cat: "place",
          key: `ess:${e.id}`,
          title: e.name,
          subtitle: `${RURAL_ESSENTIAL_LABEL[e.kind]} · ${e.detail}`,
          badge: e.dong,
          icon: e.kind === "school" ? "graduationCap" : e.kind === "kiosk" ? "landmark" : "zap",
          place: {
            id: `ess:${e.id}`,
            name: e.name,
            category: e.kind === "school" ? "SC4" : e.kind === "fuel" ? "OL7" : "PO3",
            categoryName: `${RURAL_ESSENTIAL_LABEL[e.kind]} · ${e.detail}`,
            phone: "",
            address: e.addr,
            roadAddress: e.addr,
            lat: e.lat,
            lng: e.lng,
            distance: null,
            url: "",
          },
        });
      }

      const passKeyword = ql.includes("고개") || ql.includes("결빙");
      const passMatches = HAMYANG_MOUNTAIN_PASSES.filter(
        (p) =>
          passKeyword ||
          p.name.toLowerCase().includes(ql) ||
          p.road.toLowerCase().includes(ql),
      );
      for (const p of passMatches) {
        out.push({
          kind: "place",
          cat: "place",
          key: `pass:${p.id}`,
          title: p.name,
          subtitle: `${p.road} · 해발 ${p.elevationM}m · ${p.desc}`,
          badge: `${p.elevationM}m`,
          icon: "mountain",
          place: {
            id: `pass:${p.id}`,
            name: p.name,
            category: "CT1",
            categoryName: `${p.road} · 해발 ${p.elevationM}m`,
            phone: "",
            address: `경상남도 함양군 ${p.dong} (${p.borderNote})`,
            roadAddress: `경상남도 함양군 ${p.dong} (${p.borderNote})`,
            lat: p.lat,
            lng: p.lng,
            distance: null,
            url: "",
          },
        });
      }

      const tourKeyword =
        ql.includes("둘레길") || ql.includes("선비") || ql.includes("정자") || ql.includes("계곡") || ql.includes("폭포") || ql.includes("관광");
      const spotMatches = HAMYANG_HERITAGE_SPOTS.filter(
        (s) =>
          tourKeyword ||
          s.name.toLowerCase().includes(ql) ||
          s.season.toLowerCase().includes(ql),
      ).slice(0, 6);
      for (const s of spotMatches) {
        out.push({
          kind: "place",
          cat: "place",
          key: `spot:${s.id}`,
          title: s.name,
          subtitle: `${HERITAGE_KIND_LABEL[s.kind]} · ${s.season}`,
          badge: s.dong,
          icon: "mountain",
          place: {
            id: `spot:${s.id}`,
            name: s.name,
            category: "CT1",
            categoryName: `${HERITAGE_KIND_LABEL[s.kind]} · 해발 ${s.eleM}m`,
            phone: "",
            address: `경상남도 함양군 ${s.dong}`,
            roadAddress: `경상남도 함양군 ${s.dong}`,
            lat: s.lat,
            lng: s.lng,
            distance: null,
            url: "",
          },
        });
      }
    }

    // 7. 카카오 장소 검색
    const remotePlaces = remoteSearch.data?.data.places ?? [];
    for (const p of remotePlaces.slice(0, 6)) {
      out.push({
        kind: "place",
        cat: "place",
        key: `place:${p.id}`,
        title: p.name,
        subtitle: p.roadAddress || p.address || p.categoryName,
        badge: formatDistance(p.distance) || undefined,
        icon: "mapHome",
        place: p,
      });
    }

    return out;
  }, [
    trimmed,
    liveCountByRouteId,
    cctvs,
    busStops,
    emergencyRooms,
    medicalPlaces,
    evStations,
    libraries,
    shelters,
    remoteSearch.data,
  ]);

  // 매칭된 카테고리 목록 (2개 이상일 때만 빠른 결과 필터 칩 노출)
  const availableCats = useMemo<SearchCategory[]>(() => {
    const order: SearchCategory[] = ["bus", "stop", "cctv", "medical", "ev", "place"];
    const present = order.filter((c) => allHits.some((h) => h.cat === c));
    return present.length >= 2 ? ["all", ...present] : [];
  }, [allHits]);

  const effectiveCat: SearchCategory =
    catFilter === "all" || availableCats.includes(catFilter) ? catFilter : "all";

  const hits = useMemo(
    () =>
      (effectiveCat === "all" ? allHits : allHits.filter((h) => h.cat === effectiveCat)).slice(
        0,
        14,
      ),
    [allHits, effectiveCat],
  );

  const safeIdx = hits.length > 0 ? Math.min(activeIdx, hits.length - 1) : -1;

  const activateHit = useCallback(
    (hit: UnifiedHit) => {
      switch (hit.kind) {
        case "busRoute":
          onTrackBus(hit.routeId, hit.routeName);
          break;
        case "stop":
          onSelectStop(hit.stop);
          break;
        case "cctv":
          onSelectCctv(hit.cctv);
          break;
        case "medical":
          onSelectMedical(hit.place);
          break;
        case "emergency":
          onSelectEmergency(hit.room);
          break;
        case "ev":
          onSelectEv(hit.station);
          break;
        case "library":
          onSelectLibrary(hit.library);
          break;
        case "shelter":
          onSelectShelter(hit.shelter);
          break;
        case "dong":
          onSelectDong(hit.dongName);
          break;
        case "landmark":
          onSelectLandmark(hit.landmark);
          break;
        case "place":
          pushRecent(hit.place);
          onPickPlace(hit.place);
          break;
      }
      setOpen(false);
      inputRef.current?.blur();
    },
    [
      onTrackBus,
      onSelectStop,
      onSelectCctv,
      onSelectMedical,
      onSelectEmergency,
      onSelectEv,
      onSelectLibrary,
      onSelectShelter,
      onSelectDong,
      onSelectLandmark,
      onPickPlace,
    ],
  );

  return (
    <div
      ref={wrapRef}
      className="pointer-events-auto relative min-w-0 flex-1 sm:w-[228px] sm:flex-none sm:shrink-0 md:w-[250px] xl:w-[272px] 2xl:w-[348px]"
    >
      {/* 메인 통합 검색 바 */}
      <div className="glass flex h-11 items-center gap-1.5 rounded-[var(--radius-full)] pl-2 pr-2.5 focus-within:ring-2 focus-within:ring-[var(--brand)] sm:h-12">
        <button
          type="button"
          onClick={() => {
            setQ("");
            setCatFilter("all");
            setOpen(false);
            onResetHome();
          }}
          title="함양 처음 화면으로"
          className="flex shrink-0 items-center gap-1.5 rounded-[var(--radius-full)] py-0.5 pr-1 transition hover:opacity-80"
        >
          <Logo size={26} />
          <span className="hidden text-[13.5px] font-extrabold tracking-tight sm:inline">함양</span>
        </button>

        <span className="h-4 w-px shrink-0 bg-[var(--border)]" aria-hidden />

        <span className="shrink-0 pl-0.5 text-[var(--text-faint)]" aria-hidden>
          <Icon name="search" size={15} />
        </span>

        <input
          ref={inputRef}
          value={q}
          type="text"
          role="searchbox"
          inputMode="search"
          enterKeyHint="search"
          aria-label="함양군 통합 검색"
          placeholder="버스·정류소·CCTV·병원·장소 검색"
          onFocus={openPanel}
          onChange={(e) => {
            setQ(e.target.value);
            setCatFilter("all");
            setActiveIdx(0);
            if (!open) openPanel();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && hits.length > 0) {
              e.preventDefault();
              setActiveIdx((i) => (i + 1) % hits.length);
            } else if (e.key === "ArrowUp" && hits.length > 0) {
              e.preventDefault();
              setActiveIdx((i) => (i - 1 + hits.length) % hits.length);
            } else if (e.key === "Enter" && safeIdx >= 0 && hits[safeIdx]) {
              e.preventDefault();
              activateHit(hits[safeIdx]);
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--text)] placeholder:text-[var(--text-faint)] outline-none"
        />

        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setCatFilter("all");
              setActiveIdx(0);
              inputRef.current?.focus();
            }}
            aria-label="검색어 지우기"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
          >
            <Icon name="close" size={14} />
          </button>
        )}
      </div>

      {/* 통합 검색 결과 / 빠른 지역 이동 드롭다운 */}
      {open && (
        <div className="glass pop-in thin-scroll absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[min(70dvh,500px)] overflow-y-auto overscroll-contain rounded-[var(--radius-xl)] p-2.5">
          {trimmed ? (
            allHits.length > 0 ? (
              <div className="space-y-1">
                {/* 검색 결과 1-탭 카테고리 필터 */}
                {availableCats.length > 0 && (
                  <div className="no-scrollbar flex items-center gap-1 overflow-x-auto px-1 pb-1">
                    {availableCats.map((c) => {
                      const active = effectiveCat === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setCatFilter(c);
                            setActiveIdx(0);
                          }}
                          className={`press shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            active
                              ? "brand-fill"
                              : "bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          {SEARCH_CAT_LABEL[c]}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-0.5">
                  {hits.map((h, i) => (
                    <button
                      key={h.key}
                      type="button"
                      onClick={() => activateHit(h)}
                      className={`flex w-full items-center gap-2.5 rounded-[var(--radius)] px-2.5 py-2 text-left transition ${
                        i === safeIdx ? "bg-[var(--surface-2)]" : "hover:bg-[var(--surface-2)]"
                      }`}
                    >
                      <Icon
                        name={h.icon}
                        size={16}
                        strokeWidth={1.8}
                        className="shrink-0 text-[var(--text-muted)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-bold text-[var(--text)]">
                          {h.title}
                        </span>
                        <span className="block truncate text-[11.5px] text-[var(--text-muted)]">
                          {h.subtitle}
                        </span>
                      </span>
                      {"badge" in h && h.badge && (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                            h.badge === "LIVE"
                              ? "bg-[var(--danger)] text-white"
                              : "bg-[var(--surface-2)] text-[var(--text-muted)]"
                          }`}
                        >
                          {h.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ) : remoteSearch.isLoading ? (
              <p className="px-3 py-4 text-center text-[13px] font-medium text-[var(--text-muted)]">
                함양군 전체 정보에서 찾는 중…
              </p>
            ) : (
              <p className="px-3 py-4 text-center text-[13px] font-medium text-[var(--text-muted)]">
                &ldquo;{trimmed}&rdquo; 에 해당하는 결과가 없습니다.
              </p>
            )
          ) : (
            <div className="space-y-3 p-0.5">
              {/* 주요 지역 1-탭 이동 */}
              <div>
                <p className="mb-1.5 px-1 text-[11px] font-bold text-[var(--text-faint)]">
                  지역 이동
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onSelectPreset(preset);
                        setOpen(false);
                      }}
                      className="press rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface-2)]/70 px-3 py-1.5 text-[11.5px] font-bold text-[var(--text)] hover:border-[var(--text-faint)]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. 최근 본 곳 */}
              {recent.length > 0 && (
                <div>
                  <p className="mb-1 px-1 text-[11px] font-bold text-[var(--text-faint)]">
                    최근 검색
                  </p>
                  <div className="space-y-0.5">
                    {recent.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onPickPlace(p);
                          setOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-[var(--radius)] px-2 py-1.5 text-left text-[12.5px] hover:bg-[var(--surface-2)]"
                      >
                        <Icon name="mapHome" size={14} className="shrink-0 text-[var(--text-faint)]" />
                        <span className="truncate font-bold">{p.name}</span>
                        <span className="ml-auto truncate text-[11px] text-[var(--text-faint)]">
                          {p.roadAddress || p.address}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
