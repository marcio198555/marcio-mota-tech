// Every board of the master journey, two years of weeks and a long stretch of the endless road: solvable? how long to build?
import { levelStats, validateLevel } from '../../game/src/board';
import type { Step } from '../../game/src/difficulty';
import * as L from '../../game/src/long';

let [n, bad, worst, all] = [0, 0, 0, 0];
const one = (make: () => ReturnType<typeof L.masterLevel>, what: string): void => {
  const t = Date.now();
  const l = make();
  const d = Date.now() - t;
  worst = Math.max(worst, d);
  all += d;
  n++;
  const p = validateLevel(l);
  if (p.length || levelStats(l).free < 1) {
    bad++;
    console.log('BAD', what, p[0]);
  }
};
for (const s of [0, 1, 2, 3] as Step[]) {
  for (let w = 1; w <= L.MASTER_WORLDS; w++) for (let i = 0; i < L.PER_WORLD; i++) one(() => L.masterLevel(w, i, s), `master ${w} ${i} ${s}`);
  for (let w = 0; w < 104; w++) for (let i = 0; i < L.PER_WEEK; i++) one(() => L.weekLevel(w, i, s), `week ${w} ${i} ${s}`);
  for (let i = 0; i < 1000; i++) one(() => L.endlessLevel(i, s), `road ${i} ${s}`);
}
console.log(`${n} boards, ${bad} bad, build ${(all / n).toFixed(1)} ms on average, worst ${worst} ms`);
