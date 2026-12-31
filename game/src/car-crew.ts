// 5.0: a toy that drives, as its car sees it: a ball of its colour that is mirrored in the paint and keeps light from the seat; two racing
// gloves at the steering wheel for everybody who has no hands of his own, and for all the others the places where their hands hold it.

import { GRIP } from './cars3d';
import type { CarShown, Model } from './cars3d';
import { STRIDE, toyInfo } from './toy-data';
import type { ToyData } from './toy-data';
import type { V3 } from './toy3d';

/** Toys whose arms do not reach for the wheel, whatever their bones are called. */
const NO_HANDS = /^(ladybug)$/;
const known = new Map<string, Pick<CarShown, 'who' | 'gloves'>>();

/** Gloves in the colour of the toy, but never pale and never black: like leather that was dyed for it. */
function dyed(c: readonly number[]): V3 {
  const most = Math.max(...c, 0.02);
  const least = Math.min(...c);
  const pale = least / most;
  // a grey or white toy gets cream-white leather, a coloured one its own colour, fuller
  if (pale > 0.72) return [0.74, 0.70, 0.62];
  const k = Math.min(0.80, Math.max(0.34, most)) / most;
  return c.map((v) => Math.max(0.012, (v - 0.55 * least) * k)) as V3;
}

/** Can it hold the wheel with hands of its own? Both arms must be there to be moved, and no fur may be on them: it would be drawn out like rubber. */
export const handy = (toy: string): boolean => {
  const b = toyInfo(toy)?.bones ?? [];
  return !NO_HANDS.test(toy) && !toyInfo(toy)?.hd?.fur && ((b.includes('armL') && b.includes('armR')) || (b.includes('wingL') && b.includes('wingR')) || b.includes('arm0'));
};
const RAD = Math.PI / 180;
/** A unit of the car in units of the toy that sits in it (kart-show.ts: CAR / TOY). */
const UNIT = 1.5;

/** Where a toy sits in this car: whoever has a big head and a short neck gets a cushion, so that he looks over the edge and the windscreen. */
export function seatOf(toy: string, m: Model): [number, number] {
  const I = toyInfo(toy);
  const neck = I?.pivots[I.bones.indexOf('head')]?.[1] ?? -0.2;
  return [m.seat[0] + Math.min(0.14, Math.max(0, -0.2 - neck) / UNIT), m.seat[1]];
}

/** How far a toy sticks out in front, for so many heights from its foot to the top (only its body counts). */
const BANDS = 24;
const bellies = new Map<string, Float32Array>();

/** Looks at the shape of a toy that is loaded: its steering wheel has to stand clear of its belly. */
export function measure(d: ToyData): void {
  if (bellies.has(d.key)) return;
  const { info } = d;
  const out = new Float32Array(BANDS).fill(-1);
  const [u16, u8] = [new Uint16Array(d.vertices), new Uint8Array(d.vertices)];
  // a toy in one piece hangs on one bone, whatever its name is
  const whole = info.boxes[info.bones.indexOf('body')]?.length !== 6;
  const skip = info.bones.map((b) => /^(arm|wing|tail|bamboo|ear|eye|mouth|smile)/.test(b) || (!whole && /^(head|jaw)/.test(b)));
  const at = (i: number, k: number): number => info.lo[k] + (u16[(i * STRIDE) / 2 + k] / 65535) * info.size;
  for (let i = 0; i < info.v; i++) {
    const two = d.skin ? d.skin.at[i * 4 + 2] : 0; // (a sculpted figure: the bone that has the larger share of this point)
    if (skip[two >> 8 > 127 ? two & 255 : u8[i * STRIDE + 6] & 31] || Math.abs(at(i, 0)) > 0.34) continue;
    const k = Math.floor(((at(i, 1) + 1) / 2) * BANDS);
    if (k >= 0 && k < BANDS) out[k] = Math.max(out[k], at(i, 2));
  }
  bellies.set(d.key, out);
}

/** How much nearer the steering wheel comes to this driver on its column: short arms need it close, a big belly needs room. */
export function fit(toy: string, m: Model): number {
  const I = toyInfo(toy);
  const h = m.helm;
  if (!I || !h) return 0;
  const seat = seatOf(toy, m);
  const box = I.boxes[I.bones.indexOf('body')];
  const belly = bellies.get(toy);
  const deep = box?.length === 6 ? box[5] : I.hi[2];
  const [st, ct] = [Math.sin(h.tilt * RAD), Math.cos(h.tilt * RAD)];
  // the lower half of the rim is what comes near to it
  let room = 9;
  for (let i = 0; i <= 6; i++) {
    const s = -Math.sin((i * Math.PI) / 12) * h.r;
    const y = (h.at[1] + s * st - seat[0] + 1) * UNIT - 1;
    const z = (h.at[2] + s * ct - seat[1]) * UNIT;
    const k = Math.floor(((y + 1) / 2) * BANDS);
    room = Math.min(room, z - (belly ? Math.max(belly[k] ?? -1, belly[k + 1] ?? -1) : deep));
  }
  return Math.max(-0.08, Math.min(handy(toy) ? 0.1 : 0, (room - 0.07) / (st * UNIT)));
}

/** Where the hands hold the wheel, in the measures of the toy: its left hand (x, y, z), its right hand. */
export function grips(toy: string, m: Model, c: Pick<CarShown, 'helm' | 'reach'>, out: number[]): number[] {
  const h = m.helm;
  if (!h) return out;
  const seat = seatOf(toy, m);
  const [st, ct] = [Math.sin(h.tilt * RAD), Math.cos(h.tilt * RAD)];
  const near = c.reach ?? 0;
  for (const side of [-1, 1]) {
    const b = (c.helm ?? 0) + side * GRIP * RAD;
    const [s, q] = [Math.sin(b) * side * h.r, Math.cos(b) * side * h.r];
    const o = side < 0 ? 0 : 3;
    out[o] = (h.at[0] - q) * UNIT;
    out[o + 1] = (h.at[1] + s * st + near * ct - seat[0] + 1) * UNIT - 1;
    out[o + 2] = (h.at[2] + s * ct - near * st - seat[1]) * UNIT;
  }
  return out;
}

export function crew(toy: string): Pick<CarShown, 'who' | 'gloves'> {
  let q = known.get(toy);
  if (q) return q;
  const I = toyInfo(toy);
  const glow = (I?.glow ?? [0.6, 0.5, 0.4]) as V3;
  q = { who: [0.78, 0.40, glow.map((v) => v * 0.8) as V3], gloves: handy(toy) ? null : dyed(glow) };
  known.set(toy, q);
  return q;
}
