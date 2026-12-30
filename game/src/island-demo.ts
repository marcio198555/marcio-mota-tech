// 5.0: a page to look at the island while it is being made (index.html?island, never in the app or on the web site).

import { Island3D } from './island3d';
import { IslandLife } from './island-life';
import { ToyShow, allowAnyChip, toyStage } from './toy-show';
import { toyKeys } from './toy-data';
import type { Camera } from './toy3d';

export async function islandDemo(host: HTMLElement): Promise<void> {
  allowAnyChip();
  const q = new URLSearchParams(location.search);
  const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);
  const page = document.createElement('div');
  page.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0c1022;overflow:hidden;touch-action:none';
  const info = document.createElement('div');
  info.style.cssText = 'position:absolute;left:8px;top:8px;z-index:30;color:#fff;font:600 12px ui-monospace,monospace;white-space:pre;pointer-events:none;text-shadow:0 1px 2px #000';
  page.append(info);
  host.append(page);
  const stage = toyStage();
  if (!stage) return void (info.textContent = 'no WebGL 2 here');
  stage.ready(true);
  const land = new Island3D(stage.gl);
  stage.land3 = land;
  const show = new ToyShow(page, stage);
  show.open = false;
  const at = { yaw: num('yaw', 0), pitch: num('pitch', 30), far: num('far', 36), x: num('x', 0), y: num('y', -1), z: num('z', 0), focal: num('focal', 0.78) };
  const RAD = Math.PI / 180;
  show.camera = (): Camera => {
    stage.shift = [0, num('shift', 0)];
    const [a, p] = [at.yaw * RAD, at.pitch * RAD];
    return { eye: [at.x + at.far * Math.sin(a) * Math.cos(p), at.y + at.far * Math.sin(p), at.z + at.far * Math.cos(a) * Math.cos(p)], look: [at.x, at.y, at.z], focal: at.focal };
  };
  stage.night = num('night', 0);
  const ok = await land.open(q.get('season') || 'island').catch((e) => void (info.textContent = String(e)));
  if (!ok || !land.info || !land.map) return void (info.textContent += ' no island');
  stage.setLook(land.look(stage.night));
  const life = new IslandLife(land.info, land.map);
  life.night = stage.night;
  life.settle(q.has('few') ? toyKeys().slice(0, Number(q.get('few'))) : toyKeys().filter((k) => land.has(k)), {}, 5);
  land.figures = life.all;
  if (q.has('party')) life.dance(true);
  for (let i = 0; i < num('ahead', 0) * 20; i++) life.step(0.05);
  let last: [number, number] | null = null;
  page.addEventListener('pointerdown', (e) => (last = [e.clientX, e.clientY]));
  page.addEventListener('pointerup', () => (last = null));
  page.addEventListener('pointermove', (e) => {
    if (!last) return;
    at.yaw -= (e.clientX - last[0]) * 0.3;
    at.pitch = Math.max(4, Math.min(85, at.pitch + (e.clientY - last[1]) * 0.2));
    last = [e.clientX, e.clientY];
  });
  page.addEventListener('wheel', (e) => (at.far = Math.max(2, Math.min(60, at.far * Math.exp(e.deltaY * 0.001)))));
  show.onFrame = (dt) => {
    if (!q.has('still')) {
      life.beat += dt * 2;
      life.step(dt);
    }
    land.tall = stage.canvas.height;
    land.beam += dt * 0.5;
    if (!q.has('clean')) info.textContent = `${Math.round(land.stats.triangles / 1000)}k triangles, ${land.stats.calls} calls, toys ${land.folkStats.shown}`;
  };
  Object.assign(window, { __isle: { land, life, at, show, stage } });
  show.play();
}
