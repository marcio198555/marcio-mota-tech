// 5.0: a toy that drives, as its car sees it: a ball of its colour that is mirrored in the paint and keeps light from the seat; and two
// racing gloves at the steering wheel for everybody who has no hands of his own.

import type { CarShown } from './cars3d';
import { toyInfo } from './toy-data';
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

export function crew(toy: string): Pick<CarShown, 'who' | 'gloves'> {
  let q = known.get(toy);
  if (q) return q;
  const I = toyInfo(toy);
  const glow = (I?.glow ?? [0.6, 0.5, 0.4]) as V3;
  const hands = !!I?.bones.some((b) => /^(arm|wing)[LR]$/.test(b) || /^arm\d$/.test(b)) && !NO_HANDS.test(toy);
  q = { who: [0.78, 0.40, glow.map((v) => v * 0.8) as V3], gloves: hands ? null : dyed(glow) };
  known.set(toy, q);
  return q;
}
