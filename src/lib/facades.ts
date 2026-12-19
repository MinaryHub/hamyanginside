import type { ExpressionSpecification, Map as MlMap } from "maplibre-gl";
import {
  FLOOR_HEIGHT_BUCKETS,
  floorHeightBucketTag,
  quantizeFloorHeightBucket,
  type FloorHeightBucketTag,
} from "./buildings3d";

/**
 * 낮·노을의 건물 외벽 — 용도(c)와 평균 층 높이(건물 높이 ÷ 층수)를 반영한 외벽 무늬.
 *
 * 실제 사진을 쓰지 않고, 건물 용도(c)와 평균 층고 버킷(2.6 / 3.0 / 3.4 / 3.8 / 4.4m)만으로
 * 세로 창문 줄 수와 층 간격이 실제 비율에 맞게 보이도록 캔버스 타일을 생성한다.
 *   아파트      흰·베이지 벽에 세대마다 넓은 발코니 유리, 층마다 슬래브 줄
 *   주거·주택   적벽돌 다세대 빌라, 베이지 타일 주택
 *   상업·업무   푸른 유리 커튼월(고층), 띠창이 이어진 상가 건물
 *   학교·공공   아이보리 벽에 길게 이어진 띠창
 *   산업·물류   세로 골이 있는 샌드위치 패널, 위쪽에 좁은 채광창
 *
 * 야경 창문 무늬(nightCity.ts)와 같은 가로·세로 버킷 격자를 쓴다.
 */

/** 무늬 한 장의 칸 수 (가로·세로) — 8층·8칸마다 반복 */
const GRID = 8;
/** 가로 기준 픽셀(pixelRatio 2 → 화면 48px, 한 칸 6px) */
const WIDTH = 96;
const CELL_W = WIDTH / GRID;

/** 버킷 층고(m) → 타일 세로 픽셀. pixelRatio 2 에서 한 칸이 약 2 * bucket CSS px */
function tileHeightForBucket(bucket: number): number {
  return Math.max(48, Math.round(GRID * bucket * 4));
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
      1 + Math.floor(rand() * 2),
      1,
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
    grain(ctx, rand, width, height, "rgba(0,0,0,0.025)", "rgba(255,255,255,0.05)", 90);
    const unit = cellW * 2;
    const gh = Math.max(2, Math.round(cellH * 0.58));
    const padY = Math.max(1, Math.round(cellH * 0.2));
    const slabH = Math.max(1, Math.round(cellH * 0.16));
    for (let r = 0; r < GRID; r++) {
      const y = Math.round(r * cellH);
      for (let u = 0; u < GRID / 2; u++) {
        const x = u * unit;
        const gx = x + 2;
        const gw = unit - 4;
        const gy = y + padY;
        glass(ctx, gx, gy, gw, gh, glassTop, glassBottom);
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(gx + Math.floor(gw / 2), gy, 1, gh);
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
      ctx.fillRect(0, 0, 3, height);
    }
  };
}

/** 저층 주택 — 벽돌·타일 벽에 작은 창이 띄엄띄엄 */
function house(wall: string, mortar: string | null, frame: string, glassTop: string, glassBottom: string) {
  return (ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, height);
    if (mortar) {
      for (let y = 0; y < height; y += 2) {
        ctx.fillStyle = mortar;
        ctx.fillRect(0, y, width, 1);
        for (let x = (y / 2) % 2 === 0 ? 0 : 2; x < width; x += 4) {
          const v = rand();
          if (v < 0.3) {
            ctx.fillStyle = v < 0.15 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)";
            ctx.fillRect(x, y + 1, 3, 1);
          }
        }
      }
    } else {
      grain(ctx, rand, width, height, "rgba(0,0,0,0.04)", "rgba(255,255,255,0.06)", 140);
    }
    const cols = Array.from({ length: GRID }, () => {
      const v = rand();
      return v < 0.25 ? "none" : v < 0.55 ? "wide" : "narrow";
    });
    const wh = Math.max(2, Math.round(cellH * 0.5));
    const padY = Math.max(1, Math.round((cellH - wh) * 0.45));
    for (let r = 0; r < GRID; r++) {
      const y = Math.round(r * cellH);
      for (let col = 0; col < GRID; col++) {
        if (cols[col] === "none" || rand() < 0.08) continue;
        const ww = cols[col] === "wide" ? cellW - 3 : Math.round(cellW * 0.5);
        const x = col * cellW + Math.round((cellW - ww) / 2);
        const wy = y + padY;
        ctx.fillStyle = frame;
        ctx.fillRect(x - 1, wy - 1, ww + 2, wh + 2);
        glass(ctx, x, wy, ww, wh, glassTop, glassBottom);
      }
    }
  };
}

