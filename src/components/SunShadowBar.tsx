"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { azimuthToCardinal8Ko, formatKstHm, getHamyangAstronomy } from "@/lib/astronomy";
import {
  computeShadowMetrics,
  dateForKstMinutes,
  formatMinutesHm,
  kstMinutesNow,
} from "@/lib/sunShadows";
import type { LightingMood } from "@/lib/map3d";

const MIN_TIME = 360; // 06:00
const MAX_TIME = 1170; // 19:30

export default function SunShadowBar({
  open,
  onClose,
  sunShadows,
  onToggleSunShadows,
  sunTimeMin,
  onChangeSunTimeMin,
  sunPlaying,
  onToggleSunPlaying,
  lightingMood,
  avoidBottomCard = false,
}: {
  open: boolean;
  onClose: () => void;
  sunShadows: boolean;
  onToggleSunShadows: () => void;
  sunTimeMin: number | null;
  onChangeSunTimeMin: (min: number | null) => void;
  sunPlaying: boolean;
  onToggleSunPlaying: () => void;
  lightingMood: LightingMood;
  avoidBottomCard?: boolean;
}) {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (!open || sunTimeMin != null) return;
    const id = window.setInterval(() => setTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [open, sunTimeMin]);

  if (!open) return null;

  const liveNow = new Date(tick);
  const liveMin = kstMinutesNow(liveNow);
  const effectiveMin = sunTimeMin ?? liveMin;
  const sliderVal = Math.max(MIN_TIME, Math.min(MAX_TIME, effectiveMin));
  const simDate = sunTimeMin != null ? dateForKstMinutes(sunTimeMin, liveNow) : liveNow;

  const astro = getHamyangAstronomy(simDate);
  const sun = astro.sun;
  const sunAzKo = azimuthToCardinal8Ko(sun.azimuthDeg);
  const sh = computeShadowMetrics(10, sun.azimuthDeg, sun.altitudeDeg);
  const sunsetMin = astro.sunEvents.set ? kstMinutesNow(astro.sunEvents.set) : 1045;
  const goldenMin = Math.max(MIN_TIME, Math.min(MAX_TIME, sunsetMin - 25));

  const presets: { label: string; value: number | null }[] = [
    { label: "실시간", value: null },
    { label: "오전 9시", value: 540 },
    { label: "정오", value: 750 },
    { label: "오후 4시", value: 960 },
    { label: "일몰 전", value: goldenMin },
  ];

  return (
    <section
      aria-label="태양 및 그림자 시뮬레이터"
      className={`glass pop-in absolute left-1/2 z-30 w-[min(440px,calc(100vw-20px))] -translate-x-1/2 rounded-[var(--radius-xl)] px-3.5 py-2.5 transition-all duration-200 ${
        avoidBottomCard
          ? "top-[calc(112px+env(safe-area-inset-top,0px))]"
          : "bottom-[calc(var(--dock-h)+28px)] sm:bottom-[calc(var(--dock-h)+24px)]"
      }`}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Icon name="sun" size={14} strokeWidth={2.1} />
          </span>
          <h2 className="truncate text-[12.5px] font-extrabold text-[var(--text)]">
            태양 · 그림자 시뮬레이터
          </h2>
          <span className="tnum shrink-0 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--text-muted)]">
            {sunTimeMin == null ? `실시간 ${formatMinutesHm(liveMin)}` : `${formatMinutesHm(sunTimeMin)} (시뮬)`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-pressed={sunShadows}
            onClick={onToggleSunShadows}
            className={`press rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition ${
              sunShadows
                ? "brand-fill"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]"
            }`}
          >
            {sunShadows ? "그림자 켜짐" : "그림자 꺼짐"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="시뮬레이터 닫기"
            className="press grid h-7 w-7 place-items-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      </div>

      {/* 방위 · 고도 · 그림자 방향/배율 */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
        {sun.altitudeDeg > 0.5 && sh ? (
          <>
            <span className="tnum rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[var(--text)]">
              태양 {Math.round(sun.azimuthDeg)}° ({sunAzKo})
            </span>
            <span className="tnum rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[var(--text)]">
              고도 {Math.round(sun.altitudeDeg)}°
            </span>
            <span className="tnum rounded-md bg-amber-500/12 px-2 py-0.5 font-bold text-amber-800 dark:text-amber-300">
              그림자 {sh.cardinalKo}쪽 · 높이의 {sh.ratio.toFixed(1)}×
            </span>
          </>
        ) : (
          <span className="tnum rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[var(--text-muted)]">
            야간 · 일출 {formatKstHm(astro.sunEvents.rise)} / 일몰 {formatKstHm(astro.sunEvents.set)}
          </span>
        )}
        {lightingMood !== "auto" && sunTimeMin != null && (
          <span className="text-[10px] text-[var(--text-faint)]">
            · 자동 조명 권장
          </span>
        )}
      </div>

      {/* 슬라이더 + 재생 버튼 */}
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSunPlaying}
          aria-pressed={sunPlaying}
          aria-label={sunPlaying ? "태양 이동 정지" : "태양 이동 재생"}
          className={`press flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-extrabold transition ${
            sunPlaying
              ? "brand-fill"
              : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--brand)]/45"
          }`}
        >
          <span aria-hidden>{sunPlaying ? "⏸" : "▶"}</span>
          <span>{sunPlaying ? "정지" : "재생"}</span>
        </button>

        <span className="tnum text-[10.5px] font-bold text-[var(--text-faint)]">06:00</span>
        <input
          type="range"
          min={MIN_TIME}
          max={MAX_TIME}
          step={5}
          value={sliderVal}
          onChange={(e) => onChangeSunTimeMin(Number(e.target.value))}
          aria-label="시뮬레이션 시각"
          className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--brand)]"
        />
        <span className="tnum text-[10.5px] font-bold text-[var(--text-faint)]">19:30</span>
      </div>

      {/* 빠른 시간 프리셋 */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {presets.map((pt) => {
          const active =
            pt.value == null
              ? sunTimeMin == null
              : sunTimeMin != null && Math.abs(sunTimeMin - pt.value) <= 3;
          return (
            <button
              key={pt.label}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeSunTimeMin(pt.value)}
              className={`press rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                active
                  ? "brand-fill"
                  : "border-[var(--border)] bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {pt.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
