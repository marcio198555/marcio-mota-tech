// 3.0: the landscape behind the home screen has depth. Every picture of a 3D world comes with a small grey picture
// of its distances (white = near); when the phone is tilted, near things move more than far ones, like in a real
// little stage. Without a sensor (or on a computer) it sways softly for a while after the screen opens, and then
// rests: nothing is drawn as long as nothing moves.
// 5.0: and it lives. A second small picture says what moves in it (assets/worlds/m/<name>.webp: red = what the wind
// moves, green = water, blue = lamps and other lights); its figure breathes and blinks (LIVES in films-list.ts and
// assets/worlds/e/<name>.webp, the figure with its eyes shut). Wind comes in gusts that run over the land, a blink
// comes when it comes: nothing repeats itself. After a while without a touch only the figure goes on blinking.

import { glLost } from './trail'; // 3.0.2
import { whenBack } from './back'; // 3.0.1
import { DEEP, LIVES } from './films-list';
import { lite } from './lite';
import { calm } from './motion';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// The far picture is drawn a little larger, so that no empty edge ever shows. Six small steps find the point of the
// landscape that is seen through this pixel.
const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D a,d,l,e;uniform vec2 s;uniform vec4 w;uniform vec4 b,g;uniform vec2 f;
void main(){vec2 c=(v-.5)*.955+.5,u=c;for(int i=0;i<6;i++){float z=texture2D(d,u).r;u=mix(u,c+s*(z-.22),.7);}
vec3 m=texture2D(l,u).rgb*w.w;float t=w.x;
// a gust runs over the land from the left, never twice the same; small leaves tremble in it
float q=.32+.68*smoothstep(-.35,1.1,sin(u.x*2.3-t*.62+sin(t*.23)*1.7)+.55*sin(u.y*3.1+t*.37));
u+=m.r*q*vec2(.0052*sin(u.y*9.+t*1.35+sin(u.x*7.-t*.5)*1.4)+.0011*sin(u.x*61.+u.y*47.+t*4.1),.0016*sin(u.x*13.-t*1.1)+.0006*sin(u.x*53.-u.y*71.+t*3.7));
u+=m.g*vec2(.0026*sin(u.y*118.+t*1.7+sin(u.x*17.+t*.4)*1.5),.0011*sin(u.x*43.+u.y*60.-t*1.2));
vec2 k=(u-g.xy)/g.zw;float n=max(0.,1.-dot(k,k));u-=(u-g.xy)*n*w.y;
vec3 o=texture2D(a,u).rgb;
vec2 y=(u-b.xy)/b.zw;vec2 z=step(vec2(0.),y)*step(y,vec2(1.));vec4 h=texture2D(e,clamp(y,0.,1.));o=mix(o,h.rgb,h.a*f.x*z.x*z.y);
o*=1.+m.b*(.10*sin(t*1.9+u.x*21.+u.y*9.)+.07*sin(t*5.3+u.x*33.)+.05*sin(t*11.7-u.y*27.));
gl_FragColor=vec4(o,1.);}`;

/** Largest shift, as a part of the width and the height of the picture. */
const REACH_X = 0.03;
const REACH_Y = 0.012;
/** 5.0: seconds after the last touch until the wind lies down (then only the figure still blinks). */
const AWAKE = 45;

export function isDeep(name: string): boolean {
  return !lite() && !calm() && DEEP.indexOf(name) >= 0;
}

class Deep {
  readonly canvas = document.createElement('canvas');
  private gl: WebGLRenderingContext | null;
  private u: Record<'s' | 'w' | 'b' | 'g' | 'f', WebGLUniformLocation | null> = { s: null, w: null, b: null, g: null, f: null };
  private url = '';
  private name = '';
  /** The program is there. */
  private built = false;
  private ok = false;
  private raf = 0;
  private tex: (WebGLTexture | null)[] = [];
  private x = 0;
  private y = 0;
  private aim = { x: 0, y: 0 };
  private rest: { g: number; b: number } | null = null;
  private sensor = 0;
  private born = 0;
  private last = 0;
  /** 5.0: its life: how strong the wind is (0 to 1), its clock, the breath of the figure, its eyelids (0 open, 1 shut). */
  private alive = false;
  private wind = 0;
  private clock = 0;
  private lung = Math.random() * 6;
  private lid = 0;
  /** Seconds of the running blink, or -1; how often it still closes its eyes now. */
  private wink = -1;
  private winks = 0;
  private nextWink = 0;
  private touched = 0;

  constructor() {
    const c = this.canvas;
    c.className = 'bd-pic bd-deep';
    c.width = 720;
    c.height = 1440;
    this.gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    c.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      glLost(c, true); // 3.0.2
      this.ok = this.built = false;
      c.classList.remove('on');
      c.hidden = true; // 3.0.1: the plain picture under it, at once
    });
    // 3.0.1: the memory is back (after an ad, for example): program and pictures again. Without this the home screen
    // had a black landscape until the next start.
    c.addEventListener('webglcontextrestored', () => {
      glLost(c, false); // 3.0.2
      if (!this.gl) return;
      this.tex = [];
      this.setup(this.gl);
      this.back();
    });
    whenBack(() => {
      if (this.ok && c.classList.contains('on')) this.draw(); // its last picture may be gone
    });
    if (this.gl) this.setup(this.gl);
    window.addEventListener('deviceorientation', (e) => this.felt(e), { passive: true });
    document.addEventListener('pointerdown', () => this.touch(), { passive: true });
  }

  /** The same landscape again, if the home screen is there. */
  back(): void {
    const c = this.canvas;
    const home = () => !!c.parentElement?.classList.contains('at-home');
    if (this.url && home()) void this.show(this.url, this.name).then((ok) => c.classList.toggle('on', ok && home()));
  }

  private setup(gl: WebGLRenderingContext): void {
    const p = gl.createProgram();
    if (!p) return void (this.gl = null);
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(kind);
      if (!s) return void (this.gl = null);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return void (this.gl = null);
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    ['a', 'd', 'l', 'e'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i));
    for (const n of ['s', 'w', 'b', 'g', 'f'] as const) this.u[n] = gl.getUniformLocation(p, n);
    this.built = true;
  }

  /** Shows picture and distances of one landscape; false when this phone cannot. */
  async show(url: string, name: string): Promise<boolean> {
    if (!this.gl) return false;
    if (this.url === url && this.ok) return this.wake(), true;
    this.url = url;
    this.name = name;
    this.ok = false;
    if (!this.built) return false; // 3.0.1: it comes back by itself
    const load = async (u: string) => {
      const i = new Image();
      i.decoding = 'async';
      i.src = u;
      await i.decode();
      return i;
    };
    const life = LIVES[name];
    const more = async (u: string, there: boolean) => (there ? load(u).catch(() => null) : null);
    try {
      const all = await Promise.all([load(url), load(`assets/worlds/d/${name}.webp`), more(`assets/worlds/m/${name}.webp`, !!life), more(`assets/worlds/e/${name}.webp`, !!life?.eyes)]);
      const gl = this.gl;
      if (this.url !== url || !this.built || gl.isContextLost()) return false;
      all.forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        if (this.tex[i]) gl.deleteTexture(this.tex[i]);
        gl.bindTexture(gl.TEXTURE_2D, (this.tex[i] = gl.createTexture()));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        const kind = i === 3 ? gl.RGBA : gl.RGB;
        if (im) gl.texImage2D(gl.TEXTURE_2D, 0, kind, kind, gl.UNSIGNED_BYTE, im);
        else gl.texImage2D(gl.TEXTURE_2D, 0, kind, 1, 1, 0, kind, gl.UNSIGNED_BYTE, new Uint8Array(4)); // nothing moves there
      });
      const eyes = all[3] ? life?.eyes : undefined;
      gl.uniform4f(this.u.b, eyes?.[0] ?? 0, eyes?.[1] ?? 0, eyes?.[2] ?? 1, eyes?.[3] ?? 1);
      const g = life?.chest;
      gl.uniform4f(this.u.g, g?.[0] ?? 0, g?.[1] ?? 0, g?.[2] ?? 1e-3, g?.[3] ?? 1e-3);
      this.alive = !!all[2];
      this.ok = true;
      this.canvas.width = 720;
      this.canvas.height = 1440;
      this.canvas.hidden = false;
      this.x = this.y = this.wind = this.clock = this.lid = 0;
      this.wink = -1;
      this.nextWink = 2.2 + Math.random() * 2;
      this.draw();
      this.wake();
      return true;
    } catch {
      return false;
    }
  }

  /** 3.0.1: during an ad: neither picture nor textures in memory. */
  release(): void {
    this.sleep();
    this.canvas.classList.remove('on');
    this.ok = false;
    this.canvas.width = this.canvas.height = 1;
    for (const t of this.tex) this.gl?.deleteTexture(t);
    this.tex = [];
  }

  /** It sways again for a while (the screen just opened, or somebody touched it). */
  wake(): void {
    this.born = this.touched = performance.now();
    this.go();
  }

  /** 5.0: somebody is there: the wind goes on. */
  private touch(): void {
    if (!this.ok || !this.alive || !this.canvas.classList.contains('on')) return;
    this.touched = performance.now();
    this.go();
  }

  sleep(): void {
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.later);
    this.raf = 0;
  }
  private later = 0;

  private felt(e: DeviceOrientationEvent): void {
    if (e.gamma === null || e.beta === null || !this.ok || !this.canvas.isConnected) return;
    // However the phone is held is "straight": the middle follows the hand slowly.
    const r = (this.rest ??= { g: e.gamma, b: e.beta });
    let g = e.gamma - r.g;
    if (g > 90) g -= 180;
    if (g < -90) g += 180;
    r.g += g * 0.012;
    r.b += (e.beta - r.b) * 0.012;
    this.aim.x = Math.max(-1, Math.min(1, g / 16));
    this.aim.y = Math.max(-1, Math.min(1, (e.beta - r.b) / 18));
    this.sensor = performance.now();
    if (Math.abs(this.aim.x - this.x) + Math.abs(this.aim.y - this.y) > 0.02) this.go();
  }

  private go(): void {
    if (this.raf || !this.ok) return;
    window.clearTimeout(this.later);
    const step = (t: number) => {
      this.raf = 0;
      if (!this.ok || !this.canvas.isConnected || document.hidden || calm() || !this.canvas.classList.contains('on') && t - this.born > 4000) return;
      const age = (t - this.born) / 1000;
      const own = t - this.sensor > 700;
      const swing = own ? Math.max(0, 1 - Math.max(0, age - 9) / 5) : 0;
      const tx = own ? Math.sin(age * 0.8) * 0.75 * swing : this.aim.x;
      const ty = own ? Math.sin(age * 0.53) * 0.5 * swing : this.aim.y;
      const turning = swing > 0 || Math.abs(tx - this.x) + Math.abs(ty - this.y) > 0.004;
      // wind and water alone need only thirty pictures a second
      if (!turning && this.alive && t - this.last < 30) return void (this.raf = requestAnimationFrame(step));
      const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
      this.last = t;
      const k = 1 - Math.exp(-dt * 7);
      this.x += (tx - this.x) * k;
      this.y += (ty - this.y) * k;
      const living = this.live(dt, (t - this.touched) / 1000);
      this.draw();
      if (turning || living) this.raf = requestAnimationFrame(step);
      else if (this.alive) this.later = window.setTimeout(() => this.go(), Math.max(60, this.nextWink * 1000)); // asleep until the next blink
    };
    this.raf = requestAnimationFrame(step);
  }

  /** 5.0: wind, breath and eyelids `dt` seconds on; true while something of it moves. */
  private live(dt: number, idle: number): boolean {
    if (!this.alive) return false;
    const want = idle < AWAKE ? 1 : 0;
    this.wind += (want - this.wind) * (1 - Math.exp(-dt * 0.8));
    if (!want && this.wind < 0.01) this.wind = 0;
    this.clock += dt * (0.86 + 0.14 * Math.sin(this.clock * 0.19));
    // breathing in is quicker than breathing out, and no breath is as long as the one before
    this.lung += dt * (1.45 + 0.35 * Math.sin(this.clock * 0.31) + 0.35 * Math.cos(this.lung));
    if (this.wink < 0) {
      this.nextWink -= dt;
      if (this.nextWink <= 0) {
        this.wink = 0;
        this.winks = Math.random() < 0.22 ? 2 : 1;
      }
    }
    if (this.wink >= 0) {
      this.wink += dt;
      const w = this.wink;
      this.lid = w < 0.07 ? w / 0.07 : w < 0.12 ? 1 : Math.max(0, 1 - (w - 0.12) / 0.13);
      if (w > 0.27) {
        this.lid = 0;
        this.wink = -1;
        this.nextWink = --this.winks > 0 ? 0.09 : 2.4 + Math.random() * 4.6;
      }
    }
    return this.wind > 0 || this.wink >= 0;
  }

  private draw(): void {
    const gl = this.gl;
    if (!gl || !this.ok) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.s, -this.x * REACH_X, -this.y * REACH_Y);
    gl.uniform4f(this.u.w, this.clock, Math.sin(this.lung) * 0.011 * this.wind, 0, this.wind);
    gl.uniform2f(this.u.f, this.lid * this.lid * (3 - 2 * this.lid), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

let one: Deep | null = null;

/** Depth for the picture `img` that is shown in `box`; the plain picture stays under it and is what everybody else sees. */
export function deepen(box: HTMLElement, img: HTMLImageElement, name: string, url: string): void {
  if (!isDeep(name)) return flatten();
  one ??= new Deep();
  const d = one;
  if (d.canvas.previousElementSibling !== img) img.after(d.canvas);
  void d.show(url, name).then((ok) => d.canvas.classList.toggle('on', ok && box.classList.contains('at-home')));
}

/** 3.0.1: during an ad (`on`), and after it: the landscape of the home screen gets its depth back when it is there. */
export function restDeep(on: boolean): void {
  if (!one) return;
  if (on) one.release();
  else one.back();
}

export function flatten(): void {
  if (!one) return;
  one.canvas.classList.remove('on');
  one.sleep();
}
