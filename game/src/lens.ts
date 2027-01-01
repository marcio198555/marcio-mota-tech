// 5.0: the lens before the 3D pictures: as if real small toys were filmed from near. What lies far behind or before the
// toy one looks at gets soft, bright things have a glow, the colours are a little fuller, the corners a little darker.
//
// The picture is drawn into a buffer of its own (with smooth edges), its depth says how blurred every place is:
//   half:   half the width and height, the blur of every place in alpha;
//   soft:   the same through a round lens (22 looks along a spiral);
//   glow:   the bright places, smaller and smaller, and back again;
//   last:   all together, on the screen.

import { roomy } from './kept';
import { places, program } from './toy3d';

type Uniforms = Record<string, WebGLUniformLocation | null>;

export interface Focus {
  /** Distance of what is sharp, and so far before and behind it everything stays sharp. */
  at: number;
  zone: number;
  /** How quickly it gets soft beyond that (0: everything sharp), and how large the blur gets (thousandths of the height of the picture). */
  blur: number;
  wide: number;
  /** Strength of the glow by day, by night. */
  glow: [number, number];
}

const TRI = `#version 300 es
precision highp float;
out vec2 vU;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vU = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

/** Distance from the depth of the stage, and the blur there. */
const BLUR = `
uniform highp sampler2D uDeep;
uniform vec4 uFocus;   // distance, sharp zone, strength, 0
uniform highp vec2 uRange;
float blurAt(vec2 u) {
  highp float z = texture(uDeep, u).r * 2.0 - 1.0;
  highp float w = uRange.x / max(uRange.y - z, 0.0004);
  float far = abs(w - uFocus.x) - uFocus.y;
  return clamp(far / (w + 0.5) * uFocus.z, 0.0, 1.0);
}`;

const HALF = `#version 300 es
precision mediump float;
in highp vec2 vU;
uniform sampler2D uPic;
uniform highp vec2 uPx;  // one pixel of the whole picture
${BLUR}
out vec4 o;
void main() {
  vec3 a = texture(uPic, vU + uPx * vec2(-1.0, -1.0)).rgb, b = texture(uPic, vU + uPx * vec2(1.0, -1.0)).rgb;
  vec3 c = texture(uPic, vU + uPx * vec2(-1.0, 1.0)).rgb, d = texture(uPic, vU + uPx * vec2(1.0, 1.0)).rgb;
  float r = min(min(blurAt(vU + uPx * vec2(-1.0, -1.0)), blurAt(vU + uPx * vec2(1.0, 1.0))), min(blurAt(vU + uPx * vec2(1.0, -1.0)), blurAt(vU + uPx * vec2(-1.0, 1.0))));
  o = vec4((a + b + c + d) * 0.25, r);
}`;

const SOFT = `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uPic;
uniform vec4 uRound;     // one pixel (x, y), radius in pixels
out vec4 o;
void main() {
  vec4 c = texture(uPic, vU);
  float R = c.a * uRound.z;
  vec3 s = c.rgb;
  float n = 1.0;
  if (R > 0.7) {
    // a spiral, turned a little from pixel to pixel
    float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 1; i <= 22; i++) {
      float d = sqrt((float(i) - 0.35) / 22.0) * R;
      a += 2.3999632;
      vec4 q = texture(uPic, vU + vec2(cos(a), sin(a)) * d * uRound.xy);
      // what is sharp does not run into what is soft; bright points become round lights
      float l = dot(q.rgb, vec3(0.3, 0.55, 0.15));
      float w = smoothstep(d - 2.0, d + 0.5, q.a * uRound.z + 0.6) * (1.0 + 2.5 * l * l * l * l);
      s += q.rgb * w;
      n += w;
    }
  }
  o = vec4(s / n, c.a);
}`;

/** How many samples the picture has that is being drawn just now (0: it goes straight to the screen). To ask the chip would make it wait. */
export const drawn: { samples: number; sun: Sunny | null } = { samples: 0, sun: null };
/** Where the sun stands in the picture (0 to 1 from the bottom left, also outside of it), how strong its rays are, their colour. */
export interface Sunny {
  at: [number, number];
  strong: number;
  colour: [number, number, number];
}

/** Rays of the sun through leaves and past houses: how much open sky lies between a place and the sun; then once more, to make them smooth. */
const SHAFT = `#version 300 es
precision highp float;
in highp vec2 vU;
uniform sampler2D uPic;
uniform highp sampler2D uDeep;
uniform vec4 uSun;       // where it is, width of the picture for its height, 1 = second time
out vec4 o;
void main() {
  vec2 way = uSun.xy - vU;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), s = 0.0;
  if (uSun.w > 0.5) {
    for (int i = 0; i < 8; i++) s += texture(uPic, vU + way * (float(i) + j) * 0.0085).r;
    o = vec4(vec3(s * 0.125), 1.0);
    return;
  }
  for (int i = 0; i < 16; i++) {
    float t = (float(i) + j) / 16.0;
    vec2 u = vU + way * t * 0.94, c = clamp(u, 0.004, 0.996), d = (u - uSun.xy) * vec2(uSun.z, 1.0);
    vec3 p = texture(uPic, c).rgb;
    s += step(0.99995, texture(uDeep, c).r) * exp(-dot(d, d) * 7.0) * smoothstep(0.45, 0.95, max(p.r, max(p.g, p.b))) * (1.0 - 0.45 * t);
  }
  vec2 l = way * vec2(uSun.z, 1.0);
  s *= exp(-dot(l, l) * 1.4) * mix(1.0, 0.40, step(0.99995, texture(uDeep, vU).r)) * 0.16;
  o = vec4(vec3(s), 1.0);
}`;

/** The bright places (first step), and smaller and smaller pictures of them. */
const DOWN = `#version 300 es
precision mediump float;
in highp vec2 vU;
uniform sampler2D uPic;
uniform highp vec2 uPx;
uniform float uFrom;     // brightness from which something glows; below 0: a later step
out vec4 o;
void main() {
  vec3 c = texture(uPic, vU).rgb * 4.0;
  c += texture(uPic, vU + uPx * vec2(-1.0, -1.0)).rgb + texture(uPic, vU + uPx * vec2(1.0, -1.0)).rgb + texture(uPic, vU + uPx * vec2(-1.0, 1.0)).rgb + texture(uPic, vU + uPx * vec2(1.0, 1.0)).rgb;
  c *= 0.125;
  if (uFrom >= 0.0) {
    float m = max(c.r, max(c.g, c.b)), k = max(0.0, m - uFrom) / (1.0 - uFrom);
    c *= k * k * (3.0 - 2.0 * k);
  }
  o = vec4(c, 1.0);
}`;

const UP = `#version 300 es
precision mediump float;
in highp vec2 vU;
uniform sampler2D uPic;
uniform highp vec2 uPx;
uniform float uMix;
out vec4 o;
void main() {
  vec3 c = texture(uPic, vU + uPx * vec2(-1.0, 0.0)).rgb + texture(uPic, vU + uPx * vec2(1.0, 0.0)).rgb + texture(uPic, vU + uPx * vec2(0.0, -1.0)).rgb + texture(uPic, vU + uPx * vec2(0.0, 1.0)).rgb;
  c += 2.0 * (texture(uPic, vU + uPx * vec2(-0.5, -0.5)).rgb + texture(uPic, vU + uPx * vec2(0.5, -0.5)).rgb + texture(uPic, vU + uPx * vec2(-0.5, 0.5)).rgb + texture(uPic, vU + uPx * vec2(0.5, 0.5)).rgb);
  o = vec4(c * (uMix / 12.0), 1.0);
}`;

const LAST = `#version 300 es
precision mediump float;
in highp vec2 vU;
uniform sampler2D uPic;
uniform sampler2D uSoft;
uniform sampler2D uGlow;
uniform vec4 uGrade;     // glow, 1 = with blur, night, 0
uniform highp vec3 uRush;  // speed: strength, where it comes from
uniform sampler2D uShaft;  // rays of the sun
uniform vec3 uRays;        // their colour (0: none)
${BLUR}
out vec4 o;
void main() {
  vec3 c = texture(uPic, vU).rgb;
  if (uRush.x > 0.004) { // the edges run away from the middle
    highp vec2 way = vU - uRush.yz;
    float k = uRush.x * smoothstep(0.03, 0.36, dot(way, way)), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (k > 0.004) {
      vec3 s = c;
      for (int i = 0; i < 6; i++) s += texture(uPic, vU - way * k * (float(i) + j) * 0.028).rgb;
      c = s / 7.0;
    }
  }
  if (uGrade.y > 0.5) {
    float r = blurAt(vU);
    c = mix(c, texture(uSoft, vU).rgb, smoothstep(0.03, 0.30, r));
  }
  vec3 g = texture(uGlow, vU).rgb * uGrade.x;
  c += g * (1.0 - c);
  if (uRays.r > 0.0) c += uRays * texture(uShaft, vU).r * (1.0 - c);
  // fuller: darker darks (the lights stay as they are), a little more colour, warm lights and cool shadows
  vec3 k = c * c * (3.0 - 2.0 * c);
  c = mix(c, min(k, c), 0.34);
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(l), c, 1.12 - 0.05 * uGrade.z);
  c *= mix(vec3(0.97, 0.985, 1.02), vec3(1.028, 1.012, 0.985), smoothstep(0.12, 0.85, l));
  highp vec2 q = vU - 0.5;
  c *= 1.0 - mix(0.30, 0.42, uGrade.z) * dot(q, q) * smoothstep(0.10, 0.5, dot(q, q));
  highp float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4(clamp(c + d / 255.0, 0.0, 1.0), 1.0);
}`;

interface Pass {
  p: WebGLProgram;
  u: Uniforms;
}

interface Target {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
  w: number;
  h: number;
}

export class Lens {
  /** 2: everything; 1: without blur; 0: no lens at all (a phone that cannot follow). */
  level = 2;
  focus: Focus = { at: 10, zone: 4, blur: 1.2, wide: 11, glow: [0.3, 0.8] };
  /** Nearest and furthest of the camera, as its depth needs them: 2 f n / (f - n), (f + n) / (f - n). */
  range: [number, number] = [1.012658, 1.025316];
  /** 5.0: speed: how much the edges of the picture run away, and from where (0 to 1, from the bottom left). */
  rush: [number, number, number] = [0, 0.5, 0.5];
  private passes: Record<string, Pass> | null = null;
  private w = 0;
  private h = 0;
  private samples = 0;
  private many: { fb: WebGLFramebuffer; color: WebGLRenderbuffer; deep: WebGLRenderbuffer } | null = null;
  private one: (Target & { deep: WebGLTexture }) | null = null;
  private half: Target | null = null;
  private soft: Target | null = null;
  private glows: Target[] = [];
  private shafts: Target[] = [];
  private broken = false;
  private vao: WebGLVertexArrayObject | null = null;

  constructor(private readonly gl: WebGL2RenderingContext) {}

  private build(): boolean {
    if (this.passes) return true;
    const gl = this.gl;
    const make = (frag: string): Pass => {
      const p = program(gl, TRI, frag);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('lens: ' + gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((q) => gl.getShaderInfoLog(q)).join('\n'));
      return { p, u: places(gl, p) };
    };
    this.passes = { half: make(HALF), soft: make(SOFT), down: make(DOWN), up: make(UP), shaft: make(SHAFT), last: make(LAST) };
    this.vao = gl.createVertexArray();
    return true;
  }

  private target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }

  private size(w: number, h: number): boolean {
    if (this.w === w && this.h === h && this.one) return true;
    const gl = this.gl;
    this.drop();
    this.w = w;
    this.h = h;
    gl.activeTexture(gl.TEXTURE0);
    const samples = (this.samples = Math.min(roomy() <= 1 ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES) as number)); // (two instead of four: half the memory of the largest sheets)
    const color = gl.createRenderbuffer() as WebGLRenderbuffer;
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
    const deep = gl.createRenderbuffer() as WebGLRenderbuffer;
    gl.bindRenderbuffer(gl.RENDERBUFFER, deep);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
    const fb = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep);
    this.many = { fb, color, deep };
    let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const one = this.target(w, h);
    const d = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, d);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0);
    this.one = { ...one, deep: d };
    ok = ok && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const [hw, hh] = [Math.max(1, w >> 1), Math.max(1, h >> 1)];
    this.half = this.target(hw, hh);
    this.soft = this.target(hw, hh);
    let [gw, gh] = [Math.max(1, hw >> 1), Math.max(1, hh >> 1)];
    for (let i = 0; i < 4 && gw > 8 && gh > 8; i++) {
      this.glows.push(this.target(gw, gh));
      [gw, gh] = [gw >> 1, gh >> 1];
    }
    for (let i = 0; i < 2; i++) this.shafts.push(this.target(Math.max(1, w >> 3), Math.max(1, h >> 3)));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    if (!ok) {
      this.broken = true;
      this.drop();
    }
    return ok;
  }

  /** The picture that comes is taken. False: it goes straight to the screen (this chip cannot do it). */
  begin(w: number, h: number): boolean {
    if (this.broken || !this.level || w < 16 || h < 16) return false;
    try {
      if (!this.build() || !this.size(w, h) || !this.many) return false;
    } catch (e) {
      this.broken = true;
      if (typeof console !== 'undefined') console.warn(String(e).slice(0, 300));
      return false;
    }
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.many.fb);
    drawn.samples = this.samples;
    return true;
  }

  /** ... and shown on the screen (`to`: another buffer of the same size). */
  end(night: number): void {
    const { gl, many, one, half, soft, glows, passes, w, h } = this;
    drawn.samples = 0;
    const { sun } = drawn;
    drawn.sun = null;
    if (!many || !one || !half || !soft || !passes) return;
    const F = this.focus;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.fb);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one.fb);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.depthMask(false);
    gl.bindVertexArray(this.vao);
    const bind = (unit: number, t: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
    };
    const go = (p: Pass, to: Target | null) => {
      gl.useProgram(p.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
      gl.viewport(0, 0, to ? to.w : w, to ? to.h : h);
    };
    const blur = this.level > 1 && F.blur > 0;
    let p = passes.half;
    go(p, half);
    bind(0, one.tex);
    bind(1, one.deep);
    gl.uniform1i(p.u.uPic, 0);
    gl.uniform1i(p.u.uDeep, 1);
    gl.uniform2f(p.u.uPx, 0.5 / w, 0.5 / h);
    gl.uniform4f(p.u.uFocus, F.at, F.zone, F.blur, 0);
    gl.uniform2fv(p.u.uRange, this.range);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (blur) {
      p = passes.soft;
      go(p, soft);
      bind(0, half.tex);
      gl.uniform1i(p.u.uPic, 0);
      gl.uniform4f(p.u.uRound, 1 / half.w, 1 / half.h, (F.wide / 1000) * half.h, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // the glow
    p = passes.down;
    let from: Target = half;
    glows.forEach((t, i) => {
      go(p, t);
      bind(0, from.tex);
      gl.uniform1i(p.u.uPic, 0);
      gl.uniform2f(p.u.uPx, 1 / from.w, 1 / from.h);
      gl.uniform1f(p.u.uFrom, i ? -1 : 0.93 - 0.2 * night);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      from = t;
    });
    p = passes.up;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = glows.length - 1; i > 0; i--) {
      go(p, glows[i - 1]);
      bind(0, glows[i].tex);
      gl.uniform1i(p.u.uPic, 0);
      gl.uniform2f(p.u.uPx, 1 / glows[i].w, 1 / glows[i].h);
      gl.uniform1f(p.u.uMix, 0.85);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    const rays = sun && sun.strong > 0.01 && this.shafts.length === 2 ? sun : null;
    if (rays) {
      p = passes.shaft;
      this.shafts.forEach((t, i) => {
        go(p, t);
        bind(0, i ? this.shafts[0].tex : half.tex);
        bind(1, one.deep);
        gl.uniform1i(p.u.uPic, 0);
        gl.uniform1i(p.u.uDeep, 1);
        gl.uniform4f(p.u.uSun, rays.at[0], rays.at[1], w / h, i);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    }
    p = passes.last;
    go(p, null);
    bind(0, one.tex);
    bind(1, one.deep);
    bind(2, soft.tex);
    bind(3, (glows[0] ?? half).tex);
    gl.uniform1i(p.u.uPic, 0);
    gl.uniform1i(p.u.uDeep, 1);
    gl.uniform1i(p.u.uSoft, 2);
    gl.uniform1i(p.u.uGlow, 3);
    bind(4, (rays ? this.shafts[1] : half).tex);
    gl.uniform1i(p.u.uShaft, 4);
    const [r, g, b] = rays ? rays.colour.map((c) => c * rays.strong) : [0, 0, 0];
    gl.uniform3f(p.u.uRays, r, g, b);
    gl.uniform4f(p.u.uFocus, F.at, F.zone, F.blur, 0);
    gl.uniform2fv(p.u.uRange, this.range);
    gl.uniform3fv(p.u.uRush, this.rush);
    gl.uniform4f(p.u.uGrade, glows.length ? F.glow[0] + (F.glow[1] - F.glow[0]) * night : 0, blur ? 1 : 0, night, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (const i of [4, 3, 2, 1, 0]) bind(i, null as unknown as WebGLTexture);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
  }

  /** Gives the memory back (the programs stay). */
  drop(): void {
    this.rush = [0, 0.5, 0.5];
    const gl = this.gl;
    const t = (x: Target | null) => {
      if (!x) return;
      gl.deleteTexture(x.tex);
      gl.deleteFramebuffer(x.fb);
    };
    if (this.many) {
      gl.deleteFramebuffer(this.many.fb);
      gl.deleteRenderbuffer(this.many.color);
      gl.deleteRenderbuffer(this.many.deep);
    }
    if (this.one) gl.deleteTexture(this.one.deep);
    t(this.one);
    t(this.half);
    t(this.soft);
    this.glows.forEach(t);
    this.shafts.forEach(t);
    this.many = this.one = this.half = this.soft = null;
    this.glows = [];
    this.shafts = [];
    this.w = this.h = 0;
  }

  /** The chip was taken away: nothing of it exists any more. */
  forget(): void {
    this.passes = null;
    this.vao = null;
    this.many = this.one = this.half = this.soft = null;
    this.glows = [];
    this.shafts = [];
    this.w = this.h = 0;
  }
}
