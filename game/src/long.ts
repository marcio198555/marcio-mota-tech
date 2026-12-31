// 5.0: what keeps the game long, for the flat boards: the master journey (20 worlds, 30 boards each, for each of the
// four difficulties), the week's seven boards (out of the date, offline), the endless road, and what one collects there.
// Rules and boards only; the pages are in mode-long.ts. All boards here are new in 5.0 and must stay as they are once
// released (test/long.test.ts keeps their print).

import { MAX_H, MAX_W, dailyParams, difficultyOf, makeDaily, makeLevel } from './levels';
import { INTRO } from './mechanics';
import { planDaily, planLevel } from './special';
import { Board, levelStats } from './board';
import { generateOnce } from './gen';
import type { GenParams } from './gen';
import { RNG, hash32 } from './rng';
import { buildMask } from './shapes';
import { applySpecial } from './special';
import { COMES, LATER, applyLater, planTroubles, spread } from './kinds';
import type { Later } from './kinds';
import type { Difficulty, Level, ShapeName, SpecialKind } from './types';
import type { Step } from './difficulty';

// ---- shapes of our own -------------------------------------------------------------------------------------------------------

/** A silhouette as a rule over -1..1 in both directions (x to the right, y down). */
type Figure = (x: number, y: number) => boolean;
const circle = (x: number, y: number, cx: number, cy: number, r: number): boolean => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;

export const FIGURES: Record<string, Figure> = {
  twins: (x, y) => Math.abs(y) < 0.14 ? Math.abs(x) < 0.45 : Math.abs(y - (y < 0 ? -0.55 : 0.55)) < 0.45,
  windows: (x, y) => !(Math.abs(Math.abs(x) - 0.45) < 0.2 && Math.abs(Math.abs(y) - 0.45) < 0.2),
  clover: (x, y) => circle(x, y, -0.45, -0.45, 0.56) || circle(x, y, 0.45, -0.45, 0.56) || circle(x, y, -0.45, 0.45, 0.56) || circle(x, y, 0.45, 0.45, 0.56),
  moon: (x, y) => circle(x, y, 0, 0, 1.02) && !circle(x, y, 0.55, -0.12, 0.62),
  zigzag: (x, y) => Math.abs(x - 0.42 * (Math.abs(((y * 1.5 + 0.5) % 2 + 2) % 2 - 1) * 2 - 1)) < 0.6,
  stairs: (x, y) => x - y * 0.95 < 0.75 && x - y * 0.95 > -0.75,
  butterfly: (x, y) => Math.abs(y) <= 0.28 + Math.abs(x) * 0.72,
  bowtie: (x, y) => Math.abs(x) <= 0.3 + Math.abs(y) * 0.7,
  crown: (x, y) => y > -0.15 || y > -1 + 0.85 * Math.min(1, Math.min(Math.abs(x + 1), Math.abs(x), Math.abs(x - 1)) * 2.6),
  capsules: (x, y) => Math.abs(x) > 0.1 && (Math.abs(y) < 0.7 || circle(Math.abs(x), Math.abs(y), 0.55, 0.62, 0.46)),
  cross2: (x, y) => Math.abs(x) - Math.abs(y) < 0.3 && Math.abs(x) - Math.abs(y) > -0.3 || Math.max(Math.abs(x), Math.abs(y)) < 0.45,
  eight: (x, y) => (circle(x, y * 1.45, 0, -0.72, 0.9) || circle(x, y * 1.45, 0, 0.72, 0.9)) && !circle(x, y, 0, -0.5, 0.2) && !circle(x, y, 0, 0.5, 0.2),
  chapel: (x, y) => y > -0.35 ? Math.abs(x) < 0.82 : Math.abs(x) < (y + 1) * 1.25,
  letterH: (x, y) => Math.abs(x) > 0.3 || Math.abs(y) < 0.3,
  drop: (x, y) => circle(x, y, 0, 0.28, 0.74) || (y < 0.1 && Math.abs(x) < (y + 1) * 0.62),
};

