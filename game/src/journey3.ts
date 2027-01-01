// 4.0: the way through the game in 3D: which egg or ball comes at which level. The same for every player, made from
// the number of the level alone. Two styles: 'family' (an egg in a land, a toy to guess inside) and 'pure' (a ball
// of stone with a crystal inside, for the players who love the puzzle itself).

import { heldBack } from './season';
import type { BoxShape } from './box';
import { toyKeys } from './toy-data';

export type Style3 = 'pure' | 'family';

/** How hard a level is said to be on its board: 0 easy, 1 medium, 2 hard, 3 expert. */
export type Hard = 0 | 1 | 2 | 3;

export interface Level3 {
  n: number;
  shape: BoxShape;
  seed: number;
  hard: Hard;
  /** family: who is inside, and the two wrong names. */
  key: string;
  others: [string, string];
  /** 4.0.2: a thing is inside, not somebody: the question asks « what », and the wrong names are things too. */
  what: boolean;
  /** pure: which set of stones (see STONES). */
  stones: number;
}

/** 4.0.1: the crystals of the plain look: every level frees one of another colour (ice, emerald, rose, amethyst, topaz, sapphire, amber, sea). */
export const GEMS: readonly string[] = ['#9FE8FF', '#7CF2B0', '#FF9FB4', '#C9A2FF', '#FFD98A', '#8FB8FF', '#FFB98A', '#A6FFEA'];

/**
 * Stones of the plain look, by the way an arrow points; a new set every ten levels.
 * 4.0.1 (last round): cool and darker stones. The pale ivory and the sand had the colour and the brightness of the
 * gold arrows that lie on them: on those pieces the arrows were hard to read (said by the reviewers three times).
 */
export const STONES: readonly (readonly [string, string, string, string])[] = [
  ['#9FA9BC', '#75839E', '#4D5B7A', '#2A3048'], // moonstone, slate, deep slate, night
  ['#93B3A2', '#648C78', '#3C6657', '#1F2F2B'], // jade
  ['#B79AB2', '#8F6A8A', '#674565', '#2E2230'], // amethyst marble
  ['#9BAECF', '#6F86B4', '#48608F', '#1C2238'], // blue granite
  ['#8D9096', '#65686E', '#414349', '#1F2023'], // basalt
];

// width, depth, height of the box behind the egg, in cells. Eight levels make a step; the fifth of each step is a
// smaller one to breathe, the last one the biggest.
const STEPS: readonly (readonly [number, number, number][])[] = [
  [[3, 3, 3], [3, 3, 4], [4, 4, 4], [3, 4, 4], [3, 3, 4], [4, 4, 5], [4, 5, 4], [4, 4, 5]],
  [[4, 4, 5], [5, 5, 5], [4, 5, 5], [5, 5, 5], [4, 4, 4], [5, 5, 6], [5, 5, 5], [5, 5, 6]],
  [[5, 5, 5], [5, 5, 6], [5, 6, 6], [6, 6, 6], [4, 4, 5], [5, 6, 6], [6, 6, 6], [6, 6, 7]],
  [[5, 5, 6], [6, 6, 6], [5, 6, 6], [6, 6, 7], [5, 5, 5], [6, 6, 6], [6, 6, 7], [7, 7, 7]],
];

/** 4.0.1: the cut of the crystal of a level (four cuts; with the eight colours, thirty-two levels before one comes back). */
export const gemCutOf = (n: number): number => (n - 1 + Math.floor((n - 1) / GEMS.length)) % 4;

// 4.0.2: the four cuts as small drawings (16 x 22): the whole stone, its bright side, its dark side
const CUT_ICONS: readonly (readonly [string, string, string])[] = [
  ['8,0 15,6 15,16 8,22 1,16 1,6', '8,0 1,6 1,16 8,11', '8,22 15,16 15,6 8,11'],
  ['8,1 15.5,11 8,21 0.5,11', '8,1 0.5,11 8,11', '8,21 15.5,11 8,11'],
  ['8,0 13.5,5 13.5,17 8,22 2.5,17 2.5,5', '8,0 2.5,5 2.5,17 8,11', '8,22 13.5,17 13.5,5 8,11'],
  ['8,3 14.5,6.5 15.5,11 14.5,15.5 8,19 1.5,15.5 0.5,11 1.5,6.5', '8,3 1.5,6.5 0.5,11 8,11', '8,19 14.5,15.5 15.5,11 8,11'],
];
/** How many different crystals there are. */
export const GEM_KINDS = GEMS.length * CUT_ICONS.length;

/**
 * 4.0.2: the crystals the player has freed, as a small row: the eight of the set he is in, the freed ones in their
 * colour and cut, the others as outlines, and how many he has. `fresh`: the last one has just been freed (it pops).
 * (A reviewer: « the reward of the plain style is sparse »: now every ball adds a stone to a collection one can see.)
 */
