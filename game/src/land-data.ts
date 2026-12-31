// 4.0: a land as a file (assets/lands/<id>.bin, made by tools/lands/export_land.py): what is in it, and unpacking in small steps, so
// that the game never stands still while a land arrives. The reverse of land.py.

import type { CloudInfo } from './course-sky';
import type { SheetInfo } from './foliage';

/** Light of a day or of a night, as numbers for the shader and for the toys (linear). */
export interface LandLight {
  sun: number[];
  /** Direction to the sun, and its turn around the upright axis (degrees). */
  dir: number[];
  yaw: number;
  top: number[];
  low: number[];
  fog: number[];
  /** How strongly lit windows glow. */
  shine: number;
  /** Sine of the height, colour. */
  sky: number[][];
  /** Glow around the sun: colour, tightness, strength. */
  glow: number[][];
  /** Light that comes back from the floor in the middle, and its own colour. */
  floor: number[];
  alb: number[];
}

export interface PartInfo {
  kind: 'static' | 'copies' | 'halos' | 'grid' | 'leaves' | 'lawn';
  name: string;
  move?: string;
  v: number;
  t: number;
  n?: number;
  lo: number[];
  size: number;
  bits?: number;
  band?: number[];
  /** 5.0, a map (kind 'grid'): half of its side. */
  half?: number;
  /** 5.0: 1: it also says what it is made of (wood, stone, shingles ...: STUFF in course3d.ts). */
  stuff?: number;
  /** 5.0, a plant of real leaves (kind 'leaves'): points and triangles of its sizes; how large on the screen it must be for the first two; height, width. */
  lods?: [number, number][];
  see?: [number, number];
  high?: number;
  wide?: number;
  /** 5.0, grass (kind 'lawn'): see GreenInfo in foliage.ts; `pic`: points of the ground from above, `side`: squares that are sown together. */
  map?: [number, number];
  pic?: number;
  box?: number[];
  rise?: [number, number];
  many?: number;
  side?: number;
  reach?: number;
  grass?: number[][];
  flowers?: number[][];
}

/** 5.0: the ground of an island for things that move about on it. */
export interface LandMap {
  /** Points per side, half of the side (the points go from -half to half; rows from the player away). */
  n: number;
  half: number;
  /** Height of the ground above the floor of the village, and what is there (see tools/lands/l_island.py). */
  height: Float32Array;
  kind: Uint8Array;
  /** The same for the light, half as many points: how much of sun, moon and sky gets there, light from below by day and by night (roots). */
  m: number;
  light: Uint8Array;
}

/** 5.0: what only an island has. */
export interface IslandInfo {
  round?: number;
  level: number;
  /** Distance of the shore from the middle, for 256 directions from -180 degrees on (0 = away from the player). */
  coast: number[];
  pond: { at: number[]; y: number; r: number[] };
  /** Lines on the ground: x, distance, x, distance ... */
  rails: number[];
  hole: number[];
  road: number[];
  climb: number[];
  hill: number[];
  village: number[];
  lighthouse: number[];
  jetty: number[];
  /** Places of the toys that stand still: x, distance, half height; ridges of the roofs: x, distance, height. */
  homes: Record<string, number[]>;
  roofs: number[][];
}

export interface LandInfo extends Partial<IslandInfo> {
  id: string;
  /** Azimuth and height of the sun and the moon in the picture (degrees). */
  body: [number, number];
  day: LandLight;
  night: LandLight;
  parts: PartInfo[];
  /** Strength of the wind. */
  sway: number;
  ball?: { day: string; night: string; size: number; craters?: number; ring?: string };
  stars?: number;
  /** Stars that are there by day too (space, neon). */
  always?: number;
  /** 5.0: the pictures of its leaves (assets/lands/leaf-<name>.webp). */
  sheet?: SheetInfo;
  /** 5.0: heaps of clouds: how many, how large, how low. */
  clouds?: CloudInfo;
}

export interface LandPart {
  info: PartInfo;
  indices: Uint16Array | null;
  vertices: ArrayBuffer | null;
  copies: ArrayBuffer | null;
  /** 5.0: the sizes of a plant, the near one first. */
  lods?: { indices: Uint16Array; vertices: ArrayBuffer }[];
  /** 5.0: where grass grows (four numbers a point), how high it is there, the ground by day and by night (colour, share of the sun). */
  lawn?: { map: Uint8Array; rise: Uint16Array; day: Uint8Array; night: Uint8Array };
}

export interface LandData {
  info: LandInfo;
  parts: LandPart[];
  map?: LandMap;
}

