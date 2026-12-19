"use client";

import useSWR from "swr";
import MapCard from "@/components/MapCard";
import { computeBuildingWindows, type BuildingCatCode } from "@/lib/buildings3d";
import { getSunPosition } from "@/lib/astronomy";
import { computeShadowMetrics, dateForKstMinutes } from "@/lib/sunShadows";
import { formatDistance } from "@/lib/format";
import type { ApiEnvelope } from "@/lib/types";
import type { BuildingInfoPayload, NearbyCivicItem, PickedBuilding } from "@/lib/map3d";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const CIVIC_ICON: Record<NearbyCivicItem["kind"], string> = {
  park: "🌳",
  parking: "🅿️",
  toilet: "🚻",
  factory: "🏭",
};

const CAT_LABEL_TO_CODE: Record<string, BuildingCatCode> = {
  "아파트·공동주택": "a",
  "주거·주택": "r",
  "상업·업무": "c",
  "학교·공공": "s",
  "산업·물류": "i",
  "일반 건축물": "o",
};

/**
 * 3D 지도에서 건물을 눌렀을 때 뜨는 상세 카드.
 *
 * 벡터 타일·Overture 실측 높이, 평균 층 높이 기준 추정 층수·창문 수, SRTM 해발고도와
 * /api/building 역지오코딩(도로명주소·건물명) 및 반경 내 함양군 공공시설을 함께 보여준다.
 */
