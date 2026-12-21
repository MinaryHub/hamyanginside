import type { ExpressionSpecification, Map as MlMap } from "maplibre-gl";
import {
  FLOOR_HEIGHT_BUCKETS,
  floorHeightBucketTag,
  quantizeFloorHeightBucket,
  type FloorHeightBucketTag,
} from "./buildings3d";

/**
 * 낮·노을의 건물 외벽 — 용도(c)·평균 층고(건물 높이 ÷ 층수)·줌 레벨(z14~z18)을 반영한 외벽 무늬.
 *
 * MapLibre 의 fill-extrusion-pattern 은 화면 픽셀 크기가 고정되어 있어 한 가지 타일만 쓰면
 * 줌인(z=18+)할 때 한 층 높이가 절반(1.5m)으로 줄어 창문이 2배로 빽빽하게 보인다.
 * z=18 마스터 캔버스를 한 번 그린 뒤 half/quarter 로 부드럽게 축소하고,
 * 정수 pixelRatio(2/2/4/4/8)로 z14~z18 타일을 등록해 어느 줌에서든
 * meters_per_window_row = (H / (pixelRatio * GRID)) * 2^(16 - tileZoom) ≈ bucket(m) 을 유지한다.
 */

export const FACADE_ZOOM_TIERS = [14, 15, 16, 17, 18] as const;
export type FacadeZoomTier = (typeof FACADE_ZOOM_TIERS)[number];

export function resolveFacadeZoomTier(zoom: number): FacadeZoomTier {
  const z = Math.floor(zoom);
  if (z <= 14) return 14;
  if (z >= 18) return 18;
  return z as FacadeZoomTier;
}

/** 무늬 한 장의 칸 수 (가로·세로) — 8층·8칸마다 반복 */
export const FACADE_GRID = 8;
/** z=18 Retina(pixelRatio 2) 마스터 가로 픽셀 — 4의 배수(208 / 104 / 52, 칸당 약 3.16m) */
export const FACADE_MASTER_W = 208;
const CELL_W = FACADE_MASTER_W / FACADE_GRID;

/** 버킷 층고(m) → z=18(pixelRatio 2) 마스터 타일 세로 픽셀 (4의 배수) */
export function masterHeightForBucket(bucket: number): number {
  return Math.max(96, Math.round((FACADE_GRID * bucket * 8) / 4) * 4);
}

/** 시드가 같으면 늘 같은 배치 */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

/** 유리 한 장 — 위쪽은 하늘이 비쳐 밝고 아래로 갈수록 짙다 */
function glass(ctx: Ctx, x: number, y: number, w: number, h: number, top: string, bottom: string) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** 벽면에 아주 옅은 얼룩 — 단색 판처럼 보이지 않게 */
function grain(ctx: Ctx, rand: Rand, width: number, height: number, dark: string, light: string, amount: number) {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = rand() < 0.5 ? dark : light;
    ctx.fillRect(
      Math.floor(rand() * width),
      Math.floor(rand() * height),
      2 + Math.floor(rand() * 3),
      1 + Math.floor(rand() * 2),
    );
  }
}

interface FacadeStyle {
  id: string;
  seed: number;
  draw: (ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) => void;
}

