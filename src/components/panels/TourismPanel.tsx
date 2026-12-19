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
} from "@/lib/tourism";

function ElevationSparkline({ trail }: { trail: TourismTrail }) {
  const eles = trail.waypoints.map((w) => w.eleM);
  const minE = Math.min(...eles);
  const maxE = Math.max(...eles);
  const span = Math.max(10, maxE - minE);
  const w = 220;
  const h = 44;
  const padX = 10;
  const padY = 8;

  const pts = trail.waypoints.map((wp, i) => {
    const x =
      trail.waypoints.length === 1
        ? w / 2
        : padX + (i / (trail.waypoints.length - 1)) * (w - padX * 2);
    const y = padY + (1 - (wp.eleM - minE) / span) * (h - padY * 2);
    return { x, y, wp };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - 2} L ${pts[0].x.toFixed(1)} ${h - 2} Z`;

  return (
    <div className="mt-2 rounded-[var(--radius)] bg-[var(--surface-2)] p-2">
      <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold text-[var(--text-muted)]">
        <span>3D 지형 고도 프로필</span>
        <span className="tnum">
          {minE}m ~ {maxE}m
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-11 w-full overflow-visible" aria-hidden>
        <path d={areaPath} fill={trail.color} fillOpacity={0.18} />
        <path d={linePath} fill="none" stroke={trail.color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p) => (
          <circle key={p.wp.name} cx={p.x} cy={p.y} r={3.2} fill={trail.color} stroke="#ffffff" strokeWidth={1.3} />
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap gap-1">
        {trail.waypoints.map((wp) => (
          <span
            key={wp.name}
            className="tnum rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]"
          >
            {wp.name} {wp.eleM}m
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TourismPanel({
  activeTrailId,
  onSelectTrail,
  onFlyToSpot,
  onFocusChilseon,
}: {
  activeTrailId: string | null;
  onSelectTrail: (trail: TourismTrail | null) => void;
  onFlyToSpot: (spot: HeritageSpot) => void;
  onFocusChilseon: () => void;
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
          코스를 선택하면 3D 지형 위에 경로·경유지·고도 프로필이 표시됩니다.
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
                {active && <ElevationSparkline trail={trail} />}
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
    </div>
  );
}
