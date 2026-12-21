/**
 * 함양 사계절 천년숲 · 산림 WebGL2 인스턴스드 3D 수목 아키타입 메쉬 생성기.
 *
 * - 외부 3D 엔진·에셋 없이 4종의 한국 자생 수종(적송·느티나무·단풍나무·구상나무/전나무)을
 *   순수 TypeScript 절차적 기하학으로 생성한다.
 * - 정점 포맷: 비인덱스 삼각형 인터리브 Float32Array (정점당 9 float = 36 bytes)
 *   [lx, ly, lz, nx, ny, nz, ao, partKind, shadeVar]
 *   - z = 0 지면, z = 1.0 수관 정점, 경사면 틈 방지용 뿌리 스커트 z = -0.38
 *   - 수평 수관 반지름은 약 1.0으로 정규화 (인스턴스 radiusM으로 XY, heightM으로 Z 스케일)
 *   - partKind: 0=수피/가지, 1=상록 침엽(적송·구상나무), 2=느티나무 활엽, 3=단풍나무/봄꽃
 */

export const FOREST_SPECIES_COUNT = 4;
export const FOREST_VERTEX_FLOATS = 9;
export const FOREST_VERTEX_STRIDE = FOREST_VERTEX_FLOATS * 4;

export type ForestSpecies = 0 | 1 | 2 | 3;

type Vec3 = [number, number, number];

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function norm3(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]);
  if (l < 1e-8) return [0, 0, 1];
  return [v[0] / l, v[1] / l, v[2] / l];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

class TreeMeshBuilder {
  private data: number[] = [];