/** 아파트 — 세대(2칸)마다 넓은 발코니 창, 세대 사이에 좁은 벽기둥 */
function apartment(wall: string, slab: string, glassTop: string, glassBottom: string, accent?: string) {
  return (ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, height);
    grain(ctx, rand, width, height, "rgba(0,0,0,0.025)", "rgba(255,255,255,0.05)", 240);
    const unit = cellW * 2;
    const stroke = Math.max(2, Math.round(cellW / 12));
    const padX = Math.max(3, Math.round(cellW * 0.17));
    const gh = Math.max(4, Math.round(cellH * 0.56));
    const padY = Math.max(2, Math.round(cellH * 0.2));
    const slabH = Math.max(2, Math.round(cellH * 0.16));
    for (let r = 0; r < FACADE_GRID; r++) {
      const y = Math.round(r * cellH);
      for (let u = 0; u < FACADE_GRID / 2; u++) {
        const x = u * unit;
        const gx = x + padX;
        const gw = unit - padX * 2;
        const gy = y + padY;
        glass(ctx, gx, gy, gw, gh, glassTop, glassBottom);
        ctx.fillStyle = "rgba(255,255,255,0.58)";
        ctx.fillRect(gx + Math.floor(gw / 2) - Math.floor(stroke / 2), gy, stroke, gh);
        const t = rand();
        if (t < 0.22) {
          ctx.fillStyle = "rgba(236,228,214,0.75)";
          ctx.fillRect(gx, gy, gw, Math.round(gh * (0.3 + rand() * 0.5)));
        } else if (t < 0.3) {
          ctx.fillStyle = "rgba(60,70,84,0.35)";
          ctx.fillRect(gx, gy, gw, gh);
        }
      }
      ctx.fillStyle = slab;
      ctx.fillRect(0, Math.round((r + 1) * cellH) - slabH, width, slabH);
    }
    if (accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, Math.max(4, Math.round(cellW * 0.25)), height);
    }
  };
}

/** 저층 주택 — 벽돌·타일 벽에 작은 창이 띄엄띄엄 */
function house(wall: string, mortar: string | null, frame: string, glassTop: string, glassBottom: string) {
  return (ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, height);
    if (mortar) {
      const brickH = Math.max(3, Math.round(cellH / 6));
      const brickW = Math.max(6, Math.round(cellW / 3));
      for (let y = 0; y < height; y += brickH) {
        ctx.fillStyle = mortar;
        ctx.fillRect(0, y, width, 1);
        const offset = Math.floor(y / brickH) % 2 === 0 ? 0 : Math.floor(brickW / 2);
        for (let x = offset; x < width; x += brickW) {
          const v = rand();
          if (v < 0.3) {
            ctx.fillStyle = v < 0.15 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)";
            ctx.fillRect(x, y + 1, brickW - 1, brickH - 1);
          }
        }
      }
    } else {
      grain(ctx, rand, width, height, "rgba(0,0,0,0.04)", "rgba(255,255,255,0.06)", 340);
    }
    const cols = Array.from({ length: FACADE_GRID }, () => {
      const v = rand();
      return v < 0.25 ? "none" : v < 0.55 ? "wide" : "narrow";
    });
    const frameW = Math.max(2, Math.round(cellW / 12));
    const wh = Math.max(4, Math.round(cellH * 0.48));
    const padY = Math.max(2, Math.round((cellH - wh) * 0.45));
    for (let r = 0; r < FACADE_GRID; r++) {
      const y = Math.round(r * cellH);
      for (let col = 0; col < FACADE_GRID; col++) {
        if (cols[col] === "none" || rand() < 0.08) continue;
        const ww = cols[col] === "wide" ? Math.round(cellW * 0.72) : Math.round(cellW * 0.48);
        const x = col * cellW + Math.round((cellW - ww) / 2);
        const wy = y + padY;
        ctx.fillStyle = frame;
        ctx.fillRect(x - frameW, wy - frameW, ww + frameW * 2, wh + frameW * 2);
        glass(ctx, x, wy, ww, wh, glassTop, glassBottom);
      }
    }
  };
}

