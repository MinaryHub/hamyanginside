/**
 * 함양 8경 · 선비문화 3D 투어 정밀 절차적 건축·경관 메쉬 생성기.
 *
 * - 외부 3D 엔진·에셋 CDN 없이 순수 TypeScript로 한국 전통 건축(팔작·맞배·팔각지붕,
 *   추녀 반전·기와골·합각·용마루·치미·단청 공포·배흘림 원기둥·계자난간·홍예문 석성·여장·
 *   홍살문·일주문·무지개 목교·출렁다리·폭포·적송·연꽃지)을 정밀 생성한다.
 * - 정점 포맷: 비인덱스 삼각형 인터리브 Float32Array (정점당 10 float = 40 bytes)
 *   [px, py, pz, nx, ny, nz, r, g, b, matFlags]
 *   matFlags: 0=매트(석재·목재·회벽), 1=기와(은은한 스페큘러·기와결),
 *             2=한지창·청사초롱·전망유리(야간/노을 발광), 3=계곡수·폭포(애니메이션),
 *             4=수목(계절 틴트)
 * - 모든 지면 접촉 기단·암반은 -10m 하부 스커트를 포함해 DEM 경사면에서도 틈이 보이지 않는다.
 */

export const HERITAGE_VERTEX_FLOATS = 10;
export const HERITAGE_VERTEX_STRIDE = HERITAGE_VERTEX_FLOATS * 4;

export interface HeritageMonumentSpec {
  id: string;
  spotId: string;
  name: string;
  subtitle: string;
  desc: string;
  lat: number;
  lng: number;
  footprintRadiusM: number;
  groundBiasM: number;
  hasAnimatedWater: boolean;
  buildMesh: () => Float32Array;
}

type Vec3 = [number, number, number];
type RGB = [number, number, number];

const DEG = Math.PI / 180;
const SKIRT_Z = -10.0;

// 전통 한국 건축 정통 팔레트
const PAL = {
  granite: "#b8b4aa",
  graniteDark: "#87847c",
  graniteLight: "#d2cec4",
  granitePale: "#e2ded4",
  basalt: "#5f6368",
  cliff: "#625e58",
  cliffDark: "#45433f",
  giwa: "#2a2f36",
  giwaDark: "#1d2127",
  giwaLight: "#3e454e",
  ridge: "#333942",
  crimson: "#9e2d22",
  crimsonBright: "#b83528",
  timber: "#6b4628",
  timberDark: "#4b301b",
  timberLight: "#966a41",
  deck: "#8d643d",
  plaster: "#ece6d6",
  plasterWarm: "#e3dac4",
  dancheongJade: "#1f7a67",
  dancheongRed: "#b33227",
  dancheongGold: "#c99228",
  gold: "#e5b23a",
  hanji: "#f6e7bd",
  glassBlue: "#7ab8d8",
  waterEmerald: "#2d8f8b",
  waterDeep: "#1d666e",
  foam: "#e6f5f6",
  lotusLeaf: "#3d7a47",
  lotusPink: "#e07ca0",
  pineBark: "#70422b",
  pineLeaf: "#2a5d3b",
  pineLeafLight: "#387248",
  broadLeaf: "#437538",
  broadLeafAlt: "#5a8b3d",
  jar: "#462c1e",
  steel: "#7a8694",
  cable: "#36414d",
  earth: "#9c8566",
} as const;

const hexCache = new Map<string, RGB>();
function hexToRgb(hex: string): RGB {
  let c = hexCache.get(hex);
  if (c) return c;
  const h = hex.startsWith("#") ? hex.slice(1) : hex;
  const n = parseInt(h, 16);
  c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  hexCache.set(hex, c);
  return c;
}

function tintHex(hex: string, factor: number): RGB {
  const [r, g, b] = hexToRgb(hex);
  return [
    Math.min(1, Math.max(0, r * factor)),
    Math.min(1, Math.max(0, g * factor)),
    Math.min(1, Math.max(0, b * factor)),
  ];
}

function seeded(seed: number): () => number {
  let s = (Math.floor(seed * 9301) + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function norm3(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]);
  if (l < 1e-8) return [0, 0, 1];
  return [v[0] / l, v[1] / l, v[2] / l];
}

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

interface Xform {
  ox: number;
  oy: number;
  oz: number;
  cos: number;
  sin: number;
}

class MeshBuilder {
  private data: number[] = [];
  private stack: Xform[] = [{ ox: 0, oy: 0, oz: 0, cos: 1, sin: 0 }];

  pushTransform(ox: number, oy: number, oz = 0, yawDeg = 0): void {
    const p = this.stack[this.stack.length - 1];
    const rad = yawDeg * DEG;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    this.stack.push({
      ox: p.ox + ox * p.cos - oy * p.sin,
      oy: p.oy + ox * p.sin + oy * p.cos,
      oz: p.oz + oz,
      cos: p.cos * c - p.sin * s,
      sin: p.sin * c + p.cos * s,
    });
  }

  popTransform(): void {
    if (this.stack.length > 1) this.stack.pop();
  }

  private txPt(p: Vec3): Vec3 {
    const t = this.stack[this.stack.length - 1];
    return [t.ox + p[0] * t.cos - p[1] * t.sin, t.oy + p[0] * t.sin + p[1] * t.cos, t.oz + p[2]];
  }

  private txNrm(n: Vec3): Vec3 {
    const t = this.stack[this.stack.length - 1];
    return [n[0] * t.cos - n[1] * t.sin, n[0] * t.sin + n[1] * t.cos, n[2]];
  }

