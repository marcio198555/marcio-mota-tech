// 5.0: what is kept of the kart races: golden arrows, the cars that are open, the best times and places. Whatever is wrong in a
// saved file is left out.

import { CARS } from './kart';
import { TOYS } from './cards';

/** Circuits in their order, cups of four. */
export const COURSES = ['beach', 'mill', 'snow', 'city', 'canyon', 'sweet', 'jungle', 'space'] as const;
export type CourseId = (typeof COURSES)[number];
export interface Cup {
  id: string;
  courses: readonly CourseId[];
}
export const CUPS: readonly Cup[] = [
  { id: 'sun', courses: ['beach', 'mill', 'snow', 'city'] },
  { id: 'comet', courses: ['canyon', 'sweet', 'jungle', 'space'] },
];
/** A cup opens when the one before it has been driven to its end, in any class and on any place. */
export function cupOpen(s: KartSave, id: string): boolean {
  const i = CUPS.findIndex((c) => c.id === id);
  return i <= 0 || s.seen.includes('cups') || [0, 1, 2].some((n) => s.cups[`${CUPS[i - 1].id}.${n}`] > 0);
}

/** What a car costs in golden arrows (0: open from the start), in the order of the garage. */
export const PRICES: Record<string, number> = { kart: 0, duck: 0, buggy: 0, formula: 60, gt: 90, retro: 130, shark: 170, monster: 220, rocketcar: 280, golden: 400 };
export const GARAGE = Object.keys(PRICES);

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
  /** Best place in a cup, per class. */
  cups: Record<string, number>;
  races: number;
  wins: number;
  /** Hints that have been given. */
  seen: string[];
  /** It slides by itself in tight bends; help with steering. */
  auto: boolean;
  help: boolean;
}

export const freshKart = (): KartSave => ({ coins: 0, all: 0, cars: GARAGE.filter((c) => !PRICES[c]), car: 'kart', toy: '', speed: 0, best: {}, lap: {}, place: {}, cups: {}, races: 0, wins: 0, seen: [], auto: true, help: true });

const whole = (v: unknown, most: number): number => Math.max(0, Math.min(most, Math.floor(Number(v)) || 0));
const table = (v: unknown, most: number): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object' && !Array.isArray(v))
    for (const [k, n] of Object.entries(v as Record<string, unknown>).slice(0, 200)) if (/^[a-z0-9]{1,16}\.[0-2]$/.test(k) && whole(n, most) > 0) out[k] = whole(n, most);
  return out;
};

export function kartSave(s: Partial<KartSave> | undefined): KartSave {
  const out = freshKart();
  if (!s || typeof s !== 'object') return out;
  out.coins = whole(s.coins, 1e6);
  out.all = Math.max(out.coins, whole(s.all, 1e7));
  if (Array.isArray(s.cars)) out.cars = [...new Set([...out.cars, ...s.cars.filter((c) => typeof c === 'string' && c in CARS)])];
  if (typeof s.car === 'string' && out.cars.includes(s.car)) out.car = s.car;
  if (typeof s.toy === 'string' && TOYS.includes(s.toy)) out.toy = s.toy;
  out.speed = whole(s.speed, 2);
  out.best = table(s.best, 3600000);
  out.lap = table(s.lap, 3600000);
  out.place = table(s.place, 8);
  out.cups = table(s.cups, 8);
  out.races = whole(s.races, 1e6);
  out.wins = whole(s.wins, 1e6);
  if (Array.isArray(s.seen)) out.seen = s.seen.filter((k) => typeof k === 'string' && k.length < 16).slice(0, 20);
  out.auto = s.auto !== false;
  out.help = s.help !== false;
  return out;
}