/** Bytes of a vertex: place (4 x 16), direction (2 x 16), then four (ground) or five (copies) groups of 4 bytes. */
export const FIXED = 24;
export const SHARED = 28;
/** Bytes of a copy: place and size (4 floats), turn, lean (2), phase (4 x 16), then 16 bytes of light. */
export const COPY = 40;
/** 5.0: bytes of a point of a leaf: place (3 x 16), fifth wave, two directions (4 x 8), colour and looseness, four waves, light, place in the sheet (2 x 16). */
export const LEAF = 28;

/** The copies lie in the file sorted by what they are; here every one of them is one row. */
function rowsOf(raw: Uint8Array, at: number, n: number): Uint8Array<ArrayBuffer> {
  const copies = new Uint8Array(n * COPY);
  for (let i = 0; i < n; i++) {
    copies.set(raw.subarray(at + i * 16, at + i * 16 + 16), i * COPY);
    copies.set(raw.subarray(at + n * 16 + i * 8, at + n * 16 + i * 8 + 8), i * COPY + 16);
    copies.set(raw.subarray(at + n * 24 + i * 16, at + n * 24 + i * 16 + 16), i * COPY + 24);
  }
  return copies;
}

/** Longest time in one go, in milliseconds. */
const SLICE = 5;
const CHUNK = 6144;