  private pushVert(p: Vec3, n: Vec3, rgb: RGB, mat: number): void {
    this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], rgb[0], rgb[1], rgb[2], mat);
  }

  addTri(p0: Vec3, p1: Vec3, p2: Vec3, color: string | RGB, mat = 0, expectedOut?: Vec3): void {
    const rgb = typeof color === "string" ? hexToRgb(color) : color;
    let n = norm3(cross3(sub3(p1, p0), sub3(p2, p0)));
    if (expectedOut && dot3(n, expectedOut) < 0) {
      n = [-n[0], -n[1], -n[2]];
    }
    const wp0 = this.txPt(p0);
    const wp1 = this.txPt(p1);
    const wp2 = this.txPt(p2);
    const wn = norm3(this.txNrm(n));
    this.pushVert(wp0, wn, rgb, mat);
    this.pushVert(wp1, wn, rgb, mat);
    this.pushVert(wp2, wn, rgb, mat);
  }

  addTriSmooth(
    p0: Vec3,
    n0: Vec3,
    p1: Vec3,
    n1: Vec3,
    p2: Vec3,
    n2: Vec3,
    color: string | RGB,
    mat = 0,
  ): void {
    const rgb = typeof color === "string" ? hexToRgb(color) : color;
    this.pushVert(this.txPt(p0), norm3(this.txNrm(n0)), rgb, mat);
    this.pushVert(this.txPt(p1), norm3(this.txNrm(n1)), rgb, mat);
    this.pushVert(this.txPt(p2), norm3(this.txNrm(n2)), rgb, mat);
  }

  addQuad(
    p0: Vec3,
    p1: Vec3,
    p2: Vec3,
    p3: Vec3,
    color: string | RGB,
    mat = 0,
    expectedOut?: Vec3,
  ): void {
    this.addTri(p0, p1, p2, color, mat, expectedOut);
    this.addTri(p0, p2, p3, color, mat, expectedOut);
  }

  addBox(
    cx: number,
    cy: number,
    zMin: number,
    w: number,
    d: number,
    h: number,
    color: string | RGB,
    mat = 0,
    yawDeg = 0,
  ): void {
    if (yawDeg !== 0) {
      this.pushTransform(cx, cy, zMin, yawDeg);
      this.addBoxLocal(0, 0, 0, w, d, h, color, mat);
      this.popTransform();
      return;
    }
    this.addBoxLocal(cx, cy, zMin, w, d, h, color, mat);
  }

  private addBoxLocal(
    cx: number,
    cy: number,
    z0: number,
    w: number,
    d: number,
    h: number,
    color: string | RGB,
    mat: number,
  ): void {
    const x0 = cx - w * 0.5;
    const x1 = cx + w * 0.5;
    const y0 = cy - d * 0.5;
    const y1 = cy + d * 0.5;
    const z1 = z0 + h;
    const c = typeof color === "string" ? hexToRgb(color) : color;
    const p000: Vec3 = [x0, y0, z0];
    const p100: Vec3 = [x1, y0, z0];
    const p110: Vec3 = [x1, y1, z0];
    const p010: Vec3 = [x0, y1, z0];
    const p001: Vec3 = [x0, y0, z1];
    const p101: Vec3 = [x1, y0, z1];
    const p111: Vec3 = [x1, y1, z1];
    const p011: Vec3 = [x0, y1, z1];
    this.addQuad(p000, p100, p101, p001, c, mat, [0, -1, 0]);
    this.addQuad(p110, p010, p011, p111, c, mat, [0, 1, 0]);
    this.addQuad(p100, p110, p111, p101, c, mat, [1, 0, 0]);
    this.addQuad(p010, p000, p001, p011, c, mat, [-1, 0, 0]);
    this.addQuad(p001, p101, p111, p011, c, mat, [0, 0, 1]);
    this.addQuad(p010, p110, p100, p000, c, mat, [0, 0, -1]);
  }

  /** 상단·하단 크기가 다른 사각뿔대(배흘림 성곽 석축·기단용) */
  addTrapezoid(
    cx: number,
    cy: number,
    z0: number,
    z1: number,
    wBot: number,
    dBot: number,
    wTop: number,
    dTop: number,
    color: string | RGB,
    mat = 0,
  ): void {
    const c = typeof color === "string" ? hexToRgb(color) : color;
    const b0: Vec3 = [cx - wBot * 0.5, cy - dBot * 0.5, z0];
    const b1: Vec3 = [cx + wBot * 0.5, cy - dBot * 0.5, z0];
    const b2: Vec3 = [cx + wBot * 0.5, cy + dBot * 0.5, z0];
    const b3: Vec3 = [cx - wBot * 0.5, cy + dBot * 0.5, z0];
    const t0: Vec3 = [cx - wTop * 0.5, cy - dTop * 0.5, z1];
    const t1: Vec3 = [cx + wTop * 0.5, cy - dTop * 0.5, z1];
    const t2: Vec3 = [cx + wTop * 0.5, cy + dTop * 0.5, z1];
    const t3: Vec3 = [cx - wTop * 0.5, cy + dTop * 0.5, z1];
    this.addQuad(b0, b1, t1, t0, c, mat, [0, -1, 0.25]);
    this.addQuad(b1, b2, t2, t1, c, mat, [1, 0, 0.25]);
    this.addQuad(b2, b3, t3, t2, c, mat, [0, 1, 0.25]);
    this.addQuad(b3, b0, t0, t3, c, mat, [-1, 0, 0.25]);
    this.addQuad(t0, t1, t2, t3, c, mat, [0, 0, 1]);
  }

  /** 원기둥·테이퍼 기둥·배흘림 원기둥 */
  addCylinder(
    cx: number,
    cy: number,
    z0: number,
    rBottom: number,
    rTop: number,
    h: number,
    segs: number,
    color: string | RGB,
    mat = 0,
    capTop = true,
  ): void {
    const c = typeof color === "string" ? hexToRgb(color) : color;
    const z1 = z0 + h;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      const p0: Vec3 = [cx + c0 * rBottom, cy + s0 * rBottom, z0];
      const p1: Vec3 = [cx + c1 * rBottom, cy + s1 * rBottom, z0];
      const p2: Vec3 = [cx + c1 * rTop, cy + s1 * rTop, z1];
      const p3: Vec3 = [cx + c0 * rTop, cy + s0 * rTop, z1];
      const n0 = norm3([c0, s0, (rBottom - rTop) / Math.max(0.1, h)]);
      const n1 = norm3([c1, s1, (rBottom - rTop) / Math.max(0.1, h)]);
      this.addTriSmooth(p0, n0, p1, n1, p2, n1, c, mat);
      this.addTriSmooth(p0, n0, p2, n1, p3, n0, c, mat);
      if (capTop && rTop > 0.01) {
        this.addTri([cx, cy, z1], p3, p2, c, mat, [0, 0, 1]);
      }
    }
  }

  /** 두 3D 점을 잇는 직사각/육각 빔(용마루·내림마루·케이블·짚라인·가지용) */
  addBeam(p0: Vec3, p1: Vec3, radius: number, color: string | RGB, mat = 0, segs = 4): void {
    const dir = sub3(p1, p0);
    const len = Math.hypot(dir[0], dir[1], dir[2]);
    if (len < 1e-4) return;
    const fwd = norm3(dir);
    const ref: Vec3 = Math.abs(fwd[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const right = norm3(cross3(fwd, ref));
    const up = norm3(cross3(right, fwd));
    const c = typeof color === "string" ? hexToRgb(color) : color;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2 + Math.PI * 0.25;
      const a1 = ((i + 1) / segs) * Math.PI * 2 + Math.PI * 0.25;
      const off0: Vec3 = [
        (right[0] * Math.cos(a0) + up[0] * Math.sin(a0)) * radius,
        (right[1] * Math.cos(a0) + up[1] * Math.sin(a0)) * radius,
        (right[2] * Math.cos(a0) + up[2] * Math.sin(a0)) * radius,
      ];
      const off1: Vec3 = [
        (right[0] * Math.cos(a1) + up[0] * Math.sin(a1)) * radius,
        (right[1] * Math.cos(a1) + up[1] * Math.sin(a1)) * radius,
        (right[2] * Math.cos(a1) + up[2] * Math.sin(a1)) * radius,
      ];
      const q0: Vec3 = [p0[0] + off0[0], p0[1] + off0[1], p0[2] + off0[2]];
      const q1: Vec3 = [p0[0] + off1[0], p0[1] + off1[1], p0[2] + off1[2]];
      const q2: Vec3 = [p1[0] + off1[0], p1[1] + off1[1], p1[2] + off1[2]];
      const q3: Vec3 = [p1[0] + off0[0], p1[1] + off0[1], p1[2] + off0[2]];
      const exp = norm3([off0[0] + off1[0], off0[1] + off1[1], off0[2] + off1[2]]);
      this.addQuad(q0, q1, q2, q3, c, mat, exp);
    }
  }

  /** DEM 경사면 노출 방지용 -10m 화강암 석축 기초 스커트 포함 기단(stylobate) */
  addPlinth(
    cx: number,
    cy: number,
    zTop: number,
    w: number,
    d: number,
    visibleH = 1.1,
    color: string = PAL.granite,
  ): void {
    const zBase = zTop - visibleH;
    const zBot = Math.min(-10, zBase - 10);
    // 경사면에서 드러나는 하부 기단은 화강암 석축(PAL.graniteDark)으로 마감한다
    this.addBox(cx, cy, zBot, w, d, zBase - zBot, PAL.graniteDark, 0);
    this.addBox(cx, cy, zBase, w, d, visibleH, color, 0);
    // 상단 갑석(기단 테두리 몰딩)
    this.addBox(cx, cy, zTop - 0.18, w + 0.24, d + 0.24, 0.2, PAL.graniteLight, 0);
  }

  /** 돌계단 + 소맷돌 */
  addStairs(
    cx: number,
    cy: number,
    zBottom: number,
    zTop: number,
    width: number,
    depth: number,
    steps = 5,
    yawDeg = 0,
  ): void {
    this.pushTransform(cx, cy, 0, yawDeg);
    const stepH = (zTop - zBottom) / steps;
    const stepD = depth / steps;
    for (let i = 0; i < steps; i++) {
      const top = zBottom + stepH * (i + 1);
      const yCenter = -depth * 0.5 + stepD * (i + 0.5);
      const dRem = depth - stepD * i;
      this.addBox(0, yCenter + (dRem - stepD) * 0.5, zBottom - 3.5, width, dRem, top - (zBottom - 3.5), i % 2 === 0 ? PAL.graniteLight : PAL.granite, 0);
    }
    // 양측 소맷돌
    const sideW = 0.28;
    for (const sx of [-1, 1]) {
      const x = sx * (width * 0.5 + sideW * 0.5);
      const p0: Vec3 = [x - sideW * 0.5, -depth * 0.5, zBottom - 3.5];
      const p1: Vec3 = [x + sideW * 0.5, -depth * 0.5, zBottom - 3.5];
      const p2: Vec3 = [x + sideW * 0.5, depth * 0.5, zBottom - 3.5];
      const p3: Vec3 = [x - sideW * 0.5, depth * 0.5, zBottom - 3.5];
      const t0: Vec3 = [x - sideW * 0.5, -depth * 0.5, zBottom + 0.5];
      const t1: Vec3 = [x + sideW * 0.5, -depth * 0.5, zBottom + 0.5];
      const t2: Vec3 = [x + sideW * 0.5, depth * 0.5, zTop + 0.4];
      const t3: Vec3 = [x - sideW * 0.5, depth * 0.5, zTop + 0.4];
      this.addQuad(t0, t1, t2, t3, PAL.graniteDark, 0, [0, -0.4, 1]);
      this.addQuad(p1, p2, t2, t1, PAL.graniteDark, 0, [1, 0, 0]);
      this.addQuad(p3, p0, t0, t3, PAL.graniteDark, 0, [-1, 0, 0]);
      this.addQuad(p0, p1, t1, t0, PAL.graniteDark, 0, [0, -1, 0]);
    }
    this.popTransform();
  }

  /**
   * 한국 전통 곡선 지붕(팔작·맞배·팔각·육각) — 추녀 반전, 기와골 리브, 합각/박공,
   * 용마루·치미·내림마루, 어두운 서까래 소핏, 단청 테두리 포함.
   */
  addKoreanRoof(opts: {
    cx?: number;
    cy?: number;
    zBase: number;
    width: number;
    depth: number;
    rise: number;
    style: "paljak" | "matbae" | "oct" | "hex";
    cornerLift?: number;
    color?: string;
    ridgeColor?: string;
    yawDeg?: number;
    doubleEave?: boolean;
  }): void {
    const cx = opts.cx ?? 0;
    const cy = opts.cy ?? 0;
    const hw = opts.width * 0.5;
    const hd = opts.depth * 0.5;
    const rise = opts.rise;
    const lift = opts.cornerLift ?? Math.min(0.85, Math.max(0.32, Math.min(hw, hd) * 0.14));
    const giwa = opts.color ?? PAL.giwa;
    const giwaRib = PAL.giwaDark;
    const ridgeCol = opts.ridgeColor ?? PAL.ridge;

    this.pushTransform(cx, cy, opts.zBase, opts.yawDeg ?? 0);

    // 겹처마(하단 처마 단청 라인 & 어두운 서까래)
    if (opts.style === "oct" || opts.style === "hex") {
      const sides = opts.style === "oct" ? 8 : 6;
      const radius = Math.max(hw, hd);
      const vSegs = 6;
      const apex: Vec3 = [0, 0, rise + lift * 0.25];
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2 + Math.PI / sides;
        const a1 = ((i + 1) / sides) * Math.PI * 2 + Math.PI / sides;
        const uSegs = 4;
        for (let v = 0; v < vSegs; v++) {
          const t0 = v / vSegs;
          const t1 = (v + 1) / vSegs;
          for (let u = 0; u < uSegs; u++) {
            const s0 = u / uSegs;
            const s1 = (u + 1) / uSegs;
            const pt = (t: number, s: number): Vec3 => {
              const rEdge = 1 + 0.04 * lift * t * Math.abs(s * 2 - 1) ** 2;
              const angX = Math.cos(a0) * (1 - s) + Math.cos(a1) * s;
              const angY = Math.sin(a0) * (1 - s) + Math.sin(a1) * s;
              const curveZ = rise * Math.pow(1 - t, 1.82);
              const earLift = lift * Math.pow(Math.abs(s * 2 - 1), 2.1) * Math.pow(t, 1.45);
              return [angX * radius * t * rEdge, angY * radius * t * rEdge, curveZ + earLift];
            };
            const q0 = pt(t0, s0);
            const q1 = pt(t0, s1);
            const q2 = pt(t1, s1);
            const q3 = pt(t1, s0);
            const tileCol = (u + v) % 2 === 0 ? tintHex(giwa, 1.03) : tintHex(giwa, 0.92);
            const exp: Vec3 = [
              (q0[0] + q1[0] + q2[0] + q3[0]) * 0.25,
              (q0[1] + q1[1] + q2[1] + q3[1]) * 0.25,
              1.4,
            ];
            this.addQuad(q0, q1, q2, q3, tileCol, 1, exp);
            // 소핏(밑면)
            this.addQuad(q0, q3, q2, q1, PAL.timberDark, 0, [0, 0, -1]);
          }
        }
        // 모서리 추녀마루(용두 리지)
        let prev = apex;
        for (let v = 1; v <= vSegs; v++) {
          const t = v / vSegs;
          const rEdge = 1 + 0.04 * lift * t;
          const curr: Vec3 = [
            Math.cos(a0) * radius * t * rEdge,
            Math.sin(a0) * radius * t * rEdge,
            rise * Math.pow(1 - t, 1.82) + lift * Math.pow(t, 1.45) + 0.09,
          ];
          this.addBeam(prev, curr, 0.11, ridgeCol, 1, 4);
          prev = curr;
        }
        // 단청 처마 띠
        const e0: Vec3 = [Math.cos(a0) * radius * 0.92, Math.sin(a0) * radius * 0.92, -0.05];
        const e1: Vec3 = [Math.cos(a1) * radius * 0.92, Math.sin(a1) * radius * 0.92, -0.05];
        const e2: Vec3 = [Math.cos(a1) * radius * 0.92, Math.sin(a1) * radius * 0.92, 0.18];
        const e3: Vec3 = [Math.cos(a0) * radius * 0.92, Math.sin(a0) * radius * 0.92, 0.18];
        this.addQuad(e0, e1, e2, e3, i % 2 === 0 ? PAL.dancheongJade : PAL.dancheongRed, 0);
      }
      // 절병통(팔각정 중앙 장식)
      this.addCylinder(0, 0, rise + lift * 0.2, 0.42, 0.26, 0.35, 8, PAL.ridge, 1);
      this.addCylinder(0, 0, rise + lift * 0.2 + 0.35, 0.28, 0.12, 0.38, 8, PAL.gold, 1);
      this.addCylinder(0, 0, rise + lift * 0.2 + 0.73, 0.18, 0.04, 0.28, 8, PAL.ridge, 1);
      this.popTransform();
      return;
    }

    // 팔작지붕(paljak) 또는 맞배지붕(matbae)
    const isPaljak = opts.style === "paljak";
    const ridgeHalf = isPaljak ? Math.max(0.45, hw - hd * 0.52) : hw;
    const uSegs = Math.max(8, Math.round(opts.width * 0.85));
    const vSegs = 6;
    const ridgeCurveLift = Math.min(0.28, rise * 0.08);

    const roofPt = (sideY: 1 | -1, uT: number, vT: number): Vec3 => {
      // uT in [-1..1]
      const absU = Math.abs(uT);
      const halfSpanX = isPaljak ? ridgeHalf + (hw - ridgeHalf) * vT : hw;
      const flareX = isPaljak ? 0.07 * lift * Math.pow(absU, 2.0) * vT : 0;
      const x = uT * halfSpanX + Math.sign(uT) * flareX;
      const flareY = isPaljak ? 0.05 * lift * Math.pow(absU, 2.2) * vT : 0;
      const y = sideY * (hd * vT + flareY);
      const mainDrop = rise * Math.pow(1 - vT, 1.82);
      const ridgeCurve = ridgeCurveLift * Math.pow(absU, 2.0) * (1 - vT);
      const earLift = isPaljak
        ? lift * Math.pow(absU, 2.15) * Math.pow(vT, 1.35)
        : lift * 0.4 * Math.pow(absU, 2.4) * Math.pow(vT, 1.5);
      return [x, y, mainDrop + ridgeCurve + earLift];
    };

    // 전면(-y), 후면(+y) 오목 곡선 지붕 사면 + 기와골 리브
    for (const sideY of [-1, 1] as const) {
      for (let v = 0; v < vSegs; v++) {
        const t0 = v / vSegs;
        const t1 = (v + 1) / vSegs;
        for (let u = 0; u < uSegs; u++) {
          const u0 = (u / uSegs) * 2 - 1;
          const u1 = ((u + 1) / uSegs) * 2 - 1;
          const q0 = roofPt(sideY, u0, t0);
          const q1 = roofPt(sideY, u1, t0);
          const q2 = roofPt(sideY, u1, t1);
          const q3 = roofPt(sideY, u0, t1);
          const col = (u + v) % 2 === 0 ? tintHex(giwa, 1.04) : tintHex(giwa, 0.91);
          this.addQuad(q0, q1, q2, q3, col, 1, [0, sideY, 1.25]);
          this.addQuad(q0, q3, q2, q1, PAL.timberDark, 0, [0, 0, -1]);
        }
      }
      // 기와골(수키와 능선) 리브
      const ribStep = Math.max(1, Math.round(uSegs / Math.min(16, Math.max(6, Math.round(opts.width / 0.9)))));
      for (let u = 0; u <= uSegs; u += ribStep) {
        const uN = (u / uSegs) * 2 - 1;
        for (let v = 0; v < vSegs; v += 2) {
          const a = roofPt(sideY, uN, v / vSegs);
          const b = roofPt(sideY, uN, Math.min(1, (v + 2) / vSegs));
          this.addBeam([a[0], a[1], a[2] + 0.04], [b[0], b[1], b[2] + 0.04], 0.055, giwaRib, 1, 3);
        }
      }
    }

    if (isPaljak) {
      // 좌/우 팔작 추녀 사면 + 상단 합각 삼각벽 + 박공판
      const gableSplitV = 0.44;
      for (const sideX of [-1, 1] as const) {
        const gTop: Vec3 = [sideX * ridgeHalf, 0, rise + ridgeCurveLift];
        const gFront = roofPt(-1, sideX, gableSplitV);
        const gBack = roofPt(1, sideX, gableSplitV);
        // 흰 회벽 합각 삼각형 (약간 안쪽으로 들여 깊이를 부여)
        const inset = sideX * -0.14;
        this.addTri(
          [gTop[0] + inset, gTop[1], gTop[2] - 0.08],
          [gFront[0] + inset, gFront[1], gFront[2] - 0.06],
          [gBack[0] + inset, gBack[1], gBack[2] - 0.06],
          PAL.plaster,
          0,
          [sideX, 0, 0.1],
        );
        // 어두운 목재 박공판(내림마루 테두리)
        this.addBeam([gTop[0], gTop[1], gTop[2] + 0.06], [gFront[0], gFront[1], gFront[2] + 0.05], 0.13, ridgeCol, 1, 4);
        this.addBeam([gTop[0], gTop[1], gTop[2] + 0.06], [gBack[0], gBack[1], gBack[2] + 0.05], 0.13, ridgeCol, 1, 4);

        // 추녀 사면(하부 삼각→사다리꼴 곡선면)
        const hSegs = 6;
        for (let v = 0; v < vSegs - 1; v++) {
          const vt0 = gableSplitV + (v / (vSegs - 1)) * (1 - gableSplitV);
          const vt1 = gableSplitV + ((v + 1) / (vSegs - 1)) * (1 - gableSplitV);
          for (let h = 0; h < hSegs; h++) {
            const ht0 = h / hSegs;
            const ht1 = (h + 1) / hSegs;
            const q0 = lerp3(roofPt(-1, sideX, vt0), roofPt(1, sideX, vt0), ht0);
            const q1 = lerp3(roofPt(-1, sideX, vt0), roofPt(1, sideX, vt0), ht1);
            const q2 = lerp3(roofPt(-1, sideX, vt1), roofPt(1, sideX, vt1), ht1);
            const q3 = lerp3(roofPt(-1, sideX, vt1), roofPt(1, sideX, vt1), ht0);
            // 처마 곡선(측면 처마 들림)
            const earAdjust = (p: Vec3, vt: number, ht: number): Vec3 => {
              const e = Math.pow(Math.abs(ht * 2 - 1), 2.0);
              const tNorm = (vt - gableSplitV) / (1 - gableSplitV);
              return [p[0] + sideX * 0.14 * tNorm, p[1], p[2] - 0.1 * (1 - e) * tNorm];
            };
            const a = earAdjust(q0, vt0, ht0);
            const b = earAdjust(q1, vt0, ht1);
            const c = earAdjust(q2, vt1, ht1);
            const d = earAdjust(q3, vt1, ht0);
            const col = (h + v) % 2 === 0 ? tintHex(giwa, 1.02) : tintHex(giwa, 0.9);
            this.addQuad(a, b, c, d, col, 1, [sideX, 0, 1.1]);
            this.addQuad(a, d, c, b, PAL.timberDark, 0, [0, 0, -1]);
          }
        }
        // 추녀마루(네 모서리 능선)
        for (const sy of [-1, 1] as const) {
          let prev = roofPt(sy, sideX, gableSplitV);
          for (let v = 1; v <= 4; v++) {
            const vt = gableSplitV + (v / 4) * (1 - gableSplitV);
            const curr = roofPt(sy, sideX, vt);
            this.addBeam([prev[0], prev[1], prev[2] + 0.08], [curr[0], curr[1], curr[2] + 0.08], 0.11, ridgeCol, 1, 4);
            prev = curr;
          }
        }
      }
    } else {
      // 맞배지붕 양측 박공벽(회벽 + 풍판)
      for (const sideX of [-1, 1] as const) {
        const inset = sideX * -0.18;
        const gTop: Vec3 = [sideX * hw + inset, 0, rise + ridgeCurveLift - 0.05];
        for (let v = 0; v < vSegs; v++) {
          const t0 = v / vSegs;
          const t1 = (v + 1) / vSegs;
          const f0 = roofPt(-1, sideX, t0);
          const f1 = roofPt(-1, sideX, t1);
          const b0 = roofPt(1, sideX, t0);
          const b1 = roofPt(1, sideX, t1);
          if (v === 0) {
            this.addTri(gTop, [f1[0] + inset, f1[1], f1[2]], [b1[0] + inset, b1[1], b1[2]], PAL.plaster, 0, [sideX, 0, 0]);
          } else {
            this.addQuad(
              [f0[0] + inset, f0[1], f0[2]],
              [b0[0] + inset, b0[1], b0[2]],
              [b1[0] + inset, b1[1], b1[2]],
              [f1[0] + inset, f1[1], f1[2]],
              PAL.plaster,
              0,
              [sideX, 0, 0],
            );
          }
          // 박공 풍판
          this.addBeam([f0[0], f0[1], f0[2] + 0.06], [f1[0], f1[1], f1[2] + 0.06], 0.11, ridgeCol, 1, 4);
          this.addBeam([b0[0], b0[1], b0[2] + 0.06], [b1[0], b1[1], b1[2] + 0.06], 0.11, ridgeCol, 1, 4);
        }
      }
    }

    // 곡선 용마루 & 양단 치미(용두 장식)
    const rSegs = 8;
    for (let i = 0; i < rSegs; i++) {
      const u0 = (i / rSegs) * 2 - 1;
      const u1 = ((i + 1) / rSegs) * 2 - 1;
      const p0: Vec3 = [u0 * ridgeHalf, 0, rise + ridgeCurveLift * u0 * u0 + 0.14];
      const p1: Vec3 = [u1 * ridgeHalf, 0, rise + ridgeCurveLift * u1 * u1 + 0.14];
      this.addBeam(p0, p1, 0.18, ridgeCol, 1, 4);
    }
    for (const sx of [-1, 1]) {
      this.addBox(sx * (ridgeHalf + 0.1), 0, rise + ridgeCurveLift + 0.05, 0.34, 0.42, 0.52, PAL.giwaLight, 1);
    }

    // 처마 밑 단청 도리·장여 띠(청록·적색·황토)
    const trimW = opts.width * 0.78;
    const trimD = opts.depth * 0.76;
    this.addBox(0, 0, -0.34, trimW, trimD, 0.22, PAL.dancheongJade, 0);
    this.addBox(0, 0, -0.14, trimW + 0.18, trimD + 0.18, 0.14, PAL.dancheongRed, 0);
    if (opts.doubleEave) {
      this.addBox(0, 0, -0.52, trimW * 0.92, trimD * 0.92, 0.16, PAL.dancheongGold, 0);
    }

    this.popTransform();
  }

  /**
   * 전통 한국 정자·누각(기단 + 돌계단 + 주춧돌 + 배흘림 기둥 + 계자난간 + 온돌방/한지창 +
   * 단청 공포 + 현판 + 팔작/맞배/팔각지붕).
   */
  addKoreanPavilion(opts: {
    cx?: number;
    cy?: number;
    zBase: number;
    width: number;
    depth: number;
    baysX: number;
    baysY: number;
    columnH: number;
    plinthH?: number;
    twoStory?: boolean;
    hasInnerRoom?: boolean;
    roofStyle?: "paljak" | "matbae" | "oct" | "hex";
    roofRise?: number;
    columnColor?: string;
    signColor?: string;
    yawDeg?: number;
    stairsSide?: "front" | "both" | "none";
    lanterns?: boolean;
    doubleEave?: boolean;
  }): void {
    const cx = opts.cx ?? 0;
    const cy = opts.cy ?? 0;
    const plinthH = opts.plinthH ?? 1.0;
    const w = opts.width;
    const d = opts.depth;
    const style = opts.roofStyle ?? "paljak";
    const colColor = opts.columnColor ?? PAL.crimson;
    const roofRise = opts.roofRise ?? Math.min(3.8, Math.max(1.8, Math.min(w, d) * 0.42));
    const twoStory = opts.twoStory ?? false;

    this.pushTransform(cx, cy, opts.zBase, opts.yawDeg ?? 0);

    // 1) 화강암 기단 (하부 -10m 스커트)
    if (style === "oct" || style === "hex") {
      const segs = style === "oct" ? 8 : 6;
      const r = Math.max(w, d) * 0.56;
      this.addCylinder(0, 0, SKIRT_Z, r, r, plinthH - SKIRT_Z, segs, PAL.granite, 0);
      this.addCylinder(0, 0, plinthH - 0.16, r + 0.16, r + 0.16, 0.18, segs, PAL.graniteLight, 0);
      // 우물마루
      this.addCylinder(0, 0, plinthH, r * 0.88, r * 0.88, 0.22, segs, PAL.deck, 0);
      // 외곽 기둥 + 난간
      const colR = r * 0.78;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2 + Math.PI / segs;
        const aNext = ((i + 1) / segs) * Math.PI * 2 + Math.PI / segs;
        const px = Math.cos(a) * colR;
        const py = Math.sin(a) * colR;
        // 주춧돌
        this.addCylinder(px, py, plinthH + 0.18, 0.34, 0.26, 0.24, 6, PAL.granitePale, 0);
        // 배흘림 원기둥
        this.addCylinder(px, py, plinthH + 0.42, 0.21, 0.17, opts.columnH, 8, colColor, 0);
        // 계자난간(앞면 1칸 개방)
        if (i !== Math.floor(segs * 0.75)) {
          const nx = Math.cos(aNext) * colR;
          const ny = Math.sin(aNext) * colR;
          this.addBeam([px, py, plinthH + 0.65], [nx, ny, plinthH + 0.65], 0.08, PAL.timberDark, 0, 4);
          this.addBeam([px, py, plinthH + 0.96], [nx, ny, plinthH + 0.96], 0.075, colColor, 0, 4);
        }
      }
      // 상부 단청 환형 보
      this.addCylinder(0, 0, plinthH + 0.42 + opts.columnH - 0.12, r * 0.86, r * 0.9, 0.34, segs, PAL.dancheongJade, 0);
      this.addKoreanRoof({
        zBase: plinthH + 0.42 + opts.columnH + 0.22,
        width: w + 3.4,
        depth: d + 3.4,
        rise: roofRise,
        style,
        cornerLift: 0.56,
      });
      this.popTransform();
      return;
    }

    this.addPlinth(0, 0, plinthH, w + 1.1, d + 1.1, plinthH);
    const stairsSide = opts.stairsSide ?? "front";
    if (stairsSide === "front" || stairsSide === "both") {
      this.addStairs(0, -(d * 0.5 + 1.45), Math.max(0, plinthH - 1.3), plinthH, Math.min(3.2, w * 0.34), 2.1, 5, 0);
    }
    if (stairsSide === "both") {
      this.addStairs(0, d * 0.5 + 1.45, Math.max(0, plinthH - 1.3), plinthH, Math.min(3.2, w * 0.34), 2.1, 5, 180);
    }

    const deckZ = twoStory ? plinthH + opts.columnH * 0.95 : plinthH + 0.28;
    const upperColH = twoStory ? opts.columnH * 0.85 : opts.columnH;
    const eaveZ = deckZ + upperColH;

    // 2) 기둥 격자 (하부 누하주 + 상부 기둥)
    const bx = Math.max(1, opts.baysX);
    const by = Math.max(1, opts.baysY);
    for (let ix = 0; ix <= bx; ix++) {
      for (let iy = 0; iy <= by; iy++) {
        // 내부 기둥은 2층 누각일 때만 일부 유지
        const isEdge = ix === 0 || ix === bx || iy === 0 || iy === by;
        if (!isEdge && !twoStory) continue;
        const px = -w * 0.5 + (ix / bx) * w;
        const py = -d * 0.5 + (iy / by) * d;
        // 주춧돌
        this.addCylinder(px, py, plinthH, 0.38, 0.28, 0.28, 6, PAL.granitePale, 0);
        if (twoStory) {
          // 1층 누하주(장초석 + 붉은 기둥)
          this.addCylinder(px, py, plinthH + 0.28, 0.26, 0.22, deckZ - plinthH - 0.28, 8, PAL.crimson, 0);
        }
        // 주 기둥
        this.addCylinder(px, py, deckZ, 0.23, 0.19, upperColH, 8, colColor, 0);
      }
    }

    // 3) 우물마루(바닥 데크) & 계자난간
    this.addBox(0, 0, deckZ - 0.22, w + 0.75, d + 0.75, 0.26, PAL.timberDark, 0);
    this.addBox(0, 0, deckZ + 0.02, w + 0.65, d + 0.65, 0.08, PAL.deck, 0);

    const railH = 0.85;
    const rx = w * 0.5 + 0.28;
    const ry = d * 0.5 + 0.28;
    const railSides: [Vec3, Vec3][] = [
      [[-rx, -ry, deckZ], [rx, -ry, deckZ]],
      [[rx, -ry, deckZ], [rx, ry, deckZ]],
      [[rx, ry, deckZ], [-rx, ry, deckZ]],
      [[-rx, ry, deckZ], [-rx, -ry, deckZ]],
    ];
    for (const [a, b] of railSides) {
      this.addBeam([a[0], a[1], deckZ + 0.36], [b[0], b[1], deckZ + 0.36], 0.065, PAL.timber, 0, 4);
      this.addBeam([a[0], a[1], deckZ + railH], [b[0], b[1], deckZ + railH], 0.075, PAL.crimson, 0, 4);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const posts = Math.max(3, Math.round(len / 1.8));
      for (let k = 0; k <= posts; k++) {
        const p = lerp3(a, b, k / posts);
        this.addBox(p[0], p[1], deckZ, 0.14, 0.14, railH + 0.12, PAL.timberDark, 0);
      }
    }

    // 4) 내부 온돌방 / 한지 격자문
    if (opts.hasInnerRoom) {
      const rw = w * 0.56;
      const rd = d * 0.56;
      this.addBox(0, d * 0.08, deckZ + 0.08, rw, rd, upperColH - 0.12, PAL.plasterWarm, 0);
      // 따뜻한 한지 창호 (야간/노을 시 은은히 발광)
      this.addBox(0, d * 0.08 - rd * 0.5 - 0.04, deckZ + 0.48, rw * 0.72, 0.08, upperColH * 0.62, PAL.hanji, 2);
      this.addBox(0, d * 0.08 + rd * 0.5 + 0.04, deckZ + 0.48, rw * 0.58, 0.08, upperColH * 0.56, PAL.hanji, 2);
      this.addBox(-rw * 0.5 - 0.04, d * 0.08, deckZ + 0.48, 0.08, rd * 0.52, upperColH * 0.58, PAL.hanji, 2);
      this.addBox(rw * 0.5 + 0.04, d * 0.08, deckZ + 0.48, 0.08, rd * 0.52, upperColH * 0.58, PAL.hanji, 2);
      // 창살 격자 느낌 프레임
      this.addBox(0, d * 0.08 - rd * 0.5 - 0.06, deckZ + 0.48, 0.1, 0.08, upperColH * 0.62, PAL.timberDark, 0);
    }

    // 5) 단청 창방·평방·공포
    this.addBox(0, 0, eaveZ - 0.35, w + 0.55, d + 0.55, 0.28, PAL.dancheongJade, 0);
    this.addBox(0, 0, eaveZ - 0.08, w + 0.9, d + 0.9, 0.24, PAL.dancheongRed, 0);
    this.addBox(0, 0, eaveZ + 0.14, w + 1.25, d + 1.25, 0.18, PAL.dancheongGold, 0);

    // 현판 (정면)
    if (opts.signColor !== "none") {
      const sW = Math.min(2.8, w * 0.28);
      this.addBox(0, -d * 0.5 - 0.34, eaveZ - 0.72, sW, 0.14, 0.85, PAL.giwaDark, 0);
      this.addBox(0, -d * 0.5 - 0.39, eaveZ - 0.64, sW * 0.86, 0.08, 0.66, opts.signColor ?? PAL.gold, 2);
    }

    // 청사초롱(처마 등불)
    if (opts.lanterns !== false) {
      for (const sx of [-1, 1]) {
        const lx = sx * (w * 0.42);
        const ly = -(d * 0.5 + 0.65);
        this.addCylinder(lx, ly, eaveZ - 0.7, 0.03, 0.03, 0.75, 4, PAL.timberDark, 0);
        this.addCylinder(lx, ly, eaveZ - 1.05, 0.18, 0.2, 0.4, 6, PAL.hanji, 2);
        this.addBox(lx, ly, eaveZ - 1.12, 0.28, 0.28, 0.08, PAL.crimson, 0);
      }
    }

    // 6) 곡선 한국 전통 지붕
    const overW = w + Math.max(3.0, Math.min(4.8, w * 0.32));
    const overD = d + Math.max(3.0, Math.min(4.6, d * 0.42));
    if (opts.doubleEave) {
      this.addKoreanRoof({
        zBase: eaveZ + 0.16,
        width: overW + 1.2,
        depth: overD + 1.0,
        rise: roofRise * 0.48,
        style,
        cornerLift: 0.58,
        doubleEave: true,
      });
      this.addBox(0, 0, eaveZ + roofRise * 0.34, w * 0.72, d * 0.68, 1.35, PAL.dancheongRed, 0);
      this.addKoreanRoof({
        zBase: eaveZ + roofRise * 0.34 + 1.25,
        width: overW * 0.8,
        depth: overD * 0.78,
        rise: roofRise * 0.82,
        style,
        cornerLift: 0.68,
      });
    } else {
      this.addKoreanRoof({
        zBase: eaveZ + 0.28,
        width: overW,
        depth: overD,
        rise: roofRise,
        style,
        cornerLift: Math.min(0.82, Math.max(0.36, overW * 0.055)),
      });
    }

    this.popTransform();
  }

  /** 전통 한옥 채(고택 안채·행랑채·서원 동서재·강당·사당) */
  addHanokHouse(opts: {
    cx?: number;
    cy?: number;
    zBase: number;
    width: number;
    depth: number;
    wallH?: number;
    plinthH?: number;
    roofStyle?: "paljak" | "matbae";
    roofRise?: number;
    hasVeranda?: boolean;
    raisedGate?: boolean;
    yawDeg?: number;
  }): void {
    const cx = opts.cx ?? 0;
    const cy = opts.cy ?? 0;
    const w = opts.width;
    const d = opts.depth;
    const wallH = opts.wallH ?? 3.1;
    const plinthH = opts.plinthH ?? 0.65;
    const style = opts.roofStyle ?? "matbae";
    const rise = opts.roofRise ?? Math.min(3.2, d * 0.44);

    this.pushTransform(cx, cy, opts.zBase, opts.yawDeg ?? 0);
    this.addPlinth(0, 0, plinthH, w + 0.7, d + 0.7, plinthH);

    // 툇마루
    if (opts.hasVeranda !== false) {
      this.addBox(0, -d * 0.5 - 0.35, plinthH, w * 0.92, 0.75, 0.22, PAL.deck, 0);
    }

    // 회벽 본체 + 목재 기둥
    this.addBox(0, 0, plinthH, w, d, wallH, PAL.plaster, 0);
    const cols = Math.max(3, Math.round(w / 2.6) + 1);
    for (let i = 0; i < cols; i++) {
      const px = -w * 0.5 + (i / (cols - 1)) * w;
      this.addBox(px, -d * 0.5 - 0.04, plinthH, 0.22, 0.22, wallH, PAL.timberDark, 0);
      this.addBox(px, d * 0.5 + 0.04, plinthH, 0.22, 0.22, wallH, PAL.timberDark, 0);
    }
    // 따뜻한 한지 창호 (전·후면 칸마다 배치)
    const bays = cols - 1;
    for (let i = 0; i < bays; i++) {
      const bx = -w * 0.5 + ((i + 0.5) / bays) * w;
      const bw = Math.min(1.35, (w / bays) * 0.54);
      const isGateCenter = opts.raisedGate && i === Math.floor(bays * 0.5);
      if (isGateCenter) {
        // 솟을대문 목재 대문판
        this.addBox(bx, -d * 0.5 - 0.07, plinthH, bw * 1.45, 0.14, wallH * 0.95, PAL.timberDark, 0);
        this.addBox(bx, -d * 0.5 - 0.11, plinthH + 0.1, bw * 1.25, 0.06, wallH * 0.8, PAL.timber, 0);
      } else {
        this.addBox(bx, -d * 0.5 - 0.05, plinthH + 0.65, bw, 0.08, wallH * 0.54, PAL.hanji, 2);
        if (i % 2 === 0) {
          this.addBox(bx, d * 0.5 + 0.05, plinthH + 0.85, bw * 0.82, 0.08, wallH * 0.42, PAL.hanji, 2);
        }
      }
    }

    // 솟을대문 중앙 지붕 돌출
    if (opts.raisedGate) {
      this.addBox(0, 0, plinthH + wallH, w * 0.34, d + 0.2, 1.35, PAL.plaster, 0);
      this.addKoreanRoof({
        zBase: plinthH + wallH + 1.3,
        width: w * 0.46 + 1.6,
        depth: d + 2.6,
        rise: rise * 0.9,
        style: "matbae",
        cornerLift: 0.35,
      });
    }

    this.addKoreanRoof({
      zBase: plinthH + wallH,
      width: w + 2.4,
      depth: d + 2.4,
      rise,
      style,
      cornerLift: style === "paljak" ? 0.52 : 0.25,
    });

    this.popTransform();
  }

  /** 전통 돌담장 + 기왓장 두겁 */
  addStoneWall(x1: number, y1: number, x2: number, y2: number, zBase: number, height = 2.0, thick = 0.55): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.2) return;
    const cx = (x1 + x2) * 0.5;
    const cy = (y1 + y2) * 0.5;
    const yaw = Math.atan2(dy, dx) / DEG;
    this.pushTransform(cx, cy, zBase, yaw);
    // 하부 -8m 스커트 포함 석축
    this.addBox(0, 0, -8.0, len, thick, 8.0 + height * 0.42, PAL.graniteDark, 0);
    // 상부 황토/회벽
    this.addBox(0, 0, height * 0.42, len, thick * 0.88, height * 0.58, PAL.plasterWarm, 0);
    // 기왓장 지붕 두겁
    this.addBox(0, 0, height, len + 0.2, thick + 0.34, 0.24, PAL.giwa, 1);
    this.addBox(0, 0, height + 0.22, len + 0.2, 0.16, 0.12, PAL.giwaDark, 1);
    this.popTransform();
  }

  /** 홍살문(서원·사당 진입 붉은 정문 + 태극 문양) */
  addHongsalmun(cx: number, cy: number, zBase: number, yawDeg = 0): void {
    this.pushTransform(cx, cy, zBase, yawDeg);
    const span = 4.6;
    const h = 5.4;
    for (const sx of [-1, 1]) {
      this.addCylinder(sx * span * 0.5, 0, -6.0, 0.42, 0.36, 6.6, 6, PAL.granite, 0);
      this.addCylinder(sx * span * 0.5, 0, 0.5, 0.22, 0.2, h, 8, PAL.crimsonBright, 0);
    }
    this.addBox(0, 0, h - 0.85, span + 1.4, 0.24, 0.26, PAL.crimsonBright, 0);
    this.addBox(0, 0, h - 0.22, span + 1.6, 0.28, 0.26, PAL.crimsonBright, 0);
    for (let i = 0; i < 9; i++) {
      const rx = -span * 0.42 + (i / 8) * (span * 0.84);
      this.addBox(rx, 0, h - 0.85, 0.1, 0.1, 1.55, PAL.crimsonBright, 0);
    }
    // 중앙 태극 문양 판
    this.addBox(0, -0.05, h - 0.65, 0.9, 0.16, 0.9, PAL.gold, 0);
    this.addCylinder(0, -0.14, h - 0.45, 0.34, 0.34, 0.08, 10, "#1d4ed8", 0);
    this.popTransform();
  }

  /** 무지개 곡선 목교(화림동 거연정·상림 연꽃지·용추 계곡) */
  addArchBridge(
    cx: number,
    cy: number,
    zBase: number,
    length: number,
    width: number,
    archLift: number,
    yawDeg = 0,
  ): void {
    this.pushTransform(cx, cy, zBase, yawDeg);
    const segs = 12;
    const zAt = (t: number) => archLift * Math.sin(t * Math.PI);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const x0 = -length * 0.5 + t0 * length;
      const x1 = -length * 0.5 + t1 * length;
      const z0 = zAt(t0);
      const z1 = zAt(t1);
      // 데크 상판
      const hw = width * 0.5;
      this.addQuad([x0, -hw, z0], [x1, -hw, z1], [x1, hw, z1], [x0, hw, z0], i % 2 === 0 ? PAL.deck : PAL.timberLight, 0, [0, 0, 1]);
      // 아치형 측면 주들보
      for (const sy of [-1, 1]) {
        const y = sy * hw;
        this.addBeam([x0, y, z0 - 0.18], [x1, y, z1 - 0.18], 0.14, PAL.timberDark, 0, 4);
        // 붉은/목재 난간
        this.addBeam([x0, y, z0 + 0.85], [x1, y, z1 + 0.85], 0.075, PAL.crimson, 0, 4);
        if (i % 2 === 0) {
          this.addBox(x0, y, z0, 0.12, 0.12, 0.96, PAL.timberDark, 0);
        }
      }
    }
    // 양단 교대 석축
    for (const sx of [-1, 1]) {
      this.addBox(sx * (length * 0.5 + 0.8), 0, -8.0, 2.2, width + 1.0, 8.2, PAL.graniteDark, 0);
    }
    this.popTransform();
  }

  /**
   * 실제 관통 반원 홍예문(虹霓門) 석성 + 여장 성가퀴 + 2층 5칸 단청 누각 (오도재 지리산제일문).
   */
  addStoneArchGate(opts: {
    cx?: number;
    cy?: number;
    zBase: number;
    yawDeg?: number;
  }): void {
    this.pushTransform(opts.cx ?? 0, opts.cy ?? 0, opts.zBase, opts.yawDeg ?? 0);

    const wallW = 28.0; // 총 폭 (동~서)
    const wallD = 10.6; // 성벽 깊이
    const wallH = 8.4; // 누각 바닥 높이
    const archR = 4.6; // 관통 반원 아치 반지름
    const springZ = 2.0; // 아치 시작 높이

    // 좌·우 배흘림 성벽 석축 (-10m 스커트 포함)
    const wingW = (wallW - archR * 2) * 0.5;
    for (const sx of [-1, 1]) {
      const wx = sx * (archR + wingW * 0.5);
      this.addTrapezoid(wx, 0, SKIRT_Z, wallH, wingW + 1.2, wallD + 1.4, wingW, wallD, PAL.granite, 0);
      // 하부 기단 석대
      this.addBox(wx, 0, -2.0, wingW + 1.5, wallD + 1.7, 2.4, PAL.graniteDark, 0);
    }

    // 실제 관통 반원 홍예(14개 쐐기 홍예석 + 상부 스팬드럴 석축)
    const segs = 14;
    const y0 = -wallD * 0.5;
    const y1 = wallD * 0.5;
    const outerR = archR + 0.95;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI;
      const a1 = ((i + 1) / segs) * Math.PI;
      const ix0 = -Math.cos(a0) * archR;
      const iz0 = springZ + Math.sin(a0) * archR;
      const ix1 = -Math.cos(a1) * archR;
      const iz1 = springZ + Math.sin(a1) * archR;
      const ox0 = -Math.cos(a0) * outerR;
      const oz0 = springZ + Math.sin(a0) * outerR;
      const ox1 = -Math.cos(a1) * outerR;
      const oz1 = springZ + Math.sin(a1) * outerR;
      const vCol = i % 2 === 0 ? PAL.graniteLight : PAL.granitePale;
      // 아치 터널 천장(내면)
      this.addQuad([ix0, y0, iz0], [ix1, y0, iz1], [ix1, y1, iz1], [ix0, y1, iz0], PAL.graniteDark, 0, [0, 0, -1]);
      // 전·후면 홍예석 쐐기 면
      this.addQuad([ix0, y0 - 0.14, iz0], [ix1, y0 - 0.14, iz1], [ox1, y0 - 0.14, oz1], [ox0, y0 - 0.14, oz0], vCol, 0, [0, -1, 0]);
      this.addQuad([ix1, y1 + 0.14, iz1], [ix0, y1 + 0.14, iz0], [ox0, y1 + 0.14, oz0], [ox1, y1 + 0.14, oz1], vCol, 0, [0, 1, 0]);
      // 아치 상부~성곽 상판 스팬드럴 채움
      this.addQuad([ox0, y0, oz0], [ox1, y0, oz1], [ox1, y0, wallH], [ox0, y0, wallH], PAL.granite, 0, [0, -1, 0]);
      this.addQuad([ox1, y1, oz1], [ox0, y1, oz0], [ox0, y1, wallH], [ox1, y1, wallH], PAL.granite, 0, [0, 1, 0]);
    }
    // 홍예 아치 상부 성곽 도로 데크(터널 위 바닥)
    this.addBox(0, 0, springZ + archR + 0.2, archR * 2 + 1.2, wallD, wallH - (springZ + archR + 0.2), PAL.granite, 0);
    // 터널 바닥 화강암 포장
    this.addBox(0, 0, -4.0, archR * 2 + 0.4, wallD + 4.0, 4.1, PAL.basalt, 0);

    // 여장(성가퀴) 흉벽 — 전·후·측면
    const merlonN = 11;
    for (const sy of [-1, 1]) {
      for (let i = 0; i < merlonN; i++) {
        const mx = -wallW * 0.46 + (i / (merlonN - 1)) * (wallW * 0.92);
        this.addBox(mx, sy * (wallD * 0.5 - 0.35), wallH, 1.85, 0.72, 1.25, PAL.graniteLight, 0);
        this.addBox(mx, sy * (wallD * 0.5 - 0.35), wallH + 1.22, 2.02, 0.88, 0.18, PAL.giwa, 1);
      }
    }
    // 양측 성곽 계단 날개
    for (const sx of [-1, 1]) {
      this.addStairs(sx * (wallW * 0.5 + 2.4), 0, 0, wallH, 3.0, 5.0, 7, sx > 0 ? 90 : -90);
    }

    // 웅장한 5칸 2단 처마 단청 누각(지리산제일문 현판)
    this.addKoreanPavilion({
      zBase: wallH,
      width: 21.5,
      depth: 7.4,
      baysX: 5,
      baysY: 2,
      columnH: 4.9,
      plinthH: 0.45,
      hasInnerRoom: false,
      doubleEave: true,
      roofStyle: "paljak",
      roofRise: 4.6,
      columnColor: PAL.crimson,
      signColor: PAL.gold,
      stairsSide: "none",
      lanterns: true,
    });
    // 후면 지리산제일문 현판 추가
    this.addBox(0, 4.05, wallH + 4.35, 3.1, 0.16, 0.95, PAL.giwaDark, 0);
    this.addBox(0, 4.13, wallH + 4.44, 2.75, 0.08, 0.76, PAL.gold, 2);

    this.popTransform();
  }

  /** 칠선계곡 출렁다리(현수교 주탑·포물선 메인 케이블·행거·슬랫 데크) */
  addSuspensionBridge(opts: {
    cx?: number;
    cy?: number;
    zBase: number;
    span: number;
    width: number;
    towerH: number;
    yawDeg?: number;
  }): void {
    this.pushTransform(opts.cx ?? 0, opts.cy ?? 0, opts.zBase, opts.yawDeg ?? 0);
    const half = opts.span * 0.5;
    const hw = opts.width * 0.5;
    const th = opts.towerH;

    // 양측 콘크리트 교대 + H형 주탑
    for (const sx of [-1, 1]) {
      const tx = sx * half;
      this.addBox(tx, 0, SKIRT_Z, 2.6, opts.width + 2.4, -SKIRT_Z + 0.6, PAL.graniteDark, 0);
      for (const sy of [-1, 1]) {
        this.addCylinder(tx, sy * (hw + 0.55), 0.5, 0.38, 0.28, th, 6, PAL.crimson, 0);
      }
      // 상부 횡보
      this.addBeam([tx, -(hw + 0.55), th * 0.88], [tx, hw + 0.55, th * 0.88], 0.22, PAL.timberLight, 0, 4);
      this.addBeam([tx, -(hw + 0.55), th * 0.52], [tx, hw + 0.55, th * 0.52], 0.16, PAL.steel, 0, 4);
      // 지리산 녹색·황금 주탑 포인트 캡
      this.addBox(tx, -(hw + 0.55), th + 0.4, 0.75, 0.75, 0.45, PAL.gold, 1);
      this.addBox(tx, hw + 0.55, th + 0.4, 0.75, 0.75, 0.45, PAL.gold, 1);
    }

    // 포물선 메인 케이블 + 수직 행거 + 슬랫 목재 데크
    const segs = 16;
    const cableZ = (t: number) => {
      const u = t * 2 - 1; // -1..1
      return 1.6 + (th - 1.6) * u * u;
    };
    const deckZ = (t: number) => 0.5 + 0.35 * Math.sin(t * Math.PI);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const x0 = -half + t0 * opts.span;
      const x1 = -half + t1 * opts.span;
      const cz0 = cableZ(t0);
      const cz1 = cableZ(t1);
      const dz0 = deckZ(t0);
      const dz1 = deckZ(t1);
      for (const sy of [-1, 1]) {
        const y = sy * (hw + 0.55);
        this.addBeam([x0, y, cz0], [x1, y, cz1], 0.09, PAL.cable, 0, 4);
        // 측면 안전 케이블 난간
        this.addBeam([x0, sy * hw, dz0 + 1.05], [x1, sy * hw, dz1 + 1.05], 0.045, PAL.steel, 0, 3);
        if (i > 0 && i < segs) {
          this.addBeam([x0, y, cz0], [x0, sy * hw, dz0], 0.035, PAL.steel, 0, 3);
        }
      }
      // 목재 슬랫 데크
      this.addQuad([x0, -hw, dz0], [x1, -hw, dz1], [x1, hw, dz1], [x0, hw, dz0], i % 2 === 0 ? PAL.timberLight : PAL.deck, 0, [0, 0, 1]);
      // 백스테이 앵커 케이블
      if (i === 0 || i === segs - 1) {
        const sx = i === 0 ? -1 : 1;
        for (const sy of [-1, 1]) {
          this.addBeam([sx * half, sy * (hw + 0.55), th], [sx * (half + 6.5), sy * (hw + 0.9), -0.5], 0.085, PAL.cable, 0, 4);
        }
      }
    }
    this.popTransform();
  }

  /** 다면체 화강암 암반/너럭바위(하부 -10m 암반 뿌리) */
  addBoulderCluster(
    cx: number,
    cy: number,
    zBase: number,
    rx: number,
    ry: number,
    h: number,
    color: string = PAL.granite,
    seed = 1,
  ): void {
    const rng = seeded(seed);
    const segs = 9;
    const zBot = Math.min(SKIRT_Z, zBase - 10);
    const ringBot: Vec3[] = [];
    const ringMid: Vec3[] = [];
    const ringTop: Vec3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const radJ = 0.78 + rng() * 0.42;
      const rxb = rx * radJ;
      const ryb = ry * radJ;
      ringBot.push([cx + Math.cos(a) * rxb * 1.12, cy + Math.sin(a) * ryb * 1.12, zBot]);
      ringMid.push([cx + Math.cos(a) * rxb, cy + Math.sin(a) * ryb, zBase + h * (0.45 + rng() * 0.25)]);
      ringTop.push([
        cx + Math.cos(a) * rxb * (0.58 + rng() * 0.16),
        cy + Math.sin(a) * ryb * (0.58 + rng() * 0.16),
        zBase + h * (0.88 + rng() * 0.18),
      ]);
    }
    const centerTop: Vec3 = [cx, cy, zBase + h * 1.02];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const f = 0.88 + rng() * 0.22;
      const col = tintHex(color, f);
      this.addQuad(ringBot[i], ringBot[j], ringMid[j], ringMid[i], tintHex(color, f * 0.85), 0);
      this.addQuad(ringMid[i], ringMid[j], ringTop[j], ringTop[i], col, 0);
      this.addTri(ringTop[i], ringTop[j], centerTop, tintHex(color, Math.min(1.12, f * 1.08)), 0, [0, 0, 1]);
    }
  }

  /** 애니메이션 2단 폭포 + 물보라 링 + 에메랄드 용추 소 */
  addWaterfall(opts: {
    cx?: number;
    cy?: number;
    zPool: number;
    cliffH: number;
    width: number;
    yawDeg?: number;
  }): void {
    this.pushTransform(opts.cx ?? 0, opts.cy ?? 0, opts.zPool, opts.yawDeg ?? 0);
    const w = opts.width;
    const h = opts.cliffH;
    const tiers = 2;
    const tierH = h / tiers;

    // 2단 낙수 물줄기 시트 (matFlags=3 -> 셰이더에서 하향 유수·거품 애니메이션)
    for (let t = 0; t < tiers; t++) {
      const zTop = h - t * tierH;
      const zBot = Math.max(0.05, zTop - tierH);
      const yTop = t * 1.8;
      const yBot = yTop + 2.8;
      const sheets = 4;
      for (let s = 0; s < sheets; s++) {
        const u0 = -w * 0.5 + (s / sheets) * w;
        const u1 = -w * 0.5 + ((s + 1) / sheets) * w;
        const bend = Math.sin((s + 0.5) * 1.3) * 0.35;
        this.addQuad(
          [u0, yTop + bend, zTop],
          [u1, yTop + bend, zTop],
          [u1, yBot + bend, zBot],
          [u0, yBot + bend, zBot],
          s % 2 === 0 ? PAL.foam : "#7dd3e3",
          3,
          [0, 1, 0.3],
        );
      }
      // 중간 턱 물보라
      this.addCylinder(0, yBot, zBot - 0.1, w * 0.62, w * 0.45, 0.35, 10, PAL.foam, 3);
    }

    // 에메랄드 용추 소(담수면)
    this.addCylinder(0, 7.5, -0.1, 11.0, 10.6, 0.35, 16, PAL.waterEmerald, 3);
    this.addCylinder(0, 5.2, 0.22, w * 0.9, w * 0.65, 0.18, 12, PAL.foam, 3);
    this.popTransform();
  }

  /** 한국 적송(굽은 3단 붉은 수피 줄기 + 확산 가지 + 7겹 유기적 구름 솔잎 패드) */
  addPineTree(cx: number, cy: number, zBase: number, height: number, seed = 1): void {
    const rng = seeded(seed);
    const leanX = (rng() - 0.5) * height * 0.24;
    const leanY = (rng() - 0.5) * height * 0.24;
    const p1: Vec3 = [cx + leanX * 0.35, cy - leanY * 0.18, zBase + height * 0.3];
    const p2: Vec3 = [cx + leanX * 0.72, cy + leanY * 0.52, zBase + height * 0.58];
    const top: Vec3 = [cx + leanX, cy + leanY * 0.85, zBase + height * 0.82];
    this.addBeam([cx, cy, zBase - 2.0], p1, height * 0.048, PAL.pineBark, 0, 6);
    this.addBeam(p1, p2, height * 0.036, PAL.pineBark, 0, 6);
    this.addBeam(p2, top, height * 0.026, PAL.pineBark, 0, 5);

    const pads = 7;
    for (let i = 0; i < pads; i++) {
      const ang = (i / (pads - 1)) * Math.PI * 2 + rng() * 0.5;
      const isCrown = i === pads - 1;
      const dist = isCrown ? height * 0.03 : height * (0.17 + rng() * 0.15);
      const px = (isCrown ? top[0] : p2[0]) + Math.cos(ang) * dist;
      const py = (isCrown ? top[1] : p2[1]) + Math.sin(ang) * dist;
      const pz = zBase + height * (isCrown ? 0.94 : 0.56 + (i / pads) * 0.34);
      const r = height * (isCrown ? 0.22 : 0.23 - (i % 3) * 0.025);
      if (!isCrown) {
        this.addBeam(i < 3 ? p2 : top, [px, py, pz - r * 0.16], height * 0.017, PAL.pineBark, 0, 4);
      }
      this.addFoliagePad(
        px,
        py,
        pz,
        r,
        r * (0.86 + rng() * 0.18),
        r * 0.34,
        i % 2 === 0 ? PAL.pineLeaf : PAL.pineLeafLight,
        seed + i * 7,
      );
    }
  }

  /** 활엽수(천년숲 상림 느티나무·단풍나무 — V자 주가지 + 7겹 유기적 수관 돔) */
  addBroadleafTree(cx: number, cy: number, zBase: number, height: number, seed = 1): void {
    const rng = seeded(seed);
    const forkZ = zBase + height * 0.36;
    this.addCylinder(cx, cy, zBase - 2.0, height * 0.06, height * 0.036, height * 0.36 + 2.0, 6, PAL.timberDark, 0);
    const cz = zBase + height * 0.66;
    const r = height * 0.28;
    // 어두운 내부 수관 코어
    this.addFoliagePad(cx, cy, cz - r * 0.08, r * 0.96, r * 0.92, r * 0.62, PAL.broadLeaf, seed + 3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rng() * 0.45;
      const dist = i === 5 ? r * 0.1 : r * (0.58 + rng() * 0.28);
      const px = cx + Math.cos(a) * dist;
      const py = cy + Math.sin(a) * dist;
      const pz = cz + (i === 5 ? r * 0.62 : (rng() - 0.22) * r * 0.45);
      if (i < 4) {
        this.addBeam([cx, cy, forkZ], [px * 0.85 + cx * 0.15, py * 0.85 + cy * 0.15, pz - r * 0.15], height * 0.02, PAL.timberDark, 0, 4);
      }
      this.addFoliagePad(
        px,
        py,
        pz,
        r * (i === 5 ? 0.72 : 0.64),
        r * (i === 5 ? 0.68 : 0.58),
        r * (i === 5 ? 0.48 : 0.52),
        i % 2 === 0 ? PAL.broadLeafAlt : PAL.broadLeaf,
        seed + i * 13,
      );
    }
  }

  /** 2링 유기적 요철 수관 돔(부드러운 법선 + 하부 음영) */
  private addFoliagePad(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    color: string,
    seed = 1,
  ): void {
    const segs = 8;
    const ph1 = seed * 1.41;
    const ph2 = seed * 2.73;
    const jitter = (a: number) => 1 + 0.13 * Math.sin(a * 3 + ph1) + 0.07 * Math.cos(a * 5 - ph2);
    const topP: Vec3 = [cx, cy, cz + rz * 1.04];
    const botP: Vec3 = [cx, cy, cz - rz * 0.58];
    const upperCol = tintHex(color, 1.1);
    const midCol = tintHex(color, 0.96);
    const lowCol = tintHex(color, 0.7);
    const botCol = tintHex(color, 0.56);

    const ringHi: { p: Vec3; n: Vec3 }[] = [];
    const ringMid: { p: Vec3; n: Vec3 }[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const j = jitter(a);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ringHi.push({
        p: [cx + ca * rx * 0.64 * j, cy + sa * ry * 0.64 * j, cz + rz * 0.68],
        n: norm3([ca * 0.64, sa * 0.64, 0.78]),
      });
      ringMid.push({
        p: [cx + ca * rx * j, cy + sa * ry * j, cz + rz * 0.02],
        n: norm3([ca, sa, 0.18]),
      });
    }

    const topN: Vec3 = [0, 0, 1];
    const botN: Vec3 = [0, 0, -1];
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      const hi0 = ringHi[i];
      const hi1 = ringHi[next];
      const md0 = ringMid[i];
      const md1 = ringMid[next];
      this.addTriSmooth(topP, topN, hi0.p, hi0.n, hi1.p, hi1.n, upperCol, 4);
      this.addTriSmooth(hi0.p, hi0.n, md0.p, md0.n, md1.p, md1.n, midCol, 4);
      this.addTriSmooth(hi0.p, hi0.n, md1.p, md1.n, hi1.p, hi1.n, i % 2 === 0 ? midCol : lowCol, 4);
      this.addTriSmooth(botP, botN, md1.p, md1.n, md0.p, md0.n, botCol, 4);
    }
  }

  /** 전통 화강암 석등(야간/노을 시 화사창 따뜻한 발광) */
  addStoneLantern(cx: number, cy: number, zBase: number): void {
    this.addCylinder(cx, cy, zBase - 3.0, 0.45, 0.36, 3.25, 6, PAL.graniteDark, 0);
    this.addCylinder(cx, cy, zBase + 0.25, 0.16, 0.14, 1.05, 6, PAL.granite, 0);
    this.addBox(cx, cy, zBase + 1.3, 0.44, 0.44, 0.42, PAL.hanji, 2);
    this.addCylinder(cx, cy, zBase + 1.72, 0.62, 0.08, 0.45, 4, PAL.graniteLight, 0);
  }

  /** 연꽃 연못(방지원도 중앙 둥근 섬 옵션 포함) */
  addLotusPond(cx: number, cy: number, zBase: number, rx: number, ry: number, isSquare = false, seed = 1): void {
    const rng = seeded(seed);
    if (isSquare) {
      this.addBox(cx, cy, zBase - 3.0, rx * 2 + 1.0, ry * 2 + 1.0, 3.25, PAL.graniteDark, 0);
      this.addBox(cx, cy, zBase + 0.15, rx * 2, ry * 2, 0.14, PAL.waterEmerald, 3);
      // 방지원도 중앙 원형 섬 + 소나무 1그루
      this.addCylinder(cx, cy, zBase - 1.0, Math.min(rx, ry) * 0.36, Math.min(rx, ry) * 0.32, 1.55, 10, PAL.earth, 0);
      this.addPineTree(cx, cy, zBase + 0.5, 4.2, seed + 7);
    } else {
      this.addCylinder(cx, cy, zBase - 3.0, rx + 0.6, rx + 0.6, 3.22, 16, PAL.graniteDark, 0);
      this.addCylinder(cx, cy, zBase + 0.16, rx, rx, 0.14, 16, PAL.waterEmerald, 3);
    }
    const pads = 12;
    for (let i = 0; i < pads; i++) {
      const lx = cx + (rng() - 0.5) * rx * 1.4;
      const ly = cy + (rng() - 0.5) * ry * 1.4;
      if (isSquare && Math.hypot(lx - cx, ly - cy) < Math.min(rx, ry) * 0.45) continue;
      this.addCylinder(lx, ly, zBase + 0.28, 0.55 + rng() * 0.4, 0.55 + rng() * 0.4, 0.08, 7, PAL.lotusLeaf, 4);
      if (i % 3 === 0) {
        this.addCylinder(lx, ly, zBase + 0.36, 0.24, 0.06, 0.26, 6, PAL.lotusPink, 0);
      }
    }
  }

  build(): Float32Array {
    return new Float32Array(this.data);
  }
}

