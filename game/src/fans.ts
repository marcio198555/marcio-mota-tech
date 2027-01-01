// 5.0: four ways to play for those who love the puzzle itself (rules only; pages and dialogs: mode-fans.ts).
//
//   free:  a board of any size, from 8×12 to 48×72, in four grades; as many as one likes
//   gold:  one arrow is of gold: get it out with as few others as possible. Which ones must go is settled by the board:
//          whatever lies on its way, whatever lies on their way, and so on. Every other arrow is one too many.
//   clean: board after board with one single heart; what counts is the number of arrows
//   tower: a hundred floors, three hearts for every ten, and every floor has its own rule

import { Board } from './board';
import { generate, generateOnce } from './gen';
import type { GenParams } from './gen';
import { RNG, hash32 } from './rng';
import { applySpecial } from './special';
import type { Difficulty, Level, ShapeName } from './types';
import type { Step } from './difficulty';

export type FanKind = 'free' | 'gold' | 'clean' | 'tower' | 'shop' | 'wind' | 'thread';

/** Many shapes that also look good on a tall board. */
const SHAPES: readonly ShapeName[] = ['heart', 'star', 'ellipse', 'hexagon', 'diamond', 'ring', 'round', 'hourglass', 'plus', 'cross', 'arrow', 'triangle', 'blob', 'frame'];

const params = (w: number, h: number, seed: number, shape: ShapeName, difficulty: Difficulty, lenMax: number, freeTarget: number, straight: number): GenParams =>
  ({ n: 0, w, h, shape, difficulty, lenMin: 2, lenMax, freeTarget, straight, seed });

// ---- free play --------------------------------------------------------------------------------------------------------------------

export interface Size {
  id: string;
  w: number;
  h: number;
  /** How many tries the maker has for the best board (the big ones take their time on a slow phone). */
  tries: number;
}
export const SIZES: readonly Size[] = [
  { id: 'S', w: 8, h: 12, tries: 10 },
  { id: 'M', w: 12, h: 18, tries: 10 },
  { id: 'L', w: 16, h: 24, tries: 8 },
  { id: 'XL', w: 24, h: 36, tries: 4 },
  { id: 'XXL', w: 32, h: 48, tries: 2 },
  { id: 'MAX', w: 48, h: 72, tries: 1 },
];
/** The four grades: how long an arrow may get, how many are free at the start, how straight they lie. */
export const GRADES: readonly { len: number; free: number; straight: number; name: Difficulty }[] = [
  { len: 7, free: 0.4, straight: 0.7, name: 'easy' },
  { len: 11, free: 0.22, straight: 0.58, name: 'normal' },
  { len: 16, free: 0.11, straight: 0.5, name: 'hard' },
  { len: 24, free: 0.05, straight: 0.42, name: 'expert' },
];
/** On boards from this many arrows on, a heart comes back after so many arrows. */
export const HEART_BACK = 60;

export function freeLevel(size: number, grade: number, seed: number): Level {
  const s = SIZES[size];
  const g = GRADES[grade];
  const rng = new RNG(hash32(seed, 0xf4ee, size * 8 + grade));
  // two boards out of five are full rectangles: the more cells, the better for a puzzle; the others have a shape
  const shape: ShapeName = size === 0 || rng.chance(0.4) ? 'rect' : rng.pick(SHAPES);
  return generate(params(s.w, s.h, hash32(seed, 0xf4ee, size, grade), shape, g.name, g.len, g.free, g.straight), s.tries);
}

// ---- the arrow of gold ------------------------------------------------------------------------------------------------------------

export interface GoldBoard {
  level: Level;
  /** Its number, and how many arrows have to leave (with itself). */
  gold: number;
  par: number;
}
/** How many riddles there are with a number (they go on after that). */
export const GOLDS = 100;

/** So many arrows should have to leave in riddle `n`. */
export function parOf(n: number): number {
  return n <= 2 ? 3 : Math.round(3 + 25 * (1 - Math.exp(-(n - 1) / 42)));
}

