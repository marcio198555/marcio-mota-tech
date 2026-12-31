// 5.0: the landscapes of the races, seen from a quiet place beside the road: an egg stands there, or the toys that were found.
// The same files as in the races (assets/race): nothing more to keep on the phone.

import { loadCourse } from './course-data';
import { Course3D } from './course3d';
import { hasEggs } from './egg-way';
import { lite } from './lite';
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
  cheer?(k: number): void;
  thinner?(): boolean;
}

/** Where an egg stands: x, the ground, z, the way the camera looks (degrees: 0 = away from the viewer, 90 = to the right), units of the land for one of the egg (tools/lands/eggs.py). */
export type Spot = readonly [number, number, number, number, number];

export class EggLand implements EggScene {
  alpha = 1;
  calm = 0;
  room: [number, number, number, number] = [0, 0, 0, 0.5];
  readonly far = 320;
  readonly hour: number;
  readonly dim: V3;
  private readonly view = new Float32Array(16);
  private readonly turn: [number, number];
  private joy = 0;
  private last = 0;
  private readonly seen: Look;

  constructor(
    readonly course: Course3D,
    readonly spot: Spot,
  ) {
    const a = (spot[3] * Math.PI) / 180;
    const [c, s] = (this.turn = [Math.cos(a), Math.sin(a)]);
    const night = course.info.night || course.info.space;
    this.hour = night ? 1 : 0;
    this.dim = night ? [0.03, 0.03, 0.07] : [0.22, 0.27, 0.36];
    // the lamps of the land turn with it; they are weaker than on the cars, which are small and far away
    this.seen = { ...course.look, sky: course.look.sky * (night ? 0.7 : 0.94), lamps: course.look.lamps.map((l, i) => ({ ...l, watts: l.watts * (i ? 0.66 : 0.84) * (night ? 0.66 : 1), at: [l.at[0] * c + l.at[2] * s, l.at[1], -l.at[0] * s + l.at[2] * c] as V3 })) };
  }

  get ready(): boolean {
    return this.course.ready;
  }

  look(_night: number): Look {
    return this.seen;
  }

  /** The toys on the stands are pleased (0 to 1). */
  cheer(k: number): void {
    this.joy = Math.min(1, this.joy + k);
  }

  /** A slow phone: fewer flowers first. False: nothing is left to leave out. */
  thinner(): boolean {
    if (this.course.thin >= 2) return false;
    this.course.thin++;
    return true;
  }

  before(night: number): void {
    this.course.before(night);
  }

  draw(view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): void {
    const at = this.spot;
    const size = at[4];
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
    this.joy *= Math.exp(-Math.min(0.1, Math.max(0, time - this.last)) * 0.5);
    this.last = time;
    this.course.loud = Math.min(1, this.joy);
    const [x, y, z] = [eye[0] * size, (eye[1] + 1) * size, eye[2] * size];
    this.course.alpha = this.alpha;
    this.course.draw(V, shift, [at[0] + x * c - z * s, at[1] + y, at[2] + x * s + z * c], time, night);
  }

  free(): void {
    this.course.free();
  }
}

/** The land of the race `id` with its place `n` for an egg. */
export async function eggLand(stage: ToyStage, id: string, n: number): Promise<EggLand | null> {
  if (!hasEggs(id)) return null;
  const course = new Course3D(stage.gl, await loadCourse(id));
  const spots = course.info.eggs;
  if (!spots?.length || !course.build()) return null;
  course.thin = lite() ? 2 : 0;
  return new EggLand(course, spots[n % spots.length]);
}
