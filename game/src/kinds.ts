// The three later kinds of arrow: which boards of the journey get them, and how they are placed.
//
//   ice          the arrow stands in a block of ice; every arrow that leaves from right beside it makes a crack
//   ribbon       two arrows tied together: they leave together or not at all
//   weathercock  one cell on a pivot; every arrow that leaves turns it a quarter
//
// Like the older kinds (special.ts) they are put on a finished board, from their own RNG stream, so the released boards
// and every board a player has already played stay as they are (long.ts asks here only for new ones).

import { Board, isSolvable, neighbours, vanesSafe } from './board';
import { INTRO } from './mechanics';
import { hash32, RNG } from './rng';
import type { Arrow, Dir, Level, SpecialKind } from './types';

export type Later = 'ice' | 'ribbon' | 'vane';
export const LATER: readonly Later[] = ['ice', 'ribbon', 'vane'];

/** The level each kind comes first, by step (easy, medium, hard, expert). */
export const COMES: Record<Later, readonly [number, number, number, number]> = {
  ice: [81, 81, 51, 31],
  ribbon: [121, 121, 91, 71],
  vane: [181, 181, 141, 111],
};

/** Whether the journey hands the later kinds out (tests switch it off to compare with the boards without them). */
export const spread = { on: true };

/** Kinds whose film pictures are in (assets/ui/kind-*.webp for the card, assets/pics/i/m/*.webp for the map); else the drawing. */
export const FILM_ART: readonly Later[] = ['ice', 'ribbon', 'vane'];

/** Before this level a board never has more than two kinds of trouble. */
export const MANY_FROM = 250;

/** What a journey board gets: `old` is what special.ts planned for it; the answer may take some of that away. */
export function planTroubles(n: number, step: number, old: SpecialKind[]): { old: SpecialKind[]; later: Later[] } {
  const avail = LATER.filter((k) => n >= COMES[k][step]);
  if (!avail.length) return { old, later: [] };
  const first = avail.find((k) => n === COMES[k][step]);
  if (first) return { old: [], later: [first] }; // the lesson: nothing else on the board
  // The boards right after a lesson practise it; the older kinds of the introductions stay what they were.
  if (n === INTRO.lock || n === INTRO.fog || n === INTRO.bomb) return { old, later: [] };
  const rng = new RNG(hash32(n, step, 0x1cec0c));
  const fresh = avail.find((k) => n - COMES[k][step] <= 8);
  if (fresh && (n - COMES[fresh][step]) % 2 === 0) return { old: [], later: [fresh] };
  if (!rng.chance([0.3, 0.42, 0.55, 0.65][step])) return { old, later: [] };
  const later: Later[] = [rng.pick(avail)];
  if (n >= MANY_FROM && avail.length > 1 && rng.chance([0, 0.2, 0.35, 0.5][step])) later.push(rng.pick(avail.filter((k) => k !== later[0])));
  // A bomb counts moves: it keeps its board to itself.
  let rest = old.filter((k) => k !== 'bomb');
  const room = (n >= MANY_FROM ? 3 : 2) - later.length;
  if (n < COMES.ice[step] + 40) rest = [];
  rest = rest.slice(0, Math.max(0, room));
  if (old.indexOf('bomb') >= 0 && rng.chance(0.5)) return { old, later: [] };
  return { old: rest, later };
}

/** Nothing else on it. */
const plain = (a: Arrow): boolean =>
  a.lock === undefined && a.key === undefined && a.fog === undefined && a.bomb === undefined && a.ice === undefined && a.ribbon === undefined && !a.vane;

const fine = (level: Level): boolean => vanesSafe(level) && isSolvable(level);

/** Puts the kinds on a board that already has its older ones. Returns the same level; a kind without a place is left out. */
export function applyLater(level: Level, kinds: Later[], step: number, lesson: boolean): Level {
  if (!kinds.length || level.arrows.some((a) => a.bomb !== undefined)) return level;
  const placed: SpecialKind[] = [];
  // Weathercocks first (they change a cell), then ribbons, then ice, which looks at who is beside whom.
  if (kinds.indexOf('vane') >= 0 && addVanes(level, step, lesson)) placed.push('vane');
  if (kinds.indexOf('ribbon') >= 0 && addRibbons(level, step, lesson)) placed.push('ribbon');
  if (kinds.indexOf('ice') >= 0 && addIce(level, step, lesson)) placed.push('ice');
  if (placed.length) level.special = [...(level.special ?? []), ...placed];
  return level;
}

/** How many pieces of a kind: two or three to learn it, then with the size of the board and the step. */
function count(level: Level, rng: RNG, lesson: boolean, few: number, share: number, most: number): number {
  if (lesson) return few;
  return Math.max(2, Math.min(most, Math.round(level.arrows.length * share) + rng.int(2)));
}