/** 유리 커튼월 — 칸마다 반사가 조금씩 다른 푸른 유리, 가는 멀리언과 층 띠 */
function curtainWall(ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) {
  ctx.fillStyle = "#7f9fbd";
  ctx.fillRect(0, 0, width, height);
  for (let r = 0; r < FACADE_GRID; r++) {
    const y0 = Math.round(r * cellH);
    const y1 = Math.round((r + 1) * cellH);
    const gh = Math.max(1, y1 - y0);
    for (let col = 0; col < FACADE_GRID; col++) {
      const k = rand();
      const top = k < 0.3 ? "#c4d8ea" : k < 0.75 ? "#a9c3dc" : "#93b2cf";
      const bottom = k < 0.3 ? "#86a6c4" : k < 0.75 ? "#7898b8" : "#6888a9";
      glass(ctx, col * cellW, y0, cellW, gh, top, bottom);
    }
  }
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#ffffff";
  const sheenStep = Math.max(48, Math.round(cellW * 2.6));
  const sheenW = Math.max(18, Math.round(cellW * 1.1));
  for (let i = -height; i < width; i += sheenStep) {
    ctx.beginPath();
    ctx.moveTo(i, height);
    ctx.lineTo(i + sheenW, height);
    ctx.lineTo(i + sheenW + height, 0);
    ctx.lineTo(i + height, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const mullionW = Math.max(2, Math.round(cellW / 12));
  ctx.fillStyle = "rgba(225,233,241,0.78)";
  for (let col = 0; col < FACADE_GRID; col++) ctx.fillRect(col * cellW, 0, mullionW, height);
  ctx.fillStyle = "#58708a";
  const spandrelH = Math.max(2, Math.round(cellH * 0.16));
  for (let r = 0; r < FACADE_GRID; r++) {
    ctx.fillRect(0, Math.round((r + 1) * cellH) - spandrelH, width, spandrelH);
  }
}

/** 띠창 건물 — 층마다 길게 이어진 유리, 사이에 벽 띠 (상가·학교·공공) */
function ribbon(wall: string, glassTop: string, glassBottom: string, mullion: string, ratio: number) {
  return (ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, height);
    grain(ctx, rand, width, height, "rgba(0,0,0,0.03)", "rgba(255,255,255,0.05)", 220);
    const gh = Math.max(4, Math.round(cellH * ratio));
    const padY = Math.round((cellH - gh) * 0.42);
    const mulW = Math.max(2, Math.round(cellW / 10));
    const subMulW = Math.max(1, Math.round(mulW / 2));
    for (let r = 0; r < FACADE_GRID; r++) {
      const y = Math.round(r * cellH) + padY;
      glass(ctx, 0, y, width, gh, glassTop, glassBottom);
      ctx.fillStyle = mullion;
      for (let col = 0; col < FACADE_GRID; col++) {
        ctx.fillRect(col * cellW, y, mulW, gh);
        ctx.fillRect(col * cellW + cellW / 2, y, subMulW, gh);
      }
      for (let col = 0; col < FACADE_GRID; col++) {
        if (rand() < 0.2) {
          ctx.fillStyle = "rgba(240,236,226,0.7)";
          ctx.fillRect(col * cellW + mulW, y, cellW - mulW, Math.round(gh * 0.5));
        }
      }
    }
  };
}

/** 공장·창고 — 세로 골 샌드위치 패널, 위쪽에 좁은 채광창 */
function industrial(ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) {
  ctx.fillStyle = "#dde2e7";
  ctx.fillRect(0, 0, width, height);
  const ribStep = Math.max(4, Math.round(cellW / 4));
  for (let x = 0; x < width; x += ribStep) {
    ctx.fillStyle = "rgba(90,104,120,0.16)";
    ctx.fillRect(x, 0, Math.max(1, Math.round(ribStep / 3)), height);
  }
  grain(ctx, rand, width, height, "rgba(0,0,0,0.035)", "rgba(255,255,255,0.05)", 180);
  const skyH = Math.max(3, Math.round(cellH * 0.24));
  for (let r = 0; r < FACADE_GRID; r++) {
    const y = Math.round(r * cellH);
    ctx.fillStyle = "rgba(80,94,110,0.22)";
    ctx.fillRect(0, Math.round((r + 1) * cellH) - 2, width, 2);
    if (r % 4 === 1) glass(ctx, 0, y + 3, width, skyH, "#b6c8d8", "#8ba3ba");
  }
}

/** 한옥·서원·정자 — 따뜻한 한지 회벽, 짙은 목재 기둥·보, 격자 창살, 기단부 */
function hanok(ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) {
  ctx.fillStyle = "#f4ede0";
  ctx.fillRect(0, 0, width, height);
  grain(ctx, rand, width, height, "rgba(107,76,53,0.04)", "rgba(255,255,255,0.08)", 260);
  const beamH = Math.max(3, Math.round(cellH * 0.16));
  const plinthH = Math.max(3, Math.round(cellH * 0.18));
  const pillarW = Math.max(3, Math.round(cellW * 0.16));
  const frameW = Math.max(2, Math.round(cellW / 13));
  for (let r = 0; r < FACADE_GRID; r++) {
    const y = Math.round(r * cellH);
    // 상단 목재 도리·보
    ctx.fillStyle = "#6b4c35";
    ctx.fillRect(0, y, width, beamH);
    // 하단 댓돌/기단선
    ctx.fillStyle = "#a8a299";
    ctx.fillRect(0, Math.round((r + 1) * cellH) - plinthH, width, plinthH);
    // 목재 기둥과 전통 격자 창호
    for (let col = 0; col < FACADE_GRID; col++) {
      const x = col * cellW;
      ctx.fillStyle = "#5c3f2b";
      ctx.fillRect(x, y, pillarW, Math.ceil(cellH));
      if (col % 2 === 1 && rand() > 0.18) {
        const wy = y + beamH + Math.max(2, Math.round(cellH * 0.1));
        const wh = Math.max(5, Math.round(cellH * 0.44));
        const wx = x + pillarW + Math.round(cellW * 0.08);
        const ww = Math.max(6, Math.round(cellW - pillarW - cellW * 0.22));
        ctx.fillStyle = "#6b4c35";
        ctx.fillRect(wx - frameW, wy - frameW, ww + frameW * 2, wh + frameW * 2);
        ctx.fillStyle = rand() < 0.35 ? "#ede2cc" : "#dfd3bb";
        ctx.fillRect(wx, wy, ww, wh);
        // 격자 창살
        ctx.fillStyle = "#7a573e";
        ctx.fillRect(wx + Math.floor(ww / 2), wy, Math.max(1, Math.round(frameW * 0.7)), wh);
        ctx.fillRect(wx, wy + Math.floor(wh / 2), ww, Math.max(1, Math.round(frameW * 0.7)));
      }
    }
  }
}

const FACADE_STYLES: FacadeStyle[] = [
  { id: "fac-apt-a", seed: 7, draw: apartment("#f6f2e8", "#ded6c8", "#c2d4e2", "#88a0b6") },
  { id: "fac-apt-b", seed: 19, draw: apartment("#ede3d2", "#d6c9b4", "#bccfd9", "#8199ad", "#b49a79") },
  { id: "fac-res-brick", seed: 31, draw: house("#a5624a", "rgba(218,200,182,0.35)", "#f0e8dc", "#b5c7d4", "#6b8294") },
  { id: "fac-res-beige", seed: 43, draw: house("#dfd2bc", null, "#867764", "#becfd9", "#788ea0") },
  { id: "fac-com-glass", seed: 59, draw: curtainWall },
  { id: "fac-com-shop", seed: 67, draw: ribbon("#e5e1d8", "#a4bdd1", "#6c89a3", "rgba(220,218,210,0.9)", 0.62) },
  { id: "fac-public", seed: 79, draw: ribbon("#f0e7d4", "#bfd2de", "#7b96aa", "rgba(255,252,246,0.88)", 0.5) },
  { id: "fac-ind", seed: 97, draw: industrial },
  { id: "fac-mix", seed: 109, draw: house("#e9e3d7", null, "#afa698", "#c0d0dc", "#7d93a6") },
  { id: "fac-hanok", seed: 127, draw: hanok },
];

function downsampleCanvas(src: HTMLCanvasElement, width: number, height: number): ImageData | null {
  const dst = document.createElement("canvas");
  dst.width = width;
  dst.height = height;
  const ctx = dst.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

/**
 * z=18 마스터 캔버스를 half/quarter 로 축소해 정수 pixelRatio 로 z14~z18 타일을 일괄 등록한다.
 * (MapLibre pixel_ratio 속성이 Uint16 이므로 정수만 사용)
 */
export function registerZoomTierSprites(
  map: MlMap,
  spritePrefix: string,
  masterCanvas: HTMLCanvasElement,
): void {
  const w = masterCanvas.width;
  const h = masterCanvas.height;
  const hw = w / 2;
  const hh = h / 2;
  const qw = w / 4;
  const qh = h / 4;
  const mCtx = masterCanvas.getContext("2d");
  if (!mCtx) return;

  const masterImg = mCtx.getImageData(0, 0, w, h);
  const halfImg = downsampleCanvas(masterCanvas, hw, hh);
  const quarterImg = downsampleCanvas(masterCanvas, qw, qh);
  if (!halfImg || !quarterImg) return;

  const tierSpecs: { tier: FacadeZoomTier; img: ImageData; width: number; height: number; pixelRatio: number }[] = [
    { tier: 18, img: masterImg, width: w, height: h, pixelRatio: 2 },
    { tier: 17, img: halfImg, width: hw, height: hh, pixelRatio: 2 },
    { tier: 16, img: halfImg, width: hw, height: hh, pixelRatio: 4 },
    { tier: 15, img: quarterImg, width: qw, height: qh, pixelRatio: 4 },
    { tier: 14, img: quarterImg, width: qw, height: qh, pixelRatio: 8 },
  ];

  for (const spec of tierSpecs) {
    const id = `${spritePrefix}-z${spec.tier}`;
    if (map.hasImage(id)) continue;
    map.addImage(
      id,
      { width: spec.width, height: spec.height, data: new Uint8Array(spec.img.data.buffer.slice(0)) },
      { pixelRatio: spec.pixelRatio },
    );
  }
}

export function registerFacadePatterns(map: MlMap): void {
  for (const bucket of FLOOR_HEIGHT_BUCKETS) {
    const tag = floorHeightBucketTag(bucket);
    const height = masterHeightForBucket(bucket);
    const cellH = height / FACADE_GRID;
    for (const st of FACADE_STYLES) {
      if (FACADE_ZOOM_TIERS.every((t) => map.hasImage(`${st.id}-${tag}-z${t}`))) continue;
      const c = document.createElement("canvas");
      c.width = FACADE_MASTER_W;
      c.height = height;
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      st.draw(ctx, rng(st.seed), FACADE_MASTER_W, height, CELL_W, cellH);
      registerZoomTierSprites(map, `${st.id}-${tag}`, c);
    }
  }
}

/** 건물 번호로 만든 0/1 — 같은 용도라도 이웃 건물끼리 외벽이 달라 보이게 */
const ALT: ExpressionSpecification = ["%", ["to-number", ["id"], 0], 2];

function basePatternForTag(
  tag: FloorHeightBucketTag,
  zoomTier: FacadeZoomTier,
): ExpressionSpecification {
  const s = (name: string) => `${name}-${tag}-z${zoomTier}`;
  const inner: ExpressionSpecification = [
    "match",
    ["get", "c"],
    "a",
    ["match", ALT, 0, s("fac-apt-a"), s("fac-apt-b")],
    "r",
    ["match", ALT, 0, s("fac-res-brick"), s("fac-res-beige")],
    "c",
    [
      "case",
      [">=", ["coalesce", ["get", "h"], 0], 30],
      s("fac-com-glass"),
      ["match", ALT, 0, s("fac-com-shop"), s("fac-com-glass")],
    ],
    "s",
    s("fac-public"),
    "i",
    s("fac-ind"),
    ["match", ALT, 0, s("fac-mix"), s("fac-res-beige")],
  ];
  return ["case", ["==", ["coalesce", ["get", "hr"], 0], 1], s("fac-hanok"), inner];
}

/** 건물 용도(c)·평균 층고 버킷(fhb)·줌 티어(z14~z18)별 실높이 비례 외벽 무늬 표현식 */
export function buildFacadePatternExpr(
  avgFloorHeightOverrideM?: number | null,
  zoomTier: FacadeZoomTier = 17,
): ExpressionSpecification {
  if (avgFloorHeightOverrideM != null && avgFloorHeightOverrideM > 0) {
    return basePatternForTag(
      floorHeightBucketTag(quantizeFloorHeightBucket(avgFloorHeightOverrideM)),
      zoomTier,
    );
  }
  return [
    "match",
    ["coalesce", ["get", "fhb"], "fh30"],
    "fh26",
    basePatternForTag("fh26", zoomTier),
    "fh30",
    basePatternForTag("fh30", zoomTier),
    "fh34",
    basePatternForTag("fh34", zoomTier),
    "fh38",
    basePatternForTag("fh38", zoomTier),
    basePatternForTag("fh44", zoomTier),
  ];
}

export const FACADE_PATTERN: ExpressionSpecification = buildFacadePatternExpr(null, 17);
