// 5.0: the Duel: two players, the same board for both. Who empties his board first wins the round, two rounds win the duel.
// Five arrows in a row without a slip throw a snowball at the other one; a blocked arrow costs a short moment.
//
// Three kinds of opponents, one set of rules: a friend on the other half of the same phone, a toy of the game that plays
// by itself (Rival), or the race of a friend that came with a link (Ghost: every one of his moves stands in the link).
// Only rules here, no screen code (duel-ui.ts), so that everything can be tested and simulated.

import { Board } from './board';
import { TOYS, cleanName, rude } from './cards';
import { generateOnce } from './gen';
import type { GenParams } from './gen';
import { RNG, hash32 } from './rng';
import type { Level, ShapeName } from './types';

/** Rounds that win a duel. */
export const WINS = 2;
/** Arrows in a row, without a slip, that make a snowball. */
export const CHAIN = 5;
/** A blocked arrow: this long nothing can be touched. */
export const FREEZE_MS = 850;
/** Snow lies on a board for this long (a touch takes a lump of it away sooner). */
export const COVER_MS = 2600;
/** A toy that was hit shakes itself for this long. */
export const STUN_MS = 1700;
/** Boards of a race for a friend. */
export const RACE_BOARDS = 3;

/** Size of the boards a player chooses for himself: a child and a grown-up can meet at eye level. */
export type Size = 0 | 1 | 2;

/** Boards for half of a phone: wider than high. For each size the first, second and third round. */
const HALF: readonly (readonly (readonly [number, number])[])[] = [
  [[6, 4], [6, 5], [7, 5]],
  [[7, 5], [8, 6], [9, 6]],
  [[9, 6], [10, 7], [10, 7]],
];
/** Boards for one player who has most of the screen. */
const FULL: readonly (readonly (readonly [number, number])[])[] = [
  [[6, 6], [7, 7], [7, 7]],
  [[7, 7], [8, 8], [8, 9]],
  [[8, 9], [9, 10], [10, 10]],
];
const SHAPES: readonly ShapeName[] = ['rect', 'rect', 'round', 'hexagon', 'rect', 'plus'];
/** So many boards are looked at for every round; the one on which the way never gets thin is taken. */
const TRIES = 7;

export function duelParams(round: number, half: boolean, size: Size, seed: number): GenParams {
  const [w, h] = (half ? HALF : FULL)[size][Math.min(2, round)];
  const s = hash32(seed, round, size, half ? 1 : 2, 0xd0e1);
  return {
    n: 0,
    w,
    h,
    shape: half || round === 0 ? 'rect' : SHAPES[s % SHAPES.length],
    difficulty: 'normal',
    lenMin: 2,
    lenMax: Math.min(6, 2 + Math.floor(w / 2)),
    freeTarget: [0.5, 0.44, 0.4][Math.min(2, round)],
    straight: 0.55,
    seed: s,
  };
}

/** How lively a board is: moments with a single free arrow slow a race down (everybody looks for the same one). */
function thin(level: Level): number {
  const b = new Board(level);
  let n = 0;
  while (b.remaining > 1) {
    const free = b.freeArrows();
    if (!free.length) return 999;
    if (free.length === 1) n++;
    b.remove(b.bestHint());
  }
  return n;
}

/** The board of a round. The same seed gives the same board on every phone: links rely on it, so never change this. */
export function duelLevel(round: number, half: boolean, size: Size, seed: number): Level {
  const p = duelParams(round, half, size, seed);
  let best: Level | null = null;
  let least = Infinity;
  for (let i = 0; i < TRIES; i++) {
    const l = generateOnce(p, hash32(p.seed, i));
    const cells = l.arrows.reduce((a, x) => a + x.cells.length, 0);
    const v = thin(l) * 2 + (l.cellCount - cells) * 1.5;
    if (v < least) {
      least = v;
      best = l;
    }
  }
  return best as Level;
}

// ---- one side of a duel ----------------------------------------------------------------------------------------------

