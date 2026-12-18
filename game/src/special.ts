// 2.0 PLAY: which special arrows a board gets, and how they are placed.
//
// Special arrows are added on top of the finished classic board, so the arrows
// themselves (cells, directions) never change. Everything is deterministic: it
// only depends on the level number (or the day) through its own RNG stream.
//
// Dependencies: arrow A needs arrow B gone first when B stands in A's line of
// travel, or when B is the key of A's padlock. A board stays solvable as long
// as that graph has no cycle, which every placement below checks.

import { Board } from './board';
import { INTRO } from './mechanics';
import { hash32, RNG } from './rng';
import type { Arrow, Level, SpecialKind } from './types';

export const KINDS: readonly SpecialKind[] = ['lock', 'fog', 'bomb'];

/** Spare moves a bomb gives on top of what is strictly needed, by difficulty. */
const SLACK = { easy: 6, normal: 4, hard: 3, expert: 2 } as const;

/** Which kinds a numbered level gets (none for levels 1-20). */
export function planLevel(n: number): SpecialKind[] {
  if (n < INTRO.lock) return [];
  if (n === INTRO.lock) return ['lock'];
  if (n === INTRO.fog) return ['fog'];
  if (n === INTRO.bomb) return ['bomb'];
  const rng = new RNG(hash32(n, 0x5bec1a1));
  const avail: SpecialKind[] = ['lock'];
  if (n > INTRO.fog) avail.push('fog');
  if (n > INTRO.bomb) avail.push('bomb');
  // Every 10th level is an expert level: it may combine two kinds (never a bomb with mystery arrows).
  if (n % 10 === 0 && avail.length > 1 && rng.chance(0.6)) {
    const combos: SpecialKind[][] = [['lock', 'fog']];
    if (avail.indexOf('bomb') >= 0) combos.push(['lock', 'bomb']);
    return rng.pick(combos);
  }
  if (rng.chance(0.34)) return [];
  return [avail[rng.weighted(avail.map((k) => (k === 'lock' ? 42 : k === 'fog' ? 28 : 24)))]];
}

/** Daily challenge: Monday padlocks, Wednesday mystery arrows, Friday a bomb, other days classic. */
export function planDaily(day: number): SpecialKind[] {
  const weekday = (((day + 3) % 7) + 7) % 7; // 1 Jan 2026 (day 0) is a Thursday; 0 = Monday
  if (weekday === 0) return ['lock'];
  if (weekday === 2) return ['fog'];
  if (weekday === 4) return ['bomb'];
  return [];
}

/** Adds the planned special arrows to a freshly generated board. Returns the same level. */
export function applySpecial(level: Level, kinds: SpecialKind[]): Level {
  if (!kinds.length) return level;
  const placed: SpecialKind[] = [];
  const intro = level.n === INTRO.lock || level.n === INTRO.fog || level.n === INTRO.bomb;
  if (kinds.indexOf('lock') >= 0 && addLocks(level, intro)) placed.push('lock');
  if (kinds.indexOf('fog') >= 0 && addFog(level, intro)) placed.push('fog');
  if (kinds.indexOf('bomb') >= 0 && addBombs(level, intro)) placed.push('bomb');
  if (placed.length) level.special = placed;
  return level;
}

/** Arrows that must leave before each arrow (blockers and padlock keys, in turn), as sets. */
function closures(level: Level): Map<number, Set<number>> {
  const b = new Board(level);
  const direct = new Map<number, number[]>();
  for (const a of level.arrows) {
    const d = b.blockersOf(a.id);
    if (a.lock !== undefined) d.push(a.lock);
    direct.set(a.id, d);
  }
  const memo = new Map<number, Set<number>>();
  const visit = (id: number): Set<number> => {
    const m = memo.get(id);
    if (m) return m;
    const s = new Set<number>();
    memo.set(id, s); // a cycle would be a bug elsewhere; this keeps it from looping
    for (const k of direct.get(id) ?? []) {
      s.add(k);
      for (const x of visit(k)) s.add(x);
    }
    return s;
  };
  for (const a of level.arrows) visit(a.id);
  return memo;
}