const OLD_SHAPES: readonly ShapeName[] = ['rect', 'round', 'diamond', 'ellipse', 'heart', 'plus', 'ring', 'hexagon', 'triangle', 'hourglass', 'star', 'frame', 'cross', 'arrow', 'blob'];
export const SHAPE_NAMES: readonly string[] = [...OLD_SHAPES, ...Object.keys(FIGURES)];

/** The cells of a shape, always in one connected piece big enough to draw on. */
export function maskOf(shape: string, w: number, h: number, rng: RNG): Uint8Array {
  const f = FIGURES[shape];
  if (!f) return buildMask(shape as ShapeName, w, h, rng);
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) m[y * w + x] = f(((x + 0.5) / w) * 2 - 1, ((y + 0.5) / h) * 2 - 1) ? 1 : 0;
  return m;
}

// ---- kinds of boards ---------------------------------------------------------------------------------------------------------

/** What a board is like, besides its shape: how its arrows lie. */
export type Kind = 'classic' | 'serpents' | 'needles' | 'avenues' | 'knots' | 'lanes';
export const KINDS_OF: Record<Kind, { lenMin: number; lenMax: number; straight: number }> = {
  classic: { lenMin: 2, lenMax: 11, straight: 0.55 },
  serpents: { lenMin: 4, lenMax: 20, straight: 0.3 },
  needles: { lenMin: 2, lenMax: 4, straight: 0.3 },
  avenues: { lenMin: 3, lenMax: 14, straight: 0.9 },
  knots: { lenMin: 3, lenMax: 9, straight: 0.08 },
  lanes: { lenMin: 2, lenMax: 8, straight: 0.6 },
};
const KIND_ORDER: readonly Kind[] = ['classic', 'avenues', 'serpents', 'knots', 'needles', 'lanes'];

/** What each step asks of a board: how many arrows may go at the start, and how much a far blocker, a narrow moment and depth count. */
interface Want { free: number; far: number; narrow: number; depth: number; tries: number }
const WANT: readonly Want[] = [
  { free: 0.55, far: -2, narrow: -3, depth: -0.05, tries: 6 },
  { free: 0.32, far: 1, narrow: 1, depth: 0.05, tries: 8 },
  { free: 0.2, far: 4, narrow: 3, depth: 0.12, tries: 10 },
  { free: 0.12, far: 6, narrow: 5, depth: 0.18, tries: 12 },
];
const NAMES: readonly Difficulty[] = ['easy', 'normal', 'hard', 'expert'];

export interface Feel { free: number; depth: number; narrow: number; far: number; holes: number }
/** How a board plays, by solving it: see Want. */
export function feel(level: Level, seed: number): Feel {
  const st = levelStats(level);
  const b = new Board(level);
  b.zen = true;
  const rng = new RNG(seed);
  let free = 0, narrow = 0, moves = 0;
  let far = 0, blocked = 0;
  for (const a of level.arrows) {
    const p = b.probe(a.id);
    if (!p.free) {
      blocked++;
      if (p.steps >= 2) far++;
    }
  }
  while (b.remaining > 0) {
    const f = b.freeArrows();
    if (!f.length) break;
    free += f.length / b.remaining;
    if (f.length <= 2 && b.remaining > 4) narrow++;
    moves++;
    b.remove(f[rng.int(f.length)]);
  }
  return { free: free / Math.max(1, moves), depth: st.depth, narrow: narrow / Math.max(1, moves), far: blocked ? far / blocked : 0, holes: st.holes / Math.max(1, level.cellCount) };
}

export interface Spec {
  w: number;
  h: number;
  shape: string;
  kind: Kind;
  step: Step;
  seed: number;
  special: SpecialKind[];
  /** Level number the special pieces think of (more of them further on). */
  grade: number;
  /** Ice, ribbon, weathercock (kinds.ts). */
  later?: Later[];
}

