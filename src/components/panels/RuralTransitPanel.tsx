"use client";

import { useMemo } from "react";
import { Section, Badge } from "@/components/ui";
import {
  HAMYANG_HAPPY_TAXI,
  HAMYANG_INFRA_PROJECTS,
  HAMYANG_INTERCITY_ROUTES,
  HAMYANG_TERMINAL,
  getUpcomingMarketDays,
  type SafetyTone,
  type UpcomingMarket,
} from "@/lib/mountainSafety";

const TONE_BADGE: Record<SafetyTone, "ok" | "warn" | "danger" | "info"> = {
  ok: "ok",
  warn: "warn",
  danger: "danger",
  info: "info",
};

export default function RuralTransitPanel({
  onFocusMarket,
  onFocusTerminal,
}: {
  onFocusMarket: (m: UpcomingMarket) => void;
  onFocusTerminal: () => void;
}) {
  const markets = useMemo(() => getUpcomingMarketDays(), []);

  return (
    <div className="space-y-4">
      {/* 1. 함양 5일장 자동 달력 */}
      <Section title="함양 5일장 일정">
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {markets.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onFocusMarket(m)}
              className={`press flex flex-col gap-0.5 rounded-[var(--radius)] border px-3 py-2 text-left transition hover:border-[var(--brand)]/50 ${
                m.isToday
                  ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[12.5px] font-extrabold text-[var(--text)]">
                  {m.name}
                </span>
                <Badge tone={m.isToday ? "ok" : "info"}>{m.nextLabel}</Badge>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                {m.dong} · 매월 끝자리 {m.daysLabel}
              </span>
            </button>
          ))}
        </div>
      </Section>

      {/* 2. 시외버스 주요 노선 */}
      <Section
        title="시외버스 · 100원 행복택시"
        right={
          <a
            href={HAMYANG_TERMINAL.bookingUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[11px] font-bold text-[var(--brand)] hover:underline"
          >
            버스타고 예매 ↗
          </a>
        }
      >
        <button
          type="button"
          onClick={onFocusTerminal}
          className="press mb-2.5 flex w-full items-center justify-between rounded-[var(--radius)] bg-[var(--surface-2)] px-3 py-2 text-left transition hover:bg-[var(--surface-3)]"
        >
          <div>
            <p className="text-[12.5px] font-extrabold text-[var(--text)]">
              {HAMYANG_TERMINAL.name}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{HAMYANG_TERMINAL.addr}</p>
          </div>
          <span className="shrink-0 text-[11px] font-bold text-[var(--brand)]">지도 →</span>
        </button>

        <ul className="divide-y divide-[var(--border)] rounded-[var(--radius)] border border-[var(--border)] px-3">
          {HAMYANG_INTERCITY_ROUTES.map((r) => (
            <li key={r.dest} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="text-[12.5px] font-extrabold text-[var(--text)]">{r.dest}</p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">{r.via}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="tnum text-[12px] font-bold text-[var(--text)]">{r.duration}</p>
                <p className="text-[10.5px] text-[var(--text-faint)]">{r.freq}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* 100원 행복택시 안내 */}
        <div className="mt-3 rounded-[var(--radius)] border border-[#0ea5e9]/30 bg-[#e0f2fe]/60 px-3 py-2.5 dark:border-sky-500/30 dark:bg-sky-950/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-extrabold text-[var(--text)]">
              {HAMYANG_HAPPY_TAXI.title}
            </span>
            <Badge tone="info">{HAMYANG_HAPPY_TAXI.fare}</Badge>
          </div>
          <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-muted)]">
            {HAMYANG_HAPPY_TAXI.coverage} ({HAMYANG_HAPPY_TAXI.effectiveSince} 시행) ·{" "}
            {HAMYANG_HAPPY_TAXI.desc}
          </p>
          <p className="mt-1 text-[10.5px] text-[var(--text-faint)]">
            문의: {HAMYANG_HAPPY_TAXI.inquiry}
          </p>
        </div>
      </Section>

      {/* 3. 광역 교통망 진행 현황 */}
      <Section title="함양 광역 교통망 현황">
        <ul className="space-y-2">
          {HAMYANG_INFRA_PROJECTS.map((p) => (
            <li
              key={p.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[12.5px] font-extrabold text-[var(--text)]">
                  {p.name}
                </span>
                <Badge tone={TONE_BADGE[p.tone]}>{p.status}</Badge>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
                {p.date} · {p.desc}
              </p>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