// ── 14개 정밀 3D 랜드마크 생성 함수 ─────────────────────────────────────────

function buildSangnim(): Float32Array {
  const m = new MeshBuilder();
  // 천년숲 상림 광장 화강암 기단 바닥
  m.addPlinth(0, 0, 0.2, 48, 42, 0.4, PAL.earth);
  // 함화루 2층 누각(북서)
  m.addKoreanPavilion({
    cx: -9,
    cy: 7,
    zBase: 0.2,
    width: 12.6,
    depth: 7.4,
    baysX: 4,
    baysY: 2,
    columnH: 3.9,
    twoStory: true,
    plinthH: 1.0,
    roofStyle: "paljak",
    roofRise: 3.5,
    yawDeg: -10,
    signColor: PAL.gold,
  });
  // 사운정 팔각정(동측 연꽃지 변)
  m.addKoreanPavilion({
    cx: 12,
    cy: 4,
    zBase: 0.2,
    width: 7.2,
    depth: 7.2,
    baysX: 2,
    baysY: 2,
    columnH: 3.2,
    plinthH: 0.9,
    roofStyle: "oct",
    roofRise: 3.2,
  });
  // 상림 연꽃지 + 곡선 무지개 목교
  m.addLotusPond(3, -8, 0.1, 11.5, 9.5, false, 11);
  m.addArchBridge(2.5, -8, 0.3, 18.0, 2.8, 1.9, 12);
  // 천년숲 적송·느티나무 군락
  const pines: [number, number, number][] = [
    [-20, 12, 9.5], [-19, -2, 8.2], [-15, -14, 7.8], [19, 12, 9.2], [20, -6, 8.4],
  ];
  pines.forEach(([x, y, h], i) => m.addPineTree(x, y, 0.2, h, 100 + i));
  const broads: [number, number, number][] = [
    [-3, 17, 10.2], [7, 16, 9.4], [-18, 3, 8.8], [18, 3, 8.6], [16, -15, 9.0], [-7, -17, 8.2],
  ];
  broads.forEach(([x, y, h], i) => m.addBroadleafTree(x, y, 0.2, h, 200 + i));
  // 석등 배치
  m.addStoneLantern(-10, -1, 0.2);
  m.addStoneLantern(-4, 0.5, 0.2);
  m.addStoneLantern(9, -1, 0.2);
  return m.build();
}