export function gemRowHtml(won: number, fresh = false): string {
  const have = Math.max(0, Math.floor(won));
  const base = Math.floor(Math.max(0, have - 1) / GEMS.length) * GEMS.length;
  let row = '';
  for (let n = base + 1; n <= base + GEMS.length; n++) {
    const [all, light, dark] = CUT_ICONS[gemCutOf(n)];
    const got = n <= have;
    const c = GEMS[(n - 1) % GEMS.length];
    row += got
      ? `<svg class="gem got${fresh && n === have ? ' new' : ''}" style="--c:${c}" viewBox="0 0 16 22" aria-hidden="true"><polygon points="${all}" fill="${c}"/><polygon points="${light}" fill="rgba(255,255,255,0.42)"/><polygon points="${dark}" fill="rgba(6,10,40,0.3)"/></svg>`
      : `<svg class="gem" viewBox="0 0 16 22" aria-hidden="true"><polygon points="${all}" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.3)" stroke-width="1"/></svg>`;
  }
  return `<span class="gem-row" role="img" aria-label="${have}">${row}<b dir="ltr">${have <= GEM_KINDS ? `${have}/${GEM_KINDS}` : have}</b></span>`;
}

// 4.0.2: the eggs of the family look as a small row, like the crystals of the plain one
const EGGS: readonly string[] = ['#FF7FA8', '#FFD166', '#58C4FF', '#5FE3A1', '#C58CF2', '#FF9F6B', '#7FE0E0', '#FFB3D1'];
const EGG = 'M8 1C12.4 1 15 8 15 13.2C15 18 12 21 8 21C4 21 1 18 1 13.2C1 8 3.6 1 8 1Z';

/**
 * 4.0.2: the toys the player has found in his eggs, as a small row: eight eggs of the set he is in, the opened ones
 * in colour, and how many of all of them he has. `fresh`: the last one has just been found (it pops).
 * (A reviewer who played: « the collection is in the plain 3D only ».)
 */
export function eggRowHtml(won: number, fresh = false): string {
  const all = toys().length;
  const have = Math.max(0, Math.min(all, Math.floor(won)));
  const base = Math.floor(Math.max(0, have - 1) / EGGS.length) * EGGS.length;
  let row = '';
  for (let n = base + 1; n <= base + EGGS.length; n++) {
    if (n > all) break;
    const c = EGGS[(n - 1) % EGGS.length];
    row +=
      n <= have
        ? `<svg class="gem got${fresh && n === have ? ' new' : ''}" style="--c:${c}" viewBox="0 0 16 22" aria-hidden="true"><path d="${EGG}" fill="${c}"/><path d="M3.4 9.5C4.3 6 6 3.6 8 3.2C6.6 5.2 5.6 7.4 5.2 10.4Z" fill="rgba(255,255,255,0.6)"/><path d="M8 21C12 21 15 18 15 13.2C13.6 16.6 10.6 18.6 6 19.6C6.6 20.5 7.3 21 8 21Z" fill="rgba(40,20,60,0.22)"/></svg>`
        : `<svg class="gem" viewBox="0 0 16 22" aria-hidden="true"><path d="${EGG}" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.36)" stroke-width="1"/></svg>`;
  }
  return `<span class="gem-row eggs" role="img" aria-label="${have}">${row}<b dir="ltr">${have}/${all}</b></span>`;
}

/** A number that looks thrown, always the same for the same inputs. */
function mix(a: number, b: number): number {
  let x = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x2c1b3c6d) >>> 0;
  x ^= x >>> 12;
  return x >>> 0;
}

/** Toys that have no name in the texts yet: they cannot be guessed. */
const NAMELESS = new Set(['ghost', 'mug', 'pumpkin', 'robot', 'soccer', 'sock', 'teapot']);

const ANIMALS = new Set(['bee', 'catface', 'crab', 'dogface', 'dolphin', 'fish', 'fox', 'frog', 'koala', 'ladybug', 'lion', 'octopus', 'owl', 'panda', 'penguin', 'rabbit', 'turtle', 'unicorn', 'whale', 'teddy']);

/** 4.0.2: those the question « who is in the egg? » fits: the animals, and the two who have a face. */
const SOMEBODY = new Set([...ANIMALS, 'santa', 'snowman']);
/** 4.0.2: is it a thing? (Then the egg asks « what is in the egg? ».) */
export const isThing = (key: string): boolean => !SOMEBODY.has(key);

let order: string[] | null = null;
/** The toys in the order of the journey: mixed once, the same for everyone. */
function toys(): string[] {
  if (!order) {
    const shuffled = (list: string[], salt: number): string[] => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = mix(i, salt) % (i + 1);
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    };
    const named = toyKeys().filter((k) => !NAMELESS.has(k)).sort();
    // who lives in an egg? the animals come first, the things after them
    order = [...shuffled(named.filter((k) => ANIMALS.has(k)), 4040), ...shuffled(named.filter((k) => !ANIMALS.has(k)), 4041)];
  }
  return order;
}

/** The toys of the journey (for the tests). */
export const journeyToys = (): readonly string[] => toys();

/** Cells on the outside of the egg: what makes it long to solve. */
export function cellsOf(s: BoxShape): number {
  return 2 * (s.w + s.d) * s.h + (s.lid ? s.w * s.d : 0);
}

