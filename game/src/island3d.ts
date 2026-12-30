// 5.0: the island of the toys on the graphics chip: the land of land3d.ts seen from every side, and what only an island has:
// the sea with its foam, the pond, soft shadows, the light of the lighthouse, and the toys that live there as light copies
// (assets/lands/folk.bin, made by tools/lands/folk.py). Who stands where and what they do: island-life.ts.

import { SKY_VERT, airOf, clear, heaps, skyFrag } from './island-sky';
import { COPY, SHARED, fetchLand, unpackLand } from './land-data';
import type { LandData, LandInfo, PartInfo } from './land-data';
import { Land3D } from './land3d';
import type { Drawn, Uniforms } from './land3d';
import { lin, places, program } from './toy3d';
import type { Look, V3 } from './toy3d';

const DEPTH = `
uniform vec4 uDepth;
void deep() {
  if (gl_Position.w > uDepth.x) gl_Position.z = gl_Position.w - uDepth.y;
}`;

const SEA_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;  // place (x, z), distance from the shore
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uSea;                // level, height of the waves, time, 1 = the pond
out vec3 vP;
out float vS;
uniform mat4 uSunView;
out highp vec3 vL;
${DEPTH}
void main() {
  float s = aPos.z, t = uSea.z, a = uSea.y * smoothstep(0.1, 4.0, s);
  vec2 q = aPos.xy;
  float y = uSea.x + a * (sin(dot(q, vec2(0.62, 0.41)) + t * 0.9) + 0.6 * sin(dot(q, vec2(-0.35, 0.83)) + t * 1.23)) + 0.014 * (1.0 - uSea.w) * sin(t * 0.8);
  vP = vec3(q.x, y, q.y);
  vS = s;
  vL = (uSunView * vec4(vP, 1.0)).xyz * 0.5 + 0.5;
  gl_Position = uView * vec4(vP, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  deep();
}`;

/** The tone curve of the lands and toys. */
const TONE = `
vec3 tone(vec3 c) {
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float p = max(c.r, max(c.g, c.b));
  if (p > 0.76) {
    float q = 1.0 - 0.0576 / (p - 0.52);
    c = mix(c * (q / p), vec3(q), 1.0 - 1.0 / (0.15 * (p - q) + 1.0));
  }
  vec3 a = sqrt(max(c, 0.0)), b = sqrt(a);
  return 0.585122 * a + 0.783140 * b - 0.368263 * sqrt(b);
}`;

const SEA_FRAG = `#version 300 es
precision highp float;
in vec3 vP;
in float vS;
in highp vec3 vL;
uniform highp sampler2DShadow uShade;
uniform vec4 uCast;
uniform sampler2D uGrain;
uniform vec3 uEye;
uniform vec3 uTo;        // to the sun or the moon in the picture
uniform vec3 uBall;      // their light on the water
uniform vec3 uTone[3];   // shallow, middle, deep
uniform vec3 uFoam;
uniform vec3 uSky[3];    // at the horizon, higher, above
uniform vec3 uFog;
uniform vec2 uHaze;
uniform vec4 uSea;
uniform float uFaint;
out vec4 o;
${TONE}
void main() {
  vec3 E = uEye - vP;
  float far = length(E), t = uSea.z, pond = uSea.w;
  E /= far;
  vec2 q = vP.xz * (1.0 + pond * 0.8);
  vec4 g1 = texture(uGrain, q * 0.075 + t * vec2(0.0045, 0.0070)), g2 = texture(uGrain, q * 0.170 + t * vec2(-0.0110, 0.0060));
  vec2 slope = (g1.xz + g2.xz - 1.0) * mix(0.92, 0.55, pond) / (1.0 + 0.010 * far);
  float w = g1.w + g2.w - 1.0;
  vec3 n = normalize(vec3(slope.x, 1.0, slope.y));
  float s = vS;
  vec3 c = mix(uTone[0], uTone[1], smoothstep(0.1, 2.8, s));
  c = mix(c, uTone[2], smoothstep(2.6, 9.5, s + 1.6 * w) * (1.0 - pond));
  // light that dances on the ground of the shallow water
  float net = 1.0 - abs(texture(uGrain, q * 0.21 + slope * 0.35 + t * 0.006).w - 0.5) * 9.0;
  c += uFoam * 0.22 * max(net, 0.0) * smoothstep(3.6, 0.4, s);
  c *= 1.0 + 0.55 * w + 0.5 * slope.x;
  vec3 R = reflect(-E, n);
  R.y = abs(R.y);
  vec3 sky = mix(mix(uSky[0], uSky[1], smoothstep(0.03, 0.34, R.y)), uSky[2], smoothstep(0.34, 0.9, R.y));
  float f = 1.0 - max(dot(n, E), 0.0);
  f *= f * f * f * f;
  float cover = mix(0.42, 0.95, smoothstep(0.0, mix(2.4, 0.9, pond), s));
  float mirror = 0.02 + 0.80 * f;
  // the shadow of what stands over the water: soft, and moved about by the waves
  float lit = 1.0;
  vec2 e2 = abs(vL.xy - 0.5);
  if (uCast.a > 0.0 && max(e2.x, e2.y) < 0.49 && vL.z < 0.999) {
    vec2 r = slope * 0.0035, k = vec2(0.0022, 0.0009);
    lit = 0.25 * (texture(uShade, vec3(vL.xy + r + k, vL.z)) + texture(uShade, vec3(vL.xy + r - k, vL.z)) + texture(uShade, vec3(vL.xy + r + k.yx * vec2(-1.0, 1.0), vL.z)) + texture(uShade, vec3(vL.xy + r - k.yx * vec2(-1.0, 1.0), vL.z)));
    c *= mix(vec3(1.0), uCast.rgb * 1.12, (1.0 - lit) * 0.85 * uCast.a);
  }
  c = mix(c, sky, mirror);
  float d = max(dot(R, uTo), 0.0);
  c += uBall * (2.2 * pow(d, 420.0) + 0.15 * pow(d, 30.0)) * lit;
  // foam: a line that breathes at the shore, and waves that run up to it and fade
  float n2 = texture(uGrain, q * 0.33 + t * 0.004).w - 0.5;
  float lap = 0.085 + 0.06 * sin(t * 0.8 + n2 * 9.0);
  float foam = smoothstep(lap + 0.075, lap - 0.02, s + 0.30 * n2);
  float ph = fract(s * 0.40 + t * 0.075 + w * 0.42), line = smoothstep(0.0, 0.035, ph) * smoothstep(0.17, 0.045, ph);
  foam = max(foam, line * smoothstep(2.9, 0.5, s) * smoothstep(-0.10, 0.14, n2 + 0.10 * sin(t * 0.3 + s)) * 0.8) * (1.0 - 0.75 * pond);
  c = mix(c, uFoam, foam);
  cover = max(max(cover, mirror), foam * 0.96) * smoothstep(-0.14, -0.01, s);
  float h = 1.0 - exp(-pow(length(vP.xz) / uHaze.x, uHaze.y));
  c = mix(c, uFog, h * 0.86); // the end of the sea stays a fine line
  cover = mix(cover, 1.0, h);
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4((c + k / 255.0) * cover, cover) * uFaint;
}`;

const SPOT_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
layout(location=1) in vec4 iAt;    // place, strength
layout(location=2) in vec4 iAxes;  // two axes of the oval (x, z), (x, z)
layout(location=3) in vec2 iSlope; // rise of the ground to x and to z
uniform mat4 uView;
uniform vec2 uShift;
out vec2 vQ;
out float vK;
${DEPTH}
void main() {
  vec2 q = aPos.x * iAxes.xy + aPos.y * iAxes.zw;
  vec3 p = vec3(iAt.x + q.x, iAt.y + dot(q, iSlope), iAt.z + q.y);
  vQ = aPos;
  vK = iAt.w;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  deep();
  gl_Position.z -= 0.0011 * gl_Position.w; // a little nearer than the ground
}`;

const SPOT_FRAG = `#version 300 es
precision mediump float;
in vec2 vQ;
in float vK;
uniform vec3 uDark;
uniform float uFaint;
out vec4 o;
void main() {
  float r = 1.0 - min(length(vQ), 1.0);
  o = vec4(1.0 - vK * uFaint * r * r * (3.0 - 2.0 * r) * uDark, 1.0);
}`;

const RING_FRAG = `#version 300 es
precision mediump float;
in vec2 vQ;
in float vK;                       // strength + 10 x phase
uniform vec3 uDark;
uniform float uFaint;
out vec4 o;
void main() {
  float ph = floor(vK / 10.0) * 0.01, k = mod(vK, 10.0), r = length(vQ), a = atan(vQ.y, vQ.x);
  float wob = 0.03 * sin(a * 5.0 + ph * 12.0) + 0.02 * sin(a * 9.0 - ph * 20.0);
  float near = smoothstep(0.10, 0.0, abs(r - 0.46 + wob) ) * 0.9;
  float w = 0.46 + ph * 0.5, far = smoothstep(0.045, 0.0, abs(r - w + wob)) * (1.0 - ph) * 0.8;
  float s = k * max(near, far) * step(r, 1.0) * uFaint;
  o = vec4(uDark * s, s);
}`;

const BEAM_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;   // along the beam (0 to 1), across, brightness
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform vec4 uFrom;                // lamp, length
uniform vec4 uWay;                 // direction, width at its end
out float vB;
${DEPTH}
void main() {
  vec3 p = uFrom.xyz + uWay.xyz * aPos.x * uFrom.w, z = normalize(uEye - p), y = normalize(cross(z, uWay.xyz));
  float face = 1.0 - abs(dot(z, uWay.xyz));
  p += y * aPos.y * (0.10 + aPos.x * uWay.w);
  vB = aPos.z * (1.0 - aPos.x) * (1.0 - aPos.x) * (0.25 + 0.75 * face);
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  deep();
}`;

const BEAM_FRAG = `#version 300 es
precision mediump float;
in float vB;
uniform vec3 uGlow;
out vec4 o;
void main() { o = vec4(uGlow * vB, 0.0); }`;

const SPARK_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
layout(location=1) in vec4 iFrom;  // place, start
layout(location=2) in vec4 iFly;   // speed, size
layout(location=3) in vec4 iLook;  // colour, seed
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform float uNow;
out vec2 vQ;
out vec3 vC;
${DEPTH}
void main() {
  float t = uNow - iFrom.w, life = 1.5 + 0.7 * fract(iLook.w * 7.3);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vQ = aPos;
  vC = vec3(0.0);
  if (t < 0.0 || t > life) return;
  float g = (1.0 - exp(-2.1 * t)) / 2.1;
  vec3 p = iFrom.xyz + iFly.xyz * g;
  p.y -= 0.42 * t * t;
  vec3 z = normalize(uEye - p), x = normalize(vec3(z.z, 0.0, -z.x)), y = cross(z, x);
  float u = t / life, s = iFly.w * (1.0 - 0.55 * u);
  p += (x * aPos.x + y * aPos.y) * s;
  float blink = u > 0.55 ? 0.45 + 0.55 * sin(t * 34.0 + iLook.w * 60.0) : 1.0;
  vC = mix(iLook.rgb, vec3(1.0, 0.92, 0.75), 0.75 * smoothstep(0.22, 0.0, t)) * (1.0 - u * u) * blink;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  deep();
}`;

const SPARK_FRAG = `#version 300 es
precision mediump float;
in vec2 vQ;
in vec3 vC;
uniform float uFaint;
out vec4 o;
void main() {
  float r = max(0.0, 1.0 - length(vQ));
  o = vec4(vC * (r * r * 0.85 + smoothstep(0.62, 0.86, r) * 1.5) * uFaint, 0.0);
}`;

/** Drops of water that fly up and fall back. */
const DROP_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
layout(location=1) in vec4 iFrom;  // place, start
layout(location=2) in vec4 iFly;   // speed, size
layout(location=3) in vec4 iLook;  // colour, seed
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform vec2 uNow;                 // time, level of the water
out vec2 vQ;
out vec3 vC;
${DEPTH}
void main() {
  float t = uNow.x - iFrom.w;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vQ = aPos;
  vC = iLook.rgb;
  if (t < 0.0 || t > 1.6) return;
  vec3 p = iFrom.xyz + iFly.xyz * t;
  p.y -= 5.5 * t * t;
  if (p.y < uNow.y - 0.05) return;
  vec3 v = iFly.xyz - vec3(0.0, 11.0 * t, 0.0);
  vec3 z = normalize(uEye - p), y = normalize(v - z * dot(v, z) + vec3(0.0, 0.001, 0.0)), x = cross(y, z);
  float s = iFly.w * smoothstep(0.0, 0.05, t), l = 1.0 + 0.10 * min(length(v), 6.0);
  p += (x * aPos.x + y * aPos.y * l) * s;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  deep();
}`;

const DROP_FRAG = `#version 300 es
precision mediump float;
in vec2 vQ;
in vec3 vC;
uniform float uFaint;
uniform float uNight;
out vec4 o;
void main() {
  float r = length(vQ), a = smoothstep(1.0, 0.82, r) * uFaint;
  vec3 c = mix(vC, vec3(1.0), 0.55 * smoothstep(0.55, 0.0, length(vQ - vec2(-0.25, 0.32))) + 0.25 * smoothstep(0.55, 1.0, r));
  o = vec4(c * mix(1.0, 0.62, uNight) * a, a);
}`;

/** 5.0: a thing of the games: one of the props of play.bin (its name), or a mesh of its own. */
export interface Thing {
  mesh: Drawn | string;
  x: number;
  y: number;
  z: number;
  size: number;
  yaw: number;
  /** As with a toy: 1 = as it is; bend, roll and nod in radians, around the point under its middle. */
  squash: number;
  bend: number;
  roll: number;
  nod: number;
  light: Float32Array;
  /** 0.5: its own colour; up to 1: half as bright again. */
  lit: number;
  on: boolean;
  /** How far it reaches from its middle (in its own size). */
  reach: number;
  /** It throws no shadow. */
  ghost?: boolean;
}

/** Everything open: sun, moon and sky; a little blue light from the water. */
export const OPEN_AIR = Float32Array.from([1, 1, 1, 0.45, 0.62, 0.66, 0.30, 0.42, 0.62]);

export const thing = (mesh: Drawn | string, size: number, o: Partial<Thing> = {}): Thing => ({ mesh, x: 0, y: 0, z: 0, size, yaw: 0, squash: 1, bend: 0, roll: 0, nod: 0, light: OPEN_AIR, lit: 0.5, on: true, reach: 1.8, ...o });

/** One of the inhabitants, as it is drawn: filled in by island-life.ts for every picture. */
export interface Figure {
  key: string;
  x: number;
  y: number;
  z: number;
  /** Half of its height. */
  size: number;
  /** Turn around the upright axis (radians, 0 = looks at the player). */
  yaw: number;
  /** 1 = as it is; less = flat and wide. */
  squash: number;
  /** Sideways bend of a swimmer, roll and nod (radians). */
  bend: number;
  roll: number;
  nod: number;
  /** Light that gets there: sun by day, moon, sky (0 to 1), from below by day and by night. */
  light: Float32Array;
  /** Its shadow: height above the ground or the water, and how strong (0: none). */
  up: number;
  shade: number;
  slope: [number, number];
  /** 0: not drawn here (it is shown as a living toy), 1: drawn. */
  on: number;
  /** Pixels per half height in the last picture (0: not seen). */
  px: number;
  /** A ring on the ground: 1 = it can stand here, 2 = it cannot. */
  mark?: number;
  /** A game leads it: it is always drawn, also right before the eye. */
  lead?: boolean;
  /** It crouches because it stands in the way (0 to 1: as big as it is). */
  small?: number;
  /** In the water: height of its surface (rings of foam around it), and how wide it is there. */
  wet?: number;
  girth?: number;
}

/** Colours of the water: by day, by night. */
const WATER = {
  tone: [
    ['#8CEBDD', '#33BFDD', '#1A86CC'],
    ['#4E9DB4', '#24619B', '#152F6E'],
  ],
  pond: [
    ['#8FE6D2', '#3FB9CE', '#3FB9CE'],
    ['#4C93A6', '#24608F', '#24608F'],
  ],
  foam: ['#FFFFFF', '#A9C4E6'],
  dark: ['#7A6A3E', '#55503A'],
};
/** So many shadows or rings at once. */
const OVALS = 320;
/** From this size on (pixels of the screen per half height) the finer copy is drawn. */
const FINE = 46;

interface Folk {
  fine: Drawn;
  plain: Drawn;
}

export class Island3D extends Land3D {
  /** Who is there, and in which picture. */
  figures: Figure[] = [];
  /** 5.0: the things of the games. */
  things: Thing[] = [];
  /** More shadows, ten numbers each: place, strength, two axes (x, z), slopes. */
  shades: number[] = [];
  /** Rings that run over the water: place, how far they are (0 to 1), width. */
  ripples: { x: number; y: number; z: number; u: number; wide: number }[] = [];
  /** Coloured rings on the ground: how far they are (0 to 1), how strong, their width. */
  auras: { x: number; y: number; z: number; wide: number; u: number; k: number; color: number[]; slope: [number, number] }[] = [];
  /** Things that only throw a shadow (the living toy of the player is drawn elsewhere). */
  casters: Thing[] = [];
  /** What the picture of the sun shows: its middle, and how far it reaches. */
  lookAt: [number, number, number, number] = [0, -1, 0, 9];
  /** 0: no real shadows (a phone that cannot follow). */
  shadowy = true;
  private dark: { tex: WebGLTexture; fb: WebGLFramebuffer } | null = null;
  /** Height of the picture in pixels (for the choice of the copies). */
  tall = 800;
  /** Turn of the light of the lighthouse (radians); it shines by night. */
  beam = 0;
  /** 0 to 1: the water stands still (calm mode). */
  still = 0;
  /** Numbers for tests. */
  readonly folkStats = { triangles: 0, shown: 0 };
  private sea: { p: WebGLProgram; u: Uniforms } | null = null;
  private air: { p: WebGLProgram; u: Uniforms } | null = null;
  private colors: [number[], number[]] | null = null;
  private spot: { p: WebGLProgram; u: Uniforms } | null = null;
  private ring: { p: WebGLProgram; u: Uniforms } | null = null;
  private ray: { p: WebGLProgram; u: Uniforms } | null = null;
  private spark: { p: WebGLProgram; u: Uniforms } | null = null;
  private flying: { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; n: number } | null = null;
  private sparks: Float32Array | null = null;
  private water: { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; count: number; pond: boolean }[] = [];
  private spots: { vao: WebGLVertexArrayObject; quad: WebGLBuffer; list: WebGLBuffer; data: Float32Array } | null = null;
  private rays: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; count: number } | null = null;
  private readonly folk = new Map<string, Folk>();
  private packs: ArrayBuffer | null = null;
  private readonly props = new Map<string, Folk>();
  private propPack: ArrayBuffer | null = null;
  private drop3: { p: WebGLProgram; u: Uniforms } | null = null;
  private wetVao: { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; n: number } | null = null;
  private drops: Float32Array | null = null;

  /** The island and its inhabitants; `season`: which island. False: it cannot be shown. */
  async open(season = 'island'): Promise<boolean> {
    const [ok, people] = await Promise.all([this.load(season), this.packs ?? fetchLand('folk')]);
    if (!ok) return false;
    this.packs = people;
    if (!this.folk.size) await this.settle(people);
    return this.ready && this.folk.size > 0;
  }

  /** Puts the copies of all toys on the chip. */
  private async settle(packed: ArrayBuffer, to = this.folk): Promise<void> {
    const d = await unpackLand(packed);
    if (this.gl.isContextLost()) return;
    const all = new Map<string, Drawn[]>();
    for (const p of d.parts) {
      const m = this.mesh(p.info, p.vertices as ArrayBuffer, p.indices as Uint16Array, p.copies);
      const list = all.get(p.info.name) ?? [];
      list.push(m);
      all.set(p.info.name, list);
    }
    for (const [key, [fine, plain]] of all) to.set(key, { fine, plain: plain ?? fine });
  }

  /** 5.0: the things of the games (raft, flags, race) come onto the chip. */
  async games(): Promise<boolean> {
    if (this.props.size) return true;
    const pack = (this.propPack ??= await fetchLand('play'));
    if (!this.props.size) await this.settle(pack, this.props);
    return this.props.size > 0;
  }

  /** A mesh of one's own, in the format of the copies (crawl.ts). */
  own(data: ArrayBuffer, index: Uint16Array, lo: readonly number[], size: number): Drawn {
    const at = new ArrayBuffer(COPY);
    return this.mesh({ kind: 'copies', name: 'own', move: 'still', v: data.byteLength / SHARED, t: index.length / 3, n: 1, lo: [...lo], size, band: [1, 1] }, data, index, at);
  }

  /** Its points have moved. */
  moved(d: Drawn, data: ArrayBuffer): void {
    const gl = this.gl;
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, d.bufs[0]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  }

  /** It is not needed any more. */
  away(d: Drawn): void {
    if (!this.freed) this.drop(d);
  }

  has(key: string): boolean {
    return this.folk.has(key);
  }

  /** Lowest point, half width and highest point of a toy (in halves of its height). */
  bounds(key: string): { low: number[]; size: number } | null {
    const f = this.folk.get(key);
    return f ? { low: f.fine.info.lo, size: f.fine.info.size } : null;
  }

  protected override forget(): void {
    super.forget();
    this.sea = this.air = this.spot = this.ring = this.ray = this.spark = null;
    this.flying = null;
    this.water = [];
    this.spots = this.rays = null;
    this.folk.clear();
    this.props.clear();
    this.drop3 = null;
    this.wetVao = null;
    this.dark = null;
    this.things = [];
  }

  override free(): void {
    const gl = this.gl;
    for (const f of [...this.folk.values(), ...this.props.values()]) {
      this.drop(f.fine);
      if (f.plain !== f.fine) this.drop(f.plain);
    }
    for (const w of this.water) {
      gl.deleteVertexArray(w.vao);
      w.bufs.forEach((b) => gl.deleteBuffer(b));
    }
    if (this.dark) {
      gl.deleteTexture(this.dark.tex);
      gl.deleteFramebuffer(this.dark.fb);
    }
    if (this.spots) {
      gl.deleteVertexArray(this.spots.vao);
      gl.deleteBuffer(this.spots.quad);
      gl.deleteBuffer(this.spots.list);
    }
    if (this.rays) {
      gl.deleteVertexArray(this.rays.vao);
      gl.deleteBuffer(this.rays.buf);
    }
    if (this.flying) {
      gl.deleteVertexArray(this.flying.vao);
      this.flying.bufs.forEach((b) => gl.deleteBuffer(b));
    }
    if (this.wetVao) {
      gl.deleteVertexArray(this.wetVao.vao);
      this.wetVao.bufs.forEach((b) => gl.deleteBuffer(b));
    }
    for (const x of [this.sea, this.air, this.spot, this.ring, this.ray, this.spark, this.drop3]) if (x) gl.deleteProgram(x.p);
    super.free();
  }

  // ---- the sky ------------------------------------------------------------------------

  /** The ball of the sky all the way round: its colours come from its own program (island-sky.ts). */
  protected override dome(_info: LandInfo): Drawn {
    const high = [-90, -30, -6, 12, 40, 90];
    const sides = 24;
    const v: number[] = [];
    const t: number[] = [];
    high.forEach((deg, i) => {
      const h = (deg * Math.PI) / 180;
      for (let k = 0; k < sides; k++) {
        const a = (k * 2 * Math.PI) / sides;
        v.push(Math.sin(a) * Math.cos(h) * 30, Math.sin(h) * 30, Math.cos(a) * Math.cos(h) * 30, 0, 0, 0, 0, 0, 0);
        if (!i) continue;
        const k1 = (k + 1) % sides;
        t.push((i - 1) * sides + k, i * sides + k, i * sides + k1, (i - 1) * sides + k, i * sides + k1, (i - 1) * sides + k1);
      }
    });
    return this.painted('sky', v, t);
  }

  protected override heaven(p: Drawn, view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): boolean {
    const { gl, info } = this;
    if (!info) return false;
    if (!this.air) {
      const q = program(gl, SKY_VERT, skyFrag(TONE));
      this.air = { p: q, u: places(gl, q) };
    }
    const u = this.air.u;
    const l = (a: readonly number[], b: readonly number[]): number[] => a.map((v, i) => v + (b[i] - v) * night);
    gl.useProgram(this.air.p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2fv(u.uShift, shift);
    gl.uniform3fv(u.uEye, eye);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.uniform1i(u.uGrain, 0);
    this.colors ??= [airOf(info.day.sky), airOf(info.night.sky)];
    gl.uniform3fv(u.uAir, l(...this.colors));
    gl.uniform3fv(u.uBall, this.axes(info)[0]);
    gl.uniform3fv(u.uHalo, l([1.0, 0.8, 0.46], [0.2, 0.36, 0.62]));
    gl.uniform4f(u.uHigh, this.still ? 0 : time % 3600, 0.55 - 0.3 * night, 1 - 0.25 * night, this.alpha);
    gl.uniform3fv(u.uCloud, l([1.0, 1.0, 1.02], [0.16, 0.21, 0.4]));
    gl.bindVertexArray(p.vao);
    gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, 0);
    this.stats.calls++;
    this.stats.triangles += p.count / 3;
    return true;
  }

  /** The living toy under the open sky: as bright as the copies beside it, and with a shadow side. */
  override look(night: number): Look {
    const q = super.look(night);
    return { ...q, sky: 0.6 + 0.2 * night, lamps: q.lamps.map((x, i) => ({ ...x, watts: x.watts * (i ? 0.75 : 0.86) })) };
  }

  /** The sun is so bright that its middle is nearly white. */
  protected override sunBall(info: LandInfo): Drawn {
    return super.sunBall({ ...info, ball: { ...(info.ball as NonNullable<LandInfo['ball']>), day: '#FFF4C6' } }, 2.6);
  }

  /** Its own air, and more clouds than in its file. */
  protected override *uploads(d: LandData): Generator<() => Drawn> {
    clear(d.info);
    this.colors = null;
    for (const p of d.parts)
      if (p.info.name === 'cloud') {
        p.copies = heaps();
        p.info.n = p.copies.byteLength / COPY;
      }
    yield* super.uploads(d);
  }

  // ---- the water ----------------------------------------------------------------------

  private flood(info: LandInfo): void {
    const gl = this.gl;
    const put = (v: number[], t: number[], pond: boolean) => {
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      const bufs: WebGLBuffer[] = [];
      gl.bindVertexArray(vao);
      this.buffer(gl.ARRAY_BUFFER, new Float32Array(v), bufs);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      this.buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), bufs);
      gl.bindVertexArray(null);
      this.water.push({ vao, bufs, count: t.length, pond });
    };
    const rings = (at: number[], R: number[], list: { r: (R: number) => number; s: (R: number) => number }[], pond: boolean) => {
      const n = R.length;
      const v: number[] = [];
      const t: number[] = [];
      list.forEach((q, i) => {
        for (let k = 0; k < n; k++) {
          const a = -Math.PI + (k * 2 * Math.PI) / n;
          const r = q.r(R[k]);
          v.push(at[0] + r * Math.sin(a), -(at[1] + r * Math.cos(a)), q.s(R[k]));
          if (!i) continue;
          const k1 = (k + 1) % n;
          t.push((i - 1) * n + k, i * n + k, i * n + k1, (i - 1) * n + k, i * n + k1, (i - 1) * n + k1);
        }
      });
      put(v, t, pond);
    };
    const coast = info.coast ?? [];
    if (coast.length) {
      // the outer rings grow round: far away the shape of the island does not matter
      const mean = coast.reduce((a, b) => a + b, 0) / coast.length;
      rings([0, 0], coast, [-0.7, -0.35, -0.12, 0.08, 0.3, 0.6, 1, 1.5, 2.1, 2.9, 4, 5.5, 7.5, 10, 14, 20, 30, 46, 72, 120, 220, 450, 1000].map((o) => ({ r: (R) => R + (mean - R) * Math.min(1, Math.max(0, o - 4) / 30) + o, s: () => o })), false);
    }
    const P = info.pond;
    if (P) rings(P.at, P.r, [0.02, 0.3, 0.55, 0.75, 0.88, 0.97, 1.05, 1.16].map((k) => ({ r: (R) => R * k, s: (R) => R * (1 - k) * 1.7 })), true);
  }

  private pours(view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): void {
    const { gl } = this;
    const info = this.info as LandInfo;
    if (!this.sea) {
      const p = program(gl, SEA_VERT, SEA_FRAG);
      this.sea = { p, u: places(gl, p) };
    }
    if (!this.water.length) this.flood(info);
    const u = this.sea.u;
    gl.useProgram(this.sea.p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2fv(u.uShift, shift);
    gl.uniform4f(u.uDepth, this.depth[0], this.depth[1], 0, 0);
    gl.uniform3fv(u.uEye, eye);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.uniform1i(u.uGrain, 0);
    const l = (a: readonly number[], b: readonly number[]): number[] => a.map((v, i) => v + (b[i] - v) * night);
    const [a, h] = info.body.map((v) => (v * Math.PI) / 180);
    gl.uniform3f(u.uTo, Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
    gl.uniform3fv(u.uBall, l([1.9, 1.7, 1.25], [1.15, 1.2, 1.05]));
    gl.uniform3fv(u.uFoam, l(lin(WATER.foam[0]).map((v) => v * 1.02), lin(WATER.foam[1])));
    const skyAt = (x: number) => {
      const of = (s: number[][]) => {
        let i = 1;
        while (i < s.length - 1 && x > s[i][0]) i++;
        const k = Math.max(0, Math.min(1, (x - s[i - 1][0]) / (s[i][0] - s[i - 1][0])));
        return [1, 2, 3].map((e) => s[i - 1][e] + (s[i][e] - s[i - 1][e]) * k);
      };
      return l(of(info.day.sky), of(info.night.sky));
    };
    gl.uniform3fv(u.uSky, [...skyAt(0.04), ...skyAt(0.3), ...skyAt(0.9)]);
    gl.uniform3fv(u.uFog, l(info.day.fog, info.night.fog));
    gl.uniform2f(u.uHaze, 135, 1.5);
    gl.uniform1f(u.uFaint, this.alpha);
    this.sunFor(u, night);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true); // (the lens asks how far away the water is)
    const t = this.still ? 0 : time % 3600;
    for (const w of this.water) {
      const [day, dark] = w.pond ? WATER.pond : WATER.tone;
      gl.uniform3fv(u.uTone, day.flatMap((c, i) => l(lin(c), lin(dark[i]))));
      gl.uniform4f(u.uSea, w.pond ? (info.pond?.y ?? -1) : (info.level ?? -1), w.pond ? 0.004 : 0.035, t, w.pond ? 1 : 0);
      gl.bindVertexArray(w.vao);
      gl.drawElements(gl.TRIANGLES, w.count, gl.UNSIGNED_SHORT, 0);
      this.stats.calls++;
      this.stats.triangles += w.count / 3;
    }
    gl.depthMask(false);
  }

  // ---- shadows ------------------------------------------------------------------------

  /** A list of flat ovals: place, strength, axes, slope. */
  private ovals(): NonNullable<Island3D['spots']> {
    const { gl } = this;
    if (this.spots) return this.spots;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    const quad = this.buffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), []);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    const data = new Float32Array(10 * OVALS);
    const list = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, list);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([i, n, o]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o);
      gl.vertexAttribDivisor(i, 1);
    });
    gl.bindVertexArray(null);
    return (this.spots = { vao, quad, list, data });
  }

  private stamp(p: { p: WebGLProgram; u: Uniforms }, view: Float32Array, shift: [number, number], color: number[], n: number): void {
    const { gl } = this;
    const S = this.ovals();
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.uView, false, view);
    gl.uniform2fv(p.u.uShift, shift);
    gl.uniform4f(p.u.uDepth, this.depth[0], this.depth[1], 0, 0);
    gl.uniform3fv(p.u.uDark, color);
    gl.uniform1f(p.u.uFaint, this.alpha);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.bindVertexArray(S.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.list);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.data.subarray(0, n * 10));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    this.stats.calls++;
  }

  private shadows(view: Float32Array, shift: [number, number], night: number): void {
    const { gl } = this;
    const info = this.info as LandInfo;
    if (!this.spot) {
      const p = program(gl, SPOT_VERT, SPOT_FRAG);
      this.spot = { p, u: places(gl, p) };
    }
    const S = this.ovals();
    const at = (night > 0.5 ? info.night.yaw : info.day.yaw) * (Math.PI / 180);
    const [sx, sz] = [-Math.sin(at), -Math.cos(at)]; // away from the sun
    let n = 0;
    const put = (x: number, y: number, z: number, k: number, a: number, b: number, slope: readonly number[]) => {
      if (n >= OVALS || k <= 0.01) return;
      S.data.set([x, y, z, k, sx * a, sz * a, -sz * b, sx * b, slope[0], slope[1]], n++ * 10);
    };
    for (const f of this.figures) {
      if (!f.shade || !f.size) continue;
      const far = Math.max(0, f.up);
      const size = f.size * (f.small ?? 1);
      if (size < 0.02) continue;
      const wide = size * (0.92 + 0.5 * far);
      const g = f.y - f.size - f.up;
      const open = (night > 0.5 ? f.light[1] : f.light[0]) * (1 - 1.7 * Math.min(night, 1 - night));
      put(f.x, g, f.z, (0.6 * f.shade) / (1 + 1.1 * far), wide * 0.9, wide * 0.9, f.slope); // right under it
      if (this.casting > 0) continue; // the real shadow is there
      const d = size * 0.75 + f.up * 0.8;
      put(f.x + sx * d, g + sx * d * f.slope[0] + sz * d * f.slope[1], f.z + sz * d, (0.6 * open * f.shade) / (1 + 0.5 * far), wide * 1.28, wide * 0.8, f.slope); // thrown by sun or moon
    }
    for (let i = 0; i + 9 < this.shades.length && n < OVALS; i += 10) S.data.set(this.shades.slice(i, i + 10), n++ * 10); // 5.0
    if (n) {
      gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
      this.stamp(this.spot, view, shift, lin(WATER.dark[night > 0.5 ? 1 : 0]).map((v) => 1 - v * 0.6), n);
    }
  }

  /** Foam around everybody who swims, in rings that run away. */
  private rings(view: Float32Array, shift: [number, number], time: number, night: number): void {
    let n = 0;
    const S = this.ovals();
    for (const f of this.figures) {
      if (f.wet === undefined || f.y - f.size > f.wet || f.y + f.size < f.wet || !f.px) continue;
      const w = (f.girth ?? 0.8) * f.size * 2.1;
      const ph = Math.floor((((time * 0.45 + f.size * 7 + f.x * 0.01) % 1) + 1) % 1 * 100);
      if (n < OVALS) S.data.set([f.x, f.wet + 0.03, f.z, ph * 10 + 0.75, w, 0, 0, w, 0, 0], n++ * 10);
    }
    for (const r of this.ripples) if (n < OVALS && r.u < 1) S.data.set([r.x, r.y + 0.03, r.z, Math.floor(r.u * 99) * 10 + 0.95 * (1 - r.u * r.u), r.wide, 0, 0, r.wide, 0, 0], n++ * 10); // 5.0
    this.circles(view, shift, night > 0.5 ? [0.62, 0.72, 0.88] : [1, 1, 1], n);
  }

  private circles(view: Float32Array, shift: [number, number], color: number[], n: number): void {
    const { gl } = this;
    if (!n) return;
    if (!this.ring) {
      const p = program(gl, SPOT_VERT, RING_FRAG);
      this.ring = { p, u: places(gl, p) };
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.stamp(this.ring, view, shift, color, n);
  }

  /** Where the toy in the finger would stand. */
  private marks(view: Float32Array, shift: [number, number], time: number): void {
    const S = this.ovals();
    for (const f of this.figures) {
      if (!f.mark) continue;
      const w = f.size * 2.3;
      const ph = Math.floor(((time * 0.8) % 1) * 100);
      S.data.set([f.x, f.y - f.size - f.up + 0.03, f.z, ph * 10 + 1, w, 0, 0, w, f.slope[0], f.slope[1]], 0);
      this.circles(view, shift, f.mark === 1 ? [0.45, 1, 0.55] : [1, 0.32, 0.32], 1);
    }
    for (const a of this.auras) { // 5.0
      S.data.set([a.x, a.y, a.z, Math.floor(a.u * 99) * 10 + a.k, a.wide, 0, 0, a.wide, a.slope[0], a.slope[1]], 0);
      this.circles(view, shift, a.color, 1);
    }
  }

  // ---- the lighthouse -----------------------------------------------------------------

  private shines(view: Float32Array, shift: [number, number], eye: V3, night: number): void {
    const { gl } = this;
    const L = this.info?.lighthouse;
    const k = Math.max(0, night - 0.35) / 0.65;
    if (!L || k <= 0) return;
    if (!this.ray) {
      const p = program(gl, BEAM_VERT, BEAM_FRAG);
      this.ray = { p, u: places(gl, p) };
    }
    if (!this.rays) {
      const v: number[] = [];
      const across = [-1, -0.5, 0, 0.5, 1];
      const light = [0, 0.42, 1, 0.42, 0];
      const along = [0, 0.06, 0.15, 0.3, 0.5, 0.75, 1];
      for (let i = 1; i < along.length; i++)
        for (let j = 1; j < across.length; j++) for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j - 1], [i, j], [i - 1, j]]) v.push(along[a], across[b], light[b]);
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      gl.bindVertexArray(vao);
      const buf = this.buffer(gl.ARRAY_BUFFER, new Float32Array(v), []);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      gl.bindVertexArray(null);
      this.rays = { vao, buf, count: v.length / 3 };
    }
    const u = this.ray.u;
    gl.useProgram(this.ray.p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2fv(u.uShift, shift);
    gl.uniform4f(u.uDepth, this.depth[0], this.depth[1], 0, 0);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform4f(u.uFrom, L[0], L[2], -L[1], 21);
    gl.uniform3fv(u.uGlow, [1, 0.88, 0.55].map((v) => v * 0.42 * k * this.alpha));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.bindVertexArray(this.rays.vao);
    for (const a of [this.beam, this.beam + Math.PI]) {
      gl.uniform4f(u.uWay, Math.sin(a) * 0.995, -0.055, Math.cos(a) * 0.995, 2.6);
      gl.drawArrays(gl.TRIANGLES, 0, this.rays.count);
      this.stats.calls++;
    }
  }

  // ---- fireworks ----------------------------------------------------------------------

  /** Sparks in the air: 12 numbers for each (place, start; speed, size; colour, seed). */
  throwSparks(list: Float32Array): void {
    this.sparks = list;
  }

  private fire(view: Float32Array, shift: [number, number], eye: V3, time: number): void {
    const { gl } = this;
    if (this.sparks) {
      if (!this.flying) {
        const vao = gl.createVertexArray() as WebGLVertexArrayObject;
        const bufs: WebGLBuffer[] = [];
        gl.bindVertexArray(vao);
        this.buffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), bufs);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
        const b = gl.createBuffer() as WebGLBuffer;
        bufs.push(b);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        for (let k = 0; k < 3; k++) {
          gl.enableVertexAttribArray(1 + k);
          gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 48, k * 16);
          gl.vertexAttribDivisor(1 + k, 1);
        }
        gl.bindVertexArray(null);
        this.flying = { vao, bufs, n: 0 };
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.flying.bufs[1]);
      gl.bufferData(gl.ARRAY_BUFFER, this.sparks, gl.DYNAMIC_DRAW);
      this.flying.n = this.sparks.length / 12;
      this.sparks = null;
    }
    const F = this.flying;
    if (!F?.n) return;
    if (!this.spark) {
      const p = program(gl, SPARK_VERT, SPARK_FRAG);
      this.spark = { p, u: places(gl, p) };
    }
    const u = this.spark.u;
    gl.useProgram(this.spark.p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2fv(u.uShift, shift);
    gl.uniform4f(u.uDepth, this.depth[0], this.depth[1], 0, 0);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform1f(u.uNow, time);
    gl.uniform1f(u.uFaint, this.alpha);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.bindVertexArray(F.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.n);
    this.stats.calls++;
  }

  // ---- drops of water (5.0) -----------------------------------------------------------

  /** Drops in the air: 12 numbers for each (place, start; speed, size; colour, seed). */
  splash(list: Float32Array): void {
    this.drops = list;
  }

  private rain(view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): void {
    const { gl } = this;
    if (this.drops) {
      if (!this.wetVao) {
        const vao = gl.createVertexArray() as WebGLVertexArrayObject;
        const bufs: WebGLBuffer[] = [];
        gl.bindVertexArray(vao);
        this.buffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), bufs);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
        const b = gl.createBuffer() as WebGLBuffer;
        bufs.push(b);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        for (let k = 0; k < 3; k++) {
          gl.enableVertexAttribArray(1 + k);
          gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 48, k * 16);
          gl.vertexAttribDivisor(1 + k, 1);
        }
        gl.bindVertexArray(null);
        this.wetVao = { vao, bufs, n: 0 };
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.wetVao.bufs[1]);
      gl.bufferData(gl.ARRAY_BUFFER, this.drops, gl.DYNAMIC_DRAW);
      this.wetVao.n = this.drops.length / 12;
      this.drops = null;
    }
    const W = this.wetVao;
    if (!W?.n) return;
    if (!this.drop3) {
      const p = program(gl, DROP_VERT, DROP_FRAG);
      this.drop3 = { p, u: places(gl, p) };
    }
    const u = this.drop3.u;
    gl.useProgram(this.drop3.p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2fv(u.uShift, shift);
    gl.uniform4f(u.uDepth, this.depth[0], this.depth[1], 0, 0);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform2f(u.uNow, time, this.info?.level ?? -1.42);
    gl.uniform1f(u.uFaint, this.alpha);
    gl.uniform1f(u.uNight, night);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(W.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, W.n);
    this.stats.calls++;
  }

  // ---- the toys -----------------------------------------------------------------------

  /** 5.0: the things of the games. */
  private stuff(view: Float32Array, shift: [number, number]): void {
    const { gl, U } = this;
    const wide = Math.hypot(view[0], view[4], view[8]);
    const high = Math.hypot(view[1], view[5], view[9]);
    for (const f of this.things) {
      if (!f.on || f.size <= 0.001) continue;
      const kin = typeof f.mesh === 'string' ? this.props.get(f.mesh) ?? this.folk.get(f.mesh) : null;
      if (typeof f.mesh === 'string' && !kin) continue;
      const w = view[3] * f.x + view[7] * f.y + view[11] * f.z + view[15];
      const r = f.size * f.reach;
      if (w < -r) continue;
      const c = view[0] * f.x + view[4] * f.y + view[8] * f.z + view[12] + shift[0] * w;
      const d = view[1] * f.x + view[5] * f.y + view[9] * f.z + view[13] + shift[1] * w;
      if (Math.abs(c) > w + r * (wide + 1) || Math.abs(d) > w + r * (high + 1)) continue;
      const p = kin ? ((f.size * high * this.tall) / (2 * Math.max(0.2, w)) > FINE ? kin.fine : kin.plain) : (f.mesh as Drawn);
      this.one(p, f.x, f.y, f.z, f.size, f.yaw, f.light, f.lit);
      gl.uniform4f(U.uBody, Math.max(0.05, f.squash), f.bend, f.roll, f.nod);
      gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, 0);
      this.stats.calls++;
      this.stats.triangles += p.count / 3;
    }
    gl.uniform4f(U.uBody, 0, 0, 0, 0);
  }

  /** The numbers of one copy: they are the same for all its points. */
  private one(p: Drawn, x: number, y: number, z: number, size: number, yaw: number, L: Float32Array, lit = 0.5): void {
    const { gl, U } = this;
    const i = p.info as PartInfo;
    gl.bindVertexArray(p.vao);
    for (let k = 6; k < 12; k++) gl.disableVertexAttribArray(k);
    gl.uniform4f(U.uLo, i.lo[0], i.lo[1], i.lo[2], p.info.name === 'own' ? i.size : (i.size * 65535) / 65520);
    gl.uniform2fv(U.uBand, i.band ?? [1, 1]);
    gl.vertexAttrib4f(6, x, y, z, size);
    const turn = yaw / (2 * Math.PI);
    gl.vertexAttrib4f(7, turn - Math.floor(turn), 0, 0, 0);
    gl.vertexAttrib4f(8, L[0] * 0.8, L[0] * 0.8, L[1] * 0.8, L[1] * 0.8);
    gl.vertexAttrib4f(9, L[2] * 0.8, L[2] * 0.8, 0, lit);
    const [a, b] = [(L[3] + L[4] + L[5]) / 3, (L[6] + L[7] + L[8]) / 3]; // light from below: weaker, and less of the green of the grass, than on a flower
    gl.vertexAttrib4f(10, 0.36 * L[3] + 0.34 * a, 0.36 * L[4] + 0.34 * a, 0.36 * L[5] + 0.34 * a, 0);
    gl.vertexAttrib4f(11, 0.4 * L[6] + 0.4 * b, 0.4 * L[7] + 0.4 * b, 0.4 * L[8] + 0.4 * b, 0);
  }

  /** Whoever comes between the eye and the toy of the player gets small for a moment. */
  private aside(f: Figure, eye: V3): number {
    const S = this.sight;
    const [wx, wy, wz] = [S[0] - eye[0], S[1] - eye[1], S[2] - eye[2]];
    const [tx, ty, tz] = [f.x - eye[0], f.y - eye[1], f.z - eye[2]];
    const long = Math.hypot(wx, wy, wz);
    const along = (tx * wx + ty * wy + tz * wz) / long;
    if (along > long - 0.5 || along < -f.size * 2) return 1;
    const q = Math.max(0, along) / long;
    const off = Math.hypot(tx - wx * q, ty - wy * q, tz - wz * q);
    const u = Math.max(0, Math.min(1, (off - f.size * 0.9 - 0.15) / 0.55));
    // right before the eye everything is big
    const near = Math.max(0, Math.min(1, (Math.hypot(tx, ty, tz) - f.size * 1.6 - 0.8) / 1.2));
    return 1 - S[3] * (1 - Math.min(u * u * (3 - 2 * u), along < 2.6 ? near : 1));
  }

  // ---- the picture that the sun has -----------------------------------------------------

  /** Toys and things as the sun sees them, only their distance: whoever is farther away than what is there lies in the shadow. */
  override before(night: number): void {
    const { gl, info } = this;
    this.casting = 0;
    if (!this.shadowy || !this.ready || !info || !this.program || !this.folk.size) return;
    const N = 1024;
    if (!this.dark) {
      const tex = gl.createTexture() as WebGLTexture;
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const fb = gl.createFramebuffer() as WebGLFramebuffer;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      this.dark = { tex, fb };
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        this.shadowy = false;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return;
      }
    }
    // the sun goes down and the moon comes: for a moment there are no shadows
    const strong = Math.max(0, 1 - 3.2 * Math.min(night, 1 - night));
    if (strong <= 0) return;
    const to = night > 0.5 ? info.night.dir : info.day.dir;
    const l = Math.hypot(...to) || 1;
    const z = to.map((v) => v / l);
    const h = Math.hypot(z[0], z[2]) || 1;
    const x = [z[2] / h, 0, -z[0] / h];
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const [cx, cy, cz, E] = this.lookAt;
    const Z = E + 9;
    // in whole steps of its pixels: nothing trembles while it moves along
    const step = (2 * E) / N;
    const on = (a: number[]) => a[0] * cx + a[1] * cy + a[2] * cz;
    const [u, v, w] = [Math.round(on(x) / step) * step, Math.round(on(y) / step) * step, on(z)];
    this.sunView.set([x[0] / E, y[0] / E, -z[0] / Z, 0, x[1] / E, y[1] / E, -z[1] / Z, 0, x[2] / E, y[2] / E, -z[2] / Z, 0, -u / E, -v / E, w / Z, 1]);
    const U = this.U;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark.fb);
    gl.viewport(0, 0, N, N);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 3);
    gl.useProgram(this.program);
    this.sunFor(U, night); // (casting is 0 here: an empty picture)
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.uniform1i(U.uGrain, 0);
    gl.uniformMatrix4fv(U.uView, false, this.sunView);
    gl.uniform2f(U.uShift, 0, 0);
    gl.uniform4f(U.uDepth, 1e6, 0, 0, 0);
    gl.uniform4f(U.uSight, 0, 0, 0, 0);
    gl.uniform4f(U.uRoom, 0, 0, 0, 0.5);
    gl.uniform4f(U.uMove, 0, 0, 0, 0);
    gl.uniform1i(U.uMode, 1);
    const V = this.sunView;
    const seen = (px: number, py: number, pz: number, r: number) => Math.abs(V[0] * px + V[4] * py + V[8] * pz + V[12]) < 1 + r / E && Math.abs(V[1] * px + V[5] * py + V[9] * pz + V[13]) < 1 + r / E;
    let n = 0;
    const put = (p: Drawn, f: { x: number; y: number; z: number; size: number; yaw: number; light: Float32Array; squash: number; bend: number; roll: number; nod: number }, size = f.size, low = f.y) => {
      this.one(p, f.x, low, f.z, size, f.yaw, f.light);
      gl.uniform4f(U.uBody, Math.max(0.05, f.squash), f.bend, f.roll, f.nod);
      gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, 0);
      n++;
    };
    for (const f of this.figures) {
      const mesh = this.folk.get(f.key);
      const k = f.small ?? 1;
      if (!mesh || f.size <= 0.001 || k < 0.05 || !seen(f.x, f.y, f.z, f.size * 1.6)) continue;
      put(mesh.plain, f, f.size * k, f.y - f.size * (1 - k));
    }
    for (const list of [this.things, this.casters])
      for (const f of list) {
        if (!f.on || f.size <= 0.001 || f.ghost || !seen(f.x, f.y, f.z, f.size * f.reach)) continue;
        const kin = typeof f.mesh === 'string' ? this.props.get(f.mesh) ?? this.folk.get(f.mesh) : null;
        if (typeof f.mesh === 'string' && !kin) continue;
        put(kin ? kin.plain : (f.mesh as Drawn), f);
      }
    this.stats.shadows = n;
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.sunPic = this.dark.tex;
    this.casting = strong;
  }

  protected override crowd(view: Float32Array, shift: [number, number], eye: V3): void {
    const { gl, U } = this;
    const F = this.folkStats;
    F.triangles = F.shown = 0;
    if (!this.folk.size) return;
    const wide = Math.hypot(view[0], view[4], view[8]);
    const high = Math.hypot(view[1], view[5], view[9]);
    for (const f of this.figures) {
      f.px = 0;
      const mesh = this.folk.get(f.key);
      if (!mesh || f.size <= 0.001) continue;
      const w = view[3] * f.x + view[7] * f.y + view[11] * f.z + view[15];
      const r = f.size * 1.5;
      if (w < 0.2) continue;
      const c = view[0] * f.x + view[4] * f.y + view[8] * f.z + view[12] + shift[0] * w;
      const d = view[1] * f.x + view[5] * f.y + view[9] * f.z + view[13] + shift[1] * w;
      if (Math.abs(c) > w + r * (wide + 1) || Math.abs(d) > w + r * (high + 1)) continue;
      f.px = (f.size * high * this.tall) / (2 * w);
      if (!f.on) continue;
      const k = this.sight[3] && !f.lead ? this.aside(f, eye) : 1;
      f.small = k;
      if (k < 0.05) continue;
      const p = f.px > FINE ? mesh.fine : mesh.plain;
      this.one(p, f.x, f.y - f.size * (1 - k), f.z, f.size * k, f.yaw, f.light);
      gl.uniform4f(U.uBody, Math.max(0.2, f.squash), f.bend, f.roll, f.nod);
      gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, 0);
      this.stats.calls++;
      this.stats.triangles += p.count / 3;
      F.triangles += p.count / 3;
      F.shown++;
    }
    gl.uniform4f(U.uBody, 0, 0, 0, 0);
    if (this.things.length) this.stuff(view, shift); // 5.0
  }

  protected override between(view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): void {
    this.pours(view, shift, eye, time, night);
    this.shadows(view, shift, night);
    if (!this.still) this.rings(view, shift, time, night);
    this.marks(view, shift, time);
    this.shines(view, shift, eye, night);
    this.rain(view, shift, eye, time, night); // 5.0
    this.fire(view, shift, eye, time);
    this.gl.bindVertexArray(null);
  }
}