/** Unpacks a land; every `yield` is a good moment to let the game go on. */
function* steps(raw: Uint8Array): Generator<void, LandData> {
  const head = new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getUint32(0, true);
  const info = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + head))) as LandInfo;
  let at = 4 + head;
  const parts: LandPart[] = [];
  /** One column of differences, written every `stride` numbers of `out` (times `mul`, minus `off`). */
  function* column(out: Uint8Array | Int8Array | Uint16Array | Int16Array | Uint32Array, from: number, stride: number, n: number, wide: boolean, mul = 1, off = 0, or = false): Generator<void, void> {
    const mask = wide ? 0xffff : 0xff;
    let v = 0;
    for (let i = 0; i < n; ) {
      const end = Math.min(n, i + CHUNK);
      for (; i < end; i++) {
        const z = wide ? raw[at + i] | (raw[at + n + i] << 8) : raw[at + i];
        v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & mask;
        if (or) out[from + i * stride] |= (v & 1023) << off;
        else out[from + i * stride] = v * mul - off;
      }
      yield;
    }
    at += wide ? n * 2 : n;
  }
  let map: LandMap | undefined;
  for (const p of info.parts) {
    if (p.kind === 'grid') { // 5.0
      const n = p.n ?? 0;
      const m = n >> 1;
      const tall = new Uint16Array(n * n);
      const kind = new Uint8Array(n * n);
      const light = new Uint8Array(m * m * 9);
      yield* column(tall, 0, 1, n * n, true);
      yield* column(kind, 0, 1, n * n, false);
      for (let k = 0; k < 9; k++) yield* column(light, k, 9, m * m, false);
      map = { n, half: p.half ?? 1, height: Float32Array.from(tall, (v) => v / 8192 - 2), kind, m, light };
      continue;
    }
    if (p.kind === 'lawn') { // 5.0
      const [W, H] = p.map ?? [0, 0];
      const n = (p.pic ?? 0) ** 2;
      const lawn = { map: new Uint8Array(W * H * 4), rise: new Uint16Array(W * H), day: new Uint8Array(n * 4), night: new Uint8Array(n * 4) };
      for (let k = 0; k < 4; k++) yield* column(lawn.map, k, 4, W * H, false);
      yield* column(lawn.rise, 0, 1, W * H, true);
      for (let k = 0; k < 8; k++) yield* column(k < 4 ? lawn.day : lawn.night, k & 3, 4, n, false);
      parts.push({ info: p, indices: null, vertices: null, copies: null, lawn });
      continue;
    }
    if (p.kind === 'leaves') { // 5.0
      const lods: NonNullable<LandPart['lods']> = [];
      for (const [v, t] of p.lods ?? []) {
        const m = t * 3;
        const indices = new Uint16Array(m);
        let top = 0;
        for (let i = 0; i < m; i++) {
          const c = raw[at + i] | (raw[at + m + i] << 8);
          indices[i] = top - c;
          if (!c) top++;
        }
        at += m * 2;
        yield;
        const vertices = new ArrayBuffer(v * LEAF);
        const [u8, i8, u16] = [new Uint8Array(vertices), new Int8Array(vertices), new Uint16Array(vertices)];
        for (let k = 0; k < 3; k++) yield* column(u16, k, LEAF / 2, v, true);
        for (let k = 0; k < 4; k++) yield* column(i8, 8 + k, LEAF, v, false, 1, 128);
        for (let k = 0; k < 4; k++) yield* column(u8, 12 + k, LEAF, v, false);
        for (let k = 0; k < 5; k++) yield* column(i8, k < 4 ? 16 + k : 6, LEAF, v, false, 1, 128);
        for (let k = 0; k < 4; k++) yield* column(u8, 20 + k, LEAF, v, false);
        for (let k = 0; k < 2; k++) yield* column(u16, 12 + k, LEAF / 2, v, true);
        lods.push({ indices, vertices });
      }
      const n = p.n ?? 0;
      parts.push({ info: p, indices: null, vertices: null, copies: rowsOf(raw, at, n).buffer, lods });
      at += n * COPY;
      yield;
      continue;
    }
    if (p.kind === 'halos') {
      const bytes = (p.n ?? 0) * 44;
      parts.push({ info: p, indices: null, vertices: null, copies: raw.slice(at, at + bytes).buffer });
      at += bytes;
      continue;
    }
    const m = p.t * 3;
    const indices = new Uint16Array(m);
    let top = 0;
    for (let i = 0; i < m; ) {
      const end = Math.min(m, i + CHUNK);
      for (; i < end; i++) {
        const c = raw[at + i] | (raw[at + m + i] << 8);
        indices[i] = top - c;
        if (!c) top++;
      }
      yield;
    }
    at += m * 2;
    const fixed = p.kind === 'static';
    const size = !fixed ? SHARED : p.stuff ? FIXED + 4 : FIXED;
    const vertices = new ArrayBuffer(p.v * size);
    const u8 = new Uint8Array(vertices);
    const u16 = new Uint16Array(vertices);
    const i16 = new Int16Array(vertices);
    const u32 = new Uint32Array(vertices);
    const s2 = size / 2;
    const s4 = size / 4;
    const mul = fixed ? (p.bits === 16 ? 1 : 4) : 16;
    for (let k = 0; k < 3; k++) yield* column(u16, k, s2, p.v, true, mul);
    if (fixed) {
      for (let k = 0; k < 2; k++) yield* column(i16, 4 + k, s2, p.v, true, 64, 32768);
      for (let c = 0; c < 2; c++) for (let k = 0; k < 3; k++) yield* column(u32, 3 + c, s4, p.v, true, 1, k * 10, true);
      for (let k = 0; k < (p.stuff ? 8 : 4); k++) yield* column(u8, 20 + k, size, p.v, false);
      parts.push({ info: p, indices, vertices, copies: null });
      continue;
    }
    for (let k = 0; k < 2; k++) yield* column(i16, 4 + k, s2, p.v, true, 256, 32768);
    for (let k = 0; k < 4; k++) yield* column(u8, 12 + k, size, p.v, false);
    const i8 = new Int8Array(vertices);
    for (let k = 0; k < 5; k++) yield* column(i8, 16 + k, size, p.v, false, 1, 128);
    // the fifth number of the sun shares its group with nothing: the next column begins four bytes on
    for (let k = 0; k < 4; k++) yield* column(u8, 24 + k, size, p.v, false);
    const n = p.n ?? 0;
    parts.push({ info: p, indices, vertices, copies: rowsOf(raw, at, n).buffer });
    at += n * COPY;
    yield;
  }
  if (at !== raw.length) throw new Error('land ' + info.id + ': wrong length');
  return { info, parts, map };
}

/** Lets the page draw and listen before the work goes on. */
export const breathe = (): Promise<void> => new Promise((r) => window.setTimeout(r, 0));

/** The file of a land, still packed: small enough to keep (about 1 MB) in case the graphics chip is taken away. */
export async function fetchLand(id: string): Promise<ArrayBuffer> {
  const r = await fetch(`assets/lands/${id}.bin`);
  if (!r.ok) throw new Error('land ' + id + ' ' + r.status);
  return r.arrayBuffer();
}

/** `spent`: told how long each piece of work took. */
export async function unpackLand(packed: ArrayBuffer, spent: (ms: number) => void = () => {}): Promise<LandData> {
  const plain = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw = new Uint8Array(await new Response(plain).arrayBuffer());
  const work = steps(raw);
  for (;;) {
    const t0 = performance.now();
    let r = work.next();
    while (!r.done && performance.now() - t0 < SLICE) r = work.next();
    spent(performance.now() - t0);
    if (r.done) return r.value;
    await breathe();
  }
}