/** The best of a few candidates for this spec. Solvable by the way it is built (gen.ts), special pieces included. */
export function buildBoard(s: Spec): Level {
  const k = KINDS_OF[s.kind];
  const want = WANT[s.step];
  const rng = new RNG(hash32(s.seed, 0x5a9e));
  const mask = maskOf(s.shape, s.w, s.h, rng);
  const p: GenParams = {
    n: 0, w: s.w, h: s.h, shape: 'rect', difficulty: NAMES[s.step],
    lenMin: k.lenMin, lenMax: k.lenMax, freeTarget: want.free * 0.8, straight: k.straight, seed: s.seed, mask,
  };
  let best: Level | null = null;
  let top = -Infinity;
  for (let i = 0; i < want.tries; i++) {
    const l = generateOnce(p, hash32(s.seed, i, 0x3a57));
    const f = feel(l, i + 1);
    const score = -Math.abs(f.free - want.free) * 12 + f.far * want.far + f.narrow * want.narrow + f.depth * want.depth - f.holes * 30;
    if (score > top) {
      top = score;
      best = l;
    }
  }
  const level = best as Level;
  level.shape = (OLD_SHAPES as readonly string[]).indexOf(s.shape) >= 0 ? (s.shape as ShapeName) : 'blob';
  if (s.special.length) {
    level.n = s.grade; // (0 stands for the board of the day there, and some numbers for the first meeting)
    applySpecial(level, s.special);
    level.n = 0;
  }
  if (s.later?.length) applyLater(level, s.later, s.step, false);
  return level;
}

// ---- the sizes ---------------------------------------------------------------------------------------------------------------

/** Width of a board by step, from the first world to the last. A phone shows up to 16 cells across comfortably. */
const WIDTH: readonly (readonly [number, number])[] = [[6, 9], [8, 12], [10, 14], [12, 16]];
/** Within ten boards the size rises and falls: a breather in the middle, a big one at the end. */
const WAVE: readonly number[] = [-1, 0, 0, 1, -2, 0, 1, 1, -1, 2];

function sizeOf(step: Step, up: number, i: number): [number, number] {
  const [a, b] = WIDTH[step];
  const w = Math.max(5, Math.min(16, Math.round(a + (b - a) * up) + WAVE[i % WAVE.length]));
  return [w, Math.min(24, Math.round(w * 1.4))];
}

/** Which special pieces a board of a step may have. */
function specialsOf(step: Step, rng: RNG): SpecialKind[] {
  if (step === 0) return [];
  if (step === 1) return rng.chance(0.25) ? ['lock'] : [];
  if (step === 2) return rng.chance(0.45) ? [rng.pick(['lock', 'fog', 'bomb'] as const)] : [];
  if (!rng.chance(0.7)) return [];
  return rng.pick([['lock', 'fog'], ['lock', 'bomb'], ['fog'], ['bomb'], ['lock']] as SpecialKind[][]);
}

/** A board on the road: `up` 0..1 how far on it is, `i` its place in the run (for the wave and the variety). */
function roadSpec(salt: number, i: number, step: Step, up: number): Spec {
  const seed = hash32(salt, i, step, 0x10a9);
  const rng = new RNG(hash32(seed, 0x51));
  const [w, h] = sizeOf(step, up, i);
  // shapes and kinds take turns, so that two neighbours are never alike
  const order = new RNG(hash32(salt, 0x5ae5)).shuffle(SHAPE_NAMES.slice());
  let shape = order[(i + salt) % order.length];
  if (i % 4 === 0) shape = 'rect';
  // (thin and holed silhouettes need room)
  if (w < 9 && (FIGURES[shape] || shape === 'heart' || shape === 'star' || shape === 'ring' || shape === 'arrow' || shape === 'frame')) shape = rng.pick(['rect', 'round', 'plus', 'hexagon', 'diamond']);
  const kind = KIND_ORDER[(i + Math.floor(i / KIND_ORDER.length) + salt) % KIND_ORDER.length];
  const old = specialsOf(step, rng);
  // ice from the start of a run, the ribbon a little further on, the weathercock further still; never with a bomb
  const own = new RNG(hash32(seed, 0x1a7e));
  const avail = LATER.filter((_, k) => up >= [0, 0.1, 0.25][k]);
  const later = spread.on && own.chance([0.25, 0.4, 0.55, 0.65][step]) ? [own.pick(avail)] : [];
  const special = later.length ? old.filter((k) => k !== 'bomb').slice(0, 1) : old;
  return { w, h, shape, kind, step, seed, special, later, grade: 60 + Math.round(up * 120) };
}