function buildNamgyeSeowon(): Float32Array {
  const m = new MeshBuilder();
  // 유네스코 세계유산 4단 계단식 전학후묘(남→북 상승)
  // 1단: 홍살문 & 진입 계단 (y=-28, z=0)
  m.addPlinth(0, -25, 0.15, 22, 12, 0.4, PAL.earth);
  m.addHongsalmun(0, -28, 0.15, 0);
  m.addStairs(0, -21.5, 0.15, 0.9, 4.4, 3.0, 4, 0);

  // 2단: 풍영루 2층 누각(y=-16.5, z=0.9) + 좌우 기와 돌담
  m.addPlinth(0, -15, 0.9, 32, 11, 1.0, PAL.earth);
  m.addKoreanPavilion({
    cx: 0,
    cy: -16.2,
    zBase: 0.9,
    width: 11.4,
    depth: 5.8,
    baysX: 3,
    baysY: 2,
    columnH: 3.1,
    twoStory: true,
    plinthH: 0.7,
    roofStyle: "paljak",
    roofRise: 2.8,
    signColor: PAL.gold,
    stairsSide: "none",
  });
  m.addStoneWall(-16.5, -16.2, -6.5, -16.2, 0.9, 2.2);
  m.addStoneWall(6.5, -16.2, 16.5, -16.2, 0.9, 2.2);
  m.addStairs(0, -10.8, 0.9, 2.2, 4.0, 2.8, 5, 0);

  // 3단: 애련지(방지원도) + 동재 양정재(동) · 서재 보인재(서) (y=-3.5, z=2.2)
  m.addPlinth(0, -2.5, 2.2, 34, 17, 1.3, PAL.earth);
  m.addLotusPond(0, -6.8, 2.2, 3.6, 3.2, true, 31);
  m.addHanokHouse({ cx: 11.5, cy: -2.5, zBase: 2.2, width: 10.2, depth: 5.2, roofStyle: "matbae", yawDeg: -90 });
  m.addHanokHouse({ cx: -11.5, cy: -2.5, zBase: 2.2, width: 10.2, depth: 5.2, roofStyle: "matbae", yawDeg: 90 });
  m.addStairs(0, 5.2, 2.2, 3.8, 4.2, 3.0, 5, 0);

  // 4단: 명성당 5칸 대강당(y=+11.5, z=3.8)
  m.addPlinth(0, 11.5, 3.8, 34, 14, 1.6, PAL.earth);
  m.addKoreanPavilion({
    cx: 0,
    cy: 11.5,
    zBase: 3.8,
    width: 17.5,
    depth: 7.2,
    baysX: 5,
    baysY: 2,
    columnH: 3.4,
    plinthH: 1.0,
    hasInnerRoom: true,
    roofStyle: "paljak",
    roofRise: 3.4,
    signColor: PAL.gold,
    stairsSide: "front",
  });
  m.addStairs(0, 18.2, 3.8, 5.4, 3.6, 2.8, 5, 0);

  // 5단: 내삼문 + 사당 (y=+25.5, z=5.4)
  m.addPlinth(0, 25.5, 5.4, 28, 12, 1.8, PAL.earth);
  m.addHanokHouse({ cx: 0, cy: 20.8, zBase: 5.4, width: 8.8, depth: 2.6, wallH: 2.5, roofStyle: "matbae", raisedGate: true, hasVeranda: false });
  m.addHanokHouse({ cx: 0, cy: 26.8, zBase: 5.4, width: 11.8, depth: 5.8, wallH: 3.2, roofStyle: "matbae", plinthH: 1.0 });

  // 외곽 기와 돌담장
  m.addStoneWall(-16.5, -16.2, -16.5, 18.0, 2.2, 2.2);
  m.addStoneWall(16.5, -16.2, 16.5, 18.0, 2.2, 2.2);
  m.addStoneWall(-16.5, 18.0, -4.6, 18.0, 3.8, 2.2);
  m.addStoneWall(4.6, 18.0, 16.5, 18.0, 3.8, 2.2);
  m.addStoneWall(-14.0, 20.8, -14.0, 31.0, 5.4, 2.2);
  m.addStoneWall(14.0, 20.8, 14.0, 31.0, 5.4, 2.2);
  m.addStoneWall(-14.0, 31.0, 14.0, 31.0, 5.4, 2.2);

  // 석등 + 적송
  m.addStoneLantern(-5.2, -23, 0.15);
  m.addStoneLantern(5.2, -23, 0.15);
  m.addStoneLantern(-4.5, 7.2, 3.8);
  m.addStoneLantern(4.5, 7.2, 3.8);
  const pines: [number, number, number, number][] = [
    [-21, -18, 0.5, 9.0], [21, -15, 0.5, 8.8], [-20, 6, 3.0, 9.6], [20, 8, 3.0, 10.2], [-18, 27, 5.0, 9.4], [18, 26, 5.0, 9.8],
  ];
  pines.forEach(([x, y, z, h], i) => m.addPineTree(x, y, z, h, 300 + i));
  return m.build();
}

