// 5.0: the circuits of the kart races as files (tools/lands/circuit.py): assets/race/<id>.bin (line of the road, ground, single
// things, things that stand there many times) and three pictures: the ground from above in finished light, what it is made of,
// the light on the road unrolled along the line.

import { chip } from './chip';
import { roomy } from './kept';
import type { V3 } from './toy3d';

import type { Planet } from './course-planets';
import type { GreenInfo } from './foliage';
import type { Beam, CloudInfo, Ridge } from './course-sky';

export interface CourseLight {
  sun: V3;
  dir: V3;
  /** Degrees: 0 = it shines from +z. */
  yaw: number;
  top: V3;
  low: V3;
  fog: V3;
  /** Sine of the height, colour. */
  sky: number[][];
  glow: number[][];
}

export interface CopyKind {
  name: string;
  move: string;
  /** Points and triangles of its sizes. */
  lods: [number, number][];
  lo: V3;
  size: number;
  band: [number, number];
  from_: number;
  n: number;
  high: number;
  wide: number;
  /** 1: a plant whose leaves are pictures (foliage.ts); how large on the screen it is when its sizes change. */
  leaf?: number;
  see?: [number, number];
}

/** Trains, cabins of a cable car, boats: some copies of a prop on their way. */
export interface Ride {
  /** The prop; the first of its copies that rides, and how many. */
  of: string;
  first: number;
  n: number;
  /** Points of the way (x, y, z, ...), `every` units from each other. */
  way: number[];
  every: number;
  closed: boolean;
  speed: number;
  /** From one to the next. */
  gap: number;
  /** Where the first one begins. */
  at?: number;
  /** Degrees added to the way it goes; null: it does not turn. */
  yaw: number | null;
  /** An open way: how many seconds it stays away. */
  rest?: number;
  /** Smoke: how far ahead and how high over its middle, how much. */
  smoke?: [number, number, number];
}

export interface CourseInfo {
  id: string;
  /** Length of a lap, samples of the line. */
  L: number;
  n: number;
  /** x0, z0, x1, z1 of the map. */
  box: [number, number, number, number];
  ground: [number, number, number, number];
  /** First point, points, first index, indices, lowest corner, highest corner. */
  tiles: number[][];
  solo?: [number, number, number, number];
  soloTiles: number[][];
  props: CopyKind[];
  parts: Record<string, [number, number, string]>;
  sea: number | null;
  fog: [number, number];
  light: CourseLight;
  knots: number[];
  start: number;
  ramps: number[][];
  items: number[];
  pads: number[][];
  coins?: number[][];
  laps: number;
  /** A great moon in the sky: yaw, height, radius (degrees). */
  moon?: [number, number, number];
  /** 1: it is night. */
  night?: number;
  /** 1: no land, the road hangs among the stars. */
  space?: number;
  planets?: Planet[];
  /** Asphalt dark and light, lines at the edges, kerbs. */
  paint?: string[];
  /** Water from the shore to the deep. */
  water?: string[];
  /** Waterfalls: upper edge (x, y, z), width, height, which way they look (degrees), how far they leap. */
  falls?: number[][];
  /** What is in the air: snow, petals, sea, flies, sugar, dust, neon, stars. */
  air?: string;
  /** Flames: their foot (x, y, z), size. */
  fires?: number[][];
  /** What goes along a way of its own. */
  rides?: Ride[];
  /** Walls of rock show their layers: how strongly. */
  strata?: number;
  /** Where the podium stands: along the road from the start, beside its middle, which way it looks (degrees to the right of ahead). */
  podium?: [number, number, number];
  /** Places for an egg of the way in 3D (egg-land.ts): x, the ground, z, the way its camera looks, units for one of the egg. */
  eggs?: [number, number, number, number, number][];
  /** Grass, flowers and the sheet with the pictures of all leaves. */
  green?: GreenInfo;
  /** Heaps of clouds (by day they are there without being asked for; many: 0 = none). */
  clouds?: CloudInfo;
  /** Hills behind hills at the end of the world, the farthest first. */
  ridges?: Ridge[];
  /** Rays of the sun in the haze. */
  beams?: Beam[];
  /** The green between blossoms and of needles under snow. */
  stem?: string;
  /** Snow and sugar glitter: how much. */
  glint?: number;
  /** Bare ground from near: ripples of sand, stones, tiles of a pavement, puddles (each 0 to 1). */
  soil?: [number, number, number, number];
  /** Rays of the sun in the lens (0.85 by day, 0 by night, when nothing is said). */
  rays?: number;
  /** Rows of lit houses at the end of the world: how high (tangent), how many round, how much haze, which ones. */
  town?: [number, number, number, number];
  /** Among the stars: how bright gas and dust behind everything are (0.8 when nothing is said). */
  deep?: number;
  /** Steep ground is grown rock: how much of it shows, how much moss or snow lies on its ledges. */
  rock?: [number, number];
  /** Moss (or snow) on stones and roofs: colour, how much. */
  moss?: [string, number];
  /** Dust at the edges of the road: its colour. */
  dust?: string;
  /** Views of the flight before the race: the eye, what it looks at, how far it glides (three numbers, or one: to its side). */
  tour?: number[][];
}