/** The arrow that fits best: about `par` have to leave, it starts well inside, and a good many others lead astray. */
export function findGold(level: Level, par: number): { gold: number; par: number; score: number } {
  const b = new Board(level);
  const free = b.freeArrows();
  let best = { gold: -1, par: 0, score: -1e9 };
  for (const a of level.arrows) {
    const need = b.mustLeaveFirst(a.id);
    if (need.length < 1) continue;
    const head = a.cells[a.cells.length - 1];
    const [x, y] = [head % level.w, Math.floor(head / level.w)];
    const mid = 1 - Math.max(Math.abs(x / (level.w - 1) - 0.5), Math.abs(y / (level.h - 1) - 0.5)) * 2;
    const astray = free.filter((f) => need.indexOf(f) < 0).length / Math.max(1, free.length);
    const score = -Math.abs(need.length + 1 - par) * 1.6 + mid * 1.2 + Math.min(4, a.cells.length) * 0.25 + astray * 1.5;
    if (score > best.score) best = { gold: a.id, par: need.length + 1, score };
  }
  return best;
}

/** What the four steps of difficulty (difficulty.ts) do to these boards. Medium is the plain measure. */
const PAR = [0.6, 1, 1.45, 2];
const MORE = [0, 0, 3, 7];
const WIDE = [14, 16, 19, 22];
const FREE = [0.42, 0.3, 0.2, 0.12];

export function goldBoard(n: number, step: Step = 1): GoldBoard {
  const par = Math.max(3, Math.round(parOf(n) * PAR[step]) + MORE[step]);
  const seed = step === 1 ? hash32(n, 0x601d) : hash32(n, 0x601d, step);
  const w = Math.max(5, Math.min(WIDE[step], Math.round(Math.sqrt(par * 8.6))));
  const h = Math.min(Math.round(WIDE[step] * 1.5), Math.round(w * 1.42));
  let best: GoldBoard | null = null;
  let top = -1e9;
  for (let i = 0; i < 18; i++) {
    const rng = new RNG(hash32(seed, i));
    const shape: ShapeName = w < 8 || rng.chance(0.5) ? 'rect' : rng.pick(SHAPES);
    const level = generateOnce(params(w, h, hash32(seed, i, 7), shape, 'normal', Math.min(12, 3 + Math.round(w * 0.6)), FREE[step], 0.55), hash32(seed, i, 7));
    const g = findGold(level, par);
    if (g.gold >= 0 && g.score > top) {
      top = g.score;
      best = { level, gold: g.gold, par: g.par };
    }
    if (best && best.par === par && i >= 5) break;
  }
  return best as GoldBoard;
}

/** Stars: as few as possible, one or two too many, more. */
export const goldStars = (moves: number, par: number): number => (moves <= par ? 3 : moves <= par + 2 ? 2 : 1);

/** The order in which what is left leaves the board when the arrow of gold is out. */
export function clearing(board: Board): number[] {
  const b = new Board({ n: 0, w: board.w, h: board.h, shape: 'rect', difficulty: 'normal', seed: 0, cellCount: 0, arrows: board.arrows.filter((a) => !!a).map((a) => ({ id: (a as { id: number }).id, cells: (a as { cells: number[] }).cells, dir: (a as { dir: 0 | 1 | 2 | 3 }).dir })) });
  const out: number[] = [];
  for (let go = true; go; ) {
    go = false;
    for (const id of b.freeArrows()) {
      b.remove(id);
      out.push(id);
      go = true;
    }
  }
  return out;
}

// ---- one heart --------------------------------------------------------------------------------------------------------------------------

/** Board number `i` (from 0) of a run. */
export function cleanLevel(i: number, seed: number, step: Step = 1): Level {
  const w = Math.min([12, 16, 20, 24][step], [5, 6, 9, 12][step] + Math.floor(i * [0.5, 0.75, 1, 1][step]));
  const h = Math.round(w * (step < 2 ? 1.4 : 1.45));
  const s = hash32(seed, i, 0xc1ea);
  const rng = new RNG(s);
  const shape: ShapeName = w < 8 || rng.chance(0.45) ? 'rect' : rng.pick(SHAPES);
  const ramp = Math.min(1, i / 14);
  const free = [0.48, 0.4, 0.24, 0.13][step] - [0.2, 0.26, 0.15, 0.09][step] * ramp;
  const name: Difficulty = step === 3 ? 'expert' : step === 2 || i >= 4 ? (step ? 'hard' : 'normal') : 'normal';
  return generate(params(w, h, s, shape, name, Math.min([10, 14, 18, 22][step], 4 + Math.round(w * 0.6)), free, step < 3 ? 0.55 : 0.45), w > 18 ? 4 : 8);
}

