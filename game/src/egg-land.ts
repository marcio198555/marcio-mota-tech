// 5.0: the landscapes of the races, seen from a quiet place beside the road: an egg stands there, or the toys that were found.
// The same files as in the races (assets/race): nothing more to keep on the phone.

import type { SkinName } from './box-skin';
import { loadCourse } from './course-data';
import { Course3D } from './course3d';
import type { Look, Scenery, ToyStage, V3 } from './toy3d';

/** What an egg needs of the land it stands in: the meadow (land3d.ts) has it, and a place in the land of a race. */
export interface EggScene extends Scenery {
  look(night: number): Look;
  /** A clearing: its middle, its radius, how soft its rim is (only the meadow has flowers that make room). */
  room: [number, number, number, number];
  /** 1: the land steps back while the egg is being solved. */
  calm: number;
  /** How far the camera has to see. */
  far?: number;
  /** 0 or 1: it is always day (or night) there. */
  hour?: number;
  /** The darkest a shadow gets there. */
  dim?: V3;
}

/** Where the egg stands (the ground below it), the way the camera looks (degrees: 0 = away from the viewer, 90 = to the right), units of the circuit for one of the egg. */
export interface Spot {
  at: V3;
  yaw: number;
  size: number;
  /** What the pieces of the egg are made of there (box-skin.ts). */
  skin: SkinName;
}

/** ... of a land with its place ('snow:1'). */
export const skinOf = (id: string): SkinName => {
  const [name, n = '0'] = id.split(':');
  const s = SPOTS[name];
  const force = /[?&]debug/.test(location.search) ? /[?&]skin=([a-z]+)/.exec(location.search)?.[1] : undefined; // (tests)
  return (force as SkinName) ?? s?.[Number(n) % s.length].skin ?? 'clay';
};

export const SPOTS: Readonly<Record<string, readonly Spot[]>> = {
  snow: [{ at: [-48, 0.86, 20], yaw: 135, size: 0.7, skin: 'ice' }, { at: [-28, 4.02, 22.5], yaw: 165, size: 0.7, skin: 'wool' }],
};

export class EggLand implements EggScene {
  alpha = 1;
  calm = 0;
  room: [number, number, number, number] = [0, 0, 0, 0.5];
  readonly far = 320;
  readonly hour: number;
  readonly dim: V3;
  private readonly view = new Float32Array(16);
  private readonly turn: [number, number];
  private readonly seen: Look;

  constructor(
    readonly course: Course3D,
    readonly spot: Spot,
  ) {
    const a = (spot.yaw * Math.PI) / 180;
    const [c, s] = (this.turn = [Math.cos(a), Math.sin(a)]);
    const night = course.info.night || course.info.space;
    this.hour = night ? 1 : 0;
    this.dim = night ? [0.03, 0.03, 0.07] : [0.22, 0.27, 0.36];
    // the lamps of the land turn with it; they are weaker than on the cars, which are small and far away
    this.seen = { ...course.look, sky: course.look.sky * 0.72, lamps: course.look.lamps.map((l, i) => ({ ...l, watts: l.watts * (i ? 0.5 : 0.56), at: [l.at[0] * c + l.at[2] * s, l.at[1], -l.at[0] * s + l.at[2] * c] as V3 })) };
  }

  get ready(): boolean {
    return this.course.ready;
  }

  look(_night: number): Look {
    return this.seen;
  }

  before(night: number): void {
    this.course.before(night);
  }

  draw(view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): void {
    const { at, size } = this.spot;
    const [c, s] = this.turn;
    const k = 1 / size;
    // a point p of the land is at R (p - at) / size - (0, 1, 0) beside the egg
    const m = [c * k, 0, -s * k, 0, k, 0, s * k, 0, c * k]; // (its three columns)
    const b = [-(m[0] * at[0] + m[6] * at[2]), -k * at[1] - 1, -(m[2] * at[0] + m[8] * at[2])];
    const V = this.view;
    for (let r = 0; r < 4; r++) {
      for (let q = 0; q < 3; q++) V[q * 4 + r] = view[r] * m[q * 3] + view[4 + r] * m[q * 3 + 1] + view[8 + r] * m[q * 3 + 2];
      V[12 + r] = view[r] * b[0] + view[4 + r] * b[1] + view[8 + r] * b[2] + view[12 + r];
    }
    const [x, y, z] = [eye[0] * size, (eye[1] + 1) * size, eye[2] * size];
    this.course.alpha = this.alpha;
    this.course.draw(V, shift, [at[0] + x * c - z * s, at[1] + y, at[2] + x * s + z * c], time, night);
  }

  free(): void {
    this.course.free();
  }
}

/** The land of the race `id` with a place for an egg (`n`: which one, if it has several). */
export async function eggLand(stage: ToyStage, id: string, n: number): Promise<EggLand | null> {
  const spots = SPOTS[id];
  if (!spots) return null;
  const course = new Course3D(stage.gl, await loadCourse(id));
  if (!course.build()) return null;
  return new EggLand(course, spots[n % spots.length]);
}
