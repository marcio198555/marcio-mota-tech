// 5.0: the grand tour: goals that run through every game. Each game has a row of stamps that get further and further
// apart, and every week four games make a round. Pure: everything is read from what the games keep anyway.

import { hash32, RNG } from './rng';
import type { Sign } from './signs';
import type { Save } from './store';

export interface TourSave {
  /** Duels won (the duel keeps no count of its own). */
  duels: number;
  /** The most each goal has shown (some records are kept by step, so they can read lower later). */
  top: Record<string, number>;
  /** The week of the round, what the counts were when it began, and the rounds finished so far. */
  week: number;
  base: Record<string, number>;
  rounds: number;
  /** The round of this week is counted. */
  got: boolean;
}
export const freshTour = (): TourSave => ({ duels: 0, top: {}, week: -1, base: {}, rounds: 0, got: false });

const num = (v: unknown): number => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0);
const table = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v).slice(0, 40)) if (num(n)) out[k] = num(n);
  return out;
};
export function tourSave(v: unknown): TourSave {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<TourSave>;
  return { duels: num(s.duels), top: table(s.top), week: typeof s.week === 'number' ? Math.floor(s.week) : -1, base: table(s.base), rounds: num(s.rounds), got: s.got === true };
}

export interface Goal {
  id: string;
  sign: Sign;
  /** Key of the name of the game. */
  name: string;
  count(s: Save): number;
  /** The stamps. */
  at: readonly number[];
  /** How much of it a week's round asks (0: never in a round). */
  round: number;
}

const digits = (t: Record<string, string>): number => Object.values(t).reduce((a, x) => a + x.replace(/0/g, '').length, 0);
const some = (o: object | undefined): number => Object.keys(o ?? {}).length;

export const GOALS: readonly Goal[] = [
  { id: 'journey', sign: 'star', name: 'journey.map.title', count: (s) => s.level - 1, at: [10, 30, 60, 120, 200, 300, 450, 700], round: 5 },
  { id: 'daily', sign: 'daily', name: 'home.daily', count: (s) => s.stats.dailies, at: [3, 7, 20, 45, 90, 150, 250, 365], round: 3 },
  { id: 'pictures', sign: 'images', name: 'pic.home', count: (s) => some(s.pics), at: [3, 8, 14, 22, 30, 40, 50, 60], round: 0 },
  { id: 'eggs', sign: 'egg', name: 'mode.3d', count: (s) => s.d3.pure.level + s.d3.family.level - 2, at: [5, 15, 30, 50, 80, 120, 180, 250], round: 3 },
  { id: 'master', sign: 'medal', name: 'long.master', count: (s) => digits(s.long.master), at: [10, 30, 75, 150, 300, 600, 1200, 2000], round: 5 },
  { id: 'week', sign: 'shield', name: 'long.week', count: (s) => digits(s.long.week), at: [7, 21, 49, 100, 180, 280, 400, 600], round: 4 },
  { id: 'road', sign: 'arrow', name: 'long.road', count: (s) => s.long.arrows, at: [250, 1500, 6000, 16000, 40000, 60000, 90000, 130000], round: 200 },
  { id: 'duel', sign: 'duel', name: 'duel.name', count: (s) => s.tour.duels, at: [1, 5, 15, 35, 70, 120, 200, 300], round: 2 },
  { id: 'kart', sign: 'flag', name: 'kart.title', count: (s) => s.kart.wins, at: [1, 5, 15, 30, 60, 100, 160, 250], round: 2 },
  { id: 'free', sign: 'dice', name: 'fan.free', count: (s) => s.fan.free.won, at: [5, 20, 50, 100, 200, 350, 600, 1000], round: 3 },
  { id: 'gold', sign: 'gold', name: 'fan.gold', count: (s) => some(s.fan.gold.stars), at: [5, 15, 30, 50, 75, 100, 150, 200], round: 0 },
  { id: 'tower', sign: 'tower', name: 'fan.tower', count: (s) => s.fan.tower.best, at: [5, 10, 20, 35, 50, 70, 85, 100], round: 0 },
  { id: 'clean', sign: 'one', name: 'fan.clean', count: (s) => s.fan.clean.best, at: [50, 120, 250, 400, 600, 900, 1300, 2000], round: 0 },
  { id: 'rush', sign: 'blitz', name: 'rush.name', count: (s) => s.rush.best, at: [20, 50, 90, 140, 200, 280, 380, 500], round: 0 },
  { id: 'raft', sign: 'island', name: 'raft.title', count: (s) => s.isle.raft.stars.filter((x) => x > 0).length, at: [3, 8, 15, 22, 30, 40, 50, 60], round: 0 },
  { id: 'seek', sign: 'island', name: 'seek.name', count: (s) => s.isle.seek.wins, at: [1, 5, 15, 30, 60, 100, 160, 250], round: 2 },
];

export const value = (s: Save, g: Goal): number => Math.max(s.tour.top[g.id] ?? 0, g.count(s));
export const stampsOf = (s: Save, g: Goal): number => g.at.filter((n) => value(s, g) >= n).length;
export const stamps = (s: Save): number => GOALS.reduce((a, g) => a + stampsOf(s, g), 0);
export const STAMPS = GOALS.reduce((a, g) => a + g.at.length, 0);

/** The four games of a week's round. */
export function roundOf(week: number): Goal[] {
  return new RNG(hash32(week, 0x7011)).shuffle(GOALS.filter((g) => g.round > 0)).slice(0, 4);
}
/** How far the player is in the game of a round. */
export const doneIn = (s: Save, g: Goal): number => Math.max(0, Math.min(g.round, value(s, g) - (s.tour.base[g.id] ?? 0)));

/** Call when the home screen or the page shows: keeps the records, starts a new week, counts a finished round. True: something changed. */
export function tourTick(s: Save, week: number): boolean {
  const t = s.tour;
  const before = JSON.stringify(t);
  for (const g of GOALS) {
    const n = value(s, g);
    if (n > 0) t.top[g.id] = n;
  }
  if (week > t.week) {
    t.week = week;
    t.base = Object.fromEntries(GOALS.filter((g) => g.round > 0).map((g) => [g.id, value(s, g)]));
    t.got = false;
  }
  if (!t.got && roundOf(t.week).every((g) => doneIn(s, g) >= g.round)) {
    t.got = true;
    t.rounds++;
  }
  return JSON.stringify(t) !== before;
}
