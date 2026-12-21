import { SITE_URL } from "@/lib/site";
import { AREA_SEO_PAGES, TOUR_SEO_PAGES } from "@/lib/seoCatalog";

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface FeedItem {
  title: string;
  path: string;
  description: string;
  category: string;
}

export async function GET() {
  const pubDate = new Date().toUTCString();
  const items: FeedItem[] = [
    {
      title: "함양 인사이드 — 경상남도 함양군 3D 공공데이터·관광 지도",
      path: "/",
      description:
        "지리산·산양삼·함양 8경·선비문화 3D 투어, 사계절 천년숲, 실시간 버스·날씨·대기질·5일장 정보를 로그인 없이 한 화면에 제공합니다.",
      category: "홈",
    },
    {
      title: "함양 여행 · 생활 가이드 총정리",
      path: "/guide",
      description:
        "함양 8경 정밀 3D 명소 10곳, 1읍·10면 인구·시설 안내, 지리산 둘레길·선비문화탐방로 6코스, 산양삼·5일장 가이드 허브.",
      category: "가이드",
    },
    {
      title: "선비문화탐방로 · 지리산 둘레길 · 칠선계곡 트레일 안내",
      path: "/trails",
      description:
        "화림동 정자길(거연정~농월정~광풍루), 지리산 둘레길 3·4·5코스, 칠선계곡 탐방예약제 운영 정보를 확인하세요.",
      category: "트레일",
    },
    {
      title: "함양 농업 · 산양삼 · 정기 5일장 가이드",
      path: "/agriculture",
      description:
        "해발 500~950m 함양 산양삼 특구 현황, 주요 농특산물, 농기계임대·APC 시설, 함양·안의·서상 5일장 일정 안내.",
      category: "농업·임업",
    },
    {
      title: "함양 인사이드 공공데이터 출처·갱신 주기 안내",
      path: "/opendata",
      description:
        "기상청·에어코리아·TAGO·ITS·ODCloud 등 함양 인사이드를 구성하는 공공데이터 출처와 갱신 주기를 확인하세요.",
      category: "공공데이터",
    },
    ...TOUR_SEO_PAGES.map((p) => ({
      title: `${p.spot.name} — ${p.spot.dong} 해발 ${p.spot.eleM}m 정밀 3D 안내`,
      path: `/tour/${p.slug}`,
      description: p.summary,
      category: "함양 8경·선비문화",
    })),
    ...AREA_SEO_PAGES.map((p) => ({
      title: `함양군 ${p.dong.name} 생활·인구·관광 안내`,
      path: `/area/${p.slug}`,
      description: p.summary,
      category: "1읍·10면",
    })),
  ];

  const itemsXml = items
    .map((item) => {
      const url = `${SITE_URL}${item.path}`;
      return [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <category>${escapeXml(item.category)}</category>`,
        `      <description>${escapeXml(item.description)}</description>`,
        `      <pubDate>${pubDate}</pubDate>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>함양 인사이드</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>경상남도 함양군 3D 공공데이터·함양 8경·선비문화·지리산 둘레길·산양삼 가이드</description>
    <language>ko-KR</language>
    <lastBuildDate>${pubDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${SITE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