  private pushVert(p: Vec3, n: Vec3, ao: number, part: number, shade: number): void {
    this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], ao, part, shade);
  }

  private addTriSmooth(
    p0: Vec3, n0: Vec3, ao0: number,
    p1: Vec3, n1: Vec3, ao1: number,
    p2: Vec3, n2: Vec3, ao2: number,
    part: number,
    shade: number,
  ): void {
    this.pushVert(p0, n0, ao0, part, shade);
    this.pushVert(p1, n1, ao1, part, shade);
    this.pushVert(p2, n2, ao2, part, shade);
  }

  private addTriFlat(
    p0: Vec3, p1: Vec3, p2: Vec3,
    ao0: number, ao1: number, ao2: number,
    part: number,
    shade: number,
    expectedOut?: Vec3,
  ): void {
    let n = norm3(cross3(sub3(p1, p0), sub3(p2, p0)));
    if (expectedOut && dot3(n, expectedOut) < 0) n = [-n[0], -n[1], -n[2]];
    this.pushVert(p0, n, ao0, part, shade);
    this.pushVert(p1, n, ao1, part, shade);
    this.pushVert(p2, n, ao2, part, shade);
  }

  /** 테이퍼된 부드러운 줄기·가지·뿌리 플레어 */
  addTaperedLimb(
    p0: Vec3,
    p1: Vec3,
    r0: number,
    r1: number,
    segs: number,
    ao0: number,
    ao1: number,
    shadeVar: number,
  ): void {
    const axis = sub3(p1, p0);
    const len = Math.hypot(axis[0], axis[1], axis[2]);
    if (len < 1e-4) return;
    const fwd = norm3(axis);
    const ref: Vec3 = Math.abs(fwd[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const right = norm3(cross3(fwd, ref));
    const up = norm3(cross3(right, fwd));
    const slope = (r0 - r1) / Math.max(0.05, len);

    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);

      const d0: Vec3 = [right[0] * c0 + up[0] * s0, right[1] * c0 + up[1] * s0, right[2] * c0 + up[2] * s0];
      const d1: Vec3 = [right[0] * c1 + up[0] * s1, right[1] * c1 + up[1] * s1, right[2] * c1 + up[2] * s1];

      const q0: Vec3 = [p0[0] + d0[0] * r0, p0[1] + d0[1] * r0, p0[2] + d0[2] * r0];
      const q1: Vec3 = [p0[0] + d1[0] * r0, p0[1] + d1[1] * r0, p0[2] + d1[2] * r0];
      const q2: Vec3 = [p1[0] + d1[0] * r1, p1[1] + d1[1] * r1, p1[2] + d1[2] * r1];
      const q3: Vec3 = [p1[0] + d0[0] * r1, p1[1] + d0[1] * r1, p1[2] + d0[2] * r1];

      const n0 = norm3([d0[0] + fwd[0] * slope, d0[1] + fwd[1] * slope, d0[2] + fwd[2] * slope]);
      const n1 = norm3([d1[0] + fwd[0] * slope, d1[1] + fwd[1] * slope, d1[2] + fwd[2] * slope]);

      this.addTriSmooth(q0, n0, ao0, q1, n1, ao0, q2, n1, ao1, 0.0, shadeVar);
      this.addTriSmooth(q0, n0, ao0, q2, n1, ao1, q3, n0, ao1, 0.0, shadeVar);
    }
  }

  /** 다중 링 유기적 잎 무더기(부드러운 법선 + 요철 노이즈 + 하부 AO 음영) */
  addOrganicPuff(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    latSegs: number,
    lonSegs: number,
    partKind: number,
    seed: number,
    baseAo = 0.72,
    shadeVar = 0.0,
  ): void {
    const ph1 = seed * 1.37;
    const ph2 = seed * 2.91;
    const bump = (latT: number, lonA: number) => {
      const env = Math.sin(latT * Math.PI);
      return 1.0 + env * (0.14 * Math.sin(lonA * 3.0 + ph1) + 0.08 * Math.cos(lonA * 5.0 - ph2) + 0.06 * Math.sin(latT * 6.0 + ph1));
    };

    const samplePt = (li: number, lj: number): { p: Vec3; n: Vec3; ao: number } => {
      const latT = li / latSegs; // 0=bottom pole, 1=top pole
      const phi = (latT - 0.5) * Math.PI;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      const lonA = ((lj % lonSegs) / lonSegs) * Math.PI * 2;
      const b = li === 0 || li === latSegs ? 1.0 : bump(latT, lonA);
      // 하단은 살짝 평평하게, 상단은 풍성하게
      const zScale = sinPhi < 0 ? 0.78 : 1.04;
      const lx = Math.cos(lonA) * cosPhi * rx * b;
      const ly = Math.sin(lonA) * cosPhi * ry * b;
      const lz = sinPhi * rz * zScale * b;
      const p: Vec3 = [cx + lx, cy + ly, cz + lz];
      const n = norm3([
        Math.cos(lonA) * cosPhi / Math.max(0.08, rx),
        Math.sin(lonA) * cosPhi / Math.max(0.08, ry),
        sinPhi / Math.max(0.08, rz),
      ]);
      const ao = Math.min(1.0, Math.max(0.42, baseAo + (latT - 0.35) * 0.44 + (b - 1.0) * 0.45));
      return { p, n, ao };
    };

    for (let li = 0; li < latSegs; li++) {
      for (let lj = 0; lj < lonSegs; lj++) {
        const a = samplePt(li, lj);
        const b = samplePt(li, lj + 1);
        const c = samplePt(li + 1, lj + 1);
        const d = samplePt(li + 1, lj);
        if (li > 0) {
          this.addTriSmooth(a.p, a.n, a.ao, b.p, b.n, b.ao, c.p, c.n, c.ao, partKind, shadeVar);
        }
        if (li < latSegs - 1) {
          this.addTriSmooth(a.p, a.n, a.ao, c.p, c.n, c.ao, d.p, d.n, d.ao, partKind, shadeVar);
        }
      }
    }
  }

  /** 구상나무·전나무 물결형 처진 침엽 가지층(원뿔이 아닌 실제 가지 요철) */
  addFlutedConiferTier(
    cx: number,
    cy: number,
    zBot: number,
    zTop: number,
    rOuter: number,
    rInner: number,
    boughs: number,
    seed: number,
    shadeVar: number,
  ): void {
    const segs = boughs * 2;
    const rot = seed * 0.85;
    const apex: Vec3 = [cx, cy, zTop];
    const botCenter: Vec3 = [cx, cy, zBot + (zTop - zBot) * 0.24];

    const ring: { p: Vec3; n: Vec3; ao: number }[] = [];
    for (let i = 0; i < segs; i++) {
      const a = rot + (i / segs) * Math.PI * 2;
      const isTip = i % 2 === 0;
      const jitter = 0.94 + Math.sin(seed * 3.1 + i * 2.1) * 0.08;
      const r = (isTip ? rOuter : rInner) * jitter;
      const z = zBot + (isTip ? -0.025 : 0.045);
      const p: Vec3 = [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
      const n = norm3([Math.cos(a) * 0.72, Math.sin(a) * 0.72, isTip ? 0.48 : 0.68]);
      const ao = isTip ? 0.86 : 0.56;
      ring.push({ p, n, ao });
    }

    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const ri = ring[i];
      const rj = ring[j];
      const midTop = norm3([(ri.n[0] + rj.n[0]) * 0.5, (ri.n[1] + rj.n[1]) * 0.5, 0.92]);
      // 상부 처진 가지 면
      this.addTriSmooth(apex, midTop, 0.96, ri.p, ri.n, ri.ao, rj.p, rj.n, rj.ao, 1.0, shadeVar);
      // 하부 어두운 음영(입체감 극대화)
      this.addTriFlat(botCenter, rj.p, ri.p, 0.42, 0.52, 0.52, 1.0, shadeVar - 0.15, [0, 0, -1]);
    }
  }

  build(): Float32Array {
    return new Float32Array(this.data);
  }
}

