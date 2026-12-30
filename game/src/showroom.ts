// 5.0: the garage in which the racing cars stand: a polished floor that mirrors them, a turntable with a ring of light, a
// painted wall all round (drawn once on a canvas), stacks of tyres, long lamps under the ceiling. It takes the place of a land
// on the stage of the toys (toy3d.ts), the driver is a living toy.

import { AROUND, Fleet, TONE, carShown } from './cars3d';
import type { Air, CarShown } from './cars3d';
import { GRAIN } from './land3d';
import { lin, places, program } from './toy3d';
import type { Look, V3 } from './toy3d';

type Uniforms = Record<string, WebGLUniformLocation | null>;

/** Radius of the turntable, of the wall, height of the ceiling over the floor. */
const TABLE = 2.15;
const WALL = 8.6;
const HIGH = 5.2;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec2 aUv;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uTurn;                // cosine and sine of the turn of the table, height, 1 = upside down (in the floor)
out highp vec3 vP;
out vec3 vN;
out highp vec2 vU;
void main() {
  vec3 p = aPos, n = aNrm;
  p.xz = vec2(p.x * uTurn.x + p.z * uTurn.y, p.z * uTurn.x - p.x * uTurn.y);
  n.xz = vec2(n.x * uTurn.x + n.z * uTurn.y, n.z * uTurn.x - n.x * uTurn.y);
  p.y += uTurn.z;
  vP = p;
  vN = n;
  vU = aUv;
  if (uTurn.w > 0.5) p.y = -2.0 - p.y;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;

/** The floor: dark and polished, tiles with fine joints, the shadow of the car, the light of the ring. */
const FLOOR = `#version 300 es
precision highp float;
in highp vec3 vP;
in vec3 vN;
in highp vec2 vU;
uniform vec3 uEye;
uniform vec4 uCar[2];              // place (x, z), sine and cosine of its turn; half width, half length, strength
uniform vec3 uRing;
uniform float uFaint;
uniform float uKind;               // 0 floor, 1 table
out vec4 o;
${AROUND}
${TONE}
float soft(vec2 q, vec2 h, float r) {
  vec2 e = abs(q) - h;
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
  return smoothstep(r, -r * 0.55, d);
}
void main() {
  vec3 V = normalize(uEye - vP), N = vec3(0.0, 1.0, 0.0);
  float r = length(vP.xz);
  vec3 alb;
  float gloss = 1.0, a = 0.84;
  vec4 g = texture(uGrain, vP.xz * 0.9), g2 = texture(uGrain, vP.zx * 4.1);
  if (uKind < 0.5) {
    vec2 q = vP.xz / 1.25, t = abs(fract(q) - 0.5), w = fwidth(q) * 1.2;
    float joint = max(smoothstep(0.5 - 0.012 - w.x, 0.5 - 0.004, t.x), smoothstep(0.5 - 0.012 - w.y, 0.5 - 0.004, t.y));
    float dark = mod(floor(q.x) + floor(q.y), 2.0);
    alb = mix(vec3(0.40, 0.46, 0.60), vec3(0.50, 0.56, 0.69), dark) * (0.90 + 0.20 * g.w) * (0.94 + 0.12 * g2.x);
    alb = mix(alb, vec3(0.15, 0.19, 0.33), joint * 0.8);
    // a painted ring with teeth around the table, as on a workshop floor
    float an = atan(vP.x, vP.z) * 5.7295780, edge = smoothstep(0.06, 0.03, abs(r - 2.82) - 0.075);
    alb = mix(alb, mix(vec3(0.98, 0.60, 0.05), vec3(0.030, 0.034, 0.08), step(0.5, fract(an * 0.5 + r * 1.2))), edge * 0.94);
    gloss = 1.0 - 0.45 * joint;
    N = normalize(N + vec3(g.x - 0.5, 0.0, g.z - 0.5) * 0.010 + vec3(g2.x - 0.5, 0.0, g2.z - 0.5) * 0.006);
  } else {
    float an = atan(vP.x, vP.z), k = an * 5.7295780;
    alb = vec3(0.52, 0.56, 0.66) * (0.93 + 0.14 * g.w);
    float groove = smoothstep(0.02, 0.008, abs(fract(r * 5.0) - 0.5)) * step(0.35, r) * step(r, 1.86);
    alb *= 1.0 - 0.45 * groove;
    float ray = smoothstep(0.035, 0.010, abs(fract(k * 1.0) - 0.5) * r) * smoothstep(1.88, 1.86, r) * step(1.62, r);
    alb = mix(alb, vec3(0.10, 0.13, 0.28), ray * 0.75);
    N = normalize(N + vec3(g2.x - 0.5, 0.0, g2.z - 0.5) * 0.012);
    a = 0.86;
  }
  vec3 R = reflect(-V, N);
  float nv = max(dot(N, V), 0.0), f = pow(1.0 - nv, 5.0);
  vec3 E = vec3(0.98, 0.97, 1.0) * (0.62 + 0.52 / (1.0 + 0.035 * r * r));
  // the shadow of the car: soft under its body, dark where the wheels stand
  vec2 q = vP.xz - uCar[0].xy;
  q = vec2(q.x * uCar[0].w - q.y * uCar[0].z, q.y * uCar[0].w + q.x * uCar[0].z);
  float s = soft(q, uCar[1].xy, 0.34) * 0.86 + soft(q, uCar[1].xy * 1.05, 0.95) * 0.42;
  E *= 1.0 - min(0.97, s) * uCar[1].z;
  vec3 c = alb * E;
  vec3 m = around(vP, R, 0.012 + 0.03 * (1.0 - gloss));
  c = mix(c, m, (0.040 + 0.50 * f) * gloss * (1.0 - 0.70 * min(1.0, s) * uCar[1].z));
  // the ring shines on the floor
  float d = abs(r - ${TABLE.toFixed(2)});
  c += uRing * alb * 2.2 * exp(-d * 5.0) * (uKind < 0.5 ? 1.0 : 0.35);
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  a = mix(a, 1.0, f) * smoothstep(${(WALL + 0.1).toFixed(1)}, ${(WALL - 0.4).toFixed(1)}, r);
  o = vec4((c + k / 255.0) * a, a) * uFaint;
}`;

/** The wall with its picture, the ceiling, the edge of the table, the ring. */
const WALLS = `#version 300 es
precision highp float;
in highp vec3 vP;
in vec3 vN;
in highp vec2 vU;
uniform vec3 uEye;
uniform sampler2D uPaper;
uniform vec3 uRing;
uniform float uFaint;
uniform float uKind;               // 0 wall, 1 ceiling, 2 edge of the table, 3 the ring
uniform float uUnder;              // 1 = the picture of the wall in the floor
out vec4 o;
${AROUND}
${TONE}
void main() {
  vec3 c;
  float y = vP.y + 1.0;
  if (uKind < 0.5) {
    vec3 p = texture(uPaper, vU).rgb;
    p *= p;
    float lamp = 0.80 + 0.38 * smoothstep(1.2, ${HIGH.toFixed(1)}, y);
    float k = abs(fract(atan(vP.x, vP.z) * 0.95493 + 0.5) - 0.5) * 1.04720;
    float pane = smoothstep(0.217, 0.213, k) * smoothstep(1.60, 1.63, y) * smoothstep(4.03, 4.00, y);
    c = p * mix(lamp, 1.30, pane) * (0.72 + 0.28 * smoothstep(0.0, 0.35, y));
  } else if (uKind < 1.5) {
    vec2 h = vP.xz;
    c = mix(uSky[2], uSky[1], 0.35);
    float beam = smoothstep(0.06, 0.03, abs(fract(h.x * 0.5) - 0.5) * 2.0 - 0.02);
    c *= 1.0 - 0.45 * beam;
    c += vec3(1.0, 0.97, 0.92) * 3.2 * (panel(h, vec2(-2.1, 0.0), vec2(0.40, 5.4), 0.05) + panel(h, vec2(2.1, 0.0), vec2(0.40, 5.4), 0.05) + 0.8 * panel(h, vec2(0.0, -6.2), vec2(3.4, 0.26), 0.05) + 0.8 * panel(h, vec2(0.0, 6.2), vec2(3.4, 0.26), 0.05));
  } else if (uKind < 2.5) {
    vec3 V = normalize(uEye - vP), N = normalize(vN);
    c = vec3(0.10, 0.11, 0.17) * 0.5 + around(vP, reflect(-V, N), 0.06) * 0.55;
  } else c = uRing * 2.6 + 0.35;
  if (uUnder > 0.5) c = mix(c, vec3(0.62, 0.68, 0.82), 0.35 + 0.65 * smoothstep(0.2, 2.4, y));
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4(c + k / 255.0, 1.0) * uFaint;
}`;

/** The light in the garage. */
export const GARAGE: Air = {
  sunTo: [0.42, 0.78, 0.46],
  sun: [1.15, 1.08, 0.96],
  sky: [lin('#FFF1D6'), lin('#7E92D6'), lin('#46589E')],
  ground: lin('#BAC6E2'),
  cloud: lin('#2E5BE6'),
  top: [0.98, 0.98, 1.02],
  low: [0.50, 0.52, 0.62],
  room: [1, HIGH - 1, 6.5],
};

/** The same light for the toys that sit in the cars. */
export const GARAGE_LOOK: Look = {
  lamps: [
    { at: [-3.2, 4.2, 4.2], side: 3.4, watts: 400, color: lin('#FFF4E4') },
    { at: [4.6, 2.2, 2.8], side: 3.5, watts: 150, color: lin('#F0F4FF') },
    { at: [2.6, 3.4, -3.6], side: 2.2, watts: 300, color: [1, 1, 1] },
  ],
  skyTop: lin('#FFFDF8'),
  skyLow: lin('#D5DBEC'),
  sky: 0.78,
  floor: lin('#AEB9D6'),
  wall: 12,
};

interface Shape {
  vao: WebGLVertexArrayObject;
  buf: WebGLBuffer;
  n: number;
}

export class Showroom {
  /** As a land has them (toy3d.ts). */
  alpha = 1;
  id = 'garage';
  readonly fleet: Fleet;
  /** Everything that stands here; the first one is the car on the table. */
  cars: CarShown[] = [];
  /** Turn of the table (radians), colour of its ring. */
  turn = 0;
  ring: V3 = lin('#3FC8FF');
  /** Height of the picture in pixels. */
  tall = 800;
  readonly stats = { triangles: 0, calls: 0 };
  private floor: { p: WebGLProgram; u: Uniforms } | null = null;
  private walls: { p: WebGLProgram; u: Uniforms } | null = null;
  private shapes: Record<string, Shape> | null = null;
  private grain: WebGLTexture | null = null;
  private paper: WebGLTexture | null = null;
  private readonly undo: () => void;
  freed = false;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.fleet = new Fleet(gl);
    const c = gl.canvas as HTMLCanvasElement;
    const lost = () => this.forget();
    c.addEventListener('webglcontextlost', lost);
    this.undo = () => c.removeEventListener('webglcontextlost', lost);
  }

  get ready(): boolean {
    return !this.freed && !!this.grain;
  }

  /** What does not change is made. False: this chip cannot do it. */
  build(paper: HTMLCanvasElement): boolean {
    const { gl } = this;
    if (gl.isContextLost()) return false;
    const N = GRAIN;
    // the same noise as in the lands, but softer
    const px = new Uint8Array(N * N * 4);
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const layer = (cells: number) => {
      const v = Float32Array.from({ length: cells * cells }, rnd);
      return (x: number, y: number) => {
        const [a, b] = [(x * cells) / N, (y * cells) / N];
        const [i, j] = [Math.floor(a), Math.floor(b)];
        const e = (t: number) => t * t * (3 - 2 * t);
        const [s, t] = [e(a - i), e(b - j)];
        const at = (k: number, l: number) => v[((i + k) % cells) + cells * ((j + l) % cells)];
        return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
      };
    };
    const [L1, L2, L3, L4] = [layer(8), layer(16), layer(32), layer(64)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([L3(x, y) * 255, L2(x, y) * 255, L4(x, y) * 255, (L1(x, y) * 0.5 + L2(x, y) * 0.3 + L3(x, y) * 0.2) * 255], (x + N * y) * 4);
    const tex = (w: number, h: number, data: Uint8Array | HTMLCanvasElement) => {
      const t = gl.createTexture() as WebGLTexture;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const fine = gl.getExtension('EXT_texture_filter_anisotropic');
      if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    };
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.paper = tex(0, 0, paper);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.grain = tex(N, N, px);
    const shape = (v: number[]): Shape => {
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      const buf = gl.createBuffer() as WebGLBuffer;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      [[3, 0], [3, 12], [2, 24]].forEach(([n, o], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o);
      });
      gl.bindVertexArray(null);
      return { vao, buf, n: v.length / 8 };
    };
    /** Rings around the upright axis: radius, height, direction (out, up), how far up the picture. */
    const turned = (rows: [number, number, number, number, number][], sides: number, reps = 1): number[] => {
      const out: number[] = [];
      const p = (i: number, k: number) => {
        const [r, y, no, nu, v] = rows[i];
        const a = (k * 2 * Math.PI) / sides;
        return [r * Math.sin(a), y, r * Math.cos(a), no * Math.sin(a), nu, no * Math.cos(a), (k / sides) * reps, v];
      };
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < sides; k++) out.push(...p(i, k), ...p(i + 1, k), ...p(i + 1, k + 1), ...p(i, k), ...p(i + 1, k + 1), ...p(i, k + 1));
      return out;
    };
    const disc = (r: number, y: number, up: number, sides: number, rings: number) => turned(Array.from({ length: rings + 1 }, (_, i) => [(r * i) / rings, y, 0, up, 0] as [number, number, number, number, number]), sides);
    this.shapes = {
      floor: shape(disc(WALL, -1, 1, 48, 6)),
      table: shape(disc(TABLE - 0.07, -0.94, 1, 72, 4)),
      edge: shape(turned([[TABLE - 0.07, -0.94, 0.2, 1, 0], [TABLE - 0.02, -0.948, 0.7, 0.7, 0], [TABLE, -0.965, 1, 0.2, 0], [TABLE, -0.978, 1, 0, 0]], 72)),
      ring: shape(turned([[TABLE + 0.004, -0.978, 1, 0, 0], [TABLE + 0.004, -0.998, 1, 0, 0]], 72)),
      wall: shape(turned([[WALL, -1, -1, 0, 0], [WALL, HIGH - 1, -1, 0, 1]], 72, -2)),
      ceiling: shape(disc(WALL, HIGH - 1, -1, 48, 3)),
    };
    return true;
  }

  private forget(): void {
    this.grain = this.paper = null;
    this.shapes = null;
    this.floor = this.walls = null;
    this.fleet.forget();
  }

  free(): void {
    if (this.freed) return;
    this.freed = true;
    this.undo();
    const { gl } = this;
    for (const t of [this.grain, this.paper]) if (t) gl.deleteTexture(t);
    for (const s of Object.values(this.shapes ?? {})) {
      gl.deleteVertexArray(s.vao);
      gl.deleteBuffer(s.buf);
    }
    for (const x of [this.floor, this.walls]) if (x) gl.deleteProgram(x.p);
    this.fleet.free();
    this.forget();
  }

  before(_night: number): void {}

  private light(u: Uniforms, view: Float32Array, shift: [number, number], eye: V3): void {
    const { gl } = this;
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2fv(u.uShift, shift);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3fv(u.uSky, GARAGE.sky.flat());
    gl.uniform3fv(u.uGround, GARAGE.ground);
    gl.uniform3fv(u.uCloud, GARAGE.cloud);
    gl.uniform4f(u.uRoom, ...GARAGE.room, 0);
    gl.uniform3fv(u.uSunTo, GARAGE.sunTo);
    gl.uniform3fv(u.uSunC, GARAGE.sun);
    gl.uniform3fv(u.uRing, this.ring);
    gl.uniform1f(u.uFaint, this.alpha);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.grain);
    gl.uniform1i(u.uGrain, 0);
  }

  draw(view: Float32Array, shift: [number, number], eye: V3, time: number, _night: number): void {
    const { gl, shapes, fleet } = this;
    if (!shapes || !this.ready) return;
    fleet.stats.calls = fleet.stats.triangles = 0;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    const o = { grain: this.grain, time, tall: this.tall, faint: this.alpha, shade: (u: Uniforms) => {
      // no sun in here: the question for a shadow gets « everything is lit » (a picture must be there all the same)
      gl.uniform4f(u.uCast, 0, 0, 0, 0);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, this.noShade());
      gl.uniform1i(u.uShade, 6);
      gl.activeTexture(gl.TEXTURE0);
    } };
    const depth: [number, number] = [1e6, 0];
    fleet.draw(this.cars, GARAGE, view, shift, depth, eye, o);
    fleet.draw(this.cars, GARAGE, view, shift, depth, eye, { ...o, mirror: true });
    if (!this.floor) {
      const p = program(gl, VERT, FLOOR);
      const q = program(gl, VERT, WALLS);
      for (const x of [p, q]) if (!gl.getProgramParameter(x, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('garage: ' + gl.getProgramInfoLog(x) + (gl.getAttachedShaders(x) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n'));
      this.floor = { p, u: places(gl, p) };
      this.walls = { p: q, u: places(gl, q) };
    }
    const W = this.walls as NonNullable<Showroom['walls']>;
    const show = (s: Shape) => {
      gl.bindVertexArray(s.vao);
      gl.drawArrays(gl.TRIANGLES, 0, s.n);
    };
    gl.useProgram(W.p);
    this.light(W.u, view, shift, eye);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.paper);
    gl.uniform1i(W.u.uPaper, 1);
    gl.activeTexture(gl.TEXTURE0);
    const [ct, st] = [Math.cos(this.turn), Math.sin(this.turn)];
    const wall = (s: Shape, kind: number, under = 0, turned = false) => {
      gl.uniform1f(W.u.uKind, kind);
      gl.uniform1f(W.u.uUnder, under);
      gl.uniform4f(W.u.uTurn, turned ? ct : 1, turned ? st : 0, 0, under);
      show(s);
    };
    wall(shapes.edge, 2, 0, true);
    wall(shapes.ring, 3);
    wall(shapes.wall, 0);
    wall(shapes.wall, 0, 1); // the wall in the floor
    wall(shapes.ceiling, 1);
    // the floor lies over what is mirrored in it
    const F = this.floor;
    gl.useProgram(F.p);
    this.light(F.u, view, shift, eye);
    const c = this.cars[0];
    gl.uniform4fv(F.u.uCar, c?.on ? [c.x, c.z, Math.sin(c.yaw), Math.cos(c.yaw), c.size * 0.62, c.size * 1.12, 1, 0] : [0, 0, 0, 1, 1, 1, 0, 0]);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(F.u.uKind, 1);
    gl.uniform4f(F.u.uTurn, 1, 0, 0, 0);
    show(shapes.table);
    gl.uniform1f(F.u.uKind, 0);
    show(shapes.floor);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    fleet.draw(this.cars, GARAGE, view, shift, depth, eye, { ...o, glass: true });
    Object.assign(this.stats, fleet.stats);
  }

  private empty: WebGLTexture | null = null;
  private noShade(): WebGLTexture {
    const { gl } = this;
    if (!this.empty) {
      this.empty = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, this.empty);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    return this.empty;
  }
}

/** A stack of tyres that lies in a corner of the garage. */
export const stack = (model: string, x: number, z: number, r: number, n: number): CarShown[] =>
  Array.from({ length: n }, (_, i) => {
    // lying down, a wheel turns around its lowest point: its middle has to come back over the stack
    const yaw = i * 1.7 + x;
    const off = 0.07 * r;
    return carShown(model, r, { x: x + r * Math.cos(yaw) + off * Math.sin(i * 2.4), z: z - r * Math.sin(yaw) + off * Math.cos(i * 2.4), y: -1 + r * (0.5 + i), roll: Math.PI / 2, yaw, level: 1 });
  });

// ---- the painted wall ----------------------------------------------------------------------------------------------------------

/** One half of the wall (it goes round twice): three windows, the name, a board with tools, shelves with cups. Drawn at 2048 x 512, `S` times as fine. */
export function wallPaper(font: string, S = 1.5): HTMLCanvasElement {
  const [W, H] = [2048, 512];
  const c = document.createElement('canvas');
  c.width = W * S;
  c.height = H * S;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.scale(S, S);
  const fill = (color: string | CanvasGradient, ...r: [number, number, number, number]) => {
    g.fillStyle = color;
    g.fillRect(...r);
  };
  const down = (y0: number, y1: number, ...colors: string[]) => {
    const q = g.createLinearGradient(0, y0, 0, y1);
    colors.forEach((k, i) => q.addColorStop(i / (colors.length - 1), k));
    return q;
  };
  const shape = (color: string | CanvasGradient, pts: [number, number][]) => {
    g.fillStyle = color;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  const round = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
  };
  const disc = (color: string, x: number, y: number, r: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const arrow = (x: number, y: number, s: number, turn: number, color: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(s, s);
    shape(color, [[-0.17, 0.5], [0.17, 0.5], [0.17, -0.02], [0.44, -0.02], [0, -0.52], [-0.44, -0.02], [-0.17, -0.02]]);
    g.restore();
  };
  // plaster above, a rail for lamps at the very top
  fill(down(0, 384, '#FFE9C4', '#FFF4E0', '#FFEBCB'), 0, 0, W, 384);
  for (let x = 0; x < W; x += 6) fill(`rgba(190,130,60,${(0.012 + 0.018 * ((x * 7919) % 13) / 13).toFixed(3)})`, x, 0, 3, 384);
  fill('#33467F', 0, 0, W, 16);
  fill('rgba(60,40,10,.14)', 0, 16, W, 8);
  // boards below: blue, with arrows that chase each other
  fill(down(384, 512, '#2F62F2', '#2450D6'), 0, 384, W, 128);
  for (let x = 0; x < W; x += 64) {
    fill('rgba(8,20,90,.32)', x, 392, 2.5, 90);
    fill('rgba(255,255,255,.16)', x + 2.5, 392, 1.5, 90);
  }
  const colors = ['#FF8A1F', '#FFC928', '#FFFFFF'];
  for (let i = 0; i < 32; i++) {
    const x = i * 64;
    shape(colors[i % 3], [[x, 412], [x + 26, 412], [x + 48, 436], [x + 26, 460], [x, 460], [x + 22, 436]]);
  }
  fill('#FFFFFF', 0, 380, W, 12);
  fill('rgba(10,20,80,.28)', 0, 392, W, 5);
  for (let x = 0; x < W; x += 16) for (let r = 0; r < 2; r++) fill(((x / 16 + r) & 1) === 0 ? '#FFFFFF' : '#141A3C', x, 484 + r * 14, 16, 14);
  // ---- the windows (the shader knows where they are, too)
  for (const x0 of [0, W / 3, (2 * W) / 3, W]) {
    const [l, t, w, h] = [x0 - 140, 116, 280, 237];
    fill('rgba(90,50,10,.20)', l - 16, t - 10, w + 38, h + 34);
    fill('#FFFFFF', l - 16, t - 16, w + 32, h + 32);
    fill('#C9D6F2', l - 22, t + h + 12, w + 44, 12);
    fill('#FFFFFF', l - 24, t + h + 8, w + 48, 8);
    g.save();
    g.beginPath();
    g.rect(l, t, w, h);
    g.clip();
    fill(down(t, t + h, '#4FB4FF', '#A5DFFF', '#EAF9FF'), l, t, w, h);
    disc('rgba(255,250,210,.9)', l + 214, t + 50, 24);
    for (const [cx, cy, k] of [[62, 62, 1], [170, 104, 0.8], [246, 30, 0.6]]) for (const [dx, dy, r] of [[-30, 6, 15], [-12, -4, 21], [12, -2, 19], [32, 7, 13]]) disc('rgba(255,255,255,.94)', l + cx + dx * k, t + cy + dy * k, r * k);
    // hills, a road with red and white edges, trees
    const hill = (y: number, a: number, f: number, p: number, color: string | CanvasGradient) => {
      const pts: [number, number][] = [[l, t + h]];
      for (let x = 0; x <= w; x += 7) pts.push([l + x, t + y - a * Math.sin((x / w) * f + p)]);
      pts.push([l + w, t + h]);
      shape(color, pts);
    };
    hill(168, 26, 5, 0.6, '#9ADBC0');
    hill(190, 20, 4.2, 2.4, down(t + 165, t + h, '#7CD25A', '#4DB548'));
    for (const [tx, ty, r] of [[34, 188, 13], [58, 194, 10], [226, 176, 14], [252, 184, 11]]) {
      fill('#8A5A36', l + tx - 2, t + ty, 4, 16);
      disc('#2F9A45', l + tx, t + ty - 5, r);
      disc('#4DB85A', l + tx - 3, t + ty - 9, r * 0.62);
    }
    const road = (o: number, color: string) => shape(color, [[l + 96 - o * 0.4, t + 196], [l + 116 + o * 0.4, t + 196], [l + 210 + o, t + h], [l + 40 - o, t + h]]);
    road(14, '#FFFFFF');
    for (let i = 0; i < 6; i += 2) for (const k of [-1, 1]) fill('#EE3E42', l + 106 + k * (14 + i * 14) - 9, t + 198 + i * 7, 18, 7);
    road(0, '#6B7698');
    g.restore();
    // bars, and the light of the pane
    fill('#FFFFFF', x0 - 5, t, 10, h);
    fill('#FFFFFF', l, t + 116 - 5, w, 10);
    fill('rgba(60,90,160,.25)', x0 + 5, t, 3, h);
    fill('rgba(60,90,160,.25)', l, t + 121, w, 3);
    for (const [px, py] of [[l, t], [x0 + 5, t], [l, t + 121], [x0 + 5, t + 121]]) shape('rgba(255,255,255,.30)', [[px + 12, py + 104], [px + 12, py + 78], [px + 84, py + 6], [px + 110, py + 6]]);
  }
  // ---- between the first and the second: the name on a long sign with bulbs
  const [nx, ny] = [W / 6, 208];
  g.fillStyle = 'rgba(90,50,10,.22)';
  round(nx - 172, ny - 66, 356, 150, 26);
  g.fill();
  g.fillStyle = '#1E2F78';
  round(nx - 180, ny - 76, 360, 152, 28);
  g.fill();
  g.fillStyle = down(ny - 66, ny + 66, '#FF5A4A', '#E8303C');
  round(nx - 170, ny - 66, 340, 132, 20);
  g.fill();
  for (let i = 0; i < 26; i++) {
    const [n, m] = [9, 4];
    const p: [number, number] = i < n ? [nx - 158 + (i * 316) / (n - 1), ny - 54] : i < 2 * n ? [nx - 158 + ((i - n) * 316) / (n - 1), ny + 54] : i < 2 * n + m ? [nx - 158, ny - 54 + ((i - 2 * n + 1) * 108) / (m + 1)] : [nx + 158, ny - 54 + ((i - 2 * n - m + 1) * 108) / (m + 1)];
    disc(i & 1 ? '#FFF3B8' : '#FFD23A', p[0], p[1], 5.5);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 84px ${font}`;
  g.strokeStyle = '#7A0F1E';
  g.lineWidth = 12;
  g.strokeText('FLETCH', nx, ny - 2);
  g.fillStyle = '#FFFFFF';
  g.fillText('FLETCH', nx, ny - 6);
  g.font = `900 28px ${font}`;
  g.fillStyle = '#FFE27A';
  g.fillText('RACING TEAM', nx, ny + 40);
  arrow(nx - 128, ny + 42, 26, Math.PI / 2, '#FFE27A');
  arrow(nx + 128, ny + 42, 26, -Math.PI / 2, '#FFE27A');
  // flags on a line over it
  g.strokeStyle = '#33467F';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(160, 40);
  g.quadraticCurveTo(nx, 122, 522, 40);
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const u = (i + 0.6) / 12.2;
    const x = 160 + 362 * u;
    const y = 40 + 82 * 2 * u * (1 - u);
    shape(['#2EA0F2', '#FFC928', '#EE3E42', '#2FB45C'][i % 4], [[x - 11, y], [x + 11, y], [x, y + 24]]);
  }
  // ---- between the second and the third: a board with tools
  const [bx, by, bw, bh] = [W / 2 - 176, 96, 352, 236];
  fill('rgba(90,50,10,.22)', bx - 2, by + 2, bw + 16, bh + 16);
  g.fillStyle = '#8A5A36';
  round(bx - 9, by - 9, bw + 18, bh + 18, 10);
  g.fill();
  fill(down(by, by + bh, '#F2C98A', '#E9B872'), bx, by, bw, bh);
  for (let y = by + 10; y < by + bh; y += 16) for (let x = bx + 10; x < bx + bw; x += 16) disc('rgba(110,62,24,.42)', x, y, 2);
  const steel = '#D3DCEF';
  const edge = '#5B6790';
  const wrench = (x: number, y: number, l: number) => {
    g.strokeStyle = edge;
    g.fillStyle = steel;
    g.lineWidth = 2.5;
    round(x - 6, y, 12, l, 5);
    g.fill();
    g.stroke();
    for (const [yy, a] of [[y - 4, -Math.PI / 2], [y + l + 4, Math.PI / 2]]) {
      g.beginPath();
      g.arc(x, yy, 13, a + 0.62, a - 0.62 + 2 * Math.PI);
      g.lineTo(x + 5 * Math.cos(a), yy + 5 * Math.sin(a));
      g.closePath();
      g.fill();
      g.stroke();
    }
  };
  [82, 98, 114, 130].forEach((l, i) => wrench(bx + 30 + i * 34, by + 28, l));
  const driver = (x: number, color: string) => {
    fill(color, x - 9, by + 20, 18, 52);
    fill('rgba(255,255,255,.4)', x - 6, by + 22, 4, 48);
    fill(steel, x - 3, by + 72, 6, 62);
    fill(edge, x - 5, by + 132, 10, 10);
  };
  driver(bx + 172, '#EE3E42');
  driver(bx + 200, '#2EA0F2');
  driver(bx + 228, '#2FB45C');
  fill('#B9743A', bx + 262, by + 36, 11, 110);
  fill(edge, bx + 246, by + 22, 44, 24);
  fill('#8E9ABA', bx + 246, by + 22, 44, 8);
  g.fillStyle = steel;
  g.beginPath();
  for (let i = 0; i < 48; i++) {
    const r = i % 2 ? 30 : 25;
    g.lineTo(bx + 318 + r * Math.cos((i / 48) * 2 * Math.PI), by + 56 + r * Math.sin((i / 48) * 2 * Math.PI));
  }
  g.fill();
  disc('#E9B872', bx + 318, by + 56, 6);
  g.fillStyle = '#1E2F78';
  round(bx + 24, by + 182, 304, 40, 8);
  g.fill();
  g.font = `900 30px ${font}`;
  g.fillStyle = '#FFD23A';
  g.fillText('PIT STOP', bx + 176, by + 204);
  // ---- between the third and the first: shelves with cups, a helmet, tins
  const [sx, sw] = [(W * 5) / 6 - 180, 360];
  for (const y of [186, 312]) {
    fill('rgba(90,50,10,.22)', sx + 6, y + 6, sw, 14);
    fill('#B9743A', sx, y, sw, 12);
    fill('#DDA067', sx, y, sw, 4);
    for (const k of [0.12, 0.88]) shape('#8A5A36', [[sx + sw * k - 5, y + 12], [sx + sw * k + 5, y + 12], [sx + sw * k + 5, y + 32]]);
  }
  const tin = (x: number, y: number, w: number, h: number, color: string, top: string) => {
    fill(color, x, y - h, w, h);
    fill('rgba(255,255,255,.4)', x + w * 0.14, y - h, w * 0.14, h);
    fill('rgba(0,0,0,.16)', x + w * 0.78, y - h, w * 0.22, h);
    fill(top, x, y - h - 5, w, 7);
    fill('#FFFFFF', x + 3, y - h * 0.68, w - 6, h * 0.34);
    arrow(x + w / 2, y - h * 0.51, h * 0.28, 0, color);
  };
  const cup = (x: number, y: number, s: number, ribbon: string) => {
    g.fillStyle = down(y - 74 * s, y, '#FFE36B', '#FFC52B', '#E89A12');
    g.strokeStyle = '#C07E08';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x - 26 * s, y - 74 * s);
    g.quadraticCurveTo(x - 24 * s, y - 24 * s, x - 5 * s, y - 22 * s);
    for (const [a, b] of [[-5, -12], [-18, -8], [-18, 0], [18, 0], [18, -8], [5, -12], [5, -22]]) g.lineTo(x + a * s, y + b * s);
    g.quadraticCurveTo(x + 24 * s, y - 24 * s, x + 26 * s, y - 74 * s);
    g.closePath();
    g.fill();
    g.stroke();
    g.lineWidth = 4 * s;
    for (const k of [-1, 1]) {
      g.beginPath();
      g.arc(x + k * 28 * s, y - 56 * s, 11 * s, 0, 7);
      g.stroke();
    }
    fill('rgba(255,255,255,.55)', x - 17 * s, y - 68 * s, 5 * s, 30 * s);
    arrow(x + 2 * s, y - 52 * s, 25 * s, 0, ribbon);
  };
  cup(sx + 52, 186, 1.0, '#EE3E42');
  cup(sx + 122, 186, 1.24, '#2263C8');
  cup(sx + 192, 186, 1.0, '#2F9A45');
  tin(sx + 238, 186, 34, 46, '#EE3E42', '#FFD9DC');
  tin(sx + 280, 186, 34, 46, '#2FB45C', '#D5F7DF');
  tin(sx + 322, 186, 30, 60, '#8A57F0', '#E6DAFF');
  // the helmet
  const [hx, hy] = [sx + 60, 312];
  g.fillStyle = down(hy - 70, hy, '#FFFFFF', '#D9E2F5');
  g.beginPath();
  g.arc(hx, hy - 34, 36, Math.PI, 0);
  g.lineTo(hx + 36, hy - 4);
  g.lineTo(hx - 32, hy - 4);
  g.closePath();
  g.fill();
  fill('#1E2F78', hx - 34, hy - 44, 50, 19);
  fill('rgba(140,220,255,.7)', hx - 30, hy - 42, 26, 5);
  fill('#EE3E42', hx - 6, hy - 70, 12, 26);
  tin(sx + 116, 312, 48, 70, '#FF8A1F', '#FFE2C2');
  tin(sx + 174, 312, 34, 46, '#17B3A3', '#CFF6F1');
  tin(sx + 216, 312, 34, 46, '#2EA0F2', '#D6EEFF');
  cup(sx + 300, 312, 1.1, '#FF8A1F');
  return c;
}
