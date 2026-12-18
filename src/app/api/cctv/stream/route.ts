import { ok, fail } from "@/lib/fetcher";
import { fetchHamyangCctvs, resolveCctvUrl } from "@/lib/cctv";
import type { CctvStreamPayload } from "@/lib/cctvTypes";

export const dynamic = "force-dynamic";

const CACHE_SEC = 60;

const EMPTY: CctvStreamPayload = {
  id: "",
  name: "",
  road: "",
  streamUrl: "",
  format: "hls",
  provider: "국가교통정보센터(ITS)",
  popupUrl: "",
};

export async function GET(req: Request) {
  const id = (new URL(req.url).searchParams.get("id") ?? "").trim();
  if (!id) return fail(EMPTY, "카메라 ID가 없습니다.");

  const cameras = await fetchHamyangCctvs();
  const cam = cameras.find((c) => c.id === id);
  if (!cam) return fail(EMPTY, "함양군 CCTV 목록에서 해당 카메라를 찾지 못했습니다.");

  const { url, reason } = await resolveCctvUrl(id);
  if (url) {
    return ok(
      {
        id: cam.id,
        name: cam.name,
        road: cam.road,
        streamUrl: url,
        format: url.includes(".mp4") ? "mp4" : "hls",
        provider: "국가교통정보센터(ITS)",
        popupUrl: "https://www.its.go.kr/map/cctv",
      },
      undefined,
      CACHE_SEC,
      120,
    );
  }

  return fail(
    {
      ...EMPTY,
      id: cam.id,
      name: cam.name,
      road: cam.road,
      popupUrl: "https://www.its.go.kr/map/cctv",
    },
    reason === "missing-key"
      ? "ITS_API_KEY 가 설정되지 않아 실시간 CCTV 영상을 불러올 수 없습니다."
      : "국가교통정보센터(ITS) 실시간 영상을 일시적으로 불러오지 못했습니다.",
  );
}
