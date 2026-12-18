import fs from "node:fs";
import path from "node:path";
import { ok } from "@/lib/fetcher";

export const dynamic = "force-dynamic";

const CACHE_SEC = 24 * 60 * 60;
const MAX_ROUTES_PER_REQ = 120;

let staticRoutesCache: Record<string, [number, number][][]> | null = null;

function getStaticBusRoutes(): Record<string, [number, number][][]> {
  if (staticRoutesCache) return staticRoutesCache;
  try {
    const file = path.join(process.cwd(), "public", "geo", "hamyang-bus-routes.json");
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as {
      routes?: Record<string, [number, number][][]>;
    };
    staticRoutesCache = parsed.routes ?? {};
  } catch {
    staticRoutesCache = {};
  }
  return staticRoutesCache;
}

export async function GET(req: Request) {
  const ids = [
    ...new Set(
      (new URL(req.url).searchParams.get("routeIds") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]
    .sort()
    .slice(0, MAX_ROUTES_PER_REQ);

  if (ids.length === 0) return ok({ paths: {} }, undefined, CACHE_SEC);

  const staticRoutes = getStaticBusRoutes();
  const paths: Record<string, [number, number][][]> = {};
  for (const id of ids) {
    const segs = staticRoutes[id];
    if (segs && segs.length > 0) paths[id] = segs;
  }

  return ok({ paths }, undefined, CACHE_SEC);
}