/**
 * `pick`: how hard the player wants it: 0 easy, 1 medium (the journey as it is, also when nothing was chosen), 2 hard,
 * 3 expert. The eggs grow with the levels by themselves, a step every eight levels. Easy grows half as fast; hard is
 * one step ahead of the journey (after the first three levels, which stay small to learn), expert two steps ahead
 * from the very first egg. So at the same level a harder choice never gives a smaller egg, exactly as in the flat game.
 */
export function level3(style: Style3, n: number, pick?: number): Level3 {
  const k = Math.max(1, Math.floor(n));
  const hard: Hard = pick === 0 || pick === 2 || pick === 3 ? pick : 1;
  const grown = Math.floor((k - 1) / 8);
  const tier = hard === 0 ? Math.floor(grown / 2) : hard === 1 ? grown : hard === 2 ? (k <= 3 ? 0 : grown + 1) : grown + 2;
  const step = STEPS[Math.min(STEPS.length - 1, tier)];
  const [w, d, h] = step[(k - 1) % 8];
  const shape: BoxShape = { w, d, h, lid: true };
  const all = toys();
  const key = all[(k - 1) % all.length];
  // two wrong names: other toys, never the right one, never twice the same.
  // 4.0.2: of the same kind as the right one: somebody among somebodies, a thing among things (a reviewer: « a cat, a
  // bell, a turtle » under « who is in the egg? » reads odd, and the bell is no real choice)
  const what = isThing(key);
  const kind = all.filter((x) => x !== key && isThing(x) === what);
  const ia = mix(k, 1) % kind.length;
  let a = kind[ia];
  let b = kind[(ia + 1 + (mix(k, 2) % (kind.length - 1))) % kind.length];
  // 5.0: Santa and the Christmas tree are not offered as wrong names outside December: the next one stands there instead
  const next = (from: string, not: string): string => {
    const i = kind.indexOf(from);
    for (let s = 1; s < kind.length; s++) {
      const x = kind[(i + s) % kind.length];
      if (x !== not && !heldBack(x)) return x;
    }
    return from;
  };
  if (heldBack(a)) a = next(a, b);
  if (heldBack(b)) b = next(b, a);
  return { n: k, shape, seed: (mix(k, (style === 'pure' ? 77 : 5) + (hard === 1 ? 0 : 1000 * (hard + 1))) % 100000) + 1, hard, key, others: [a, b], what, stones: Math.floor((k - 1) / 10) % STONES.length };
}

/** Stars of a finished 3D level (1 to 3), kept in the save. */
/** 4.0.1: a level the player left half done: it comes back as he left it. */
export interface Kept3 {
  /** Its level and difficulty: another board is another riddle. */
  n: number;
  hard: number;
  /** The arrows he took off, in his order. */
  off: number[];
  blocked: number;
  hints: number;
  /** The names he tried in vain. */
  no: string[];
  /** Seconds played. */
  secs: number;
}

export interface Save3 {
  /** Next level to play. */
  level: number;
  stars: Record<string, number>;
  /** 4.0.1: the board left half done (the newest one). */
  at?: Kept3 | null;
  /** 4.0.1 (second round): ... and those of the other difficulties (one each: trying « hard » must not cost the board begun on « medium »). */
  more?: Kept3[];
}

/** The kept board of this level at this difficulty, if there is one. */
export function keptOf(w: Save3, n: number, hard: number): Kept3 | null {
  for (const k of [w.at, ...(w.more ?? [])]) if (k && k.n === n && k.hard === hard) return k;
  return null;
}

/** Keeps a board: it becomes the newest one; the one it replaces moves to the others, where each difficulty has one place. */
export function keepAt(w: Save3, k: Kept3): void {
  const old = [w.at, ...(w.more ?? [])].filter((x): x is Kept3 => !!x && x.n === k.n && x.hard !== k.hard);
  const seen = new Set<number>();
  w.more = old.filter((x) => !seen.has(x.hard) && !!seen.add(x.hard)).slice(0, 3);
  w.at = k;
}

/** A kept level as it was stored, or nothing when it cannot be trusted. */
export function kept3(k: unknown): Kept3 | null {
  if (!k || typeof k !== 'object') return null;
  const o = k as Partial<Kept3>;
  const whole = (v: unknown, most: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(most, Math.floor(v)) : 0);
  if (!Array.isArray(o.off) || o.off.length > 400 || !o.off.every((i) => Number.isInteger(i) && i >= 0 && i < 4000)) return null;
  if (typeof o.n !== 'number' || !Number.isInteger(o.n) || o.n < 1) return null;
  const no = Array.isArray(o.no) ? o.no.filter((x): x is string => typeof x === 'string' && x.length < 40).slice(0, 4) : [];
  return { n: o.n, hard: whole(o.hard, 3), off: o.off.slice(), blocked: whole(o.blocked, 999), hints: whole(o.hints, 999), no, secs: whole(o.secs, 86400) };
}

export const fresh3 = (): Save3 => ({ level: 1, stars: {} });
