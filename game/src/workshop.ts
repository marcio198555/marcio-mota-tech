// 5.0: the workshop: a board of one's own. A player paints a shape, draws arrows or lets them be proposed, sees at once
// whether the board can be cleared, plays it and sends it. Nothing typed ever travels: a board is its arrows, the number
// of a name from our list (names.ts) and the number of a collection. Nothing here touches the page (test/workshop.test.ts).

import { Board, isSolvable, neighbours, vanesSafe } from './board';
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

/** An arrow of the workshop, with the pieces of the journey it may be: in ice (cracks needed), tied to another one
 *  (its number in the list), or a weathercock (one cell, `dir` is where it points at the start). */
export interface Piece {
  cells: number[];
  dir: Dir;
  ice?: number;
  ribbon?: number;
  vane?: boolean;
}

export interface Made {
  w: number;
  h: number;
  /** Tail to head, as everywhere. */
  arrows: Piece[];
  /** Number in NAMES. */
  name: number;
  /** 0: the colours of the world; i + 1: the collection SETS[i]. */
  set: number;
}

export const levelOf = (m: Made): Level => {
  const special = (['vane', 'ribbon', 'ice'] as const).filter((k) => m.arrows.some((a) => a[k]));
  return {
    n: 0, w: m.w, h: m.h, shape: 'rect', difficulty: 'normal', seed: 0,
    arrows: m.arrows.map((a, id): Arrow => ({ ...a, id, cells: a.cells.slice() })),
    cellCount: m.arrows.reduce((n, a) => n + a.cells.length, 0),
    ...(special.length ? { special: [...special] } : {}),
  };
};

/** Takes an arrow away; a ribbon it had is untied, and the numbers of the others stay right. */
export function without(arrows: Piece[], i: number): Piece[] {
  return arrows.filter((_, k) => k !== i).map((a) => {
    if (a.ribbon === undefined) return a;
    const { ribbon, ...rest } = a;
    return ribbon === i ? rest : { ...rest, ribbon: ribbon > i ? ribbon - 1 : ribbon };
  });
}

/** May these two be tied? Plain neighbours, neither in the way of the other. */
export function tieable(m: Made, i: number, k: number): boolean {
  const [a, c] = [m.arrows[i], m.arrows[k]];
  if (i === k || !a || !c || a.ice || a.vane || c.ice || c.vane || a.ribbon !== undefined || c.ribbon !== undefined) return false;
  const b = new Board(levelOf(m));
  const me = b.get(i) as Arrow;
  return neighbours(b.owner, m.w, m.h, me).includes(k) && !b.blockersOf(i).includes(k) && !b.blockersOf(k).includes(i);
}

/** Arrows beside this one: the ice on it can have no more cracks than that. */
export function besideCount(m: Made, i: number): number {
  const b = new Board(levelOf(m));
  return neighbours(b.owner, m.w, m.h, b.get(i) as Arrow).length;
}

/** The arrows that can never leave, whatever is played (none: the board can be cleared). Taking a free arrow never
 *  shuts the way of another, so taking them all, round after round, finds the answer. */
export function stuck(m: Made): number[] {
  const b = new Board(levelOf(m));
  for (let moved = true; moved; ) {
    moved = false;
    for (const id of b.freeArrows()) {
      if (!b.get(id) || !b.canLeave(id)) continue; // (a weathercock has turned in the meantime)
      b.remove(id);
      moved = true;
    }
  }
  return m.arrows.map((_, id) => id).filter((id) => b.get(id));
}

/** Weathercocks turn with every arrow that leaves: can some order of play shut a board for good? */
export const vaneRisk = (m: Made): boolean => !vanesSafe(levelOf(m));

/** May this board be sent and played: it has arrows, and however it is played it can still be cleared. */
export const sound = (m: Made): boolean => m.arrows.length >= MIN_ARROWS && !vaneRisk(m) && isSolvable(levelOf(m));

/** The same board without the empty rows and columns around it. */
export function cropped(m: Made): Made {
  const all = m.arrows.flatMap((a) => a.cells);
  if (!all.length) return m;
  const xs = all.map((c) => c % m.w);
  const ys = all.map((c) => Math.floor(c / m.w));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = x1 - x0 + 1;
  return { ...m, w, h: y1 - y0 + 1, arrows: m.arrows.map((a) => ({ ...a, cells: a.cells.map((c) => (Math.floor(c / m.w) - y0) * w + (c % m.w) - x0) })) };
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
  const extras = m.arrows.some((a) => a.ice || a.vane || a.ribbon !== undefined);
  put(extras ? 2 : VERSION, 3); // (a plain board keeps the short first form)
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
    if (!extras) continue;
    put(a.ice ? a.ice : a.ribbon !== undefined ? 3 : a.vane ? 4 : 0, 3);
    if (a.ribbon !== undefined) put(a.ribbon, 8);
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
  const version = get(3);
  if (version !== VERSION && version !== 2) return null;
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
    const piece: Piece = { cells, dir: dir as Dir };
    const kind = version === 2 ? get(3) : 0;
    if (kind === 1 || kind === 2) piece.ice = kind;
    else if (kind === 3) piece.ribbon = get(8);
    else if (kind === 4 && len === 1) piece.vane = true;
    else if (kind) return null;
    arrows.push(piece);
  }
  const end = at;
  const check = get(12);
  if (short || check !== sum(bits.slice(0, end))) return null;
  if (arrows.some((a, i) => a.ribbon !== undefined && (a.ribbon === i || arrows[a.ribbon]?.ribbon !== i))) return null;
  return { w, h, name, set, arrows };
}

/** The code inside a link or what the app hands over ("w=..."), or null. */
export function shopInUrl(url: string): string | null {
  const m = /[?&#]w=([A-Za-z0-9_-]{8,900})/.exec(url);
  return m ? m[1] : null;
}