type Numbers = Float32Array | Uint16Array | Int16Array | Uint8Array | Int8Array;

export interface Course {
  info: CourseInfo;
  get(name: string): Numbers;
  ground: ImageBitmap | HTMLImageElement;
  mask: ImageBitmap | HTMLImageElement;
  road: ImageBitmap | HTMLImageElement;
  /** The sheet of the leaves. */
  leaves?: ImageBitmap | HTMLImageElement;
  /** The clouds. */
  clouds?: ImageBitmap | HTMLImageElement;
  /** The sky among the stars. */
  deep?: ImageBitmap | HTMLImageElement;
}

/** `half`: a weak phone gets it half as large (a quarter of the memory). */
export async function picture(url: string, half = false): Promise<ImageBitmap | HTMLImageElement> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const blob = await r.blob();
  try {
    const whole = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    if (!half) return whole;
    const small = await createImageBitmap(whole, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: whole.width >> 1, resizeHeight: whole.height >> 1, resizeQuality: 'medium' }).catch(() => whole);
    if (small !== whole) whole.close();
    return small;
  } catch {
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    await img.decode();
    URL.revokeObjectURL(img.src);
    return img;
  }
}

export const RACE = 'assets/race/';

/** Loads a circuit. Throws when it is not to be had. */
export async function loadCourse(id: string): Promise<Course> {
  const small = roomy() <= 1 || chip().film === 0; // a modest phone gets the large sheets at half their size
  const bin = async () => {
    const r = await fetch(`${RACE}${id}.bin`);
    if (!r.ok) throw new Error('circuit ' + id + ' ' + r.status);
    return new Response(r.body?.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  };
  const [raw, ground, mask, road] = await Promise.all([bin(), picture(`${RACE}${id}-ground.webp`, small), picture(`${RACE}${id}-mask.webp`, small), picture(`${RACE}${id}-road.webp`)]);
  const head = new DataView(raw).getUint32(0, true);
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, head))) as CourseInfo;
  const cloudy = info.clouds ? info.clouds.many !== 0 : !info.night && !info.space;
  const [leaves, clouds, deep] = await Promise.all([info.green ? picture(`${RACE}leaf-${info.green.sheet.name}.webp`, small) : undefined, cloudy ? picture(`${RACE}cloud-sheet.webp`, small).catch(() => undefined) : undefined, info.space ? picture(`${RACE}deep.webp`, small).catch(() => undefined) : undefined]);
  const base = 4 + head;
  const kinds: Record<string, new (b: ArrayBuffer, o: number, n: number) => Numbers> = { '<f4': Float32Array, '<u2': Uint16Array, '<i2': Int16Array, u1: Uint8Array, i1: Int8Array };
  return {
    info,
    ground,
    mask,
    road,
    leaves,
    clouds,
    deep,
    get(name) {
      const p = info.parts[name];
      if (!p) throw new Error('circuit ' + id + ': no ' + name);
      return new kinds[p[2]](raw, base + p[0], p[1]);
    },
  };
}
