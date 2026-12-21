import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Logo from "@/components/Logo";
import { SITE_URL } from "@/lib/site";
import {
  TOUR_SEO_PAGES,
  getAreaSlugForDong,
  getTourSeoBySlug,
} from "@/lib/seoCatalog";
import { HERITAGE_KIND_LABEL } from "@/lib/tourism";

export function generateStaticParams() {
  return TOUR_SEO_PAGES.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getTourSeoBySlug(slug);
  if (!item) return { title: "함양 인사이드" };

  const title = `${item.spot.name} 3D 투어 · 여행 안내 — 함양 인사이드`;
  const description = `${item.spot.dong} 해발 ${item.spot.eleM}m ${item.spot.name}. ${item.summary}`;
  return {
    title,
    description,
    alternates: { canonical: `/tour/${item.slug}` },
    keywords: [
      "함양",
      "함양군",
      item.spot.name,
      `함양 ${item.spot.dong}`,
      "함양 8경",
      "선비문화탐방로",
      "3D 지도",
    ],
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/tour/${item.slug}`,
      images: [{ url: item.ogImage, width: 1200, height: 630, alt: `${item.spot.name} 3D 투어` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [item.ogImage],
    },
  };
}

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getTourSeoBySlug(slug);
  if (!item) notFound();

  const dongSlug = getAreaSlugForDong(item.spot.dong);
  const nearby = item.nearbySlugs
    .map((s) => getTourSeoBySlug(s))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "함양 인사이드", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "함양 가이드", item: `${SITE_URL}/guide` },
          {
            "@type": "ListItem",
            position: 3,
            name: item.spot.name,
            item: `${SITE_URL}/tour/${item.slug}`,
          },
        ],
      },
      {
        "@type": "TouristAttraction",
        name: item.spot.name,
        description: item.summary,
        url: `${SITE_URL}/tour/${item.slug}`,
        image: `${SITE_URL}${item.ogImage}`,
        isAccessibleForFree: true,
        address: {
          "@type": "PostalAddress",
          addressRegion: "경상남도",
          addressLocality: `함양군 ${item.spot.dong}`,
          addressCountry: "KR",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: item.spot.lat,
          longitude: item.spot.lng,
          elevation: item.spot.eleM,
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: item.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-5 pb-20 pt-6 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav className="flex items-center gap-2">
        <Link href="/" className="flex items-center gap-2">
          <Logo size={24} />
          <span className="text-[length:var(--text-sm)] font-bold tracking-tight">함양 인사이드</span>
        </Link>
        <div className="ml-auto flex items-center gap-3 text-[length:var(--text-xs)] font-medium text-[var(--text-muted)]">
          <Link href="/guide" className="hover:text-[var(--text)]">함양 가이드</Link>
          <Link href="/trails" className="hover:text-[var(--text)]">둘레길</Link>
          <Link href={item.mapHref} className="font-bold text-[var(--brand)] hover:underline">3D 지도 →</Link>
        </div>
      </nav>

      <header className="mt-12 sm:mt-16">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-bold">
          <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[var(--brand)]">
            {HERITAGE_KIND_LABEL[item.spot.kind]}
          </span>
          <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[var(--text-muted)]">
            경상남도 함양군 {item.spot.dong}
          </span>
          <span className="tnum rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[var(--text-muted)]">
            해발 {item.spot.eleM.toLocaleString("ko-KR")}m
          </span>
        </div>

        <h1 className="mt-4 text-[2rem] font-bold leading-[1.2] tracking-[-0.03em] sm:text-[2.5rem]">
          {item.spot.name}
        </h1>
        <p className="mt-3 text-[length:var(--text-base)] leading-relaxed text-[var(--text-muted)]">
          {item.summary}
        </p>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link
            href={item.mapHref}
            className="brand-fill press inline-flex items-center rounded-[var(--radius-full)] px-5 py-2.5 text-[length:var(--text-sm)] font-extrabold"
          >
            3D 지도에서 바로 보기 →
          </Link>
          {dongSlug && (
            <Link
              href={`/area/${dongSlug}`}
              className="press inline-flex items-center rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[length:var(--text-sm)] font-bold text-[var(--text)] hover:border-[var(--brand)]"
            >
              {item.spot.dong} 생활·인구 정보
            </Link>
          )}
        </div>
      </header>

      <div className="mt-8 overflow-hidden rounded-[var(--radius)] border-2 border-[var(--frame)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.ogImage}
          alt={`${item.spot.name} 3D 건축·경관 모델 미리보기`}
          width={1200}
          height={630}
          className="h-auto w-full object-cover"
        />
      </div>

      <section className="mt-10 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-[length:var(--text-base)] font-extrabold">3D 건축 · 경관 구성</h2>
        <p className="mt-1.5 text-[length:var(--text-sm)] font-semibold text-[var(--brand)]">
          {item.spot.architecture ?? item.monument.subtitle}
        </p>
        <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">
          추천 시기·특징: {item.spot.season}
        </p>
        <ul className="mt-4 space-y-2 text-[length:var(--text-sm)] leading-relaxed text-[var(--text)]">
          {item.highlights.map((hl) => (
            <li key={hl} className="flex items-start gap-2">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
              <span>{hl}</span>
            </li>
          ))}
        </ul>

        {item.satellites.length > 0 && (
          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <h3 className="text-[length:var(--text-xs)] font-bold text-[var(--text-muted)]">
              함께 구현된 인근 연계 3D 명소
            </h3>
            <ul className="mt-2 space-y-1.5 text-[length:var(--text-sm)]">
              {item.satellites.map((sat) => (
                <li key={sat.id}>
                  <strong className="font-bold">{sat.name}</strong>
                  <span className="text-[var(--text-muted)]"> — {sat.subtitle}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {item.relatedTrails.length > 0 && (
        <section className="mt-10">
          <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
            연계 추천 트레일 · 드라이브 코스
          </h2>
          <ul className="mt-3 space-y-2.5">
            {item.relatedTrails.map((t) => (
              <li
                key={t.id}
                className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href="/trails" className="text-[length:var(--text-sm)] font-extrabold hover:text-[var(--brand)]">
                    {t.name}
                  </Link>
                  <span className="tnum text-[11.5px] font-bold text-[var(--text-muted)]">
                    {t.distanceKm}km · {t.duration} · {t.difficulty}
                  </span>
                </div>
                <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">{t.desc}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          자주 묻는 질문
        </h2>
        <dl className="mt-3 divide-y divide-[var(--border)]">
          {item.faqs.map((faq) => (
            <div key={faq.q} className="py-3.5">
              <dt className="text-[length:var(--text-sm)] font-extrabold text-[var(--text)]">{faq.q}</dt>
              <dd className="mt-1.5 text-[length:var(--text-sm)] leading-relaxed text-[var(--text-muted)]">
                {faq.a}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {nearby.length > 0 && (
        <section className="mt-10">
          <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
            함께 둘러보기 좋은 함양 명소
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {nearby.map((n) => (
              <li key={n.slug}>
                <Link
                  href={`/tour/${n.slug}`}
                  className="block rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 transition hover:border-[var(--brand)]"
                >
                  <div className="text-[11px] font-bold text-[var(--brand)]">{n.spot.dong}</div>
                  <div className="mt-0.5 text-[length:var(--text-sm)] font-extrabold">{n.spot.name}</div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-14 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-6 text-[length:var(--text-xs)] text-[var(--text-muted)]">
        <Link href="/guide" className="font-bold text-[var(--text)] hover:underline">← 전체 가이드</Link>
        <Link href={item.mapHref} className="font-bold text-[var(--brand)] hover:underline">3D 지도에서 보기</Link>
        <Link href="/opendata" className="hover:underline">공공데이터 출처</Link>
      </footer>
    </main>
  );
}
