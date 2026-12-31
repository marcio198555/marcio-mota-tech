// 5.0: how the game finds out what a phone can draw (src/chip.ts).
import { BEST, Pace, chip, firstSteps, less, meetChip, more, powerOf, slower, startOf, watchStart } from '../src/chip';

let bad = 0;
const ok = (c: boolean, what: string): void => {
  if (!c) bad++;
  console.log((c ? '  ok   ' : '  FAIL ') + what);
};
const box = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) };
(globalThis as unknown as { location: unknown }).location = { search: '' };
(globalThis as unknown as { document: unknown }).document = { documentElement: { dataset: {} } };

const known: [string, number][] = [
  ['ANGLE (Qualcomm, Adreno (TM) 750, OpenGL ES 3.2 V@0762.10)', 3], ['Adreno (TM) 830', 3], ['Adreno (TM) 810', 2], ['Adreno (TM) 660', 3], ['Adreno (TM) 642L', 2], ['Adreno (TM) 619', 1], ['Adreno (TM) 610', 0], ['Adreno (TM) 506', 0],
  ['Mali-G78', 3], ['Mali-G77 MC9', 2], ['Mali-G76 MC4', 1], ['Mali-G68 MC4', 1], ['Mali-G57 MC2', 1], ['Mali-G52 MC2', 0], ['Mali-G615 MC2', 1], ['Mali-G610 MC6', 2], ['Mali-G710 MC10', 3], ['Mali-G715-Immortalis MC11', 3], ['Immortalis-G925 MC12', 3], ['Mali-T830', 0],
  ['PowerVR Rogue GE8320', 0], ['PowerVR B-Series BXM-8-256', 1], ['PowerVR D-Series DXT-48-1536 MC1', 2], ['ANGLE (Samsung Xclipse 940) on Vulkan 1.3.279', 3], ['Samsung Xclipse 530', 2], ['Google SwiftShader', 0], ['Something Of 2028', 3], ['', 3],
];
for (const [n, p] of known) ok(powerOf(n) === p, `${n || '(no name)'}: ${powerOf(n)}`);

let c = { ...BEST }, n = 0;
for (let q = less(c); q; q = less(c)) {
  if (q.sharp > c.sharp || q.film > c.film || q.fur > c.fur || (q.sharp === c.sharp && q.film === c.film && q.fur === c.fur)) ok(false, 'every step leaves something out');
  c = q;
  if (++n > 20) break;
}
ok(n >= 5 && n <= 10 && c.sharp === 1 && c.film === 0 && c.fur === 4, `${n} steps from everything to the simplest picture`);
ok(more({ sharp: 1.6, film: 0, fur: 7 }, startOf(3)).sharp < 2.2, 'later it tries a little more, not everything');

const many = (ms: number, k: number): number[] => Array.from({ length: k }, () => ms);
ok(firstSteps([900, 2400, 700, ...many(16.7, 60)]) === 0, 'a good phone that loads for long at the start keeps everything');
ok(firstSteps([1500, ...many(33, 30)]) === 0, 'thirty pictures a second at the start are no reason either');
ok(firstSteps([5800, 3300, ...many(135, 8)]) === 3, 'pictures that take 135 ms: three steps less at once');
ok(firstSteps(many(250, 8)) === 9 && firstSteps(many(250, 5)) === 0, 'a quarter of a second for each: as light as it goes; five pictures say nothing yet');

{ // the first seconds of a start: every picture takes 150 ms
  const G = globalThis as unknown as { requestAnimationFrame?: unknown; performance: { now(): number }; document: { hidden?: boolean } };
  const old = Object.getOwnPropertyDescriptor(globalThis, 'performance') as PropertyDescriptor;
  let at = 0;
  const wait: (() => void)[] = [];
  Object.defineProperty(globalThis, 'performance', { value: { now: () => at }, configurable: true });
  G.requestAnimationFrame = (f: () => void) => wait.push(f);
  box.clear();
  watchStart();
  for (let i = 0; i < 30 && wait.length; i++) (at += 150, (wait.shift() as () => void)());
  meetChip('Adreno (TM) 750');
  ok(chip().film < 2 && chip().sharp < 3 && !box.has('fletch.chip'), 'a slow start: fewer pixels and a simpler lens at once, and nothing of it is kept');
  slower(1);
  const kept = JSON.parse(box.get('fletch.chip') as string) as { s: number; f: number };
  ok(kept.f === 2 && kept.s === Math.round((less(BEST) as typeof BEST).sharp * 100) / 100, 'a step measured later in play is kept, without the lent ones');
  box.clear();
  meetChip('Adreno (TM) 750');
  ok(chip().sharp === BEST.sharp && chip().film === BEST.film, 'the next start has its whole quality again');
  delete G.requestAnimationFrame;
  Object.defineProperty(globalThis, 'performance', old);
}

const run = (ms: (i: number) => number, pictures: number): [number, number] => {
  const p = new Pace();
  let t = 0;
  for (let i = 0; i < pictures; i++) {
    t += ms(i);
    const s = p.add(ms(i));
    if (s) return [s, t];
  }
  return [0, t];
};
ok(run(() => 16.7, 4000)[0] === 0, '60 pictures a second: nothing changes');
ok(run(() => 8.3, 4000)[0] === 0, '120 pictures a second: nothing changes');
ok(run((i) => (i % 60 === 0 ? 180 : 16.7), 4000)[0] === 0, 'a jerk now and then: nothing changes');
ok(run((i) => (i < 5 ? 320 : 16.7), 400)[0] === 0, 'something was loaded: nothing changes');
ok(run((i) => (i % 2 ? 33 : 16.7), 4000)[0] === 0, 'every second picture a little late: nothing changes');
{
  const [s, t] = run(() => 33, 400);
  ok(s === 1 && t < 1000, `30 pictures a second: one step after ${Math.round(t)} ms`);
}
{
  const [s, t] = run(() => 60, 400);
  ok(s === 2 && t < 1000, `17 pictures a second: two steps after ${Math.round(t)} ms`);
}
{
  const [s, t] = run(() => 120, 400);
  ok(s === 3 && t < 1700, `8 pictures a second: three steps after ${Math.round(t)} ms`);
}
{
  const [s, t] = run(() => 400, 400);
  ok(s === 9 && t < 2600, `far too slow: everything goes at once after ${Math.round(t)} ms`);
}

meetChip('Adreno (TM) 740');
ok(chip().sharp === 3 && chip().film === 2, 'a strong phone starts with everything');
slower(3);
const was = { ...chip() };
meetChip('Adreno (TM) 740');
ok(Math.abs(chip().sharp - was.sharp) < 0.01 && chip().film === was.film, 'what was found is kept for the next start');
const note = JSON.parse(box.get('fletch.chip') as string) as { at: number };
box.set('fletch.chip', JSON.stringify({ ...note, at: Date.now() - 6 * 86400000 }));
meetChip('Adreno (TM) 740');
ok(chip().sharp > was.sharp && chip().sharp <= 3, 'some days later it tries a little more');
meetChip('Adreno (TM) 610');
ok(chip().film === 0 && chip().sharp < 1.5, 'another phone (a save that moved): its own beginning');
box.set('fletch.chip', '{"n":"Mali-G78","s":"x","f":9}');
meetChip('Mali-G78');
ok(chip().sharp === 3, 'a broken note is no note');
if (bad) throw new Error(`${bad} FAILED`);
console.log('chip: all ok');
