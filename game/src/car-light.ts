// 5.0: what shiny things mirror: the real surroundings as a cube of pictures, from sharp to more and more blurred, and the soft
// light that comes from there from all sides. In the garage it was worked out with rays (tools/lands/garage.py), on a circuit it is
// taken from the land itself while it is loading, and for everything else it is made of a few colours of the sky.

import { places, program, viewOf } from './toy3d';
import type { V3 } from './toy3d';

/** The surroundings of a thing that shines. */
export interface Around {
  tex: WebGLTexture;
  /** How its colours are written: 0 = as they are; else they are squared and multiplied by this. */
  code: number;
  /** Its most blurred picture. */
  last: number;
  /** 1 / distance of what stands around (0: far away): how much a mirror picture moves when one goes to the side. */
  near: number;
  /** Soft light from all sides: nine colours (light on a matt white surface). */
  soft: Float32Array;
  /** The ground as a mirror sees it. */
  ground: V3;
}

const BRIGHT = 6;

/** The nine colours of the soft light, from six small pictures of n x n (linear, 3 numbers each). */
function harmonics(px: Float32Array, n: number): Float32Array {
  const out = new Float32Array(27);
  const K = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
  const A = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25];
  let all = 0;
  for (let f = 0; f < 6; f++)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const d = toward(f, ((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1);
        const l = Math.hypot(...d);
        const w = 1 / (l * l * l);
        const [x, y, z] = [d[0] / l, d[1] / l, d[2] / l];
        const Y = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y];
        all += w;
        for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) out[k * 3 + c] += px[(f * n * n + j * n + i) * 3 + c] * Y[k] * w;
      }
  for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) out[k * 3 + c] *= ((4 * Math.PI) / all) * K[k] * K[k] * A[k];
  return out;
}

/** The way from the middle of the cube to a place (-1 to 1) on one of its six sides. */
function toward(f: number, u: number, v: number): V3 {
  return f === 0 ? [1, -v, -u] : f === 1 ? [-1, -v, u] : f === 2 ? [u, 1, v] : f === 3 ? [u, -1, -v] : f === 4 ? [u, -v, 1] : [-u, -v, -1];
}

function cube(gl: WebGL2RenderingContext, form: number, n: number, levels: number): WebGLTexture {
  const t = gl.createTexture() as WebGLTexture;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
  gl.texStorage2D(gl.TEXTURE_CUBE_MAP, levels, form, n, n);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
  return t;
}

/** A file of garage.py: every picture with colours that share one exponent. */
export function fileAround(gl: WebGL2RenderingContext, raw: Uint8Array, ground: V3, near: number): Around {
  const head = new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getUint32(0, true);
  const info = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + head))) as { n: number; levels: number; sh: number[][] };
  const count = (raw.length - 4 - head) / 4;
  const px = new Uint32Array(count);
  const b = new Uint8Array(px.buffer);
  for (let k = 0; k < 4; k++) for (let i = 0, o = 4 + head + k * count; i < count; i++) b[i * 4 + k] = raw[o + i];
  const tex = cube(gl, gl.RGB9_E5, info.n, info.levels);
  let at = 0;
  for (let l = 0; l < info.levels; l++) {
    const n = info.n >> l;
    for (let f = 0; f < 6; f++, at += n * n) gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, l, 0, 0, n, n, gl.RGB, gl.UNSIGNED_INT_5_9_9_9_REV, px.subarray(at, at + n * n));
  }
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
  return { tex, code: 0, last: info.levels - 1, near, soft: Float32Array.from(info.sh.flat()), ground };
}