// ---- the journey itself --------------------------------------------------------------------------------------------------------

/** Easy and medium stay as released up to here; after it their boards grow on (the released ones stopped growing near 160). */
export const GROW_AFTER = 200;
/** Width of the new journey boards by step: [from level, width]. */
const JOURNEY: readonly (readonly (readonly [number, number])[])[] = [
  [[1, 12], [261, 13], [341, 14]],
  [[1, 14], [261, 15], [341, 16]],
  [[1, 9], [4, 10], [21, 11], [51, 12], [101, 13], [181, 14], [301, 15]],
  [[1, 11], [4, 12], [21, 13], [51, 14], [101, 15], [181, 16]],
];

/**
 * A level of the journey at a step. Boards a player may have played stay: below `since` (the first level he had not
 * reached when the new ones came), and easy and medium up to GROW_AFTER, it is the released board. Beyond, hard and
 * expert have boards of their own from the first level, larger, deeper and trickier; easy and medium grow on.
 */
export function journeyLevel(n: number, special: boolean, step: Step, since: number): Level {
  if (n < since) return makeLevel(n, special, step);
  if (step < 2 && n <= GROW_AFTER) {
    // The released board; the later kinds may join it for somebody who has not played it yet.
    if (!special || !spread.on) return makeLevel(n, special, step);
    const old = planLevel(n);
    const t = planTroubles(n, step, old);
    if (!t.later.length) return makeLevel(n, special, step);
    const level = applySpecial(makeLevel(n, false, step), t.old);
    return applyLater(level, t.later, step, n === COMES[t.later[0]][step]);
  }
  const seed = hash32(n, step, 0x70c4);
  const rng = new RNG(hash32(seed, 0x51));
  const rhythm = difficultyOf(n);
  let w = 0;
  for (const [from, width] of JOURNEY[step]) if (n >= from) w = width;
  w = Math.min(MAX_W, w + (rhythm === 'expert' ? 1 : n % 10 === 3 || n % 10 === 7 ? -1 : 0));
  const order = new RNG(0x10c4).shuffle(SHAPE_NAMES.slice());
  const shape = n <= 3 || n % 4 === 0 ? 'rect' : order[(n + step * 7) % order.length];
  const kind = n <= 3 ? 'classic' : KIND_ORDER[(n + Math.floor(n / KIND_ORDER.length)) % KIND_ORDER.length];
  // (easy and medium keep their gentle start: what is asked of the board is one step above the released one's, no more)
  const level = buildBoard({ w, h: Math.min(MAX_H, Math.round(w * 1.4)), shape, kind, step: step < 2 ? ((step + 1) as Step) : step, seed, special: [], grade: n });
  level.n = n;
  level.difficulty = rhythm;
  if (special) {
    const plan = planLevel(n);
    if (step === 3 && !plan.length && n > INTRO.bomb) plan.push(rng.pick(['lock', 'bomb'] as const));
    const t = spread.on ? planTroubles(n, step, plan) : { old: plan, later: [] };
    applySpecial(level, t.old);
    if (t.later.length) applyLater(level, t.later, step, n === COMES[t.later[0]][step]);
  }
  return level;
}

