"use client";

import { useMemo } from "react";
import { Section, Badge, LiveDot } from "@/components/ui";
import {
  HAMYANG_MOUNTAIN_PASSES,
  SAFETY_CONTACTS,
  computeMountainSafety,
  computePassCondition,
  type MountainPass,
  type SafetyTone,
} from "@/lib/mountainSafety";
import type { ApiEnvelope, WeatherPayload } from "@/lib/types";

const TONE_BADGE: Record<SafetyTone, "ok" | "warn" | "danger" | "info"> = {
  ok: "ok",
  warn: "warn",
  danger: "danger",
  info: "info",
};

export default function MountainSafetyPanel({
  weather,
  onFocusPass,
}: {
  weather?: ApiEnvelope<WeatherPayload>;
  onFocusPass: (pass: MountainPass) => void;
}) {
  const weatherData = weather?.ok ? weather.data : null;

  const advisories = useMemo(
    () => computeMountainSafety(weatherData),
    [weatherData],
  );

  const passRows = useMemo(
    () =>
      HAMYANG_MOUNTAIN_PASSES.map((pass) => ({
        pass,
        cond: computePassCondition(pass, weatherData),
      })),
    [weatherData],
  );

  return (
    <Section
      title="산간 안전 · 고개 결빙 · 산불"
      right={<LiveDot live={!!weatherData?.now} />}
    >
      <div className="space-y-3">
        {/* 1. 산불 · 계곡 · 고개 종합 */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {advisories.map((a) => (
            <div
              key={a.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-2)]/75 px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11.5px] font-extrabold text-[var(--text)]">{a.label}</span>
                <Badge tone={TONE_BADGE[a.tone]}>{a.status}</Badge>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
                {a.detail}
              </p>
            </div>
          ))}
        </div>

        {/* 2. 주요 산간 고개별 추정 기온·결빙 */}
        <div>
          <p className="mb-1.5 text-[11.5px] font-extrabold text-[var(--text-muted)]">
            함양 주요 산간 고개 (기상 표준감률 0.65℃/100m 추정)
          </p>
          <ul className="space-y-1.5">
            {passRows.map(({ pass, cond }) => (
              <li key={pass.id}>
                <button
                  type="button"
                  onClick={() => onFocusPass(pass)}
                  className="press flex w-full flex-col gap-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-2)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[12.5px] font-extrabold text-[var(--text)]">
                      {pass.name}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {cond.estTempC != null && (
                        <span className="tnum text-[12px] font-extrabold text-[var(--text)]">
                          {cond.estTempC.toFixed(1)}℃
                        </span>
                      )}
                      <Badge tone={TONE_BADGE[cond.tone]}>{cond.status}</Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
                    <span className="tnum font-semibold">해발 {pass.elevationM}m</span>
                    <span>· {pass.road}</span>
                    <span>· {pass.borderNote}</span>
                  </div>
                  <p className="text-[11px] leading-snug text-[var(--text-faint)]">
                    {cond.detail}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* 3. 산림·재난 긴급 연락처 */}
        <div className="grid grid-cols-2 gap-1.5">
          {SAFETY_CONTACTS.map((c) => (
            <a
              key={c.label}
              href={`tel:${c.phone}`}
              className="press flex flex-col rounded-[var(--radius)] bg-[var(--surface-2)] px-2.5 py-2 transition hover:bg-[var(--surface-3)]"
            >
              <span className="text-[10.5px] font-bold text-[var(--text-muted)]">{c.label}</span>
              <span className="tnum text-[12.5px] font-extrabold text-[var(--brand)]">
                {c.phone}
              </span>
              <span className="text-[10px] text-[var(--text-faint)]">{c.role}</span>
            </a>
          ))}
        </div>
        <p className="text-[10.5px] text-[var(--text-faint)]">
          고개 기온은 함양읍 실황(해발 180m 기준)에서 고도차로 계산한 참고값이며, 실제 노면 통제 여부는 경찰·군청 안내를 확인하세요.
        </p>
      </div>
    </Section>
  );
}
