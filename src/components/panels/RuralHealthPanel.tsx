"use client";

import { useMemo, useState } from "react";
import { Section, Badge } from "@/components/ui";
import {
  HAMYANG_HEALTH_CENTERS,
  REGIONAL_EMERGENCY_TRANSFERS,
  type HealthCenter,
  type RegionalEmergencyTransfer,
} from "@/lib/ruralLife";

export default function RuralHealthPanel({
  onFocusHealthCenter,
  onFocusEmergencyTransfer,
}: {
  onFocusHealthCenter: (hc: HealthCenter) => void;
  onFocusEmergencyTransfer: (er: RegionalEmergencyTransfer) => void;
}) {
  const [dongQuery, setDongQuery] = useState("");

  const centers = useMemo(() => {
    const q = dongQuery.trim().toLowerCase();
    if (!q) return HAMYANG_HEALTH_CENTERS;
    return HAMYANG_HEALTH_CENTERS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dong.toLowerCase().includes(q) ||
        c.addr.toLowerCase().includes(q),
    );
  }, [dongQuery]);

  return (
    <div className="space-y-4">
      {/* 1. 권역 응급·상급병원 이송 시간 */}
      <Section title="권역 응급·상급병원 이송 참고">
        <ul className="space-y-1.5">
          {REGIONAL_EMERGENCY_TRANSFERS.map((er) => (
            <li
              key={er.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onFocusEmergencyTransfer(er)}
                  className="min-w-0 flex-1 truncate text-left text-[12.5px] font-extrabold text-[var(--text)] hover:text-[var(--brand)]"
                >
                  {er.name}
                </button>
                <Badge tone={er.inHamyang ? "ok" : "info"}>차량 {er.driveMin}</Badge>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="truncate">
                  {er.role} · 약 {er.km}km
                </span>
                <a
                  href={`tel:${er.phone}`}
                  className="tnum shrink-0 font-bold text-[var(--brand)] hover:underline"
                >
                  {er.phone}
                </a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-[10.5px] text-[var(--text-faint)]">
          함양군청 기준 차량 예상 소요시간이며, 중증 응급 시 즉시 119에 신고하세요.
        </p>
      </Section>

      {/* 2. 함양군보건소 · 10개 면 보건지소 */}
      <Section title={`보건소 · 면 보건지소 (${HAMYANG_HEALTH_CENTERS.length}곳)`}>
        <div className="mb-2.5 flex items-center gap-2">
          <input
            type="search"
            value={dongQuery}
            onChange={(e) => setDongQuery(e.target.value)}
            placeholder="읍·면 또는 보건지소 검색"
            aria-label="보건지소 검색"
            className="h-9 min-w-0 flex-1 rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[12px] text-[var(--text)] placeholder:text-[var(--text-faint)] focus:border-[var(--brand)] focus:outline-none"
          />
          <a
            href="tel:055-960-8080"
            className="press shrink-0 rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text)] hover:bg-[var(--surface-3)]"
            title="함양군치매안심센터 전화"
          >
            치매 8080
          </a>
        </div>

        <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
          {centers.map((hc) => (
            <li
              key={hc.id}
              className="flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 transition hover:bg-[var(--surface-2)]"
            >
              <button
                type="button"
                onClick={() => onFocusHealthCenter(hc)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[12.5px] font-extrabold text-[var(--text)]">
                    {hc.name}
                  </span>
                  <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                    {hc.dong}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                  {hc.note ?? hc.addr}
                </p>
              </button>
              <a
                href={`tel:${hc.phone}`}
                aria-label={`${hc.name} 전화 ${hc.phone}`}
                className="tnum shrink-0 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[10.5px] font-bold text-[var(--brand)] hover:bg-[var(--surface-2)]"
              >
                {hc.phone.replace("055-", "")}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10.5px] text-[var(--text-faint)]">
          출처: 보건복지부 전국 지역보건의료기관 현황(2025.12.31) · 진료 요일·예방접종은 방문 전 전화 확인
        </p>
      </Section>
    </div>
  );
}