/** 유리 커튼월 — 칸마다 반사가 조금씩 다른 푸른 유리, 가는 멀리언과 층 띠 */
function curtainWall(ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) {
  ctx.fillStyle = "#7f9fbd";
  ctx.fillRect(0, 0, width, height);
  for (let r = 0; r < GRID; r++) {
    const y0 = Math.round(r * cellH);
    const y1 = Math.round((r + 1) * cellH);
    const gh = Math.max(1, y1 - y0);
    for (let col = 0; col < GRID; col++) {
      const k = rand();
      const top = k < 0.3 ? "#c4d8ea" : k < 0.75 ? "#a9c3dc" : "#93b2cf";
      const bottom = k < 0.3 ? "#86a6c4" : k < 0.75 ? "#7898b8" : "#6888a9";
      glass(ctx, col * cellW, y0, cellW, gh, top, bottom);
    }
  }
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#ffffff";
  for (let i = -height; i < width; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, height);
    ctx.lineTo(i + 14, height);
    ctx.lineTo(i + 14 + height, 0);
    ctx.lineTo(i + height, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(225,233,241,0.75)";
  for (let col = 0; col < GRID; col++) ctx.fillRect(col * cellW, 0, 1, height);
  ctx.fillStyle = "#58708a";
  const spandrelH = Math.max(1, Math.round(cellH * 0.15));
  for (let r = 0; r < GRID; r++) {
    ctx.fillRect(0, Math.round((r + 1) * cellH) - spandrelH, width, spandrelH);
  }
}

/** 띠창 건물 — 층마다 길게 이어진 유리, 사이에 벽 띠 (상가·학교·공공) */
function ribbon(wall: string, glassTop: string, glassBottom: string, mullion: string, ratio: number) {
  return (ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, height);
    grain(ctx, rand, width, height, "rgba(0,0,0,0.03)", "rgba(255,255,255,0.05)", 80);
    const gh = Math.max(2, Math.round(cellH * ratio));
    const padY = Math.round((cellH - gh) * 0.4);
    for (let r = 0; r < GRID; r++) {
      const y = Math.round(r * cellH) + padY;
      glass(ctx, 0, y, width, gh, glassTop, glassBottom);
      ctx.fillStyle = mullion;
      for (let col = 0; col < GRID; col++) {
        ctx.fillRect(col * cellW, y, 2, gh);
        ctx.fillRect(col * cellW + cellW / 2, y, 1, gh);
      }
      for (let col = 0; col < GRID; col++) {
        if (rand() < 0.2) {
          ctx.fillStyle = "rgba(240,236,226,0.7)";
          ctx.fillRect(col * cellW + 2, y, cellW - 2, Math.round(gh * 0.5));
        }
      }
    }
  };
}

/** 공장·창고 — 세로 골 샌드위치 패널, 위쪽에 좁은 채광창 */
function industrial(ctx: Ctx, rand: Rand, width: number, height: number, _cellW: number, cellH: number) {
  ctx.fillStyle = "#dde2e7";
  ctx.fillRect(0, 0, width, height);
  for (let x = 0; x < width; x += 3) {
    ctx.fillStyle = "rgba(90,104,120,0.16)";
    ctx.fillRect(x, 0, 1, height);
  }
  grain(ctx, rand, width, height, "rgba(0,0,0,0.035)", "rgba(255,255,255,0.05)", 60);
  const skyH = Math.max(2, Math.round(cellH * 0.25));
  for (let r = 0; r < GRID; r++) {
    const y = Math.round(r * cellH);
    ctx.fillStyle = "rgba(80,94,110,0.22)";
    ctx.fillRect(0, Math.round((r + 1) * cellH) - 1, width, 1);
    if (r % 4 === 1) glass(ctx, 0, y + 2, width, skyH, "#b6c8d8", "#8ba3ba");
  }
}

