// 2.1: the hidden pictures. Each one is a small pixel drawing covered with arrows: every
// arrow that leaves uncovers the colours under it. This file knows the pictures, the pages of
// the album, when each one opens, and builds the board that hides it. Everything is
// deterministic: picture 12 is the same drawing under the same arrows on every phone.

import { generateOnce } from './gen';
import type { GenParams } from './gen';
import { PICTURE_COLORS, PICTURE_ROWS, RESERVE_ROWS } from './pictures-data';
import { PICTURE_SEEDS, RESERVE_SEEDS } from './pictures-seeds';
import type { Board } from './board';
import type { Arrow, Level } from './types';
import type { World } from './worlds';

export interface Picture {
  /** Album number from 1 (unlock order); below 0 for the pictures of the home demo. */
  id: number;
  /** Its name is the text `pic.name.<key>`. */
  key: string;
  /** Page of the album (from 0), -1 outside the album. */
  page: number;
  w: number;
  h: number;
  /** Colour of each cell: 0 = not part of the picture, k = colors[k - 1]. */
  cells: Uint8Array;
  colors: readonly string[];
  /** Cells of the picture. */
  count: number;
  /** Its most typical bright colour (halo behind the finished picture). */
  main: string;
  /** 3.0: side of its 3D drawing, compared with the longer side of the picture (picture-paint.ts, HD_SIZE when it is missing). */
  hd?: number;
}

export const PICTURE_COUNT = PICTURE_ROWS.length;
export const RESERVE_COUNT = RESERVE_ROWS.length;
/** The album has short pages: the next reward is never more than a few pictures away. */
export const PAGE_SIZE = 6;
export const PAGE_COUNT = Math.ceil(PICTURE_COUNT / PAGE_SIZE);

/** Backdrop behind a picture board: plain and deep, so that the painting is the only colour. */
export const PICTURE_THEME: World = {
  id: 'picture',
  emoji: '🖼️',
  hue: 230,
  dark: ['#181E40', '#0A0D1D'],
  light: ['#F3F5FB', '#DDE3F1'],
  accent: '#FFD166',
  motif: 'sparkles',
  tint: { dark: ['#FFF4DC'], light: ['#8A97BC'] },
};

const cache = new Map<number, Picture>();

/** Saturation x brightness, to choose the colour people remember a picture by. */
export function vivid(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  return max ? ((max - Math.min(r, g, b)) / max) * (max / 255) : 0;
}

function parse(id: number, key: string, text: string): Picture {
  const rows = text.split('/');
  const h = rows.length;
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const cells = new Uint8Array(w * h);
  const letters: string[] = [];
  const counts: number[] = [];
  let count = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const c = rows[y][x];
      if (c === '.') continue;
      let k = letters.indexOf(c);
      if (k < 0) {
        k = letters.push(c) - 1;
        counts.push(0);
      }
      counts[k]++;
      count++;
      cells[y * w + x] = k + 1;
    }
  }
  const colors = letters.map((c) => PICTURE_COLORS[c]);
  let main = 0;
  for (let k = 1; k < colors.length; k++) {
    if (counts[k] * (0.15 + vivid(colors[k])) > counts[main] * (0.15 + vivid(colors[main]))) main = k;
  }
  return { id, key, page: id > 0 ? Math.floor((id - 1) / PAGE_SIZE) : -1, w, h, cells, colors, count, main: colors[main] };
}

/** The picture number `id` (below 0: home demo), or null when there is none. */
export function picture(id: number): Picture | null {
  const known = cache.get(id);
  if (known) return known;
  const src = id > 0 ? PICTURE_ROWS[id - 1] : RESERVE_ROWS[-id - 1];
  if (!src) return null;
  const p = parse(id, src[0], src[1]);
  cache.set(id, p);
  return p;
}

/** 3.0: a board may show a picture that is not in the album (the name on a musical card): from now on `p.id` is this one. */
export function lendPicture(p: Picture): void {
  cache.set(p.id, p);
}

/** All album pictures, in unlock order. */
export function pictures(): Picture[] {
  return PICTURE_ROWS.map((_, i) => picture(i + 1) as Picture);
}

/** Album numbers of a page. */
export function pageIds(page: number): number[] {
  const out: number[] = [];
  for (let id = page * PAGE_SIZE + 1; id <= Math.min(PICTURE_COUNT, (page + 1) * PAGE_SIZE); id++) out.push(id);
  return out;
}

// ---- unlocking ---------------------------------------------------------------

/** Level the player must have reached to open picture `id`: 3 (right after level 2), 5, 7, 9, then one every three levels. */
export function needLevel(id: number): number {
  return id <= 1 ? 1 : id <= 4 ? 1 + 2 * id : 9 + 3 * (id - 4); // 3.0: the first one is there from the start
}

/** How many pictures are open for a player at `level`. */
export function unlockedCount(level: number): number {
  let k = 0;
  while (k < PICTURE_COUNT && level >= needLevel(k + 1)) k++;
  return k;
}

// ---- boards --------------------------------------------------------------------

/** Recipe of a picture board. The share of free arrows goes gently from 0.42 (0.5 for the first one) down to 0.2. */
export function pictureParams(id: number): GenParams {
  const p = picture(id) as Picture;
  const mask = new Uint8Array(p.cells.length);
  for (let i = 0; i < mask.length; i++) mask[i] = p.cells[i] ? 1 : 0;
  const ramp = id > 0 ? (id - 1) / (PICTURE_COUNT - 1) : 0.3;
  return {
    n: 0,
    w: p.w,
    h: p.h,
    shape: 'rect',
    difficulty: 'normal',
    lenMin: 2,
    // The first pictures have longer arrows, so fewer of them.
    lenMax: id > 0 && id <= 12 ? 13 : 10,
    // The very first one comes after two tiny levels: half of its arrows can leave at once.
    freeTarget: id === 1 ? 0.5 : 0.42 - 0.22 * ramp,
    straight: 0.45,
    seed: 0,
    mask,
  };
}

/** The board that hides picture `id`: classic arrows on every cell of the picture (or nearly). */
export function makePicture(id: number, seed?: number): Level {
  const chosen = seed ?? (id > 0 ? PICTURE_SEEDS[id - 1] : RESERVE_SEEDS[-id - 1]) ?? 1;
  const level = generateOnce(pictureParams(id), chosen);
  level.pic = id;
  return level;
}

/** The free arrow closest to the last one: the picture grows region after region, which is also how people play. */
export function niceMove(board: Board, last: Arrow | null): Arrow | null {
  const w = board.w;
  const mid = (a: Arrow): [number, number] => {
    const c = a.cells[a.cells.length >> 1];
    return [c % w, Math.floor(c / w)];
  };
  const from = last ? mid(last) : [0, 0];
  let best: Arrow | null = null;
  let bestScore = Infinity;
  for (const id of board.freeArrows()) {
    const a = board.get(id);
    if (!a) continue;
    const [x, y] = mid(a);
    const score = Math.hypot(x - from[0], y - from[1]) - a.cells.length * 0.12;
    if (score < bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best;
}