export interface Tapped {
  /** 'out': the arrow left; 'blocked': it could not; 'none': nothing there, or the board is frozen. */
  what: 'out' | 'blocked' | 'none';
  /** Empty cells in front of the arrow, and the arrow in its way (-1: none). */
  steps: number;
  blocker: number;
  /** This one made five in a row: a snowball flies. */
  ball: boolean;
  /** The board is empty. */
  empty: boolean;
}

/** The board of one player and how he is doing on it. */
export class Side {
  board: Board;
  /** Arrows of this board when it was full. */
  total: number;
  /** Arrows in a row without a slip. */
  chain = 0;
  bestChain = 0;
  slips = 0;
  /** Nothing can be touched before this moment (ms). */
  frozen = 0;
  /** Rounds won. */
  wins = 0;

  constructor(public level: Level) {
    this.board = new Board(level);
    this.total = level.arrows.length;
  }

  /** The next board. */
  load(level: Level): void {
    this.level = level;
    this.board = new Board(level);
    this.total = level.arrows.length;
    this.chain = 0;
    this.frozen = 0;
  }

  /** Share of the board that is empty, 0 to 1. */
  get done(): number {
    return 1 - this.board.remaining / this.total;
  }

  tap(id: number, now: number): Tapped {
    const no: Tapped = { what: 'none', steps: 0, blocker: -1, ball: false, empty: false };
    if (now < this.frozen || !this.board.get(id)) return no;
    const p = this.board.probe(id);
    if (!p.free) {
      this.slips++;
      this.chain = 0;
      this.frozen = now + FREEZE_MS;
      return { ...no, what: 'blocked', steps: p.steps, blocker: p.blocker };
    }
    this.board.remove(id);
    this.chain++;
    this.bestChain = Math.max(this.bestChain, this.chain);
    return { what: 'out', steps: p.steps, blocker: -1, ball: this.chain % CHAIN === 0, empty: this.board.remaining === 0 };
  }
}

// ---- toys that play --------------------------------------------------------------------------------------------------

export interface Rival {
  /** Key of the toy (pictures.ts, toy-data.ts). */
  key: string;
  /** Its own name, the same in every language (invented here). The last one of the cup has the name of the game. */
  name: string;
  /** Usual time for an arrow, in ms. */
  pace: number;
  /** How often it touches a blocked arrow (0 to 1). */
  slip: number;
  /** It plays so many arrows quickly, one after the other, then takes a breath. */
  burst?: number;
  /** How often it falls asleep for a moment (0 to 1). */
  nap?: number;
  /** Where the duel takes place: assets/worlds/<land>. */
  land: string;
}

/** The cup: from the turtle, who takes her time, to the fox, who is as quick as lightning. */
export const CUP: readonly Rival[] = [
  { key: 'turtle', name: 'Tilda', pace: 2350, slip: 0, land: 'lagoon' },
  { key: 'koala', name: 'Koko', pace: 1900, slip: 0.04, nap: 0.07, land: 'jungle' },
  { key: 'penguin', name: 'Frido', pace: 1800, slip: 0.05, land: 'glacier' },
  { key: 'frog', name: 'Flip', pace: 1650, slip: 0.05, burst: 3, land: 'forest' },
  { key: 'panda', name: 'Lulu', pace: 1500, slip: 0.03, land: 'zen' },
  { key: 'rabbit', name: 'Hopla', pace: 1080, slip: 0.2, land: 'meadow' },
  { key: 'octopus', name: 'Octa', pace: 1330, slip: 0.04, burst: 2, land: 'reef' },
  { key: 'owl', name: 'Hulda', pace: 1230, slip: 0, land: 'aurora' },
  { key: 'unicorn', name: 'Stella', pace: 1130, slip: 0.03, land: 'rainbow' },
  { key: 'crab', name: 'Pinza', pace: 1030, slip: 0.04, land: 'desert' },
  { key: 'robot', name: 'Pixo', pace: 930, slip: 0, land: 'neon' },
  { key: 'lion', name: 'Rufus', pace: 830, slip: 0.03, land: 'autumn' }, // the king keeps the cup; Fletch, the fox, plays for you
];

