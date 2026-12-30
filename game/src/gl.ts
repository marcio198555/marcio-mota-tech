// 2.1: the arrows in real 3D. Each arrow is a soft tube of clay with a round tail and a cushioned head;
// a small WebGL program works out the light on it for every pixel of the screen, so it is as sharp as the
// screen itself at any zoom. Without WebGL 2 (or while the phone has taken the context away) BoardView draws
// its flat arrows instead.
//
// One instance = one straight piece (or a head). Passes: soft shadows and glows (the strongest wins, so pieces
// of one arrow do not add up), then the depth of every pixel (its distance to the outline: the innermost piece
// wins, which joins the pieces without a seam), then the lit colour.
//
// 5.0: the tail of an arrow is fletched, like that of a real one (and like the name of the game): two swept feathers, a little
// paler than the arrow. They point the way it flies, so both of its ends say where it wants to go.
//
// 3.0: every piece has a height. A piece above the board is drawn in true perspective, seen from above its middle: bigger
// and farther out; its shadow stays below, slides away from the lamp, grows softer and paler. Arrows in flight come
// last, so that their shadow also falls on the arrows they pass (raise()).

// The 3D view must never make a slow phone freeze:
// - a phone (or an emulator) without a graphics chip keeps the flat arrows;
// - the program is compiled beside the game, which shows flat arrows until it is ready;
// - the first pictures are timed: a slow chip gets fewer pixels, then flat arrows;
// - if the app dies twice in a row while the 3D view starts, the next starts do without it.

import { glLost } from './trail'; // 3.0.2
import { settling } from './back'; // 3.0.1
import { goLite } from './lite';