/** Surroundings made of a few colours: sky at the horizon, higher, above, and the ground. */
export function plainAround(gl: WebGL2RenderingContext, sky: readonly V3[], ground: V3, sunTo: V3, sun: V3): Around {
  const N = 32;
  const e = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const paint = (n: number, soft: number): Float32Array => {
    const out = new Float32Array(n * n * 18);
    for (let f = 0; f < 6; f++)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const d = toward(f, ((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1);
          const l = Math.hypot(...d);
          const y = d[1] / l;
          const s = Math.max(0, (d[0] * sunTo[0] + y * l * sunTo[1] + d[2] * sunTo[2]) / l);
          for (let c = 0; c < 3; c++) {
            let v = sky[0][c] + (sky[1][c] - sky[0][c]) * e(0, 0.3 + soft, y);
            v += (sky[2][c] - v) * e(0.2, 0.95, y);
            v = ground[c] * (0.55 + 0.45 * e(-0.9, 0, y)) * (1 - e(-0.03 - soft, 0.03 + soft, y)) + v * e(-0.03 - soft, 0.03 + soft, y);
            out[(f * n * n + j * n + i) * 3 + c] = v + sun[c] * 0.35 * s ** 12;
          }
        }
    return out;
  };
  const levels = 6;
  const tex = cube(gl, gl.RGBA8, N, levels);
  for (let l = 0; l < levels; l++) {
    const n = N >> l;
    const px = paint(n, l * 0.09);
    for (let f = 0; f < 6; f++) {
      const b = new Uint8Array(n * n * 4);
      for (let i = 0; i < n * n; i++) for (let c = 0; c < 4; c++) b[i * 4 + c] = c > 2 ? 255 : Math.min(255, Math.round(Math.sqrt(px[(f * n * n + i) * 3 + c] / BRIGHT) * 255));
      gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, l, 0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, b);
    }
  }
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
  return { tex, code: BRIGHT, last: levels - 1, near: 0, soft: harmonics(paint(8, 0.1), 8), ground };
}

// ---- taken from a land ---------------------------------------------------------------------------------------------------------

const ALL = `#version 300 es
precision highp float;
out vec2 vU;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vU = p;
  gl_Position = vec4(p, 0.0, 1.0);
}`;
/** From the colours of the screen back to light: the brightest get brighter again. */
const LIGHT = `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uPic;
out vec4 o;
void main() {
  vec3 c = texture(uPic, vU * 0.5 + 0.5).rgb;
  c *= c * (0.90 + 0.10 * c);
  float m = max(c.r, max(c.g, c.b));
  c *= 1.0 + 1.15 * smoothstep(0.72, 1.0, m);
  o = vec4(sqrt(c / ${BRIGHT}.0), 1.0);
}`;
/** The same picture, softer: looks around in a cone. */
const SOFT = `#version 300 es
precision highp float;
precision highp samplerCube;
in vec2 vU;
uniform samplerCube uFrom;
uniform vec4 uSide;      // which side, how wide the cone is, which picture is asked
out vec4 o;
vec3 way(vec2 p) {
  float f = uSide.x;
  return f < 0.5 ? vec3(1.0, -p.y, -p.x) : f < 1.5 ? vec3(-1.0, -p.y, p.x) : f < 2.5 ? vec3(p.x, 1.0, p.y) : f < 3.5 ? vec3(p.x, -1.0, -p.y) : f < 4.5 ? vec3(p.x, -p.y, 1.0) : vec3(-p.x, -p.y, -1.0);
}
void main() {
  vec3 d = normalize(way(vU)), x = normalize(cross(abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), d)), y = cross(d, x), s = vec3(0.0);
  float n = 0.0;
  for (int i = 0; i < 24; i++) {
    float r = sqrt((float(i) + 0.5) / 24.0) * uSide.y, a = float(i) * 2.3999632, w = 1.0 - 0.6 * r * r / (uSide.y * uSide.y + 1e-6);
    vec3 c = textureLod(uFrom, d + (x * cos(a) + y * sin(a)) * r, uSide.z).rgb;
    s += c * c * w;
    n += w;
  }
  o = vec4(sqrt(s / n), 1.0);
}`;

/** The six ways a camera looks to fill a cube, and what is up for it then. */
const SIDES: [V3, V3][] = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];

