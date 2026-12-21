import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { SITE_URL } from "@/lib/site";
import { AREA_SEO_PAGES, TOUR_SEO_PAGES } from "@/lib/seoCatalog";
import { HERITAGE_KIND_LABEL } from "@/lib/tourism";
import { POPULATION_AS_OF } from "@/lib/population";

export const metadata: Metadata = {
  title: "함양 여행 · 생활 가이드 (함양 8경 · 11개 읍·면) — 함양 인사이드",
  description:
    "경상남도 함양군 함양 8경·선비문화 3D 투어 10곳(상림공원·남계서원·개평한옥마을·거연정·광풍루·용추폭포·칠선계곡·대봉산·오도재), 11개 읍·면 인구·시설, 둘레길 6코스, 산양삼·5일장 안내.",
  alternates: { canonical: "/guide" },
  openGraph: {
    title: "함양 여행 · 생활 가이드 — 함양 인사이드",
    description:
      "함양 8경 정밀 3D 투어 10곳과 11개 읍·면 생활·인구·시설 정보를 한눈에 모아 보세요.",
    url: `${SITE_URL}/guide`,
    images: [{ url: "/og/guide.png", width: 1200, height: 630, alt: "함양 여행 · 생활 가이드" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "함양 여행 · 생활 가이드 — 함양 인사이드",
    description: "함양 8경 3D 투어 10곳과 11개 읍·면 생활 정보 총정리",
    images: ["/og/guide.png"],
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "함양 인사이드", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "함양 가이드", item: `${SITE_URL}/guide` },
      ],
    },
    {
      "@type": "ItemList",
      name: "함양 8경 · 선비문화 3D 투어",
      itemListElement: TOUR_SEO_PAGES.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.spot.name,
        url: `${SITE_URL}/tour/${item.slug}`,
      })),
    },
  ],
};

export default function GuidePage() {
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
          <Link href="/trails" className="hover:text-[var(--text)]">둘레길</Link>
          <Link href="/agriculture" className="hover:text-[var(--text)]">농업·5일장</Link>
          <Link href="/" className="font-bold text-[var(--brand)] hover:underline">3D 지도로 →</Link>
        </div>
      </nav>

      <header className="mt-14 sm:mt-20">
        <p className="text-[length:var(--text-xs)] font-bold text-[var(--brand)]">함양군 지역·관광 허브</p>
        <h1 className="mt-2 text-[2rem] font-bold leading-[1.2] tracking-[-0.03em] sm:text-[2.4rem]">
          함양 여행 · 생활 가이드
        </h1>
        <p className="mt-4 max-w-xl text-[length:var(--text-base)] leading-relaxed text-[var(--text-muted)]">
          지리산 천왕봉과 천년숲 상림을 품은 경상남도 함양군의 <strong>함양 8경·선비문화 3D 투어 10곳</strong>과{" "}
          <strong>1읍 10면 생활·인구·시설</strong>, 둘레길 6코스, 산양삼·5일장 정보를 한곳에 정리했습니다.
          각 페이지에서 로그인 없이 3D 지도로 바로 이동할 수 있습니다.
        </p>

        <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <Link
            href="/trails"
            className="rounded-[var(--radius)] border-2 border-[var(--frame)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-sm)] transition hover:border-[var(--brand)]"
          >
            <div className="text-[length:var(--text-xs)] font-bold text-[var(--brand)]">트레일 · 등산</div>
            <div className="mt-1 text-[length:var(--text-sm)] font-extrabold">둘레길 · 선비문화탐방로 →</div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">6개 코스 · 칠선계곡 예약 안내</p>
          </Link>
          <Link
            href="/agriculture"
            className="rounded-[var(--radius)] border-2 border-[var(--frame)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-sm)] transition hover:border-[var(--brand)]"
          >
            <div className="text-[length:var(--text-xs)] font-bold text-[var(--brand)]">특산 · 전통시장</div>
            <div className="mt-1 text-[length:var(--text-sm)] font-extrabold">함양 산양삼 · 농업 · 5일장 →</div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">207임가 · APC · 농기계임대</p>
          </Link>
          <Link
            href="/opendata"
            className="rounded-[var(--radius)] border-2 border-[var(--frame)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-sm)] transition hover:border-[var(--brand)]"
          >
            <div className="text-[length:var(--text-xs)] font-bold text-[var(--brand)]">투명성 · 출처</div>
            <div className="mt-1 text-[length:var(--text-sm)] font-extrabold">공공데이터 출처 안내 →</div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">실시간 연동 · 통계 기준일</p>
          </Link>
        </div>
      </header>

      <section className="mt-14">
        <h2 className="flex items-baseline gap-2 border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          함양 8경 · 선비문화 3D 투어
          <span className="tnum text-[length:var(--text-xs)] font-medium text-[var(--text-faint)]">
            {TOUR_SEO_PAGES.length}곳
          </span>
        </h2>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TOUR_SEO_PAGES.map((item) => (
            <li key={item.slug}>
              <Link
                href={`/tour/${item.slug}`}
                className="flex h-full flex-col rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand)]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="text-[var(--brand)]">
                    {item.spot.dong} · 해발 {item.spot.eleM}m
                  </span>
                  <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[var(--text-muted)]">
                    {HERITAGE_KIND_LABEL[item.spot.kind]}
                  </span>
                </div>
                <div className="mt-1.5 text-[length:var(--text-sm)] font-extrabold text-[var(--text)]">
                  {item.spot.name}
                </div>
                {item.spot.architecture && (
                  <p className="mt-1 text-[11.5px] font-medium text-[var(--text-muted)]">
                    {item.spot.architecture}
                  </p>
                )}
                <span className="mt-auto pt-2.5 text-[11.5px] font-bold text-[var(--brand)]">
                  상세 안내 및 3D 투어 →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="flex items-baseline gap-2 border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          함양군 1읍 · 10면 생활 정보
          <span className="tnum text-[length:var(--text-xs)] font-medium text-[var(--text-faint)]">
            {POPULATION_AS_OF} 기준
          </span>
        </h2>
        <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {AREA_SEO_PAGES.map((area) => (
            <li key={area.slug}>
              <Link
                href={`/area/${area.slug}`}
                className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition hover:border-[var(--brand)]"
              >
                <div className="min-w-0">
                  <div className="text-[length:var(--text-sm)] font-extrabold">{area.dong.name}</div>
                  <p className="tnum mt-0.5 truncate text-[11.5px] text-[var(--text-muted)]">
                    인구 {area.dong.population.toLocaleString("ko-KR")}명 · {area.dong.area.toFixed(1)}km²
                    {area.spots.length > 0 ? ` · 명소 ${area.spots.length}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[11.5px] font-bold text-[var(--brand)]">보기 →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-16 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-6 text-[length:var(--text-xs)] text-[var(--text-muted)]">
        <Link href="/" className="font-bold text-[var(--text)] hover:underline">함양 인사이드 3D 지도</Link>
        <Link href="/status" className="hover:underline">API 연동 상태</Link>
        <Link href="/rss.xml" className="hover:underline">RSS 피드</Link>
      </footer>
    </main>
  );
}
