// 5.0: the island as it is kept and as it travels: which toys are there and where the player has put them. A link carries
// it all (it stands behind the #, so no server ever sees it): whoever opens it walks about on this island.

import { TOYS, cleanName } from './cards';
import { Bits, Unbits, getName, pack, putName, unpack } from './duel';

export interface IsleSave {
  /** Toys that have arrived there. */
  here: string[];
  /** Where the player has put them: x and z of the island. */
  at: Record<string, [number, number]>;
  /** What the player has been told (bits). */
  told: number;
  /** Parties held, islands visited. */
  parties: number;
  visits: number;
  /** The raft: the newest one that may be played, stars and best times (ms) of every raft (number 0 is not used). */
  raft: { at: number; stars: number[]; best: number[] };
  /** Hide and seek: how often all were found, the best time (ms). */
  seek: { wins: number; best: number };
  /** The race: like the raft. */
  race: { at: number; stars: number[]; best: number[] };
  /** The littlest ones: boards cleared, how far they have come (nest.ts), boards without a bump in a row, toys freed; `on`: the
   *  game was not left through the lock, so it opens again. */
  little: { boards: number; step: number; calm: number; toys: number; on: boolean };
  /** The toy with which the player plays there ('': the one he has chosen elsewhere). */
  hero: string;
}

export const freshIsle = (): IsleSave => ({ here: [], at: {}, told: 0, parties: 0, visits: 0, raft: { at: 1, stars: [], best: [] }, seek: { wins: 0, best: 0 }, race: { at: 1, stars: [], best: [] }, little: { boards: 0, step: 0, calm: 0, toys: 0, on: false }, hero: '' });
/** A list of whole numbers from 0 to `most`, at most 200 long; whatever is wrong in it becomes 0. */
const numbers = (v: unknown, most: number): number[] => (Array.isArray(v) ? v.slice(0, 200).map((n) => (typeof n === 'number' && n > 0 ? Math.min(most, Math.floor(n)) : 0)) : []);

/** Farther out than this nobody can stand. */
const REACH = 12.7;
const place = (v: unknown): [number, number] | null => (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Math.abs(n) <= REACH) ? [v[0], v[1]] : null);

/** An island as it was saved; whatever is wrong in it is left out. */
export function isleSave(s: Partial<IsleSave> | undefined): IsleSave {
  const out = freshIsle();
  if (!s || typeof s !== 'object') return out;
  if (Array.isArray(s.here)) out.here = [...new Set(s.here.filter((k) => typeof k === 'string' && TOYS.includes(k)))];
  if (s.at && typeof s.at === 'object')
    for (const k of Object.keys(s.at)) {
      const p = place(s.at[k]);
      if (p && TOYS.includes(k)) out.at[k] = p;
    }
  for (const k of ['told', 'parties', 'visits'] as const) out[k] = Math.max(0, Math.floor(Number(s[k])) || 0);
  if (s.seek && typeof s.seek === 'object') out.seek = { wins: Math.max(0, Math.floor(Number(s.seek.wins)) || 0), best: Math.max(0, Math.floor(Number(s.seek.best)) || 0) };
  if (s.little && typeof s.little === 'object') {
    const whole = (v: unknown, most: number) => Math.max(0, Math.min(most, Math.floor(Number(v)) || 0));
    const q = s.little;
    out.little = { boards: whole(q.boards, 1e6), step: whole(q.step, 7), calm: whole(q.calm, 9), toys: whole(q.toys, 1e7), on: q.on === true };
  }
  if (typeof s.hero === 'string' && TOYS.includes(s.hero)) out.hero = s.hero;
  for (const k of ['raft', 'race'] as const) {
    const q = s[k];
    if (q && typeof q === 'object') out[k] = { at: Math.min(999, Math.max(1, Math.floor(Number(q.at)) || 1)), stars: numbers(q.stars, 3), best: numbers(q.best, 3600000) };
  }
  return out;
}

/** An island somebody can visit. */
export interface Isle {
  keys: string[];
  at: Record<string, [number, number]>;
  from: string;
}

const VERSION = 1;
const NAME = 14;
/** Places are kept in steps of 0.2. */
const GRID = 0.2;
const MID = 64;

/** The island as a code for a link. */
export function encodeIsle(i: Isle): string {
  const b = new Bits();
  b.put(VERSION, 4);
  putName(b, cleanName(i.from).slice(0, NAME));
  // which toys: one bit for each of the list (it only ever grows at its end)
  b.put(TOYS.length, 8);
  TOYS.forEach((k) => b.put(i.keys.includes(k) ? 1 : 0, 1));
  const moved = i.keys.filter((k) => i.at[k] && TOYS.includes(k)).slice(0, 63);
  b.put(moved.length, 6);
  for (const k of moved) {
    b.put(TOYS.indexOf(k), 8);
    for (const v of i.at[k]) b.put(Math.max(0, Math.min(127, Math.round(v / GRID) + MID)), 7);
  }
  return pack(b.end());
}

/** What a code says; null: damaged, or made by a newer version. */
export function decodeIsle(code: string): Isle | null {
  try {
    const bytes = unpack(code);
    if (!bytes) return null;
    const b = new Unbits(bytes);
    if (b.get(4) !== VERSION) return null;
    const from = getName(b);
    const known = b.get(8);
    const keys: string[] = [];
    for (let i = 0; i < known; i++) if (b.get(1) && TOYS[i]) keys.push(TOYS[i]);
    const at: Isle['at'] = {};
    const moved = b.get(6);
    for (let i = 0; i < moved; i++) {
      const k = TOYS[b.get(8)];
      const p: [number, number] = [(b.get(7) - MID) * GRID, (b.get(7) - MID) * GRID];
      if (k && place(p)) at[k] = p;
    }
    return { keys, at, from };
  } catch {
    return null;
  }
}

/** The island a link or an address asks for; null: none; '' : there is one, but it is damaged. */
export function isleInUrl(url: string): string | null {
  const m = /[?&#]isle=([^&#\s]*)/.exec(url);
  if (!m) return null;
  const code = /^[A-Za-z0-9_-]{8,900}/.exec(m[1]);
  return code ? code[0] : '';
}
