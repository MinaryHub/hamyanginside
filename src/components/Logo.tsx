/**
 * 함양 인사이드 브랜드 로고 — 지리산 능선 · 일출 태양 · 위천 강물 · 산삼(5엽·3열매) 엠블럼.
 *
 * 인라인 SVG로 렌더링해 오프라인·샌드박스 환경에서도 선명하게 표시된다.
 */
export default function Logo({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-[2px] shadow-[0_1px_2px_rgba(15,23,42,0.14)] ring-1 ring-black/5 dark:ring-white/15 ${className ?? ""}`}
      style={{ width: size, height: size }}
      aria-label="함양 인사이드"
      role="img"
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="hy-sky" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="60%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0f766e" />
          </linearGradient>
          <linearGradient id="hy-mtn-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id="hy-mtn-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="url(#hy-sky)" />
        {/* 천왕봉 일출 */}
        <circle cx="44" cy="18" r="9.5" fill="#fbbf24" fillOpacity="0.28" />
        <circle cx="44" cy="18" r="6.4" fill="#fbbf24" />
        {/* 지리산 · 백두대간 능선 */}
        <path d="M4 44 L21 24 L33 36 L45 21 L60 42 L60 58 L4 58 Z" fill="url(#hy-mtn-back)" />
        <path d="M4 48 Q20 31 33 39 T60 39 L60 60 L4 60 Z" fill="url(#hy-mtn-front)" />
        {/* 위천 강물 */}
        <path d="M6 52 Q22 44 37 51 T58 47 L58 60 L6 60 Z" fill="#7dd3fc" fillOpacity="0.92" />
        {/* 산삼(5엽 · 붉은 열매 3알) 시그니처 포인트 */}
        <g transform="translate(17 34)">
          <path d="M0 10 L0 1" stroke="#dcfce7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M0 6 C-4 5.5 -6.5 3 -7.5 0.5 C-4.2 0.8 -1.6 2.6 0 6 Z" fill="#fef3c7" />
          <path d="M0 6 C4 5.5 6.5 3 7.5 0.5 C4.2 0.8 1.6 2.6 0 6 Z" fill="#fef3c7" />
          <path d="M0 8.2 C-3 8.2 -5.2 9.2 -6.2 11 C-3.6 11 -1.3 10 0 8.2 Z" fill="#fde68a" />
          <path d="M0 8.2 C3 8.2 5.2 9.2 6.2 11 C3.6 11 1.3 10 0 8.2 Z" fill="#fde68a" />
          <circle cx="0" cy="-1.2" r="1.8" fill="#dc2626" />
          <circle cx="-2.2" cy="0.2" r="1.5" fill="#ef4444" />
          <circle cx="2.2" cy="0.2" r="1.5" fill="#ef4444" />
        </g>
      </svg>
    </span>
  );
}