// ---- the tower ----------------------------------------------------------------------------------------------------------------------------

export const FLOORS = 100;
export const BLOCK = 10;
/** What a floor asks for: a plain board; the arrow of gold; before the time is up; padlocks; mystery arrows; bombs; all arrows of one colour; the big board under each landing. */
export type Rule = 'plain' | 'gold' | 'clock' | 'lock' | 'fog' | 'bomb' | 'mono' | 'boss';

const PLAN: readonly (readonly Rule[])[] = [
  ['plain', 'plain', 'gold', 'plain', 'clock', 'plain', 'gold', 'mono', 'clock', 'boss'],
  ['plain', 'gold', 'lock', 'plain', 'clock', 'mono', 'gold', 'lock', 'clock', 'boss'],
  ['plain', 'fog', 'gold', 'lock', 'clock', 'plain', 'fog', 'mono', 'gold', 'boss'],
  ['plain', 'bomb', 'clock', 'gold', 'fog', 'mono', 'bomb', 'lock', 'gold', 'boss'],
];
/** `floor`: 1 to 100 (and on). */
export function ruleOf(floor: number): Rule {
  const block = Math.floor((floor - 1) / BLOCK);
  const row = block < PLAN.length ? block : 1 + ((block - 1) % (PLAN.length - 1));
  return PLAN[row][(floor - 1) % BLOCK];
}
/** The landing below a floor: there the hearts are filled up, and there one falls back to (0: the ground). */
export const landingOf = (floor: number): number => Math.floor((floor - 1) / BLOCK) * BLOCK;

export interface FloorBoard {
  level: Level;
  rule: Rule;
  /** The arrow of gold and how many must leave (rule gold). */
  gold: number;
  par: number;
  /** Time for the board (rule clock), in milliseconds. */
  ms: number;
}

/** `turn`: how often this block was begun: another turn, other boards. */
export function floorBoard(floor: number, turn: number, step: Step = 1): FloorBoard {
  const rule = ruleOf(floor);
  const up = Math.min(1, (floor - 1) / (FLOORS - 1));
  const seed = step === 1 ? hash32(floor, turn, 0x70e2) : hash32(floor, turn, 0x70e2, step);
  const wider = [-1, 0, 2, 4][step];
  const widest = [12, 16, 20, 22][step];
  const fewer = [1.3, 1, 0.75, 0.55][step];
  const rng = new RNG(seed);
  if (rule === 'gold') {
    const par = Math.max(3, Math.round((3 + 11 * up) * PAR[step]) + MORE[step]);
    let best: GoldBoard | null = null;
    let top = -1e9;
    const w = Math.max(5, Math.min([11, 13, 16, 18][step], Math.round(Math.sqrt(par * 8.6))));
    for (let i = 0; i < 12; i++) {
      const s = hash32(seed, i, 7);
      const level = generateOnce(params(w, Math.round(w * 1.42), s, w < 8 || rng.chance(0.5) ? 'rect' : rng.pick(SHAPES), 'normal', Math.min(12, 3 + Math.round(w * 0.6)), FREE[step], 0.55), s);
      const g = findGold(level, par);
      if (g.gold >= 0 && g.score > top) {
        top = g.score;
        best = { level, gold: g.gold, par: g.par };
      }
    }
    const b = best as GoldBoard;
    return { level: b.level, rule, gold: b.gold, par: b.par, ms: 0 };
  }
  const big = rule === 'boss' ? 3 : 0;
  const w = Math.max(5, Math.min(widest, 6 + Math.round(up * 7) + big + wider));
  const h = Math.min(Math.round(widest * 1.5), Math.round(w * 1.4));
  const shape: ShapeName = w < 8 || rule === 'boss' || rng.chance(0.4) ? 'rect' : rng.pick(SHAPES);
  const free = ((rule === 'boss' ? 0.2 : 0.38) - (rule === 'boss' ? 0.12 : 0.24) * up) * fewer;
  const make = (k: number): Level => generate(params(w, h, k ? hash32(seed, k) : seed, k > 2 ? 'rect' : shape, rule === 'boss' ? 'hard' : 'normal', Math.min(14, 4 + Math.round(w * 0.6)), free, 0.55), 8);
  let level = make(0);
  if (rule === 'lock' || rule === 'fog' || rule === 'bomb') {
    for (let k = 0; k < 12; k++) {
      if (k) level = make(k); // (there was no good place for it on the board before)
      level.n = 1; // one pair, one bomb while they are placed (0 stands for the big daily board)
      applySpecial(level, [rule]);
      level.n = 0;
      if ((level.special ?? []).indexOf(rule) >= 0) break;
    }
  }
  const each = (1650 - 650 * up) * [1.5, 1, 0.88, 0.8][step];
  return { level, rule, gold: -1, par: 0, ms: rule === 'clock' ? Math.round((6000 + level.arrows.length * each) / 1000) * 1000 : 0 };
}

