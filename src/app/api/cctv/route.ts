import { ok, nowISO } from "@/lib/fetcher";
import { fetchHamyangCctvs } from "@/lib/cctv";
import type { CctvPayload } from "@/lib/cctvTypes";

export const dynamic = "force-dynamic";

/** 국가교통정보센터(ITS) 함양군 관내 도로 CCTV */
const CACHE_SEC = 6 * 60 * 60;

export async function GET() {
  const cameras = await fetchHamyangCctvs();
  return ok(
    { cameras, source: "its", updatedAt: nowISO() } satisfies CctvPayload,
    cameras.length === 0
      ? "국가교통정보센터 ITS_API_KEY 설정 후 함양군 관내 도로 CCTV를 조회할 수 있습니다."
      : undefined,
    CACHE_SEC,
  );
}
