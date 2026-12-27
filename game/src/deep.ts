// 3.0: the landscape behind the home screen has depth. Every picture of a 3D world comes with a small grey picture
// of its distances (white = near); when the phone is tilted, near things move more than far ones, like in a real
// little stage. Without a sensor (or on a computer) it sways softly for a while after the screen opens, and then
// rests: nothing is drawn as long as nothing moves.

import { glLost } from './trail'; // 3.0.2
import { whenBack } from './back'; // 3.0.1
import { DEEP } from './films-list';
import { lite } from './lite';
import { calm } from './motion';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// The far picture is drawn a little larger, so that no empty edge ever shows. Six small steps find the point of the
// landscape that is seen through this pixel.
const FRAG = `precision mediump float;varying vec2 v;uniform sampler2D a,d;uniform vec2 s;
void main(){vec2 c=(v-.5)*.955+.5,u=c;for(int i=0;i<6;i++){float z=texture2D(d,u).r;u=mix(u,c+s*(z-.22),.7);}gl_FragColor=texture2D(a,u);}`;

/** Largest shift, as a part of the width and the height of the picture. */
const REACH_X = 0.03;
const REACH_Y = 0.012;

export function isDeep(name: string): boolean {
  return !lite() && !calm() && DEEP.indexOf(name) >= 0;
}

class Deep {
  readonly canvas = document.createElement('canvas');
  private gl: WebGLRenderingContext | null;
  private u: WebGLUniformLocation | null = null;
  private url = '';
  private dist = '';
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
  }

  /** The same landscape again, if the home screen is there. */
  back(): void {
    const c = this.canvas;
    const home = () => !!c.parentElement?.classList.contains('at-home');
    if (this.url && home()) void this.show(this.url, this.dist).then((ok) => c.classList.toggle('on', ok && home()));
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
    gl.uniform1i(gl.getUniformLocation(p, 'a'), 0);
    gl.uniform1i(gl.getUniformLocation(p, 'd'), 1);
    this.u = gl.getUniformLocation(p, 's');
    this.built = true;
  }

  /** Shows picture and distances of one landscape; false when this phone cannot. */
  async show(url: string, dist: string): Promise<boolean> {
    if (!this.gl) return false;
    if (this.url === url && this.ok) return this.wake(), true;
    this.url = url;
    this.dist = dist;
    this.ok = false;
    if (!this.built) return false; // 3.0.1: it comes back by itself
    const load = async (u: string) => {
      const i = new Image();
      i.decoding = 'async';
      i.src = u;
      await i.decode();
      return i;
    };
    try {
      const [a, d] = await Promise.all([load(url), load(dist)]);
      const gl = this.gl;
      if (this.url !== url || !this.built || gl.isContextLost()) return false;
      [a, d].forEach((im, i) => {
        gl.activeTexture(i ? gl.TEXTURE1 : gl.TEXTURE0);
        if (this.tex[i]) gl.deleteTexture(this.tex[i]);
        gl.bindTexture(gl.TEXTURE_2D, (this.tex[i] = gl.createTexture()));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      });
      this.ok = true;
      this.canvas.width = 720;
      this.canvas.height = 1440;
      this.canvas.hidden = false;
      this.x = this.y = 0;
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
    this.born = performance.now();
    this.go();
  }

  sleep(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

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
    const step = (t: number) => {
      this.raf = 0;
      if (!this.ok || !this.canvas.isConnected || document.hidden || calm()) return;
      const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
      this.last = t;
      const age = (t - this.born) / 1000;
      const own = t - this.sensor > 700;
      const swing = own ? Math.max(0, 1 - Math.max(0, age - 9) / 5) : 0;
      const tx = own ? Math.sin(age * 0.8) * 0.75 * swing : this.aim.x;
      const ty = own ? Math.sin(age * 0.53) * 0.5 * swing : this.aim.y;
      const k = 1 - Math.exp(-dt * 7);
      this.x += (tx - this.x) * k;
      this.y += (ty - this.y) * k;
      this.draw();
      if (swing > 0 || Math.abs(tx - this.x) + Math.abs(ty - this.y) > 0.004) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  private draw(): void {
    const gl = this.gl;
    if (!gl || !this.ok) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u, -this.x * REACH_X, -this.y * REACH_Y);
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
  void d.show(url, `assets/worlds/d/${name}.webp`).then((ok) => d.canvas.classList.toggle('on', ok && box.classList.contains('at-home')));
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
