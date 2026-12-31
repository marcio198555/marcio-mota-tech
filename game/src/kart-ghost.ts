// 5.0: the best drive against the clock stays on the phone, ten places a second, and drives along the next time as a car one can see
// through. It is only a picture: nothing on the road feels it. Kept beside the save (a file of its own per circuit and class);
// whatever is wrong in it: no ghost.

import { TOYS } from './cards';
import { GARAGE } from './kart-save';

const HZ = 10;
/** Numbers of one place: way (2 bytes), beside the middle (2), height (1), direction (1). */
const SIZE = 6;
/** Before the line and after it there is a little more way. */
const EDGE = 24;
const MOST = 6000;
const KEY = 'fletch.ghost.';

export interface Ghost {
  /** Its whole time. */
  ms: number;
  car: string;
  toy: string;
  n: number;
  d: Uint8Array;
  /** Length of the whole race. */
  total: number;
  /** Played so much slower than it was driven (a champion for silver, for bronze). */
  slow?: number;
}

export interface Place {
  way: number;
  u: number;
  h: number;
  /** Where the car points, against the road. */
  turn: number;
  v: number;
}

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** Writes down where the player is. */
export class Tape {
  private readonly at: number[] = [];
  private last: number[] | null = null;

  /** `t`: seconds since « Go! », every step of the rules. */
  add(t: number, way: number, u: number, h: number, turn: number): void {
    const now = [t, way, u, h, turn];
    const due = this.at.length / 4 / HZ;
    if (t >= due && this.at.length < MOST * 4) {
      // exactly at the tenth of a second, between the last step and this one
      const was = this.last ?? now;
      const f = t > was[0] ? clamp((due - was[0]) / (t - was[0]), 0, 1) : 1;
      for (let q = 1; q < 5; q++) this.at.push(q === 4 && Math.abs(now[4] - was[4]) > Math.PI ? now[4] : was[q] + (now[q] - was[q]) * f);
    }
    this.last = now;
  }

  ghost(ms: number, car: string, toy: string, total: number): Ghost {
    const n = this.at.length / 4;
    const d = new Uint8Array(n * SIZE);
    for (let i = 0; i < n; i++) {
      const [way, u, h, turn] = this.at.slice(i * 4, i * 4 + 4);
      const o = i * SIZE;
      const w = Math.round((clamp(way + EDGE, 0, total + 2 * EDGE) / (total + 2 * EDGE)) * 65535);
      const s = Math.round(clamp(u, -16, 16) * 2000) + 32768;
      d[o] = w >> 8;
      d[o + 1] = w & 255;
      d[o + 2] = s >> 8;
      d[o + 3] = s & 255;
      d[o + 4] = Math.round(clamp(h, 0, 12.7) * 20);
      d[o + 5] = Math.round((clamp(turn, -Math.PI, Math.PI) / Math.PI) * 127) + 128;
    }
    return { ms, car, toy, n, d, total };
  }
}

/** Where it is after `t` seconds. */
export function ghostAt(g: Ghost, t: number, out: Place): Place {
  const rate = HZ / (g.slow ?? 1);
  const x = clamp(t * rate, 0, g.n - 1.001);
  const i = Math.floor(x);
  const f = x - i;
  const { d } = g;
  const read = (j: number): [number, number, number, number] => {
    const o = clamp(j, 0, g.n - 1) * SIZE;
    return [((d[o] * 256 + d[o + 1]) / 65535) * (g.total + 2 * EDGE) - EDGE, (d[o + 2] * 256 + d[o + 3] - 32768) / 2000, d[o + 4] / 20, ((d[o + 5] - 128) / 127) * Math.PI];
  };
  const [p, a, b, q] = [read(i - 1), read(i), read(i + 1), read(i + 2)];
  // a curve through the four places around it (ten a second would look like corners)
  const smooth = (k: 0 | 1): number => {
    const [m0, m1] = [i > 0 ? (b[k] - p[k]) / 2 : b[k] - a[k], i + 2 < g.n ? (q[k] - a[k]) / 2 : b[k] - a[k]];
    const [f2, f3] = [f * f, f * f * f];
    return a[k] * (2 * f3 - 3 * f2 + 1) + m0 * (f3 - 2 * f2 + f) + b[k] * (3 * f2 - 2 * f3) + m1 * (f3 - f2);
  };
  let dt = b[3] - a[3];
  if (dt > Math.PI) dt -= 2 * Math.PI;
  else if (dt < -Math.PI) dt += 2 * Math.PI;
  out.way = smooth(0);
  out.u = smooth(1);
  out.h = a[2] + (b[2] - a[2]) * f;
  out.turn = a[3] + dt * f;
  out.v = Math.max(0, (b[0] - a[0]) * rate);
  return out;
}

/** After how many seconds it was as far as `way`. */
export function ghostTime(g: Ghost, way: number): number {
  const at = (i: number): number => ((g.d[i * SIZE] * 256 + g.d[i * SIZE + 1]) / 65535) * (g.total + 2 * EDGE) - EDGE;
  let [lo, hi] = [0, g.n - 1];
  if (way >= at(hi)) return g.ms / 1000;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (at(m) <= way) lo = m;
    else hi = m;
  }
  const [a, b] = [at(lo), at(hi)];
  return ((lo + (b > a ? clamp((way - a) / (b - a), 0, 1) : 0)) / HZ) * (g.slow ?? 1);
}

export function writeGhost(g: Ghost): string {
  let s = '';
  for (let i = 0; i < g.d.length; i += 4096) s += String.fromCharCode(...g.d.subarray(i, i + 4096));
  return JSON.stringify({ v: 1, ms: g.ms, car: g.car, toy: g.toy, total: Math.round(g.total * 10) / 10, d: btoa(s) });
}

export function readGhost(text: string | null, total: number): Ghost | null {
  try {
    const q = JSON.parse(text ?? 'null') as { v: number; ms: number; car: string; toy: string; total: number; d: string } | null;
    if (!q || q.v !== 1 || typeof q.d !== 'string' || q.d.length > (MOST * SIZE * 4) / 3 + 8) return null;
    if (!GARAGE.includes(q.car) || !TOYS.includes(q.toy) || !(q.ms > 1000 && q.ms < 3600000)) return null;
    if (Math.abs(q.total - total) > 0.2) return null; // the circuit has changed
    const raw = atob(q.d);
    const n = raw.length / SIZE;
    if (n !== Math.floor(n) || n < 20 || Math.abs(n / HZ - q.ms / 1000) > 1.5) return null;
    const d = new Uint8Array(raw.length);
    for (let i = 0; i < d.length; i++) d[i] = raw.charCodeAt(i);
    return { ms: q.ms, car: q.car, toy: q.toy, n, d, total: q.total };
  } catch {
    return null;
  }
}

export function keepGhost(id: string, g: Ghost): void {
  try {
    localStorage.setItem(KEY + id, writeGhost(g));
  } catch {
    /* no room: no ghost */
  }
}

export function loadGhost(id: string, total: number): Ghost | null {
  try {
    return readGhost(localStorage.getItem(KEY + id), total);
  } catch {
    return null;
  }
}
