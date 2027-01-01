// 5.0: the kart races on the screen: cars that lean, nod and slide, toys at the wheel, what lies on the road and flies about,
// dust, sparks, flames, marks of the tyres, shadows, the camera behind the kart. What happens there is worked out in kart.ts;
// the circuit is drawn by course3d.ts, the cars by cars3d.ts, the drivers by the stage of the toys.

import { crew, fit, grips, handy, measure, seatOf } from './car-crew';
import { lookAround } from './car-light';
import { Fleet, carShown } from './cars3d';
import type { Air, CarShown } from './cars3d';
import type { Course3D } from './course3d';
import { KartAir, dirt } from './kart-air';
import { BURST, NEW_THINGS, dizzy, newCar, newHit, newShot, paintSpot } from './kart-new';
import { ghostAt } from './kart-ghost';
import type { Ghost, Place } from './kart-ghost';
import { BOLT, BUBBLE, DARK, DROP, FLAME, GLOW, KartFx, PAPER, PUFF, RAIN, RING, SHINE, SPARK, ARROW, STAR, WIND } from './kart-fx';
import type { Kart, KartEvent, Race, Shot } from './kart';
import { Ride, SWAY, WILD, bumps } from './kart-ride';
import { ROW, spot, turn } from './kart-road';
import type { Spot } from './kart-road';
import { lite } from './lite';
import { calm } from './motion';
import { loadFew } from './toy-data';
import { TURNED } from './toy-moves';
import { filmLevel, skinFor } from './toy-show';
import type { ShownToy, ToyShow } from './toy-show';
import type { Camera, V3 } from './toy3d';

/** How much of a push to the side, up and ahead the drivers feel. */
const FEEL = [0.3, 0.42, 0.22];
/** Half height of a unit of the cars, and of the toys that drive them. */
export const CAR = 0.6;
export const TOY = 0.4;
const RAD = Math.PI / 180;
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const rnd = (a = 1): number => (Math.random() - 0.5) * 2 * a;
const c3 = (hex: string): V3 => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as V3;

/** The three stages of a slide, ours: little arrows in silver, then gold, then all the colours at once. */
export const HEAT: V3[] = [c3('#E8F4FF'), c3('#B9D4F5'), c3('#FFC01E'), c3('#FF4FA8')];
const heat = (level: number): V3 => (level > 2 ? PAPERS[Math.floor(Math.random() * PAPERS.length)] : HEAT[level]);
const FIRE = c3('#FF7A1E');
const BLUEFIRE = c3('#3EA2FF');
const GOLD = c3('#FFC531');
const SMOKE = c3('#EDEFF4');
const PAPERS = ['#FF4D6B', '#FFC832', '#3FB2FF', '#4FD67A', '#B07CFF', '#FF8FD0'].map(c3);
const BALLS = ['i_ball', 'i_ball2', 'i_ball3', 'i_ball4'];
const BALL_C = ['#FF3D4E', '#1E8CF0', '#FFB400', '#22B45A'].map(c3);
/** Everything besides the cars that is loaded for a race. */
export const THINGS = ['i_coin', ...BALLS, 'i_arrow', 'i_blue', 'i_honey', 'i_magnet', 'i_spring', 'i_cloud', 'i_gold', ...NEW_THINGS];

