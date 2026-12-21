import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { SITE_URL } from "@/lib/site";
import {
  AGRI_CALENDAR,
  AGRI_CROP_GROUPS,
  AGRI_KIND_LABEL,
  AGRI_OVERVIEW,
  AGRI_SPECIALTIES,
  HAMYANG_AGRI_FACILITIES,
} from "@/lib/agriculture";
import { SANSAM_ZONES } from "@/lib/jirisanSansam";

export const metadata: Metadata = {
  title: "함양 산양삼 · 양파 · 사과 · 5일장 · 농기계임대 안내 — 함양 인사이드",
  description:
    "함양산양삼(207임가·556.4ha), 함양 양파(연 54,678톤), 수동 사과(14,806톤), 정기 5일장(함양 2·7일, 안의 5·10일, 서상 4·9일), 농기계임대사업소·APC 위치를 한눈에 확인하세요.",
  alternates: { canonical: "/agriculture" },
  openGraph: {
    title: "함양 산양삼 · 농업 · 전통 5일장 안내 — 함양 인사이드",
    description: "500~950m 산양삼 생육 벨트, 작물 통계, 5일장 일정, 농기계임대·APC 위치",
    url: `${SITE_URL}/agriculture`,
    images: [{ url: "/og/agriculture.png", width: 1200, height: 630, alt: "함양 산양삼 및 농업·5일장 안내" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "함양 산양삼 · 농업 · 전통 5일장 안내 — 함양 인사이드",
    description: "함양산양삼·양파·사과·5일장·농기계임대·APC 정보 총정리",
    images: ["/og/agriculture.png"],
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "함양 인사이드", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "농업 · 산양삼 · 5일장", item: `${SITE_URL}/agriculture` },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "함양군 정기 5일장은 언제 열리나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "지리산함양시장은 매월 2·7일, 안의시장(함양토종약초시장)은 매월 5·10일, 서상시장은 매월 4·9일에 열립니다.",
          },
        },
        {
          "@type": "Question",
          name: "함양산양삼은 어디에서 얼마나 재배되나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: `대봉산·백운산·지리산 마천·서상·기백산 등 해발 500~950m 게르마늄 토양 5개 권역에서 ${AGRI_OVERVIEW.wildGinsengFarms}임가(${AGRI_OVERVIEW.wildGinsengAreaHa}ha) 규모로 재배됩니다.`,
          },
        },
      ],
    },
  ],
};