/** The guest of the month: somebody new to beat every month, without an update of the game. January first. */
export const GUESTS: readonly Rival[] = [
  { key: 'snowman', name: 'Nivo', pace: 1300, slip: 0.04, land: 'winter' },
  { key: 'heart', name: 'Amora', pace: 1300, slip: 0.04, burst: 2, land: 'blossom' },
  { key: 'clover', name: 'Lucky', pace: 1300, slip: 0.02, land: 'meadow' },
  { key: 'bee', name: 'Bizz', pace: 1300, slip: 0.08, burst: 4, land: 'blossom' },
  { key: 'tulip', name: 'Tula', pace: 1300, slip: 0.03, land: 'zen' },
  { key: 'ladybug', name: 'Dotty', pace: 1300, slip: 0.05, land: 'forest' },
  { key: 'icecream', name: 'Gelo', pace: 1300, slip: 0.05, burst: 2, land: 'candy' },
  { key: 'crab', name: 'Clac', pace: 1300, slip: 0.06, burst: 3, land: 'lagoon' },
  { key: 'mushroom', name: 'Toto', pace: 1300, slip: 0.02, land: 'forest' },
  { key: 'pumpkin', name: 'Boo', pace: 1300, slip: 0.04, land: 'autumn' },
  { key: 'dogface', name: 'Waff', pace: 1300, slip: 0.1, burst: 3, land: 'peaks' },
  { key: 'santa', name: 'Nico', pace: 1300, slip: 0.03, nap: 0.03, land: 'winter' },
];

/** The guest plays about as well as the last one the player has beaten in the cup. */
export function guestOf(d: Date, beaten: number): Rival {
  const g = GUESTS[d.getMonth()];
  const like = CUP[Math.max(0, Math.min(CUP.length - 1, beaten))];
  return { ...g, pace: Math.round((like.pace + 60) / 10) * 10 };
}

/** How much the difficulty the player chose for the whole game changes the pace (easy, medium, hard, expert). */
const HARD_PACE: readonly number[] = [1.28, 1, 0.86, 0.74];

/** The pace of a toy in this duel. `lost`: duels lost against it in a row: it takes a little more time then. */
export function paceOf(r: Rival, hard: number, lost: number): number {
  return Math.round(r.pace * (HARD_PACE[hard] ?? 1) * (1 + 0.09 * Math.min(4, Math.max(0, lost - 1))));
}

export type Deed = { at: number; what: 'tap'; id: number } | { at: number; what: 'nap'; ms: number };

/**
 * A toy that plays: it thinks for a moment, then touches an arrow. `next` tells what it does and when (ms after the start
 * of the round); `hit` when a snowball has struck it.
 */
export class Player {
  private readonly rng: RNG;
  private t: number;
  private left: number;
  private pending: Deed | null = null;
  /** How far it is ahead (its share of the board that is empty, less that of the player): -1 to 1. */
  lead = 0;

  constructor(
    private readonly side: Side,
    private readonly r: Rival,
    private readonly pace: number,
    seed: number,
  ) {
    this.rng = new RNG(seed);
    this.left = r.burst ?? 0;
    this.t = 420; // it looks at the board first, like everybody
  }

  /** Time for the next arrow. */
  private think(): number {
    const free = this.side.board.freeArrows().length;
    // A single free arrow has to be found; with many of them the finger already knows the next one.
    const look = 0.82 + 0.5 / Math.max(1, free);
    let k = 0.62 + this.rng.next() * 0.76;
    if (this.r.burst) {
      // a run of quick ones, then a breath: on the whole as fast as its pace
      if (this.left > 0) {
        this.left--;
        k *= 0.5;
      } else {
        this.left = this.r.burst;
        k *= 1 + 0.5 * this.r.burst;
      }
    }
    // A race is exciting when it is close: far ahead it takes its time, far behind it hurries.
    const close = Math.max(0.84, Math.min(1.3, 1 + 0.7 * this.lead));
    return this.pace * look * k * close;
  }

