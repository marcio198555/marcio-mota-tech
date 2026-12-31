// 5.0: plants of real leaves for the lands of the races: crowns, boughs and fronds whose leaves are pictures from a sheet
// (tools/lands/leaves.py: light on the leaf, which way it faces, what it covers), and the grass with its flowers that grows
// wherever a land says so. Wind runs over the land in gusts. Soft edges come from the coverage of the pixels (4 samples).

import type { V3 } from './toy3d';

/** A sheet of pictures as a land names it: size, and every picture: x, y, w, h, what its cover is multiplied by in the smaller sizes. */
export interface SheetInfo {
  name: string;
  w: number;
  h: number;
  cells: number[][];
}

/** The gusts: a cloud of unrest that the wind carries over the land. Gives 0 (still) to 1. */
export const GUST = `
uniform sampler2D uGust;
uniform vec4 uWind;       // where it blows to (x, z), strength, time
float gustAt(vec2 at) {
  float a = textureLod(uGust, at * 0.0115 - uWind.xy * uWind.w * 0.052, 0.0).w, b = textureLod(uGust, at * 0.031 - uWind.xy * uWind.w * 0.11 + 0.37, 0.0).y;
  return smoothstep(0.40, 0.68, a) * (0.62 + 0.76 * b);
}
`;

export const leafVert = (head: string): string => `${head}
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aDir;    // which way it looks, which way its picture is up (both folded)
layout(location=2) in vec4 aCol;    // colour (root), how loose it hangs
layout(location=3) in vec4 aWave;   // light of a sun from any side: five waves
layout(location=4) in float aWave5;
layout(location=5) in vec4 aSky;    // sky, high sky, floor, how much light it lets through
layout(location=6) in vec4 iAt;     // place, size
layout(location=7) in vec4 iTurn;   // turn (halves of a circle), lean, phase
layout(location=8) in vec4 iSee;    // sun (foot, head), sky (foot, head)
layout(location=9) in vec4 iMore;   // shade of its colour, strength of the wind, light from around, how much of it is there
layout(location=10) in vec2 aUv;    // place in the sheet; x: from 0.5 on it is a blossom
uniform vec4 uLo;
uniform vec2 uBand;
uniform float uYaw;
uniform float uStiff;     // how little the whole plant gives way
uniform vec3 uSunC;
uniform vec3 uTop;
uniform vec3 uLow;
${GUST}
out highp vec3 vP;
out vec2 vUv;
out vec4 vC;
out vec3 vN;
out vec3 vT;
out vec4 vL;              // sun, through, how much of it is there, blossom
out vec3 vE;
void main() {
  vec3 q = uLo.xyz + aPos * uLo.w, n = unoct(aDir.xy), u = unoct(aDir.zw), at = iAt.xyz;
  float h = clamp(q.y * 0.5 + 0.5, 0.0, 1.0), yaw = iTurn.x * 3.14159265, size = iAt.w, ph = iTurn.w * 6.2831853, t = uWind.w, up = q.y + 1.0;
  float c = cos(yaw), s = sin(yaw);
  q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s);
  n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  u.xz = vec2(u.x * c + u.z * s, u.z * c - u.x * s);
  q.xz += iTurn.yz * up;
  // the whole plant bends before a gust and swings back, its boughs follow later, every leaf trembles for itself
  float g = gustAt(at.xz + q.xz * size), k = uWind.z * iMore.y, loose = aCol.a;
  float bend = (0.16 + 0.84 * g + 0.16 * sin(t * 1.45 + ph) * (0.35 + g)) * k * uStiff * up * up;
  q.xz += uWind.xy * bend;
  q.y -= bend * bend * 0.35;
  float e = dot(q, vec3(3.1, 2.3, 2.7)) + ph;
  q += (n * sin(t * 4.3 + e * 1.9) + vec3(uWind.x, 0.35, uWind.y) * sin(t * 2.6 + e)) * loose * k * (0.006 + 0.026 * g);
  vP = at + q * size;
  vec3 alb = aCol.rgb * aCol.rgb * (0.5 + iMore.x);
  float a = uYaw - yaw, ca = cos(a), sa = sin(a);
  float sun = max(uBand.x * aWave.x + uBand.y * (aWave.y * ca + aWave.z * sa + aWave.w * (ca * ca - sa * sa) + aWave5 * 2.0 * sa * ca), 0.0) * 1.25 * mix(iSee.x, iSee.y, h);
  float sky = 1.25 * mix(iSee.z, iSee.w, h), hid = 1.0 - aSky.x;
  vE = (uLow * (aSky.x - aSky.y) + uTop * aSky.y) * sky + 2.0 * iMore.z * iMore.z * hid;
  vC = vec4(alb, step(0.5, aUv.x));
  vL = vec4(sun, aSky.w, iMore.w, 0.0);
  vN = n;
  vT = u;
  vUv = vec2(fract(aUv.x * 2.0), aUv.y);
  put(vP);
}`;

