// 5.0: how much this phone can draw in 3D: pixels, the lens with its shadows, the layers of a fur. The first guess comes from the name of its
// graphics chip; then what was measured while somebody played counts. It is kept for some days, so that a phone that stuttered once does
// not begin every level (and every morning) with the same stutter; after that it may try a little more again. Only numbers about the phone,
// on the phone.

import { goLite } from './lite';
import { trail } from './trail';

const KEY = 'fletch.chip';
const DAYS = 5;

export interface Chip {
  /** Pixels of the screen for one of the page, at most (1 to 3). */
  sharp: number;
  /** The lens and the shadows of the lands: 2 everything, 1 no blur, 0 none. */
  film: number;
  /** Layers of a fur, at most. */
  fur: number;
}

export const BEST: Chip = { sharp: 3, film: 2, fur: 16 };

/** From a weak phone (0) to a strong one (3). A name nobody knows is a new phone: it may show everything until it proves too slow. */
export function powerOf(name: string): 0 | 1 | 2 | 3 {
  const s = name.toLowerCase();
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(s)) return 0;
  let m = /adreno[^0-9]*([0-9]{3})/.exec(s);
  if (m) {
    const n = Number(m[1]);
    if (n >= 800) return n >= 820 ? 3 : 2;
    if (n >= 700) return n >= 725 ? 3 : n >= 710 ? 2 : 0;
    if (n >= 600) return n >= 650 ? 3 : n >= 630 ? 2 : n >= 616 ? 1 : 0;
    return n >= 530 ? 1 : 0;
  }
  m = /mali-([tg])([0-9]+)(?:[^0-9]*mc?p?([0-9]+))?/.exec(s);
  if (m) {
    const n = Number(m[2]);
    const cores = Number(m[3]) || 0;
    if (m[1] === 't') return 0;
    if (n >= 100) return n >= 710 || (n < 600 && n >= 200) ? 3 : cores && cores <= 2 ? 1 : 2; // G610, G615, then G710 and later
    return n >= 78 ? 3 : n >= 77 ? 2 : n === 76 ? (cores && cores < 8 ? 1 : 2) : n === 68 || n === 57 || n === 71 || n === 72 ? 1 : 0;
  }
  if (/immortalis|mali-g1|apple/.test(s)) return 3;
  m = /xclipse ([0-9]{3})/.exec(s);
  if (m) return Number(m[1]) >= 900 ? 3 : 2;
  if (/powervr|img/.test(s)) return /dxt|cxt/.test(s) ? 2 : /bxm|gm9/.test(s) ? 1 : 0;
  return 3;
}

export function startOf(power: number): Chip {
  return power >= 3 ? { ...BEST } : power === 2 ? { sharp: 2.5, film: 2, fur: 14 } : power === 1 ? { sharp: 1.75, film: 1, fur: 9 } : { sharp: 1.25, film: 0, fur: 5 };
}

/** One step less, in the order in which it is seen least: pixels nobody counts, the blur, more pixels, the shadows and the light of the lens, the fur. Null: nothing is left. */
export function less(c: Chip): Chip | null {
  if (c.sharp > 2.45) return { ...c, sharp: Math.max(2.2, c.sharp * 0.8), fur: Math.min(c.fur, 14) };
  if (c.film === 2) return { ...c, film: 1, fur: Math.min(c.fur, 12) };
  if (c.sharp > 1.65) return { ...c, sharp: Math.max(1.6, c.sharp * 0.8), fur: Math.min(c.fur, 9) };
  if (c.film === 1) return { ...c, film: 0, fur: Math.min(c.fur, 7) };
  if (c.sharp > 1 || c.fur > 4) return { ...c, sharp: Math.max(1, c.sharp * 0.75), fur: 4 };
  return null;
}

/** A little more, some days later. */
export function more(c: Chip, top: Chip): Chip {
  return { sharp: Math.min(top.sharp, c.sharp * 1.3), film: Math.min(top.film, c.film + 1), fur: Math.min(top.fur, Math.round(c.fur * 1.5)) };
}

let now: Chip = { ...BEST };
/** The class of this phone as it is kept for the next days: without the steps of the first seconds, which are only lent. */
let own: Chip = { ...BEST };
let name = '';
let fixed = false;

export const chip = (): Readonly<Chip> => now;

/** How strong the chip of this phone is, by its name. */
export const rank = (): 0 | 1 | 2 | 3 => (fixed ? 3 : powerOf(name));

/** Tests and films: everything, whatever the chip is called. */
export function fullChip(): void {
  fixed = true;
  now = { ...BEST };
}

/** Steps that the first seconds of this visit asked for, before the stage has met its chip. */
let early = 0;

/** What the first pictures of a visit say: half of them later than a tenth of a second is no loading any more, the phone cannot follow. */
export function firstSteps(late: readonly number[]): number {
  if (late.length < 8) return 0;
  const mid = [...late].sort((a, b) => a - b)[late.length >> 1];
  return mid > 200 ? 9 : mid > 100 ? 3 : 0;
}

