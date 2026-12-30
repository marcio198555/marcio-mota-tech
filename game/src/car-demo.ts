// 5.0: a page to look at the racing cars (index.html?cars=formula, never in the app or on the web site): ?yaw=-36&pitch=12&far=5&toy=fox&bare

import { carShown } from './cars3d';
import { GARAGE_LOOK, Showroom, stack, wallPaper } from './showroom';
import { ToyShow, allowAnyChip, fetchToyData, filmLevel, toyStage } from './toy-show';
import { Orbit } from './orbit';

const RAD = Math.PI / 180;

export async function carDemo(host: HTMLElement): Promise<void> {
  allowAnyChip();
  const q = new URLSearchParams(location.search);
  const n = (k: string, v: number) => (q.has(k) ? Number(q.get(k)) : v);
  const page = document.createElement('div');
  page.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0c1022;overflow:hidden;touch-action:none';
  host.append(page);
  const stage = toyStage();
  if (!stage) return;
  stage.ready(true);
  const show = new ToyShow(page, stage);
  show.open = false;
  const room = new Showroom(stage.gl);
  await document.fonts.load('900 100px Nunito');
  room.build(wallPaper('Nunito, sans-serif'));
  (stage as { land3: unknown }).land3 = room;
  stage.setLook(GARAGE_LOOK);
  const cam = new Orbit();
  cam.focal = n('focal', 1.35);
  cam.set({ x: 0, y: n('y', -0.62), z: 0, yaw: n('yaw', -36) * RAD, pitch: n('pitch', 12) * RAD, far: n('far', 6.2) });
  const keys = (q.get('cars') || 'formula').split(',');
  const key = keys[0];
  const size = n('size', 0.6);
  const car = carShown(key, size, { y: -0.94, level: n('level', 0), steer: n('steer', 0.32) });
  await Promise.all([...keys, 'w_slick', 'w_sport'].map((k) => room.fleet.load(k)));
  room.cars = [car, ...stack('w_slick', -4.4, -5.6, 0.62, 4), ...stack('w_sport', -5.7, -4.2, 0.55, 3), ...stack('w_slick', 5.0, -5.2, 0.62, 3)];
  if (keys.length > 1) {
    // several in rows, all turned by `cy` (wheels: 1 = rolled on their side of the axle)
    const cols = n('cols', 5);
    room.cars = keys.map((k, i) => carShown(k, size, { x: ((i % cols) - (Math.min(cols, keys.length) - 1) / 2) * n('gap', 1.4), z: -Math.floor(i / cols) * n('deep', 0), y: -0.94 + Math.floor(i / cols) * n('high', 0), yaw: n('cy', 0) * RAD, level: n('level', 0), steer: n('steer', 0.32) }));
  }
  if (!q.has('bare') && keys.length < 2) {
    const data = await fetchToyData(q.get('toy') || 'fox');
    const seat = room.fleet.models.get(key)?.seat ?? [0.25, 0];
    const toy = data && show.add(data, { scale: 0.4, x: 0, z: seat[1] * size, y: -0.94 + seat[0] * size });
    if (toy) {
      toy.bare = true;
      toy.life.drive = { steer: n('steer', 0.32) * 1.6, push: 0 };
    }
  }
  show.camera = () => {
    stage.shift = [0, n('lift', 0)];
    return cam.camera();
  };
  show.onFrame = () => {
    cam.w = show.width;
    cam.h = show.height;
    room.tall = stage.canvas.height;
    stage.filmed = filmLevel() > 0 && !q.has('plain');
    if (stage.filmed) Object.assign(stage.glass().focus, { at: cam.far, zone: 1.6, blur: 0.9, wide: 9, glow: [0.34, 0.6] });
  };
  show.play();
  Object.assign(window, { __cars: { room, cam, show, car } });
  document.documentElement.dataset.cars = 'on';
}
