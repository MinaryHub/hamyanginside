"use client";

import { useMemo, useState } from "react";
import { Badge, Section } from "@/components/ui";
import {
  FUTURE_VISION_HUBS,
  VISION_PILLAR_META,
  VISION_STAGE_META,
  type FutureVisionHub,
  type VisionPillar,
} from "@/lib/futureVision";
import { OREUGO_15_PEAKS, type OreuGoPeak } from "@/lib/scenery";

const MAX_PEAK_ELE_M = 1915;

export default function FutureVisionPanel({
  isTwinMood,
  onOverview,
  onToggleTwin,
  onSelectHub,
  onSelectPeak,
}: {
  isTwinMood: boolean;
  onOverview: () => void;
  onToggleTwin: () => void;
  onSelectHub: (hub: FutureVisionHub) => void;
  onSelectPeak: (peak: OreuGoPeak) => void;
}) {
  const [pillarTab, setPillarTab] = useState<VisionPillar | "all">("all");

  const hubs = useMemo(
    () =>
      pillarTab === "all"
        ? FUTURE_VISION_HUBS
        : FUTURE_VISION_HUBS.filter((h) => h.pillar === pillarTab),
    [pillarTab],
  );

  return (
    <div className="space-y-4">
      {/* 1. 천년 유산 → 2026 도약 → 2030+ 미래상 타임라인 */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(15,118,110,0.10),rgba(217,119,6,0.08))] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold tracking-tight text-[var(--brand)]">
            함양 지역색 · 미래 성장 로드맵
          </span>
          <span className="tnum rounded-full bg-[var(--surface)]/80 px-2 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
            거점 {FUTURE_VISION_HUBS.length} · 명산 15
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {[
            {
              era: "천년 유산",
              title: "대관림·선비",
              sub: "상림~하림·남계서원",
              color: "#10b981",
            },
            {
              era: "2026 도약",
              title: "동서 고속축",
              sub: "함양~울산 12.02 개통",
              color: "#0f766e",
            },
            {
              era: "2030+ 미래",
              title: "십자 철도·물류",
              sub: "달빛철도·투자선도지구",
              color: "#d97706",
            },
          ].map((step) => (
            <div
              key={step.era}
              className="rounded-[var(--radius)] border border-[var(--border)]/80 bg-[var(--surface)]/90 px-2 py-2"
            >
              <span
                className="inline-block rounded px-1.5 py-0.5 text-[9.5px] font-extrabold text-white"
                style={{ background: step.color }}
              >
                {step.era}
              </span>
              <p className="mt-1 text-[11.5px] font-extrabold text-[var(--text)]">{step.title}</p>
              <p className="mt-0.5 text-[10px] leading-tight text-[var(--text-muted)]">{step.sub}</p>
            </div>
          ))}
        </div>

        <div className="mt-2.5 flex gap-1.5">
          <button
            type="button"
            onClick={onOverview}
            className="brand-fill press flex-1 rounded-[var(--radius)] px-2.5 py-2 text-[11.5px] font-extrabold"
          >
            전체 미래축 한눈에
          </button>
          <button
            type="button"
            aria-pressed={isTwinMood}
            onClick={onToggleTwin}
            className={`press flex-1 rounded-[var(--radius)] border px-2.5 py-2 text-[11.5px] font-extrabold transition ${
              isTwinMood
                ? "border-[#2dd4bf] bg-[#04201c] text-[#5eead4]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--brand)]/50"
            }`}
          >
            {isTwinMood ? "디지털 트윈 켜짐" : "미래 디지털 트윈 조명"}
          </button>
        </div>
      </div>

      {/* 2. 4대 전략축 거점 카드 */}
      <Section title={`함양 미래 전략 거점 (${hubs.length}곳)`}>
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={pillarTab === "all"}
            onClick={() => setPillarTab("all")}
            className={`press rounded-[var(--radius-full)] px-2.5 py-1 text-[11px] font-bold transition ${
              pillarTab === "all"
                ? "brand-fill border"
                : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            전체 {FUTURE_VISION_HUBS.length}
          </button>
          {(Object.keys(VISION_PILLAR_META) as VisionPillar[]).map((pid) => {
            const meta = VISION_PILLAR_META[pid];
            const active = pillarTab === pid;
            return (
              <button
                key={pid}
                type="button"
                aria-pressed={active}
                onClick={() => setPillarTab(pid)}
                className={`press rounded-[var(--radius-full)] px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? "brand-fill border"
                    : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {meta.shortLabel}
              </button>
            );
          })}
        </div>

        <ul className="space-y-2">
          {hubs.map((hub) => {
            const stage = VISION_STAGE_META[hub.stage];
            const pillar = VISION_PILLAR_META[hub.pillar];
            return (
              <li key={hub.id}>
                <button
                  type="button"
                  onClick={() => onSelectHub(hub)}
                  className="press flex w-full flex-col gap-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-left transition hover:border-[var(--brand)]/55 hover:bg-[var(--surface-2)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[12.5px] font-extrabold leading-snug text-[var(--text)]">
                      {hub.name}
                    </span>
                    <Badge tone={stage.tone}>{stage.label}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-[var(--text-muted)]">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: pillar.color }}
                      aria-hidden
                    />
                    <span>{pillar.shortLabel}</span>
                    <span>· {hub.dong}</span>
                    <span className="tnum">· {hub.period}</span>
                  </div>
                  <p className="text-[11px] leading-snug text-[var(--text-faint)]">{hub.desc}</p>
                </button>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* 3. 오르GO 함양 15대 명산 미니 탐색기 */}
      <Section
        title={`오르GO 함양 · 1,000m+ 명산 (${OREUGO_15_PEAKS.length}봉)`}
        right={
          <span className="text-[10.5px] font-semibold text-[var(--text-faint)]">
            누르면 3D 조망 이동
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-1.5">
          {OREUGO_15_PEAKS.map((peak) => {
            const pct = Math.max(24, Math.round((peak.eleM / MAX_PEAK_ELE_M) * 100));
            return (
              <button
                key={peak.id}
                type="button"
                onClick={() => onSelectPeak(peak)}
                className="press rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-left transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-2)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="tnum grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[10px] font-extrabold text-[var(--brand)]">
                      {peak.rank}
                    </span>
                    <span className="truncate text-[12px] font-extrabold text-[var(--text)]">
                      {peak.name}
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold text-[var(--text-faint)]">
                      {peak.dong}
                    </span>
                  </div>
                  <span className="tnum shrink-0 text-[11px] font-extrabold text-[var(--brand)]">
                    {peak.eleM.toLocaleString("ko-KR")}m
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: "linear-gradient(90deg, #0f766e, #d97706)",
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      <p className="rounded-[var(--radius)] bg-[var(--surface-2)] px-3 py-2 text-[10.5px] leading-relaxed text-[var(--text-faint)]">
        ※ 공공 계획 및 개통 현황 기준(함양~울산 고속도로 2026.12.02 함양~창녕 개통, 달빛철도 특별법 공포, 국토부 투자선도지구 선정, 제5차 국가철도망·도시생태축 복원 추진). 미래 역사·노선·물류 캠퍼스 3D 형상은 이해를 돕기 위한 개념 구상 연출입니다.
      </p>
    </div>
  );
}
