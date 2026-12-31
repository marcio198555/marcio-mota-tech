// 3.0: the clay toys as files (assets/toys/<key>.bin, made by tools/toys/export.py): loading and unpacking.
// A file holds the mesh, its colours, the light baked into it and the shadow it throws on the ground.

import table from '../assets/toys/toys.json';

export interface ToyInfo {
  /** Vertices and triangles. */
  v: number;
  t: number;
  /** Lowest corner and longest side of its box, highest corner. */
  lo: number[];
  size: number;
  hi: number[];
  /** Largest number in each group of the baked light: three of the room, three from clay to clay. */
  band: number[];
  /** Shadow on the ground: turns, points per side, half its side. */
  ground: number[];
  /** Its colour as the floor under it sees it (linear). */
  glow: number[];
  /** Colours of every kind of lump: its clay, then up to four paints on it with the width of their soft border. */
  paint: (string | [string, number])[][];
  /** Box of each bone's clay at rest: lowest corner, highest corner; empty for a bone without any. */
  boxes: number[][];
  bones: string[];
  /** Number of the bone each bone hangs on, or -1. */
  up: number[];
  pivots: number[][];
  /** 5.0: a sculpted character (tools/toys/hd.py): a picture on its skin (`<key>.webp`, `<key>-m.webp`), how long its fur is at most (0: none), which way it is combed. */
  hd?: { fur: number; skin: number; comb: number[]; mouth?: number[]; /** Birds: so many degrees their beak opens. */ beak?: number };
}

export interface ToyData {
  key: string;
  info: ToyInfo;
  /** One record of STRIDE bytes per vertex, see toy3d.ts. */
  vertices: ArrayBuffer;
  indices: Uint16Array;
  ground: Uint8Array;
  /** 5.0: shorter lists over the same points, for a toy further away (loadFew). */
  few?: Uint16Array[];
  /** 5.0: a sculpted character: per point its place on the picture (2), its second bone + 256 x the share of it, the length of its fur; the pictures. */
  skin?: { at: Uint16Array; colour: HTMLImageElement; marks: HTMLImageElement };
}

/**
 * Bytes of a vertex: 0 place (3 x 16 bit), 6 bone + 32 x material, 8 normal (2 x 16 bit), 12 distance to the border of each paint,
 * 16 colour of the clay around it, 19 row of its colours + 32 x thinness, 20 light of the room (9) and from clay to clay (6), 36 light of
 * the first and of the last lamp for 12 turns of the toy each.
 */
export const STRIDE = 60;
const TOYS = table as unknown as Record<string, ToyInfo>;

export function toyInfo(key: string): ToyInfo | null {
  return TOYS[key] ?? null;
}

export function toyKeys(): string[] {
  return Object.keys(TOYS);
}

/** Can this web view unpack the files at all? */
export function canUnpack(): boolean {
  return typeof DecompressionStream === 'function' && typeof fetch === 'function';
}

const cache = new Map<string, Promise<ToyData>>();
const KEEP = 8;

/** Loads a toy (again after a failure); the last few stay in memory. */
export function loadToy(key: string): Promise<ToyData> {
  let p = cache.get(key);
  if (!p) {
    p = fetchToy(key);
    p.catch(() => cache.delete(key));
    cache.set(key, p);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value as string);
  }
  return p;
}

