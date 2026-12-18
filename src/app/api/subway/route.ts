import { ok } from "@/lib/fetcher";
import { fetchHamyangSubway } from "@/lib/subway";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await fetchHamyangSubway();
  return ok(data, "함양군에는 도시철도(지하철) 노선이 없습니다.", 3600);
}