function buildGaepyeongHanok(): Float32Array {
  const m = new MeshBuilder();
  m.addPlinth(0, 0, 0.2, 56, 48, 0.5, PAL.earth);

  // 일두 정여창 고택 본가 (중심)
  // 솟을대문 + 행랑채
  m.addHanokHouse({ cx: 0, cy: -16, zBase: 0.2, width: 20, depth: 4.8, wallH: 2.8, raisedGate: true, roofStyle: "matbae", hasVeranda: false });
  // 사랑채(팔작 누마루)
  m.addKoreanPavilion({
    cx: -4.5,
    cy: -4.5,
    zBase: 0.2,
    width: 12.6,
    depth: 6.2,
    baysX: 4,
    baysY: 2,
    columnH: 3.1,
    plinthH: 0.9,
    hasInnerRoom: true,
    roofStyle: "paljak",
    roofRise: 3.2,
    signColor: "none",
  });
  // 중문채
  m.addHanokHouse({ cx: 6.5, cy: -4.5, zBase: 0.2, width: 8.2, depth: 3.2, wallH: 2.4, raisedGate: true, roofStyle: "matbae", hasVeranda: false });
  // ㄷ자 안채 (본채 + 동·서 익랑)
  m.addHanokHouse({ cx: 0, cy: 10, zBase: 0.4, width: 17.5, depth: 6.2, wallH: 3.2, roofStyle: "paljak", plinthH: 0.9 });
  m.addHanokHouse({ cx: -9.5, cy: 5.5, zBase: 0.4, width: 9.2, depth: 4.8, wallH: 2.7, roofStyle: "matbae", yawDeg: 90 });
  m.addHanokHouse({ cx: 9.5, cy: 5.5, zBase: 0.4, width: 9.2, depth: 4.8, wallH: 2.7, roofStyle: "matbae", yawDeg: -90 });
  // 장독대(옹기 군집)
  m.addPlinth(13.5, 11.5, 0.7, 5.2, 4.4, 0.5, PAL.graniteDark);
  for (let ix = 0; ix < 4; ix++) {
    for (let iy = 0; iy < 3; iy++) {
      m.addCylinder(11.9 + ix * 1.05, 10.2 + iy * 1.15, 0.7, 0.28, 0.36, 0.55, 7, PAL.jar, 0);
      m.addCylinder(11.9 + ix * 1.05, 10.2 + iy * 1.15, 1.25, 0.36, 0.24, 0.2, 7, PAL.jar, 0);
    }
  }
  // 후원 사당
  m.addHanokHouse({ cx: 0, cy: 20.5, zBase: 0.8, width: 8.6, depth: 4.6, wallH: 2.9, roofStyle: "matbae" });

  // 인접 전통 한옥 2채 (마을 골목경관)
  m.addHanokHouse({ cx: -21, cy: -8, zBase: 0.2, width: 11.5, depth: 5.4, roofStyle: "paljak", yawDeg: 8 });
  m.addHanokHouse({ cx: 21, cy: -6, zBase: 0.2, width: 10.8, depth: 5.2, roofStyle: "matbae", yawDeg: -10 });

  // 전통 기와 돌담 골목길
  m.addStoneWall(-14, -16, -14, 18, 0.2, 2.0);
  m.addStoneWall(14, -16, 14, 18, 0.2, 2.0);
  m.addStoneWall(-14, 18, 14, 18, 0.2, 2.0);
  m.addStoneWall(-26, -14, -15.5, -14, 0.2, 1.9);
  m.addStoneWall(15.5, -14, 26, -14, 0.2, 1.9);

  // 석등 + 소나무/대나무숲
  m.addStoneLantern(-2.5, -11.5, 0.2);
  m.addStoneLantern(2.5, -11.5, 0.2);
  const trees: [number, number, number][] = [
    [-22, 14, 9.5], [-18, 18, 8.8], [20, 14, 9.0], [23, 8, 8.4], [-10, -21, 7.6], [10, -21, 8.2],
  ];
  trees.forEach(([x, y, h], i) =>
    i % 2 === 0 ? m.addPineTree(x, y, 0.2, h, 400 + i) : m.addBroadleafTree(x, y, 0.2, h, 420 + i),
  );
  return m.build();
}