/** What is covered, with an edge one pixel wide whatever its size; and how a plant comes and goes: in dots that no eye finds. */
export const EDGE = `
uniform sampler2D uLeaf;
uniform float uSoft;      // 1: the coverage of the pixel makes the edge, 0: there are no samples
float edge(float a) {
  return clamp((a - 0.5) / max(fwidth(a), 0.002) + 0.5, 0.0, 1.0);
}
float dots() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }
`;

export const leafFrag = (common: string): string => `#version 300 es
precision highp float;
in highp vec3 vP;
in vec2 vUv;
in vec4 vC;
in vec3 vN;
in vec3 vT;
in vec4 vL;
in vec3 vE;
uniform vec3 uSunC;
uniform vec3 uStem;       // the green between the blossoms
out vec4 o;
${common}
${EDGE}
void main() {
  vec4 t = texture(uLeaf, vUv, -0.4);
  float a = edge(t.a), here = vL.z, dot_ = here > 0.998 ? 0.0 : dots();
  if (a < (uSoft > 0.5 ? 0.08 : 0.5) || (here < 0.502 ? dot_ > here * 2.0 : dot_ < 2.0 - 2.0 * here && here < 0.998)) discard;
  highp vec3 way = vP - uEye;
  float d = length(way), s = t.r, flower = step(0.5, vC.a);
  vec3 V = -way / d, N = normalize(vN), T = normalize(vT - N * dot(vT, N)), R = cross(T, N);
  vec2 e = (t.gb * 2.0 - 1.0) * (1.0 - flower);
  vec3 n = normalize(N + (R * e.x + T * e.y) * 1.15);
  // leaf by leaf: those that face the sun are bright, the others let some of it through
  float nl = dot(n, uSunTo), lit = 0.40 + 1.10 * pow(clamp(nl * 0.55 + 0.5, 0.0, 1.0), 1.7);
  vec3 alb = vC.rgb * (0.26 + 1.72 * s) * mix(vec3(0.84, 0.97, 1.14), vec3(1.05, 1.00, 0.88), smoothstep(0.12, 0.72, s));
  if (flower > 0.5) {
    vec3 green = uStem * (0.30 + 1.6 * s);
    alb = mix(green, vC.rgb * (0.38 + 1.35 * s), t.g);
    vec3 heart = vC.r > 0.6 && vC.b < 0.06 && vC.g > 0.25 ? vec3(0.155, 0.065, 0.022) : vec3(1.0, 0.56, 0.05); // (a sunflower's is dark)
    alb = mix(alb, heart * (0.30 + 1.3 * s), t.b * t.g);
  }
  float towards = max(dot(-V, uSunTo), 0.0), thin = vL.y * vL.x * (0.20 + 1.5 * towards * towards * towards) * (0.35 + 1.1 * s);
  // (light that the leaves throw to each other: the inside of a crown glows green instead of turning black)
  vec3 c = alb * (uSunC * (vL.x * lit + vec3(0.070, 0.100, 0.030) * (0.35 + 0.65 * vL.y)) + vE * 1.12) + vC.rgb * vec3(1.14, 1.10, 0.46) * uSunC * thin * 0.50;
  c += uSunC * vL.x * 0.045 * pow(max(dot(reflect(-V, n), uSunTo), 0.0), 7.0) * (0.4 + s);
  c += vE * vC.rgb * 0.35 * pow(1.0 - abs(dot(N, V)), 3.0);
  c = tone(haze(c, way));
  o = vec4(c + dith(), uSoft > 0.5 ? a : 1.0);
}`;

