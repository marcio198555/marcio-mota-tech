// Chooses the board of each hidden picture: builds many candidates, keeps the best one and writes
// its seed to game/src/pictures-seeds.ts, so the game builds a single, good board in no time.
// Run in the game folder, only when a picture changed shape:  npx tsx ../tools/picture-seeds.ts [tries] [ids]
// (ids: only these pictures, e.g. 48,-2; the others keep their seed)
// The seeds of a released version must never change (game/test/pictures.test.ts protects them).

import { writeFileSync } from 'node:fs';
import { Board, levelStats } from '../game/src/board';
import { hash32 } from '../game/src/rng';
import { makePicture, picture, pictureParams, PICTURE_COUNT, RESERVE_COUNT } from '../game/src/pictures';
import { PICTURE_SEEDS, RESERVE_SEEDS } from '../game/src/pictures-seeds';
import type { Picture } from '../game/src/pictures';
import type { Level } from '../game/src/types';

/** How late each arrow can leave: length of the longest chain of arrows that must go before it. */
function depths(level: Level): number[] {
  const b = new Board(level);
  const memo: number[] = [];
  const of = (id: number): number => {
    if (memo[id] !== undefined) return memo[id];
    memo[id] = 0;
    let d = 0;
    for (const k of b.blockersOf(id)) d = Math.max(d, 1 + of(k));
    return (memo[id] = d);
  };
  return level.arrows.map((a) => of(a.id));
}

/** Lower is better. */
function score(p: Picture, level: Level): number {
  const st = levelStats(level);
  const target = pictureParams(p.id).freeTarget;
  const n = level.arrows.length;
  const short = level.arrows.filter((a) => a.cells.length <= 2).length / n;
  const dirs = [0, 0, 0, 0];
  for (const a of level.arrows) dirs[a.dir]++;
  const lopsided = Math.max(...dirs) / n - 0.25;
  // The small details (eyes, mouth, buttons) should show up late: that is the suspense.
  const counts = p.colors.map((_, k) => p.cells.reduce((m, c) => m + (c === k + 1 ? 1 : 0), 0));
  const deep = depths(level);
  const maxDeep = Math.max(1, ...deep);
  let detail = 0;
  let detailN = 0;
  let all = 0;
  let allN = 0;
  level.arrows.forEach((a, i) => {
    for (const c of a.cells) {
      const rare = counts[p.cells[c] - 1] <= p.count * 0.09;
      all += deep[i] / maxDeep;
      allN++;
      if (rare) {
        detail += deep[i] / maxDeep;
        detailN++;
      }
    }
  });
  const late = detailN ? detail / detailN - all / allN : 0;
  return (
    st.holes * 6 +
    Math.abs(st.freeRatio - target) * 45 +
    short * 16 +
    lopsided * 14 +
    Math.abs(st.avgLen - (p.id === 1 ? 6.6 : p.id > 0 && p.id <= 12 ? 5.9 : 5.1)) * 3 -
    late * 9
  );
}

const argv = (globalThis as unknown as { process: { argv: string[] } }).process.argv;
const tries = Number(argv[2]) || 1500;
const only = argv[3] ? argv[3].split(',').map(Number) : null;

function choose(id: number): number {
  const p = picture(id) as Picture;
  const old = id > 0 ? PICTURE_SEEDS[id - 1] : RESERVE_SEEDS[-id - 1];
  if (only && only.indexOf(id) < 0 && old !== undefined) return old;
  let best = 1;
  let bestScore = Infinity;
  for (let i = 0; i < tries; i++) {
    const seed = hash32(id, i, 0x21f1e7);
    const s = score(p, makePicture(id, seed));
    if (s < bestScore) {
      bestScore = s;
      best = seed;
    }
  }
  const l = makePicture(id, best);
  const st = levelStats(l);
  console.log(
    `${String(id).padStart(3)} ${p.key.padEnd(11)} ${p.w}x${p.h} cells ${p.count} arrows ${st.arrows} avg ${st.avgLen.toFixed(1)} free ${(st.freeRatio * 100).toFixed(0)}% depth ${st.depth} holes ${st.holes} score ${bestScore.toFixed(1)}`,
  );
  return best;
}

const album: number[] = [];
const reserve: number[] = [];
for (let id = 1; id <= PICTURE_COUNT; id++) album.push(choose(id));
for (let id = 1; id <= RESERVE_COUNT; id++) reserve.push(choose(-id));
const list = (v: number[]) => v.map((n, i) => (i % 8 ? ' ' : '\n  ') + n + ',').join('');
writeFileSync(
  new URL('../game/src/pictures-seeds.ts', import.meta.url),
  `// Made by tools/picture-seeds.ts: the board chosen for each picture. Do not edit here.
// Never change the seeds of a released version: a friend's link must open the same board.

export const PICTURE_SEEDS: readonly number[] = [${list(album)}
];

/** Boards of the home demo. */
export const RESERVE_SEEDS: readonly number[] = [${list(reserve)}
];
`,
);
console.log('seeds written');