/** The board of the day at a step: medium is the released one, the same for everybody; the others have their own. */
export function dailyLevel(day: number, special: boolean, step: Step): Level {
  if (step === 1) return makeDaily(day, special);
  const seed = hash32(day, step, 0x0da1);
  const rng = new RNG(hash32(seed, 0x51));
  const [w, h] = [[9, 13], [0, 0], [15, 21], [16, 23]][step];
  const level = buildBoard({ w, h, shape: dailyParams(day).shape, kind: KIND_ORDER[((day % KIND_ORDER.length) + KIND_ORDER.length) % KIND_ORDER.length], step, seed, special: [], grade: 0 });
  level.difficulty = NAMES[step];
  if (special && step > 0) {
    const plan = planDaily(day);
    if (step === 3 && !plan.length) plan.push(rng.pick(['lock', 'fog', 'bomb'] as const));
    level.n = 120; // (the amounts of a board well on the way)
    applySpecial(level, plan);
    level.n = 0;
  }
  return level;
}

// ---- the master journey ------------------------------------------------------------------------------------------------------

export const MASTER_WORLDS = 20;
export const PER_WORLD = 30;
/** The journey opens with the second world; a master world opens when so many boards of the one before it are done (at any step). */
export const OPEN_NEXT = 15;

export function masterSpec(world: number, i: number, step: Step): Spec {
  const up = Math.min(1, (world - 1 + i / PER_WORLD) / (MASTER_WORLDS - 1));
  return roadSpec(1000 + world, i, step, up);
}
export const masterLevel = (world: number, i: number, step: Step): Level => buildBoard(masterSpec(world, i, step));

// ---- the week ----------------------------------------------------------------------------------------------------------------

export const PER_WEEK = 7;
/** Day index (levels.ts) of the Monday of week 0: 28 December 2026. */
export const WEEK0 = 361;
export const weekOfDay = (day: number): number => Math.max(0, Math.floor((day - WEEK0) / 7));

export function weekSpec(week: number, i: number, step: Step): Spec {
  // from Monday to Sunday it gets harder: the last one is the big one
  const s = roadSpec(50000 + week, i, step, i / (PER_WEEK - 1));
  return { ...s, seed: hash32(week, i, step, 0x3ee4) };
}
export const weekLevel = (week: number, i: number, step: Step): Level => buildBoard(weekSpec(week, i, step));

/** The season of a week: thirteen weeks, counted from week 0, so that every season can be won. */
export const seasonOf = (week: number): number => 1 + Math.floor(week / 13);
/** A season's emblem is won with so many of its weeks done. */
export const SEASON_WEEKS = 8;

// ---- the endless road ---------------------------------------------------------------------------------------------------------

export function endlessSpec(i: number, step: Step): Spec {
  // it climbs for forty boards, then goes on in waves
  const up = i < 40 ? i / 40 : 0.65 + 0.35 * Math.abs(((i - 40) % 20) / 10 - 1);
  return roadSpec(90000 + Math.floor(i / 29), i, step, up);
}
export const endlessLevel = (i: number, step: Step): Level => buildBoard(endlessSpec(i, step));

/** Milestones of the endless road, in arrows freed there. */
export const MILES: readonly number[] = [250, 750, 1500, 3000, 6000, 10000, 16000, 25000, 40000, 60000, 90000, 130000];

// ---- what is kept --------------------------------------------------------------------------------------------------------------

export interface LongSave {
  /** By "world.step": one digit per board (0 not done, else its best stars). */
  master: Record<string, string>;
  /** By "week.step": the same for the seven boards of a week. */
  week: Record<string, string>;
  /** The endless road: the next board by step, and arrows freed there in all. */
  road: Record<string, number>;
  arrows: number;
}
export const freshLong = (): LongSave => ({ master: {}, week: {}, road: {}, arrows: 0 });

export function longSave(v: unknown): LongSave {
  const out = freshLong();
  if (!v || typeof v !== 'object') return out;
  const s = v as Partial<LongSave>;
  const digits = (t: unknown, n: number): Record<string, string> => {
    const o: Record<string, string> = {};
    if (t && typeof t === 'object')
      for (const [k, x] of Object.entries(t as Record<string, unknown>).slice(0, 2000))
        if (/^\d{1,5}\.[0-3]$/.test(k) && typeof x === 'string' && /^[0-3]*$/.test(x)) o[k] = x.slice(0, n);
    return o;
  };
  out.master = digits(s.master, PER_WORLD);
  out.week = digits(s.week, PER_WEEK);
  if (s.road && typeof s.road === 'object') for (const k of ['0', '1', '2', '3']) if (Number(s.road[k]) > 0) out.road[k] = Math.floor(Number(s.road[k]));
  out.arrows = Math.max(0, Math.floor(Number(s.arrows)) || 0);
  return out;
}

