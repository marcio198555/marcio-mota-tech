// 5.0: a page to look at a circuit (index.html?course=beach, never in the app or on the web site): &s=12&u=0&high=1.6&back=3.4&ahead=6&t=0
// or from above: &eye=x,y,z&look=x,y,z

import { loadCourse } from './course-data';
import { Course3D } from './course3d';
import { ToyShow, allowAnyChip, filmLevel, toyStage } from './toy-show';
import type { V3 } from './toy3d';

export async function courseDemo(host: HTMLElement): Promise<void> {
  allowAnyChip();
  const q = new URLSearchParams(location.search);
  const n = (k: string, v: number) => (q.has(k) ? Number(q.get(k)) : v);
  const page = document.createElement('div');
  page.style.cssText = 'position:fixed;inset:0;z-index:60;background:#9fd8f5;overflow:hidden';
  host.append(page);
  const stage = toyStage();
  if (!stage) return;
  stage.ready(true);
  const show = new ToyShow(page, stage);
  show.open = false;
  const land = new Course3D(stage.gl, await loadCourse(q.get('course') || 'beach'));
  land.build();
  stage.land3 = land;
  const o = { s: n('s', land.info.start - 6), u: n('u', 0), high: n('high', 1.7), back: n('back', 3.6), ahead: n('ahead', 7), v: n('v', 0), focal: n('focal', 0.82), eye: q.get('eye')?.split(',').map(Number) as V3 | undefined, look: q.get('look')?.split(',').map(Number) as V3 | undefined };
  show.onFrame = (dt) => {
    o.s += o.v * dt;
    stage.filmed = filmLevel() > 0 && !q.has('plain');
    if (stage.filmed) Object.assign(stage.glass().focus, { at: 9, zone: 200, blur: 0, wide: 6, glow: [0.3, 0.6] });
  };
  show.camera = () => {
    stage.shift = [0, 0];
    if (o.eye && o.look) return { eye: o.eye, look: o.look, focal: o.focal, near: 0.3, far: 420 };
    const eye: V3 = [0, 0, 0];
    const look: V3 = [0, 0, 0];
    land.road.place(o.s - o.back, o.u, o.high, eye);
    land.road.place(o.s + o.ahead, o.u, 0.5, look);
    return { eye, look, focal: o.focal, near: 0.3, far: 420 };
  };
  show.play();
  Object.assign(window, { __course: { land, show, o } });
  document.documentElement.dataset.course = 'on';
}