export default function AgriculturePage() {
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
          <Link href="/?m=agri" className="font-bold text-[var(--brand)] hover:underline">농업 지도 →</Link>
        </div>
      </nav>

      <header className="mt-12 sm:mt-16">
        <p className="text-[length:var(--text-xs)] font-bold text-[var(--brand)]">
          {AGRI_OVERVIEW.asOf}
        </p>
        <h1 className="mt-2 text-[2rem] font-bold leading-[1.2] tracking-[-0.03em] sm:text-[2.4rem]">
          함양 산양삼 · 농업 · 5일장
        </h1>
        <p className="mt-3 max-w-xl text-[length:var(--text-base)] leading-relaxed text-[var(--text-muted)]">
          전체 면적의 <strong>{AGRI_OVERVIEW.forestSharePct}%가 산림</strong>인 함양은 게르마늄 토양의 산양삼·양파·사과·곶감·오미자 주산지입니다.
          주요 작물 통계와 정기 5일장, 농기계임대·산지유통센터(APC) 위치를 정리했습니다.
        </p>

        <dl className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { k: "산양삼 임가", v: `${AGRI_OVERVIEW.wildGinsengFarms}임가` },
            { k: "산양삼 면적", v: `${AGRI_OVERVIEW.wildGinsengAreaHa}ha` },
            { k: "경지 면적", v: `${AGRI_OVERVIEW.farmlandKm2}km²` },
            { k: "연 강수량", v: `${AGRI_OVERVIEW.annualRainfallMm.toLocaleString("ko-KR")}mm` },
          ].map((x) => (
            <div
              key={x.k}
              className="rounded-[var(--radius)] border-2 border-[var(--frame)] bg-[var(--surface)] px-3.5 py-3 shadow-[var(--shadow-sm)]"
            >
              <dt className="text-[length:var(--text-xs)] font-semibold text-[var(--text-muted)]">{x.k}</dt>
              <dd className="tnum mt-1 text-[1.2rem] font-extrabold leading-tight tracking-tight">{x.v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6">
          <Link
            href="/?m=agri"
            className="brand-fill press inline-flex items-center rounded-[var(--radius-full)] px-5 py-2.5 text-[length:var(--text-sm)] font-extrabold"
          >
            실시간 영농기상 · 3D 산양삼 벨트 보기 →
          </Link>
        </div>
      </header>

      <section className="mt-12">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          해발 500~950m 함양산양삼 5대 생육 벨트
        </h2>
        <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SANSAM_ZONES.map((z) => (
            <li
              key={z.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[length:var(--text-sm)] font-extrabold">{z.name}</strong>
                <span className="tnum rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10.5px] font-bold text-[#b45309]">
                  {z.farms}임가
                </span>
              </div>
              <p className="tnum mt-1 text-[11.5px] font-semibold text-[var(--brand)]">{z.eleRange}</p>
              <p className="mt-1 text-[11.5px] text-[var(--text-muted)]">{z.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          대표 특산물 · 주요 작물 생산량
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {AGRI_SPECIALTIES.map((sp) => (
            <span
              key={sp.name}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[11.5px] font-bold"
            >
              {sp.name} <span className="font-normal text-[var(--text-muted)]">({sp.tag})</span>
            </span>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {AGRI_CROP_GROUPS.map((g) => (
            <div
              key={g.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[length:var(--text-sm)] font-extrabold">
                  {g.emoji} {g.label}
                </h3>
                <span className="tnum text-[11.5px] font-bold text-[var(--text-muted)]">
                  {g.totalAreaHa.toLocaleString("ko-KR")}ha · {g.totalTons.toLocaleString("ko-KR")}톤
                </span>
              </div>
              <ul className="mt-2 space-y-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">
                {g.items.map((it) => (
                  <li key={it.name} className="flex items-center justify-between gap-2">
                    <span>
                      {it.name}
                      {it.note ? ` (${it.note})` : ""}
                    </span>
                    <span className="tnum font-semibold text-[var(--text)]">
                      {it.productionTons.toLocaleString("ko-KR")}톤
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          농업 · 축제 캘린더
        </h2>
        <ul className="mt-3 divide-y divide-[var(--border)]">
          {AGRI_CALENDAR.map((c) => (
            <li key={c.title} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[length:var(--text-sm)]">
              <span>
                <strong className="tnum mr-2 text-[var(--brand)]">{c.period}</strong>
                <span className="font-bold">{c.title}</span>
              </span>
              <span className="text-[length:var(--text-xs)] text-[var(--text-muted)]">{c.area}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          농기계임대 · APC · 로컬푸드 · 정기 5일장 ({HAMYANG_AGRI_FACILITIES.length}곳)
        </h2>
        <ul className="mt-3 divide-y divide-[var(--border)] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4">
          {HAMYANG_AGRI_FACILITIES.map((f) => (
            <li key={f.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-[length:var(--text-sm)] font-extrabold">{f.name}</strong>
                <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--text-muted)]">
                  {f.dong} · {AGRI_KIND_LABEL[f.kind]}
                </span>
              </div>
              <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--text-muted)]">
                {f.specialty} · {f.addr}
                {f.phone ? ` · ${f.phone}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-14 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-6 text-[length:var(--text-xs)] text-[var(--text-muted)]">
        <Link href="/guide" className="font-bold text-[var(--text)] hover:underline">← 전체 가이드</Link>
        <Link href="/trails" className="hover:underline">둘레길 · 선비문화탐방로</Link>
        <Link href="/opendata" className="hover:underline">출처: {AGRI_OVERVIEW.source}</Link>
      </footer>
    </main>
  );
}
