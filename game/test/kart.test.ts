// The rules of the kart races: a whole race of drivers without a person on the real circuit, laws of the road, items.
import { dayIndex } from '../src/levels';
import { dayCourse, dayOf, settleDay } from '../src/kart-day';
import { photoRival, stamp } from '../src/kart-photo';
import { CARS, Race, STEP, coinRows, helpOf, racingLine, still, ITEMS } from '../src/kart';
import type { KartInput } from '../src/kart';
import { Road, spot } from '../src/kart-road';
import { champion, goal, medalOf, rivalFor } from '../src/kart-champ';
import { Tape, ghostAt, ghostTime, readGhost, writeGhost } from '../src/kart-ghost';
import { COURSES as ALL_COURSES, cupOpen, freshKart, kartSave } from '../src/kart-save';
declare const process: { exit(code: number): never };
interface Raw extends Uint8Array {
  readUInt32LE(at: number): number;
  subarray(a: number, b?: number): Raw;
}
const node = (name: string): Promise<unknown> => import('node:' + name);
const { readFileSync, readdirSync } = (await node('fs')) as { readFileSync(p: string): Uint8Array; readdirSync(p: string): string[] };
const { gunzipSync } = (await node('zlib')) as { gunzipSync(b: Uint8Array): Raw };
let bad = 0;
const ok = (c: boolean, text: string) => {
  if (!c) {
    bad++;
    console.log('  FAIL ' + text);
  }
};
const DIR = 'assets/race/';
const load = (id: string) => {
  const raw = gunzipSync(readFileSync(`${DIR}${id}.bin`));
  const n = raw.readUInt32LE(0);
  const info = JSON.parse(raw.subarray(4, 4 + n).toString());
  const [at, size] = info.parts.track;
  const track = new Float32Array(raw.buffer.slice(raw.byteOffset + 4 + n + at, raw.byteOffset + 4 + n + at + size * 4));
  return { info, road: new Road(track, info.L, info.ramps) };
};
const NAMES = ['kart', 'formula', 'gt', 'duck', 'buggy', 'retro', 'shark', 'monster'];
for (const file of readdirSync(DIR).filter((f) => f.endsWith('.bin'))) {
  const id = file.replace('.bin', '');
  const { info, road } = load(id);
  const line = racingLine(road);
  const coins = coinRows(road, line, info.start, info.items);
  for (const [speed, skill] of [[0, 0.3], [1, 0.6], [2, 0.95], [3, 1]]) {
    // a person who does nothing but hold on to the best line by hand
    const race = new Race({ road, start: info.start, laps: info.laps, items: info.items, pads: info.pads, coins, speed, skill, help: 0.5, seed: 5 + speed, drivers: NAMES.map((car, i) => ({ toy: 'fox', car, person: i === 7 })) });
    const count: Record<string, number> = {};
    let steps = 0;
    let rough = 0;
    const hand: KartInput = still();
    while (!race.karts.every((k) => k.done !== null) && steps < 60 * 400) {
      race.step((i) => {
        const k = race.karts[i];
        const look = 4 + k.v * 0.35;
        const want = Math.atan2(race.best(k.s + look) - k.u, look * 0.8);
        Object.assign(hand, { steer: Math.max(-1, Math.min(1, (want - k.psi) * 2.4 + (road.bend(k.s + 1.5) * k.v * 0.5) / 1.95)), item: !!k.item && steps % 90 === 0, hop: false, drift: false });
        return hand;
      });
      for (const e of race.events) count[e.k + ('item' in e ? '' : '')] = (count[e.k] ?? 0) + 1;
      race.events.length = 0;
      for (const k of race.karts) {
        if (!Number.isFinite(k.s + k.u + k.h + k.v + k.psi)) ok(false, `${id}: a number got lost (kart ${k.i})`);
        if (k.rough) rough++;
      }
      if (bad > 5) break;
      steps++;
    }
    const L = race.karts.map((k) => (k.done ?? 0) / Math.max(1, info.laps));
    const me = race.karts[7];
    console.log(`  ${id} ${speed}: ${info.L.toFixed(0)} long, laps ${Math.min(...L).toFixed(1)}-${Math.max(...L).toFixed(1)} s, person place ${me.place} (${((me.done ?? 0) / info.laps).toFixed(1)} s, ${me.gold} arrows), beside the road ${((rough / steps / 8) * 100).toFixed(1)} %; ${Object.entries(count).map(([k, v]) => k + ' ' + v).join(', ')}`);
    ok(race.karts.every((k) => k.done !== null), `${id}: everybody arrives`);
    ok(rough / steps / 8 < 0.08, `${id}: the others stay on the road`);
    ok(new Set(race.karts.map((k) => k.place)).size === 8, `${id}: eight places`);
    ok((count.push ?? 0) > 20 && (count.pop ?? 0) > 10 && (count.coin ?? 0) > 20, `${id}: something happens`);
  }
  // the same dice, the same race
  const run = () => {
    const r = new Race({ road, start: info.start, laps: 1, items: info.items, pads: info.pads, coins, speed: 1, skill: 0.7, help: 0.5, seed: 9, drivers: NAMES.map((car) => ({ toy: 'fox', car, person: false })) });
    for (let i = 0; i < 60 * 25; i++) r.step(still);
    return r.karts.map((k) => k.way.toFixed(6)).join();
  };
  ok(run() === run(), `${id}: a race can be repeated`);
}
// every surprise can be used without harm
{
  const { info, road } = load('beach');
  for (const item of ITEMS) {
    const r = new Race({ road, start: info.start, laps: 3, items: [], pads: [], coins: [], speed: 1, skill: 0.5, help: 0.5, seed: 2, drivers: NAMES.map((car, i) => ({ toy: 'fox', car, person: i === 5 })) });
    const q = still();
    for (let i = 0; i < 60 * 14; i++) {
      if (i === 60 * 8) Object.assign(r.karts[5], { item, uses: 1, bubble: 0 });
      q.item = i === 60 * 8 + 5;
      r.step(() => q);
    }
    ok(r.karts.every((k) => Number.isFinite(k.way) && k.way > 40), `${item}: everybody goes on`);
    ok(r.karts[5].item === null || (item === 'boomer' && r.karts[5].item === 'boomer' && r.karts[5].uses < 0), `${item}: used up`);
  }
}
// the ghost: a drive that is written down, packed, read again, and driven once more
{
  const { info, road } = load('beach');
  const race = new Race({ road, start: info.start, laps: info.laps, items: [], pads: info.pads, coins: [], speed: 1, skill: 0.8, help: 0.6, seed: 5, plain: true, drivers: [{ toy: 'fox', car: 'gt', person: false }] });
  const tape = new Tape();
  const real: number[][] = [];
  const k = race.karts[0];
  for (let i = 0; i < 60 * 300 && k.done === null; i++) {
    race.step(still);
    if (race.t > 0) {
      tape.add(race.t, k.way, k.u, k.h, k.psi + k.skew);
      real.push([race.t, k.way, k.u, k.h]);
    }
  }
  const total = info.laps * road.L;
  const ms = Math.round((k.done ?? 0) * 1000);
  const g = tape.ghost(ms, 'gt', 'fox', total);
  const text = writeGhost(g);
  const r = readGhost(text, total);
  ok(!!r && r.ms === ms && r.n === g.n && r.d.every((v, i) => v === g.d[i]), `the ghost can be read again (${(text.length / 1024).toFixed(1)} kB)`);
  const p = { way: 0, u: 0, h: 0, turn: 0, v: 0 };
  let [far, late] = [0, 0];
  for (const [t, way, u] of real.filter((_, i) => i % 7 === 0 && i > 30)) {
    ghostAt(g, t, p);
    far = Math.max(far, Math.hypot(p.way - way, p.u - u));
    late = Math.max(late, Math.abs(ghostTime(g, way) - t));
  }
  ok(far < 0.7 && late < 0.06, `it drives as it was driven (${far.toFixed(2)} away at most, ${late.toFixed(3)} s)`);
  // the champion of this circuit: the times for the medals, a slower ghost
  const c = champion(info, road, 1);
  if (!c) ok(false, 'nobody could drive the perfect race');
  else {
    ok(goal(c, 1) < goal(c, 2) && goal(c, 2) < goal(c, 3) && goal(c, 1) < ms * 1.12, `gold ${goal(c, 1)}, silver ${goal(c, 2)}, bronze ${goal(c, 3)} against ${ms}`);
    ok(medalOf(c, goal(c, 1)) === 1 && medalOf(c, goal(c, 1) + 1) === 2 && medalOf(c, goal(c, 3) + 1) === 0 && medalOf(c, 0) === 0, 'the borders of the medals');
    const slow = rivalFor(c, 3);
    ghostAt(slow, slow.ms / 2000, p);
    ok(Math.abs(ghostTime(slow, p.way) - slow.ms / 2000) < 0.05 && ghostTime(slow, total + 9) === slow.ms / 1000, 'the slower ghost keeps its own time');
    ok(champion(info, road, 1) === c, 'it is worked out once');
  }
  ok(ghostTime(g, total + 9) === ms / 1000 && ghostTime(g, -50) >= 0, 'before the start and after the end');
  const J = JSON.parse(text);
  for (const [what, v] of [['nothing', null], ['no json', '{'], ['another version', JSON.stringify({ ...J, v: 2 })], ['a car that does not exist', JSON.stringify({ ...J, car: 'x' })], ['a toy that does not exist', JSON.stringify({ ...J, toy: 'x' })],
    ['half of it', JSON.stringify({ ...J, d: J.d.slice(0, 400) })], ['no letters', JSON.stringify({ ...J, d: '***' })], ['another circuit', JSON.stringify({ ...J, total: 5 })], ['no time', JSON.stringify({ ...J, ms: 0 })]] as [string, string | null][])
    ok(readGhost(v, total) === null, 'no ghost: ' + what);
}
// what is kept: anything may be wrong in a file
{
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const plain = freshKart();
  for (const v of [undefined, null, 7, 'x', [], {}, { coins: 'x', cars: 5, seen: {}, best: [], tour: 4 }, { coins: -5, all: NaN, cars: [1, null, 'nothing'], car: 'golden', toy: 'nobody', speed: 9.7e9, tour: {} }]) {
    const k = kartSave(v as never);
    ok(k.coins === 0 && k.car === 'kart' && k.cars.length === plain.cars.length && k.toy === '' && k.speed <= 3 && k.tour === null, 'a damaged save opens the garage: ' + JSON.stringify(v));
  }
  const grid = ['fox', 'panda', 'lion', 'robot', 'penguin', 'rabbit', 'frog', 'koala'].map((toy, i) => ({ toy, car: Object.keys(CARS)[i % 6], person: i === 0 }));
  grid[0].car = 'duck';
  const tour = { cup: 'comet', at: 2, speed: 1, grid, points: Object.fromEntries(grid.map((g, i) => [g.toy, 27 - i])), won: Object.fromEntries(grid.map((g, i) => [g.toy, 15 - i])) };
  ok(same(kartSave({ tour } as never).tour, tour), 'a cup waits for its next race');
  ok(same(kartSave(JSON.parse(JSON.stringify(kartSave({ tour, coins: 12, all: 40, speed: 1 } as never)))), kartSave({ tour, coins: 12, all: 40, speed: 1 } as never)), 'what is written can be read again');
  const wrong: [string, object][] = [
    ['a cup that does not exist', { cup: 'x' }], ['before the first race', { at: 0 }], ['after the last', { at: 4 }], ['seven drivers', { grid: grid.slice(1) }], ['nobody plays', { grid: grid.map((g) => ({ ...g, person: false })) }],
    ['one toy twice', { grid: grid.map((g) => ({ ...g, toy: 'fox' })) }], ['a car that is not open', { grid: grid.map((g, i) => (i ? g : { ...g, car: 'golden' })) }], ['a car that does not exist', { grid: grid.map((g, i) => (i ? { ...g, car: 'toString' } : g)) }],
  ];
  for (const [what, change] of wrong) ok(kartSave({ tour: { ...tour, ...change } } as never).tour === null, `${what}: no cup`);
  ok(Math.max(...Object.values(kartSave({ tour: { ...tour, points: { fox: 1e9 } } } as never).tour?.points ?? { x: 1e9 })) <= 30, 'points no race can give are cut');
  const S = kartSave(undefined);
  ok(cupOpen(S, 'sun') && !cupOpen(S, 'comet'), 'the second cup is closed at first');
  S.cups['sun.2'] = 8;
  ok(cupOpen(S, 'comet'), '... and opens when the first one was driven, on any place');
}
// pause, « again », pause, « go on » with a finger still down: the help comes back as a number in every class, and even a
// wrong number never reaches a kart
{
  ok([0, 1, 2, 3].every((n) => Number.isFinite(helpOf(n, true)) && Number.isFinite(helpOf(n, false))), 'every class has its help, switch on or off');
  const { info, road } = load('beach');
  const go = () => new Race({ road, start: info.start, laps: info.laps, items: info.items, pads: info.pads, coins: [], speed: 3, skill: 1, help: helpOf(3, true), seed: 9, drivers: NAMES.map((car, i) => ({ toy: 'fox', car, person: i === 7 })) });
  go();
  const race = go();
  const finger: KartInput = Object.assign(still(), { steer: 0.8, drift: true });
  const run = (n: number) => { for (let i = 0; i < n; i++) race.step(() => finger); };
  run(600);
  race.o.help = helpOf(race.o.speed, true); // « go on »
  run(120);
  const sound = () => race.karts.every((k) => [k.s, k.u, k.v, k.psi, k.way, k.h].every(Number.isFinite));
  ok(sound(), 'go on in the fourth class: every kart is still somewhere');
  race.o.help = Number.NaN;
  finger.steer = Number.NaN;
  run(240);
  ok(sound(), 'a number that is none never stays in a kart');
}
void STEP;
// the race of the day: midnight and New Year
{
  const eve = dayIndex(2026, 12, 31);
  const first = dayIndex(2027, 1, 1);
  ok(first === eve + 1, 'New Year is the next day');
  ok(dayCourse(eve) !== dayCourse(first), 'another circuit after New Year');
  ok(new Set(Array.from({ length: 12 }, (_, i) => dayCourse(eve + i))).size === ALL_COURSES.length, 'twelve days, twelve circuits');
  ok(ALL_COURSES.includes(dayCourse(-3)), 'a clock set before 2026 still finds a circuit');
  const a = settleDay(null, eve, 60000, 3);
  ok(a.record && a.keep?.medal === 3 && a.fresh.join() === '3', 'bronze on the last day of the year');
  const b = settleDay(a.keep, eve, 55000, 1);
  ok(b.record && b.keep?.best === 55000 && b.fresh.join() === '1,2', 'gold later: the medals jumped over count');
  const c = settleDay(b.keep, first, 90000, 0);
  ok(c.record && c.keep?.n === first && c.keep.best === 90000 && c.keep.medal === 0, 'a new page in the new year');
  // started before midnight, finished after the new day was driven: the new day stays
  const d = settleDay(c.keep, eve, 1000, 1);
  ok(!d.record && !d.fresh.length && d.keep === c.keep, 'a later day is never written over');
  ok(dayOf(c.keep, first + 1).best === 0, 'tomorrow starts empty');
  ok(kartSave({ day: { n: eve, best: Number.NaN, medal: 9 } }).day?.best === 0 && kartSave({ day: 'x' as never }).day === null, 'a broken day in the save is mended');
}
// photo finish
{
  const k = (done: number | null) => ({ done }) as never;
  const me = k(60);
  const near = k(60.15);
  ok(photoRival([me, k(61), near, k(59.7), k(null)], me) === near, 'the closest one within a fifth of a second');
  ok(photoRival([me, k(60.25)], me) === null, 'no photo when they are apart');
  ok(stamp(59.999) === '1:00.00' && stamp(60.15) === '1:00.15', 'times to the hundredth');
}
// the short cuts: ground beside a bend, as far as a kart can cut across it, with three arrows waiting out there
for (const id of ['manor', 'castle', 'reef', 'clouds']) {
  const { road, info } = load(id);
  const w = spot();
  const out = coinRows(road, racingLine(road), info.start, info.items, 1).filter(([s, u]) => (road.at(s, w), Math.abs(u) > w.hw + 2 && Math.abs(u) < Math.min(w.left, w.right) + w.hw));
  ok(out.length === 3, `${id}: a short cut with its three arrows (${out.length})`);
}
console.log(bad ? `kart: ${bad} FAILED` : 'kart: ok');
if (bad) process.exit(1);
