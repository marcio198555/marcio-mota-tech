// 5.0: pictures of cars and items without anything around them, for buttons and lists (index.html?shot=i_arrow&yaw=..&pitch=..&far=..,
// never in the app or on the web site; tools/lands/shots.py takes them).

import { Fleet, carShown } from './cars3d';
import type { Air } from './cars3d';
import { GARAGE_LOOK } from './showroom';
import { places, program, viewOf } from './toy3d';

export async function shotDemo(host: HTMLElement): Promise<void> {
  const q = new URLSearchParams(location.search);
  const c = document.createElement('canvas');
  c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99';
  document.documentElement.style.background = document.body.style.background = 'transparent';
  host.style.cssText = 'background:transparent';
  for (const e of Array.from(host.children)) (e as HTMLElement).style.display = 'none';
  host.append(c);
  const gl = c.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true }) as WebGL2RenderingContext;
  void [GARAGE_LOOK, places, program];
  const fleet = new Fleet(gl);
  const grain = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, grain);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 128]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const dark = gl.createTexture();
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, dark);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 4, 4);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const air: Air = { sunTo: [-0.45, 0.72, 0.53], sun: [2.6, 2.5, 2.3], sky: [[0.85, 0.93, 1.0], [0.42, 0.68, 1.0], [0.16, 0.42, 0.92]], ground: [0.52, 0.5, 0.48], cloud: [1, 1, 1], top: [1.15, 1.2, 1.3], low: [0.72, 0.7, 0.68], room: [0, 0, 0] };
  /** Draws these (key, x, y, turn, size), seen from there. */
  const draw = async (list: [string, number, number, number, number, number?][], cam: { yaw: number; pitch: number; far: number; y: number; focal: number }, w: number, h: number) => {
    await Promise.all(list.map(([k]) => fleet.load(k)));
    c.width = w;
    c.height = h;
    const [a, b] = [(cam.yaw * Math.PI) / 180, (cam.pitch * Math.PI) / 180];
    const view = new Float32Array(16);
    const eye: [number, number, number] = [Math.sin(a) * Math.cos(b) * cam.far, cam.y + Math.sin(b) * cam.far, Math.cos(a) * Math.cos(b) * cam.far];
    viewOf({ eye, look: [0, cam.y, 0], focal: cam.focal, near: 0.2, far: 60 }, w / h, view);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    const cars = list.map(([k, x, y, turn, size, roll]) => carShown(k, size, { x, y: y - size, z: 0, yaw: (turn * Math.PI) / 180, roll: ((roll ?? 0) * Math.PI) / 180, level: 0, steer: 0.3 }));
    const o = { grain, time: 0, tall: h, shade: (u: Record<string, WebGLUniformLocation | null>) => {
      gl.uniform1i(u.uShade, 6);
      gl.uniform4f(u.uCast, 1, 1, 1, 0);
    } };
    fleet.draw(cars, air, view, [0, 0], [1e9, 0], eye, o);
    fleet.draw(cars, air, view, [0, 0], [1e9, 0], eye, { ...o, glass: true });
    gl.finish();
    return c.toDataURL('image/png');
  };
  Object.assign(window, { __shot: draw });
  document.documentElement.dataset.shot = q.get('shot') || 'on';
}