// ---- what is kept -----------------------------------------------------------------------------------------------------------------------------

export type Shelved = 'gold' | 'clean' | 'tower';

export interface FanSave {
  free: {
    size: number;
    grade: number;
    /** Boards cleared so far; the number of the next one. */
    won: number;
    seed: number;
    /** Best times in seconds, by size and grade ("2-1"), and boards cleared there. */
    best: Record<string, number>;
    done: Record<string, number>;
  };
  /** Stars by number, the riddle that comes next. */
  /** `undid`: how often an arrow was taken back on a board that is under way (by its key). */
  gold: { at: number; stars: Record<string, number>; undid?: Record<string, number> };
  /** Best run in arrows; the run that is under way (seed 0: none), and the best one before it. */
  clean: { best: number; seed: number; i: number; arrows: number; from: number };
  /** Floors done, highest floor ever, hearts, how often this block was begun; `saved`: the hearts of this block were given back once. */
  tower: { floor: number; best: number; hearts: number; turn: number; saved: boolean };
  /** The step of difficulty that what stands above belongs to; the progress of the other steps waits on the shelf. */
  on: Record<Shelved, Step>;
  /** wind and thread (modes.ts): stars by board number, for each way and step ("wind 2"). */
  ways?: Record<string, Record<string, number>>;
  /** A way left halfway, by the key of its board: breaths or cuts paid, the wind, the last arrow. */
  wayAt?: Record<string, [number, number, number]>;
  shelf: Record<string, unknown>;
  /** Collections (sets.ts): the set that is worn ('': as the world is), and those the player has been told of. */
  worn: string;
  told: string[];
}

export const freshFans = (): FanSave => ({
  free: { size: 1, grade: 1, won: 0, seed: 1, best: {}, done: {} },
  gold: { at: 1, stars: {} },
  clean: { best: 0, seed: 0, i: 0, arrows: 0, from: 0 },
  tower: { floor: 0, best: 0, hearts: 3, turn: 0, saved: false },
  on: { gold: 1, clean: 1, tower: 1 },
  shelf: {},
  worn: '',
  told: [],
});

const num = (v: unknown, a: number, b: number, d: number): number => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d);
const table = (v: unknown, a: number, b: number): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (typeof x === 'number' && isFinite(x)) out[k] = Math.max(a, Math.min(b, Math.floor(x)));
  return out;
};

const goldOf = (g: Record<string, unknown>): FanSave['gold'] => {
  const undid = table(g.undid, 1, 99); // 5.0: the arrows taken back on a riddle that is under way were forgotten at every start
  return { at: num(g.at, 1, 99999, 1), stars: table(g.stars, 1, 3), ...(Object.keys(undid).length ? { undid } : {}) };
};
const cleanOf = (c: Record<string, unknown>): FanSave['clean'] => ({ best: num(c.best, 0, 1e9, 0), seed: num(c.seed, 0, 2 ** 31, 0), i: num(c.i, 0, 99999, 0), arrows: num(c.arrows, 0, 1e9, 0), from: num(c.from, 0, 1e9, 0) });
const towerOf = (w: Record<string, unknown>): FanSave['tower'] => {
  const floor = num(w.floor, 0, 99999, 0);
  return { floor, best: Math.max(floor, num(w.best, 0, 99999, 0)), hearts: num(w.hearts, 1, 3, 3), turn: num(w.turn, 0, 1e6, 0), saved: w.saved === true };
};
const READ = { gold: goldOf, clean: cleanOf, tower: towerOf } as const;
/** 5.0: the stars of the wind and of the thread by way and step ("wind 2"), and a riddle of theirs that was left halfway. (Both were written
 *  into the save and never read from it: whoever closed the game found riddle 1 again, and a riddle taken up again had its price forgotten.) */