async function fetchToy(key: string): Promise<ToyData> {
  const info = toyInfo(key);
  if (!info) throw new Error('no toy ' + key);
  const r = await fetch(`assets/toys/${key}.bin`);
  if (!r.ok) throw new Error('toy ' + key + ' ' + r.status);
  const packed = new Blob([await r.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw = new Uint8Array(await new Response(packed).arrayBuffer());
  if (!info.hd) return unpack(key, info, raw);
  const [colour, marks] = await Promise.all([picture(`assets/toys/${key}.webp`), picture(`assets/toys/${key}-m.webp`)]);
  const d = unpack(key, info, raw);
  if (d.skin) Object.assign(d.skin, { colour, marks });
  return d;
}

/** 5.0: a picture that is ready to be used. */
async function picture(url: string): Promise<HTMLImageElement> {
  const i = new Image();
  i.src = url;
  await i.decode();
  return i;
}

/** 5.0: a toy with its shorter lists of triangles (tools/toys/few.py). Without them it is drawn with all of them. */
export async function loadFew(key: string): Promise<ToyData> {
  const d = await loadToy(key);
  if (d.few) return d;
  try {
    const r = await fetch(`assets/toys/few/${key}.bin`);
    if (!r.ok) return d;
    const raw = await new Response(new Blob([await r.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const [a, b] = new Uint32Array(raw, 0, 2);
    d.few = [new Uint16Array(raw, 8, a), new Uint16Array(raw, 8 + a * 2, b)];
  } catch {
    /* all of its triangles, then */
  }
  return d;
}

/** The reverse of export.py: every column holds differences to the vertex before. */
export function unpack(key: string, info: ToyInfo, raw: Uint8Array): ToyData {
  const n = info.v;
  const m = info.t * 3;
  let at = 0;
  const indices = new Uint16Array(m);
  let top = 0;
  for (let i = 0; i < m; i++) {
    const c = raw[i] | (raw[m + i] << 8);
    indices[i] = top - c;
    if (!c) top++;
  }
  at += m * 2;
  const vertices = new ArrayBuffer(n * STRIDE);
  const u8 = new Uint8Array(vertices);
  const u16 = new Uint16Array(vertices);
  const i16 = new Int16Array(vertices);
  const i8 = new Int8Array(vertices);
  const column = (count: number, wide: boolean, put: (i: number, v: number) => void) => {
    let v = 0;
    const mask = wide ? 0xffff : 0xff;
    for (let i = 0; i < count; i++) {
      const z = wide ? raw[at + i] | (raw[at + count + i] << 8) : raw[at + i];
      v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & mask;
      put(i, v);
    }
    at += wide ? count * 2 : count;
  };
  for (let k = 0; k < 3; k++) column(n, true, (i, v) => (u16[(i * STRIDE) / 2 + k] = v * 4));
  for (let k = 0; k < 2; k++) column(n, true, (i, v) => (i16[(i * STRIDE) / 2 + 4 + k] = (v - 2048) * 16));
  for (let k = 0; k < 4; k++) column(n, false, (i, v) => (u8[i * STRIDE + 12 + k] = v));
  for (let k = 0; k < 3; k++) column(n, false, (i, v) => (u8[i * STRIDE + 16 + k] = v));
  for (const k of [6, 19]) column(n, false, (i, v) => (u8[i * STRIDE + k] = v));
  for (let k = 0; k < 15; k++) column(n, false, (i, v) => (i8[i * STRIDE + 20 + k] = v - 128));
  for (let k = 0; k < 24; k++) column(n, false, (i, v) => (u8[i * STRIDE + 36 + k] = v));
  const [turns, side] = info.ground;
  const points = turns * side * side;
  const ground = new Uint8Array(points * 4);
  for (let k = 0; k < 4; k++) column(points, false, (i, v) => (ground[i * 4 + k] = v));
  const out: ToyData = { key, info, vertices, indices, ground };
  if (info.hd) { // 5.0
    const skin = new Uint16Array(n * 4);
    for (let k = 0; k < 2; k++) column(n, true, (i, v) => (skin[i * 4 + k] = v));
    column(n, false, (i, v) => (skin[i * 4 + 2] = v));
    column(n, false, (i, v) => (skin[i * 4 + 2] |= v << 8));
    column(n, false, (i, v) => (skin[i * 4 + 3] = v));
    out.skin = { at: skin, colour: null as unknown as HTMLImageElement, marks: null as unknown as HTMLImageElement };
  }
  if (at !== raw.length) throw new Error('toy ' + key + ': wrong length');
  return out;
}
