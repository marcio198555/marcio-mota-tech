// 5.0: wind and thread: every board can be cleared within its mark, and careless play does not reach the mark on expert.
import { playOut, wayBoard, webOf } from '../src/modes';
import { RNG } from '../src/rng';
import { isSolvable } from '../src/board';

declare const process: { exit(code: number): never };
let bad = 0;
const ok = (cond: boolean, what: string): void => {
  if (!cond) {
    bad++;
    console.log('  FAILED:', what);
  }
};
for (const way of ['wind', 'thread'] as const) {
  const line: string[] = [];
  for (let step = 0; step < 4; step++) {
    let [arrows, par, hit, ms] = [0, 0, 0, 0];
    for (const n of [1, 7, 13, 19, 40]) {
      const t = Date.now();
      const b = wayBoard(way, n, step);
      ms = Math.max(ms, Date.now() - t);
      ok(isSolvable(b.level), `${way} ${n}/${step}: cannot be cleared`);
      ok(b.par >= 0 && b.par < 1e6, `${way} ${n}/${step}: par ${b.par}`);
      const web = webOf(b.level);
      const rng = new RNG(n);
      let h = 0;
      for (let r = 0; r < 100; r++) h += playOut(way, web, rng, 0) <= b.par ? 1 : 0;
      arrows += b.level.arrows.length / 5;
      par += b.par / 5;
      hit += h / 5;
    }
    if (step === 3) ok(hit < 10, `${way} expert: careless play reaches the mark ${hit.toFixed(1)} % of the time`);
    line.push(`step ${step}: ${arrows.toFixed(0)} arrows, par ${par.toFixed(1)}, careless ${hit.toFixed(1)} %, ${ms} ms`);
  }
  console.log(way + ' | ' + line.join(' | '));
}
console.log(bad ? `modes: ${bad} failures` : 'modes: ALL OK');
if (bad) process.exit(1);
