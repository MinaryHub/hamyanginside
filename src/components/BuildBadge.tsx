"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 화면 맨 아래 가운데의 아주 작은 표시 — 빌드 버전과 그 오른쪽의 방문자 수.
 *
 * 지도를 가리면 안 되므로 글자만, 흐리게, 누르지 못하게 띄운다.
 * 버전을 누르면(길게 보면) 빌드 시각이 툴팁으로 나온다.
 */
type VisitorCount = { today: number; total: number } | null;

const VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "0.0.0";
const SHA = process.env.NEXT_PUBLIC_BUILD_SHA ?? "dev";
const BUILT_AT = process.env.NEXT_PUBLIC_BUILT_AT ?? "";
/** 방문자 수 새로 고침 간격 */
const REFRESH_MS = 5 * 60_000;

/** GitHub 의 pushed_at 은 초 단위 숫자로 올 때가 있다 */
function builtLabel(raw: string): string {
  if (!raw) return "";
  const d = /^\d+$/.test(raw) ? new Date(Number(raw) * 1000) : new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const fmt = (n: number) => n.toLocaleString("ko-KR");

export default function BuildBadge({
  className = "",
  initialCount = null,
}: {
  className?: string;
  initialCount?: VisitorCount;
}) {
  const [count, setCount] = useState<VisitorCount>(initialCount);
  const lastPostAtRef = useRef(0);
  const hasInitial = initialCount != null;

  useEffect(() => {
    let alive = true;
    const load = () => {
      const reqAt = Date.now();
      fetch("/api/visit", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<VisitorCount>) : null))
        .then((v) => {
          if (!alive || !v || typeof v.total !== "number" || typeof v.today !== "number") return;
          if (reqAt < lastPostAtRef.current) return;
          setCount((cur) => (cur && v.total < cur.total ? cur : v));
        })
        .catch(() => {
          /* 숫자 하나 못 받았다고 화면이 흔들릴 이유는 없다 */
        });
    };
    const onVisit = (e: Event) => {
      const detail = (e as CustomEvent<VisitorCount>).detail;
      if (alive && detail && typeof detail.total === "number" && typeof detail.today === "number") {
        lastPostAtRef.current = Date.now();
        setCount((cur) => ({
          today: Math.max(0, detail.today),
          total: Math.max(cur?.total ?? 0, detail.total),
        }));
      }
    };
    window.addEventListener("hamyang:visit-count", onVisit);
    if (!hasInitial) load();
    const t = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.removeEventListener("hamyang:visit-count", onVisit);
      window.clearInterval(t);
    };
  }, [hasInitial]);

  const built = builtLabel(BUILT_AT);

  return (
    <div
      className={`pointer-events-none select-none whitespace-nowrap rounded-[var(--radius-full)] bg-[color-mix(in_srgb,var(--surface)_62%,transparent)] px-2 py-[3px] text-[10px] font-medium leading-none tracking-tight text-[var(--text-muted)] tabular-nums backdrop-blur-sm ${className}`}
    >
      <span
        className="pointer-events-auto cursor-default"
        title={built ? `빌드 ${built} (KST)` : undefined}
      >
        v{VERSION} · {SHA}
      </span>
      {count && (
        <span
          className="pointer-events-auto cursor-default"
          title={`오늘 방문자 ${fmt(count.today)}명 · 누적 방문자 ${fmt(count.total)}명`}
          aria-label={`오늘 방문자 ${count.today}명, 누적 방문자 ${count.total}명`}
        >
          <span className="mx-1.5 opacity-50">|</span>
          방문 오늘 {fmt(count.today)} · 누적 {fmt(count.total)}
        </span>
      )}
    </div>
  );
}
