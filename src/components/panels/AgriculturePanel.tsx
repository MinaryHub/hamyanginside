"use client";

import { useMemo, useState } from "react";
import { Section, Badge, LiveDot } from "@/components/ui";
import {
  AGRI_CALENDAR,
  AGRI_CROP_GROUPS,
  AGRI_KIND_LABEL,
  AGRI_OVERVIEW,
  AGRI_SPECIALTIES,
  HAMYANG_AGRI_FACILITIES,
  computeAgriWeatherAdvisories,
  type AgriFacility,
  type AgriFacilityKind,
} from "@/lib/agriculture";
import {
  ALTITUDE_ECOLOGY_BANDS,
  SANSAM_SEASON_STAGE,
  type AltitudeEcologyBand,
} from "@/lib/jirisanSansam";
import { resolveHamyangSeason, type HamyangSeason } from "@/lib/scenery";
import { getUpcomingMarketDays } from "@/lib/mountainSafety";
import type { ApiEnvelope, WeatherPayload } from "@/lib/types";

const TONE_BADGE: Record<"ok" | "warn" | "danger" | "info", "ok" | "warn" | "danger" | "info"> = {
  ok: "ok",
  warn: "warn",
  danger: "danger",
  info: "info",
};

const KIND_EMOJI: Record<AgriFacilityKind, string> = {
  tech: "🚜",
  apc: "📦",
  market: "🛒",
};

const QUICK_LINKS = [
  { label: "함양군농업기술센터", url: "https://www.hygn.go.kr/00440/00450.web" },
  { label: "함양군청 누리집", url: "https://www.hygn.go.kr" },
];

