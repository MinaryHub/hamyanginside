import * as maplibregl from "maplibre-gl";
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MlMap } from "maplibre-gl";
import type { ResolvedMood } from "./map3d";
import type { ResolvedSeason } from "./scenery";
import {
  HERITAGE_3D_MONUMENTS,
  HERITAGE_VERTEX_FLOATS,
  HERITAGE_VERTEX_STRIDE,
  type HeritageMonumentSpec,
} from "./heritage3dMesh";

/**
 * MapLibre GL JS 6.22 WebGL 3D CustomLayer — 함양 8경 · 선비문화 정밀 건축·경관 3D 모델 렌더러.
 *
 * - GLSL ES 1.00 셰이더로 WebGL2/WebGL1(SwiftShader 포함) 모두 호환.
 * - 정점 버퍼는 로컬 미터 좌표(Float32)로 저장하고, CPU에서 Float64로
 *   `mainMatrix * modelMatrix`를 계산해 업로드하여 줌인 시 지터(jitter)를 제거한다.
 * - MapLibre 3D terrain depth buffer와 자연스럽게 맞물리도록 `gl.depthRange`를 건드리지 않는다.
 */

export interface Heritage3DConfig {
  visible: boolean;
  mood: ResolvedMood;
  season: ResolvedSeason;
  sunAzimuthDeg: number;
  sunAltitudeDeg: number;
  terrainEnabled: boolean;
}