  /** What it does next; the same answer until `take` or `hit`. */
  next(): Deed | null {
    if (this.pending || !this.side.board.remaining) return this.pending;
    if (this.r.nap && this.rng.chance(this.r.nap) && this.side.board.remaining > 3) {
      const ms = 2200 + this.rng.int(1200);
      this.pending = { at: this.t + 260, what: 'nap', ms };
      return this.pending;
    }
    const at = Math.max(this.t + this.think(), this.side.frozen + 180);
    const board = this.side.board;
    const free = board.freeArrows();
    let id = free[this.rng.int(free.length)];
    if (this.rng.chance(this.r.slip)) {
      const stuck = board.arrows.filter((a) => a && !board.canLeave(a.id));
      const a = stuck.length ? this.rng.pick(stuck) : null;
      if (a) id = a.id;
    }
    this.pending = { at, what: 'tap', id };
    return this.pending;
  }

  /** The deed is done. */
  take(now: number): void {
    const p = this.pending;
    this.pending = null;
    this.t = now + (p && p.what === 'nap' ? p.ms : 0);
  }

  /** A snowball: it needs a moment before it goes on. */
  hit(now: number): void {
    if (this.pending) this.pending = { ...this.pending, at: Math.max(this.pending.at, now) + STUN_MS };
    else this.t = Math.max(this.t, now) + STUN_MS;
  }
}

// ---- a race for a friend ---------------------------------------------------------------------------------------------

/** One arrow of a race: how long after the one before it (ms), and whether a blocked one was touched on the way. */
export interface Move {
  id: number;
  dt: number;
  slip: boolean;
}

export interface Race {
  /** The boards come from this number. */
  seed: number;
  size: Size;
  toy: string;
  /** Who raced, '' when he did not say. */
  from: string;
  /** Moves of each board. */
  runs: Move[][];
}

export const raceMs = (r: Race): number => r.runs.reduce((a, run) => a + run.reduce((b, m) => b + m.dt, 0), 0);

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const RACE_VERSION = 1;
/** Times are kept in steps of 50 ms: seven bits, or ten more after the highest number of seven bits. */
const TICK = 50;
const LONG = 127;

class Bits {
  readonly out: number[] = [];
  private n = 0;
  private bits = 0;
  put(v: number, len: number): void {
    for (let i = len - 1; i >= 0; i--) {
      this.n = (this.n << 1) | ((v >>> i) & 1);
      if (++this.bits === 8) {
        this.out.push(this.n);
        this.n = this.bits = 0;
      }
    }
  }
  end(): number[] {
    while (this.bits) this.put(0, 1);
    return this.out;
  }
}

class Unbits {
  private at = 0;
  constructor(private readonly b: readonly number[]) {}
  get(len: number): number {
    let v = 0;
    for (let i = 0; i < len; i++, this.at++) {
      const byte = this.b[this.at >> 3];
      if (byte === undefined) throw new Error('short');
      v = (v << 1) | ((byte >> (7 - (this.at & 7))) & 1);
    }
    return v >>> 0;
  }
}

/** Two check bytes that also choose the veil over the rest (as on the musical cards). */
const checkOf = (body: readonly number[]): number => hash32(0xd0e1, body.length, ...body) & 0xffff;
function veil(bytes: readonly number[], key: number): number[] {
  const rng = new RNG(hash32(key, 0x5e11));
  return bytes.map((b) => b ^ rng.int(256));
}

export function pack(body: readonly number[]): string {
  const key = checkOf(body);
  const bytes = [key >> 8, key & 255, ...veil(body, key)];
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const len = Math.min(4, bytes.length - i + 1);
    for (let k = 0; k < len; k++) out += ABC[(n >> (18 - 6 * k)) & 63];
  }
  return out;
}

export function unpack(code: string, most = 1400): number[] | null {
  if (code.length < 8 || code.length > most || code.length % 4 === 1) return null;
  const bytes: number[] = [];
  let bits = 0;
  let n = 0;
  for (const c of code) {
    const v = ABC.indexOf(c);
    if (v < 0) return null;
    n = ((n << 6) | v) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((n >> bits) & 255);
    }
  }
  const key = (bytes[0] << 8) | bytes[1];
  const body = veil(bytes.slice(2), key);
  return checkOf(body) === key ? body : null;
}

