import * as maplibregl from "maplibre-gl";
import { edgeFade } from "./edgeFade";

/**
 * 실시간 소통 타일을 관외로 갈수록 옅게 만드는 MapLibre 프로토콜.
 *
 * 함양 경계에서 멀어질수록 서서히 사라지게 한다.
 */

export const TRAFFIC_FADE_PROTOCOL = "hamyangtraffic";
const GRID = 16;

function tileLngLat(z: number, x: number, y: number): { lng: number; lat: number } {
  const n = 2 ** z;
  const lng = (x / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  return { lng, lat };
}

/** 타일 하나의 (GRID+1)² 가중치 격자. 전부 1 이면 "keep", 전부 0 이면 "drop" */
function fadeGrid(z: number, x: number, y: number): Float32Array | "keep" | "drop" {
  const g = new Float32Array((GRID + 1) * (GRID + 1));
  let allOne = true;
  let allZero = true;
  for (let j = 0; j <= GRID; j++) {
    for (let i = 0; i <= GRID; i++) {
      const { lng, lat } = tileLngLat(z, x + i / GRID, y + j / GRID);
      const f = edgeFade(lat, lng);
      g[j * (GRID + 1) + i] = f;
      if (f < 1) allOne = false;
      if (f > 0) allZero = false;
    }
  }
  return allOne ? "keep" : allZero ? "drop" : g;
}

let registered = false;

export function registerTrafficFadeProtocol(): void {
  if (registered) return;
  registered = true;
  maplibregl.addProtocol(TRAFFIC_FADE_PROTOCOL, async (params, abort) => {
    // hamyangtraffic://{z}/{x}/{y}
    const [z, x, y] = params.url
      .slice(TRAFFIC_FADE_PROTOCOL.length + 3)
      .split("/")
      .map(Number);
    const grid = fadeGrid(z, x, y);
    // 완전히 사라질 타일은 받지도 않는다
    if (grid === "drop") return { data: await createImageBitmap(new ImageData(1, 1)) };
    const res = await fetch(`/api/traffic/tile/${z}/${x}/${y}`, { signal: abort.signal });
    if (!res.ok) throw new Error(`traffic tile ${res.status}`);
    const bmp = await createImageBitmap(await res.blob());

    // 빈 타일(1×1 투명)이거나 전부 관내면 그대로 쓴다
    if (grid === "keep" || bmp.width < 8 || typeof OffscreenCanvas === "undefined") return { data: bmp };

    const w = bmp.width;
    const h = bmp.height;
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (!ctx) return { data: bmp };
    ctx.drawImage(bmp, 0, 0);
    bmp.close();
    const img = ctx.getImageData(0, 0, w, h);
    const px = img.data;
    const row = GRID + 1;
    for (let py = 0; py < h; py++) {
      const gy = (py / h) * GRID;
      const j = Math.min(GRID - 1, Math.floor(gy));
      const ty = gy - j;
      for (let pxi = 0; pxi < w; pxi++) {
        const a = (py * w + pxi) * 4 + 3;
        if (px[a] === 0) continue;
        const gx = (pxi / w) * GRID;
        const i = Math.min(GRID - 1, Math.floor(gx));
        const tx = gx - i;
        const f00 = grid[j * row + i];
        const f10 = grid[j * row + i + 1];
        const f01 = grid[(j + 1) * row + i];
        const f11 = grid[(j + 1) * row + i + 1];
        const f = (f00 * (1 - tx) + f10 * tx) * (1 - ty) + (f01 * (1 - tx) + f11 * tx) * ty;
        px[a] = Math.round(px[a] * f);
      }
    }
    ctx.putImageData(img, 0, 0);
    return { data: await createImageBitmap(canvas) };
  });
}
