// 2.1: covers the pictures of the landing page with arrows, like a picture board of the game.
//   game/node_modules/.bin/tsx site/make-boards.ts      (from the root of the repository)
// Reads site/pictures.json, writes site/boards.json: what site/demo.ts plays in the browser.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash32 } from '../game/src/rng';
import { cover, solvable, type Placed } from './cover';

const here = dirname(fileURLToPath(import.meta.url));
const MOVES = 'URDL';

interface Picture {
  colors: Record<string, string>;
  rows: string[];
}

const pictures = JSON.parse(readFileSync(join(here, 'pictures.json'), 'utf8')) as Record<string, Picture | string>;
const boards = [];
for (const [id, p] of Object.entries(pictures)) {
  if (typeof p === 'string') continue;
  const w = p.rows[0].length;
  const h = p.rows.length;
  if (p.rows.some((r) => r.length !== w)) throw new Error(id + ': rows of different lengths');
  for (const r of p.rows) for (const ch of r) if (ch !== '.' && !p.colors[ch]) throw new Error(`${id}: no colour for ${ch}`);
  let best: { arrows: Placed[]; score: number } | null = null;
  for (let k = 0; k < 4000; k++) {
    const { arrows, holes } = cover(p.rows, hash32(k, id.length, id.charCodeAt(0)));
    const short = arrows.filter((a) => a.cells.length < 3).length;
    const dirs = [0, 1, 2, 3].map((d) => arrows.filter((a) => a.dir === d).length);
    const score = holes * 50 + short * 3 + Math.abs(arrows.length - 32) + (Math.max(...dirs) - Math.min(...dirs)) * 0.6;
    if (!best || score < best.score) best = { arrows, score };
  }
  const arrows = (best as { arrows: Placed[] }).arrows;
  if (!solvable(arrows, w, h)) throw new Error(id + ': cannot be solved');
  boards.push({
    id,
    w,
    h,
    rows: p.rows,
    colors: p.colors,
    // [first cell, the steps from the tail to the head]
    arrows: arrows.map((a) => [a.cells[0], a.cells.slice(1).map((c, i) => MOVES[[-w, 1, w, -1].indexOf(c - a.cells[i])]).join('')]),
  });
  const cells = p.rows.join('').replace(/\./g, '').length;
  console.log(`${id}: ${w}x${h}, ${cells} cells, ${arrows.length} arrows, ${cells - arrows.reduce((n, a) => n + a.cells.length, 0)} left uncovered`);
}
writeFileSync(join(here, 'boards.json'), JSON.stringify(boards) + '\n');
console.log('site/boards.json', JSON.stringify(boards).length, 'bytes');