/** 한옥·서원·정자 — 따뜻한 한지 회벽, 짙은 목재 기둥·보, 격자 창살, 기단부 */
function hanok(ctx: Ctx, rand: Rand, width: number, height: number, cellW: number, cellH: number) {
  ctx.fillStyle = "#f4ede0";
  ctx.fillRect(0, 0, width, height);
  grain(ctx, rand, width, height, "rgba(107,76,53,0.04)", "rgba(255,255,255,0.08)", 110);
  const beamH = Math.max(2, Math.round(cellH * 0.16));
  const plinthH = Math.max(2, Math.round(cellH * 0.18));
  for (let r = 0; r < GRID; r++) {
    const y = Math.round(r * cellH);
    // 상단 목재 도리·보
    ctx.fillStyle = "#6b4c35";
    ctx.fillRect(0, y, width, beamH);
    // 하단 댓돌/기단선
    ctx.fillStyle = "#a8a299";
    ctx.fillRect(0, Math.round((r + 1) * cellH) - plinthH, width, plinthH);
    // 목재 기둥과 전통 격자 창호
    for (let col = 0; col < GRID; col++) {
      const x = col * cellW;
      ctx.fillStyle = "#5c3f2b";
      ctx.fillRect(x, y, 2, Math.ceil(cellH));
      if (col % 2 === 1 && rand() > 0.18) {
        const wy = y + beamH + Math.max(1, Math.round(cellH * 0.1));
        const wh = Math.max(3, Math.round(cellH * 0.44));
        const wx = x + 3;
        const ww = Math.max(4, cellW - 4);
        ctx.fillStyle = "#6b4c35";
        ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
        ctx.fillStyle = rand() < 0.35 ? "#ede2cc" : "#dfd3bb";
        ctx.fillRect(wx, wy, ww, wh);
        // 격자 창살
        ctx.fillStyle = "#7a573e";
        ctx.fillRect(wx + Math.floor(ww / 2), wy, 1, wh);
        ctx.fillRect(wx, wy + Math.floor(wh / 2), ww, 1);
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

export function registerFacadePatterns(map: MlMap): void {
  for (const bucket of FLOOR_HEIGHT_BUCKETS) {
    const tag = floorHeightBucketTag(bucket);
    const height = tileHeightForBucket(bucket);
    const cellH = height / GRID;
    for (const st of FACADE_STYLES) {
      const spriteId = `${st.id}-${tag}`;
      if (map.hasImage(spriteId)) continue;
      const c = document.createElement("canvas");
      c.width = WIDTH;
      c.height = height;
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      st.draw(ctx, rng(st.seed), WIDTH, height, CELL_W, cellH);
      const img = ctx.getImageData(0, 0, WIDTH, height);
      map.addImage(
        spriteId,
        { width: WIDTH, height, data: new Uint8Array(img.data.buffer) },
        { pixelRatio: 2 },
      );
    }
  }
}

/** 건물 번호로 만든 0/1 — 같은 용도라도 이웃 건물끼리 외벽이 달라 보이게 */
const ALT: ExpressionSpecification = ["%", ["to-number", ["id"], 0], 2];

function basePatternForTag(tag: FloorHeightBucketTag): ExpressionSpecification {
  let inner: ExpressionSpecification;
  switch (tag) {
    case "fh26":
      inner = [
        "match", ["get", "c"],
        "a", ["match", ALT, 0, "fac-apt-a-fh26", "fac-apt-b-fh26"],
        "r", ["match", ALT, 0, "fac-res-brick-fh26", "fac-res-beige-fh26"],
        "c", ["case", [">=", ["coalesce", ["get", "h"], 0], 30], "fac-com-glass-fh26", ["match", ALT, 0, "fac-com-shop-fh26", "fac-com-glass-fh26"]],
        "s", "fac-public-fh26",
        "i", "fac-ind-fh26",
        ["match", ALT, 0, "fac-mix-fh26", "fac-res-beige-fh26"],
      ];
      break;
    case "fh30":
      inner = [
        "match", ["get", "c"],
        "a", ["match", ALT, 0, "fac-apt-a-fh30", "fac-apt-b-fh30"],
        "r", ["match", ALT, 0, "fac-res-brick-fh30", "fac-res-beige-fh30"],
        "c", ["case", [">=", ["coalesce", ["get", "h"], 0], 30], "fac-com-glass-fh30", ["match", ALT, 0, "fac-com-shop-fh30", "fac-com-glass-fh30"]],
        "s", "fac-public-fh30",
        "i", "fac-ind-fh30",
        ["match", ALT, 0, "fac-mix-fh30", "fac-res-beige-fh30"],
      ];
      break;
    case "fh34":
      inner = [
        "match", ["get", "c"],
        "a", ["match", ALT, 0, "fac-apt-a-fh34", "fac-apt-b-fh34"],
        "r", ["match", ALT, 0, "fac-res-brick-fh34", "fac-res-beige-fh34"],
        "c", ["case", [">=", ["coalesce", ["get", "h"], 0], 30], "fac-com-glass-fh34", ["match", ALT, 0, "fac-com-shop-fh34", "fac-com-glass-fh34"]],
        "s", "fac-public-fh34",
        "i", "fac-ind-fh34",
        ["match", ALT, 0, "fac-mix-fh34", "fac-res-beige-fh34"],
      ];
      break;
    case "fh38":
      inner = [
        "match", ["get", "c"],
        "a", ["match", ALT, 0, "fac-apt-a-fh38", "fac-apt-b-fh38"],
        "r", ["match", ALT, 0, "fac-res-brick-fh38", "fac-res-beige-fh38"],
        "c", ["case", [">=", ["coalesce", ["get", "h"], 0], 30], "fac-com-glass-fh38", ["match", ALT, 0, "fac-com-shop-fh38", "fac-com-glass-fh38"]],
        "s", "fac-public-fh38",
        "i", "fac-ind-fh38",
        ["match", ALT, 0, "fac-mix-fh38", "fac-res-beige-fh38"],
      ];
      break;
    case "fh44":
      inner = [
        "match", ["get", "c"],
        "a", ["match", ALT, 0, "fac-apt-a-fh44", "fac-apt-b-fh44"],
        "r", ["match", ALT, 0, "fac-res-brick-fh44", "fac-res-beige-fh44"],
        "c", ["case", [">=", ["coalesce", ["get", "h"], 0], 30], "fac-com-glass-fh44", ["match", ALT, 0, "fac-com-shop-fh44", "fac-com-glass-fh44"]],
        "s", "fac-public-fh44",
        "i", "fac-ind-fh44",
        ["match", ALT, 0, "fac-mix-fh44", "fac-res-beige-fh44"],
      ];
      break;
  }
  return ["case", ["==", ["coalesce", ["get", "hr"], 0], 1], `fac-hanok-${tag}`, inner];
}

/** 건물 용도(c)·평균 층고 버킷(fhb)별 외벽 무늬 표현식 */
export function buildFacadePatternExpr(avgFloorHeightOverrideM?: number | null): ExpressionSpecification {
  if (avgFloorHeightOverrideM != null && avgFloorHeightOverrideM > 0) {
    return basePatternForTag(floorHeightBucketTag(quantizeFloorHeightBucket(avgFloorHeightOverrideM)));
  }
  return [
    "match",
    ["coalesce", ["get", "fhb"], "fh30"],
    "fh26",
    basePatternForTag("fh26"),
    "fh30",
    basePatternForTag("fh30"),
    "fh34",
    basePatternForTag("fh34"),
    "fh38",
    basePatternForTag("fh38"),
    basePatternForTag("fh44"),
  ];
}

export const FACADE_PATTERN: ExpressionSpecification = buildFacadePatternExpr(null);
