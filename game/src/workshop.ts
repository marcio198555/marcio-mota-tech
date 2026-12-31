// 5.0: the workshop: a board of one's own. A player paints a shape, draws arrows or lets them be proposed, sees at once
// whether the board can be cleared, plays it and sends it. Nothing typed ever travels: a board is its arrows, the number
// of a name from our list (names.ts) and the number of a collection. Nothing here touches the page (test/workshop.test.ts).

import { Board } from './board';
import { GRADES } from './fans';
import { generate } from './gen';
import { NAMES } from './names';
import { SETS } from './sets';
import { DX, DY } from './types';
import type { Arrow, Dir, Level } from './types';

/** Width and height of the grid one paints on, in three sizes. */
export const GRIDS: readonly (readonly [number, number])[] = [[7, 10], [9, 13], [12, 17]];
const MAX_W = 14;
const MAX_H = 18;
/** Longest arrow a code can name. */
export const MAX_LEN = 32;
/** A board with fewer arrows is not a board. */
export const MIN_ARROWS = 3;

export interface Made {
  w: number;
  h: number;
  /** Tail to head, as everywhere. */
  arrows: { cells: number[]; dir: Dir }[];
  /** Number in NAMES. */
  name: number;
  /** 0: the colours of the world; i + 1: the collection SETS[i]. */
  set: number;
}

export const levelOf = (m: Made): Level => ({
  n: 0, w: m.w, h: m.h, shape: 'rect', difficulty: 'normal', seed: 0,
  arrows: m.arrows.map((a, id): Arrow => ({ id, cells: a.cells.slice(), dir: a.dir })),
  cellCount: m.arrows.reduce((n, a) => n + a.cells.length, 0),
});

/** The arrows that can never leave, whatever is played (none: the board can be cleared). Taking a free arrow never
 *  shuts the way of another, so taking them all, round after round, finds the answer. */
export function stuck(m: Made): number[] {
  const b = new Board(levelOf(m));
  for (let free = b.freeArrows(); free.length; free = b.freeArrows()) for (const id of free) b.remove(id);
  return m.arrows.map((_, id) => id).filter((id) => b.get(id));
}

/** The same board without the empty rows and columns around it. */
export function cropped(m: Made): Made {
  const all = m.arrows.flatMap((a) => a.cells);
  if (!all.length) return m;
  const xs = all.map((c) => c % m.w);
  const ys = all.map((c) => Math.floor(c / m.w));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = x1 - x0 + 1;
  return { ...m, w, h: y1 - y0 + 1, arrows: m.arrows.map((a) => ({ cells: a.cells.map((c) => (Math.floor(c / m.w) - y0) * w + (c % m.w) - x0), dir: a.dir })) };
}

/** Fills the painted cells with arrows (the generator of the whole game: what it lays can always be cleared). */
export function propose(w: number, h: number, mask: Uint8Array, grade: number, seed: number): Made['arrows'] {
  const g = GRADES[grade];
  if (!mask.some((v) => v)) return [];
  const l = generate({ n: 1, w, h, shape: 'rect', difficulty: g.name, lenMin: 2, lenMax: g.len, freeTarget: g.free, straight: g.straight, seed, mask }, 6);
  return l.arrows.filter((a) => a.cells.length <= MAX_LEN).map((a) => ({ cells: a.cells.slice(), dir: a.dir }));
}

/** The direction of the step from one cell to its neighbour (-1: not neighbours). */
export function stepDir(w: number, from: number, to: number): number {
  const dx = (to % w) - (from % w);
  const dy = Math.floor(to / w) - Math.floor(from / w);
  if (Math.abs(dx) + Math.abs(dy) !== 1) return -1;
  return dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0;
}

// ---- the code of a board ------------------------------------------------------------------------------------------------------------

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VERSION = 1;

const sum = (bits: number[]): number => bits.reduce((h, b) => (h * 31 + b + 7) % 4093, 17);

/** The board as letters and digits, fit for a link. */
export function encode(m: Made): string {
  const bits: number[] = [];
  const put = (v: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1);
  };
  put(VERSION, 3);
  put(m.w, 5);
  put(m.h, 5);
  put(m.name, 8);
  put(m.set, 4);
  put(m.arrows.length, 8);
  for (const a of m.arrows) {
    put(a.cells[0], 8);
    put(a.cells.length - 1, 5);
    if (a.cells.length === 1) put(a.dir, 2);
    for (let i = 1; i < a.cells.length; i++) put(stepDir(m.w, a.cells[i - 1], a.cells[i]), 2);
  }
  put(sum(bits), 12);
  while (bits.length % 6) bits.push(0);
  let out = '';
  for (let i = 0; i < bits.length; i += 6) out += ABC[parseInt(bits.slice(i, i + 6).join(''), 2)];
  return out;
}

/** Reads a code; null for anything that is not a whole, well-formed board (it may still be one that cannot be cleared). */
export function decode(code: string): Made | null {
  if (typeof code !== 'string' || code.length < 8 || code.length > 900 || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  const bits: number[] = [];
  for (const ch of code) {
    const v = ABC.indexOf(ch);
    for (let i = 5; i >= 0; i--) bits.push((v >> i) & 1);
  }
  let at = 0;
  let short = false;
  const get = (n: number): number => {
    let v = 0;
    for (let i = 0; i < n; i++) {
      if (at >= bits.length) short = true;
      v = v * 2 + (bits[at++] ?? 0);
    }
    return v;
  };
  if (get(3) !== VERSION) return null;
  const [w, h, name, set, count] = [get(5), get(5), get(8), get(4), get(8)];
  if (w < 1 || h < 1 || w > MAX_W || h > MAX_H || name >= NAMES.length || set > SETS.length) return null;
  const taken = new Uint8Array(w * h);
  const arrows: Made['arrows'] = [];
  for (let n = 0; n < count && !short; n++) {
    let c = get(8);
    const len = get(5) + 1;
    let dir = len === 1 ? get(2) : 0;
    const cells: number[] = [];
    for (let i = 0; i < len; i++) {
      if (i) {
        dir = get(2);
        const x = (c % w) + DX[dir];
        const y = Math.floor(c / w) + DY[dir];
        if (x < 0 || y < 0 || x >= w || y >= h) return null;
        c = y * w + x;
      }
      if (c >= w * h || taken[c]) return null;
      taken[c] = 1;
      cells.push(c);
    }
    arrows.push({ cells, dir: dir as Dir });
  }
  const end = at;
  const check = get(12);
  if (short || check !== sum(bits.slice(0, end))) return null;
  return { w, h, name, set, arrows };
}

/** The code inside a link or what the app hands over ("w=..."), or null. */
export function shopInUrl(url: string): string | null {
  const m = /[?&#]w=([A-Za-z0-9_-]{8,900})/.exec(url);
  return m ? m[1] : null;
}