function addLocks(level: Level, intro: boolean): boolean {
  const rng = new RNG(hash32(level.seed, level.n, 0x10c4));
  const arrows = level.arrows;
  const maxPairs = intro || level.n < 40 ? 1 : level.n < 90 ? 2 : 3;
  const want = level.n === 0 ? 2 : intro ? 1 : 1 + rng.int(maxPairs);
  const geo = new Board(level);
  const free0 = new Set<number>(geo.freeArrows());
  let placed = 0;
  for (let k = 0; k < want; k++) {
    const clo = closures(level); // includes the pairs placed so far
    let done = false;
    // First try the nicest pairs (a locked arrow that would be free at once, a key that is buried), then any valid pair.
    for (let pass = 0; pass < 2 && !done; pass++) {
      const order = rng.shuffle(arrows.slice());
      for (const l of order) {
        if (l.lock !== undefined || l.key !== undefined) continue;
        if (pass === 0 && !free0.has(l.id)) continue;
        for (const key of rng.shuffle(arrows.slice())) {
          if (key.id === l.id || key.lock !== undefined || key.key !== undefined) continue;
          if (pass === 0 && free0.has(key.id)) continue;
          if ((clo.get(l.id) as Set<number>).has(key.id)) continue; // the lock would change nothing
          if ((clo.get(key.id) as Set<number>).has(l.id)) continue; // the key needs the locked arrow: dead end
          l.lock = key.id;
          key.key = l.id;
          done = true;
          break;
        }
        if (done) break;
      }
    }
    if (!done) break;
    placed++;
  }
  return placed > 0;
}

function addFog(level: Level, intro: boolean): boolean {
  const rng = new RNG(hash32(level.seed, level.n, 0xf06));
  const b = new Board(level);
  // Candidates: arrows hidden from the start (fog on an arrow that shows at once would be pointless).
  const cands = level.arrows.filter((a) => coveredAround(b, a) && a.lock === undefined && a.key === undefined);
  if (cands.length < 2) return false;
  const count = Math.min(cands.length, intro ? 4 : Math.max(3, Math.min(14, Math.round(level.arrows.length * 0.16))));
  for (const a of rng.shuffle(cands).slice(0, count)) a.fog = true;
  return true;
}

/** True when every neighbour of every cell of the arrow is covered by some arrow. */
function coveredAround(b: Board, a: Arrow): boolean {
  for (const c of a.cells) {
    const x = c % b.w;
    const y = (c - x) / b.w;
    const nb = [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]];
    for (const [nx, ny] of nb) {
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h || b.owner[ny * b.w + nx] < 0) return false;
    }
  }
  return true;
}

function addBombs(level: Level, intro: boolean): boolean {
  const rng = new RNG(hash32(level.seed, level.n, 0xb0b));
  const slack = intro ? SLACK.easy : SLACK[level.difficulty];
  const clo = closures(level);
  const bare = level.arrows.filter((a) => a.fog === undefined);
  // A bomb badge would sit on top of a padlock or key badge: avoid those arrows when there is a choice.
  const plain = bare.filter((a) => a.lock === undefined && a.key === undefined);
  // Prefer a bomb with a few arrows in front of it: that is a real order puzzle.
  const lo = intro ? 2 : 3;
  const hi = intro ? 6 : 14;
  let pool = plain.filter((a) => {
    const s = (clo.get(a.id) as Set<number>).size;
    return s >= lo && s <= hi;
  });
  if (!pool.length) pool = plain.filter((a) => (clo.get(a.id) as Set<number>).size >= 1);
  if (!pool.length) pool = plain.length ? plain : bare;
  if (!pool.length) return false;

  const wantTwo = level.n >= 150 && (level.difficulty === 'hard' || level.difficulty === 'expert');
  const tries = rng.shuffle(pool.slice());
  for (const first of tries.slice(0, 30)) {
    const sA = clo.get(first.id) as Set<number>;
    first.bomb = sA.size + 1 + slack;
    if (wantTwo) {
      for (const second of rng.shuffle(pool.slice()).slice(0, 30)) {
        if (second.id === first.id || sA.has(second.id)) continue;
        // Order: what the first bomb needs, the first bomb, what the second needs, the second bomb.
        const before = new Set<number>(sA);
        before.add(first.id);
        const sB = clo.get(second.id) as Set<number>;
        let extra = 0;
        for (const x of sB) if (!before.has(x)) extra++;
        second.bomb = before.size + extra + 1 + slack;
        if (solvesInTime(level)) return true;
        delete second.bomb;
      }
    }
    if (solvesInTime(level)) return true;
    delete first.bomb;
  }
  return false;
}

/** Plays the board following the hints (which are bomb-aware): true if no bomb goes off and the board clears. */
export function solvesInTime(level: Level): boolean {
  const b = new Board(level);
  let guard = 0;
  while (b.remaining > 0 && guard++ < 5000) {
    const id = b.bestHint();
    if (id < 0) return false;
    if (b.remove(id).exploded >= 0) return false;
  }
  return b.remaining === 0;
}