/** 종 0: 한국 적송(Korean Red Pine) — 굽은 붉은 줄기 + 층층 구름 솔잎 패드 */
function buildKoreanRedPine(): Float32Array {
  const m = new TreeMeshBuilder();
  // 뿌리 스커트(-0.38..0.08) + S자형 3단 줄기
  m.addTaperedLimb([0, 0, -0.38], [0.02, -0.01, 0.08], 0.18, 0.125, 6, 0.45, 0.62, 0.1);
  m.addTaperedLimb([0.02, -0.01, 0.08], [-0.08, 0.06, 0.36], 0.125, 0.095, 6, 0.62, 0.72, 0.05);
  m.addTaperedLimb([-0.08, 0.06, 0.36], [0.06, 0.04, 0.6], 0.095, 0.072, 6, 0.72, 0.78, 0.0);
  m.addTaperedLimb([0.06, 0.04, 0.6], [-0.02, -0.02, 0.78], 0.072, 0.048, 5, 0.78, 0.84, 0.0);

  // 뒤틀려 뻗는 주 가지 + 7개의 납작하고 풍성한 구름 솔잎 패드
  const pads: { from: Vec3; pos: Vec3; rx: number; ry: number; rz: number; sv: number }[] = [
    { from: [-0.06, 0.05, 0.38], pos: [-0.56, 0.24, 0.56], rx: 0.48, ry: 0.4, rz: 0.15, sv: -0.2 },
    { from: [0.0, 0.04, 0.48], pos: [0.58, -0.28, 0.6], rx: 0.5, ry: 0.42, rz: 0.16, sv: 0.25 },
    { from: [0.04, 0.04, 0.56], pos: [-0.18, -0.52, 0.66], rx: 0.46, ry: 0.38, rz: 0.14, sv: -0.1 },
    { from: [0.04, 0.03, 0.6], pos: [0.32, 0.46, 0.71], rx: 0.46, ry: 0.4, rz: 0.15, sv: 0.18 },
    { from: [0.0, -0.01, 0.7], pos: [-0.36, -0.06, 0.8], rx: 0.44, ry: 0.38, rz: 0.15, sv: 0.35 },
    { from: [0.0, -0.01, 0.72], pos: [0.24, 0.08, 0.84], rx: 0.42, ry: 0.36, rz: 0.15, sv: 0.1 },
    { from: [-0.02, -0.02, 0.76], pos: [-0.04, 0.02, 0.93], rx: 0.46, ry: 0.42, rz: 0.17, sv: 0.42 },
  ];

  pads.forEach((pad, idx) => {
    m.addTaperedLimb(pad.from, [pad.pos[0] * 0.88, pad.pos[1] * 0.88, pad.pos[2] - 0.04], 0.046, 0.022, 4, 0.6, 0.72, -0.05);
    m.addOrganicPuff(pad.pos[0], pad.pos[1], pad.pos[2], pad.rx, pad.ry, pad.rz, 4, 8, 1.0, 11 + idx * 7, 0.72, pad.sv);
  });
  return m.build();
}