function buildGeoyeonjeong(): Float32Array {
  const m = new MeshBuilder();
  // 화림동 계곡물(에메랄드 애니메이션 수면)
  m.addBox(0, 0, -4.0, 44, 34, 4.15, PAL.waterEmerald, 3);
  // 중앙 화강암 너럭바위 섬
  m.addBoulderCluster(0, 0, 0.1, 8.2, 7.0, 2.5, PAL.graniteLight, 501);
  m.addBoulderCluster(-5.5, -2.5, 0.1, 3.8, 3.2, 1.4, PAL.granite, 502);
  m.addBoulderCluster(5.8, 2.4, 0.1, 4.2, 3.4, 1.6, PAL.graniteDark, 503);
  // 강둑 암반
  m.addBoulderCluster(-17, 1, 0.1, 6.2, 11.0, 2.8, PAL.cliff, 504);
  m.addBoulderCluster(17, -2, 0.1, 6.0, 10.5, 2.6, PAL.cliff, 505);
  // 곡선 무지개 나무다리 (강둑 → 너럭바위 섬)
  m.addArchBridge(-10.5, -1.0, 0.5, 13.5, 2.5, 2.1, -6);
  // 암반 위 명승 제86호 거연정 (높은 누하주 + 겹처마 팔작지붕)
  m.addKoreanPavilion({
    cx: 0.4,
    cy: 0.5,
    zBase: 2.3,
    width: 9.2,
    depth: 7.4,
    baysX: 3,
    baysY: 3,
    columnH: 3.1,
    twoStory: true,
    plinthH: 0.5,
    hasInnerRoom: true,
    roofStyle: "paljak",
    roofRise: 3.5,
    signColor: PAL.gold,
    stairsSide: "none",
  });
  m.addPineTree(-6.2, 5.2, 1.6, 7.8, 511);
  m.addPineTree(6.8, -4.6, 1.5, 8.6, 512);
  m.addPineTree(-16.5, 7.5, 2.6, 9.2, 513);
  m.addPineTree(16.0, 5.5, 2.4, 8.4, 514);
  return m.build();
}

