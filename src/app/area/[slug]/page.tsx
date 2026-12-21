import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Logo from "@/components/Logo";
import { SITE_URL } from "@/lib/site";
import { AREA_SEO_PAGES, getAreaSeoBySlug } from "@/lib/seoCatalog";
import { POPULATION_AS_OF } from "@/lib/population";
import { AGRI_KIND_LABEL } from "@/lib/agriculture";

export function generateStaticParams() {
  return AREA_SEO_PAGES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getAreaSeoBySlug(slug);
  if (!item) return { title: "함양 인사이드" };

  const title = `함양군 ${item.dong.name} 생활 · 인구 · 명소 안내 — 함양 인사이드`;
  return {
    title,
    description: item.summary,
    alternates: { canonical: `/area/${item.slug}` },
    keywords: [
      `함양군 ${item.dong.name}`,
      item.dong.name,
      `${item.dong.name} 인구`,
      `${item.dong.name} 명소`,
      "함양 인사이드",
      ...item.spots.map((s) => s.spot.name),
    ],
    openGraph: {
      title,
      description: item.summary,
      url: `${SITE_URL}/area/${item.slug}`,
      images: [{ url: item.ogImage, width: 1200, height: 630, alt: `함양군 ${item.dong.name} 안내` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: item.summary,
      images: [item.ogImage],
    },
  };
}

export default async function AreaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getAreaSeoBySlug(slug);
  if (!item) notFound();

  const others = AREA_SEO_PAGES.filter((a) => a.slug !== item.slug);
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
            name: `함양군 ${item.dong.name}`,
            item: `${SITE_URL}/area/${item.slug}`,
          },
        ],
      },
      {
        "@type": "AdministrativeArea",
        name: `경상남도 함양군 ${item.dong.name}`,
        description: item.summary,
        url: `${SITE_URL}/area/${item.slug}`,
        geo: {
          "@type": "GeoCoordinates",
          latitude: item.dong.lat,
          longitude: item.dong.lng,
        },
        containedInPlace: {
          "@type": "AdministrativeArea",
          name: "경상남도 함양군",
        },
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
          <Link href={item.mapHref} className="font-bold text-[var(--brand)] hover:underline">3D 지도 →</Link>
        </div>
      </nav>

      <header className="mt-12 sm:mt-16">
        <p className="text-[length:var(--text-xs)] font-bold text-[var(--brand)]">
          경상남도 함양군 · 1읍 10면 지역 안내 ({POPULATION_AS_OF} 기준)
        </p>
        <h1 className="mt-2 text-[2rem] font-bold leading-[1.2] tracking-[-0.03em] sm:text-[2.5rem]">
          {item.dong.name}
        </h1>
        <p className="mt-3 text-[length:var(--text-base)] leading-relaxed text-[var(--text-muted)]">
          {item.summary}
        </p>

        <dl className="mt-7 grid grid-cols-3 gap-2.5 sm:max-w-lg">
          {[
            { k: "주민등록인구", v: `${item.dong.population.toLocaleString("ko-KR")}명` },
            { k: "면적", v: `${item.dong.area.toFixed(2)}km²` },
            { k: "인구밀도", v: `${item.densityPerKm2.toLocaleString("ko-KR")}명/km²` },
          ].map((x) => (
            <div
              key={x.k}
              className="rounded-[var(--radius)] border-2 border-[var(--frame)] bg-[var(--surface)] px-3.5 py-3 shadow-[var(--shadow-sm)]"
            >
              <dt className="text-[length:var(--text-xs)] font-semibold text-[var(--text-muted)]">{x.k}</dt>
              <dd className="tnum mt-1 text-[1.15rem] font-extrabold leading-tight tracking-tight sm:text-[1.3rem]">
                {x.v}
              </dd>
            </div>
          ))}
        </dl>

        <p className="mt-2 text-[11px] text-[var(--text-faint)]">
          출처: 행정안전부 주민등록인구통계({POPULATION_AS_OF}) · 위키백과 함양군 행정구역 면적
        </p>

        <div className="mt-6">
          <Link
            href={item.mapHref}
            className="brand-fill press inline-flex items-center rounded-[var(--radius-full)] px-5 py-2.5 text-[length:var(--text-sm)] font-extrabold"
          >
            {item.dong.name} 3D 지도 보기 →
          </Link>
        </div>
      </header>

      <section className="mt-12">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          소속 법정리 ({item.dong.legalDongs.length}곳)
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.dong.legalDongs.map((ld) => (
            <span
              key={ld}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[length:var(--text-xs)] font-semibold text-[var(--text)]"
            >
              {ld}
            </span>
          ))}
        </div>
      </section>

      {item.spots.length > 0 && (
        <section className="mt-12">
          <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
            {item.dong.name} 대표 3D 명소
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {item.spots.map((sp) => (
              <li key={sp.slug}>
                <Link
                  href={`/tour/${sp.slug}`}
                  className="block rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand)]"
                >
                  <div className="text-[11px] font-bold text-[var(--brand)]">해발 {sp.spot.eleM}m</div>
                  <div className="mt-1 text-[length:var(--text-sm)] font-extrabold">{sp.spot.name}</div>
                  <p className="mt-1 text-[11.5px] text-[var(--text-muted)]">
                    {sp.spot.architecture ?? sp.spot.season}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {item.facilities.length > 0 && (
        <section className="mt-12">
          <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
            주요 농업 · 로컬푸드 · 전통시장 시설
          </h2>
          <ul className="mt-3 divide-y divide-[var(--border)] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4">
            {item.facilities.map((f) => (
              <li key={f.id} className="py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[length:var(--text-sm)] font-extrabold">{f.name}</strong>
                  <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--text-muted)]">
                    {AGRI_KIND_LABEL[f.kind]}
                  </span>
                </div>
                <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">
                  {f.specialty} · {f.addr}
                  {f.phone ? ` · ${f.phone}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="border-b border-[var(--text)] pb-2 text-[length:var(--text-base)] font-bold">
          다른 읍·면 둘러보기
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {others.map((o) => (
            <Link
              key={o.slug}
              href={`/area/${o.slug}`}
              className="rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[length:var(--text-xs)] font-bold hover:border-[var(--brand)]"
            >
              {o.dong.name}
            </Link>
          ))}
        </div>
      </section>

      <footer className="mt-14 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-6 text-[length:var(--text-xs)] text-[var(--text-muted)]">
        <Link href="/guide" className="font-bold text-[var(--text)] hover:underline">← 전체 가이드</Link>
        <Link href="/agriculture" className="hover:underline">농업·5일장 안내</Link>
        <Link href="/opendata" className="hover:underline">공공데이터 출처</Link>
      </footer>
    </main>
  );
}