/** 종 1: 상림 느티나무(Korean Zelkova) — 우람한 밑동 + V자 주가지 + 10겹 둥근 우산 수관 */
function buildKoreanZelkova(): Float32Array {
  const m = new TreeMeshBuilder();
  m.addTaperedLimb([0, 0, -0.38], [0, 0, 0.08], 0.22, 0.15, 7, 0.44, 0.58, 0.0);
  m.addTaperedLimb([0, 0, 0.08], [0.02, 0.01, 0.36], 0.15, 0.105, 6, 0.58, 0.68, -0.05);

  const boughs: Vec3[] = [
    [-0.44, -0.18, 0.62],
    [0.46, -0.2, 0.64],
    [0.14, 0.46, 0.63],
    [-0.3, 0.38, 0.65],
    [0.02, -0.02, 0.74],
  ];
  boughs.forEach((b) => m.addTaperedLimb([0.02, 0.01, 0.34], b, 0.072, 0.032, 5, 0.55, 0.72, -0.1));

  // 10개의 풍성하게 겹쳐진 유기적 수관 덩어리
  const puffs: { p: Vec3; rx: number; ry: number; rz: number; ao: number; sv: number }[] = [
    { p: [0.0, 0.0, 0.64], rx: 0.62, ry: 0.58, rz: 0.3, ao: 0.56, sv: -0.32 }, // 어두운 내부 볼륨 코어
    { p: [-0.52, -0.2, 0.62], rx: 0.48, ry: 0.44, rz: 0.28, ao: 0.72, sv: -0.08 },
    { p: [0.54, -0.22, 0.63], rx: 0.48, ry: 0.44, rz: 0.27, ao: 0.74, sv: 0.22 },
    { p: [0.18, 0.52, 0.64], rx: 0.48, ry: 0.44, rz: 0.27, ao: 0.73, sv: 0.14 },
    { p: [-0.38, 0.44, 0.65], rx: 0.46, ry: 0.44, rz: 0.27, ao: 0.72, sv: -0.16 },
    { p: [-0.08, -0.52, 0.59], rx: 0.44, ry: 0.4, rz: 0.25, ao: 0.7, sv: 0.04 },
    { p: [-0.36, 0.02, 0.8], rx: 0.44, ry: 0.42, rz: 0.24, ao: 0.82, sv: 0.3 },
    { p: [0.34, 0.16, 0.81], rx: 0.44, ry: 0.4, rz: 0.24, ao: 0.84, sv: 0.42 },
    { p: [0.08, -0.26, 0.82], rx: 0.42, ry: 0.38, rz: 0.23, ao: 0.83, sv: 0.18 },
    { p: [-0.02, 0.04, 0.91], rx: 0.48, ry: 0.44, rz: 0.22, ao: 0.88, sv: 0.52 },
  ];
  puffs.forEach((pf, idx) => {
    m.addOrganicPuff(pf.p[0], pf.p[1], pf.p[2], pf.rx, pf.ry, pf.rz, 4, 8, 2.0, 41 + idx * 9, pf.ao, pf.sv);
  });
  return m.build();
}