export default function BuildingCard({
  building,
  avgFloorHeightM = null,
  sunTimeMin = null,
  onFocusPoint,
  onClose,
}: {
  building: PickedBuilding;
  avgFloorHeightM?: number | null;
  sunTimeMin?: number | null;
  onFocusPoint?: (lat: number, lng: number) => void;
  onClose: () => void;
}) {
  const key = `/api/building?lat=${building.lat.toFixed(4)}&lng=${building.lng.toFixed(4)}`;
  const { data, isLoading } = useSWR<ApiEnvelope<BuildingInfoPayload>>(key, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 10 * 60_000,
  });

  const info = data?.ok ? data.data : null;
  const title =
    info?.buildingName ||
    building.osmName ||
    (info?.roadAddress ? info.roadAddress.replace(/^경상남도\s*함양군\s*/, "") : "") ||
    (building.dong ? `${building.dong} 3D 건축물` : "함양군 건축물");

  const address = info?.roadAddress || info?.lotAddress || "";
  const subtitleBits = [
    info?.dong ?? building.dong,
    building.buildingClass && building.buildingClass !== "yes" ? building.buildingClass : null,
    address ? address.replace(/^경상남도\s*함양군\s*/, "") : isLoading ? "주소 확인 중…" : null,
  ].filter(Boolean);

  const heightM = building.heightM ?? 0;
  const sun = getSunPosition(sunTimeMin != null ? dateForKstMinutes(sunTimeMin) : new Date());
  const shadowMetrics =
    heightM > 0 ? computeShadowMetrics(heightM, sun.azimuthDeg, sun.altitudeDeg) : null;
  const catCode =
    building.buildingClass && building.buildingClass in CAT_LABEL_TO_CODE
      ? CAT_LABEL_TO_CODE[building.buildingClass]
      : null;
  const wm =
    heightM > 0
      ? computeBuildingWindows({
          heightM,
          minHeightM: building.minHeightM ?? 0,
          floors:
            avgFloorHeightM == null && building.estimatedFloors != null && building.estimatedFloors > 0
              ? building.estimatedFloors
              : null,
          category: catCode,
          perimeterM: building.perimeterM,
          avgFloorHeightOverrideM: avgFloorHeightM,
        })
      : null;

  const displayFloors = wm?.windowRows ?? building.estimatedFloors;
  const displayFloorH = wm?.avgFloorHeightM ?? building.avgFloorHeightM;
  const displayWindows = wm?.totalWindows ?? building.estimatedWindows;
  const displayRows = wm?.windowRows ?? building.windowRows;
  const displayCols = wm?.windowsPerFloor ?? building.windowsPerFloor;

  return (
    <MapCard
      title={title}
      accent="#4f6d9a"
      subtitle={subtitleBits.join(" · ") || "3D 건물 정보"}
      copyAddress={address || undefined}
      share={{
        title,
        text: [
          address,
          building.heightM ? `높이 약 ${Math.round(building.heightM)}m` : "",
          displayWindows ? `추정 창문 약 ${displayWindows.toLocaleString("ko-KR")}개` : "",
        ]
          .filter(Boolean)
          .join(" · "),
        lat: building.lat,
        lng: building.lng,
      }}
      onClose={onClose}
    >
      {/* 건축물 3D 입체 제원 (높이 · 평균 층고/층수 · 창문 수 · 지반 고도) */}
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-2.5 py-2 text-center">
          <div className="text-[11px] font-bold text-[var(--text-faint)]">건물 높이</div>
          <div className="tnum mt-0.5 text-[length:var(--text-base)] font-extrabold">
            {building.heightM != null && building.heightM > 0
              ? `약 ${Math.round(building.heightM)}m`
              : "미상"}
          </div>
          {building.perimeterM != null && building.perimeterM > 0 && (
            <div className="tnum text-[10.5px] text-[var(--text-faint)]">
              외벽 둘레 약 {building.perimeterM}m
            </div>
          )}
        </div>
        <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-2.5 py-2 text-center">
          <div className="text-[11px] font-bold text-[var(--text-faint)]">추정 층수 · 층고</div>
          <div className="tnum mt-0.5 text-[length:var(--text-base)] font-extrabold">
            {displayFloors != null && displayFloors > 0 ? `약 ${displayFloors}층` : "미상"}
          </div>
          <div className="tnum text-[10.5px] text-[var(--text-faint)]">
            평균 {displayFloorH.toFixed(1)}m/층{avgFloorHeightM != null ? " (수동)" : ""}
          </div>
        </div>
        <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-2.5 py-2 text-center">
          <div className="text-[11px] font-bold text-[var(--text-faint)]">추정 창문 수</div>
          <div className="tnum mt-0.5 text-[length:var(--text-base)] font-extrabold text-[var(--brand)]">
            {displayWindows > 0 ? `약 ${displayWindows.toLocaleString("ko-KR")}개` : "미상"}
          </div>
          {displayRows > 0 && displayCols > 0 && (
            <div className="tnum text-[10.5px] text-[var(--text-faint)]">
              세로 {displayRows}줄 × 가로 {displayCols}칸
            </div>
          )}
        </div>
        <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-2.5 py-2 text-center">
          <div className="text-[11px] font-bold text-[var(--text-faint)]">지반 고도</div>
          <div className="tnum mt-0.5 text-[length:var(--text-base)] font-extrabold">
            {building.elevationM != null ? `해발 ${Math.round(building.elevationM)}m` : "미상"}
          </div>
          <div className="text-[10.5px] text-[var(--text-faint)]">SRTM 지형 기준</div>
        </div>
      </div>

      {shadowMetrics && (
        <div className="tnum mt-1.5 flex items-center justify-center gap-1.5 rounded-[var(--radius)] bg-amber-500/10 px-2.5 py-1.5 text-[11.5px] font-bold text-amber-800 dark:text-amber-300">
          <span aria-hidden>☀️</span>
          <span>
            태양 그림자 · 약 {Math.round(shadowMetrics.lengthM)}m ({shadowMetrics.cardinalKo}쪽 · 고도{" "}
            {Math.round(sun.altitudeDeg)}°)
          </span>
        </div>
      )}

      {/* 지번 / 도로명 주소 */}
      {(info?.roadAddress || info?.lotAddress) && (
        <div className="mt-2.5 space-y-0.5 text-[length:var(--text-xs)] text-[var(--text-muted)]">
          {info.roadAddress && <p>도로명 · {info.roadAddress}</p>}
          {info.lotAddress && info.lotAddress !== info.roadAddress && (
            <p className="text-[var(--text-faint)]">지번 · {info.lotAddress}</p>
          )}
        </div>
      )}

      {/* 반경 350m 내 함양군 공공시설 */}
      {info && info.nearby.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[length:var(--text-2xs)] font-extrabold text-[var(--text-muted)]">
            주변 공공시설 (반경 350m)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {info.nearby.slice(0, 4).map((n) => (
              <button
                key={`${n.kind}:${n.name}`}
                type="button"
                onClick={() => onFocusPoint?.(n.lat, n.lng)}
                className="press flex items-center gap-1 rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-left text-[12px] font-semibold text-[var(--text)]"
                title={n.detail}
              >
                <span aria-hidden>{CIVIC_ICON[n.kind]}</span>
                <span className="max-w-[140px] truncate">{n.name}</span>
                <span className="tnum text-[11px] text-[var(--text-faint)]">
                  {formatDistance(n.distanceM)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <a
          href={`https://map.kakao.com/link/to/${encodeURIComponent(title)},${building.lat},${building.lng}`}
          target="_blank"
          rel="noreferrer noopener"
          className="brand-fill press inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[var(--radius-full)] border text-[length:var(--text-sm)] font-bold"
        >
          카카오맵 길찾기 ↗
        </a>
        <a
          href={`https://map.naver.com/p/search/${encodeURIComponent(address || title)}`}
          target="_blank"
          rel="noreferrer noopener"
          className="press inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface-2)] text-[length:var(--text-sm)] font-bold hover:border-[var(--brand)]/50"
        >
          네이버지도 ↗
        </a>
      </div>
    </MapCard>
  );
}
