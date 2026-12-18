import { createInFlight, createTtlCache, nowISO } from "./fetcher";
import type { LocalCurrencyPayload } from "./types";

/**
 * 함양사랑상품권 안내.
 *
 * 함양군은 한국조폐공사 지역상품권(Chak) 및 지류·카드형 함양사랑상품권을 운영한다.
 * 전국 단위 실시간 가맹점 OpenAPI 키가 설정되지 않은 상태에서도
 * 상품권 이용 안내 정보를 일관된 스키마로 반환한다.
 */
const cache = createTtlCache<LocalCurrencyPayload>(6 * 3600_000, 2);
const inFlight = createInFlight<LocalCurrencyPayload>();

export async function fetchLocalCurrency(): Promise<LocalCurrencyPayload> {
  const hit = cache.get("hamyang");
  if (hit) return hit;

  return inFlight("hamyang", async () => {
    const payload: LocalCurrencyPayload = {
      merchants: [],
      totalCount: 0,
      source: "info",
      updatedAt: nowISO(),
    };
    cache.set("hamyang", payload);
    return payload;
  });
}