/** 종 2: 함양 단풍나무(Korean Maple) — 비대칭 쌍간 줄기 + 9층 수평 단풍 테라스 */
function buildKoreanMaple(): Float32Array {
  const m = new TreeMeshBuilder();
  m.addTaperedLimb([0, 0, -0.38], [0.03, -0.02, 0.12], 0.16, 0.11, 6, 0.45, 0.62, 0.0);
  // 쌍간(두 갈래 주줄기)
  m.addTaperedLimb([0.03, -0.02, 0.12], [-0.14, 0.08, 0.48], 0.088, 0.052, 5, 0.6, 0.72, -0.08);
  m.addTaperedLimb([0.03, -0.02, 0.12], [0.16, -0.08, 0.44], 0.082, 0.048, 5, 0.6, 0.72, 0.08);

  const layers: { from: Vec3; p: Vec3; rx: number; ry: number; rz: number; sv: number; ao: number }[] = [
    { from: [-0.12, 0.06, 0.36], p: [-0.54, 0.32, 0.5], rx: 0.5, ry: 0.38, rz: 0.18, sv: -0.22, ao: 0.68 },
    { from: [0.14, -0.06, 0.35], p: [0.52, -0.34, 0.48], rx: 0.48, ry: 0.38, rz: 0.17, sv: 0.14, ao: 0.68 },
    { from: [0.16, -0.08, 0.42], p: [0.46, 0.28, 0.62], rx: 0.46, ry: 0.4, rz: 0.18, sv: 0.34, ao: 0.76 },
    { from: [-0.14, 0.08, 0.46], p: [-0.32, -0.44, 0.59], rx: 0.46, ry: 0.38, rz: 0.18, sv: -0.1, ao: 0.74 },
    { from: [-0.14, 0.08, 0.48], p: [-0.42, 0.12, 0.74], rx: 0.44, ry: 0.38, rz: 0.17, sv: 0.22, ao: 0.8 },
    { from: [0.16, -0.08, 0.44], p: [0.22, -0.18, 0.73], rx: 0.44, ry: 0.38, rz: 0.18, sv: 0.44, ao: 0.82 },
    { from: [-0.08, 0.04, 0.48], p: [-0.04, 0.32, 0.79], rx: 0.42, ry: 0.36, rz: 0.17, sv: 0.05, ao: 0.82 },
    { from: [0.06, -0.02, 0.44], p: [0.18, 0.12, 0.86], rx: 0.38, ry: 0.34, rz: 0.16, sv: 0.55, ao: 0.88 },
    { from: [-0.06, 0.02, 0.48], p: [-0.14, -0.04, 0.93], rx: 0.38, ry: 0.34, rz: 0.15, sv: 0.65, ao: 0.9 },
  ];
  layers.forEach((ly, idx) => {
    m.addTaperedLimb(ly.from, [ly.p[0] * 0.84, ly.p[1] * 0.84, ly.p[2] - 0.05], 0.04, 0.018, 4, 0.58, 0.7, -0.05);
    m.addOrganicPuff(ly.p[0], ly.p[1], ly.p[2], ly.rx, ly.ry, ly.rz, 4, 8, 3.0, 83 + idx * 11, ly.ao, ly.sv);
  });
  return m.build();
}

/** 종 3: 지리산 구상나무·전나무(Korean Alpine Fir) — 직립 수간 + 5단 물결형 처진 침엽층 */
function buildKoreanAlpineFir(): Float32Array {
  const m = new TreeMeshBuilder();
  m.addTaperedLimb([0, 0, -0.38], [0, 0, 0.18], 0.17, 0.115, 6, 0.44, 0.58, -0.1);
  m.addTaperedLimb([0, 0, 0.18], [0, 0, 0.92], 0.115, 0.026, 6, 0.58, 0.8, -0.1);

  const tiers = [
    { zBot: 0.18, zTop: 0.46, rOut: 1.0, rIn: 0.64, boughs: 7, sv: -0.25 },
    { zBot: 0.34, zTop: 0.61, rOut: 0.86, rIn: 0.54, boughs: 7, sv: -0.08 },
    { zBot: 0.5, zTop: 0.75, rOut: 0.7, rIn: 0.44, boughs: 6, sv: 0.08 },
    { zBot: 0.65, zTop: 0.87, rOut: 0.52, rIn: 0.32, boughs: 6, sv: 0.24 },
    { zBot: 0.79, zTop: 0.97, rOut: 0.34, rIn: 0.2, boughs: 5, sv: 0.38 },
  ];
  tiers.forEach((t, idx) => {
    m.addFlutedConiferTier(0, 0, t.zBot, t.zTop, t.rOut, t.rIn, t.boughs, 131 + idx * 5, t.sv);
  });
  // 상단 수관 초두 잎 무더기
  m.addOrganicPuff(0, 0, 0.96, 0.14, 0.14, 0.1, 3, 6, 1.0, 191, 0.92, 0.45);
  return m.build();
}

export function buildForestArchetypeMeshes(): Float32Array[] {
  return [
    buildKoreanRedPine(),
    buildKoreanZelkova(),
    buildKoreanMaple(),
    buildKoreanAlpineFir(),
  ];
}