/** A number that swings to where it should be. */
class Swing {
  v = 0;
  constructor(
    private readonly hz: number,
    private readonly damp: number,
    public x = 0,
  ) {}
  to(goal: number, dt: number): number {
    const w = this.hz * 6.2832;
    this.v += ((goal - this.x) * w * w - 2 * this.damp * w * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

export interface Body {
  kart: Kart;
  car: CarShown;
  toy: ShownToy | null;
  /** Its middle on the ground; right, up and ahead of the car itself; the road there. */
  p: V3;
  R: V3;
  N: V3;
  T: V3;
  w: Spot;
  s: number;
  u: number;
  h: number;
  /** As they were before the last step of the rules. */
  s0: number;
  u0: number;
  h0: number;
  psi0: number;
  skew0: number;
  /** How it rides on its springs. */
  ride4: Ride;
  T0: V3 | null;
  /** What pushes it: to its right, ahead (smooth). */
  pushed: number;
  pull: number;
  roll: Swing;
  nod: Swing;
  bob: Swing;
  squash: Swing;
  /** How much of its golden ride, of its bubble is there. */
  ride: number;
  shell: number;
  /** How flat it is, 0 to 1. */
  flat: number;
  /** Turn around itself: a hit, a trick. */
  round: number;
  flip: number;
  /** Rear wheels at the last mark: edges of the two tracks. */
  rear: V3[] | null;
  mark: number;
  next: number;
  v0: number;
  sun: number;
  /** Where its driver sits, and how fast that place moves: whoever sits there feels every change of it. */
  seatP: V3 | null;
  seatV: V3;
  /** Distance to the camera. */
  far: number;
  tilt: Float32Array;
  yaw: number;
  look: number;
}

const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dist = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** How far a view of the flight glides: three numbers, or one (metres to its side; the circuits of 5.0's second half). */
const glideOf = (v: readonly number[]): V3 => {
  if (v.length > 8) return [v[6], v[7], v[8]];
  const [x, z] = [v[3] - v[0], v[5] - v[2]];
  const k = (v[6] ?? 0) / (Math.hypot(x, z) || 1);
  return [-z * k, 0, x * k];
};

export type CameraMode = 'fly' | 'grid' | 'race' | 'end' | 'back' | 'podium' | 'photo';

export class KartShow {
  readonly fx: KartFx;
  bodies: Body[] = [];
  /** The one the camera follows. */
  me!: Body;
  mode: CameraMode = 'race';
  /** Where across the road the photo of the finish looks. */
  photoU = 0;
  /** Seconds since the camera does that. */
  since = 0;
  /** What the camera sees, for the lens and for the words over the karts. */
  readonly cam: Camera = { eye: [0, 3, 0], look: [0, 0, 0], focal: 0.8, up: [0, 1, 0], near: 0.22, far: 420 };
  /** Strength of the running edges. */
  rush = 0;
  shake = 0;
  /** The height the calm camera has followed. */
  private hi = 0;
  clock = 0;
  /** Lamps of the start: how many are red (0 to 5), 6 = green. */
  lamps = 0;
  private things: CarShown[] = [];
  private readonly coinAt: { p: V3; yaw: number; tilt: number; car: CarShown; pop: number }[] = [];
  private readonly ballAt: { w: V3; N: V3; R: V3; car: CarShown; c: number; grow: number; ph: number }[] = [];
  private readonly shotCars = new Map<number, CarShown>();
  private readonly puddles = new Map<number, CarShown>();
  private readonly near: Body[] = [];
  private readonly w = spot();
  private readonly gate: V3[] = [];
  // the camera, as it glides
  private cp: V3 = [0, 0, 0];
  private cT: V3 = [0, 0, -1];
  private cN: V3 = [0, 1, 0];
  private cyaw = 0;
  private cback = 3.4;
  private cfocal = 0.7;
  private first = true;
  /** How much higher it is, to look over a ramp. */
  private over = 0;
  private alpha = 1;

  constructor(
    readonly show: ToyShow,
    readonly land: Course3D,
    readonly fleet: Fleet,
  ) {
    this.fx = new KartFx(show.stage.gl);
    this.fx.much = calm() ? 0.25 : lite() ? 0.45 : 1;
    this.fx.wet = land.info.air === 'deep';
    this.air = new KartAir(land.info, this.fx, () => land.heads);
    this.dirt = dirt(land.info.id);
    this.wild = WILD[land.info.id] ?? 1;
    land.solid = (view, shift, eye, time) => {
      const o = { grain: land.grain, time, tall: show.stage.canvas.height, shade: (u: Record<string, WebGLUniformLocation | null>) => land.shadows(u) };
      this.fleet.stats.triangles = this.fleet.stats.calls = 0;
      this.fleet.fine = filmLevel() > 0;
      this.fleet.draw([...this.bodies, ...(this.phantom ? [this.phantom] : [])].map((b) => b.car), land.air, view, shift, [1e9, 0], eye, o);
      this.fleet.draw(this.things, this.mode === 'podium' && this.spot ? this.spot : land.air, view, shift, [1e9, 0], eye, this.mode === 'podium' ? { ...o, shade: (u) => (land.shadows(u), show.stage.gl.uniform4f(u.uCast, 0.4, 0.47, 0.62, 0)) } : o);
      show.stage.gl.disable(show.stage.gl.CULL_FACE);
    };
    land.light = (view, shift, eye, time) => {
      this.fx.marks(view, shift, time);
      this.fleet.ground(this.bodies.filter((b) => b.car.on && b.far < 55), view, shift, eye);
      const o = { grain: land.grain, time, tall: show.stage.canvas.height, glass: true, shade: (u: Record<string, WebGLUniformLocation | null>) => land.shadows(u) };
      this.fleet.draw(this.bodies.filter((b) => b.far < 16).map((b) => b.car), land.air, view, shift, [1e9, 0], eye, o);
      const { gl } = show.stage;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.fx.draw(land, view, shift, eye, time);
    };
    land.cast = (sunView) => {
      this.fleet.cast(this.near.map((b) => b.car), sunView);
      this.fleet.cast(this.things.filter((t) => t.on && Math.hypot(t.x - land.shadeAt[0], t.z - land.shadeAt[2]) < land.shadeAt[3] + 1), sunView);
      show.stage.cast(this.near.filter((b) => b.toy).map((b) => b.toy as ShownToy), sunView);
    };
    // where the lamps of the start hang
    const { info, road } = land;
    road.at(info.start, this.w);
    for (let i = 0; i < 5; i++) this.gate.push(add(add(add(this.w.p, this.w.R, (i - 2) * 0.38), this.w.N, 3.74), this.w.T, -0.42));
  }

  /** Loads cars, things and drivers. `tell`: how much is there (0 to 1). */
  async load(race: Race, tell: (k: number) => void = () => {}): Promise<void> {
    const cars = [...new Set(race.karts.map((k) => k.car))];
    const toys = [...new Set(race.karts.map((k) => k.toy))];
    const all = cars.length + THINGS.length + toys.length;
    let n = 0;
    const one = <T>(p: Promise<T>): Promise<T | null> =>
      p.then((v) => v, () => null).then((v) => {
        tell(++n / all);
        return v;
      });
    const data = new Map(toys.map((t) => [t, null as Awaited<ReturnType<typeof loadFew>> | null]));
    await Promise.all([...cars, ...THINGS].map((k) => one(this.fleet.load(k))));
    // one after the other: unpacking them takes the phone's breath
    for (const t of toys) data.set(t, await one(loadFew(t)));
    this.lookRound();
    this.take(race, (t) => data.get(t) ?? null);
  }

  private looked = false;

  /** What the cars mirror: the land, seen once all round from a place on the road. */
  private lookRound(): void {
    const { land } = this;
    const { gl } = land;
    if (this.looked || !land.ready) return;
    this.looked = true;
    const [solid, light, cast] = [land.solid, land.light, land.cast];
    land.solid = land.light = () => {};
    land.cast = null;
    const eye: V3 = [0, 0, 0];
    land.road.place(land.info.start + 11, 0, 0.75, eye);
    try {
      const a = lookAround(gl, eye, (view) => land.draw(view, [0, 0], eye, 0, 0), lite() ? 64 : 128);
      if (a) {
        // as bright as this land lights its cars
        const m = (v: ArrayLike<number>) => v[0] + v[1] + v[2];
        const k = clamp((m(land.air.top) + m(land.air.low)) / 2 / Math.max(0.05, m(a.soft)), 0.7, 3);
        for (let i = 0; i < 27; i++) a.soft[i] *= k;
      }
      land.air.around = a;
    } finally {
      [land.solid, land.light, land.cast] = [solid, light, cast];
    }
  }

  private body(kart: Kart, d: Awaited<ReturnType<typeof loadFew>> | null): Body {
    const toy = d ? this.show.add(d, { scale: TOY, bare: true, tilt: new Float32Array(9), most: skinFor(true) }) : null;
    if (toy) toy.life.drive = { steer: 0, push: 0, wind: 0, hands: [0, 0, 0, 0, 0, 0], rest: !handy(kart.toy) };
    if (d) measure(d);
    const m = this.fleet.models.get(kart.car);
    const fresh = (): V3 => [0, 0, 0];
    return {
      kart, toy, car: carShown(kart.car, CAR, { turn: new Float32Array(9), lamps: 1.6, ...crew(kart.toy), reach: m ? fit(kart.toy, m) : 0 }), ride4: new Ride(), T0: null, pushed: 0, pull: 0, p: fresh(), R: fresh(), N: fresh(), T: fresh(), w: spot(), s: kart.s, u: kart.u, h: 0, s0: kart.s, u0: kart.u, h0: 0, psi0: 0, skew0: 0,
      roll: new Swing(2.4, 0.42), nod: new Swing(2.6, 0.4), bob: new Swing(3.2, 0.32), squash: new Swing(3.6, 0.3, 1), ride: 0, shell: 0, flat: 0, round: 0, flip: 0, rear: null, mark: 0, next: 0, v0: 0, sun: 1, far: 9, tilt: toy ? (toy.tilt as Float32Array) : new Float32Array(9), yaw: 0, seatP: null, seatV: [0, 0, 0], look: Math.random() * 3,
    };
  }

  // ---- the ghost: the best drive against the clock drives along ----------------------------------------------------------------

  private ghost: Ghost | null = null;
  private phantom: Body | null = null;
  private readonly gp: Place = { way: 0, u: 0, h: 0, turn: 0, v: 0 };

  async haunt(g: Ghost): Promise<void> {
    await this.fleet.load(g.car);
    const d = await loadFew(g.toy).catch(() => null);
    if (!this.bodies.length) return;
    this.phantom = this.body({ ...this.me.kart, i: 8, car: g.car, toy: g.toy, push: 0, ride: 0, rain: 0, bubble: 0, spin: 0, slide: 0, item: null }, d);
    this.ghost = g;
  }

  /** Where the ghost is, for the small map. */
  get spirit(): V3 | null {
    return this.phantom && this.ghost ? this.phantom.p : null;
  }

  private spook(dt: number, race: Race, now: number): void {
    const { ghost: g, phantom: b, gp } = this;
    if (!g || !b) return;
    const { road, info } = this.land;
    const k = b.kart;
    ghostAt(g, Math.max(0, race.t), gp);
    const was = k.h;
    Object.assign(k, { v: race.t > 0 ? gp.v : 0, s: road.wrap(info.start + gp.way), u: gp.u, h: gp.h, psi: gp.turn, skew: 0, steer: 0, vh: dt > 0 ? (gp.h - was) / dt : 0 });
    k.air = gp.h > road.ramp(k.s, k.u)[0] + 0.12;
    [b.s0, b.u0, b.h0, b.psi0, b.skew0] = [k.s, k.u, k.h, k.psi, 0];
    this.place(b, dt, race, now);
    b.far = dist(b.p, this.cam.eye);
    // clearer from afar; inside the player's kart and right before the camera nothing of it is left
    const near = Math.min((dist(b.p, this.me.p) - 0.8) / 2.6, (b.far - 1.4) / 3);
    const over = race.t > g.ms / 1000 ? race.t - g.ms / 1000 : 0;
    const gone = clamp(1 - 0.5 * Math.sqrt(clamp(near, 0, 1)) + over * 0.4, 0, 1);
    b.car.gone = gone;
    b.car.ghost = [0.30, 0.72, 1, 0.42];
    b.car.lamps = 0.8;
    b.car.level = b.far < 9 ? 1 : 2;
    b.car.on = gone < 0.98 && this.mode !== 'podium' && this.mode !== 'fly' && race.t > -3.4 && this.land.sees(b.p[0], b.p[1] + 0.5, b.p[2], 1.6);
    if (b.toy) {
      b.toy.hidden = !b.car.on;
      b.toy.gone = gone;
      b.toy.level = b.far < 9 ? 1 : 2;
    }
  }

  /** Online there are several people: which kart is the one of this phone (-1: the only one without a mind). */
  self = -1;

  /** A race begins with these karts. */
  private take(race: Race, data: (toy: string) => Awaited<ReturnType<typeof loadFew>> | null): void {
    const old = new Map(this.bodies.map((b) => [b.kart.toy + b.kart.i, b.toy]));
    void old;
    for (const b of this.bodies) if (b.toy) this.away(b.toy);
    this.layGhost();
    this.bodies = race.karts.map((kart) => this.body(kart, data(kart.toy)));
    this.me = this.bodies[this.self] ?? this.bodies.find((b) => !b.kart.mind) ?? this.bodies[0];
    this.fx.clear();
    this.first = true;
    this.shotCars.clear();
    this.puddles.clear();
    this.coinAt.length = this.ballAt.length = 0;
    const { road } = this.land;
    for (const c of race.coins) {
      const w = road.at(c.s, spot());
      const lift = road.ramp(c.s, c.u)[0];
      const p = add(add(w.p, w.R, c.u), w.N, 0.52 + lift);
      this.coinAt.push({ p, yaw: c.s * 0.7, tilt: 0, pop: 1, car: carShown('i_coin', 0.33, { x: p[0], y: p[1] - 0.33, z: p[2], ghost: [1, 0.72, 0.12, 0.34] }) });
    }
    race.balloons.forEach((b, i) => {
      const w = road.at(b.s, spot());
      const n = i % 4;
      this.ballAt.push({ w: add(w.p, w.R, b.u), N: w.N, R: w.R, c: n, grow: 1, ph: i * 1.7, car: carShown(BALLS[n], 0.62, { yaw: Math.atan2(-w.T[0], -w.T[2]) }) });
    });
  }

  private layGhost(): void {
    if (this.phantom?.toy) this.away(this.phantom.toy);
    this.phantom = this.ghost = null;
  }

  private away(t: ShownToy): void {
    const i = this.show.toys.indexOf(t);
    if (i >= 0) this.show.toys.splice(i, 1);
    this.show.stage.free(t.mesh);
  }

  /** How near the stands at the start are (0 to 1). */
  stands = 0;

  /** They cheer while the karts stand on the grid, whenever the player comes by, and for the podium. */
  private cheer(dt: number): void {
    const { land } = this;
    const L = land.road.L;
    let d = (this.me.kart.s - land.info.start) % L;
    d -= Math.round(d / L) * L;
    this.stands = this.mode === 'race' ? clamp(1 - Math.abs(d) / 36, 0, 1) : 1;
    const k = Math.min(1, this.stands / 0.75);
    const want = 0.12 + 0.88 * k * k * (3 - 2 * k);
    land.loud += (want - land.loud) * (1 - Math.exp(-dt * 2.2));
  }

  /** Before a step of the rules: where everybody is now. */
  before(): void {
    for (const b of this.bodies) {
      const k = b.kart;
      b.s0 = k.s;
      b.u0 = k.u;
      b.h0 = k.h;
      b.psi0 = k.psi;
      b.skew0 = k.skew;
    }
  }

  /** The next picture. `a`: how far between the last two steps of the rules it is (0 to 1). */
  step(dt: number, race: Race, a: number): void {
    this.alpha = a;
    this.clock += dt;
    this.since += dt;
    this.fx.step(dt);
    const now = this.show.clock;
    this.lookRound();
    this.cheer(dt);
    if (this.mode === 'podium') return this.ceremony(dt, now);
    for (const b of this.bodies) this.place(b, dt, race, now);
    this.follow(dt, race);
    this.land.aim(this.cam, this.show.width / Math.max(1, this.show.height));
    this.near.length = 0;
    const eye = this.cam.eye;
    for (const b of this.bodies) {
      b.far = dist(b.p, eye);
      const own = b === this.me;
      b.car.level = own ? (lite() ? 1 : 0) : b.far < 13 ? 1 : 2;
      if (this.mode !== 'race' && b.far < 5.5 && !lite()) b.car.level = 0;
      // whoever drives between the camera and the player dissolves
      const f = this.fx.away;
      const deep = (b.p[0] - eye[0]) * f[0] + (b.p[1] + 0.4 - eye[1]) * f[1] + (b.p[2] - eye[2]) * f[2];
      b.car.gone = own || this.mode !== 'race' ? 0 : clamp((2.9 - deep) / 0.42, 0, 1);
      b.car.on = own || (b.car.gone < 1 && this.land.sees(b.p[0], b.p[1] + 0.5, b.p[2], 1.6));
      if (b.toy) {
        b.toy.hidden = !b.car.on;
        b.toy.gone = b.car.gone;
        b.toy.level = own || b.far < 4.2 ? 0 : b.far < 15 ? 1 : 2;
      }
    }
    this.spook(dt, race, now);
    // the picture of the sun lies around the kart, a little ahead
    const m = this.me;
    const c = add(m.p, m.w.T, this.mode === 'race' ? 2.4 : 0);
    this.land.shadeAt = [c[0], c[1], c[2], this.mode === 'race' ? 8 : 9];
    for (const b of this.bodies) if (Math.hypot(b.p[0] - c[0], b.p[2] - c[2]) < 10) this.near.push(b);
    this.lay(dt, race, now);
    for (const b of this.bodies) this.trail(b, dt, race, now);
    this.signal();
    this.air.step(dt, now, this.cam, this.land.thin);
    if (this.land.info.night) this.dark(dt);
  }

  private rocketAt = 1.5;

  /** By night: the light of the headlamps on the road, and fireworks over the city. */
  private dark(dt: number): void {
    const { fx } = this;
    for (const b of this.bodies) {
      if (b.far > 38 || !b.car.on || b.h > 0.5) continue;
      const lie = (z: number, w: number, l: number, c: V3, alpha: number) => fx.quad(GLOW, add(add(b.p, b.T, z), b.N, 0.035), [b.R[0] * w, b.R[1] * w, b.R[2] * w], [b.T[0] * l, b.T[1] * l, b.T[2] * l], c, alpha, 0, 1);
      lie(1.95, 0.72, 1.5, [1, 0.92, 0.72], 0.24);
      lie(-0.9, 0.55, 0.5, [1, 0.08, 0.05], 0.26);
    }
    this.rocketAt -= dt;
    if (this.rocketAt > 0 || calm() || this.land.info.space) return;
    this.rocketAt = 0.7 + Math.random() * 1.9;
    this.firework();
  }

  private firework(): void {
    const { fx, cam } = this;
    const a = Math.atan2(fx.away[0], fx.away[2]) + rnd(0.62);
    const far = 52 + Math.random() * 26;
    const p: V3 = [cam.eye[0] + Math.sin(a) * far, 24 + Math.random() * 13, cam.eye[2] + Math.cos(a) * far];
    const c = [c3('#FF4FA8'), c3('#4FD8FF'), c3('#FFD257'), c3('#8DFF7A'), c3('#B07BFF')][Math.floor(Math.random() * 5)];
    const n = lite() ? 24 : 54;
    const v = 7.5 + Math.random() * 4;
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const f = i * 2.39996;
      const q = v * (0.9 + Math.random() * 0.2);
      fx.bit(SPARK, p, [Math.cos(f) * r * q, y * q + 1.4, Math.sin(f) * r * q], { g: 3.4, drag: 0.9, life: 1.5 + Math.random() * 0.7, a: 0.26, b: 0.05, long: 0.10, c: i % 4 ? c : [1, 1, 1], alpha: 1, hold: 0.5, add: 1 });
    }
    fx.bit(GLOW, p, [0, 0, 0], { life: 0.5, a: 5, b: 9, c, alpha: 0.55, add: 1, q: 1 });
  }

  // ---- a kart ---------------------------------------------------------------------------------------------------------------

  private place(b: Body, dt: number, race: Race, now: number): void {
    const { road } = this.land;
    const k = b.kart;
    const a = this.alpha;
    b.s = road.wrap(b.s0 + road.gap(b.s0, k.s) * a);
    b.u = mix(b.u0, k.u, a);
    b.h = mix(b.h0, k.h, a);
    const psi = b.psi0 + turn(k.psi - b.psi0) * a;
    const skew = mix(b.skew0, k.skew, a);
    const w = road.at(b.s, b.w);
    const still = calm();
    // how it rests on its wheels: the slope of the ground first, then its springs (kart-ride.ts)
    // (the rules go on in steps of their own: what pushes it is the mean of the last tenth of a second)
    if (dt > 0) b.pull += (clamp((k.v - b.v0) / dt, -30, 30) - b.pull) * (1 - Math.exp(-dt * 13));
    const { pull } = b;
    b.v0 = k.v;
    const speed = clamp(k.v / 12, 0, 1.4);
    const [, slope] = k.air ? [0, 0] : road.ramp(b.s, b.u);
    const dive = k.air ? clamp(-Math.atan2(k.vh, Math.max(5, k.v)) * 0.75, -0.42, 0.5) : -Math.atan(slope);
    const base = b.nod.to(dive, Math.min(dt, 0.03));
    const m = this.fleet.models.get(k.car);
    const [sq0, cq0] = [Math.sin(psi + skew), Math.cos(psi + skew)];
    const flat = road.ramp(b.s, b.u)[0];
    const kerbs = Math.floor(b.s / road.ds) % road.n;
    let right = 0;
    if (b.T0 && dt > 0.001) right = clamp(((b.T[0] - b.T0[0]) * b.R[0] + (b.T[1] - b.T0[1]) * b.R[1] + (b.T[2] - b.T0[2]) * b.R[2]) / dt, -2.4, 2.4) * k.v;
    b.T0 = [b.T[0], b.T[1], b.T[2]];
    if (k.spin > 0) right *= 0.25;
    b.pushed += (right - b.pushed) * (1 - Math.exp(-dt * 11));
    const ride = b.ride4;
    ride.kick(b.bob.v * 0.5, b.roll.v * 0.6);
    b.bob.v = b.roll.v = 0;
    if (dt > 0 && m) ride.step(dt, CAR, {
      wheels: m.wheels, air: k.air, right: clamp(b.pushed, -15, 15), ahead: pull, idle: k.v < 0.6 && !k.air && race.t < 1 ? 1 : 0, time: now, much: still ? 0.25 : 1, steer: b.car.steer, sway: SWAY[k.car],
      ground: (x, z) => {
        const [s1, u1] = [b.s + z * cq0 + x * sq0, b.u + z * sq0 - x * cq0];
        const rough = Math.abs(u1) > w.hw + 0.05 && k.h - flat < 0.3;
        const kerb = clamp((Math.abs(u1) - w.hw + 0.38) / 0.3, 0, 1) * Math.min(1, 2 * (road.row[kerbs * ROW + (u1 < 0 ? 9 : 10)] ?? 0));
        return road.ramp(road.wrap(s1), u1)[0] - flat + z * Math.tan(base) + (k.ride > 0 ? 0 : bumps(s1, u1, rough, rough ? 0 : kerb) * (rough ? this.wild : 1) * clamp(k.v / 5, 0.15, 1));
      },
    });
    const roll = ride.shown[1] - (still ? 0 : clamp(skew * 0.075 * speed, -0.06, 0.06));
    const nod = base + ride.shown[2];
    const bob = ride.shown[0];
    const sq = clamp(1 + 0.55 * (b.squash.to(1, Math.min(dt, 0.03)) - 1), 0.8, 1.16);
    // round itself: a hit (twice around), a trick
    let round = 0;
    if (k.spin > 0) {
      const t = 1 - k.spin / k.spinT;
      round = (1 - (1 - t) ** 2.2) * Math.PI * 4;
    }
    b.round = round;
    if (k.air && k.trick === 1 && k.tricks > 0) b.flip = Math.min(1, b.flip + dt / 0.55);
    else if (b.flip > 0) b.flip = b.flip > 0.5 && b.flip < 1 ? Math.min(1, b.flip + dt / 0.2) : 0;
    if (b.flip >= 1 && !k.air) b.flip = 0;
    const trick = b.flip > 0 && b.flip < 1 ? b.flip * b.flip * (3 - 2 * b.flip) * Math.PI * 2 : 0;
    b.ride += ((k.ride > 0 ? 1 : 0) - b.ride) * (1 - Math.exp(-dt * 9));
    b.shell += ((k.bubble > 0 ? 1 : 0) - b.shell) * (1 - Math.exp(-dt * (k.bubble > 0 ? 9 : 26)));
    // directions: the road, turned by where it points
    const y = psi + skew + round + trick;
    const [sy, cy] = [Math.sin(y), Math.cos(y)];
    const lift = b.h + 0.30 * b.ride + (k.spin > 0 && !k.air ? 0.02 : 0);
    for (let q = 0; q < 3; q++) {
      b.T[q] = w.T[q] * cy + w.R[q] * sy;
      b.R[q] = w.R[q] * cy - w.T[q] * sy;
      b.N[q] = w.N[q];
      b.p[q] = w.p[q] + w.R[q] * b.u + w.N[q] * (lift + 0.012);
    }
    // rows of the whole turn: columns (left, up, ahead) x (roll, then nod)
    const [sr, cr, sn, cn] = [Math.sin(roll), Math.cos(roll), Math.sin(nod), Math.cos(nod)];
    const L = [cr, -sr, 0, sr * cn, cr * cn, -sn, sr * sn, cr * sn, cn];
    const M = b.car.turn as Float32Array;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) M[r * 3 + c] = -b.R[r] * L[c] + b.N[r] * L[3 + c] + b.T[r] * L[6 + c];
    const c = b.car;
    c.x = b.p[0] + b.N[0] * bob;
    c.y = b.p[1] + b.N[1] * bob;
    c.z = b.p[2] + b.N[2] * bob;
    // rolled flat by a snowball, and it puffs up again with a wobble
    b.flat += ((k.flat > 0 ? 1 : 0) - b.flat) * (1 - Math.exp(-dt * (k.flat > 0 ? 18 : 7)));
    c.squash = sq * (1 - 0.46 * b.flat);
    c.spin += (k.v * dt) / CAR;
    c.fast = clamp((k.v - 5) / 7, 0, 1);
    c.steer = clamp(-k.steer * 0.42 + skew * 0.95, -0.62, 0.62);
    c.drop = ride.drop;
    c.load = ride.load;
    c.upright = -0.8 * roll;
    c.helm = clamp(ride.helm, -0.8, 0.8);
    // a slide: the front wheels look the other way
    if (k.slide) c.steer = clamp(c.steer, -0.6, 0.6);
    const sun = this.land.sunOn(b.s, b.u, w.hw);
    b.sun += (sun - b.sun) * (1 - Math.exp(-dt * 14));
    c.sun = b.sun;
    c.open = 0.82 + 0.18 * b.sun;
    c.brake = pull < -4 ? 2.6 : 0.9;
    // struck: it flickers for as long as nothing can hit it
    const g = c.ghost;
    if (k.ride > 0) [g[0], g[1], g[2], g[3]] = [1, 0.7, 0.15, 0.16 + 0.10 * Math.sin(now * 14)];
    else if (k.rain > 0) [g[0], g[1], g[2], g[3]] = [0.10, 0.14, 0.30, 0.45];
    else g[3] = 0;
    this.seat(b, dt, M, bob, sq);
  }

  /** The toy sits in it. */
  private seat(b: Body, dt: number, M: Float32Array, bob: number, sq: number): void {
    const { toy, kart: k } = b;
    if (!toy) return;
    const m = this.fleet.models.get(k.car);
    const [high, back] = m ? seatOf(k.toy, m) : [0.25, 0];
    const at = (r: number) => (M[r * 3 + 1] * high * sq + M[r * 3 + 2] * back) * CAR;
    toy.x = b.p[0] + b.N[0] * bob + at(0);
    toy.y = b.p[1] + b.N[1] * bob + at(1);
    toy.z = b.p[2] + b.N[2] * bob + at(2);
    // its turn around the upright axis (the lamps stay where they are), then the rest: slope, lean
    const yaw = Math.atan2(M[2], M[8]);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const T = b.tilt;
    for (let r = 0; r < 3; r++) {
      const [x, y, z] = [M[r * 3], M[r * 3 + 1], M[r * 3 + 2]];
      T[r * 3] = x * c + z * s;
      T[r * 3 + 1] = y;
      T[r * 3 + 2] = z * c - x * s;
    }
    b.yaw = yaw - (TURNED[k.toy] ?? 0) * RAD;
    toy.shady = (1 - b.sun) * 0.85;
    const life = toy.life;
    const d = life.drive as { steer: number; push: number; wind: number; hands: number[] };
    if (m) grips(k.toy, m, b.car, d.hands);
    const e = 1 - Math.exp(-dt * 12);
    // it feels the car: curves, bumps, brakes, in its own directions
    const now: V3 = [toy.x, toy.y, toy.z];
    if (b.seatP && dt > 0.001) {
      const v = [0, 1, 2].map((i) => (now[i] - (b.seatP as V3)[i]) / dt) as V3;
      const a = [0, 1, 2].map((i) => v[i] - b.seatV[i]) as V3;
      if (Math.hypot(...a) < 9) {
        const f = [0, 1, 2].map((i) => ((M[i] * a[0] + M[3 + i] * a[1] + M[6 + i] * a[2]) / toy.scale) * FEEL[i]);
        life.shove(f[0], f[1], f[2]);
      }
      b.seatV = v;
    }
    b.seatP = now;
    d.wind += (clamp(k.v / 14, 0, 1.25) - d.wind) * (1 - Math.exp(-dt * 4));
    d.steer += (clamp(-k.steer - k.slide * 0.25, -1, 1) - d.steer) * e;
    d.push += ((k.push > 0 || k.ride > 0 ? 1 : 0) - d.push) * e;
    // now and then it looks about; it never falls asleep
    b.look -= dt;
    if (b.look < 0) {
      b.look = 1.2 + Math.random() * 3;
      const o = this.bodies.find((q) => q !== b && Math.abs(this.land.road.gap(b.s, q.s)) < 2.2);
      life.look(o ? clamp((b.u - o.u) * 1.2, -1.3, 1.3) : rnd(0.5), 0.05, o ? 0.9 : 0.4);
    }
  }

  /** Right before the picture: the drivers' own movements are worked out, now they turn with their cars. */
  dress(): void {
    if (this.mode === 'podium') {
      for (const [i, b] of this.best.entries()) if (b.toy) b.toy.pose.yaw += this.standAt[i] ?? 0;
      return;
    }
    for (const b of this.bodies) if (b.toy) b.toy.pose.yaw += b.yaw;
    if (this.phantom?.toy) this.phantom.toy.pose.yaw += this.phantom.yaw;
  }

  // ---- the end of a cup -----------------------------------------------------------------------------------------------------

  private best: Body[] = [];
  /** Its own light: it always comes from the side of the camera. */
  private spot: Air | null = null;
  private standAt: number[] = [];
  private shotAt = 0;

  /** The three best on their steps, the others in front of them. `order`: numbers of the karts, from the first to the last. */
  async podium(order: readonly number[]): Promise<void> {
    await Promise.all([this.fleet.load('i_podium'), this.fleet.load('i_cup')]);
    this.best = order.map((i) => this.bodies.find((b) => b.kart.i === i)).filter((b): b is Body => !!b);
    this.look('podium');
    this.fx.clear();
    this.shotAt = 0.5;
    this.lamps = 0;
    this.rush = 0;
    this.shake = 0;
    for (const [i, b] of this.best.entries()) {
      b.car.on = false;
      const { toy } = b;
      if (!toy) continue;
      toy.life.drive = null;
      toy.tilt = undefined;
      toy.hidden = false;
      toy.level = i < 3 ? 0 : 1;
      if (i < 3) toy.life.dance(112);
      else toy.life.hop(0.3);
    }
  }

  private ceremony(dt: number, now: number): void {
    const { land, show, fx, cam } = this;
    const { road, info } = land;
    // where it stands: along the road, beside its middle, and which way it looks (0: ahead, 90: to the right)
    const [ds, side_, deg] = info.podium ?? [7.5, 0, 0];
    const w = road.at(info.start + ds, this.w);
    const ahead: V3 = unit([w.T[0], 0, w.T[2]]);
    const [sa, ca] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
    const flat: V3 = [ahead[0] * ca - ahead[2] * sa, 0, ahead[2] * ca + ahead[0] * sa];
    const right: V3 = [-flat[2], 0, flat[0]]; // the camera looks the other way, so its left is this side
    const foot = add(w.p, w.R, side_);
    const at = (x: number, y: number, z: number): V3 => [foot[0] - right[0] * x + flat[0] * z, foot[1] + y, foot[2] - right[2] * x + flat[2] * z];
    const front = Math.atan2(flat[0], flat[2]);
    const tall = show.width / Math.max(1, show.height) < 0.8;
    const size = 1.55;
    const T: CarShown[] = [carShown('i_podium', size, { x: foot[0], y: foot[1] + 0.02, z: foot[2], yaw: front, level: 0 })];
    const tops: [number, number][] = [[0, 0.02], [-0.68, -0.3], [0.68, -0.5]];
    this.standAt = [];
    this.best.forEach((b, i) => {
      const { toy } = b;
      if (!toy) return;
      const S = i < 3 ? 0.62 : 0.42;
      const p = i < 3 ? at(tops[i][0] * size, (tops[i][1] + 1.02) * size, 0) : at((i - 5) * (tall ? 0.72 : 1.0), 0, 2.45 + 0.28 * Math.abs(i - 5));
      toy.scale = S;
      toy.x = p[0];
      toy.y = p[1];
      toy.z = p[2];
      // the best look at the camera, the others at the best
      this.standAt[i] = i < 3 ? front - (i === 1 ? -0.2 : i === 2 ? 0.2 : 0) : front + Math.PI + (i - 5) * 0.2;
      if (i >= 3 && Math.random() < dt * 0.8) toy.life.hop(0.22 + Math.random() * 0.2);
    });
    const q = at(tall ? 0 : 2.25, 0, 1.0);
    T.push(carShown('i_cup', tall ? 0.42 : 0.6, { x: q[0], y: q[1] + 0.02, z: q[2], yaw: front + now * 0.8, level: 0, ghost: [1, 0.7, 0.2, 0.1] }));
    this.things = T;
    this.spot = { ...land.air, sunTo: unit([flat[0] * 0.75 + right[0] * 0.45, 0.8, flat[2] * 0.75 + right[2] * 0.45]) };
    // paper from both sides, and a shine behind the winner
    this.shotAt -= dt;
    if (this.shotAt <= 0 && !calm()) {
      this.shotAt = 0.75;
      for (const side of [-1, 1]) {
        const p = at(side * 2.6, 0.5, 0.6);
        for (let i = 0; i < 26; i++) fx.bit(PAPER, p, [right[0] * side * (0.8 + Math.random() * 2) + rnd(0.6), 4.6 + Math.random() * 2.4, right[2] * side * (0.8 + Math.random() * 2) + rnd(0.6)], { g: 3.6, drag: 0.9, life: 3 + Math.random(), a: 0.055, b: 0.055, c: PAPERS[i % 6], alpha: 1, hold: 0.86, spin: rnd(12) });
      }
    }
    const star = at(0, 2.35, -0.75);
    fx.face(SHINE, star, 2.7 + 0.1 * Math.sin(now * 2), [1, 0.86, 0.4], 0.26, now * 0.25, 1);
    // the camera comes nearer and swings a little
    const e = 1 - Math.exp(-this.since * 1.1);
    const swing = calm() ? 0 : 0.2 * Math.sin(this.since * 0.4);
    const far = mix(9.4, tall ? 6.9 : 5.6, e);
    this.pulled += ((this.apart ? 1 : 0) - this.pulled) * (1 - Math.exp(-dt * 3));
    cam.eye = at(Math.sin(swing) * far, mix(3.4, 2.05, e), Math.cos(swing) * far);
    cam.look = at(0, tall ? 1.36 : 1.15, 0);
    cam.focal = tall ? 0.92 : 1.02;
    cam.up = [0, 1, 0];
    this.axes();
    land.aim(cam, show.width / Math.max(1, show.height));
    land.shadeAt = [foot[0], foot[1], foot[2], 8];
    this.air.step(dt, now, cam, land.thin);
    this.near.length = 0;
    for (const b of this.best) this.near.push(b);
  }

  // ---- what lies and flies there --------------------------------------------------------------------------------------------

  private lay(dt: number, race: Race, now: number): void {
    const T: CarShown[] = [];
    const { land, fx } = this;
    const eye = this.cam.eye;
    const still = calm();
    race.coins.forEach((c, i) => {
      const q = this.coinAt[i];
      q.pop += ((c.gone > 0 ? 0 : 1) - q.pop) * (1 - Math.exp(-dt * (c.gone > 0 ? 30 : 7)));
      if (q.pop < 0.03) return;
      const d = dist(q.p, eye);
      if (d > 62 || !land.sees(q.p[0], q.p[1], q.p[2], 0.5)) return;
      const car = q.car;
      car.size = 0.33 * q.pop;
      car.yaw = q.yaw + (still ? 0 : now * 2.6);
      car.y = q.p[1] - car.size + (still ? 0 : 0.05 * Math.sin(now * 3 + i));
      car.level = d < 7 ? 1 : 2;
      T.push(car);
    });
    race.balloons.forEach((c, i) => {
      const q = this.ballAt[i];
      const want = c.gone > 0 ? 0 : 1;
      if (want === 0) q.grow = 0;
      else q.grow = Math.min(1, q.grow + dt * 2.6);
      if (q.grow <= 0) return;
      const g = q.grow < 1 ? 1 + 2.7 * (q.grow - 1) ** 3 + 1.7 * (q.grow - 1) ** 2 : 1; // it pops up
      const up = 0.42 + (still ? 0 : 0.07 * Math.sin(now * 1.7 + q.ph));
      const sway = still ? 0 : 0.06 * Math.sin(now * 1.3 + q.ph * 2);
      const p = add(add(q.w, q.N, up), q.R, sway);
      const d = dist(p, eye);
      if (d > 78 || !land.sees(p[0], p[1] + 0.6, p[2], 0.9)) return;
      const car = q.car;
      car.size = 0.62 * g;
      car.x = p[0];
      car.y = p[1];
      car.z = p[2];
      car.roll = sway * 1.4;
      car.level = d < 10 ? 1 : 2;
      T.push(car);
      if (d < 34) fx.quad(DARK, add(q.w, q.N, 0.03), [q.R[0] * 0.42, q.R[1] * 0.42, q.R[2] * 0.42], [q.N[1] * q.R[2] * 0.42, 0, -q.N[1] * q.R[0] * 0.42], [0.01, 0.02, 0.05], 0.34 * g);
    });
    // arrows on their way
    for (const [id, c] of this.shotCars) if (!race.shots.some((s) => s.id === id)) this.shotCars.delete(id), void c;
    for (const s of race.shots) this.shot(s, dt, now, T);
    for (const [id] of this.puddles) if (!race.puddles.some((s) => s.id === id)) this.puddles.delete(id);
    for (const q of race.puddles) {
      let car = this.puddles.get(q.id);
      const w = land.road.at(q.s, this.w);
      if (q.kind === 'paint') {
        if (land.sees(w.p[0], w.p[1], w.p[2], 4)) paintSpot(q, w, fx, now);
        continue;
      }
      if (!car) {
        car = carShown('i_honey', 0.86, { turn: new Float32Array([-w.R[0], w.N[0], w.T[0], -w.R[1], w.N[1], w.T[1], -w.R[2], w.N[2], w.T[2]]) });
        this.puddles.set(q.id, car);
      }
      const p = add(w.p, w.R, q.u);
      const g = Math.min(1, q.t * 5);
      Object.assign(car, { x: p[0], y: p[1], z: p[2], size: 0.86 * (0.4 + 0.6 * g), squash: 1 + 0.03 * Math.sin(now * 3), level: 1 });
      if (land.sees(p[0], p[1], p[2], 1)) T.push(car);
    }
    // what a kart carries with it
    for (const b of this.bodies) {
      const k = b.kart;
      const M = b.car.turn as Float32Array;
      const over = (h: number): V3 => add(b.p, b.N, h);
      if (b.ride > 0.03) {
        const g = b.ride;
        const p = add(add(b.w.p, b.w.R, b.u), b.w.N, b.h + 0.02);
        T.push(carShown('i_gold', 0.94 * g, { x: p[0], y: p[1] - 0.04, z: p[2], turn: M, level: b.far < 9 ? 1 : 2 }));
        fx.face(GLOW, over(0.25), 1.9 * g, GOLD, 0.36, 0, 1);
      }
      if (k.magnet > 0) {
        const p = over(1.22 + 0.05 * Math.sin(now * 5));
        // upright, so that one sees what it is
        const [sm, cm] = [Math.sin(1.05), Math.cos(1.05)];
        const Q = new Float32Array(9);
        for (let i = 0; i < 3; i++) [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]] = [M[i * 3], M[i * 3 + 1] * cm - M[i * 3 + 2] * sm, M[i * 3 + 1] * sm + M[i * 3 + 2] * cm];
        T.push(carShown('i_magnet', 0.36, { x: p[0], y: p[1] - 0.2, z: p[2], turn: Q, level: 1 }));
        const r = (now * 1.6 + k.i) % 1;
        fx.quad(RING, over(0.12), [b.R[0] * (0.6 + 2.6 * (1 - r)), b.R[1] * (0.6 + 2.6 * (1 - r)), b.R[2] * (0.6 + 2.6 * (1 - r))], [b.T[0] * (0.6 + 2.6 * (1 - r)), b.T[1] * (0.6 + 2.6 * (1 - r)), b.T[2] * (0.6 + 2.6 * (1 - r))], c3('#FF5A6E'), 0.5 * r, 0.1, 0.6);
      }
      if (k.rain > 0) {
        const p = over(1.42 + 0.04 * Math.sin(now * 3));
        T.push(carShown('i_cloud', 0.46, { x: p[0], y: p[1] - 0.42, z: p[2], turn: M, level: 1 }));
        for (let i = 0; i < 7; i++) {
          const f = (now * 2.6 + i * 0.37) % 1;
          const q = add(add(p, b.R, 0.36 * Math.sin(i * 2.4)), b.T, 0.28 * Math.cos(i * 3.1));
          fx.beam(RAIN, add(q, b.N, -0.1 - f * 1.1), add(q, b.N, -0.34 - f * 1.1), 0.014, c3('#BFE0FF'), 0.8, 0, 0.2);
        }
        if (Math.sin(now * 9 + k.i) > 0.93) fx.beam(BOLT, add(p, b.N, -0.1), over(0.5), 0.3, c3('#9CC8FF'), 0.9, now % 1, 1);
      }
      if (k.air && k.vh > 1.5 && k.airT < 0.7 && k.h > 0.6 && k.trick === 1 && b.flip > 0 && this.springs.has(k.i)) {
        const p = add(add(b.w.p, b.w.R, b.u), b.w.N, 0.02);
        T.push(carShown('i_spring', 0.42, { x: p[0], y: p[1], z: p[2], squash: 1.1, level: 1 }));
      }
      if (b.far < 30) dizzy(k, b.p, b.R, b.T, b.N, fx, now, dt);
      if (b.shell > 0.02) {
        const s = 1.18 * (0.9 + 0.1 * b.shell) * (1 + 0.02 * Math.sin(now * 6 + k.i));
        fx.face(BUBBLE, over(0.52), s, c3('#BFEBFF'), 0.9 * b.shell);
      }
    }
    this.things = T;
  }

  private readonly springs = new Set<number>();
  private readonly air: KartAir;
  /** What the wheels throw up beside the road. */
  private readonly dirt: V3[];
  /** How much the ground beside the road shakes a car here. */
  private readonly wild: number;

  private shot(s: Shot, dt: number, now: number, T: CarShown[]): void {
    const { road } = this.land;
    let car = this.shotCars.get(s.id);
    if (s.kind !== 'arrow' && s.kind !== 'straight') {
      if (!car) this.shotCars.set(s.id, (car = newCar(s.kind)));
      newShot(s, car, road.at(s.s, this.w), this.fx, now, dt, T);
      return;
    }
    if (!car) {
      car = carShown(s.kind === 'arrow' ? 'i_arrow' : 'i_blue', 0.52, { turn: new Float32Array(9) });
      this.shotCars.set(s.id, car);
    }
    const w = road.at(s.s, this.w);
    const p = add(add(w.p, w.R, s.u), w.N, 0.42 + 0.04 * Math.sin(now * 12 + s.id));
    const back = s.v < 0 ? -1 : 1;
    const a = s.kind === 'straight' ? now * 9 : 0.16 * Math.sin(now * 14 + s.id);
    const [sa, ca] = [Math.sin(a), Math.cos(a)];
    const M = car.turn as Float32Array;
    for (let r = 0; r < 3; r++) {
      const [x, y, z] = [-w.R[r] * back, w.N[r], w.T[r] * back];
      M[r * 3] = x * ca + y * sa;
      M[r * 3 + 1] = y * ca - x * sa;
      M[r * 3 + 2] = z;
    }
    // it turns about its middle, not its foot
    const up: V3 = [M[1], M[4], M[7]];
    Object.assign(car, { x: p[0] - up[0] * car.size, y: p[1] - up[1] * car.size, z: p[2] - up[2] * car.size, level: 1 });
    T.push(car);
    const col = s.kind === 'arrow' ? c3('#FF5A3C') : c3('#5AB4FF');
    const tail = add(p, w.T, -0.42 * back);
    const f = this.fx;
    f.beam(FLAME, tail, add(tail, w.T, (-0.55 - 0.12 * Math.sin(now * 40)) * back), 0.13, col, 0.95, (now * 3) % 1, 1);
    f.face(GLOW, p, 0.8, col, 0.4, 0, 1);
    if (Math.random() < dt * 40) f.bit(GLOW, add(tail, w.N, rnd(0.05)), [w.T[0] * s.v * 0.2, 0.2, w.T[2] * s.v * 0.2], { a: 0.16, b: 0.02, life: 0.4, c: col, alpha: 0.9, add: 1 });
  }

  // ---- dust, sparks, fire ---------------------------------------------------------------------------------------------------

  private trail(b: Body, dt: number, race: Race, now: number): void {
    const { fx } = this;
    const k = b.kart;
    if (b.far > 34) {
      b.rear = null;
      return;
    }
    const m = this.fleet.models.get(k.car);
    if (!m) return;
    const M = b.car.turn as Float32Array;
    const c = b.car;
    const at = (x: number, y: number, z: number): V3 => [0, 1, 2].map((r) => [c.x, c.y, c.z][r] + (M[r * 3] * x + M[r * 3 + 1] * (y + 1) * c.squash + M[r * 3 + 2] * z) * CAR) as V3;
    const back = m.wheels.find((w) => !w.steer) ?? m.wheels[0];
    const L = at(back.x, -1, back.z);
    const R = at(-back.x, -1, back.z);
    const slip = !k.air && k.v > 2 && (k.slide !== 0 || k.spin > 0 || (race.t > -0.1 && race.t < 0.55));
    const way: V3 = [b.w.T[0] * k.v, b.w.T[1] * k.v, b.w.T[2] * k.v];
    // the marks that tyres leave
    if (slip && !k.rough && b.far < 22) {
      const dark = k.slide ? 0.42 : 0.34;
      // edges of the two tracks: inner and outer, so that one piece begins where the last one ended
      const half = back.w * CAR * 0.62;
      const edges = [L, R].flatMap((p) => [-1, 1].map((q) => add(add(p, b.w.R, q * half), b.w.N, 0.008)));
      if (!b.rear) {
        b.rear = edges;
        b.mark = 0;
      } else if (dist(b.rear[0], edges[0]) > 0.22) {
        fx.tyre(b.rear[0], b.rear[1], edges[0], edges[1], dark, b.mark, this.show.clock);
        fx.tyre(b.rear[2], b.rear[3], edges[2], edges[3], dark, b.mark, this.show.clock);
        b.rear = edges;
        b.mark = dark;
      }
    } else b.rear = null;
    // fire from the pipes
    const hot = k.push > 0 || k.ride > 0;
    if (hot || (race.t < 0 && race.t > -4 && k.v < 0.6 && b.ride4.revs > 0.62)) {
      const s = hot ? 0.75 + 0.35 * Math.min(1, k.push * 2) : 0.4;
      const col = k.push > 0 && k.pushK > 1.36 ? BLUEFIRE : FIRE;
      for (const f of m.fire) {
        const p = at(f[0], f[1], f[2]);
        const q = at(f[0], f[1] + 0.05, f[2] - (0.95 + 0.25 * Math.sin(now * 47 + f[0] * 9)) * s);
        fx.beam(FLAME, p, q, 0.15 * (0.75 + 0.3 * s), col, 1, (now * 2.3 + f[0]) % 1, 1);
        fx.face(GLOW, p, 0.42 * s, col, 0.55, 0, 1);
      }
    }
    b.next -= dt;
    if (b.next > 0) return;
    b.next = b.far < 12 ? 0.022 : 0.05;
    const grass = k.rough;
    const push = (p: V3, side: number): void => {
      if (k.slide && !k.air) {
        const h = HEAT[k.level];
        if (k.level > 0) {
          for (let i = 0; i < 2; i++) fx.bit(ARROW, add(p, b.N, 0.06), [way[0] * 0.55 + b.R[0] * (side * 1.6 + rnd(1.4)) - b.T[0] * 2 + rnd(0.8), 1.1 + Math.random() * 2.4, way[2] * 0.55 + b.R[2] * (side * 1.6 + rnd(1.4)) - b.T[2] * 2 + rnd(0.8)], { g: 9, life: 0.24 + Math.random() * 0.22, a: 0.052 + 0.01 * k.level, b: 0.03, long: 0.016, c: heat(k.level), alpha: 1, hold: 0.5, add: 0.12 });
          fx.bit(GLOW, add(p, b.N, 0.06), [way[0] * 0.9, 0, way[2] * 0.9], { life: 0.09, a: 0.30 + 0.05 * k.level, b: 0.2, c: h, alpha: 0.8, add: 1, q: 1 });
        }
        fx.bit(PUFF, add(p, b.N, 0.08), [way[0] * 0.30 + rnd(0.5), 0.5 + Math.random() * 0.5, way[2] * 0.30 + rnd(0.5)], { drag: 2.2, life: 0.55 + Math.random() * 0.3, a: 0.12, b: 0.50, c: SMOKE, alpha: 0.42, spin: rnd(2) });
      } else if (grass && k.v > 2.5 && !k.air) {
        fx.bit(PUFF, add(p, b.N, 0.06), [way[0] * 0.35 + rnd(0.7), 0.8 + Math.random() * 0.9, way[2] * 0.35 + rnd(0.7)], { drag: 1.8, g: 0.6, life: 0.6 + Math.random() * 0.4, a: 0.16, b: 0.62, c: this.dirt[0], alpha: 0.62, spin: rnd(2) });
        if (Math.random() < 0.4) fx.bit(DROP, add(p, b.N, 0.05), [way[0] * 0.4 + rnd(1.2), 1.6 + Math.random() * 1.6, way[2] * 0.4 + rnd(1.2)], { g: 9, life: 0.5, a: 0.035, b: 0.03, c: this.dirt[Math.random() < 0.5 ? 1 : 2], alpha: 1, hold: 0.8 });
      } else if (race.t > -0.05 && race.t < 0.7 && k.v > 0.5) fx.bit(PUFF, add(p, b.N, 0.08), [way[0] * 0.1 + rnd(0.6) - b.T[0], 0.5 + Math.random() * 0.6, way[2] * 0.1 + rnd(0.6) - b.T[2]], { drag: 1.6, life: 0.8, a: 0.16, b: 0.8, c: SMOKE, alpha: 0.5, spin: rnd(2) });
    };
    push(L, -1);
    push(R, 1);
    if (hot) {
      const f = m.fire[Math.floor(Math.random() * m.fire.length)];
      if (f) fx.bit(GLOW, at(f[0], f[1], f[2] - 0.2), [way[0] * 0.45 + rnd(0.4), 0.3 + rnd(0.3), way[2] * 0.45 + rnd(0.4)], { life: 0.35, a: 0.13, b: 0.02, c: k.pushK > 1.36 ? BLUEFIRE : FIRE, alpha: 0.9, add: 1 });
    }
    // it waits with its engine running: a little smoke, more whenever its driver plays with the gas
    if (race.t < 0.1 && k.v < 0.8 && m.fire.length && b.far < 18 && Math.random() < 0.10 + 0.55 * b.ride4.revs) {
      const f = m.fire[Math.floor(Math.random() * m.fire.length)];
      const g = 0.5 + 1.1 * b.ride4.revs;
      fx.bit(PUFF, at(f[0], f[1], f[2] - 0.05), [-b.T[0] * g + rnd(0.15), 0.16 + Math.random() * 0.25, -b.T[2] * g + rnd(0.15)], { drag: 1.9, life: 0.7 + Math.random() * 0.4, a: 0.05, b: 0.30, c: SMOKE, alpha: 0.30, spin: rnd(2) });
    }
    if (k.ride > 0) fx.bit(STAR, add(add(b.p, b.R, rnd(0.9)), b.N, Math.random() * 0.8), [way[0] * 0.3, 0.6, way[2] * 0.3], { life: 0.5, a: 0.02, b: 0.24, c: GOLD, alpha: 1, add: 1, spin: 3 });
    if (k.tow > 0.25 && k === this.me.kart) {
      const r = Math.random() * 6.28;
      const p = add(add(add(b.p, b.R, 0.95 * Math.cos(r)), b.N, 0.55 + 0.75 * Math.sin(r)), b.T, 1.2);
      fx.bit(WIND, p, [-way[0] * 0.15, 0, -way[2] * 0.15], { life: 0.28, a: 0.014, b: 0.014, long: 0.28, c: [1, 1, 1], alpha: 0.5, add: 0.5 });
    }
    if (k.spin > 0 && Math.random() < 0.5) {
      const r = now * 7;
      fx.bit(STAR, add(add(add(b.p, b.R, 0.4 * Math.cos(r)), b.T, 0.4 * Math.sin(r)), b.N, 1.25), [way[0] * 0.8, 0.2, way[2] * 0.8], { life: 0.4, a: 0.14, b: 0.05, c: GOLD, alpha: 1, add: 0.8 });
    }
  }

  /** What has happened: sparks, rings, puffs. Shakes the camera when it was the player. */
  happened(e: KartEvent, race: Race): void {
    const { fx } = this;
    if (!('i' in e)) {
      if (e.k === 'shotdead') {
        const w = this.land.road.at(e.s, this.w);
        const p = add(add(w.p, w.R, e.u), w.N, 0.45);
        this.burst(p, [0, 0, 0], c3('#FF8A3C'), 10);
        fx.bit(RING, p, [0, 0, 0], { life: 0.3, a: 0.2, b: 1.3, c: [1, 0.8, 0.5], alpha: 0.9, add: 1, q: 0.3 });
      }
      return;
    }
    const b = this.bodies[e.i];
    const own = b === this.me;
    const life = b.toy?.life;
    const k = b.kart;
    const way: V3 = [b.w.T[0] * k.v, b.w.T[1] * k.v, b.w.T[2] * k.v];
    const over = (h: number): V3 => add(b.p, b.N, h);
    if (e.k === 'hop') {
      b.squash.v += 1.6;
      b.ride4.kick(0.45);
      life?.jolt(-16);
    } else if (e.k === 'level') {
      const c = HEAT[e.n];
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) fx.bit(ARROW, add(add(b.p, b.R, 0.4 * s), b.T, -0.4), [way[0] * 0.8 + rnd(3), 1 + Math.random() * 3, way[2] * 0.8 + rnd(3)], { g: 8, life: 0.42, a: 0.08, b: 0.045, long: 0.018, c: e.n > 2 ? heat(3) : c, alpha: 1, hold: 0.5, add: 0.15 });
      if (own) this.shake = Math.max(this.shake, 0.08);
    } else if (e.k === 'push') {
      b.nod.v -= 2.2;
      b.squash.v -= 1.6;
      life?.jolt(-24);
      if (e.from !== 'tow') life?.laugh();
      const c = e.from === 'slide' ? HEAT[e.n] : e.from === 'item' ? BLUEFIRE : GOLD;
      fx.bit(RING, add(over(0.3), b.T, -0.7), [way[0] * 0.55, 0, way[2] * 0.55], { life: 0.32, a: 0.2, b: 1.2, c, alpha: 0.9, add: 1, q: 0.25, turn: 0 });
      for (let i = 0; i < 12; i++) fx.bit(SPARK, add(over(0.25), b.T, -0.6), [way[0] * 0.5 + rnd(2.2) - b.T[0] * 3, 0.6 + rnd(1.6), way[2] * 0.5 + rnd(2.2) - b.T[2] * 3], { life: 0.3, a: 0.035, b: 0.01, long: 0.035, c, alpha: 1, hold: 0.3, add: 1 });
      if (own) this.shake = Math.max(this.shake, 0.14);
    } else if (e.k === 'jump') {
      life?.jolt(-34);
      b.ride4.kick(0.35, rnd(0.25), -0.3);
      if (race.karts[e.i].vh > 6) this.springs.add(e.i);
      else this.springs.delete(e.i);
    } else if (e.k === 'trick') {
      life?.laugh();
      for (let i = 0; i < 12; i++) fx.bit(STAR, over(0.5), [way[0] * 0.9 + rnd(2.4), rnd(2.4), way[2] * 0.9 + rnd(2.4)], { drag: 1.5, life: 0.55, a: 0.05, b: 0.2, c: PAPERS[i % 6], alpha: 1, add: 0.9, spin: 4 });
    } else if (e.k === 'land') {
      const h = clamp(e.hard / 9, 0.2, 1);
      b.squash.v -= 4.2 * h;
      b.ride4.land(0.95 * h);
      life?.jolt(30 * h);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283;
        fx.bit(PUFF, add(add(b.p, b.w.R, 0.5 * Math.cos(a)), b.w.T, 0.5 * Math.sin(a)), [way[0] * 0.45 + Math.cos(a) * 2.2 * h, 0.4, way[2] * 0.45 + Math.sin(a) * 2.2 * h], { drag: 3, life: 0.5, a: 0.12, b: 0.45, c: k.rough ? this.dirt[0] : SMOKE, alpha: 0.5 * h, spin: rnd(2) });
      }
      if (own) this.shake = Math.max(this.shake, 0.26 * h);
    } else if (e.k === 'wall') {
      const side = Math.sign(k.u);
      const p = add(over(0.35), b.w.R, side * 0.55);
      this.burst(p, way, c3('#FFD27A'), 12);
      b.roll.v += side * 2.4;
      life?.jolt(20, side * -14);
      life?.stagger(0.4);
      if (own) this.shake = Math.max(this.shake, clamp(e.hard / 16, 0.12, 0.4));
    } else if (e.k === 'bump') {
      const o = this.bodies[e.j];
      const p: V3 = [(b.p[0] + o.p[0]) / 2, (b.p[1] + o.p[1]) / 2 + 0.35, (b.p[2] + o.p[2]) / 2];
      this.burst(p, way, [1, 1, 1], 7);
      const s = Math.sign(o.u - b.u) || 1;
      b.roll.v -= s * 1.6;
      o.roll.v += s * 1.6;
      life?.jolt(12, -s * 10);
      o.toy?.life.jolt(12, s * 10);
      if (own || o === this.me) this.shake = Math.max(this.shake, 0.12);
    } else if (e.k === 'coin') {
      const p = this.coinAt[e.n]?.p;
      if (p && b.far < 24) {
        for (let i = 0; i < (own ? 7 : 3); i++) fx.bit(STAR, p, [way[0] * 0.75 + rnd(1.6), 1 + Math.random() * 1.8, way[2] * 0.75 + rnd(1.6)], { g: 2, life: 0.5, a: 0.20, b: 0.05, c: GOLD, alpha: 1, add: 0.9, spin: 5 });
        fx.bit(GLOW, p, [way[0] * 0.8, 1, way[2] * 0.8], { life: 0.22, a: 0.6, b: 0.2, c: GOLD, alpha: 0.8, add: 1 });
      }
    } else if (e.k === 'lose') {
      for (let i = 0; i < e.n * 4; i++) fx.bit(STAR, over(0.5), [way[0] * 0.3 + rnd(3), 2 + Math.random() * 2.5, way[2] * 0.3 + rnd(3)], { g: 9, life: 0.8, a: 0.2, b: 0.12, c: GOLD, alpha: 1, hold: 0.7, add: 0.6, spin: 7 });
    } else if (e.k === 'pop') {
      const q = this.ballAt[e.n];
      if (q && b.far < 40) {
        const p = add(q.w, q.N, 1.0);
        const c = BALL_C[q.c];
        for (let i = 0; i < 9; i++) fx.bit(DROP, p, [way[0] * 0.35 + rnd(3), rnd(2.6) + 1, way[2] * 0.35 + rnd(3)], { g: 7, life: 0.45, a: 0.09, b: 0.03, c, alpha: 1, hold: 0.5 });
        for (let i = 0; i < 16; i++) fx.bit(PAPER, p, [way[0] * 0.55 + rnd(3), 1 + rnd(2.6), way[2] * 0.55 + rnd(3)], { g: 3.4, drag: 1.4, life: 1.1, a: 0.045, b: 0.045, c: PAPERS[i % 6], alpha: 1, hold: 0.8, spin: rnd(14) });
        fx.bit(RING, p, [way[0] * 0.2, 0, way[2] * 0.2], { life: 0.26, a: 0.3, b: 1.25, c: [1, 1, 1], alpha: 0.85, add: 0.7, q: 0.2 });
      }
      life?.jolt(-14);
    } else if (e.k === 'use') {
      life?.jolt(-18);
      if (e.item === 'cloud') for (let i = 0; i < 3; i++) fx.bit(RING, over(0.6 + i * 0.1), [0, 0, 0], { life: 0.6 + i * 0.12, a: 0.4, b: 6 + i * 2, c: c3('#9CC8FF'), alpha: 0.8, add: 1, q: 0.1 });
      if (e.item === 'gold' || e.item === 'bubble') fx.bit(SHINE, over(0.5), [way[0], 0, way[2]], { life: 0.6, a: 0.8, b: 3.2, c: e.item === 'gold' ? GOLD : c3('#BFEBFF'), alpha: 0.8, add: 1, spin: 2 });
    } else if (e.k === 'catch') {
      this.burst(over(0.6), way, BURST.boomer, 10);
    } else if (e.k === 'hit') {
      this.burst(over(0.5), way, BURST[e.how] ?? (e.how === 'honey' ? c3('#FFB12E') : c3('#FF8A3C')), 22);
      if (e.how === 'paint' || e.how === 'snow' || e.how === 'whirl' || e.how === 'boomer') newHit(e.how, over(0.45), way, fx);
      else if (e.how === 'honey') for (let i = 0; i < 16; i++) fx.bit(DROP, over(0.15), [way[0] * 0.4 + rnd(2.6), 1.6 + Math.random() * 2.6, way[2] * 0.4 + rnd(2.6)], { g: 9, life: 0.7, a: 0.09, b: 0.05, c: c3('#F6A01C'), alpha: 1, hold: 0.7 });
      else for (let i = 0; i < 10; i++) fx.bit(PUFF, over(0.4), [way[0] * 0.4 + rnd(2), 0.6 + rnd(1.4), way[2] * 0.4 + rnd(2)], { drag: 2.4, life: 0.7, a: 0.2, b: 0.85, c: c3('#DCE2EE'), alpha: 0.6, spin: rnd(2) });
      life?.stagger(e.how === 'paint' ? 0.6 : 1.1);
      life?.jolt(e.how === 'paint' ? 18 : 40, rnd(20));
      if (own) this.shake = Math.max(this.shake, 0.5);
    } else if (e.k === 'saved') {
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * 6.283;
        fx.bit(DROP, add(add(over(0.5), b.R, Math.cos(a)), b.N, Math.sin(a)), [way[0] * 0.8 + Math.cos(a) * 1.5, Math.sin(a) * 1.5 + 0.6, way[2] * 0.8 + rnd(1.2)], { g: 5, life: 0.5, a: 0.05, b: 0.02, c: c3('#CFF2FF'), alpha: 0.9 });
      }
      if (own) this.shake = Math.max(this.shake, 0.2);
    } else if (e.k === 'done') {
      life?.laugh();
      if (own) for (let i = 0; i < 90; i++) {
        const s = i % 2 ? 1 : -1;
        const p = add(add(add(b.w.p, b.w.R, s * 3.6), b.w.N, 0.4), b.w.T, 1 + rnd(1.5));
        fx.bit(PAPER, p, [-b.w.R[0] * s * (1 + Math.random() * 2.6) + b.w.T[0] * (3 + Math.random() * 8), 4.5 + Math.random() * 4.5, -b.w.R[2] * s * (1 + Math.random() * 2.6) + b.w.T[2] * (3 + Math.random() * 8)], { g: 4.2, drag: 1.0, life: 2.6 + Math.random(), a: 0.06, b: 0.06, c: PAPERS[i % 6], alpha: 1, hold: 0.85, spin: rnd(12) });
      }
    }
  }

  private burst(p: V3, way: V3, c: V3, n: number): void {
    const { fx } = this;
    for (let i = 0; i < n; i++) fx.bit(SPARK, p, [way[0] * 0.6 + rnd(4), 0.8 + rnd(3), way[2] * 0.6 + rnd(4)], { g: 8, life: 0.25 + Math.random() * 0.25, a: 0.04, b: 0.01, long: 0.03, c, alpha: 1, hold: 0.3, add: 1 });
    fx.bit(GLOW, p, [way[0] * 0.8, 0, way[2] * 0.8], { life: 0.16, a: 0.9, b: 0.3, c, alpha: 0.9, add: 1, q: 1 });
    fx.bit(STAR, p, [way[0] * 0.8, 0, way[2] * 0.8], { life: 0.2, a: 0.3, b: 0.9, c: [1, 1, 1], alpha: 0.9, add: 1, spin: 2 });
  }

  /** The five lamps over the start. */
  private signal(): void {
    const { fx, lamps } = this;
    if (lamps <= 0 || dist(this.gate[2], this.cam.eye) > 40) return;
    this.gate.forEach((p, i) => {
      if (lamps < 6 && i >= lamps) return;
      const c = lamps === 6 ? c3('#38FF6A') : c3('#FF3A28');
      fx.face(GLOW, p, 0.46, c, 1, 1, 1);
      fx.face(GLOW, p, 0.17, c, 1, 1, 1);
    });
  }

  // ---- the camera -----------------------------------------------------------------------------------------------------------

  /** The list of the results lies over the lower part: the camera steps back. */
  apart = false;
  /** How far it has done so, 0 to 1. */
  pulled = 0;

  look(mode: CameraMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.since = 0;
    if (mode === 'race' || mode === 'back') this.first = true;
    this.apart = false;
    this.pulled = 0;
  }

  private follow(dt: number, race: Race): void {
    const { road, info } = this.land;
    const { me, cam } = this;
    const { width, height } = this.show;
    const asp = width / Math.max(1, height);
    const tall = asp < 0.8;
    const k = me.kart;
    const fast = k.ride > 0 ? 1.35 : k.push > 0 ? 1 : 0;
    const still = calm();
    const put = (eye: V3, look: V3, focal: number, up: V3 = [0, 1, 0]) => {
      cam.eye = eye;
      cam.look = look;
      cam.focal = focal;
      cam.up = up;
    };
    if (this.mode === 'fly') {
      // the grid from the front, then the finest places of the circuit; every view glides on
      const each = 1.9;
      const tour = info.tour ?? [];
      const i = Math.min(tour.length, Math.floor(this.since / each));
      const t = Math.min(1.15, (this.since - i * each) / each);
      if (!i) {
        const eye: V3 = [0, 0, 0];
        const at: V3 = [0, 0, 0];
        road.place(info.start + 26 - t * 6.5, 3, 5.4 - t * 0.7, eye);
        road.place(info.start + 2, -1, 1.4, at);
        put(eye, at, tall ? 0.72 : 1.0);
      } else {
        const v = tour[i - 1];
        const e = t * (1.25 - 0.25 * t); // it slows down a little
        const g = glideOf(v);
        put([v[0] + g[0] * e, v[1] + g[1] * e, v[2] + g[2] * e], [v[3] + g[0] * e * 0.35, v[4], v[5] + g[2] * e * 0.35], tall ? 0.72 : 1.05);
      }
      this.rush = 0;
      this.axes();
      return;
    }
    if (this.mode === 'photo') {
      // from just over the line and a little to the side: both noses, and the line between
      const eye: V3 = [0, 0, 0];
      const at: V3 = [0, 0, 0];
      road.place(info.start + 4.6, this.photoU + (this.photoU > 0 ? -3 : 3), 1.9, eye);
      road.place(info.start, this.photoU, 0.45, at);
      put(eye, at, tall ? 0.8 : 1.25);
      this.rush = 0;
      this.axes();
      return;
    }
    if (this.mode === 'grid') {
      // round the kart of the player, from its face to its back
      const t = clamp(this.since / 2.3, 0, 1);
      const e = t * t * (3 - 2 * t);
      const a = mix(0.62, 2.75, e) * (k.u > 0 ? -1 : 1);
      const far = mix(tall ? 3.3 : 2.9, tall ? 3.5 : 3.4, e);
      const w = me.w;
      const d: V3 = [0, 1, 2].map((q) => w.T[q] * Math.cos(a) + w.R[q] * Math.sin(a)) as V3;
      const eye = add(add(me.p, d, far), w.N, mix(0.75, 1.5, e));
      put(eye, add(add(me.p, w.N, mix(0.5, 0.62, e)), w.T, 1.2 * e ** 5), tall ? mix(1.0, 0.74, e) : 1.15);
      this.rush = 0;
      this.axes();
      return;
    }
    if (this.mode === 'end') {
      // it drives on and looks back at the player, from the middle of the road
      const side = k.u > 0 ? -1 : 1;
      const a = side * (0.52 + 0.20 * Math.sin(this.since * 0.5));
      const w = me.w;
      const d: V3 = [0, 1, 2].map((q) => w.T[q] * Math.cos(a) + w.R[q] * Math.sin(a)) as V3;
      const now = this.since < 0.05;
      const e = now ? 1 : 1 - Math.exp(-dt * 4);
      this.pulled += ((this.apart ? 1 : 0) - this.pulled) * (now ? 1 : 1 - Math.exp(-dt * 3));
      const g = add(add(me.p, d, mix(tall ? 3.4 : 3.1, tall ? 4.3 : 3.5, this.pulled)), w.N, 1.05);
      // it rides along: only what is left of the way glides
      const go = k.v * dt;
      const eye = now ? g : add(cam.eye.map((v, q) => v + (g[q] - v) * e) as V3, w.T, go * (1 - e));
      put(eye, add(me.p, w.N, tall ? 0.42 : 0.45), tall ? 0.95 : 1.1);
      this.rush = 0;
      this.axes();
      return;
    }
    // behind the kart
    const w = me.w;
    const e = this.first ? 1 : 1 - Math.exp(-dt * 9);
    const g = this.first ? 1 : 1 - Math.exp(-dt * 6);
    const psi = me.psi0 + turn(k.psi - me.psi0) * this.alpha;
    this.cyaw += ((psi * 0.62 + me.kart.skew * 0.30) - this.cyaw) * (this.first ? 1 : 1 - Math.exp(-dt * 5));
    for (let q = 0; q < 3; q++) {
      this.cT[q] += (w.T[q] - this.cT[q]) * e;
      this.cN[q] += (w.N[q] - this.cN[q]) * (this.first ? 1 : 1 - Math.exp(-dt * 7));
      this.cp[q] = me.p[q];
    }
    const N = unit(this.cN);
    const T0 = unit(this.cT);
    const R0 = unit(cross(T0, N));
    const flip = this.mode === 'back' ? -1 : 1;
    const [sy, cy] = [Math.sin(this.cyaw), Math.cos(this.cyaw)];
    const T: V3 = [0, 1, 2].map((q) => (T0[q] * cy + R0[q] * sy) * flip) as V3;
    const speed = clamp(k.v / 14, 0, 1.6);
    this.cback += ((tall ? 3.35 : 3.05) + 0.35 * speed + 0.55 * fast - this.cback) * g;
    const wide = tall ? 0.70 : 0.98;
    this.cfocal += (wide * (1 - (still ? 0 : 0.05 * speed + 0.115 * fast)) - this.cfocal) * g;
    // calm: the camera takes a jump gently, a moment behind and not all the way up
    this.hi = this.first || !still ? me.h : this.hi + (me.h - this.hi) * (1 - Math.exp(-dt * 2.2));
    const h = still ? this.hi * 0.6 : me.h;
    // in the air the camera stays lower than the kart
    const air = still ? me.h - h * 0.65 : me.h * 0.35;
    const foot = add(this.cp, N, -air);
    // a ramp between the camera and the kart would hide it: the camera looks over it
    let over = 0;
    const high = (tall ? 1.62 : 1.34) + 0.06 * fast + h * 0.65;
    for (const d of [0.7, 1.6, 2.6, this.cback]) {
      const r = road.ramp(road.wrap(me.s - d * flip), me.u)[0];
      if (r > me.h + 0.05) over = Math.max(over, me.h + 0.25 + ((r - me.h - 0.05) * this.cback) / d - high);
    }
    this.over += (clamp(over, 0, 1.5) - this.over) * (this.first ? 1 : 1 - Math.exp(-dt * 9));
    const eye = add(add(foot, T, -this.cback), N, (tall ? 1.62 : 1.34) + 0.06 * fast + this.over);
    this.first = false;
    // it looks along the road: a little into the bend that comes
    const ahead: V3 = [0, 0, 0];
    road.place(me.s + 7.5 * flip, me.u * 0.45, 0, ahead);
    const straight = add(foot, T, 7.5);
    const look: V3 = [0, 1, 2].map((q) => mix(straight[q], ahead[q], 0.42) + N[q] * (tall ? 0.30 : 0.42)) as V3;
    // shaking
    this.shake = Math.max(0, this.shake - dt * 1.5);
    if (this.shake > 0 && !still) {
      const q = this.shake * this.shake * 0.8;
      const c = this.clock;
      for (let i = 0; i < 3; i++) eye[i] += q * 0.5 * Math.sin(c * (61 + i * 13) + i * 2);
    }
    // never in the ground
    put(eye, look, this.cfocal, N);
    const want = still ? 0 : clamp((k.v / 14 - 0.95) * 0.8, 0, 0.35) + 0.55 * fast;
    this.rush += (want - this.rush) * (1 - Math.exp(-dt * 6));
    this.axes();
    if (!still && this.rush > 0.2 && race.t > 0 && Math.random() < dt * 60 * this.rush) {
      // lines of the wind beside the picture
      const a = Math.random() * 6.283;
      const r = 1.5 + Math.random() * 1.2;
      const p = add(add(add(eye, T, 5 + Math.random() * 4), R0, Math.cos(a) * r * (tall ? 0.75 : 1.5)), N, Math.sin(a) * r + 0.3);
      this.fx.bit(WIND, p, [T[0] * k.v * 0.15, 0, T[2] * k.v * 0.15], { life: 0.16, a: 0.010, b: 0.010, long: 0.5, c: [1, 1, 1], alpha: 0.42, add: 0.6 });
    }
  }

  /** Right, up and away of the camera, for the squares that look at it. */
  private axes(): void {
    const { cam, fx } = this;
    const f = unit([cam.look[0] - cam.eye[0], cam.look[1] - cam.eye[1], cam.look[2] - cam.eye[2]]);
    const r = unit(cross(f, cam.up ?? [0, 1, 0]));
    fx.away = f;
    fx.right = r;
    fx.up = cross(r, f);
  }

  /** Where a point is on the page (pixels), and how far away (below 0: behind). */
  onPage(p: V3): [number, number, number] {
    const { eye, focal } = this.cam;
    const d: V3 = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]];
    const dot = (a: V3) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const z = dot(this.fx.away);
    const { width: w, height: h } = this.show;
    return [w / 2 + (dot(this.fx.right) / z) * focal * h, h / 2 - (dot(this.fx.up) / z) * focal * h, z];
  }

  /** The chip has come back: cars and things go there again (the toys are the business of the stage). */
  renew(): void {
    this.fx.forget();
    this.land.air.around = null;
    this.looked = false;
    for (const k of [...this.bodies.map((b) => b.kart.car), ...(this.ghost ? [this.ghost.car] : []), ...THINGS]) void this.fleet.load(k);
  }

  free(): void {
    this.fx.free();
    const { air, gl } = this.land;
    if (air.around) gl.deleteTexture(air.around.tex);
    air.around = null;
    this.layGhost();
    for (const b of this.bodies) if (b.toy) this.away(b.toy);
    this.bodies = [];
    this.land.solid = this.land.light = () => {};
    this.land.cast = null;
  }
}