export function putName(b: Bits, name: string): void {
  const units = [...Array(name.length).keys()].map((i) => name.charCodeAt(i));
  const wide = units.some((u) => u > 255);
  b.put(units.length, 5);
  b.put(wide ? 1 : 0, 1);
  for (const u of units) b.put(u, wide ? 16 : 8);
}
export function getName(b: Unbits): string {
  const n = b.get(5);
  const wide = b.get(1) === 1;
  let s = '';
  for (let i = 0; i < n; i++) s += String.fromCharCode(b.get(wide ? 16 : 8));
  const clean = cleanName(s);
  return rude(clean) ? '' : clean;
}
export { Bits, Unbits };

/** The race in letters and digits: about 130 of them. Null when a run does not empty its board (it cannot be sent). */
export function encodeRace(r: Race): string | null {
  const b = new Bits();
  b.put(RACE_VERSION, 4);
  b.put(r.size, 2);
  b.put(r.runs.length, 2);
  b.put(r.seed >>> 0, 32);
  b.put(Math.max(0, TOYS.indexOf(r.toy)), 8);
  putName(b, cleanName(r.from));
  for (let k = 0; k < r.runs.length; k++) {
    const side = new Side(duelLevel(k, false, r.size, r.seed));
    for (const m of r.runs[k]) {
      const i = side.board.freeArrows().indexOf(m.id);
      if (i < 0 || i > 31) return null;
      side.board.remove(m.id);
      b.put(i, 5);
      b.put(m.slip ? 1 : 0, 1);
      const t = Math.max(0, Math.round(m.dt / TICK));
      if (t < LONG) b.put(t, 7);
      else {
        b.put(LONG, 7);
        b.put(Math.min(1023, Math.round(t / 8)), 10); // a long pause: in steps of 0.4 s, up to seven minutes
      }
    }
    if (side.board.remaining) return null;
  }
  return pack(b.end());
}

/** Reads the code of a race; null when it is none (damaged, cut off, made up). */
export function decodeRace(code: string): Race | null {
  const body = unpack(code);
  if (!body) return null;
  try {
    const b = new Unbits(body);
    if (b.get(4) !== RACE_VERSION) return null;
    const size = b.get(2);
    const boards = b.get(2);
    const seed = b.get(32);
    const toy = TOYS[b.get(8)];
    const from = getName(b);
    if (size > 2 || boards < 1 || !toy) return null;
    const runs: Move[][] = [];
    for (let k = 0; k < boards; k++) {
      const side = new Side(duelLevel(k, false, size as Size, seed));
      const run: Move[] = [];
      while (side.board.remaining) {
        const free = side.board.freeArrows();
        const id = free[b.get(5)];
        if (id === undefined) return null;
        const slip = b.get(1) === 1;
        const t = b.get(7);
        run.push({ id, slip, dt: t === LONG ? b.get(10) * 8 * TICK : t * TICK });
        side.board.remove(id);
      }
      runs.push(run);
    }
    return { seed, size: size as Size, toy, from, runs };
  } catch {
    return null;
  }
}

