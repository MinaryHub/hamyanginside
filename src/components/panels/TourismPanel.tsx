"use client";

import { useMemo, useState } from "react";
import { Section, Badge } from "@/components/ui";
import {
  CHILSEON_RESERVATION_GUIDE,
  HAMYANG_HERITAGE_SPOTS,
  HAMYANG_TRAILS,
  HERITAGE_KIND_LABEL,
  type HeritageKind,
  type HeritageSpot,
  type TourismTrail,
  type TrailWaypoint,
} from "@/lib/tourism";
import { OREUGO_15_PEAKS, type OreuGoPeak } from "@/lib/scenery";

function ElevationSparkline({
  trail,
  onHoverWaypoint,
  onClickWaypoint,
}: {
  trail: TourismTrail;
  onHoverWaypoint?: (wp: TrailWaypoint | null) => void;
  onClickWaypoint?: (wp: TrailWaypoint) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const eles = trail.waypoints.map((w) => w.eleM);
  const minE = Math.min(...eles);
  const maxE = Math.max(...eles);
  const span = Math.max(10, maxE - minE);
  const w = 240;
  const h = 52;
  const padX = 12;
  const padY = 10;

  const pts = trail.waypoints.map((wp, i) => {
    const x =
      trail.waypoints.length === 1
        ? w / 2
        : padX + (i / (trail.waypoints.length - 1)) * (w - padX * 2);
    const y = padY + (1 - (wp.eleM - minE) / span) * (h - padY * 2);
    return { x, y, wp, i };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - 2} L ${pts[0].x.toFixed(1)} ${h - 2} Z`;
  const activePt = hoveredIdx != null ? pts[hoveredIdx] ?? null : null;
  const activeDiff =
    activePt && activePt.i > 0
      ? activePt.wp.eleM - trail.waypoints[activePt.i - 1].eleM
      : null;

  const selectIdx = (idx: number | null) => {
    setHoveredIdx(idx);
    onHoverWaypoint?.(idx != null ? trail.waypoints[idx] ?? null : null);
  };

  return (
    <div
      className="mt-2 rounded-[var(--radius)] bg-[var(--surface-2)] p-2"
      onMouseLeave={() => selectIdx(null)}
    >
      <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px] font-bold text-[var(--text-muted)]">
        <span className="truncate">
          {activePt
            ? `${activePt.wp.name} · 해발 ${activePt.wp.eleM.toLocaleString("ko-KR")}m${
                activeDiff != null
                  ? ` (${activeDiff >= 0 ? "+" : ""}${activeDiff}m)`
                  : " (기점)"
              }`
            : "3D 지형 고도 프로필"}
        </span>
        <span className="tnum shrink-0">
          {minE.toLocaleString("ko-KR")}m ~ {maxE.toLocaleString("ko-KR")}m
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-[52px] w-full cursor-crosshair overflow-visible"
        role="img"
        aria-label={`${trail.name} 고도 단면도`}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || pts.length === 0) return;
          const svgX = ((e.clientX - rect.left) / rect.width) * w;
          let best = 0;
          let bestDist = Infinity;
          for (const p of pts) {
            const d = Math.abs(p.x - svgX);
            if (d < bestDist) {
              bestDist = d;
              best = p.i;
            }
          }
          if (best !== hoveredIdx) selectIdx(best);
        }}
        onPointerLeave={() => selectIdx(null)}
        onClick={(e) => {
          e.stopPropagation();
          if (activePt) onClickWaypoint?.(activePt.wp);
        }}
      >
        <path d={areaPath} fill={trail.color} fillOpacity={0.18} />
        <path
          d={linePath}
          fill="none"
          stroke={trail.color}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {activePt && (
          <line
            x1={activePt.x}
            y1={2}
            x2={activePt.x}
            y2={h - 2}
            stroke={trail.color}
            strokeWidth={1.1}
            strokeDasharray="2.5 2"
            strokeOpacity={0.85}
          />
        )}
        {pts.map((p) => {
          const isActive = hoveredIdx === p.i;
          return (
            <circle
              key={p.wp.name}
              cx={p.x}
              cy={p.y}
              r={isActive ? 5.2 : 3.2}
              fill={isActive ? "#ffffff" : trail.color}
              stroke={isActive ? trail.color : "#ffffff"}
              strokeWidth={isActive ? 2.4 : 1.3}
            />
          );
        })}
      </svg>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {trail.waypoints.map((wp, idx) => {
          const isActive = hoveredIdx === idx;
          return (
            <button
              key={wp.name}
              type="button"
              onMouseEnter={() => selectIdx(idx)}
              onFocus={() => selectIdx(idx)}
              onBlur={() => selectIdx(null)}
              onClick={(e) => {
                e.stopPropagation();
                selectIdx(idx);
                onClickWaypoint?.(wp);
              }}
              className={`press tnum rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                isActive
                  ? "text-white shadow-xs"
                  : "bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
              style={isActive ? { background: trail.color } : undefined}
            >
              {wp.name} {wp.eleM}m
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function TourismPanel({
  activeTrailId,
  onSelectTrail,
  onFlyToSpot,
  onFocusChilseon,
  onFocusPeak,
  onHoverWaypoint,
  onClickWaypoint,
}: {
  activeTrailId: string | null;
  onSelectTrail: (trail: TourismTrail | null) => void;
  onFlyToSpot: (spot: HeritageSpot) => void;
  onFocusChilseon: () => void;
  onFocusPeak?: (peak: OreuGoPeak) => void;
  onHoverWaypoint?: (wp: TrailWaypoint | null) => void;
  onClickWaypoint?: (wp: TrailWaypoint) => void;
}) {
  const [kindTab, setKindTab] = useState<HeritageKind | "all">("all");

  const spots = useMemo(
    () =>
      kindTab === "all"
        ? HAMYANG_HERITAGE_SPOTS
        : HAMYANG_HERITAGE_SPOTS.filter((s) => s.kind === kindTab),
    [kindTab],
  );

  return (
    <div className="space-y-4">
      {/* 1. 3D 트레일 · 둘레길 투어 */}
      <Section title={`선비문화탐방로 · 지리산 둘레길 (${HAMYANG_TRAILS.length}코스)`}>
        <p className="mb-2 text-[11.5px] text-[var(--text-muted)]">
          코스를 선택하면 3D 지형 위에 경로·경유지·고도 단면도가 표시됩니다. 경유지에 올리거나 누르면 지도에서 해당 지점을 강조합니다.
        </p>
        <ul className="space-y-2">
          {HAMYANG_TRAILS.map((trail) => {
            const active = activeTrailId === trail.id;
            return (
              <li
                key={trail.id}
                className={`rounded-[var(--radius)] border p-2.5 transition ${
                  active
                    ? "border-[var(--brand)] bg-[var(--brand-soft)]/50"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectTrail(active ? null : trail)}
                  className="press flex w-full flex-col gap-1 text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-[var(--text)]">
                      <span
                        aria-hidden
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: trail.color }}
                      />
                      <span>{trail.name}</span>
                    </span>
                    <Badge tone={active ? "ok" : "info"}>
                      {active ? "표시 중" : trail.difficulty}
                    </Badge>
                  </div>
                  <div className="tnum flex flex-wrap gap-x-2 text-[11px] font-semibold text-[var(--text-muted)]">
                    <span>{trail.distanceKm}km</span>
                    <span>· {trail.duration}</span>
                  </div>
                  <p className="text-[11px] leading-snug text-[var(--text-faint)]">{trail.desc}</p>
                </button>
                {active && (
                  <ElevationSparkline
                    trail={trail}
                    onHoverWaypoint={onHoverWaypoint}
                    onClickWaypoint={onClickWaypoint}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      {/* 2. 지리산 칠선계곡 탐방예약제 */}
      <Section
        title={CHILSEON_RESERVATION_GUIDE.title}
        right={
          <a
            href={CHILSEON_RESERVATION_GUIDE.url}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[11px] font-bold text-[var(--brand)] hover:underline"
          >
            국립공원 예약 ↗
          </a>
        }
      >
        <div className="rounded-[var(--radius)] border border-[#0ea5e9]/30 bg-[#e0f2fe]/55 px-3 py-2.5 dark:border-sky-500/30 dark:bg-sky-950/40">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="info">{CHILSEON_RESERVATION_GUIDE.season}</Badge>
            <Badge tone="warn">{CHILSEON_RESERVATION_GUIDE.quota}</Badge>
          </div>
          <p className="mt-1.5 text-[11.5px] text-[var(--text)]">
            {CHILSEON_RESERVATION_GUIDE.days} · {CHILSEON_RESERVATION_GUIDE.depart}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onFocusChilseon}
              className="brand-fill press rounded-[var(--radius-full)] px-3 py-1 text-[11.5px] font-extrabold"
            >
              추성주차장 지도 보기
            </button>
            <a
              href={`tel:${CHILSEON_RESERVATION_GUIDE.phone}`}
              className="tnum rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]"
            >
              {CHILSEON_RESERVATION_GUIDE.office} {CHILSEON_RESERVATION_GUIDE.phone}
            </a>
          </div>
        </div>
      </Section>

      {/* 3. 함양 8경 · 선비문화 3D 투어 */}
      <Section title={`함양 8경 · 선비문화 3D 투어 (${HAMYANG_HERITAGE_SPOTS.length}곳)`}>
        <p className="mb-2 text-[11.5px] text-[var(--text-muted)]">
          명소를 선택하면 정밀 3D 건축·경관 모델로 가까이 이동합니다. (낮·노을·야경 조명 반응)
        </p>
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: `전체 ${HAMYANG_HERITAGE_SPOTS.length}` },
              { id: "heritage", label: "선비·유산" },
              { id: "valley", label: "계곡·산" },
              { id: "drive", label: "힐링·드라이브" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={kindTab === t.id}
              onClick={() => setKindTab(t.id)}
              className={`press rounded-[var(--radius-full)] px-2.5 py-1 text-[11.5px] font-bold transition ${
                kindTab === t.id
                  ? "brand-fill border"
                  : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <ul className="space-y-1.5">
          {spots.map((spot) => (
            <li key={spot.id}>
              <button
                type="button"
                onClick={() => onFlyToSpot(spot)}
                className="press flex w-full items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-2)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[12.5px] font-extrabold text-[var(--text)]">
                      {spot.name}
                    </span>
                    <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                      {spot.dong} · {spot.eleM}m
                    </span>
                  </div>
                  {spot.architecture && (
                    <p className="mt-0.5 truncate text-[10.5px] font-semibold text-[var(--brand)]">
                      {spot.architecture}
                    </p>
                  )}
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                    {spot.season}
                  </p>
                </div>
                <span className="shrink-0 text-[10.5px] font-bold text-[var(--brand)]">
                  {HERITAGE_KIND_LABEL[spot.kind]} →
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Section>

      {/* 4. 오르GO 함양 15대 명산 */}
      <Section
        title={`오르GO 함양 · 15대 명산 (${OREUGO_15_PEAKS.length}봉)`}
        right={<span className="text-[10.5px] font-semibold text-[var(--text-faint)]">해발 1,000m+</span>}
      >
        <p className="mb-2 text-[11.5px] text-[var(--text-muted)]">
          지리산 천왕봉(1,915m)부터 감투산(1,036m)까지 함양을 둘러싼 1,000m급 명산입니다. 누르면 3D 조망 시점으로 이동합니다.
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {OREUGO_15_PEAKS.map((pk) => (
            <button
              key={pk.id}
              type="button"
              onClick={() => onFocusPeak?.(pk)}
              title={`${pk.dong} · ${pk.desc}`}
              className="press flex flex-col items-start rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-left transition hover:border-[var(--brand)]/55 hover:bg-[var(--surface-2)]"
            >
              <span className="tnum text-[9.5px] font-bold text-[var(--brand)]">
                {pk.rank}봉 · {pk.eleM.toLocaleString("ko-KR")}m
              </span>
              <span className="mt-0.5 w-full truncate text-[11px] font-extrabold text-[var(--text)]">
                {pk.name}
              </span>
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}