/** The sheet: the file has the light and the directions above, what is covered below. Both together, with smaller sizes in which thin leaves stay. */
const FUSE_VERT = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
const FUSE_FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uSrc;
uniform ivec2 uHow;       // lines of one half (0: a smaller size of what is there), size that is read
uniform float uMore;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  if (uHow.x > 0) { o = vec4(texelFetch(uSrc, p, 0).rgb, texelFetch(uSrc, p + ivec2(0, uHow.x), 0).r); return; }
  p *= 2;
  vec4 a = texelFetch(uSrc, p, uHow.y), b = texelFetch(uSrc, p + ivec2(1, 0), uHow.y), c = texelFetch(uSrc, p + ivec2(0, 1), uHow.y), d = texelFetch(uSrc, p + ivec2(1, 1), uHow.y);
  float w = a.a + b.a + c.a + d.a;
  vec3 m = w > 0.01 ? (a.rgb * a.a + b.rgb * b.a + c.rgb * c.a + d.rgb * d.a) / w : (a.rgb + b.rgb + c.rgb + d.rgb) * 0.25;
  o = vec4(m, min(1.0, w * 0.25 * uMore));
}`;

type Make = (name: string, vert: string, frag: string) => { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

/** The same sheet at half its size (for a phone with little memory: `picture(url, true)` in course-data.ts). */
export function halved(s: SheetInfo): SheetInfo {
  return { ...s, w: s.w >> 1, h: s.h >> 1, cells: s.cells.map(([x, y, w, h, ...more]) => [x >> 1, y >> 1, w >> 1, h >> 1, ...more.slice(1)]) };
}

export function fuse(gl: WebGL2RenderingContext, make: Make, src: TexImageSource, info: SheetInfo): WebGLTexture {
  const { w, h, cells } = info;
  const sizes = 1 + Math.max(...cells.map((c) => c.length - 4));
  const raw = gl.createTexture() as WebGLTexture;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, raw);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const out = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, out);
  gl.texStorage2D(gl.TEXTURE_2D, sizes, gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const q = make('fuse', FUSE_VERT, FUSE_FRAG);
  const fb = gl.createFramebuffer();
  const none = gl.createVertexArray();
  gl.useProgram(q.p);
  gl.bindVertexArray(none);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.disable(gl.CULL_FACE);
  gl.uniform1i(q.u.uSrc, 0);
  gl.enable(gl.SCISSOR_TEST);
  for (let k = 0; k < sizes; k++) {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, k);
    gl.viewport(0, 0, w >> k, h >> k);
    gl.scissor(0, 0, w >> k, h >> k);
    if (!k) {
      gl.bindTexture(gl.TEXTURE_2D, raw);
      gl.uniform2i(q.u.uHow, h, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      continue;
    }
    gl.bindTexture(gl.TEXTURE_2D, out);
    // it reads the size before while it writes this one
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, k - 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, k - 1);
    gl.uniform2i(q.u.uHow, 0, 0);
    gl.uniform1f(q.u.uMore, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (const c of cells) {
      const [x0, y0, x1, y1] = [(c[0] - 4) >> k, (c[1] - 4) >> k, (c[0] + c[2] + 4) >> k, (c[1] + c[3] + 4) >> k];
      gl.scissor(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
      gl.uniform1f(q.u.uMore, c[3 + k] ?? 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  gl.disable(gl.SCISSOR_TEST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, sizes - 1);
  const fine = gl.getExtension('EXT_texture_filter_anisotropic');
  if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  gl.deleteVertexArray(none);
  gl.deleteTexture(raw);
  return out;
}

// ---- grass and flowers ---------------------------------------------------------------------------------------------------------

/** Where it is green: a map over the whole land (tools/lands/circuit.py, `Course.green`). */
export interface GreenInfo {
  sheet: SheetInfo;
  /** Points of the map (across, down); heights: lowest, how much from there to the highest. */
  map: [number, number];
  rise: [number, number];
  /** Pictures of grass: place in the sheet (u0, v0, u1, v1), width and height of one that is 1 large; short ones first. */
  grass: number[][];
  /** Flowers: the same, then their colour (root of it, 0 to 1). The map says which of them grow where. */
  flowers: number[][];
  /** Tufts on a square unit where it is all green; how large they are. */
  many: number;
  size: number;
}

const TURF = 12;
const SIDE = 8;
/** So far away the last blade grows. */
export const TURF_REACH = 46;

export const turfVert = (head: string): string => `${head}
layout(location=0) in vec2 aAt;     // -1 to 1 across, 0 to 1 up
layout(location=1) in vec4 iPos;    // place in the box (x, y, z), picture and rank (each 8 bits)
layout(location=2) in vec4 iHow;    // size, turn, shade of its colour, phase
uniform vec4 uBox;
uniform vec4 uRise;       // lowest, how much from there; how far away the last one stands; how large
uniform vec3 uEye;
uniform vec4 uKind[16];   // place in the sheet
uniform vec4 uDress[16];  // width, height; blossom: its colour packed into two numbers (z = red + 256 green, w = blue); below 0: grass
uniform sampler2D uPic;
uniform sampler2D uMask;
uniform vec3 uSunC;
uniform vec3 uSunTo;
uniform vec3 uTop;
uniform vec3 uLow;
uniform float uMuch;      // a slow phone gets less of it
${GUST}
out highp vec3 vP;
out vec2 vUv;
out vec3 vRoot;
out vec3 vTip;
out vec4 vPet;            // colour of a blossom, how much it is one
out vec4 vG;              // height on the blade, share of the sun, towards the sun, 0
out vec3 vE;
void main() {
  vec3 at = vec3(uBox.x + iPos.x * (uBox.z - uBox.x), uRise.x + iPos.y * uRise.y, uBox.y + iPos.z * (uBox.w - uBox.y));
  float w16 = floor(iPos.w * 65535.0 + 0.5), kind = floor(w16 / 256.0), rank = (w16 - kind * 256.0) / 255.0;
  int k = int(kind);
  vec4 D = uDress[k], K = uKind[k];
  highp vec3 way = at - uEye;
  float d = length(way), far = d / uRise.z;
  // fewer and wider ones far away; each of them comes up out of the ground when its turn has come
  float keep = clamp(1.0 / (0.55 + 14.0 * far * far) - 0.055, 0.0, 1.0) * uMuch, grow = smoothstep(0.0, 0.10, keep - rank) * smoothstep(0.5, 1.5, d);
  float size = (0.55 + 0.9 * iHow.x) * uRise.w * grow, wide = D.x * mix(1.0, 1.75, smoothstep(0.12, 0.75, far)), high = D.y;
  vec2 to = normalize(way.xz + 1e-4);
  float a = (iHow.y - 0.5) * 1.7, c = cos(a), s = sin(a);
  vec2 r = vec2(-to.y, to.x);
  r = vec2(r.x * c - r.y * s, r.x * s + r.y * c);
  float g = gustAt(at.xz), y = aAt.y, ph = iHow.w * 6.2831853, t = uWind.w;
  vec3 q = vec3(r.x * aAt.x * 0.5 * wide, y * high, r.y * aAt.x * 0.5 * wide) * size;
  float bend = (0.08 + 0.42 * g + (0.04 + 0.09 * g) * sin(t * 3.1 + ph + at.x * 1.3)) * uWind.z * y * y * high * size;
  q.xz += uWind.xy * bend + vec2(sin(ph * 7.0), cos(ph * 5.0)) * 0.10 * y * high * size;
  q.y -= bend * 0.38;
  vP = at + q - vec3(0.0, 0.035, 0.0);
  highp vec2 m = (at.xz - uBox.xy) / (uBox.zw - uBox.xy);
  vec3 ground = textureLod(uPic, m, 1.0).rgb, mask = textureLod(uMask, m, 0.0).rgb;
  ground *= ground * 2.0;
  float shade = iHow.z - 0.5;
  vec3 hue = vec3(1.0 + 0.55 * shade, 1.0 + 0.10 * shade, 1.0 - 0.9 * shade);
  vRoot = ground * 0.62;
  vTip = ground * hue * 1.55 + vec3(0.010, 0.012, 0.0) * mask.r;
  float flower = step(0.0, D.z), gr = floor(D.z / 256.0);
  vPet = vec4((D.z - gr * 256.0) / 255.0, gr / 255.0, D.w / 255.0, flower);
  vPet.rgb *= vPet.rgb * (1.0 + 0.5 * shade);
  vG = vec4(y, mask.r, max(dot(normalize(way), uSunTo), 0.0), 0.0);
  vE = uSunC * mask.r * (0.35 + 0.55 * uSunTo.y) + (uLow + uTop) * 0.42;
  vUv = vec2(mix(K.x, K.z, aAt.x * 0.5 + 0.5), mix(K.w, K.y, y));
  put(vP);
}`;

export const turfFrag = (common: string): string => `#version 300 es
precision highp float;
in highp vec3 vP;
in vec2 vUv;
in vec3 vRoot;
in vec3 vTip;
in vec4 vPet;
in vec4 vG;
in vec3 vE;
uniform vec3 uSunC;
out vec4 o;
${common}
${EDGE}
void main() {
  vec4 t = texture(uLeaf, vUv, -0.35);
  float a = edge(t.a);
  if (a < (uSoft > 0.5 ? 0.08 : 0.5)) discard;
  float s = t.r, y = vG.x, up = smoothstep(0.0, 0.85, y);
  vec3 c = mix(vRoot, vTip, up) * mix(0.72 + 0.55 * s, 0.34 + 1.55 * s, up);
  c += vTip * vec3(1.25, 1.12, 0.35) * vG.y * vG.z * vG.z * vG.z * up * (0.3 + 1.2 * s) * 0.85; // the sun behind the blades
  if (vPet.a > 0.5) {
    vec3 p = vPet.rgb * (0.42 + 1.05 * s) * vE;
    p = mix(p, vec3(1.0, 0.55, 0.04) * (0.4 + 1.0 * s) * vE, t.b);
    c = mix(c * 1.15, p, t.g);
  }
  highp vec3 way = vP - uEye;
  c = tone(haze(c, way));
  o = vec4(c + dith(), uSoft > 0.5 ? a : 1.0);
}`;

/** A square of the land, `side` wide: its middle, its lowest and highest ground, its tufts (those that stay longest first; none before somebody comes near). */
interface Patch {
  cx: number;
  cz: number;
  x: number;
  z: number;
  lo: number;
  hi: number;
  n: number;
  data: Uint32Array | null;
}

/** The grass of a land: every tuft has its place for good; only those near the eye are drawn. */
export class Turf {
  private patches: Patch[] = [];
  private staging = new Uint32Array(0);
  private vao: WebGLVertexArrayObject | null = null;
  private buf: WebGLBuffer | null = null;
  shown = 0;

  constructor(
    readonly info: GreenInfo,
    private readonly box: readonly number[],
    private readonly map: Uint8Array,
    private readonly rise: Uint16Array,
    /** Width of a square (a small world has smaller ones). */
    private readonly side = SIDE,
    /** So many tufts at most in one picture. */
    private readonly room = 9000,
  ) {}

  /** Height of the ground. */
  height(x: number, z: number): number {
    const [W, H] = this.info.map;
    const [x0, z0, x1, z1] = this.box;
    const u = Math.max(0, Math.min(W - 1.001, ((x - x0) / (x1 - x0)) * (W - 1)));
    const v = Math.max(0, Math.min(H - 1.001, ((z - z0) / (z1 - z0)) * (H - 1)));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const R = this.rise;
    const o = i + W * j;
    return this.info.rise[0] + (((R[o] * (1 - a) + R[o + 1] * a) * (1 - b) + (R[o + W] * (1 - a) + R[o + W + 1] * a) * b) / 65535) * this.info.rise[1];
  }

  /** Divides the land into squares; what grows on them is sown when somebody comes near. */
  private lay(): void {
    const { side } = this;
    const [x0, z0, x1, z1] = this.box;
    for (let cz = 0; cz < Math.ceil((z1 - z0) / side); cz++) for (let cx = 0; cx < Math.ceil((x1 - x0) / side); cx++) {
      const [x, z] = [x0 + (cx + 0.5) * side, z0 + (cz + 0.5) * side];
      let [lo, hi] = [1e9, -1e9];
      for (let k = 0; k < 25; k++) {
        const y = this.height(x + ((k % 5) / 4 - 0.5) * side, z + (Math.floor(k / 5) / 4 - 0.5) * side);
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      this.patches.push({ cx, cz, x, z, lo, hi, n: 0, data: null });
    }
  }

  /** Sows one square (once): the same grass at the same places every time. */
  private sow(c: Patch): void {
    const { info, box, map, side } = this;
    const [x0, z0, x1, z1] = box;
    const [W, H] = info.map;
    const per = Math.round(side * Math.sqrt(info.many));
    const g = side / per;
    let seed = 1 + ((c.cx * 7919 + c.cz * 104729) % 2147480000);
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const u16 = (v: number) => Math.max(0, Math.min(65535, Math.round(v * 65535)));
    const [grass, flowers] = [info.grass.length, info.flowers.length];
    const raw = new Uint32Array(per * per * 3);
    const ranks = new Uint8Array(per * per);
    const from = new Uint32Array(257);
    let n = 0;
    for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) {
      const x = x0 + c.cx * side + (i + rnd()) * g;
      const z = z0 + c.cz * side + (j + rnd()) * g;
      const [p, q, r, s, t] = [rnd(), rnd(), rnd(), rnd(), rnd()];
      if (x >= x1 || z >= z1) continue;
      const o = (Math.round(((x - x0) / (x1 - x0)) * (W - 1)) + W * Math.round(((z - z0) / (z1 - z0)) * (H - 1))) * 4;
      if (p * 255 >= map[o]) continue;
      const tall = map[o + 1] / 255;
      const bloom = flowers > 0 && q * 255 < map[o + 2];
      // which flower: the map says it, a few strangers among them
      const which = bloom ? grass + ((Math.floor((map[o + 3] / 256) * flowers) + (r > 0.86 ? 1 + Math.floor(s * 3) : 0)) % flowers) : Math.min(grass - 1, Math.floor((tall * 0.75 + r * 0.42) * grass));
      const size = Math.max(0, Math.min(1, (bloom ? 0.30 + 0.45 * tall : 0.62 * tall) + 0.36 * t));
      // the rank: flowers stay longer than grass
      const rank = Math.min(255, Math.floor((bloom ? s * 0.55 : s) * 255));
      raw[n * 3] = (u16((x - x0) / (x1 - x0)) | (u16((this.height(x, z) - info.rise[0]) / info.rise[1]) << 16)) >>> 0;
      raw[n * 3 + 1] = (u16((z - z0) / (z1 - z0)) | (((which << 8) | rank) << 16)) >>> 0;
      raw[n * 3 + 2] = (Math.round(size * 255) | (Math.round(rnd() * 255) << 8) | (Math.round(rnd() * 255) << 16) | (Math.round(rnd() * 255) << 24)) >>> 0;
      ranks[n++] = rank;
      from[rank + 1]++;
    }
    // in the order of their ranks
    for (let k = 0; k < 256; k++) from[k + 1] += from[k];
    c.data = new Uint32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const o = from[ranks[k]]++ * 3;
      c.data[o] = raw[k * 3];
      c.data[o + 1] = raw[k * 3 + 1];
      c.data[o + 2] = raw[k * 3 + 2];
    }
    c.n = n;
  }

  build(gl: WebGL2RenderingContext, keep: (b: WebGLBuffer) => void): void {
    if (!this.patches.length) this.lay();
    this.staging = new Uint32Array(this.room * 3);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const b = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, 0.42, 1, 0.42, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.room * TURF, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.UNSIGNED_SHORT, true, TURF, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, TURF, 8);
    gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
    keep(b);
    keep(this.buf);
  }

  /** The numbers that do not change from picture to picture. */
  dress(gl: WebGL2RenderingContext, u: Record<string, WebGLUniformLocation | null>): void {
    const { grass, flowers } = this.info;
    const all = [...grass.map((g) => ({ g, c: null as number[] | null })), ...flowers.map((g) => ({ g, c: g.slice(6, 9) }))].slice(0, 16);
    gl.uniform4fv(u.uKind, all.flatMap(({ g }) => g.slice(0, 4)));
    gl.uniform4fv(u.uDress, all.flatMap(({ g, c }) => [g[4], g[5], c ? Math.round(c[0] * 255) + 256 * Math.round(c[1] * 255) : -1, c ? Math.round(c[2] * 255) : 0]));
  }

  /** Draws what is seen. `much`: 1 all of it, less for a slow phone. */
  draw(gl: WebGL2RenderingContext, eye: V3, sees: (x: number, y: number, z: number, r: number) => boolean, much: number, reach: number): { triangles: number; copies: number } {
    const { patches, staging } = this;
    const near: { c: Patch; d: number }[] = [];
    const R = this.side * 0.7072;
    for (const c of patches) {
      if (c.data && !c.n) continue;
      const y = Math.max(c.lo, Math.min(c.hi, eye[1]));
      const d = Math.max(0, Math.hypot(c.x - eye[0], y - eye[1], c.z - eye[2]) - R);
      if (d > reach || !sees(c.x, (c.lo + c.hi) / 2, c.z, R + (c.hi - c.lo) / 2 + 0.5)) continue;
      near.push({ c, d });
    }
    // the nearest first: they hide the others, and when there is no more room the last ones stay away
    near.sort((a, b) => a.d - b.d);
    let n = 0;
    let late = 0;
    for (const { c, d } of near) {
      if (!c.data) {
        // (far away nothing of it is seen yet: a few squares in every picture are enough)
        if (d > reach * 0.55 && late >= 3) continue;
        this.sow(c);
        late++;
      }
      const f = d / reach;
      const keep = Math.max(0, Math.min(1, 1 / (0.55 + 14 * f * f) - 0.055)) * much;
      // the first of the square have the lowest ranks
      const m = Math.min(this.room - n, Math.ceil(c.n * Math.min(1, keep * 1.06)));
      if (m <= 0 || !c.data) continue;
      staging.set(c.data.subarray(0, m * 3), n * 3);
      n += m;
    }
    this.shown = n;
    if (!n) return { triangles: 0, copies: 0 };
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, staging, 0, n * 3);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 6, n);
    return { triangles: n * 4, copies: n };
  }
}
