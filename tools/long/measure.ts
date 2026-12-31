// Level designer's ruler: how hard the boards are (solver numbers) and how long three model players need.
// Run from game/:  npx tsx ../tools/long/measure.ts
// The players are a MODEL (stated below), not real people: it compares parts and steps with each other.
import { Board, levelStats } from '../../game/src/board';
import { makeLevel, makeDaily } from '../../game/src/levels';
import { makePicture, PICTURE_COUNT } from '../../game/src/pictures';
import { level3 } from '../../game/src/journey3';
import { goldBoard, floorBoard, freeLevel, cleanLevel } from '../../game/src/fans';
import { RNG } from '../../game/src/rng';
import type { Level } from '../../game/src/types';

export interface Player { name: string; tap: number; look: number; err: number }
export const PLAYERS: Player[] = [
  { name: 'quick', tap: 0.45, look: 0.22, err: 0.008 },
  { name: 'normal', tap: 0.75, look: 0.55, err: 0.02 },
  { name: 'beginner', tap: 1.2, look: 1.3, err: 0.06 },
];

export interface Measure { arrows: number; free: number; depth: number; narrow: number; far: number }
/** Solver numbers of a board: free = mean share of the arrows left that can go; narrow = share of moves with at most 2 to choose from;
 *  far = share of the blocked arrows whose blocker is 3 or more cells ahead (they look free). */
export function measure(level: Level, seed = 1): Measure {
  const st = levelStats(level);
  const b = new Board(level);
  b.zen = true;
  const rng = new RNG(seed);
  let free = 0, narrow = 0, moves = 0, far = 0, blocked = 0;
  while (b.remaining > 0) {
    const f = b.freeArrows();
    if (!f.length) break;
    free += f.length / b.remaining;
    if (f.length <= 2 && b.remaining > 4) narrow++;
    if (moves % 5 === 0)
      for (const a of b.arrows) {
        if (!a) continue;
        const p = b.probe(a.id);
        if (!p.free) { blocked++; if (p.steps >= 2) far++; }
      }
    moves++;
    b.remove(f[rng.int(f.length)]);
  }
  return { arrows: st.arrows, free: free / moves, depth: st.depth, narrow: narrow / moves, far: blocked ? far / blocked : 0 };
}

/** One model player on one board: seconds (with retries after losing all hearts) and how often he lost. */
export function play(level: Level, p: Player, hearts = 3, seed = 7): { secs: number; fails: number } {
  const rng = new RNG(seed);
  let secs = 0, fails = 0;
  for (let go = 0; go < 6; go++) {
    const b = new Board(level);
    b.zen = true;
    let h = hearts;
    secs += 2;
    while (b.remaining > 0 && h > 0) {
      const f = b.freeArrows();
      if (!f.length) break;
      const left = b.remaining;
      // how many arrows he looks at before he finds one that goes; a good eye goes near the edge first
      const looks = Math.min(left, (left + 1) / (f.length + 1));
      secs += p.tap + p.look * (looks - 1 + 0.4) * (1 + left / 250);
      // a slip: more likely the more of what he looks at has its blocker far ahead
      const ids = b.arrows.filter((a) => a && !b.canLeave(a.id));
      if (ids.length) {
        const a = ids[rng.int(ids.length)]!;
        const d = b.probe(a.id);
        const risk = p.err * Math.min(3, looks - 1 + 0.3) * (d.steps >= 2 ? 2 : 0.6);
        if (rng.chance(Math.min(0.5, risk))) { h--; secs += 1.5; }
      }
      b.remove(f[rng.int(f.length)]);
    }
    if (h > 0) return { secs, fails };
    fails++;
  }
  return { secs, fails };
}

const avg = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const f2 = (x: number): string => x.toFixed(2);
const hours = (s: number): string => (s / 3600).toFixed(1) + ' h';

export function table(title: string, levels: Level[]): void {
  const m = levels.map((l, i) => measure(l, i + 1));
  const t = PLAYERS.map((p) => levels.map((l, i) => play(l, p, 3, i + 11)));
  console.log(
    `${title.padEnd(26)} arrows ${avg(m.map((x) => x.arrows)).toFixed(0).padStart(4)}  free ${f2(avg(m.map((x) => x.free)))}  depth ${avg(m.map((x) => x.depth)).toFixed(1).padStart(5)}  narrow ${f2(avg(m.map((x) => x.narrow)))}  far ${f2(avg(m.map((x) => x.far)))}  ` +
      PLAYERS.map((p, k) => `${p.name} ${avg(t[k].map((x) => x.secs)).toFixed(0)}s lost ${avg(t[k].map((x) => x.fails)).toFixed(2)}`).join(' | '),
  );
}

/** Seconds for all levels of a part, estimated from every `step`-th one. */
function total(count: number, step: number, make: (i: number) => Level): number[] {
  const sample: Level[] = [];
  for (let i = 1; i <= count; i += step) sample.push(make(i));
  return PLAYERS.map((p) => avg(sample.map((l, i) => play(l, p, 3, i + 3).secs)) * count);
}

if (/[\/]measure\.ts$/.test(process.argv[1] ?? '')) {
  const some = (from: number, to: number, n = 12): number[] => Array.from({ length: n }, (_, i) => Math.round(from + ((to - from) * i) / (n - 1)));
  for (const hard of [0, 1, 2, 3])
    for (const [a, b] of [[1, 20], [41, 60], [181, 200], [381, 400], [581, 600]])
      table(`journey ${a}-${b} step ${hard}`, some(a, b).map((n) => makeLevel(n, true, hard)));
  table('daily', some(0, 300).map((d) => makeDaily(d)));
  table('pictures', some(1, PICTURE_COUNT).map((i) => makePicture(i)));
  table('gold 1-100', some(1, 100).map((i) => goldBoard(i).level));
  table('tower 1-100', some(1, 100).map((i) => floorBoard(i, 0).level));
  table('one heart 1-20', some(0, 19).map((i) => cleanLevel(i, 5)));
  for (const g of [0, 1, 2, 3]) table(`free M grade ${g}`, some(1, 12).map((i) => freeLevel(1, g, i)));
  const line = (name: string, s: number[]): void => console.log(`ALL ${name.padEnd(22)} ${PLAYERS.map((p, k) => `${p.name} ${hours(s[k])}`).join(' | ')}`);
  line('journey 400 (medium)', total(400, 10, (n) => makeLevel(n)));
  line('journey 400 (easy)', total(400, 10, (n) => makeLevel(n, true, 0)));
  line('journey 400 (expert)', total(400, 10, (n) => makeLevel(n, true, 3)));
  line(`pictures ${PICTURE_COUNT}`, total(PICTURE_COUNT, 6, (i) => makePicture(i)));
  line('gold 100', total(100, 7, (i) => goldBoard(i).level));
  line('tower 100', total(100, 5, (i) => floorBoard(i, 0).level));
  const sizes = [1, 9, 25, 41].map((n) => level3('family', n, 1).shape);
  console.log('egg shapes at 1, 9, 25, 41:', JSON.stringify(sizes));
  console.log('pictures:', PICTURE_COUNT);
}
