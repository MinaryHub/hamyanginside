import * as maplibregl from "maplibre-gl";
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MlMap } from "maplibre-gl";
import type { ResolvedMood } from "./map3d";
import type { ResolvedSeason } from "./scenery";
import type { ForestTreeInstance } from "./scenery";
import {
  FOREST_SPECIES_COUNT,
  FOREST_VERTEX_FLOATS,
  FOREST_VERTEX_STRIDE,
  buildForestArchetypeMeshes,
} from "./forest3dMesh";

/**
 * MapLibre GL JS 6.22 WebGL2 Instanced 3D Forest CustomLayer.
 *
 * - 4종의 한국 자생 수목(적송·느티나무·단풍나무·구상나무/전나무)을 종별 1회
 *   `gl.drawArraysInstanced`로 렌더하여 최대 700+그루를 4 드로콜로 처리한다.
 * - 카메라 중심 Float64 앵커 + 개별 수목 DEM 지형 고도 샘플링 캐시로
 *   경사면 부양/지터 없이 매끄럽게 안착시킨다.
 * - 사계절(봄 새순·벚꽃/연산홍, 여름 짙은 녹음, 가을 상림 단풍·노란 느티, 겨울 설상 서리)과
 *   낮·노을·야경·디지털 트윈 조명에 실시간 반응한다.
 */

export interface Forest3DConfig {
  visible: boolean;
  mood: ResolvedMood;
  season: ResolvedSeason;
  sunAzimuthDeg: number;
  sunAltitudeDeg: number;
  terrainEnabled: boolean;
}

const INSTANCE_FLOATS = 8; // dx, dy, dz, radiusM, heightM, yawRad, hueVar, blossomSeed
const INSTANCE_STRIDE = INSTANCE_FLOATS * 4;

const VERT_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in float a_ao;
layout(location = 3) in float a_part;
layout(location = 4) in float a_shade;

layout(location = 5) in vec3 i_offset;
layout(location = 6) in vec3 i_scale_yaw;
layout(location = 7) in vec2 i_tint;

uniform mat4 u_mvp;

out vec3 v_normal;
out float v_ao;
out float v_part;
out float v_shade;
out float v_hue;
out float v_blossom;
out float v_z;

