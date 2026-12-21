import Link from "next/link";
import { Suspense } from "react";
import Dashboard from "@/components/Dashboard";
import { getInitialTransit } from "@/lib/initialTransit";
import { getVisitorCount } from "@/lib/visitCounter";
import { TOUR_SEO_PAGES } from "@/lib/seoCatalog";

// 카카오 JS 키·최신 대중교통 캐시·방문자 수를 요청 시점에 읽는다
export const dynamic = "force-dynamic";

function Loading() {
  return (
    // --background·--muted 라는 토큰은 없다. 이름이 틀려 배경이 칠해지지
    // 않고 글자색도 기본값이라, 첫 화면이 흰 바탕으로 한 번 번쩍였다.
    <div className="grid h-dvh place-items-center bg-[var(--bg)]">
      <span className="text-[length:var(--text-sm)] text-[var(--text-muted)]">불러오는 중…</span>
    </div>
  );
}

export default async function Home() {
  const [initialTransit, initialVisitorCount] = await Promise.all([
    getInitialTransit(),
    getVisitorCount().catch(() => null),
  ]);
  return (
    <>
      <header className="sr-only">
        <h1>함양 인사이드 — 경상남도 함양군 3D 공공데이터·관광 지도</h1>
        <p>
          지리산·산양삼·함양 8경(상림공원·남계서원·개평한옥마을·거연정·농월정·광풍루·용추폭포·칠선계곡·대봉산 모노레일·오도재)
          정밀 3D 투어와 둘레길, 5일장, 1읍·10면 인구·생활·실시간 교통·날씨 공공데이터를 제공합니다.
        </p>
        <nav aria-label="함양 안내 바로가기">
          <ul>
            <li>
              <Link href="/guide">함양 여행·생활 가이드</Link>
            </li>
            <li>
              <Link href="/trails">선비문화탐방로·지리산 둘레길</Link>
            </li>
            <li>
              <Link href="/agriculture">함양 산양삼·농업·5일장</Link>
            </li>
            <li>
              <Link href="/opendata">공공데이터 안내</Link>
            </li>
            {TOUR_SEO_PAGES.map((p) => (
              <li key={p.slug}>
                <Link href={`/tour/${p.slug}`}>{p.spot.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      {/* Dashboard 가 useSearchParams 로 URL 상태를 복원하므로 Suspense 가 필요하다 */}
      <Suspense fallback={<Loading />}>
        <Dashboard
          appKey={process.env.NEXT_PUBLIC_KAKAO_JS_KEY}
          initialTransit={initialTransit}
          initialVisitorCount={
            initialVisitorCount
              ? { today: initialVisitorCount.today, total: initialVisitorCount.total }
              : null
          }
        />
      </Suspense>
    </>
  );
}