/**
 * A short arrow (two cells, three if need be) becomes a weathercock on one of them; the rest is left empty, room to swing. Chosen
 * where many directions are taken at the start and somebody waits for it: there the moment of the tap matters.
 */
function addVanes(level: Level, step: number, lesson: boolean): boolean {
  const rng = new RNG(hash32(level.seed, level.n, 0x7a9e));
  const want = count(level, rng, lesson, 2, 0.015 + step * 0.006, 4);
  let placed = 0;
  // Best places first: the more taken directions the better.
  const cands: { a: Arrow; cell: number; taken: number[]; rank: number }[] = [];
  const geo = new Board(level);
  for (const a of level.arrows) {
    if (a.cells.length > 3 || !plain(a)) continue;
    // Its cell must not be what keeps a hidden arrow hidden.
    if (neighbours(geo.owner, level.w, level.h, a).some((k) => (geo.get(k) as Arrow).fog)) continue;
    for (const cell of a.cells) {
      const taken: number[] = [];
      for (let d = 0; d < 4; d++) if (ray(geo, cell, d as Dir).some((k) => k !== a.id)) taken.push(d);
      if (taken.length >= (lesson ? 1 : 2) && taken.length < 4) cands.push({ a, cell, taken, rank: taken.length + rng.next() * 1.5 - (a.cells.length - 2) * 1.2 });
    }
  }
  cands.sort((x, y) => y.rank - x.rank);
  let tries = 0;
  for (const c of cands) {
    if (placed >= want || tries > 60) break;
    const a = c.a;
    if (a.vane) continue;
    tries++;
    const cells = a.cells;
    const dir = a.dir;
    a.cells = [c.cell];
    a.vane = true;
    a.dir = rng.pick(c.taken) as Dir; // it starts looking at something: one waits for the right moment
    if (fine(level)) {
      placed++;
      continue;
    }
    a.cells = cells;
    a.dir = dir;
    delete a.vane;
  }
  return placed > 0;
}

/** Ids of the arrows from a cell to the edge, in a direction. */
function ray(b: Board, cell: number, dir: Dir): number[] {
  const step = [-b.w, 1, b.w, -1][dir];
  const out: number[] = [];
  let x = cell % b.w;
  let y = (cell - x) / b.w;
  for (let c = cell; ; ) {
    x += [0, 1, 0, -1][dir];
    y += [-1, 0, 1, 0][dir];
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return out;
    c += step;
    if (b.owner[c] >= 0 && out.indexOf(b.owner[c]) < 0) out.push(b.owner[c]);
  }
}

/** Pairs of arrows that lie beside each other, best one free at the start and the other not: the ribbon then matters. */
function addRibbons(level: Level, step: number, lesson: boolean): boolean {
  const rng = new RNG(hash32(level.seed, level.n, 0x41bb0));
  const want = count(level, rng, lesson, 2, 0.02 + step * 0.008, 5);
  const geo = new Board(level);
  let placed = 0;
  for (let pass = 0; pass < 2 && placed < want; pass++) {
    for (const a of rng.shuffle(level.arrows.slice())) {
      if (placed >= want) break;
      if (!plain(a) || (pass === 0 && !geo.isFree(a.id))) continue;
      for (const k of rng.shuffle(neighbours(geo.owner, level.w, level.h, a))) {
        const t = geo.get(k) as Arrow;
        if (!plain(t) || (pass === 0 && geo.isFree(t.id))) continue;
        if (geo.blockersOf(a.id).indexOf(t.id) >= 0 || geo.blockersOf(t.id).indexOf(a.id) >= 0) continue;
        a.ribbon = t.id;
        t.ribbon = a.id;
        if (fine(level)) {
          placed++;
          break;
        }
        delete a.ribbon;
        delete t.ribbon;
      }
    }
  }
  return placed > 0;
}

/** Ice on arrows that could otherwise go early; some need two cracks. */
function addIce(level: Level, step: number, lesson: boolean): boolean {
  const rng = new RNG(hash32(level.seed, level.n, 0x1ce));
  const want = count(level, rng, lesson, 3, 0.05 + step * 0.02, 14);
  const geo = new Board(level);
  let placed = 0;
  let twice = 0;
  for (let pass = 0; pass < 2 && placed < want; pass++) {
    for (const a of rng.shuffle(level.arrows.slice())) {
      if (placed >= want) break;
      if (!plain(a) || (pass === 0 && !geo.isFree(a.id))) continue;
      const beside = neighbours(geo.owner, level.w, level.h, a).length;
      if (!beside) continue;
      // A lesson shows both blocks: the first two need one crack, the third two.
      let need = lesson ? (placed === 2 ? 2 : 1) : rng.chance([0.1, 0.25, 0.45, 0.6][step]) && twice < 5 ? 2 : 1;
      if (need > beside) need = 1;
      a.ice = need;
      if (fine(level)) {
        placed++;
        if (need === 2) twice++;
        continue;
      }
      delete a.ice;
    }
  }
  return placed > 0;
}
