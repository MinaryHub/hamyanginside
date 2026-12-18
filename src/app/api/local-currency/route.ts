import { ok, fail } from "@/lib/fetcher";
import { fetchLocalCurrency } from "@/lib/localCurrency";
import type { LocalCurrencyPayload } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

const EMPTY = (): LocalCurrencyPayload => ({
  merchants: [],
  totalCount: 0,
  source: "info",
  updatedAt: new Date().toISOString(),
});

export async function GET() {
  try {
    const data = await fetchLocalCurrency();
    return ok(
      data,
      "함양사랑상품권(Chak 앱·농협·관내 가맹점) 기본 안내 정보를 표시합니다.",
      3600,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return fail(EMPTY(), `함양사랑상품권 조회 실패: ${message}`);
  }
}