const FLOATS = 16;
const MAX = 7000; // 5.0: (was 1600) boards of 700 arrows
const NO_CHIP = /swiftshader|llvmpipe|softpipe|software|emulator|basic render/i;
const GUARD = 'fletch.3d';
const SLOW_MS = 260;
const FINE_MS = 4000;
const FINE_FRAMES = 90;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 q;
layout(location=1) in vec4 ab;
layout(location=2) in vec4 m;
layout(location=3) in vec4 col;
layout(location=4) in vec4 glo;
uniform vec4 V;
uniform vec4 P;
uniform vec4 E;
out vec2 at;
flat out vec4 seg;
flat out vec4 mat;
flat out vec4 tint;
flat out vec4 halo;
flat out vec3 far; // how wide shadow or glow is, how strong; how high the piece is
void main() {
  float h = col.a;
  bool shade = P.x < 0.5 || P.x > 3.5;
  vec4 p = ab;
  vec2 off = P.zw;
  float r0 = m.x;
  far = vec3(P.y, 1.0, h);
  if (shade) {
    off += E.zw * h;
    // in the last number: no two pieces are ever equally strong, so that only one of them colours a pixel
    far = vec3(P.y * (1.0 + 11.0 * h), 1.0 / (1.0 + 7.0 * h), float(gl_InstanceID & 63) * 0.0002);
  } else {
    p = E.xyxy + (ab - E.xyxy) * (1.0 + h);
    r0 *= 1.0 + h;
  }
  vec2 d = p.zw - p.xy;
  float l = length(d);
  vec2 u = l > 0.001 ? d / l : vec2(1.0, 0.0);
  float r = r0 + far.x + 2.0;
  vec2 c = (p.xy + p.zw) * 0.5;
  at = c + u * q.x * (l * 0.5 + r) + vec2(-u.y, u.x) * q.y * r;
  seg = p; mat = vec4(r0, m.yzw); tint = col; halo = glo;
  vec2 s = at + V.zw + off;
  gl_Position = vec4(s.x * V.x - 1.0, 1.0 - s.y * V.y, 0.0, 1.0);
  // nothing to draw: no glow on this piece; cushions have one shadow, not two
  if ((P.x > 0.5 && P.x < 1.5 && glo.a <= 0.0) || (P.x < 0.5 && m.y > 1.5 && m.y < 2.5 && P.z < 0.05 * P.y * 4.0)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 at;
flat in vec4 seg;
flat in vec4 mat;
flat in vec4 tint;
flat in vec4 halo;
flat in vec3 far;
uniform vec4 P;
uniform vec4 D;
uniform float R;
out vec4 o;
float tri(vec2 p, vec2 q) {
  p.x = abs(p.x);
  vec2 a = p - q * clamp(dot(p, q) / dot(q, q), 0.0, 1.0);
  vec2 b = p - q * vec2(clamp(p.x / q.x, 0.0, 1.0), 1.0);
  float k = -sign(q.y);
  vec2 d = min(vec2(dot(a, a), k * (p.x * q.y - p.y * q.x)), vec2(dot(b, b), k * (p.y - q.y)));
  return -sqrt(d.x) * sign(d.y);
}
// Distance to the outline of the piece (negative inside).
float dist(vec2 p) {
  if (mat.y > 2.5) { // 5.0: the feathers: a band bent back on both sides, seg from its lowest to its highest point
    vec2 f = normalize(seg.zw - seg.xy);
    float w = mat.x, g = w * 0.20;
    vec2 e = p - seg.xy;
    vec2 l = vec2(abs(dot(e, vec2(-f.y, f.x))), dot(e, f) - w * 1.25);
    vec2 q = vec2(l.x - w + g, (abs(l.y + 0.92 * l.x - w * 0.36) - w * 0.66) * 0.736 + g);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - g;
  }
  if (mat.y > 1.5) { // a cushion
    vec2 c = abs(p - seg.xy) - (mat.x - mat.w);
    return length(max(c, 0.0)) + min(max(c.x, c.y), 0.0) - mat.w;
  }
  vec2 ba = seg.zw - seg.xy;
  if (mat.y < 0.5) {
    float h = clamp(dot(p - seg.xy, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    return length(p - seg.xy - ba * h) - mat.x;
  }
  float H = length(ba);
  vec2 u = ba / H;
  vec2 e = p - seg.zw;
  vec2 l = vec2(dot(e, vec2(-u.y, u.x)), -dot(e, u));
  float w = mat.x, g = w * 0.27, s = w / sqrt(w * w + H * H), t = g / s, h = H - g - t;
  return tri(l - vec2(0.0, t), vec2(h * w / H, h)) - g;
}
void main() {
  float sd = dist(at);
  if (P.x < 0.5 || P.x > 3.5) { // shadow (4, 5: of an arrow in flight: first where it is strongest, then its colour)
    float f = clamp(1.0 - (sd + R * 0.55) / (far.x + R * 0.55), 0.0, 1.0);
    float a = D.a * mat.z * f * f * (3.0 - 2.0 * f) * (mat.y > 1.5 && mat.y < 2.5 ? 0.6 : 1.0) * far.y;
    gl_FragDepth = a + far.z + (P.x > 4.5 ? 0.00003 : 0.0);
    o = vec4(D.rgb * a, a);
    return;
  }
  if (P.x < 1.5) { // glow
    float f = clamp(1.0 - sd / far.x, 0.0, 1.0);
    gl_FragDepth = 0.0;
    float a = halo.a * mat.z * f * f;
    o = vec4(halo.rgb * a, a);
    return;
  }
  float e = -sd;
  if (e < -0.6) discard;
  bool tile = mat.y > 1.5 && mat.y < 2.5; // cushions lie lower than arrows
  gl_FragDepth = clamp((tile ? 0.1 : mat.y > 2.5 ? 0.3 : 0.5) + e * 0.003 + min(far.z * 1.5, 0.3) + (P.x > 2.5 ? 0.00003 : 0.0), 0.0, 1.0);
  if (P.x < 2.5) { // (5.0: not where the edge of an arrow is only half there: the shaft's edge melts into its feathers instead of letting the board through)
    if (!tile && e < 0.5) discard;
    o = vec4(0.0);
    return;
  }
  float t = clamp(1.0 - e / R, 0.0, 1.0);
  vec2 g = vec2(dist(at + vec2(0.75, 0.0)) - dist(at - vec2(0.75, 0.0)), dist(at + vec2(0.0, 0.75)) - dist(at - vec2(0.0, 0.75)));
  g /= max(length(g), 0.0001);
  float th = 1.2 * pow(t, 2.1); // 5.0: (1.38, 1.5) flatter: a clear colour with a soft edge
  vec3 n = vec3(g * sin(th), cos(th));
  if (tile) {
    t = clamp(1.0 - e / (mat.x * 0.5), 0.0, 1.0);
    vec2 v = clamp((at - seg.xy) / mat.x, -1.0, 1.0);
    n = normalize(vec3(v * v * v * 0.95 + g * pow(t, 5.0) * 1.3, 1.0));
  }
  vec3 L = vec3(-0.389, -0.574, 0.722);
  float dif = clamp((dot(n, L) + 0.30) / 1.30, 0.0, 1.0);
  float sky = 0.5 - 0.5 * n.y;
  vec3 alb = pow(tint.rgb, vec3(2.2));
  float ao = tile ? mix(0.74, 1.0, smoothstep(0.0, 0.3, 1.0 - t)) : mix(0.76, 1.0, smoothstep(0.0, 0.42, 1.0 - t));
  vec3 lit = alb * (dif * vec3(0.98, 0.95, 0.90) + sky * vec3(0.36, 0.40, 0.50) + vec3(0.06, 0.055, 0.08)) * ao;
  float nh = max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0);
  lit += vec3(1.0, 0.98, 0.94) * (pow(nh, 110.0) * 0.34 + pow(nh, 14.0) * 0.06) * smoothstep(0.02, 0.3, t);
  // clay lets a little light through at its thin edge
  lit += alb * alb * 0.25 * t * t * sky;
  float a = clamp(e + 0.5, 0.0, 1.0) * mat.z;
  o = vec4(pow(clamp(lit, 0.0, 1.0), vec3(0.4545)) * a, a);
}`;

/** 5.0: how much paler the feathers are than their arrow. */
const PALE = 0.46;

type RGBA = [number, number, number, number];
const parsed = new Map<string, RGBA>();

/** '#RRGGBB' or 'rgba(r,g,b,a)' as four numbers from 0 to 1. */
function rgba(css: string): RGBA {
  let c = parsed.get(css);
  if (!c) {
    if (css[0] === '#') {
      const n = parseInt(css.slice(1, 7), 16);
      c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
    } else {
      const v = (css.match(/[\d.]+/g) ?? ['0', '0', '0', '1']).map(Number);
      c = [v[0] / 255, v[1] / 255, v[2] / 255, v[3] ?? 1];
    }
    parsed.set(css, c);
  }
  return c;
}

export class ClayArrows {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private buf: WebGLBuffer | null = null;
  private readonly data = new Float32Array(MAX * FLOATS);
  private last = new Float32Array(0);
  private lastKey = '';
  private n = 0;
  private stopped = false;
  private uV: WebGLUniformLocation | null = null;
  private uP: WebGLUniformLocation | null = null;
  private uD: WebGLUniformLocation | null = null;
  private uR: WebGLUniformLocation | null = null;
  private uE: WebGLUniformLocation | null = null;
  /** 3.0: height of the pieces that are added next: 0 = on the board, 0.1 = so high that they look a tenth bigger. */
  lift = 0;
  /** 3.0: pieces from this one on are in flight. */
  private raised = MAX;
  /** Tests and screenshots: pixels can be read back, and the size never adapts. */
  readonly keep: boolean;
  /** Pixels of this canvas for one pixel of the board: less than 1 on a phone that cannot follow. */
  scale = 1;
  /** Called when the 3D view becomes ready, or is lost: the board must be drawn again. */
  onBack: () => void = () => {};
  /** Called when the graphics chip needs too long for a picture. */
  onSlow: () => void = () => {};
  /** The first pictures are timed: a mark in the queue of the chip, and when it was put there. */
  private timer: { mark: WebGLSync; at: number; looks: number } | null = null;
  private timed = 0;
  private slow = 0;
  private born = 0;

  /**
   * 5.0: `guest`: one more view beside the board of the game (a duel). It is not counted by the guard and never turns the
   * light way on for the whole game: if it cannot start, this board alone has flat arrows.
   */
  constructor(canvas: HTMLCanvasElement, keep: boolean, private readonly guest = false) {
    this.canvas = canvas;
    this.keep = keep;
    if (guest) this.born = -1;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      glLost(canvas, true); // 3.0.2
      this.prog = null;
      canvas.style.visibility = 'hidden'; // 3.0.1: a lost canvas is painted white
      this.onBack();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      glLost(canvas, false); // 3.0.2
      this.start();
      this.onBack();
    });
    if (!keep && !guest) {
      if (!this.mayStart()) {
        this.stopped = true;
        goLite();
        return;
      }
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) return;
        this.timer = null; // an app in the background is not a slow one
        if (this.gl) this.fine(); // left the normal way: it was not frozen
      });
    }
    this.start();
  }

  /** Counts the starts of the 3D view that never got as far as fine(). After two in a row the next six starts do without it. */
  private mayStart(): boolean {
    try {
      const n = Number(localStorage.getItem(GUARD)) || 0;
      localStorage.setItem(GUARD, String(n >= 8 ? 0 : n + 1));
      return n < 2 || n >= 8;
    } catch {
      return true;
    }
  }

  private fine(): void {
    this.born = -1;
    try {
      localStorage.removeItem(GUARD);
    } catch {
      /* no storage: nothing to forget */
    }
  }

  /** False: draw flat arrows instead. */
  get ready(): boolean {
    return !!this.prog;
  }

  private start(): void {
    if (this.stopped) return;
    this.prog = null;
    this.lastKey = '';
    try {
      const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: this.keep, failIfMajorPerformanceCaveat: !this.keep });
      if (!gl) {
        if (this.guest) this.stopped = true;
        if (this.guest) return;
        // An older phone with a chip still shows sharp flat arrows; without any chip, the light way.
        if (!this.keep && !document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })) goLite();
        if (!this.keep) this.fine();
        return;
      }
      if (gl.isContextLost()) return;
      if (!this.keep) {
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        if (NO_CHIP.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) {
          this.gl = gl;
          this.off();
          if (this.guest) return;
          this.fine();
          goLite();
          return;
        }
      }
      const prog = gl.createProgram() as WebGLProgram;
      const parts = ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const).map(([type, src]) => {
        const sh = gl.createShader(type) as WebGLShader;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        gl.attachShader(prog, sh);
        return sh;
      });
      gl.linkProgram(prog);
      // Asking for the result would make the game wait for the compiler: look now and then instead.
      const side = this.keep ? null : gl.getExtension('KHR_parallel_shader_compile');
      const look = () => {
        if (this.stopped || gl.isContextLost()) return;
        if (side && !gl.getProgramParameter(prog, side.COMPLETION_STATUS_KHR)) {
          window.setTimeout(look, 30);
          return;
        }
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
        for (const sh of parts) gl.deleteShader(sh);
        this.set(gl, prog);
        if (!this.keep) this.onBack();
      };
      if (this.keep) look();
      else window.setTimeout(look, 0);
    } catch {
      this.prog = null;
    }
  }

  private set(gl: WebGL2RenderingContext, prog: WebGLProgram): void {
    gl.useProgram(prog);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    this.from(0);
    this.uE = gl.getUniformLocation(prog, 'E');
    this.uV = gl.getUniformLocation(prog, 'V');
    this.uP = gl.getUniformLocation(prog, 'P');
    this.uD = gl.getUniformLocation(prog, 'D');
    this.uR = gl.getUniformLocation(prog, 'R');
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(0);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.gl = gl;
    this.prog = prog;
    this.canvas.style.visibility = '';
    this.timer = null;
    this.timed = this.slow = 0;
    if (this.keep || this.born !== 0) return;
    // Some seconds of pictures that really came to the screen: the 3D view works on this phone.
    this.born = performance.now();
    let k = 0;
    const tick = () => {
      if (this.born < 0 || this.stopped) return;
      if (++k >= FINE_FRAMES && performance.now() - this.born > FINE_MS) this.fine();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** For good: flat arrows from now on. */
  off(): void {
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      gl.colorMask(true, true, true, true);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.prog = null;
    this.gl = null;
    this.stopped = true;
    this.timer = null;
    this.canvas.width = this.canvas.height = 1; // gives the memory back
  }

  /**
   * How long did the chip work on one of the first pictures? The very first one also prepares the program: it does not
   * count. `looks`: the game itself was free to look several times, so it was the chip that needed so long.
   */
  private look(): void {
    const gl = this.gl;
    const t = this.timer;
    if (!t || !gl || !this.prog || gl.isContextLost()) return;
    const ms = performance.now() - t.at;
    if (settling()) { // 3.0.1: right after an ad the chip has other things to do
      gl.deleteSync(t.mark);
      this.timer = null;
      return;
    }
    const done = gl.getSyncParameter(t.mark, gl.SYNC_STATUS) === gl.SIGNALED;
    if (!done && ms < 1500) {
      t.looks++;
      window.setTimeout(() => this.look(), 20);
      return;
    }
    gl.deleteSync(t.mark);
    this.timer = null;
    if (this.timed++ === 0) return;
    if (ms > SLOW_MS && t.looks >= 6) {
      if (++this.slow >= 2 || ms > SLOW_MS * 3) {
        this.slow = this.timed = 0;
        this.onSlow();
      }
    } else if (this.slow > 0) this.slow--;
  }

  /** The next flush() draws, even if nothing changed: a phone may drop the picture of an app that was in the background. */
  again(): void {
    this.lastKey = '';
  }

  begin(): void {
    this.n = 0;
    this.lift = 0;
    this.raised = MAX;
  }

  /** 3.0: the pieces that follow are in flight above all the others. */
  raise(): void {
    this.raised = this.n;
  }

  /** The next drawing starts at piece `k`. */
  private from(k: number): void {
    const gl = this.gl ?? (this.canvas.getContext('webgl2') as WebGL2RenderingContext);
    for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, FLOATS * 4, k * FLOATS * 4 + i * 16);
  }

  /** Adds a piece, in device pixels. `head`: from the middle of its base to its tip, `r` is half its width. */
  piece(ax: number, ay: number, bx: number, by: number, r: number, head: boolean, color: string, alpha: number, glow: number, glowColor: string): void {
    if (this.n >= MAX) return;
    const d = this.data;
    const i = this.n++ * FLOATS;
    const c = rgba(color);
    const g = glow > 0 ? rgba(glowColor) : c;
    d[i] = ax;
    d[i + 1] = ay;
    d[i + 2] = bx;
    d[i + 3] = by;
    d[i + 4] = r;
    d[i + 5] = head ? 1 : 0;
    d[i + 6] = alpha;
    d[i + 7] = 0;
    d[i + 8] = c[0];
    d[i + 9] = c[1];
    d[i + 10] = c[2];
    d[i + 11] = this.lift;
    d[i + 12] = g[0];
    d[i + 13] = g[1];
    d[i + 14] = g[2];
    d[i + 15] = glow;
  }

  /** 5.0: the feathers at the tail of an arrow: the end of its shaft, the way it points (length 1), half their width, in device pixels. */
  feathers(x: number, y: number, ux: number, uy: number, w: number, color: string, alpha: number, glow: number, glowColor: string): void {
    if (this.n >= MAX) return;
    const i = this.n * FLOATS;
    this.piece(x - ux * w * 1.25, y - uy * w * 1.25, x + ux * w * 1.05, y + uy * w * 1.05, w, false, color, alpha, glow, glowColor);
    const d = this.data;
    d[i + 5] = 3;
    for (let k = 8; k < 11; k++) d[i + k] += (1 - d[i + k]) * PALE;
  }

  /** Adds a cushion (a painted tile of a picture): its middle, half its side, the radius of its corners, all in device pixels. `white`: 0 to 1. */
  cushion(x: number, y: number, half: number, round: number, color: string, white: number, alpha: number): void {
    if (this.n >= MAX) return;
    const d = this.data;
    const i = this.n++ * FLOATS;
    const c = rgba(color);
    d[i] = d[i + 2] = x;
    d[i + 1] = d[i + 3] = y;
    d[i + 4] = half;
    d[i + 5] = 2;
    d[i + 6] = alpha;
    d[i + 7] = round;
    for (let k = 0; k < 3; k++) {
      d[i + 8 + k] = c[k] + (1 - c[k]) * white;
      d[i + 12 + k] = 0;
    }
    d[i + 11] = 0;
    d[i + 15] = 0;
  }

  /**
   * Draws every piece added since begin(). `cs`: size of a cell, `r`: radius of a tube, (ox, oy): shift of the whole board,
   * (ex, ey): where the eye is above the board.
   */
  flush(cs: number, r: number, drop: string, ox: number, oy: number, ex = 0, ey = 0): void {
    const gl = this.gl;
    if (!gl || !this.prog || gl.isContextLost()) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const len = this.n * FLOATS;
    const key = `${w},${h},${cs},${r},${drop},${ox},${oy},${this.n},${this.raised},${ex},${ey}`;
    if (key === this.lastKey) {
      let same = true;
      for (let i = 0; i < len; i++) {
        if (this.data[i] !== this.last[i]) {
          same = false;
          break;
        }
      }
      if (same) return;
    }
    this.lastKey = key;
    this.last = this.data.slice(0, len);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true);
    gl.colorMask(true, true, true, true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!this.n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.last);
    gl.uniform4f(this.uV, 2 / w, 2 / h, ox, oy);
    gl.uniform1f(this.uR, r);
    gl.uniform4f(this.uE, ex, ey, cs * 2.6, cs * 4.6);
    const c = rgba(drop);
    const low = Math.min(this.n, this.raised);
    let count = low;
    const pass = (kind: number, spread: number, sx: number, sy: number) => {
      gl.uniform4f(this.uP, kind, spread, sx, sy);
      if (count) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    };
    /** The arrows themselves: first the depth of every pixel, then its colour. */
    const solid = () => {
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false);
      gl.depthMask(true);
      gl.depthFunc(gl.GREATER);
      pass(2, 0, 0, 0);
      paint();
      pass(3, 0, 0, 0);
    };
    const paint = () => {
      gl.colorMask(true, true, true, true);
      gl.depthMask(false);
      gl.depthFunc(gl.GEQUAL);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    this.from(0);
    // Shadows: a wide one away from the lamp, a tight one all round. Then the glows.
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.uniform4f(this.uD, c[0], c[1], c[2], c[3]);
    pass(0, cs * 0.3, cs * 0.075, cs * 0.17);
    gl.uniform4f(this.uD, c[0], c[1], c[2], c[3] * 0.8);
    pass(0, cs * 0.1, cs * 0.01, cs * 0.03);
    pass(1, cs * 0.42, 0, 0);
    solid();
    if (this.n > low) {
      // 3.0: the arrows in flight: their shadow on everything below (the strongest piece wins here too), then themselves.
      this.from(low);
      count = this.n - low;
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false);
      gl.depthFunc(gl.GREATER);
      gl.uniform4f(this.uD, c[0], c[1], c[2], Math.min(1, c[3] * 1.25));
      pass(4, cs * 0.16, cs * 0.05, cs * 0.12);
      paint();
      pass(5, cs * 0.16, cs * 0.05, cs * 0.12);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      solid();
    }
    gl.blendFunc(gl.ONE, gl.ONE);
    if (!this.keep && !this.timer && this.timed < 12) {
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (mark) {
        this.timer = { mark, at: performance.now(), looks: 0 };
        window.setTimeout(() => this.look(), 20);
      }
    }
  }
}