const starAt = (t: string | undefined, i: number): number => Number((t ?? '')[i] ?? 0) || 0;
function setStar(table: Record<string, string>, key: string, i: number, stars: number, n: number): void {
  const t = (table[key] ?? '').padEnd(n, '0');
  if (stars > starAt(t, i)) table[key] = t.slice(0, i) + String(Math.max(0, Math.min(3, stars))) + t.slice(i + 1);
}
export const masterStars = (s: LongSave, world: number, i: number, step: Step): number => starAt(s.master[`${world}.${step}`], i);
export const weekStars = (s: LongSave, week: number, i: number, step: Step): number => starAt(s.week[`${week}.${step}`], i);
export const winMaster = (s: LongSave, world: number, i: number, step: Step, stars: number): void => setStar(s.master, `${world}.${step}`, i, stars, PER_WORLD);
export const winWeek = (s: LongSave, week: number, i: number, step: Step, stars: number): void => setStar(s.week, `${week}.${step}`, i, stars, PER_WEEK);

const count = (t: string | undefined): number => (t ?? '').replace(/0/g, '').length;
const total = (t: string | undefined): number => [...(t ?? '')].reduce((a, c) => a + Number(c), 0);
/** Boards of a master world done at this step, and their stars. */
export const worldDone = (s: LongSave, world: number, step: Step): number => count(s.master[`${world}.${step}`]);
export const worldStars = (s: LongSave, world: number, step: Step): number => total(s.master[`${world}.${step}`]);
/** A board of a world is done at any step. */
const doneAny = (s: LongSave, world: number): number => {
  let n = 0;
  for (let i = 0; i < PER_WORLD; i++) if ([0, 1, 2, 3].some((st) => masterStars(s, world, i, st as Step))) n++;
  return n;
};
export const worldOpen = (s: LongSave, world: number): boolean => world <= 1 || doneAny(s, world - 1) >= OPEN_NEXT;

/** The laurel of a world at a step: 0 none, 1 all boards done, 2 also 75 stars, 3 all 90. */
export function laurel(s: LongSave, world: number, step: Step): number {
  if (worldDone(s, world, step) < PER_WORLD) return 0;
  const n = worldStars(s, world, step);
  return n >= PER_WORLD * 3 ? 3 : n >= 75 ? 2 : 1;
}
export function laurels(s: LongSave): number {
  let n = 0;
  for (let w = 1; w <= MASTER_WORLDS; w++) for (const st of [0, 1, 2, 3] as const) if (laurel(s, w, st)) n++;
  return n;
}

/** The best step at which all seven boards of a week are done (-1: not all done). */
export function weekBadge(s: LongSave, week: number): number {
  for (const st of [3, 2, 1, 0] as const) if (count(s.week[`${week}.${st}`]) >= PER_WEEK) return st;
  return -1;
}
export function weekBadges(s: LongSave): number[] {
  return [...new Set(Object.keys(s.week).map((k) => Number(k.split('.')[0])))].filter((w) => weekBadge(s, w) >= 0).sort((a, b) => a - b);
}
/** Seasons whose emblem is won. */
export function seasonsWon(s: LongSave): number[] {
  const per = new Map<number, number>();
  for (const w of weekBadges(s)) per.set(seasonOf(w), (per.get(seasonOf(w)) ?? 0) + 1);
  return [...per].filter(([, n]) => n >= SEASON_WEEKS).map(([k]) => k);
}
export const milesWon = (s: LongSave): number => MILES.filter((m) => s.arrows >= m).length;
