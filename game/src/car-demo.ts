// 5.0: a page to look at the racing cars (index.html?cars=formula, never in the app or on the web site): ?yaw=-36&pitch=12&far=5&toy=fox&bare

import { crew, fit, grips, measure } from './car-crew';
import { carShown } from './cars3d';
import { GARAGE_LOOK, Showroom, TABLE_Y } from './showroom';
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
  await room.load();
  room.build();
  (stage as { land3: unknown }).land3 = room;
  stage.setLook(GARAGE_LOOK);
  const cam = new Orbit();
  cam.focal = n('focal', 1.35);
  cam.set({ x: 0, y: n('y', -0.62), z: 0, yaw: n('yaw', -36) * RAD, pitch: n('pitch', 12) * RAD, far: n('far', 6.2) });
  const keys = (q.get('cars') || 'formula').split(',');
  const key = keys[0];
  const size = n('size', 0.6);
  const who = crew(q.get('toy') || 'fox');
  const car = carShown(key, size, { y: TABLE_Y, level: n('level', 0), steer: n('steer', 0.32), load: new Float32Array(4).fill(0.035), ...(q.has('bare') ? {} : who) });
  await Promise.all(keys.map((k) => room.fleet.load(k)));
  room.rich = n('rich', 2);
  room.cars = [car];
  if (keys.length > 1) {
    // several in rows, all turned by `cy` (wheels: 1 = rolled on their side of the axle)
    const cols = n('cols', 5);
    room.cars = keys.map((k, i) => carShown(k, size, { x: ((i % cols) - (Math.min(cols, keys.length) - 1) / 2) * n('gap', 1.4), z: -Math.floor(i / cols) * n('deep', 0), y: TABLE_Y + Math.floor(i / cols) * n('high', 0), yaw: n('cy', 0) * RAD, level: n('level', 0), steer: n('steer', 0.32) }));
  }
  if (!q.has('bare') && keys.length < 2) {
    const data = await fetchToyData(q.get('toy') || 'fox');
    const seat = room.fleet.models.get(key)?.seat ?? [0.25, 0];
    const toy = data && show.add(data, { scale: 0.4, x: 0, z: seat[1] * size, y: TABLE_Y + seat[0] * size });
    if (data) measure(data);
    if (toy) {
      toy.bare = true;
      const hands = [0, 0, 0, 0, 0, 0];
      const m = room.fleet.models.get(key);
      toy.life.drive = { steer: n('steer', 0.32) * 1.6, push: 0, hands };
      car.helm = n('helm', car.steer * 1.55);
      if (m) {
        car.reach = fit(q.get('toy') || 'fox', m);
        grips(m, car, hands);
      }
      if (q.has('look')) window.setInterval(() => toy.life.look(n('look', 0), n('looky', 0), 0.6), 500);
    }
  }
  show.camera = () => {
    stage.shift = room.shift = [0, n('lift', 0)];
    return (room.camera = cam.camera());
  };
  show.onFrame = () => {
    cam.w = show.width;
    cam.h = show.height;
    room.tall = stage.canvas.height;
    stage.filmed = filmLevel() > 0 && !q.has('plain');
    if (stage.filmed) Object.assign(stage.glass().focus, { at: n('at', cam.far), zone: n('zone', 1.6), blur: n('blur', 0.9), wide: n('wide', 9), glow: [0.34, 0.6] });
  };
  show.play();
  Object.assign(window, { __cars: { room, cam, show, car } });
  document.documentElement.dataset.cars = 'on';
}