function buildGunjajeong(): Float32Array {
  const m = new MeshBuilder();
  m.addBox(0, 0, -4.0, 32, 26, 4.15, PAL.waterEmerald, 3);
  m.addBoulderCluster(0, 0, 0.1, 8.8, 6.8, 2.1, PAL.granitePale, 601);
  m.addKoreanPavilion({
    cx: 0,
    cy: 0,
    zBase: 2.0,
    width: 8.6,
    depth: 6.4,
    baysX: 3,
    baysY: 2,
    columnH: 3.2,
    plinthH: 0.65,
    hasInnerRoom: true,
    roofStyle: "paljak",
    roofRise: 3.1,
    signColor: PAL.gold,
  });
  m.addPineTree(-7.2, 3.8, 1.4, 7.8, 611);
  m.addPineTree(7.4, -3.2, 1.4, 8.2, 612);
  return m.build();
}

function buildNongwoljeong(): Float32Array {
  const m = new MeshBuilder();
  // 달담소(에메랄드 수면)
  m.addBox(0, -6, -4.0, 48, 28, 4.15, PAL.waterEmerald, 3);
  // 넓은 흰 월연암(달바위) 너럭바위
  m.addBoulderCluster(0, -3.5, 0.1, 14.5, 9.2, 1.8, PAL.granitePale, 701);
  m.addBoulderCluster(-10.5, 4.5, 0.1, 9.0, 6.5, 2.6, PAL.graniteLight, 702);
  m.addBoulderCluster(12.0, 3.0, 0.1, 8.5, 6.2, 2.2, PAL.graniteLight, 703);
  // 4×3칸 웅장한 농월정
  m.addKoreanPavilion({
    cx: 0,
    cy: 4.5,
    zBase: 1.5,
    width: 12.2,
    depth: 8.2,
    baysX: 4,
    baysY: 3,
    columnH: 3.5,
    plinthH: 1.1,
    hasInnerRoom: true,
    roofStyle: "paljak",
    roofRise: 3.8,
    signColor: PAL.gold,
    doubleEave: true,
  });
  m.addStoneLantern(-5.5, -1.5, 1.6);
  m.addStoneLantern(5.5, -1.5, 1.6);
  m.addPineTree(-12.5, 8.0, 2.0, 9.6, 711);
  m.addPineTree(12.2, 7.5, 1.8, 9.0, 712);
  m.addPineTree(15.0, -3.5, 1.0, 7.8, 713);
  return m.build();
}

function buildDonghojeong(): Float32Array {
  const m = new MeshBuilder();
  m.addBox(0, -5, -4.0, 40, 28, 4.15, PAL.waterEmerald, 3);
  // 차일암 반석
  m.addBoulderCluster(-8, -4, 0.1, 9.2, 6.4, 1.4, PAL.granitePale, 801);
  // 3단 석축 기단 위 동호정
  m.addPlinth(2, 4.5, 1.4, 16, 12, 1.4, PAL.graniteDark);
  m.addPlinth(2, 4.5, 2.6, 13.5, 10, 1.2, PAL.granite);
  m.addArchBridge(-7.5, 1.5, 0.6, 11.5, 2.4, 1.8, 22);
  m.addKoreanPavilion({
    cx: 2,
    cy: 4.5,
    zBase: 2.6,
    width: 11.0,
    depth: 7.4,
    baysX: 4,
    baysY: 2,
    columnH: 3.4,
    plinthH: 0.7,
    hasInnerRoom: true,
    roofStyle: "paljak",
    roofRise: 3.4,
    signColor: PAL.gold,
  });
  m.addPineTree(11.5, 6.5, 1.2, 8.8, 811);
  m.addPineTree(-11.5, 8.5, 1.0, 9.2, 812);
  return m.build();
}

function buildGwangpungnu(): Float32Array {
  const m = new MeshBuilder();
  // 남강천 수변 석축 & 수면
  m.addBox(0, -14.5, -4.0, 50, 18, 4.15, PAL.waterDeep, 3);
  m.addPlinth(0, 4, 1.0, 38, 22, 1.2, PAL.graniteDark);
  // 석조 무지개 다리 (남측 진입)
  m.addArchBridge(0, -10.5, 0.6, 15.0, 3.6, 2.0, 90);
  // 정면 5칸 × 측면 2칸 웅장한 2층 조선 누각 광풍루
  m.addKoreanPavilion({
    cx: 0,
    cy: 4.5,
    zBase: 1.0,
    width: 19.6,
    depth: 8.6,
    baysX: 5,
    baysY: 2,
    columnH: 4.2,
    twoStory: true,
    plinthH: 1.1,
    hasInnerRoom: false,
    roofStyle: "paljak",
    roofRise: 4.4,
    columnColor: PAL.crimson,
    signColor: PAL.gold,
    stairsSide: "front",
    doubleEave: true,
  });
  // 양측 기와 돌담장
  m.addStoneWall(-18, 4.5, -12, 4.5, 1.0, 2.0);
  m.addStoneWall(12, 4.5, 18, 4.5, 1.0, 2.0);
  m.addStoneLantern(-7.2, -3.5, 1.0);
  m.addStoneLantern(7.2, -3.5, 1.0);
  m.addPineTree(-16.5, -1.5, 1.0, 8.8, 911);
  m.addPineTree(16.5, -1.5, 1.0, 9.2, 912);
  m.addBroadleafTree(-15.5, 11.5, 1.0, 9.6, 913);
  m.addBroadleafTree(15.5, 11.5, 1.0, 10.0, 914);
  return m.build();
}

function buildYongchu(): Float32Array {
  const m = new MeshBuilder();
  // 말굽형 기암절벽 (높이 16m)
  m.addBoulderCluster(0, 12, 0.0, 12.5, 7.2, 16.5, PAL.cliffDark, 1001);
  m.addBoulderCluster(-11, 8, 0.0, 8.5, 8.2, 14.2, PAL.cliff, 1002);
  m.addBoulderCluster(11, 8, 0.0, 8.5, 8.2, 13.8, PAL.cliff, 1003);
  m.addBoulderCluster(-16, -2, 0.0, 6.2, 7.5, 8.8, PAL.cliffDark, 1004);
  m.addBoulderCluster(16, -1, 0.0, 6.4, 7.5, 9.2, PAL.cliffDark, 1005);

  // 애니메이션 2단 용추폭포 + 에메랄드 용추 소
  m.addWaterfall({
    cx: 0,
    cy: 4.5,
    zPool: 0.1,
    cliffH: 15.2,
    width: 6.2,
    yawDeg: 180,
  });

  // 폭포 전망 무지개 목교
  m.addArchBridge(0, -10.5, 0.4, 16.5, 2.8, 1.8, 0);

  // 용추사 일주문 (남측 진입로)
  m.pushTransform(0, -19.5, 0.2, 0);
  m.addPlinth(0, 0, 0.6, 10.0, 4.4, 0.8, PAL.granite);
  for (const sx of [-1, 1]) {
    m.addCylinder(sx * 2.8, 0, 0.6, 0.56, 0.44, 0.85, 8, PAL.granitePale, 0);
    m.addCylinder(sx * 2.8, 0, 1.45, 0.36, 0.3, 4.2, 10, PAL.crimson, 0);
    // 보조 지주
    m.addCylinder(sx * 2.8, -1.0, 0.6, 0.2, 0.18, 3.6, 6, PAL.timberDark, 0);
    m.addCylinder(sx * 2.8, 1.0, 0.6, 0.2, 0.18, 3.6, 6, PAL.timberDark, 0);
  }
  m.addBox(0, 0, 5.2, 8.6, 1.2, 0.9, PAL.dancheongJade, 0);
  m.addBox(0, -0.7, 5.3, 2.8, 0.16, 0.8, PAL.gold, 2);
  m.addKoreanRoof({
    zBase: 6.0,
    width: 11.4,
    depth: 5.2,
    rise: 2.8,
    style: "paljak",
    cornerLift: 0.62,
  });
  m.popTransform();

  // 기백산 적송 숲
  const pines: [number, number, number, number][] = [
    [-10, 11, 13.8, 8.2], [9, 10, 13.2, 8.8], [-15, -8, 1.0, 9.6], [15, -7, 1.0, 9.2], [-10, -18, 0.4, 8.0], [10, -18, 0.4, 8.4],
  ];
  pines.forEach(([x, y, z, h], i) => m.addPineTree(x, y, z, h, 1020 + i));
  return m.build();
}

function buildChilseon(): Float32Array {
  const m = new MeshBuilder();
  // 깊은 원시림 계곡 협곡 & 2단 계류
  m.addBox(0, 0, -4.0, 48, 30, 4.15, PAL.waterEmerald, 3);
  m.addBoulderCluster(-17, 1, 0.0, 8.5, 11.5, 5.6, PAL.cliffDark, 1101);
  m.addBoulderCluster(17, -1, 0.0, 8.5, 11.5, 5.8, PAL.cliff, 1102);
  m.addBoulderCluster(-4, 11, 0.0, 9.5, 5.8, 7.2, PAL.cliff, 1103);
  m.addWaterfall({ cx: -1, cy: 7.5, zPool: 0.1, cliffH: 6.4, width: 4.8, yawDeg: 180 });

  // 3D 칠선계곡 출렁다리 (현수교)
  m.addSuspensionBridge({
    cx: 0,
    cy: -1.5,
    zBase: 3.4,
    span: 28,
    width: 2.6,
    towerH: 8.6,
    yawDeg: 0,
  });

  // 추성 탐방안내소(전통 한옥 목조 건축)
  m.addHanokHouse({
    cx: -14,
    cy: -14,
    zBase: 0.8,
    width: 11.4,
    depth: 5.8,
    wallH: 3.0,
    roofStyle: "paljak",
    plinthH: 0.8,
  });
  // 탐방 아치(목재 안내 게이트)
  m.pushTransform(-4, -14, 0.8, 0);
  for (const sx of [-1, 1]) {
    m.addBox(sx * 2.6, 0, -4.0, 0.45, 0.45, 8.4, PAL.timberDark, 0);
  }
  m.addBox(0, 0, 4.0, 6.4, 0.55, 0.72, PAL.dancheongJade, 0);
  m.addBox(0, -0.32, 4.1, 3.2, 0.12, 0.5, PAL.gold, 2);
  m.popTransform();

  const pines: [number, number, number, number][] = [
    [-19, 8, 4.5, 10.2], [18, 7, 4.6, 10.5], [16, -12, 1.5, 9.6], [-21, -8, 1.5, 9.2], [6, 12, 4.5, 9.4], [-9, 12, 5.2, 9.0],
  ];
  pines.forEach(([x, y, z, h], i) => m.addPineTree(x, y, z, h, 1120 + i));
  return m.build();
}

function buildDaebongsanStation(): Float32Array {
  const m = new MeshBuilder();
  // 산삼주제관 & 모노레일 하부 승강장 석축 데크
  m.addPlinth(0, 0, 1.2, 34, 24, 1.4, PAL.granite);
  // 파노라마 유리 대합실 (야간 시 따뜻하게 발광)
  m.addBox(-3, 0, 1.2, 20, 11, 5.0, PAL.glassBlue, 2);
  // 목재 루버 기둥열
  for (let i = 0; i < 8; i++) {
    const px = -12.2 + (i / 7) * 18.4;
    m.addBox(px, -5.8, 1.2, 0.35, 0.45, 5.6, PAL.timberLight, 0);
    m.addBox(px, 5.8, 1.2, 0.35, 0.45, 5.6, PAL.timberLight, 0);
  }
  // 곡선형 알파인 목재 루버 캐노피 지붕
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const x0 = -15.5 + t0 * 26.0;
    const x1 = -15.5 + t1 * 26.0;
    const z0 = 6.2 + 2.4 * Math.sin(t0 * Math.PI);
    const z1 = 6.2 + 2.4 * Math.sin(t1 * Math.PI);
    m.addQuad([x0, -8.5, z0], [x1, -8.5, z1], [x1, 8.5, z1], [x0, 8.5, z0], i % 2 === 0 ? PAL.dancheongJade : PAL.timberLight, 1, [0, 0, 1]);
    m.addQuad([x0, 8.5, z0 - 0.15], [x1, 8.5, z1 - 0.15], [x1, -8.5, z1 - 0.15], [x0, -8.5, z0 - 0.15], PAL.timberDark, 0, [0, 0, -1]);
  }
  // 붉은 산삼 엠블럼 포인트
  m.addCylinder(-3, -6.2, 7.6, 1.15, 0.85, 0.9, 8, PAL.crimsonBright, 2);

  // 짚라인 출발 타워 (동측) + 경사 와이어 케이블
  m.pushTransform(13, 2, 1.2, -18);
  m.addBox(0, 0, -6.0, 5.4, 5.4, 17.5, PAL.steel, 0);
  m.addBox(0, 0, 11.4, 6.8, 6.8, 0.6, PAL.timberLight, 0);
  m.addBox(0, 0, 14.8, 7.6, 7.6, 0.45, PAL.dancheongJade, 1);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      m.addBox(sx * 2.9, sy * 2.9, 11.8, 0.25, 0.25, 3.0, PAL.crimson, 0);
    }
    m.addBeam([sx * 1.4, 3.2, 12.6], [sx * 1.4, 34.0, -3.5], 0.08, PAL.cable, 0, 3);
  }
  m.popTransform();

  m.addPineTree(-17, 10, 0.5, 9.2, 1211);
  m.addPineTree(-16, -9, 0.5, 8.4, 1212);
  m.addPineTree(16, -10, 0.5, 8.8, 1213);
  return m.build();
}

