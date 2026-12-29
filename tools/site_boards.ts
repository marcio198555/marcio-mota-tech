// 4.0: the boards of the pages « to print », « of the day » and « hard » (site/puzzles.json), made by the generator of the
// game. An arrow has a round: 1 can leave at once, 2 when all the 1s are gone, and so on. That makes one right answer on paper.
//   cd game && npx tsx ../tools/site_boards.ts          the sheets and the hard boards (a minute)
//   cd game && npx tsx ../tools/site_boards.ts days     the best board of each day, for three years (site/day-seeds.json)
import { writeFileSync } from 'node:fs';
import { generate } from '../game/src/gen';
import { levelStats, isSolvable, validateLevel } from '../game/src/board';
import type { Level, ShapeName } from '../game/src/types';
import { rounds } from '../site/board';
import { asDrawn, dateOf, dayParams } from '../site/day';

interface Want {
  w: number;
  h: number;
  shape: ShapeName;
  /** Arrows, rounds and arrows that can start: from, to. */
  n: [number, number];
  deep: [number, number];
  free: [number, number];
  len: [number, number];
  straight: number;
}

/** The best of many boards: no empty cells, few stubs, all four ways used. */
function markOf(l: Level): number {
  const s = levelStats(l);
  const stubs = l.arrows.filter((a) => a.cells.length <= 2).length;
  const ways = [0, 1, 2, 3].map((d) => l.arrows.filter((a) => a.dir === d).length);
  return s.holes * 3 + stubs * 0.6 + (Math.max(...ways) - Math.min(...ways)) * 0.4 - s.depth * 0.8;
}
function pick(want: Want, seed0: number, also: (l: Level) => boolean = () => true): Level {
  let best: Level | null = null;
  let score = 1e9;
  for (let k = 0; k < 4000; k++) {
    const l = generate({ n: 0, w: want.w, h: want.h, shape: want.shape, difficulty: 'hard', lenMin: want.len[0], lenMax: want.len[1], freeTarget: want.free[1] / want.n[1], straight: want.straight, seed: seed0 + k });
    const s = levelStats(l);
    if (s.arrows < want.n[0] || s.arrows > want.n[1] || s.depth < want.deep[0] || s.depth > want.deep[1] || s.free < want.free[0] || s.free > want.free[1]) continue;
    if (validateLevel(l).length || !isSolvable(l) || !also(l)) continue;
    const mark = markOf(l);
    if (mark < score) {
      score = mark;
      best = l;
    }
  }
  if (!best) throw new Error('no board for ' + JSON.stringify(want));
  return best;
}

const board = (l: Level) => ({ ...asDrawn(l), shape: l.shape });
const W = (w: number, h: number, shape: ShapeName, n: [number, number], deep: [number, number], free: [number, number], len: [number, number] = [2, 7], straight = 0.45): Want => ({ w, h, shape, n, deep, free, len, straight });

const PRINT: Want[] = [
  W(5, 5, 'rect', [6, 7], [3, 4], [2, 3], [2, 5]),
  W(7, 5, 'rect', [8, 9], [4, 4], [2, 4], [2, 6]),
  W(7, 7, 'heart', [8, 10], [4, 5], [2, 4], [2, 6]),
  W(9, 6, 'rect', [11, 13], [5, 5], [2, 4], [2, 7]),
  W(9, 9, 'diamond', [11, 14], [5, 7], [2, 4], [2, 6]),
  W(11, 7, 'rect', [15, 18], [6, 8], [2, 4], [2, 8]),
  W(10, 10, 'round', [16, 20], [7, 9], [2, 4], [2, 8]),
  W(11, 11, 'star', [13, 20], [6, 9], [2, 5], [2, 7]),
  W(13, 9, 'rect', [22, 27], [10, 13], [1, 3], [2, 9]),
  W(12, 12, 'heart', [22, 28], [10, 14], [1, 3], [2, 9]),
  W(15, 10, 'ellipse', [25, 32], [11, 15], [1, 3], [2, 9]),
  W(16, 11, 'rect', [34, 42], [14, 20], [1, 3], [2, 11]),
];
/** The worked example: three arrows can start, one is left for the third round. */
const SHOW: Want = W(5, 4, 'rect', [5, 7], [3, 3], [3, 3], [2, 5]);
const HARD: Want[] = [
  W(8, 10, 'rect', [16, 20], [9, 13], [1, 1], [2, 9]),
  W(9, 11, 'heart', [15, 22], [9, 14], [1, 1], [2, 9]),
  W(9, 12, 'rect', [21, 27], [12, 18], [1, 1], [2, 10]),
  W(10, 13, 'hexagon', [22, 30], [13, 20], [1, 1], [2, 11]),
  W(11, 14, 'rect', [30, 38], [17, 26], [1, 1], [2, 11]),
];
if (process.argv[2] === 'days') {
  const first = 355; // 22 December 2026: the page shows the days before today too
  let best = '';
  const deep: number[][] = [[], [], [], [], [], [], []];
  for (let day = first; day < first + 1110; day++) {
    let top = 0;
    let mark = 1e9;
    let depth = 0;
    for (let k = 0; k < 36; k++) {
      const l = generate(dayParams(day, k));
      if (validateLevel(l).length || !isSolvable(l)) continue;
      const m = markOf(l);
      if (m < mark) [mark, top, depth] = [m, k, levelStats(l).depth];
    }
    best += top.toString(36);
    deep[(dateOf(day).getDay() + 6) % 7].push(depth);
  }
  writeFileSync(new URL('../site/day-seeds.json', import.meta.url), JSON.stringify({ first, best }) + '\n');
  console.log(best.length, 'days, rounds from Monday to Sunday:', deep.map((d) => (d.reduce((a, b) => a + b, 0) / d.length).toFixed(1)).join(' '));
} else {
  const show = board(pick(SHOW, 500, (l) => rounds(l.w, l.h, l.arrows.map((a) => [a.cells, a.dir])).filter((r) => r === 3).length === 1));
  const print = PRINT.map((w, i) => board(pick(w, 7000 + i * 5000)));
  const hard = HARD.map((w, i) => board(pick(w, 90000 + i * 5000)));
  for (const [k, list] of Object.entries({ show: [show], print, hard })) list.forEach((b, i) => console.log(k, i + 1, `${b.w}x${b.h}`, b.shape, b.a.length, 'arrows', Math.max(...b.a.map((a) => a[2] as number)), 'rounds', b.a.filter((a) => a[2] === 1).length, 'free'));
  writeFileSync(new URL('../site/puzzles.json', import.meta.url), JSON.stringify({ show, print, hard }) + '\n');
}
