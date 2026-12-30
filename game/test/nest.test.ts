// The game for the littlest ones (5.0): every board can be cleared, the first ten bring what they should, wrong touches do no harm.
import { FIRST, HIGHEST, Nest, tiny } from '../src/nest';
import type { Tiny } from '../src/nest';

declare const process: { exit(code: number): never };
let bad = 0;
const ok = (c: boolean, what: string) => {
  if (c) return;
  bad++;
  if (bad < 25) console.error('FAIL', what);
};
const COLORS = Array.from({ length: 6 }, () => [1, 1, 1]);

/** A child that touches arrows at random. */
function play(t: Tiny, seed: number): { secs: number; bumps: number; stuck: number } {
  const n = new Nest(t, COLORS, seed);
  let q = seed + 7;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  let bumps = 0;
  let pops = 0;
  const stuck = n.worms.length - n.board.freeArrows().length;
  n.on = (e) => {
    if (e.what === 'knock') bumps++;
    if (e.what === 'pop') {
      pops++;
      ok(Math.abs(e.x) < t.w / 2 + 1.6 && Math.abs(e.z) < t.h / 2 + 1.6, 'it pops near the board');
    }
  };
  let secs = 0;
  while (n.state !== 'clear' && secs < 200) {
    n.step(1 / 60);
    secs += 1 / 60;
    if (n.state === 'play' && rnd() < 0.02) {
      const w = n.near((rnd() - 0.5) * (t.w + 1), (rnd() - 0.5) * (t.h + 1));
      if (w) n.touch(w);
    }
    for (const w of n.worms) ok(Number.isFinite(w.s + w.high + w.wag) && w.high >= 0 && w.s >= -0.01, 'numbers');
  }
  ok(n.state === 'clear', `cleared: ${JSON.stringify(t)}`);
  ok(pops === t.a.length, 'every arrow became a toy');
  for (let i = 0; i < 60; i++) n.step(1 / 60);
  ok(n.worms.every((w) => w.state === 'gone'), 'all gone');
  return { secs, bumps, stuck };
}
FIRST.forEach((t, i) => {
  const cells = t.a.flat().map(([x, y]) => y * t.w + x);
  ok(new Set(cells).size === cells.length, `board ${i + 1}: no two in one cell`);
  ok(t.a.flat().every(([x, y]) => x >= 0 && y >= 0 && x < t.w && y < t.h), `board ${i + 1}: inside`);
  const r = play(t, i + 1);
  console.log(`board ${i + 1}: ${t.w}x${t.h}, ${t.a.length} arrows, ${r.stuck} in the way, ${r.secs.toFixed(0)} s, ${r.bumps} bumps`);
  ok(i < 3 ? r.stuck === 0 : r.stuck > 0, `board ${i + 1}: something is in the way from board 4 on`);
});
for (let s = 0; s <= HIGHEST; s++) {
  let [a, k, c] = [0, 0, 0];
  for (let i = 0; i < 40; i++) {
    const t = tiny(s, i * 31 + 5);
    const r = play(t, i + 1);
    a += t.a.length;
    k += r.stuck;
    c += t.a.flat().length / (t.w * t.h);
  }
  console.log(`step ${s}: ${(a / 40).toFixed(1)} arrows, ${(k / 40).toFixed(1)} in the way, ${((c / 40) * 100).toFixed(0)} % full`);
}
if (bad) {
  console.error(bad, 'errors');
  process.exit(1);
}
console.log('nest ok');