/** The code of a race in the address of a page (`duel=...`), or in what was pasted; null: none. */
export function raceInUrl(url: string): string | null {
  const m = /[?&#]duel=([A-Za-z0-9_-]{8,1400})/.exec(url);
  return m ? m[1] : null;
}

/** Plays the race of a friend again: his moves at his times; a snowball makes him lose a moment. */
export class Ghost {
  private i = 0;
  /** Time his next arrow is due (ms after the start of the board). */
  private due: number;
  private slipped = false;

  constructor(private readonly run: readonly Move[]) {
    this.due = run.length ? run[0].dt : 0;
  }

  /** His next deed: a touch on a blocked arrow comes in the middle of the time before the arrow it belongs to. */
  next(): { at: number; slip: boolean; id: number } | null {
    const m = this.run[this.i];
    if (!m) return null;
    if (m.slip && !this.slipped) return { at: this.due - Math.min(m.dt * 0.6, m.dt - 100), slip: true, id: m.id };
    return { at: this.due, slip: false, id: m.id };
  }

  take(): void {
    const m = this.run[this.i];
    if (!m) return;
    if (m.slip && !this.slipped) {
      this.slipped = true;
      return;
    }
    this.slipped = false;
    this.i++;
    this.due += this.run[this.i]?.dt ?? 0;
  }

  hit(now: number): void {
    this.due = Math.max(this.due, now) + STUN_MS;
  }
}

// ---- a race against somebody far away, right now ---------------------------------------------------------------------

/** Steps in which the time of an arrow travels (ms). */
export const LIVE_TICK = 20;
/** He has seen that the other one was first, and stops. */
export const YIELD = '!';

/** One arrow of mine for the other one: which of the free arrows it was, a slip on the way, and when (since the start). */
export function moveCode(free: number, slip: boolean, at: number): string {
  const t = Math.max(0, Math.min(0x3ffff, Math.round(at / LIVE_TICK)));
  return ABC[(free & 31) | (slip ? 32 : 0)] + ABC[t >> 12] + ABC[(t >> 6) & 63] + ABC[t & 63];
}

export interface LiveDeed {
  /** Since the start of the race (ms). */
  at: number;
  id: number;
  slip: boolean;
}

/** The race of somebody who plays at this very moment: his arrows come in little by little (online.ts). */
export class Live {
  /** His board as far as his arrows are known. */
  private readonly side: Side;
  private board = 0;
  private text = '';
  private last = 0;
  private readonly todo: LiveDeed[] = [];
  /** When his last board was empty; -1: not yet. */
  total = -1;
  /** He has stopped. */
  yielded = false;
  /** What came in is no race. */
  bad = false;

  constructor(
    private readonly seed: number,
    private readonly size: Size,
    private readonly boards: number,
  ) {
    this.side = new Side(duelLevel(0, false, size, seed));
  }

  /** Everything he has sent so far. */
  read(all: string): void {
    if (this.bad || all.length <= this.text.length || all.lastIndexOf(this.text, 0) !== 0) return;
    let k = this.text.length;
    while (k < all.length && this.total < 0) {
      if (all[k] === YIELD) {
        this.yielded = true;
        k++;
        break;
      }
      if (all.length - k < 4) break;
      const v = [0, 1, 2, 3].map((i) => ABC.indexOf(all[k + i]));
      const at = ((v[1] << 12) | (v[2] << 6) | v[3]) * LIVE_TICK;
      const id = this.side.board.freeArrows()[v[0] & 31];
      if (v.some((x) => x < 0) || id === undefined || at < this.last) {
        this.bad = true;
        return;
      }
      this.last = at;
      this.side.board.remove(id);
      this.todo.push({ at, id, slip: v[0] > 31 });
      k += 4;
      if (this.side.board.remaining) continue;
      if (++this.board >= this.boards) this.total = at;
      else this.side.load(duelLevel(this.board, false, this.size, this.seed));
    }
    this.text = all.slice(0, k);
  }

  /** His next arrow that has not been shown yet. */
  next(): LiveDeed | null {
    return this.todo[0] ?? null;
  }

  /** ... has been shown. */
  take(): void {
    this.todo.shift();
  }

  get waiting(): number {
    return this.todo.length;
  }
}

// ---- the record of the player ----------------------------------------------------------------------------------------

export interface DuelSave {
  /** Stars against each toy of the cup (3: won without losing a round, 2: won). */
  cup: Record<string, number>;
  /** Guests of the month: 'year-month' -> stars. */
  guests: Record<string, number>;
  /** Duels lost in a row against a toy. */
  lost: Record<string, number>;
  /** The toy that plays for the player, '' = the last one he has found. */
  toy: string;
  /** ... and the one of the second player on this phone. */
  toy2: string;
  /** Size of the boards on one phone, for each half. */
  sizes: [Size, Size];
  /** Name on the races he sends. */
  name: string;
  played: number;
  won: number;
  /** Duels on one phone. */
  pairs: number;
  /** Against players anywhere (mode-online.ts). */
  net: NetSave;
}

/** One of his races that lie ready for others: its place, when it was put there, how often it has won and lost since, and what he has been told of it. */
export interface Kept {
  i: number;
  at: number;
  w: number;
  f: number;
}

export interface NetSave {
  /** He has read what goes over the net, and wants it. */
  ok: boolean;
  /** His invented name (names.ts); -1: none yet. */
  name: number;
  /** Stars of his rank, all of them together. */
  stars: number;
  played: number;
  won: number;
  /** About how long a race takes him (ms; 0: not known yet). */
  ms: number;
  /** His races for others. */
  kept: Kept[];
  /** Races of others he has already met (when they were put there). */
  met: number[];
}

export const freshNet = (): NetSave => ({ ok: false, name: -1, stars: 0, played: 0, won: 0, ms: 0, kept: [], met: [] });

/** Stars of a rank, and ranks that nobody falls out of again once he has reached them. */
export const RANK_STARS = 5;
export const RANK_FLOOR = 5;
export const TOP_RANK = 99;

export function rankOf(stars: number): { rank: number; stars: number } {
  const rank = Math.min(TOP_RANK, 1 + Math.floor(stars / RANK_STARS));
  return { rank, stars: rank === TOP_RANK ? RANK_STARS : stars % RANK_STARS };
}

/** The stars after a race. Live: two for a victory, one less after a defeat. Against a recorded race: one, and nothing is lost. */
export function starsAfter(stars: number, won: boolean, live: boolean): number {
  if (won) return Math.min((TOP_RANK - 1) * RANK_STARS + RANK_STARS, stars + (live ? 2 : 1));
  if (!live) return stars;
  const floor = Math.floor((rankOf(stars).rank - 1) / RANK_FLOOR) * RANK_FLOOR * RANK_STARS;
  return Math.max(floor, stars - 1);
}

export function netSave(s: Partial<NetSave> | undefined): NetSave {
  const d = freshNet();
  if (!s || typeof s !== 'object') return d;
  const n = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));
  const name = Math.floor(Number(s.name));
  return {
    ok: s.ok === true,
    name: name >= 0 && name < 1000 ? name : -1,
    stars: Math.min(TOP_RANK * RANK_STARS, n(s.stars)),
    played: n(s.played),
    won: n(s.won),
    ms: Math.min(3600000, n(s.ms)),
    kept: Array.isArray(s.kept) ? s.kept.filter((k) => k && typeof k === 'object').map((k) => ({ i: n(k.i), at: n(k.at), w: n(k.w), f: n(k.f) })).slice(-6) : [],
    met: Array.isArray(s.met) ? s.met.map(n).filter((v) => v > 0).slice(-80) : [],
  };
}