void main() {
  float r = max(0.2, i_scale_yaw.x);
  float h = max(0.2, i_scale_yaw.y);
  float yaw = i_scale_yaw.z;
  float cy = cos(yaw);
  float sy = sin(yaw);

  vec3 scaled = vec3(a_pos.x * r, a_pos.y * r, a_pos.z * h);
  vec2 rotXY = vec2(scaled.x * cy - scaled.y * sy, scaled.x * sy + scaled.y * cy);
  vec3 worldLocal = vec3(rotXY.x, rotXY.y, scaled.z) + i_offset;

  vec2 rotN = vec2(a_normal.x * cy - a_normal.y * sy, a_normal.x * sy + a_normal.y * cy);
  v_normal = normalize(vec3(rotN.x / r, rotN.y / r, a_normal.z / h));
  v_ao = a_ao;
  v_part = a_part;
  v_shade = a_shade;
  v_hue = i_tint.x;
  v_blossom = i_tint.y;
  v_z = a_pos.z;

  gl_Position = u_mvp * vec4(worldLocal, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform vec3 u_sun_dir;
uniform vec3 u_sun_color;
uniform vec3 u_ambient_sky;
uniform vec3 u_ambient_ground;
uniform float u_night_factor;
uniform float u_twin_factor;
uniform int u_season_id;

in vec3 v_normal;
in float v_ao;
in float v_part;
in float v_shade;
in float v_hue;
in float v_blossom;
in float v_z;

out vec4 fragColor;

vec3 pickFoliageBase(float part, int seasonId, float hue, float blossom, float shade) {
  float h01 = hue * 0.5 + 0.5;
  if (part < 0.5) {
    // 수피: 적송 붉은 톤과 활엽 암갈색 자연 혼합
    vec3 pineBark = vec3(0.45, 0.25, 0.16);
    vec3 darkBark = vec3(0.28, 0.20, 0.14);
    vec3 bark = mix(darkBark, pineBark, smoothstep(0.2, 0.85, h01));
    return bark * mix(0.84, 1.12, clamp(v_z * 1.1, 0.0, 1.0));
  }

  vec3 col;
  if (part < 1.5) {
    // 상록 침엽(적송·구상나무/전나무)
    vec3 cDark = vec3(0.14, 0.31, 0.20);
    vec3 cMid = vec3(0.21, 0.42, 0.25);
    col = mix(cDark, cMid, clamp(h01 * 0.65 + shade * 0.3 + 0.18, 0.0, 1.0));
    if (seasonId == 0) col *= vec3(0.98, 1.06, 0.96);
    if (seasonId == 3) col *= vec3(0.88, 0.95, 1.03);
  } else if (part < 2.5) {
    // 느티나무 활엽
    if (seasonId == 0) {
      col = mix(vec3(0.31, 0.58, 0.26), vec3(0.46, 0.68, 0.28), h01);
    } else if (seasonId == 1) {
      col = mix(vec3(0.18, 0.43, 0.24), vec3(0.25, 0.51, 0.29), h01);
    } else if (seasonId == 2) {
      col = mix(vec3(0.79, 0.55, 0.14), vec3(0.85, 0.42, 0.15), h01);
    } else {
      col = mix(vec3(0.49, 0.45, 0.39), vec3(0.56, 0.52, 0.46), h01);
    }
  } else {
    // 단풍나무 / 상림 봄꽃 액센트
    if (seasonId == 0) {
      if (blossom > 0.78) {
        // 함양 봄 벚꽃·철쭉 은은한 분홍 포인트
        col = mix(vec3(0.91, 0.68, 0.76), vec3(0.96, 0.79, 0.85), h01);
      } else {
        col = mix(vec3(0.38, 0.64, 0.24), vec3(0.50, 0.71, 0.29), h01);
      }
    } else if (seasonId == 1) {
      col = mix(vec3(0.22, 0.49, 0.27), vec3(0.31, 0.56, 0.29), h01);
    } else if (seasonId == 2) {
      // 천년숲 상림 붉은·주황 단풍
      col = mix(vec3(0.75, 0.17, 0.13), vec3(0.88, 0.38, 0.11), clamp(blossom * 0.7 + h01 * 0.35, 0.0, 1.0));
    } else {
      col = mix(vec3(0.46, 0.42, 0.39), vec3(0.53, 0.49, 0.45), h01);
    }
  }

  // 개별 잎 클러스터 간 명암 분리
  col *= (1.0 + shade * 0.14);
  return clamp(col, 0.0, 1.0);
}

void main() {
  vec3 N = normalize(v_normal);
  vec3 baseCol = pickFoliageBase(v_part, u_season_id, v_hue, v_blossom, v_shade);

  // 겨울 상향 잎면 서리·잔설
  if (u_season_id == 3 && v_part > 0.5) {
    float snowAmt = smoothstep(0.54, 0.92, N.z) * (v_part < 1.5 ? 0.52 : 0.36);
    baseCol = mix(baseCol, vec3(0.88, 0.92, 0.96), snowAmt);
  }

  float ndl = max(dot(N, u_sun_dir), 0.0);
  // 잎사귀 투과 느낌을 주는 소프트 랩 라이팅
  float wrap = max(dot(N, u_sun_dir) * 0.5 + 0.5, 0.0);
  vec3 ambient = mix(u_ambient_ground, u_ambient_sky, N.z * 0.5 + 0.5);

  float directW = v_part > 0.5 ? (ndl * 0.68 + wrap * 0.30) : (ndl * 0.80 + wrap * 0.14);
  vec3 lit = baseCol * (ambient + u_sun_color * directW) * mix(0.48, 1.04, v_ao);

  // 노을·해질녘 황금빛 역광 림
  float rim = pow(1.0 - max(N.z, 0.0), 2.4);
  if (u_night_factor > 0.1 && u_night_factor < 0.7 && v_part > 0.5) {
    lit += vec3(0.95, 0.58, 0.28) * rim * 0.14;
  }

  // 디지털 트윈 시 은은한 청록 실루엣 림
  if (u_twin_factor > 0.5) {
    lit += vec3(0.18, 0.70, 0.92) * rim * 0.28;
  }

  fragColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn("[Forest3DLayer] shader compile error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function mulMat4f64(out: Float64Array, a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
  const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
  const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
  const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
  for (let col = 0; col < 4; col++) {
    const o = col * 4;
    const b0 = b[o];
    const b1 = b[o + 1];
    const b2 = b[o + 2];
    const b3 = b[o + 3];
    out[o] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
    out[o + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
    out[o + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
    out[o + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
  }
  return out;
}

function seasonToId(season: ResolvedSeason): number {
  switch (season) {
    case "spring": return 0;
    case "summer": return 1;
    case "autumn": return 2;
    case "winter": return 3;
  }
}

function lightingPaletteForMood(mood: ResolvedMood): {
  sunColor: [number, number, number];
  ambSky: [number, number, number];
  ambGround: [number, number, number];
  nightFactor: number;
  twinFactor: number;
} {
  switch (mood) {
    case "sunset":
      return {
        sunColor: [1.0, 0.72, 0.46],
        ambSky: [0.46, 0.42, 0.56],
        ambGround: [0.24, 0.19, 0.18],
        nightFactor: 0.48,
        twinFactor: 0.0,
      };
    case "night":
      return {
        sunColor: [0.30, 0.40, 0.58],
        ambSky: [0.14, 0.20, 0.30],
        ambGround: [0.07, 0.09, 0.14],
        nightFactor: 1.0,
        twinFactor: 0.0,
      };
    case "twin":
      return {
        sunColor: [0.36, 0.54, 0.74],
        ambSky: [0.14, 0.24, 0.38],
        ambGround: [0.06, 0.10, 0.18],
        nightFactor: 0.85,
        twinFactor: 1.0,
      };
    case "day":
    default:
      return {
        sunColor: [1.0, 0.96, 0.88],
        ambSky: [0.54, 0.65, 0.74],
        ambGround: [0.28, 0.27, 0.22],
        nightFactor: 0.0,
        twinFactor: 0.0,
      };
  }
}

interface SpeciesBatch {
  vao: WebGLVertexArrayObject;
  meshVbo: WebGLBuffer;
  instVbo: WebGLBuffer;
  vertexCount: number;
  pack: Float32Array;
}

interface UniformLocs {
  mvp: WebGLUniformLocation | null;
  sunDir: WebGLUniformLocation | null;
  sunColor: WebGLUniformLocation | null;
  ambSky: WebGLUniformLocation | null;
  ambGround: WebGLUniformLocation | null;
  nightFactor: WebGLUniformLocation | null;
  twinFactor: WebGLUniformLocation | null;
  seasonId: WebGLUniformLocation | null;
}

export class Forest3DLayer implements CustomLayerInterface {
  readonly id = "hamyang-forest-3d-mesh";
  readonly type = "custom" as const;
  readonly renderingMode = "3d" as const;

  private map: MlMap | null = null;
  private config: Forest3DConfig;
  private trees: readonly ForestTreeInstance[] = [];
  private program: WebGLProgram | null = null;
  private locs: UniformLocs | null = null;
  private batches: SpeciesBatch[] = [];
  private eleCache = new Map<number, { z: number; ele: number }>();
  private anchorMat = new Float64Array(16);
  private mvpMat64 = new Float64Array(16);
  private mvpMat32 = new Float32Array(16);
  private webgl2Unsupported = false;

  constructor(initialConfig: Forest3DConfig, initialTrees: readonly ForestTreeInstance[]) {
    this.config = { ...initialConfig };
    this.trees = initialTrees;
  }

  setTrees(trees: readonly ForestTreeInstance[]): void {
    this.trees = trees;
    this.eleCache.clear();
    if (this.map) this.map.triggerRepaint();
  }

  setConfig(next: Forest3DConfig): void {
    const changed =
      this.config.visible !== next.visible ||
      this.config.mood !== next.mood ||
      this.config.season !== next.season ||
      Math.abs(this.config.sunAzimuthDeg - next.sunAzimuthDeg) > 0.25 ||
      Math.abs(this.config.sunAltitudeDeg - next.sunAltitudeDeg) > 0.25 ||
      this.config.terrainEnabled !== next.terrainEnabled;
    if (this.config.terrainEnabled !== next.terrainEnabled) {
      this.eleCache.clear();
    }
    this.config = { ...next };
    if (changed && this.map) {
      this.map.triggerRepaint();
    }
  }

  onAdd(map: MlMap, gl: WebGLRenderingContext | WebGL2RenderingContext): void {
    this.map = map;
    if (typeof WebGL2RenderingContext === "undefined" || !(gl instanceof WebGL2RenderingContext)) {
      this.webgl2Unsupported = true;
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("[Forest3DLayer] program link error:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return;
    }

    this.program = prog;
    this.locs = {
      mvp: gl.getUniformLocation(prog, "u_mvp"),
      sunDir: gl.getUniformLocation(prog, "u_sun_dir"),
      sunColor: gl.getUniformLocation(prog, "u_sun_color"),
      ambSky: gl.getUniformLocation(prog, "u_ambient_sky"),
      ambGround: gl.getUniformLocation(prog, "u_ambient_ground"),
      nightFactor: gl.getUniformLocation(prog, "u_night_factor"),
      twinFactor: gl.getUniformLocation(prog, "u_twin_factor"),
      seasonId: gl.getUniformLocation(prog, "u_season_id"),
    };

    const meshes = buildForestArchetypeMeshes();
    this.batches = [];
    for (let sp = 0; sp < FOREST_SPECIES_COUNT; sp++) {
      const verts = meshes[sp];
      const vao = gl.createVertexArray();
      const meshVbo = gl.createBuffer();
      const instVbo = gl.createBuffer();
      if (!vao || !meshVbo || !instVbo) continue;

      gl.bindVertexArray(vao);

      gl.bindBuffer(gl.ARRAY_BUFFER, meshVbo);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, FOREST_VERTEX_STRIDE, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, FOREST_VERTEX_STRIDE, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, FOREST_VERTEX_STRIDE, 24);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 1, gl.FLOAT, false, FOREST_VERTEX_STRIDE, 28);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, FOREST_VERTEX_STRIDE, 32);

      gl.bindBuffer(gl.ARRAY_BUFFER, instVbo);
      gl.bufferData(gl.ARRAY_BUFFER, 256 * INSTANCE_STRIDE, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 3, gl.FLOAT, false, INSTANCE_STRIDE, 0);
      gl.vertexAttribDivisor(5, 1);
      gl.enableVertexAttribArray(6);
      gl.vertexAttribPointer(6, 3, gl.FLOAT, false, INSTANCE_STRIDE, 12);
      gl.vertexAttribDivisor(6, 1);
      gl.enableVertexAttribArray(7);
      gl.vertexAttribPointer(7, 2, gl.FLOAT, false, INSTANCE_STRIDE, 24);
      gl.vertexAttribDivisor(7, 1);

      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);

      this.batches.push({
        vao,
        meshVbo,
        instVbo,
        vertexCount: Math.floor(verts.length / FOREST_VERTEX_FLOATS),
        pack: new Float32Array(256 * INSTANCE_FLOATS),
      });
    }
  }

  onRemove(_map: MlMap, gl: WebGLRenderingContext | WebGL2RenderingContext): void {
    if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
      for (const b of this.batches) {
        gl.deleteVertexArray(b.vao);
        gl.deleteBuffer(b.meshVbo);
        gl.deleteBuffer(b.instVbo);
      }
    }
    this.batches = [];
    if (this.program) {
      gl.deleteProgram(this.program);
      this.program = null;
    }
    this.locs = null;
    this.map = null;
    this.eleCache.clear();
  }

  private sampleTreeEleM(map: MlMap, tree: ForestTreeInstance, tileZoom: number): number | null {
    if (!this.config.terrainEnabled) return 0.1;
    const hit = this.eleCache.get(tree.id);
    if (hit && hit.z === tileZoom) return hit.ele;
    const raw = map.queryTerrainElevation([tree.lng, tree.lat]);
    if (raw == null || !Number.isFinite(raw)) {
      return hit ? hit.ele : null;
    }
    this.eleCache.set(tree.id, { z: tileZoom, ele: raw });
    return raw;
  }

  render(gl: WebGLRenderingContext | WebGL2RenderingContext, options: CustomRenderMethodInput): void {
    const map = this.map;
    if (
      !map ||
      !this.config.visible ||
      !this.program ||
      !this.locs ||
      this.webgl2Unsupported ||
      this.batches.length === 0 ||
      this.trees.length === 0
    ) {
      return;
    }
    if (typeof WebGL2RenderingContext === "undefined" || !(gl instanceof WebGL2RenderingContext)) {
      return;
    }
    const zoom = map.getZoom();
    if (zoom < 12.0) return;

    const mainMatrix = options.defaultProjectionData?.mainMatrix;
    if (!mainMatrix) return;

    const tileZoom = Math.floor(zoom);
    const bounds = map.getBounds();
    const pad = 0.008;
    const west = bounds.getWest() - pad;
    const east = bounds.getEast() + pad;
    const south = bounds.getSouth() - pad;
    const north = bounds.getNorth() + pad;

    const center = map.getCenter();
    const anchorEle = this.config.terrainEnabled
      ? (map.queryTerrainElevation([center.lng, center.lat]) ?? 0)
      : 0;
    const anchorMc = maplibregl.MercatorCoordinate.fromLngLat([center.lng, center.lat], anchorEle);
    const anchorS = anchorMc.meterInMercatorCoordinateUnits();

    const m = this.anchorMat;
    m[0] = anchorS; m[1] = 0;        m[2] = 0;       m[3] = 0;
    m[4] = 0;       m[5] = -anchorS; m[6] = 0;       m[7] = 0;
    m[8] = 0;       m[9] = 0;        m[10] = anchorS; m[11] = 0;
    m[12] = anchorMc.x;
    m[13] = anchorMc.y;
    m[14] = anchorMc.z;
    m[15] = 1;

    mulMat4f64(this.mvpMat64, mainMatrix, m);
    for (let i = 0; i < 16; i++) this.mvpMat32[i] = this.mvpMat64[i];

    const counts = [0, 0, 0, 0];
    for (let i = 0; i < this.trees.length; i++) {
      const t = this.trees[i];
      if (t.lng < west || t.lng > east || t.lat < south || t.lat > north) continue;
      const ele = this.sampleTreeEleM(map, t, tileZoom);
      if (ele == null) continue;

      const batch = this.batches[t.species];
      const idx = counts[t.species];
      if ((idx + 1) * INSTANCE_FLOATS > batch.pack.length) {
        const grown = new Float32Array(batch.pack.length * 2);
        grown.set(batch.pack);
        batch.pack = grown;
      }

      const tMc = maplibregl.MercatorCoordinate.fromLngLat([t.lng, t.lat], ele);
      const dxM = (tMc.x - anchorMc.x) / anchorS;
      const dyM = -(tMc.y - anchorMc.y) / anchorS;
      const dzM = ele - anchorEle;

      const o = idx * INSTANCE_FLOATS;
      batch.pack[o] = dxM;
      batch.pack[o + 1] = dyM;
      batch.pack[o + 2] = dzM;
      batch.pack[o + 3] = t.radiusM;
      batch.pack[o + 4] = t.heightM;
      batch.pack[o + 5] = t.yawRad;
      batch.pack[o + 6] = t.hueVar;
      batch.pack[o + 7] = t.blossomSeed;
      counts[t.species] = idx + 1;
    }

    if (counts[0] + counts[1] + counts[2] + counts[3] === 0) return;

    const pal = lightingPaletteForMood(this.config.mood);
    const azRad = (this.config.sunAzimuthDeg * Math.PI) / 180;
    const altDeg = Math.min(75, Math.max(14, this.config.sunAltitudeDeg));
    const altRad = (altDeg * Math.PI) / 180;
    const sunX = Math.sin(azRad) * Math.cos(altRad);
    const sunY = Math.cos(azRad) * Math.cos(altRad);
    const sunZ = Math.sin(altRad);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.locs.mvp, false, this.mvpMat32);
    gl.uniform3f(this.locs.sunDir, sunX, sunY, sunZ);
    gl.uniform3f(this.locs.sunColor, pal.sunColor[0], pal.sunColor[1], pal.sunColor[2]);
    gl.uniform3f(this.locs.ambSky, pal.ambSky[0], pal.ambSky[1], pal.ambSky[2]);
    gl.uniform3f(this.locs.ambGround, pal.ambGround[0], pal.ambGround[1], pal.ambGround[2]);
    gl.uniform1f(this.locs.nightFactor, pal.nightFactor);
    gl.uniform1f(this.locs.twinFactor, pal.twinFactor);
    gl.uniform1i(this.locs.seasonId, seasonToId(this.config.season));

    for (let sp = 0; sp < this.batches.length; sp++) {
      const cnt = counts[sp];
      if (cnt === 0) continue;
      const batch = this.batches[sp];
      gl.bindVertexArray(batch.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, batch.instVbo);
      gl.bufferData(gl.ARRAY_BUFFER, batch.pack.subarray(0, cnt * INSTANCE_FLOATS), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, batch.vertexCount, cnt);
    }

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.useProgram(null);
  }
}