/** Looks around from `eye` in a land: `draw` puts it on the buffer that is bound. Null: this chip cannot do it. */
export function lookAround(gl: WebGL2RenderingContext, eye: V3, draw: (view: Float32Array) => void, N = 128): Around | null {
  if (gl.isContextLost()) return null;
  const levels = Math.log2(N) + 1 - 1; // down to 2 x 2
  const old = gl.getParameter(gl.VIEWPORT) as Int32Array;
  const [light, soft] = [program(gl, ALL, LIGHT), program(gl, ALL, SOFT)];
  const [uL, uS] = [places(gl, light), places(gl, soft)];
  const pic = gl.createTexture() as WebGLTexture;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, pic);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const deep = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, deep);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N);
  gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  const [seen, put] = [gl.createFramebuffer(), gl.createFramebuffer()];
  gl.bindFramebuffer(gl.FRAMEBUFFER, seen);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pic, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  const [raw, out] = [cube(gl, gl.RGBA8, N, levels + 1), cube(gl, gl.RGBA8, N, levels)];
  const vao = gl.createVertexArray();
  const view = new Float32Array(16);
  const small = new Float32Array(6 * 64 * 3);
  if (ok) {
    for (let f = 0; f < 6; f++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, seen);
      gl.viewport(0, 0, N, N);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const [d, up] = SIDES[f];
      viewOf({ eye, look: [eye[0] + d[0], eye[1] + d[1], eye[2] + d[2]], focal: 0.5, up, near: 0.25, far: 420 }, 1, view);
      draw(view);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(vao);
      gl.useProgram(light);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pic);
      gl.uniform1i(uL.uPic, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, put);
      for (const t of [raw, out]) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, t, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, raw);
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.useProgram(soft);
    gl.uniform1i(uS.uFrom, 0);
    const px = new Uint8Array(256);
    for (let l = 1; l < levels; l++) {
      const n = N >> l;
      gl.viewport(0, 0, n, n);
      // how rough a surface this picture is for: a wider and wider cone, asked from a picture that is a little sharper
      const wide = [0, 0.05, 0.12, 0.26, 0.5, 0.85, 1.2][l] ?? 1.2;
      for (let f = 0; f < 6; f++) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, out, l);
        gl.uniform4f(uS.uSide, f, wide, Math.max(0, Math.log2((wide * N) / 9)), 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (n !== 8) continue;
        gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let i = 0; i < 64; i++) for (let c = 0; c < 3; c++) small[(f * 64 + i) * 3 + c] = (px[i * 4 + c] / 255) ** 2 * BRIGHT;
      }
    }
    gl.bindVertexArray(null);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.deleteVertexArray(vao);
  gl.deleteFramebuffer(seen);
  gl.deleteFramebuffer(put);
  gl.deleteRenderbuffer(deep);
  gl.deleteTexture(pic);
  gl.deleteTexture(raw);
  gl.deleteProgram(light);
  gl.deleteProgram(soft);
  gl.viewport(old[0], old[1], old[2], old[3]);
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  if (!ok) {
    gl.deleteTexture(out);
    return null;
  }
  // the ground right below
  const ground: V3 = [0, 0, 0];
  for (const i of [27, 28, 35, 36]) for (let c = 0; c < 3; c++) ground[c] += small[(3 * 64 + i) * 3 + c] / 4;
  return { tex: out, code: BRIGHT, last: levels - 1, near: 0, soft: harmonics(small, 8), ground };
}

/** Flakes of metal in the paint: in every fineness of the picture each point leans its own way (so they sparkle near and far). */
export function flakes(gl: WebGL2RenderingContext): WebGLTexture {
  const N = 256;
  const t = gl.createTexture() as WebGLTexture;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, t);
  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let l = 0, n = N; n >= 1; l++, n >>= 1) {
    const px = new Uint8Array(n * n * 4);
    const wide = 0.8 ** l;
    for (let i = 0; i < n * n; i++) {
      const a = rnd() * 6.2832;
      const r = Math.sqrt(-2 * Math.log(1 - 0.98 * rnd())) * 0.32 * wide;
      px.set([128 + 127 * Math.max(-1, Math.min(1, r * Math.cos(a))), 128 + 127 * Math.max(-1, Math.min(1, r * Math.sin(a))), 128 + 127 * wide * (rnd() * 2 - 1) * 0.6, 255 * Math.min(1, 0.5 + (rnd() - 0.5) * wide)], i * 4);
    }
    gl.texImage2D(gl.TEXTURE_2D, l, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}