/** Looks at the first pictures after the start and steps down at once, on any phone; a good one never notices. Loading alone (one long wait, or a few) changes nothing. */
export function watchStart(): void {
  if (fixed || typeof requestAnimationFrame !== 'function') return;
  const late: number[] = [];
  const from = performance.now();
  let last = from;
  const look = (): void => {
    const now = performance.now();
    if (document.hidden) return; // (somebody looks at something else: nothing to learn)
    late.push(now - last);
    last = now;
    if (late.length < 8 || now - from < 2000) return void requestAnimationFrame(look);
    const steps = firstSteps(late);
    if (!steps) return;
    trail(`the first pictures are slow: ${steps} steps less`);
    if (steps > 8) goLite();
    if (name) lend(steps);
    else early = steps;
  };
  requestAnimationFrame(look);
}

/** Steps for this start of the app only: a phone that was busy for a moment has its whole quality again the next time. */
function lend(steps: number): void {
  for (let i = 0; i < steps; i++) now = less(now) ?? now;
}

/** The stage has started on a chip with this name. */
export function meetChip(renderer: string): void {
  if (fixed) return;
  name = renderer.slice(0, 80);
  const top = startOf(powerOf(name));
  now = top;
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || 'null') as { n?: unknown; s?: unknown; f?: unknown; h?: unknown; at?: unknown } | null;
    if (!m || m.n !== name || typeof m.s !== 'number' || typeof m.f !== 'number' || typeof m.h !== 'number' || typeof m.at !== 'number' || !(m.s >= 1 && m.s <= 3) || !(m.f >= 0 && m.f <= 2) || !(m.h >= 0 && m.h <= 20) || m.at > Date.now()) return;
    const kept: Chip = { sharp: m.s, film: Math.round(m.f), fur: Math.round(m.h) };
    now = Date.now() - m.at < DAYS * 86400000 ? kept : more(kept, startOf(3));
  } catch {
    /* no storage, or a note that cannot be read: the guess from the name */
  } finally {
    own = now;
    const n = early;
    early = 0;
    lend(n);
  }
}

/** Too slow by so many steps. False: there was nothing left to leave out, and the light way of drawing begins. */
export function slower(steps: number): boolean {
  if (fixed) return true;
  let some = false;
  for (let i = 0; i < steps; i++) {
    const c = less(now);
    if (!c) {
      if (!some) goLite();
      break;
    }
    now = c;
    own = less(own) ?? own;
    some = true;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify({ n: name, s: Math.round(own.sharp * 100) / 100, f: own.film, h: own.fur, at: Date.now() }));
  } catch {
    /* kept for this visit only */
  }
  return some;
}

/**
 * Counts the pictures that came too late and says how many steps should go (0: all is well). One long picture means nothing (something was
 * loaded); a phone that needs a tenth of a second for every one of them loses several steps at once instead of stuttering through all of them.
 */
export class Pace {
  private readonly last: number[] = [];
  private rest = 0;

  /** The next `n` pictures do not count (something new was loaded or changed its size). */
  wait(n = 4): void {
    this.last.length = 0;
    this.rest = Math.max(this.rest, n);
  }

  /** One picture took `dt` ms. */
  add(dt: number): number {
    if (dt > 1500) return 0; // (a pause is not a slow picture)
    if (this.rest > 0) {
      this.rest--;
      return 0;
    }
    const L = this.last;
    L.push(dt);
    if (L.length > 26) L.shift();
    const n = L.length;
    const mid = (k: number): number => L.slice(-k).sort((a, b) => a - b)[k >> 1];
    const late = (k: number, ms: number): number => L.slice(-k).filter((d) => d > ms).length;
    let steps = 0;
    if (n >= 6 && late(6, 200) === 6) steps = 9;
    else if (n >= 12 && late(12, 40) >= 10) steps = mid(12) > 90 ? 3 : 2;
    else if (n >= 26 && late(26, 25) >= 18) steps = 1;
    if (steps) this.wait();
    return steps;
  }
}

// ---- the board itself (gl.ts): its own canvas, its own steps -----------------------------------------------------------------

const FLAT = 'fletch.flat';

/** The share of its pixels the relief of the board had when this phone could follow (1: all; 0: flat arrows). */
export function boardShare(): number {
  try {
    const m = JSON.parse(localStorage.getItem(FLAT) || 'null') as { s?: unknown; at?: unknown } | null;
    if (!m || typeof m.s !== 'number' || typeof m.at !== 'number' || !(m.s >= 0 && m.s <= 1) || m.at > Date.now()) return 1;
    return Date.now() - m.at < DAYS * 86400000 ? m.s : Math.min(1, Math.max(0.5, m.s * 1.4));
  } catch {
    return 1;
  }
}

export function keepShare(s: number): void {
  try {
    localStorage.setItem(FLAT, JSON.stringify({ s: Math.round(s * 100) / 100, at: Date.now() }));
  } catch {
    /* kept for this visit only */
  }
}
