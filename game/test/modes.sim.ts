// 5.0: do the two new ways to play get hard? npx tsx test/modes.sim.ts
// wind: only an arrow that points where the wind blows may leave, the wind then turns a quarter; turning it without an
// arrow costs a breath. thread: the next arrow must touch the one that left before; going elsewhere costs a cut.
import { generate } from '../src/gen';
import { Board } from '../src/board';
import { GRADES } from '../src/fans';
import { RNG } from '../src/rng';
import type { Level } from '../src/types';

interface Info { n: number; dir: number[]; blocks: number[][]; near: Set<number>[] }
function info(l: Level): Info {
  const n = l.arrows.length;
  const b = new Board(l);
  const own = new Int16Array(l.w * l.h).fill(-1);
  for (const a of l.arrows) for (const c of a.cells) own[c] = a.id;
  const blocks: number[][] = [];
  const near: Set<number>[] = [];
  for (const a of l.arrows) {
    const d = new Set<number>();
    let x = a.cells[a.cells.length - 1] % l.w;
    let y = Math.floor(a.cells[a.cells.length - 1] / l.w);
    for (;;) {
      x += [0, 1, 0, -1][a.dir];
      y += [-1, 0, 1, 0][a.dir];
      if (x < 0 || y < 0 || x >= l.w || y >= l.h) break;
      const o = own[y * l.w + x];
      if (o >= 0 && o !== a.id) d.add(o);
    }
    blocks[a.id] = [...d];
    const m = new Set<number>();
    for (const c of a.cells) {
      const cx = c % l.w;
      for (const k of [cx > 0 ? c - 1 : -1, cx < l.w - 1 ? c + 1 : -1, c - l.w, c + l.w]) if (k >= 0 && k < l.w * l.h && own[k] >= 0 && own[k] !== a.id) m.add(own[k]);
    }
    near[a.id] = m;
  }
  void b;
  return { n, dir: l.arrows.map((a) => a.dir), blocks, near };
}

type Mode = 'wind' | 'thread';
/** One play to the end: `smart` 0 takes any arrow that fits, 1 looks which one opens the most for what comes. Returns the price. */
function play(I: Info, mode: Mode, rng: RNG, look: number): number {
  const gone = new Uint8Array(I.n);
  let left = I.n;
  let cost = 0;
  let wind = 0;
  let last = -1;
  const free = (i: number) => !gone[i] && I.blocks[i].every((j) => gone[j]);
  while (left) {
    const all: number[] = [];
    for (let i = 0; i < I.n; i++) if (free(i)) all.push(i);
    let fit = mode === 'wind' ? all.filter((i) => I.dir[i] === wind) : last < 0 ? all : all.filter((i) => I.near[last].has(i));
    if (!fit.length) {
      cost++;
      if (mode === 'wind') {
        wind = (wind + 1) % 4;
        continue;
      }
      fit = all;
    }
    let pick = fit[rng.int(fit.length)];
    if (look) {
      let best = -1e9;
      for (const i of fit) {
        gone[i] = 1;
        let s = rng.next() * 0.5;
        for (let j = 0; j < I.n; j++)
          if (free(j)) {
            if (mode === 'wind') s += I.dir[j] === (wind + 1) % 4 ? 3 : 0.2;
            else if (I.near[i].has(j)) s += 3;
          }
        if (mode === 'thread') s -= [...I.near[i]].filter((j) => !gone[j]).length * 1.2; // (ends and corners first)
        gone[i] = 0;
        if (s > best) {
          best = s;
          pick = i;
        }
      }
    }
    gone[pick] = 1;
    left--;
    last = pick;
    if (mode === 'wind') wind = (wind + 1) % 4;
  }
  return cost;
}

for (const mode of ['wind', 'thread'] as const) {
  console.log(`--- ${mode}: price (breaths / cuts) over 12 boards per line`);
  for (const [name, w, h, g] of [['easy', 6, 8, 0], ['medium', 8, 11, 1], ['hard', 9, 13, 2], ['expert', 12, 17, 3]] as const) {
    let [arrows, any, thought, best, hit] = [0, 0, 0, 0, 0];
    for (let k = 1; k <= 12; k++) {
      const G = GRADES[g];
      const I = info(generate({ n: 0, w, h, shape: 'rect', difficulty: G.name, lenMin: 2, lenMax: G.len, freeTarget: G.free, straight: G.straight, seed: k * 77 }, 6));
      const rng = new RNG(k);
      const runs: number[] = [];
      for (let r = 0; r < 200; r++) runs.push(play(I, mode, rng, 0));
      let m = Math.min(...runs);
      let smartSum = 0;
      for (let r = 0; r < 400; r++) {
        const c = play(I, mode, rng, 1);
        smartSum += c;
        m = Math.min(m, c);
      }
      arrows += I.n;
      any += runs.reduce((a, b) => a + b, 0) / runs.length;
      thought += smartSum / 400;
      best += m;
      hit += runs.filter((c) => c <= m).length / runs.length;
    }
    console.log(`${name.padEnd(7)} arrows ${(arrows / 12).toFixed(0).padStart(3)} | tapping what fits ${(any / 12).toFixed(1).padStart(5)} | looking one move ahead ${(thought / 12).toFixed(1).padStart(5)} | best of 600 ${(best / 12).toFixed(1).padStart(5)} | careless play reaches best: ${((100 * hit) / 12).toFixed(1)} %`);
  }
}
