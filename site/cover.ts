// 2.1: covers a shape with arrows, like a board of the game. Used by make-boards.ts and make-art.ts.
//
// The arrows are placed in the order in which they can leave, so every board can be solved:
// each new arrow points at a way out that crosses only empty cells and arrows placed before it.

import { RNG } from '../game/src/rng';

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

export interface Placed {
  cells: number[];
  dir: number;
}

/** `rows`: one string per line, a dot for every cell that stays empty. */
export function cover(rows: string[], seed: number): { arrows: Placed[]; holes: number } {
  const h = rows.length;
  const w = rows[0].length;
  const rng = new RNG(seed);
  const rem = new Uint8Array(w * h);
  let left = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y][x] !== '.') { rem[y * w + x] = 1; left++; }
  const near = (c: number): { c: number; d: number }[] => {
    const out: { c: number; d: number }[] = [];
    for (let d = 0; d < 4; d++) {
      const x = (c % w) + DX[d];
      const y = Math.floor(c / w) + DY[d];
      if (x >= 0 && y >= 0 && x < w && y < h && rem[y * w + x]) out.push({ c: y * w + x, d });
    }
    return out;
  };
  const arrows: Placed[] = [];
  for (;;) {
    // Heads: cells with no remaining cell in front of them, all the way to the edge, and a neighbour behind.
    const heads: { c: number; d: number; w: number }[] = [];
    for (let c = 0; c < w * h; c++) {
      if (!rem[c]) continue;
      for (let d = 0; d < 4; d++) {
        let x = (c % w) + DX[d];
        let y = Math.floor(c / w) + DY[d];
        let open = true;
        let crossed = 0;
        while (x >= 0 && y >= 0 && x < w && y < h) {
          if (rem[y * w + x]) { open = false; break; }
          if (rows[y][x] !== '.') crossed++;
          x += DX[d];
          y += DY[d];
        }
        const bx = (c % w) - DX[d];
        const by = Math.floor(c / w) - DY[d];
        if (open && bx >= 0 && by >= 0 && bx < w && by < h && rem[by * w + bx]) heads.push({ c, d, w: 1 + Math.min(crossed, 6) * 0.5 });
      }
    }
    if (!heads.length) break;
    const pick = heads[rng.weighted(heads.map((q) => q.w))];
    const want = 3 + rng.int(8);
    const path = [pick.c, pick.c - DX[pick.d] - DY[pick.d] * w];
    rem[path[0]] = rem[path[1]] = 0;
    let heading = (pick.d + 2) % 4;
    while (path.length < 14) {
      const opts = near(path[path.length - 1]);
      if (!opts.length) break;
      const lone = opts.find((o) => near(o.c).length === 0);
      if (!lone && path.length >= want) break;
      const next = lone ?? opts[rng.weighted(opts.map((o) => (o.d === heading ? 3.5 : 1) * (near(o.c).length === 1 ? 2 : 1)))];
      heading = next.d;
      rem[next.c] = 0;
      path.push(next.c);
    }
    arrows.push({ cells: path.reverse(), dir: pick.d });
  }
  // A cell left alone joins the tail beside it (nobody's way out crosses a cell that stayed to the end).
  let holes = 0;
  for (let c = 0; c < w * h; c++) {
    if (!rem[c]) continue;
    const a = arrows.find((q) => [1, -1, w, -w].some((o) => q.cells[0] === c + o && Math.abs((c % w) - ((c + o) % w)) <= 1));
    if (a) { a.cells.unshift(c); rem[c] = 0; } else holes++;
  }
  return { arrows, holes };
}

/** Every arrow can leave in the order of the list: the promise the page makes. */
export function solvable(arrows: Placed[], w: number, h: number): boolean {
  const owner = new Int16Array(w * h).fill(-1);
  arrows.forEach((a, i) => a.cells.forEach((c) => (owner[c] = i)));
  for (const a of arrows) {
    const head = a.cells[a.cells.length - 1];
    for (let x = (head % w) + DX[a.dir], y = Math.floor(head / w) + DY[a.dir]; x >= 0 && y >= 0 && x < w && y < h; x += DX[a.dir], y += DY[a.dir])
      if (owner[y * w + x] >= 0) return false;
    a.cells.forEach((c) => (owner[c] = -1));
  }
  return true;
}
