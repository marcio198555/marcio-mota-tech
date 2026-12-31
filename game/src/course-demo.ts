// 5.0: a page to look at a circuit (index.html?course=beach, never in the app or on the web site): &s=12&u=0&high=1.6&back=3.4&ahead=6&t=0
// or from above: &eye=x,y,z&look=x,y,z

import { Fleet } from './cars3d';
import { loadCourse } from './course-data';
import { Course3D } from './course3d';
import { Race, STEP, coinRows, still } from './kart';
import { KartShow } from './kart-show';
import type { CameraMode } from './kart-show';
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
  if (q.has('race')) {
    // eight drivers without a person: &cars=kart,gt&toys=fox,panda&speed=1&skill=.7
    const { info, road } = land;
    const cars = (q.get('cars') || 'kart,formula,gt,duck,buggy,retro,shark,monster').split(',');
    const toys = (q.get('toys') || 'fox,panda,lion,penguin,frog,robot,rabbit,koala').split(',');
    const race = new Race({ road, start: info.start, laps: info.laps, items: info.items, pads: info.pads, coins: [], speed: n('speed', 1), skill: n('skill', 0.8), help: 0.5, seed: n('seed', 4), drivers: toys.map((toy, i) => ({ toy, car: cars[i % cars.length], person: false })) });
    race.coins.push(...coinRows(road, race.line, info.start, info.items).map(([s, u]) => ({ s, u, gone: 0 })));
    land.line = race.line;
    const cast = new KartShow(show, land, new Fleet(stage.gl));
    await cast.load(race, (k) => (document.documentElement.dataset.at = k.toFixed(2)));
    stage.setLook(land.look);
    cast.me = cast.bodies[n('me', 7)];
    cast.mode = (q.get('view') || 'race') as CameraMode;
    const one = (dt: number) => {
      cast.before();
      race.step(() => still());
      for (const e of race.events) cast.happened(e, race);
      race.events.length = 0;
      cast.lamps = race.t < 0 ? Math.max(0, 5 - Math.ceil(-race.t * 1.6)) : race.t < 2 ? 6 : 0;
      cast.step(dt, race, 1);
    };
    const free = { on: false, me: null as V3[] | null };
    show.onFrame = (dt) => {
      if (free.on) for (let i = 0; i < Math.max(1, Math.round(dt / STEP)); i++) one(STEP);
      stage.filmed = filmLevel() > 0 && !q.has('plain');
      if (stage.filmed) {
        Object.assign(stage.glass().focus, { at: 6, zone: 90, blur: 0.5, wide: 5, glow: [0.34, 0.6] });
        stage.glass().rush = [cast.rush, 0.5, 0.52];
      }
    };
    show.camera = () => {
      stage.shift = [0, 0];
      cast.dress();
      return o.eye && o.look ? { eye: o.eye, look: o.look, focal: o.focal, near: 0.3, far: 420 } : cast.cam;
    };
    const ff = (secs: number) => {
      for (let i = 0; i < Math.round(secs / STEP); i++) {
        one(STEP);
        for (const b of cast.bodies) b.toy?.life.step(STEP);
        show.clock += STEP;
      }
      show.step(0);
      return cast.bodies.map((b) => `${b.kart.toy} ${b.kart.place} ${b.kart.way.toFixed(0)}`).join(', ');
    };
    /** Everybody at this place of the lap, at full speed. */
    const jump = (s: number, apart = 2.6) => race.karts.forEach((k) => {
      const way = s - info.start - k.i * apart;
      Object.assign(k, { s: road.wrap(s - k.i * apart), way, lap: Math.max(1, Math.floor(way / info.L) + 1), u: race.best(s - k.i * apart) + (k.i % 2 ? 0.9 : -0.9), v: 13, psi: 0, h: 0, air: false });
      race.t = Math.max(race.t, 1);
    });
    Object.assign(window, { __race: { race, cast, ff, free, stage, jump } });
  }
  if (!q.has('race')) show.play();
  else show.stop();
  Object.assign(window, { __course: { land, show, o } });
  document.documentElement.dataset.course = 'on';
}