export function freshDuel(): DuelSave {
  return { cup: {}, guests: {}, lost: {}, toy: '', toy2: '', sizes: [1, 1], name: '', played: 0, won: 0, pairs: 0, net: freshNet() };
}

const table = (o: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (Number(v) > 0) out[k] = Math.floor(Number(v));
  return out;
};

/** Reads what was saved (or an imported backup); whatever is damaged starts afresh. */
export function duelSave(s: Partial<DuelSave> | undefined): DuelSave {
  const d = freshDuel();
  if (!s || typeof s !== 'object') return d;
  const size = (v: unknown): Size => (v === 0 || v === 2 ? v : 1);
  const n = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));
  return {
    cup: table(s.cup),
    guests: table(s.guests),
    lost: table(s.lost),
    toy: typeof s.toy === 'string' && TOYS.includes(s.toy) ? s.toy : '',
    toy2: typeof s.toy2 === 'string' && TOYS.includes(s.toy2) ? s.toy2 : '',
    sizes: [size(s.sizes?.[0]), size(s.sizes?.[1])],
    name: typeof s.name === 'string' ? cleanName(s.name) : '',
    played: n(s.played),
    won: n(s.won),
    pairs: n(s.pairs),
    net: netSave(s.net),
  };
}

/** How many toys of the cup are beaten, one after the other: the next one is open. */
export function beaten(d: DuelSave): number {
  let n = 0;
  while (n < CUP.length && (d.cup[CUP[n].key] ?? 0) > 0) n++;
  return n;
}

export const guestKey = (d: Date): string => `${d.getFullYear()}-${d.getMonth() + 1}`;
