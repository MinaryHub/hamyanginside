import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { SITE_URL } from "@/lib/site";
import { CHILSEON_RESERVATION_GUIDE, HAMYANG_TRAILS } from "@/lib/tourism";

export const metadata: Metadata = {
  title: "선비문화탐방로 · 지리산 둘레길 · 칠선계곡 안내 — 함양 인사이드",
  description:
    "화림동 선비문화탐방로(6.2km), 지리산 둘레길 3·4·5코스, 칠선계곡~천왕봉, 지안재~오도재 6개 코스와 칠선계곡 탐방예약제(5~6월·9~10월, 1일 60명)를 확인하세요.",
  alternates: { canonical: "/trails" },
  openGraph: {
    title: "함양 둘레길 · 선비문화탐방로 · 칠선계곡 — 함양 인사이드",
    description: "함양 6개 대표 트레일·드라이브 코스와 칠선계곡 탐방예약제 공식 안내",
    url: `${SITE_URL}/trails`,
    images: [{ url: "/og/trails.png", width: 1200, height: 630, alt: "함양 둘레길 및 선비문화탐방로" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "함양 둘레길 · 선비문화탐방로 · 칠선계곡 — 함양 인사이드",
    description: "화림동 정자길, 지리산 둘레길 3·4·5코스, 칠선계곡 예약 안내",
    images: ["/og/trails.png"],
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "함양 인사이드", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "둘레길 · 트레일", item: `${SITE_URL}/trails` },
      ],
    },
    {
      "@type": "ItemList",
      name: "함양 대표 트레일 · 둘레길 6코스",
      itemListElement: HAMYANG_TRAILS.map((t, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: t.name,
        description: `${t.distanceKm}km · ${t.duration} · ${t.desc}`,
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "지리산 칠선계곡 탐방예약제는 언제 열리나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: `${CHILSEON_RESERVATION_GUIDE.season}, ${CHILSEON_RESERVATION_GUIDE.days}, ${CHILSEON_RESERVATION_GUIDE.quota}으로 운영됩니다. 집결·출발은 ${CHILSEON_RESERVATION_GUIDE.depart}입니다.`,
          },
        },
        {
          "@type": "Question",
          name: "함양 선비문화탐방로 코스와 소요시간은 어떻게 되나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "거연정~군자정~동호정~농월정~안의 광풍루를 잇는 6.2km(난이도 쉬움, 약 2시간 30분) 코스입니다.",
          },
        },
      ],
    },
  ],
};

export default function TrailsPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-5 pb-20 pt-6 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <nav className="flex items-center gap-2">
        <Link href="/" className="flex items-center gap-2">
          <Logo size={24} />
          <span className="text-[length:var(--text-sm)] font-bold tracking-tight">함양 인사이드</span>
        </Link>
        <div className="ml-auto flex items-center gap-3 text-[length:var(--text-xs)] font-medium text-[var(--text-muted)]">
          <Link href="/guide" className="hover:text-[var(--text)]">함양 가이드</Link>
          <Link href="/?m=tour" className="font-bold text-[var(--brand)] hover:underline">3D 지도로 →</Link>
        </div>
      </nav>

      <header className="mt-12 sm:mt-16">
        <p className="text-[length:var(--text-xs)] font-bold text-[var(--brand)]">트레킹 · 드라이브 코스</p>
        <h1 className="mt-2 text-[2rem] font-bold leading-[1.2] tracking-[-0.03em] sm:text-[2.4rem]">
          선비문화탐방로 · 지리산 둘레길
        </h1>
        <p className="mt-3 max-w-xl text-[length:var(--text-base)] leading-relaxed text-[var(--text-muted)]">
          화림동 계곡 정자길부터 지리산 둘레길 3·4·5코스, 칠선계곡~천왕봉, 지안재~오도재 드라이브까지
          함양의 대표 6개 코스와 칠선계곡 탐방예약제 정보를 정리했습니다.
        </p>
        <div className="mt-6">
          <Link
            href="/?m=tour"
            className="brand-fill press inline-flex items-center rounded-[var(--radius-full)] px-5 py-2.5 text-[length:var(--text-sm)] font-extrabold"
          >
            3D 지형 고도 프로필로 보기 →
          </Link>
        </div>
      </header>

      <section className="mt-12 rounded-[var(--radius)] border-2 border-[#0ea5e9]/40 bg-[#e0f2fe]/50 p-5 dark:border-sky-500/40 dark:bg-sky-950/40">
        <h2 className="text-[length:var(--text-base)] font-extrabold">{CHILSEON_RESERVATION_GUIDE.title}</h2>
        <p className="mt-1.5 text-[length:var(--text-sm)]">
          {CHILSEON_RESERVATION_GUIDE.season} · {CHILSEON_RESERVATION_GUIDE.days} ·{" "}
          <strong>{CHILSEON_RESERVATION_GUIDE.quota}</strong>
        </p>
        <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">
          출발: {CHILSEON_RESERVATION_GUIDE.depart} · 주소: {CHILSEON_RESERVATION_GUIDE.addr}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={CHILSEON_RESERVATION_GUIDE.url}
            target="_blank"
            rel="noreferrer noopener"
            className="brand-fill press rounded-[var(--radius-full)] px-4 py-1.5 text-[length:var(--text-xs)] font-extrabold"
          >
            국립공원공단 예약시스템 ↗
          </a>
          <Link
            href="/tour/chilseon"
            className="rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-[length:var(--text-xs)] font-bold"
          >
            칠선계곡 3D 안내 보기
          </Link>
          <span className="tnum inline-flex items-center px-2 text-[length:var(--text-xs)] font-bold text-[var(--text-muted)]">
            {CHILSEON_RESERVATION_GUIDE.office} {CHILSEON_RESERVATION_GUIDE.phone}
          </span>
        </div>
      </section>

      <section className="mt-12 space-y-4">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          함양 대표 트레일 · 드라이브 {HAMYANG_TRAILS.length}코스
        </h2>
        {HAMYANG_TRAILS.map((trail) => {
          const eles = trail.waypoints.map((w) => w.eleM);
          const minE = Math.min(...eles);
          const maxE = Math.max(...eles);
          return (
            <article
              key={trail.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[length:var(--text-base)] font-extrabold">
                  <span
                    aria-hidden
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{ background: trail.color }}
                  />
                  {trail.name}
                </h3>
                <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-muted)]">
                  난이도 {trail.difficulty}
                </span>
              </div>
              <p className="tnum mt-1.5 text-[length:var(--text-xs)] font-semibold text-[var(--brand)]">
                거리 {trail.distanceKm}km · {trail.duration} · 해발 {minE.toLocaleString("ko-KR")}m ~{" "}
                {maxE.toLocaleString("ko-KR")}m
              </p>
              <p className="mt-2 text-[length:var(--text-sm)] text-[var(--text-muted)]">{trail.desc}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {trail.waypoints.map((wp, idx) => (
                  <span
                    key={wp.name}
                    className="tnum rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text)]"
                  >
                    {idx + 1}. {wp.name} ({wp.eleM}m)
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      <footer className="mt-14 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-6 text-[length:var(--text-xs)] text-[var(--text-muted)]">
        <Link href="/guide" className="font-bold text-[var(--text)] hover:underline">← 전체 가이드</Link>
        <Link href="/agriculture" className="hover:underline">함양 산양삼 · 5일장</Link>
        <Link href="/opendata" className="hover:underline">출처: 국립공원공단 · 두루누비 · 숲나들e</Link>
      </footer>
    </main>
  );
}
