// 5.0: what is kept of the kart races: golden arrows, the cars that are open, the best times and places. Whatever is wrong in a
// saved file is left out.

import { TOYS } from './cards';

/** Circuits in their order, cups of four. */
export const COURSES = ['beach', 'mill', 'snow', 'city', 'canyon', 'sweet', 'jungle', 'space', 'manor', 'castle', 'reef', 'clouds'] as const;
export type CourseId = (typeof COURSES)[number];
export interface Cup {
  id: string;
  courses: readonly CourseId[];
}
export const CUPS: readonly Cup[] = [
  { id: 'sun', courses: ['beach', 'mill', 'snow', 'city'] },
  { id: 'comet', courses: ['canyon', 'sweet', 'jungle', 'space'] },
  { id: 'moon', courses: ['manor', 'castle', 'reef', 'clouds'] },
];
/** A cup opens when the one before it has been driven to its end, in any class and on any place. */
export function cupOpen(s: KartSave, id: string): boolean {
  const i = CUPS.findIndex((c) => c.id === id);
  return i <= 0 || s.seen.includes('cups') || [0, 1, 2, 3].some((n) => s.cups[`${CUPS[i - 1].id}.${n}`] > 0);
}

/** What a car costs in golden arrows (0: open from the start), in the order of the garage. */
export const PRICES: Record<string, number> = { kart: 0, duck: 0, buggy: 0, formula: 60, gt: 90, retro: 130, shark: 170, monster: 220, rocketcar: 280, golden: 400 };
export const GARAGE = Object.keys(PRICES);

/** Somebody on the grid. */
export interface KartDriver {
  toy: string;
  car: string;
  person: boolean;
}

/** A cup that is being driven: the same eight in four races, whoever has most points wins. */
export interface KartTour {
  cup: string;
  /** Races that are over. */
  at: number;
  speed: number;
  grid: KartDriver[];
  points: Record<string, number>;
  /** Points of the last race. */
  won: Record<string, number>;
}

/** The race of the day: which day, the best time in milliseconds, the medal (1 gold, 2 silver, 3 bronze, 0 none yet). */
export interface KartDay {
  n: number;
  best: number;
  medal: number;
}

export interface KartSave {
  /** Golden arrows to spend, all that were ever collected. */
  coins: number;
  all: number;
  cars: string[];
  car: string;
  /** '': the toy of the player. */
  toy: string;
  speed: number;
  /** Best race in milliseconds and best place, per circuit and class ("beach.1"); best lap. */
  best: Record<string, number>;
  lap: Record<string, number>;
  place: Record<string, number>;
  /** Medals against the clock: 1 gold, 2 silver, 3 bronze. */
  medal: Record<string, number>;
  /** Best place in a cup, per class. */
  cups: Record<string, number>;
  races: number;
  wins: number;
  /** Hints that have been given. */
  seen: string[];
  /** It slides by itself in tight bends; help with steering. */
  auto: boolean;
  help: boolean;
  /** The two buttons of the race stand on the left. */
  left: boolean;
  /** The cup that waits for its next race. */
  tour: KartTour | null;
  day: KartDay | null;
}

export const freshKart = (): KartSave => ({ coins: 0, all: 0, cars: GARAGE.filter((c) => !PRICES[c]), car: 'kart', toy: '', speed: 0, best: {}, lap: {}, place: {}, medal: {}, cups: {}, races: 0, wins: 0, seen: [], auto: true, help: true, left: false, tour: null, day: null });

const whole = (v: unknown, most: number): number => Math.max(0, Math.min(most, Math.floor(Number(v)) || 0));
const table = (v: unknown, most: number): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object' && !Array.isArray(v))
    for (const [k, n] of Object.entries(v as Record<string, unknown>).slice(0, 200)) if (/^[a-z0-9]{1,16}\.[0-3]$/.test(k) && whole(n, most) > 0) out[k] = whole(n, most);
  return out;
};

/** A cup in the middle: eight different drivers, one of them the player, between the first and the last race. */
function tourSave(v: unknown, cars: readonly string[]): KartTour | null {
  const q = v as Partial<KartTour> | null | undefined;
  if (!q || typeof q !== 'object' || !Array.isArray(q.grid)) return null;
  const cup = CUPS.find((c) => c.id === q.cup);
  const at = whole(q.at, 9);
  if (!cup || at < 1 || at >= cup.courses.length) return null;
  const grid = q.grid.slice(0, 8).map((g) => ({ toy: String(g?.toy), car: String(g?.car), person: g?.person === true }));
  if (grid.length !== 8 || new Set(grid.map((g) => g.toy)).size !== 8 || grid.filter((g) => g.person).length !== 1) return null;
  if (grid.some((g) => !TOYS.includes(g.toy) || !GARAGE.includes(g.car) || (g.person && !cars.includes(g.car)))) return null;
  const sum = (w: unknown, most: number): Record<string, number> => Object.fromEntries(grid.map((g) => [g.toy, whole((w as Record<string, unknown> | undefined)?.[g.toy], most)]));
  return { cup: cup.id, at, speed: whole(q.speed, 3), grid, points: sum(q.points, 15 * at), won: sum(q.won, 15) };
}

export function kartSave(s: Partial<KartSave> | undefined): KartSave {
  const out = freshKart();
  if (!s || typeof s !== 'object') return out;
  out.coins = whole(s.coins, 1e6);
  out.all = Math.max(out.coins, whole(s.all, 1e7));
  if (Array.isArray(s.cars)) out.cars = [...new Set([...out.cars, ...s.cars.filter((c) => typeof c === 'string' && GARAGE.includes(c))])];
  if (typeof s.car === 'string' && out.cars.includes(s.car)) out.car = s.car;
  if (typeof s.toy === 'string' && TOYS.includes(s.toy)) out.toy = s.toy;
  out.speed = whole(s.speed, 3);
  out.best = table(s.best, 3600000);
  out.lap = table(s.lap, 3600000);
  out.place = table(s.place, 8);
  out.medal = table(s.medal, 3);
  out.cups = table(s.cups, 8);
  out.races = whole(s.races, 1e6);
  out.wins = whole(s.wins, 1e6);
  if (Array.isArray(s.seen)) out.seen = s.seen.filter((k) => typeof k === 'string' && k.length < 16).slice(0, 20);
  out.auto = s.auto !== false;
  out.help = s.help !== false;
  out.left = s.left === true;
  out.tour = tourSave(s.tour, out.cars);
  out.day = s.day && typeof s.day === 'object' && whole(s.day.n, 1e6) ? { n: whole(s.day.n, 1e6), best: whole(s.day.best, 3600000), medal: whole(s.day.medal, 3) } : null;
  return out;
}
