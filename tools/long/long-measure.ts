// The new boards of the long life: how they differ by step, how long they take to build and to play. Run from game/.
import { masterSpec, buildBoard, MASTER_WORLDS, PER_WORLD } from '../../game/src/long';
import { validateLevel } from '../../game/src/board';
import { measure, play, PLAYERS } from './measure';
import { RULES } from '../../game/src/difficulty';
import type { Step } from '../../game/src/difficulty';
const every = Number(process.argv[2] ?? 7);
for (const step of [0, 1, 2, 3] as Step[]) {
  const sum = { n: 0, arrows: 0, free: 0, depth: 0, narrow: 0, far: 0, ms: 0, bad: 0 };
  const secs = [0, 0, 0], fails = [0, 0, 0];
  let worst = 0;
  for (let k = 0; k < MASTER_WORLDS * PER_WORLD; k += every) {
    const t = Date.now();
    const l = buildBoard(masterSpec(1 + Math.floor(k / PER_WORLD), k % PER_WORLD, step));
    const d = Date.now() - t;
    worst = Math.max(worst, d);
    sum.ms += d;
    if (validateLevel(l).length) sum.bad++;
    const m = measure(l, k + 1);
    sum.n++; sum.arrows += m.arrows; sum.free += m.free; sum.depth += m.depth; sum.narrow += m.narrow; sum.far += m.far;
    PLAYERS.forEach((p, i) => { const r = play(l, p, RULES[step].hearts, k + i); secs[i] += r.secs; fails[i] += r.fails; });
  }
  const a = (x: number) => x / sum.n;
  console.log(`step ${step}: arrows ${a(sum.arrows).toFixed(0)} free ${a(sum.free).toFixed(2)} depth ${a(sum.depth).toFixed(1)} narrow ${a(sum.narrow).toFixed(2)} far ${a(sum.far).toFixed(2)} build ${a(sum.ms).toFixed(0)}ms worst ${worst}ms bad ${sum.bad} | ` +
    PLAYERS.map((p, i) => `${p.name} ${a(secs[i]).toFixed(0)}s lost ${a(fails[i]).toFixed(2)} all600 ${(a(secs[i]) * 600 / 3600).toFixed(0)}h`).join(' | '));
}
