"use client";

import { useMemo, useState } from "react";
import { Section, Badge } from "@/components/ui";
import {
  HAMYANG_RURAL_ESSENTIALS,
  HAMYANG_SETTLEMENT_PROGRAMS,
  RURAL_ESSENTIAL_LABEL,
  type RuralEssential,
  type RuralEssentialKind,
} from "@/lib/ruralLife";

export default function RuralEssentialsPanel({
  onFocusEssential,
}: {
  onFocusEssential: (item: RuralEssential) => void;
}) {
  const [tab, setTab] = useState<RuralEssentialKind | "all">("all");

  const items = useMemo(
    () =>
      tab === "all"
        ? HAMYANG_RURAL_ESSENTIALS
        : HAMYANG_RURAL_ESSENTIALS.filter((x) => x.kind === tab),
    [tab],
  );

  const count = (k: RuralEssentialKind) =>
    HAMYANG_RURAL_ESSENTIALS.filter((x) => x.kind === k).length;

  return (
    <div className="space-y-4">
      {/* 1. 면 단위 필수생활 거점 */}
      <Section title={`면 단위 필수생활 · 교육 (${HAMYANG_RURAL_ESSENTIALS.length}곳)`}>
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: `전체 ${HAMYANG_RURAL_ESSENTIALS.length}` },
              { id: "kiosk", label: `무인발급기 ${count("kiosk")}` },
              { id: "fuel", label: `주유소·LPG ${count("fuel")}` },
              { id: "school", label: `작은학교 ${count("school")}` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`press rounded-[var(--radius-full)] px-2.5 py-1 text-[11.5px] font-bold transition ${
                tab === t.id
                  ? "brand-fill border"
                  : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <ul className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onFocusEssential(item)}
                className="press flex w-full items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-2)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[12.5px] font-extrabold text-[var(--text)]">
                      {item.name}
                    </span>
                    <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                      {item.dong}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                    {item.detail}
                  </p>
                </div>
                <span className="shrink-0 text-[10.5px] font-bold text-[var(--brand)]">
                  {RURAL_ESSENTIAL_LABEL[item.kind]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Section>

      {/* 2. 정주 · 귀농 · 교육 지원 패키지 */}
      <Section title="함양 정주 · 귀농 · 교육 지원">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {HAMYANG_SETTLEMENT_PROGRAMS.map((p) => (
            <div
              key={p.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-2)]/70 px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-extrabold text-[var(--text)]">{p.title}</span>
                <Badge tone="info">{p.tag}</Badge>
              </div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-muted)]">{p.desc}</p>
              <p className="mt-1 text-[10.5px] text-[var(--text-faint)]">문의: {p.contact}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