export default function AgriculturePanel({
  weather,
  season = "auto",
  onFocusFacility,
  onFocusAltitudeBand,
  onOpenAgriNews,
}: {
  weather?: ApiEnvelope<WeatherPayload>;
  season?: HamyangSeason;
  onFocusFacility: (facility: AgriFacility) => void;
  onFocusAltitudeBand?: (band: AltitudeEcologyBand) => void;
  onOpenAgriNews: () => void;
}) {
  const [kindTab, setKindTab] = useState<AgriFacilityKind | "all">("all");
  const resolvedSeason = resolveHamyangSeason(season);
  const sansamStage = SANSAM_SEASON_STAGE[resolvedSeason];

  const advisories = useMemo(
    () => computeAgriWeatherAdvisories(weather?.ok ? weather.data : null),
    [weather],
  );

  const facilities = useMemo(
    () =>
      kindTab === "all"
        ? HAMYANG_AGRI_FACILITIES
        : HAMYANG_AGRI_FACILITIES.filter((f) => f.kind === kindTab),
    [kindTab],
  );

  const maxCropTons = Math.max(...AGRI_CROP_GROUPS.map((g) => g.totalTons));

  return (
    <div className="space-y-4">
      {/* 0. 지리산 고도별 특산물 · 산양삼 생태 단면 */}
      <Section
        title="고도별 특산물 · 산양삼"
        right={<Badge tone="warn">{sansamStage.stage}</Badge>}
      >
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-2)]/70 p-2.5">
          <svg
            viewBox="0 -8 320 102"
            className="h-[92px] w-full overflow-visible"
            role="img"
            aria-label="해발 180m 분지 양파·쌀에서 500~950m 산양삼 벨트, 1,915m 지리산 천왕봉까지 이어지는 고도 단면도"
          >
            <defs>
              <linearGradient id="hy-eco-grad" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#ea580c" stopOpacity="0.34" />
                <stop offset="35%" stopColor="#dc2626" stopOpacity="0.28" />
                <stop offset="68%" stopColor="#d97706" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#0f766e" stopOpacity="0.42" />
              </linearGradient>
            </defs>
            <path
              d="M 6 88 L 6 76 Q 58 74 96 61 Q 148 48 192 34 Q 246 18 286 10 L 314 26 L 314 88 Z"
              fill="url(#hy-eco-grad)"
              stroke="#0f766e"
              strokeWidth="1.6"
              strokeOpacity="0.6"
            />
            {/* 산양삼 500~950m 황금 하이라이트 구간 */}
            <path
              d="M 152 46 Q 186 35 224 25 L 224 88 L 152 88 Z"
              fill="#f59e0b"
              fillOpacity="0.22"
              stroke="#d97706"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
            <text x="188" y="80" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#92400e">
              산양삼 적지
            </text>
            {/* 대표 지점 */}
            <circle cx="42" cy="74" r="4" fill="#ea580c" stroke="#fff" strokeWidth="1.5" />
            <text x="42" y="64" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor">
              양파·쌀
            </text>
            <circle cx="116" cy="56" r="4" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
            <text x="116" y="46" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor">
              사과·오미자
            </text>
            <circle cx="192" cy="34" r="5" fill="#d97706" stroke="#fff" strokeWidth="1.6" />
            <text x="192" y="23" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b45309">
              산양삼
            </text>
            <circle cx="286" cy="10" r="4.5" fill="#0f766e" stroke="#fff" strokeWidth="1.5" />
            <text x="272" y="2" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0f766e">
              천왕봉 1,915m
            </text>
          </svg>
          <p className="mt-1 text-[10.5px] leading-snug text-[var(--text-muted)]">
            {sansamStage.detail}
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {ALTITUDE_ECOLOGY_BANDS.map((band) => (
              <button
                key={band.id}
                type="button"
                onClick={() => onFocusAltitudeBand?.(band)}
                className={`press rounded-[var(--radius)] border px-2.5 py-1.5 text-left transition ${
                  band.highlight
                    ? "border-amber-500/60 bg-amber-50/75 hover:bg-amber-100/70 dark:bg-amber-950/35"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]/45"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] font-extrabold text-[var(--text)]">
                    <span
                      aria-hidden
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ background: band.color }}
                    />
                    <span className="truncate">{band.cropLabel}</span>
                  </span>
                  <span className="tnum shrink-0 rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                    {band.eleRange}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[10.5px] text-[var(--text-muted)]">
                  {band.zoneLabel} · {band.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* 1. 실시간 영농 기상 체크 */}
      <Section
        title="실시간 영농 기상 체크"
        right={<LiveDot live={!!weather?.ok && !!weather.data.now} />}
      >
        {advisories.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {advisories.map((a) => (
              <div
                key={a.id}
                className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-2)]/75 px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-extrabold text-[var(--text)]">{a.label}</span>
                  <Badge tone={TONE_BADGE[a.tone]}>{a.status}</Badge>
                </div>
                <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-muted)]">
                  {a.detail}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[length:var(--text-xs)] text-[var(--text-muted)]">
            기상 정보를 불러오면 서리·습도·강풍·방제 유의 지표를 계산합니다.
          </p>
        )}
      </Section>

      {/* 2. 함양군 농업 현황 KPI */}
      <Section title="함양군 농업 · 임업 현황">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-3 py-2.5">
            <div className="text-[11px] font-bold text-[var(--text-faint)]">농경지 면적</div>
            <div className="tnum mt-0.5 text-[length:var(--text-lg)] font-extrabold">
              {AGRI_OVERVIEW.farmlandKm2} km²
            </div>
            <div className="tnum text-[11px] text-[var(--text-muted)]">
              전체의 {AGRI_OVERVIEW.farmlandSharePct}% · 임야 {AGRI_OVERVIEW.forestSharePct}%
            </div>
          </div>
          <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-3 py-2.5">
            <div className="text-[11px] font-bold text-[var(--text-faint)]">1차산업 GRDP 비중</div>
            <div className="tnum mt-0.5 text-[length:var(--text-lg)] font-extrabold text-[#15803d]">
              {AGRI_OVERVIEW.primaryGrdpPct}%
            </div>
            <div className="tnum text-[11px] text-[var(--text-muted)]">
              2차 {AGRI_OVERVIEW.secondaryGrdpPct}% · 3차 {AGRI_OVERVIEW.tertiaryGrdpPct}%
            </div>
          </div>
          <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-3 py-2.5">
            <div className="text-[11px] font-bold text-[var(--text-faint)]">산양삼 재배</div>
            <div className="tnum mt-0.5 text-[length:var(--text-lg)] font-extrabold">
              {AGRI_OVERVIEW.wildGinsengFarms}임가
            </div>
            <div className="tnum text-[11px] text-[var(--text-muted)]">
              약 {AGRI_OVERVIEW.wildGinsengAreaHa.toLocaleString("ko-KR")} ha
            </div>
          </div>
          <div className="rounded-[var(--radius)] bg-[var(--surface-2)] px-3 py-2.5">
            <div className="text-[11px] font-bold text-[var(--text-faint)]">평년 기후 (30년)</div>
            <div className="tnum mt-0.5 text-[length:var(--text-lg)] font-extrabold">
              {AGRI_OVERVIEW.annualAvgTempC}℃
            </div>
            <div className="tnum text-[11px] text-[var(--text-muted)]">
              연강수량 {AGRI_OVERVIEW.annualRainfallMm.toLocaleString("ko-KR")}mm
            </div>
          </div>
        </div>
        <p className="mt-2 text-[10.5px] text-[var(--text-faint)]">
          출처: {AGRI_OVERVIEW.source} ({AGRI_OVERVIEW.asOf})
        </p>
      </Section>

      {/* 3. 주요 작물 생산 현황 */}
      <Section title="주요 작물 생산 현황 (2022)">
        <ul className="space-y-2.5">
          {AGRI_CROP_GROUPS.map((g) => (
            <li key={g.id} className="rounded-[var(--radius)] border border-[var(--border)] p-2.5">
              <div className="flex items-center justify-between gap-2 text-[13px] font-extrabold">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden>{g.emoji}</span>
                  <span>{g.label}</span>
                </span>
                <span className="tnum text-[12px] text-[var(--text-muted)]">
                  {g.totalAreaHa.toLocaleString("ko-KR")} ha ·{" "}
                  <b className="text-[var(--text)]">{g.totalTons.toLocaleString("ko-KR")}톤</b>
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(8, (g.totalTons / maxCropTons) * 100)}%`,
                    background: g.color,
                  }}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {g.items.map((it) => (
                  <span
                    key={it.name}
                    className="tnum rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-muted)]"
                    title={it.note}
                  >
                    {it.name} {it.productionTons.toLocaleString("ko-KR")}톤
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {AGRI_SPECIALTIES.map((s) => (
            <span
              key={s.name}
              title={s.desc}
              className="inline-flex items-center gap-1 rounded-full border border-[#15803d]/25 bg-[#e3f5e8] px-2.5 py-1 text-[11.5px] font-bold text-[#14532d] dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <span>{s.name}</span>
              <span className="text-[10px] opacity-75">{s.tag}</span>
            </span>
          ))}
        </div>
      </Section>

      {/* 4. 함양 농업 거점 시설 */}
      <Section title={`함양 농업 거점 시설 (${HAMYANG_AGRI_FACILITIES.length}곳)`}>
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: `전체 ${HAMYANG_AGRI_FACILITIES.length}` },
              { id: "tech", label: "기술·임대" },
              { id: "apc", label: "산지유통" },
              { id: "market", label: "로컬·장터" },
            ] as const
          ).map((t) => {
            const on = kindTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => setKindTab(t.id)}
                className={`press min-h-[30px] rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold transition ${
                  on
                    ? "brand-fill"
                    : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--text-muted)] hover:border-[var(--brand)]/40 hover:text-[var(--text)]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <ul className="divide-y divide-[var(--border)]">
          {facilities.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => onFocusFacility(f)}
                className="flex w-full items-start gap-2.5 py-2.5 text-left transition hover:bg-[var(--surface-2)]/70"
              >
                <span aria-hidden className="mt-0.5 text-[17px] leading-none">
                  {KIND_EMOJI[f.kind]}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[length:var(--text-sm)] font-extrabold text-[var(--text)]">
                      {f.name}
                    </span>
                    <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                      {f.dong}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                    {AGRI_KIND_LABEL[f.kind]} · {f.specialty}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-faint)]">
                    {f.addr}
                    {f.phone ? ` · ${f.phone}` : ""}
                  </p>
                </div>
                <span className="shrink-0 pt-1 text-[11px] font-bold text-[var(--brand)]">
                  지도 →
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Section>

      {/* 4.5. 함양 5일장 자동 달력 */}
      <Section title="함양 5일장 일정">
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {getUpcomingMarketDays().map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                onFocusFacility({
                  id: m.id,
                  name: `${m.name} (${m.daysLabel})`,
                  kind: "market",
                  dong: m.dong,
                  lat: m.lat,
                  lng: m.lng,
                  addr: m.addr,
                  phone: "",
                  specialty: `매월 끝자리 ${m.daysLabel}`,
                })
              }
              className={`press flex flex-col gap-0.5 rounded-[var(--radius)] border px-3 py-2 text-left transition hover:border-[var(--brand)]/50 ${
                m.isToday
                  ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[12px] font-extrabold text-[var(--text)]">
                  {m.name}
                </span>
                <Badge tone={m.isToday ? "ok" : "info"}>{m.nextLabel}</Badge>
              </div>
              <span className="text-[10.5px] text-[var(--text-muted)]">
                {m.dong} · {m.daysLabel}
              </span>
            </button>
          ))}
        </div>
      </Section>

      {/* 5. 제철 출하·축제 캘린더 & 바로가기 */}
      <Section title="제철 출하 · 농특산물 축제">
        <ul className="space-y-1.5">
          {AGRI_CALENDAR.map((c) => (
            <li
              key={c.period}
              className="flex items-center gap-2.5 rounded-[var(--radius)] bg-[var(--surface-2)]/70 px-3 py-2 text-[12px]"
            >
              <span className="tnum w-11 shrink-0 font-extrabold text-[#15803d] dark:text-emerald-400">
                {c.period}
              </span>
              <span className="min-w-0 flex-1 font-bold text-[var(--text)]">{c.title}</span>
              <span className="shrink-0 text-[11px] text-[var(--text-faint)]">{c.area}</span>
            </li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={onOpenAgriNews}
            className="brand-fill press inline-flex min-h-[34px] items-center rounded-full border px-3 text-[11.5px] font-bold"
          >
            함양 농업 뉴스 보기 →
          </button>
          {QUICK_LINKS.map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noreferrer noopener"
              className="press inline-flex min-h-[34px] items-center rounded-full border border-[var(--border)] bg-[var(--surface-2)]/80 px-3 text-[11.5px] font-bold text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]"
            >
              {l.label} ↗
            </a>
          ))}
        </div>
      </Section>
    </div>
  );
}