const waysOf = (v: unknown): NonNullable<FanSave['ways']> => {
  const out: NonNullable<FanSave['ways']> = {};
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (/^(wind|thread) [0-3]$/.test(k)) out[k] = table(x, 1, 3);
  return out;
};
const wayAtOf = (v: unknown): NonNullable<FanSave['wayAt']> => {
  const out: NonNullable<FanSave['wayAt']> = {};
  if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(-24))
      if (k.length <= 40 && Array.isArray(x) && x.length === 3) out[k] = [num(x[0], 0, 9999, 0), num(x[1], 0, 3, 0), num(x[2], -1, 9999, -1)];
  return out;
};

/** Lays the progress of `step` on the table: what was there goes to the shelf, and nothing is lost. */
export function fitStep(S: FanSave, kind: Shelved, step: Step): void {
  const was = S.on[kind];
  if (was === step) return;
  S.shelf[kind + was] = S[kind];
  Object.assign(S, { [kind]: READ[kind]((S.shelf[kind + step] ?? {}) as Record<string, unknown>) });
  delete S.shelf[kind + step];
  S.on[kind] = step;
}

/** The progress of a mode in every step that was played. */
export function allSteps<K extends Shelved>(S: FanSave, kind: K): FanSave[K][] {
  const out: FanSave[K][] = [S[kind]];
  for (let i = 0; i < 4; i++) if (i !== S.on[kind] && S.shelf[kind + i]) out.push(S.shelf[kind + i] as FanSave[K]);
  return out;
}

/** Reads what was kept; whatever is missing or damaged starts afresh. */
export function fanSave(v: unknown): FanSave {
  const d = freshFans();
  if (!v || typeof v !== 'object') return d;
  const s = v as Partial<Record<keyof FanSave, Record<string, unknown>>>;
  const [f, g, c, w] = [s.free ?? {}, s.gold ?? {}, s.clean ?? {}, s.tower ?? {}];
  const on = { ...d.on };
  const shelf: Record<string, unknown> = {};
  const raw = (v as { on?: Record<string, unknown>; shelf?: Record<string, unknown> });
  for (const k of ['gold', 'clean', 'tower'] as const) {
    on[k] = num(raw.on?.[k], 0, 3, 1) as Step;
    for (let i = 0; i < 4; i++) {
      const x = raw.shelf?.[k + i];
      if (i !== on[k] && x && typeof x === 'object') shelf[k + i] = READ[k](x as Record<string, unknown>);
    }
  }
  const ways = waysOf((v as { ways?: unknown }).ways);
  const wayAt = wayAtOf((v as { wayAt?: unknown }).wayAt);
  return {
    free: { size: num(f.size, 0, SIZES.length - 1, d.free.size), grade: num(f.grade, 0, 3, 1), won: num(f.won, 0, 1e9, 0), seed: num(f.seed, 1, 2 ** 31, 1), best: table(f.best, 1, 1e6), done: table(f.done, 0, 1e9) },
    gold: goldOf(g),
    clean: cleanOf(c),
    tower: towerOf(w),
    on,
    shelf,
    worn: typeof (v as { worn?: unknown }).worn === 'string' ? (v as { worn: string }).worn.slice(0, 20) : '',
    told: Array.isArray((v as { told?: unknown }).told) ? (v as { told: unknown[] }).told.filter((x): x is string => typeof x === 'string').slice(0, 40) : [],
    ...(Object.keys(ways).length ? { ways } : {}),
    ...(Object.keys(wayAt).length ? { wayAt } : {}),
  };
}
