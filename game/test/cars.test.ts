// The cars: every file fits the loader (an old one would be a black box in the garage and in the races), every car has all its parts,
// and the springs stay calm whatever happens to a car.
import { unpack } from '../src/cars3d';
import { CARS } from '../src/kart';
import { Ride, bumps } from '../src/kart-ride';
declare const process: { exit(code: number): never };
const node = (name: string): Promise<unknown> => import('node:' + name);
const { readFileSync, readdirSync } = (await node('fs')) as { readFileSync(p: string): Uint8Array; readdirSync(p: string): string[] };
const { gunzipSync } = (await node('zlib')) as { gunzipSync(b: Uint8Array): Uint8Array };
let bad = 0;
const ok = (c: boolean, text: string) => {
  if (!c) {
    bad++;
    console.log('  FAIL ' + text);
  }
};
const DIR = 'assets/cars/';
const files = readdirSync(DIR).filter((f) => f.endsWith('.bin')).map((f) => f.slice(0, -4));
const seen = new Map<string, ReturnType<typeof unpack>>();
for (const name of files) {
  if (name.startsWith('garage')) continue;
  try {
    const m = unpack(new Uint8Array(gunzipSync(readFileSync(`${DIR}${name}.bin`))));
    seen.set(name, m);
    m.sizes.forEach((s, i) => {
      const n = m.info.parts[i].v;
      let top = 0;
      for (const x of s.index) top = Math.max(top, x);
      const b = new Uint8Array(s.points);
      let [stuff, open] = [0, 0];
      for (let k = 0; k < n; k++) {
        stuff = Math.max(stuff, b[k * 20 + 7]);
        open += b[k * 20 + 15] / 255 / n;
      }
      ok(b.length === n * 20 && top < n, `${name}: size ${i} has ${n} points, but point ${top} is asked for`);
      ok(stuff <= 14, `${name}: size ${i} is made of something unknown (${stuff})`);
      ok(open > 0.2, `${name}: size ${i} is dark (${open.toFixed(2)})`);
      ok(s.index.length / 3 < 70000, `${name}: size ${i} has ${s.index.length / 3} triangles`);
    });
    const { foot } = m.info;
    ok(m.rest.length === (foot ? foot[0] * foot[1] : 0), `${name}: ${m.rest.length} bytes are left over`);
  } catch (e) {
    ok(false, `${name} does not open: ${String(e).slice(0, 120)}`);
  }
}
for (const key of Object.keys(CARS)) {
  const m = seen.get(key);
  ok(!!m, `${key} is there`);
  if (!m) continue;
  const { info } = m;
  ok(info.wheels?.length === 2 && info.wheels.every((w) => w.length === 11 && seen.has(w[0])), `${key} has its wheels`);
  ok(!!info.foot && !!info.seat && !!info.helm && info.parts.some((p) => p.helm), `${key}: shade below, seat, steering wheel`);
  ok(!!info.fire?.length, `${key}: pipes`);
}
for (const f of ['i_glove', 'i_coin', 'i_podium', 'i_cup', 'garage', 'garage.sky']) ok(files.includes(f), `${f} is there`);

// springs
const wheels = [{ x: 0.62, z: 0.6, r: 0.26 }, { x: 0.64, z: -0.62, r: 0.3 }].map((w) => ({ ...w, model: '', y: 0, w: 0.1, steer: false, arch: [1, 0, 0, 0] }));
const drive = (secs: number, of: (t: number) => { v?: number; right?: number; ahead?: number; air?: boolean; rough?: boolean; idle?: number; dt?: number }, after = (_r: Ride, _t: number) => {}) => {
  const r = new Ride();
  let s = 0;
  for (let t = 0; t < secs; ) {
    const o = of(t);
    const dt = o.dt ?? 1 / 60;
    s += (o.v ?? 0) * dt;
    r.step(dt, 0.6, { wheels, ground: (x, z) => bumps(s + z, -x, !!o.rough, 0), air: !!o.air, right: o.right ?? 0, ahead: o.ahead ?? 0, idle: o.idle ?? 0, time: t, much: 1, steer: 0 });
    after(r, t);
    t += dt;
  }
  return r;
};
let wild = 0;
drive(40, (t) => ({ v: 14, right: 15 * Math.sign(Math.sin(t * 7)), ahead: 30 * Math.sign(Math.sin(t * 11)), air: Math.sin(t * 2.3) > 0.7, rough: Math.sin(t) > 0, dt: t % 1 < 0.1 ? 0.12 : 1 / 60 }), (r) => {
  for (const v of [...r.shown, ...r.drop, ...r.load, r.helm]) if (!Number.isFinite(v)) wild = 1e9;
  wild = Math.max(wild, Math.abs(r.shown[0]) / 0.1, Math.abs(r.shown[1]) / 0.2, Math.abs(r.shown[2]) / 0.16, ...[...r.drop].map((d) => Math.abs(d) / 0.32), ...[...r.load].map((l) => Math.abs(l - 0.045) / 0.045));
});
ok(wild <= 1, `springs go too far: ${wild.toFixed(2)}`);
const rest = drive(6, (t) => (t < 1.5 ? { v: 14, right: 12, rough: true } : {}));
ok(Math.abs(rest.shown[1]) < 0.01 && Math.abs(rest.shown[0]) < 0.012, 'a car comes to rest');
const bend = drive(3, () => ({ v: 14, right: 10 }));
ok(bend.shown[1] < -0.03 && bend.load[0] > bend.load[1], 'in a bend to the right it leans to the left, and the wheels there carry more');
const brake = drive(1.2, () => ({ v: 14, ahead: -12 }));
ok(brake.shown[2] > 0.02 && brake.load[0] > brake.load[2], 'it dives when it brakes');
console.log(bad ? `cars: ${bad} wrong` : `cars: ${seen.size} models fit, the springs hold`);
if (bad) process.exit(1);