function buildDaebongsanSummit(): Float32Array {
  const m = new MeshBuilder();
  // 정상 석축 기반
  m.addCylinder(0, 0, SKIRT_Z, 8.0, 7.2, 12.5, 12, PAL.cliffDark, 0);
  // 360° 원형 스카이워크 링 데크
  const outerR = 11.2;
  const innerR = 4.6;
  const deckZ = 6.2;
  const segs = 20;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const i0: Vec3 = [Math.cos(a0) * innerR, Math.sin(a0) * innerR, deckZ];
    const i1: Vec3 = [Math.cos(a1) * innerR, Math.sin(a1) * innerR, deckZ];
    const o0: Vec3 = [Math.cos(a0) * outerR, Math.sin(a0) * outerR, deckZ];
    const o1: Vec3 = [Math.cos(a1) * outerR, Math.sin(a1) * outerR, deckZ];
    m.addQuad(i0, i1, o1, o0, i % 2 === 0 ? PAL.glassBlue : PAL.timberLight, i % 2 === 0 ? 2 : 0, [0, 0, 1]);
    m.addQuad(i0, o0, o1, i1, PAL.steel, 0, [0, 0, -1]);
    // 외곽 투명 난간 상부 바
    m.addBeam([o0[0], o0[1], deckZ + 1.1], [o1[0], o1[1], deckZ + 1.1], 0.08, PAL.steel, 0, 4);
    if (i % 2 === 0) {
      // 사선 강재 지지 버팀목
      m.addBeam([Math.cos(a0) * 5.2, Math.sin(a0) * 5.2, 1.8], [Math.cos(a0) * outerR * 0.9, Math.sin(a0) * outerR * 0.9, deckZ - 0.1], 0.2, PAL.steel, 0, 4);
    }
  }
  // 중앙 산삼 상징 첨탑 비콘
  m.addCylinder(0, 0, 2.2, 2.2, 0.7, 9.5, 8, PAL.crimsonBright, 0);
  m.addCylinder(0, 0, 11.7, 1.1, 0.2, 2.4, 8, PAL.gold, 2);
  return m.build();
}

function buildOdojaeGate(): Float32Array {
  const m = new MeshBuilder();
  // 오도재(773m) 지리산제일문 — 실제 관통 홍예문 + 여장 + 5칸 단청 겹처마 누각
  m.addStoneArchGate({ cx: 0, cy: 0, zBase: 0.0, yawDeg: -12 });
  // 천왕봉 방향 조망 목재 데크(남서측)
  m.addPlinth(-19.5, -5.5, 0.8, 9.5, 7.2, 1.0, PAL.timberDark);
  m.addBox(-19.5, -5.5, 0.82, 9.2, 6.8, 0.16, PAL.deck, 0);
  m.addStoneLantern(-16.5, -8.5, 0.8);
  m.addStoneLantern(16.5, -7.0, 0.2);
  // 백두대간 소나무 군락
  const pines: [number, number, number][] = [
    [-19, 8.5, 9.2], [-22, 1.0, 8.0], [18.5, 8.0, 9.6], [21.5, -2.5, 8.8], [16.5, 11.5, 7.8],
  ];
  pines.forEach(([x, y, h], i) => m.addPineTree(x, y, 0.0, h, 1400 + i));
  return m.build();
}

function buildJianjaeDeck(): Float32Array {
  const m = new MeshBuilder();
  // 지안재 12굽이 조망 2단 캔틸레버 목재 전망대 + 전통 파고라
  m.addPlinth(0, 0, 0.6, 16, 11, 1.2, PAL.graniteDark);
  m.addBox(0, 0, 0.6, 15.6, 10.6, 0.25, PAL.deck, 0);
  m.addBox(0, -5.8, 1.8, 17.5, 5.2, 0.28, PAL.deck, 0);
  for (const sx of [-1, 1]) {
    m.addBeam([sx * 6.5, -3.5, -2.5], [sx * 6.5, -7.8, 1.8], 0.24, PAL.timberDark, 0, 4);
  }
  m.addKoreanPavilion({
    cx: 0,
    cy: 1.0,
    zBase: 0.8,
    width: 9.2,
    depth: 5.4,
    baysX: 3,
    baysY: 1,
    columnH: 3.1,
    plinthH: 0.3,
    hasInnerRoom: false,
    roofStyle: "paljak",
    roofRise: 2.5,
    signColor: "none",
    stairsSide: "none",
  });
  m.addStoneLantern(-6.2, -5.8, 2.0);
  m.addStoneLantern(6.2, -5.8, 2.0);
  m.addPineTree(-9.5, 4.0, 0.4, 8.2, 1501);
  m.addPineTree(9.5, 4.5, 0.4, 7.8, 1502);
  return m.build();
}

// ── 14개 정밀 3D 랜드마크 레지스트리 ────────────────────────────────────────

export const HERITAGE_3D_MONUMENTS: readonly HeritageMonumentSpec[] = [
  {
    id: "h3d-sangnim",
    spotId: "spot-sangnim",
    name: "상림공원 (함화루 · 사운정 · 연꽃지)",
    subtitle: "함화루 2층 누각 · 사운정 팔각정 · 연꽃지 · 무지개 목교",
    desc: "신라 진성여왕 때 최치원 선생이 조성한 천년숲 상림. 2층 누각 함화루, 팔각정 사운정, 연꽃지와 무지개 목교를 정밀 3D로 구현했습니다.",
    lat: 35.527705,
    lng: 127.717528,
    footprintRadiusM: 38,
    groundBiasM: 0.4,
    hasAnimatedWater: true,
    buildMesh: buildSangnim,
  },
  {
    id: "h3d-namgye",
    spotId: "spot-namgye",
    name: "남계서원 (유네스코 세계유산)",
    subtitle: "홍살문 · 풍영루 · 동/서재 · 애련지 · 명성당 · 사당",
    desc: "일두 정여창 선생을 배향한 4단 계단식 전학후묘 서원. 홍살문부터 풍영루, 양정재·보인재, 방지원도 애련지, 5칸 명성당, 사당까지 실측 비례로 재현했습니다.",
    lat: 35.548977,
    lng: 127.783512,
    footprintRadiusM: 42,
    groundBiasM: 0.8,
    hasAnimatedWater: true,
    buildMesh: buildNamgyeSeowon,
  },
  {
    id: "h3d-gaepyeong",
    spotId: "spot-gaepyeong",
    name: "개평한옥마을 (일두 정여창 고택)",
    subtitle: "솟을대문 · 사랑채 누마루 · ㄷ자 안채 · 장독대 · 돌담길",
    desc: "국가민속문화유산 일두 정여창 고택의 행랑채·사랑채·중문채·ㄷ자 안채·장독대·사당과 전통 기와 돌담 골목을 3D로 구현했습니다.",
    lat: 35.56465,
    lng: 127.76553,
    footprintRadiusM: 46,
    groundBiasM: 0.6,
    hasAnimatedWater: false,
    buildMesh: buildGaepyeongHanok,
  },
  {
    id: "h3d-geoyeonjeong",
    spotId: "spot-geoyeonjeong",
    name: "화림동 거연정 (명승 제86호)",
    subtitle: "화강암 반석 · 곡선 무지개다리 · 겹처마 팔작 누각",
    desc: "화림동 계곡 한가운데 화강암 너럭바위 위에 세워진 명승 제86호. 곡선 무지개 목교와 흐르는 계류, 적송 어우러진 3D 디오라마입니다.",
    lat: 35.627962,
    lng: 127.737277,
    footprintRadiusM: 28,
    groundBiasM: 0.4,
    hasAnimatedWater: true,
    buildMesh: buildGeoyeonjeong,
  },
  {
    id: "h3d-gunjajeong",
    spotId: "spot-geoyeonjeong",
    name: "화림동 군자정",
    subtitle: "계곡 암반 · 3칸 팔작정자",
    desc: "정여창 선생이 머물며 학문을 논하던 화림동 계곡 정자. 반석 위 팔작지붕과 계곡물을 정밀하게 표현했습니다.",
    lat: 35.625643,
    lng: 127.738585,
    footprintRadiusM: 20,
    groundBiasM: 0.4,
    hasAnimatedWater: true,
    buildMesh: buildGunjajeong,
  },
  {
    id: "h3d-nongwoljeong",
    spotId: "spot-nongwoljeong",
    name: "화림동 농월정 · 월연암",
    subtitle: "월연암 너럭바위 · 달담소 · 4칸 겹처마 팔작정자",
    desc: "달을 희롱한다는 화림동 팔담팔정 대표 정자. 넓은 흰 달바위(월연암)와 에메랄드 담소 위 겹처마 농월정을 재현했습니다.",
    lat: 35.628697,
    lng: 127.784104,
    footprintRadiusM: 30,
    groundBiasM: 0.4,
    hasAnimatedWater: true,
    buildMesh: buildNongwoljeong,
  },
  {
    id: "h3d-donghojeong",
    spotId: "spot-nongwoljeong",
    name: "화림동 동호정 · 차일암",
    subtitle: "3단 석축 · 차일암 반석 · 목교 · 단청 팔작정자",
    desc: "화려한 단청과 3단 석축 기단, 차일암 계곡 반석으로 이름난 동호정을 3D로 구현했습니다.",
    lat: 35.620529,
    lng: 127.751836,
    footprintRadiusM: 26,
    groundBiasM: 0.4,
    hasAnimatedWater: true,
    buildMesh: buildDonghojeong,
  },
  {
    id: "h3d-gwangpungnu",
    spotId: "spot-gwangpungnu",
    name: "안의 광풍루",
    subtitle: "정면 5칸 2층 누각 · 18주 붉은 기둥 · 남강천 돌다리",
    desc: "정여창 선생이 안의현감 시절 중건한 웅장한 5칸 2층 누각. 장초석 위 붉은 기둥열과 겹처마 팔작지붕, 수변 돌다리를 정밀 구현했습니다.",
    lat: 35.629244,
    lng: 127.812889,
    footprintRadiusM: 30,
    groundBiasM: 0.4,
    hasAnimatedWater: true,
    buildMesh: buildGwangpungnu,
  },
  {
    id: "h3d-yongchu",
    spotId: "spot-yongchu",
    name: "용추폭포 · 용추사 일주문",
    subtitle: "15m 기암절벽 · 2단 애니메이션 폭포 · 에메랄드 소 · 일주문",
    desc: "기백산 심진동 명승 용추폭포. 15m 절벽을 타고 떨어지는 2단 물줄기 애니메이션, 에메랄드 용추 소, 전망 목교와 용추사 일주문을 담았습니다.",
    lat: 35.687084,
    lng: 127.763939,
    footprintRadiusM: 34,
    groundBiasM: 0.5,
    hasAnimatedWater: true,
    buildMesh: buildYongchu,
  },
  {
    id: "h3d-chilseon",
    spotId: "spot-chilseon",
    name: "지리산 칠선계곡 · 출렁다리",
    subtitle: "현수교 출렁다리 · 계류 폭포 · 추성 탐방안내소",
    desc: "한국 3대 계곡 칠선계곡(추성). 주탑과 포물선 케이블이 살아있는 3D 출렁다리, 계류 폭포와 탐방안내소를 구현했습니다.",
    lat: 35.389438,
    lng: 127.696191,
    footprintRadiusM: 36,
    groundBiasM: 0.5,
    hasAnimatedWater: true,
    buildMesh: buildChilseon,
  },
  {
    id: "h3d-daebongsan",
    spotId: "spot-daebongsan",
    name: "대봉산 휴양밸리 · 산삼주제관",
    subtitle: "곡선 목재 루버 캐노피 · 유리 대합실 · 짚라인 타워",
    desc: "국내 최장급 3.93km 모노레일이 출발하는 대봉산 산삼주제관. 곡선 루버 지붕과 파노라마 유리 홀, 짚라인 출발 타워를 3D로 구현했습니다.",
    lat: 35.603682,
    lng: 127.695533,
    footprintRadiusM: 34,
    groundBiasM: 0.6,
    hasAnimatedWater: false,
    buildMesh: buildDaebongsanStation,
  },
  {
    id: "h3d-daebongsan-summit",
    spotId: "spot-daebongsan",
    name: "대봉산 정상 360° 스카이워크",
    subtitle: "원형 캔틸레버 스카이워크 · 산삼 상징 비콘",
    desc: "지리산 천왕봉과 함양 산양삼 특구를 파노라마로 내려다보는 대봉산 정상 원형 스카이워크 전망대입니다.",
    lat: 35.5956,
    lng: 127.6908,
    footprintRadiusM: 22,
    groundBiasM: 0.8,
    hasAnimatedWater: false,
    buildMesh: buildDaebongsanSummit,
  },
  {
    id: "h3d-odojae",
    spotId: "spot-odojae",
    name: "오도재 지리산제일문",
    subtitle: "실제 관통 홍예문 석성 · 여장 성가퀴 · 5칸 단청 누각",
    desc: "해발 773m 오도재 정상에서 지리산으로 진입하는 관통 반원 홍예문 석성과 여장, 5칸 2단 처마 단청 누각을 사실적으로 재현했습니다.",
    lat: 35.444514,
    lng: 127.700303,
    footprintRadiusM: 32,
    groundBiasM: 0.8,
    hasAnimatedWater: false,
    buildMesh: buildOdojaeGate,
  },
  {
    id: "h3d-jianjae",
    spotId: "spot-odojae",
    name: "지안재 12굽이 전망대",
    subtitle: "2단 캔틸레버 목재 전망대 · 팔작 파고라",
    desc: "한국의 아름다운 길 100선 S자 굽이길을 조망하는 지안재 전망대입니다.",
    lat: 35.472859,
    lng: 127.702671,
    footprintRadiusM: 18,
    groundBiasM: 0.6,
    hasAnimatedWater: false,
    buildMesh: buildJianjaeDeck,
  },
];

export function buildHeritage3DLabelsGeoJSON(): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: HERITAGE_3D_MONUMENTS.map((m) => ({
      type: "Feature",
      properties: {
        id: m.id,
        spotId: m.spotId,
        name: m.name,
        subtitle: m.subtitle,
        desc: m.desc,
        lat: m.lat,
        lng: m.lng,
      },
      geometry: {
        type: "Point",
        coordinates: [m.lng, m.lat],
      },
    })),
  };
}