const VERT_SRC = `
precision highp float;
attribute vec3 a_pos;
attribute vec3 a_normal;
attribute vec3 a_color;
attribute float a_mat;

uniform mat4 u_mvp;

varying vec3 v_normal;
varying vec3 v_color;
varying float v_mat;
varying vec3 v_local_pos;

void main() {
  v_normal = a_normal;
  v_color = a_color;
  v_mat = a_mat;
  v_local_pos = a_pos;
  gl_Position = u_mvp * vec4(a_pos, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

uniform vec3 u_sun_dir;
uniform vec3 u_sun_color;
uniform vec3 u_ambient_sky;
uniform vec3 u_ambient_ground;
uniform float u_night_factor;
uniform float u_twin_factor;
uniform float u_time;
uniform vec3 u_season_tint;

varying vec3 v_normal;
varying vec3 v_color;
varying float v_mat;
varying vec3 v_local_pos;

void main() {
  vec3 N = normalize(v_normal);
  float ndl = max(dot(N, u_sun_dir), 0.0);
  float wrap = max(dot(N, u_sun_dir) * 0.5 + 0.5, 0.0);
  vec3 ambient = mix(u_ambient_ground, u_ambient_sky, N.z * 0.5 + 0.5);
  float ao = mix(0.76, 1.0, clamp((v_local_pos.z + 1.0) / 7.0, 0.0, 1.0));

  vec3 baseCol = v_color;

  // mat == 4: 수목 잎 (계절별 틴트 적용)
  if (v_mat > 3.5) {
    baseCol *= u_season_tint;
  }

  vec3 lit = baseCol * (ambient + u_sun_color * (ndl * 0.82 + wrap * 0.14)) * ao;

  // mat == 1: 기와 지붕 (미세 기와결 + 은은한 하늘 반사광)
  if (v_mat > 0.5 && v_mat < 1.5) {
    float tileGrain = 0.94 + 0.06 * sin(v_local_pos.x * 5.8 + v_local_pos.y * 5.8);
    float skySheen = pow(max(N.z, 0.0), 3.0) * mix(0.16, 0.05, u_night_factor);
    lit = lit * tileGrain + u_ambient_sky * skySheen * 0.6;
  }

  // mat == 2: 한지 창호 · 청사초롱 · 유리 대합실 (노을·야간 따뜻한 발광)
  if (v_mat > 1.5 && v_mat < 2.5) {
    vec3 warmGlow = mix(vec3(1.0, 0.88, 0.62), vec3(1.0, 0.72, 0.30), u_night_factor);
    float glowAmt = mix(0.18, 1.08, u_night_factor);
    lit = mix(lit, baseCol * 0.45 + warmGlow * glowAmt, clamp(0.28 + u_night_factor * 0.68, 0.0, 0.96));
  }

  // mat == 3: 애니메이션 계곡수 · 폭포 · 연못
  if (v_mat > 2.5 && v_mat < 3.5) {
    float isFall = step(0.32, 1.0 - abs(N.z));
    float fallFlow = 0.5 + 0.5 * sin(v_local_pos.z * 2.6 + u_time * 5.4 + sin(v_local_pos.x * 1.9) * 1.4);
    float ripple = 0.5 + 0.5 * sin(v_local_pos.x * 1.6 + v_local_pos.y * 1.3 - u_time * 2.8);
    vec3 foamCol = vec3(0.90, 0.97, 0.99);
    float fallMix = smoothstep(0.45, 0.92, fallFlow);
    float poolMix = smoothstep(0.58, 0.95, ripple) * 0.28;
    vec3 waterLit = mix(lit, foamCol * mix(0.95, 0.48, u_night_factor), mix(poolMix, fallMix * 0.72, isFall));
    lit = waterLit + u_sun_color * pow(max(N.z, 0.0), 4.0) * 0.14 * (1.0 - u_night_factor);
  }

  // 디지털 트윈 모드 시 미세 청색 림 하이라이트
  if (u_twin_factor > 0.5) {
    float rim = pow(1.0 - abs(N.z), 2.2);
    lit += vec3(0.22, 0.74, 0.97) * rim * 0.26;
  }

  float alpha = 1.0;
  gl_FragColor = vec4(clamp(lit, 0.0, 1.0) * alpha, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn("[Heritage3DLayer] shader compile error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/** Column-major 4x4 Float64 matrix multiplication: out = a * b */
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

interface MonumentGpuEntry {
  spec: HeritageMonumentSpec;
  vbo: WebGLBuffer;
  vao: WebGLVertexArrayObject | null;
  vertexCount: number;
}

interface UniformLocs {
  mvp: WebGLUniformLocation | null;
  sunDir: WebGLUniformLocation | null;
  sunColor: WebGLUniformLocation | null;
  ambSky: WebGLUniformLocation | null;
  ambGround: WebGLUniformLocation | null;
  nightFactor: WebGLUniformLocation | null;
  twinFactor: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  seasonTint: WebGLUniformLocation | null;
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
        sunColor: [1.0, 0.72, 0.48],
        ambSky: [0.46, 0.42, 0.56],
        ambGround: [0.28, 0.22, 0.2],
        nightFactor: 0.48,
        twinFactor: 0.0,
      };
    case "night":
      return {
        sunColor: [0.34, 0.44, 0.62],
        ambSky: [0.16, 0.22, 0.34],
        ambGround: [0.09, 0.11, 0.16],
        nightFactor: 1.0,
        twinFactor: 0.0,
      };
    case "twin":
      return {
        sunColor: [0.42, 0.58, 0.78],
        ambSky: [0.18, 0.26, 0.4],
        ambGround: [0.08, 0.12, 0.2],
        nightFactor: 0.85,
        twinFactor: 1.0,
      };
    case "day":
    default:
      return {
        sunColor: [1.0, 0.96, 0.89],
        ambSky: [0.56, 0.66, 0.76],
        ambGround: [0.34, 0.31, 0.26],
        nightFactor: 0.0,
        twinFactor: 0.0,
      };
  }
}

function seasonTintVec(season: ResolvedSeason): [number, number, number] {
  switch (season) {
    case "spring":
      return [1.02, 1.08, 0.96];
    case "summer":
      return [0.95, 1.04, 0.94];
    case "autumn":
      return [1.26, 0.84, 0.56];
    case "winter":
      return [0.94, 0.98, 1.08];
  }
}

export class Heritage3DLayer implements CustomLayerInterface {
  readonly id = "hamyang-heritage-3d-mesh";
  readonly type = "custom" as const;
  readonly renderingMode = "3d" as const;

  private map: MlMap | null = null;
  private config: Heritage3DConfig;
  private program: WebGLProgram | null = null;
  private locs: UniformLocs | null = null;
  private attribs = { pos: -1, normal: -1, color: -1, mat: -1 };
  private entries: MonumentGpuEntry[] = [];
  private isWebGL2 = false;
  private lastEleCache = new Map<string, number>();
  private modelMat = new Float64Array(16);
  private mvpMat64 = new Float64Array(16);
  private mvpMat32 = new Float32Array(16);
  private startMs = performance.now();

  constructor(initialConfig: Heritage3DConfig) {
    this.config = { ...initialConfig };
  }

  setConfig(next: Heritage3DConfig): void {
    const changed =
      this.config.visible !== next.visible ||
      this.config.mood !== next.mood ||
      this.config.season !== next.season ||
      Math.abs(this.config.sunAzimuthDeg - next.sunAzimuthDeg) > 0.25 ||
      Math.abs(this.config.sunAltitudeDeg - next.sunAltitudeDeg) > 0.25 ||
      this.config.terrainEnabled !== next.terrainEnabled;
    this.config = { ...next };
    if (changed && this.map) {
      this.map.triggerRepaint();
    }
  }

  onAdd(map: MlMap, gl: WebGLRenderingContext | WebGL2RenderingContext): void {
    this.map = map;
    this.isWebGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;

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
      console.warn("[Heritage3DLayer] program link error:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return;
    }

    this.program = prog;
    this.attribs = {
      pos: gl.getAttribLocation(prog, "a_pos"),
      normal: gl.getAttribLocation(prog, "a_normal"),
      color: gl.getAttribLocation(prog, "a_color"),
      mat: gl.getAttribLocation(prog, "a_mat"),
    };
    this.locs = {
      mvp: gl.getUniformLocation(prog, "u_mvp"),
      sunDir: gl.getUniformLocation(prog, "u_sun_dir"),
      sunColor: gl.getUniformLocation(prog, "u_sun_color"),
      ambSky: gl.getUniformLocation(prog, "u_ambient_sky"),
      ambGround: gl.getUniformLocation(prog, "u_ambient_ground"),
      nightFactor: gl.getUniformLocation(prog, "u_night_factor"),
      twinFactor: gl.getUniformLocation(prog, "u_twin_factor"),
      time: gl.getUniformLocation(prog, "u_time"),
      seasonTint: gl.getUniformLocation(prog, "u_season_tint"),
    };

    const bindAttribs = () => {
      if (this.attribs.pos >= 0) {
        gl.enableVertexAttribArray(this.attribs.pos);
        gl.vertexAttribPointer(this.attribs.pos, 3, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 0);
      }
      if (this.attribs.normal >= 0) {
        gl.enableVertexAttribArray(this.attribs.normal);
        gl.vertexAttribPointer(this.attribs.normal, 3, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 12);
      }
      if (this.attribs.color >= 0) {
        gl.enableVertexAttribArray(this.attribs.color);
        gl.vertexAttribPointer(this.attribs.color, 3, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 24);
      }
      if (this.attribs.mat >= 0) {
        gl.enableVertexAttribArray(this.attribs.mat);
        gl.vertexAttribPointer(this.attribs.mat, 1, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 36);
      }
    };

    this.entries = [];
    for (const spec of HERITAGE_3D_MONUMENTS) {
      const verts = spec.buildMesh();
      if (verts.length < HERITAGE_VERTEX_FLOATS * 3) continue;
      const vbo = gl.createBuffer();
      if (!vbo) continue;
      let vao: WebGLVertexArrayObject | null = null;
      if (this.isWebGL2) {
        const gl2 = gl as WebGL2RenderingContext;
        vao = gl2.createVertexArray();
        gl2.bindVertexArray(vao);
        gl2.bindBuffer(gl2.ARRAY_BUFFER, vbo);
        gl2.bufferData(gl2.ARRAY_BUFFER, verts, gl2.STATIC_DRAW);
        bindAttribs();
        gl2.bindVertexArray(null);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      this.entries.push({
        spec,
        vbo,
        vao,
        vertexCount: Math.floor(verts.length / HERITAGE_VERTEX_FLOATS),
      });
    }
  }

  onRemove(_map: MlMap, gl: WebGLRenderingContext | WebGL2RenderingContext): void {
    const gl2 = this.isWebGL2 ? (gl as WebGL2RenderingContext) : null;
    for (const entry of this.entries) {
      if (gl2 && entry.vao) gl2.deleteVertexArray(entry.vao);
      gl.deleteBuffer(entry.vbo);
    }
    this.entries = [];
    if (this.program) {
      gl.deleteProgram(this.program);
      this.program = null;
    }
    this.locs = null;
    this.map = null;
    this.lastEleCache.clear();
  }

  private sampleGroundEleM(map: MlMap, spec: HeritageMonumentSpec): number | null {
    if (!this.config.terrainEnabled) return 0.25;
    const rawCenter = map.queryTerrainElevation([spec.lng, spec.lat]);
    if (rawCenter == null || !Number.isFinite(rawCenter)) {
      const cached = this.lastEleCache.get(spec.id);
      return cached !== undefined ? cached : null;
    }
    const r = spec.footprintRadiusM * 0.32;
    const dLat = r / 111_132;
    const dLng = r / (111_320 * Math.cos((spec.lat * Math.PI) / 180));
    const samples = [
      map.queryTerrainElevation([spec.lng + dLng, spec.lat]),
      map.queryTerrainElevation([spec.lng - dLng, spec.lat]),
      map.queryTerrainElevation([spec.lng, spec.lat + dLat]),
      map.queryTerrainElevation([spec.lng, spec.lat - dLat]),
    ].filter((v): v is number => v != null && Number.isFinite(v));

    let avg = rawCenter;
    if (samples.length > 0) {
      avg = samples.reduce((s, v) => s + v, 0) / samples.length;
    }
    const ele = rawCenter + Math.min(2.2, Math.max(0, avg - rawCenter)) + spec.groundBiasM;
    this.lastEleCache.set(spec.id, ele);
    return ele;
  }

  render(gl: WebGLRenderingContext | WebGL2RenderingContext, options: CustomRenderMethodInput): void {
    const map = this.map;
    if (!map || !this.config.visible || !this.program || !this.locs) return;
    const zoom = map.getZoom();
    if (zoom < 11.8) return;

    const mainMatrix = options.defaultProjectionData?.mainMatrix;
    if (!mainMatrix) return;

    const bounds = map.getBounds();
    const pad = 0.015;
    const west = bounds.getWest() - pad;
    const east = bounds.getEast() + pad;
    const south = bounds.getSouth() - pad;
    const north = bounds.getNorth() + pad;

    const pal = lightingPaletteForMood(this.config.mood);
    const sTint = seasonTintVec(this.config.season);
    const azRad = (this.config.sunAzimuthDeg * Math.PI) / 180;
    const altDeg = Math.min(75, Math.max(12, this.config.sunAltitudeDeg));
    const altRad = (altDeg * Math.PI) / 180;
    const sunX = Math.sin(azRad) * Math.cos(altRad);
    const sunY = Math.cos(azRad) * Math.cos(altRad);
    const sunZ = Math.sin(altRad);
    const tSec = ((performance.now() - this.startMs) * 0.001) % 3600;

    // MapLibre의 3D depthRange를 건드리지 않고 깊이·블렌드 상태만 맞춘다.
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    // northM -> -northM 부호 반전과 양면 처마/폭포 표현을 위해 컬링 비활성화
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(this.program);
    gl.uniform3f(this.locs.sunDir, sunX, sunY, sunZ);
    gl.uniform3f(this.locs.sunColor, pal.sunColor[0], pal.sunColor[1], pal.sunColor[2]);
    gl.uniform3f(this.locs.ambSky, pal.ambSky[0], pal.ambSky[1], pal.ambSky[2]);
    gl.uniform3f(this.locs.ambGround, pal.ambGround[0], pal.ambGround[1], pal.ambGround[2]);
    gl.uniform1f(this.locs.nightFactor, pal.nightFactor);
    gl.uniform1f(this.locs.twinFactor, pal.twinFactor);
    gl.uniform1f(this.locs.time, tSec);
    gl.uniform3f(this.locs.seasonTint, sTint[0], sTint[1], sTint[2]);

    const gl2 = this.isWebGL2 ? (gl as WebGL2RenderingContext) : null;
    let needsAnimRepaint = false;
    const m = this.modelMat;

    for (const entry of this.entries) {
      const sp = entry.spec;
      if (sp.lng < west || sp.lng > east || sp.lat < south || sp.lat > north) continue;

      const ele = this.sampleGroundEleM(map, sp);
      if (ele == null) continue;

      const mc = maplibregl.MercatorCoordinate.fromLngLat([sp.lng, sp.lat], ele);
      const s = mc.meterInMercatorCoordinateUnits();
      m[0] = s;  m[1] = 0;  m[2] = 0;  m[3] = 0;
      m[4] = 0;  m[5] = -s; m[6] = 0;  m[7] = 0;
      m[8] = 0;  m[9] = 0;  m[10] = s; m[11] = 0;
      m[12] = mc.x;
      m[13] = mc.y;
      m[14] = mc.z;
      m[15] = 1;

      mulMat4f64(this.mvpMat64, mainMatrix, m);
      for (let i = 0; i < 16; i++) this.mvpMat32[i] = this.mvpMat64[i];
      gl.uniformMatrix4fv(this.locs.mvp, false, this.mvpMat32);

      if (gl2 && entry.vao) {
        gl2.bindVertexArray(entry.vao);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.vbo);
        if (this.attribs.pos >= 0) {
          gl.enableVertexAttribArray(this.attribs.pos);
          gl.vertexAttribPointer(this.attribs.pos, 3, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 0);
        }
        if (this.attribs.normal >= 0) {
          gl.enableVertexAttribArray(this.attribs.normal);
          gl.vertexAttribPointer(this.attribs.normal, 3, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 12);
        }
        if (this.attribs.color >= 0) {
          gl.enableVertexAttribArray(this.attribs.color);
          gl.vertexAttribPointer(this.attribs.color, 3, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 24);
        }
        if (this.attribs.mat >= 0) {
          gl.enableVertexAttribArray(this.attribs.mat);
          gl.vertexAttribPointer(this.attribs.mat, 1, gl.FLOAT, false, HERITAGE_VERTEX_STRIDE, 36);
        }
      }

      gl.drawArrays(gl.TRIANGLES, 0, entry.vertexCount);

      if (sp.hasAnimatedWater && zoom >= 14.5) {
        needsAnimRepaint = true;
      }
    }

    if (gl2) gl2.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.useProgram(null);

    if (needsAnimRepaint) {
      map.triggerRepaint();
    }
  }
}
