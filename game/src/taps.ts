// 2.0.1: fair taps. Which arrow a touch means, decided from the distances between the
// finger and the arrows near it (pure logic, so it is tested on its own).
//
// - A touch right on an arrow is that arrow.
// - The head of an arrow (the drawn point) counts a little closer than its body, so a
//   touch near a head goes to that arrow.
// - Between a free arrow and a blocked one, the free one wins (a fat finger never costs a heart).
// - Between two blocked arrows that are about as close, nothing fires: both glow and the
//   player taps again. Never a mistake for a touch that could mean either.

export interface TapCandidate {
  id: number;
  /** Distance (cells) from the touch to the drawn body of the arrow. */
  body: number;
  /** Distance (cells) from the touch to the head of the arrow (the point and its base). */
  head: number;
  /** The arrow can leave now. */
  free: boolean;
}

export interface TapChoice {
  /** The arrow the touch means, or -1. */
  id: number;
  /** When the touch could mean two blocked arrows: the second one (both glow, nothing fires). */
  alt: number;
}

/** The head counts this much closer than it is. */
export const HEAD_BONUS = 0.2;
/** Closer than this to an arrow is a direct touch. */
export const DIRECT = 0.14;
/** A free arrow this much farther than the nearest blocked one still wins. */
export const FREE_SLACK = 0.45;
/** Two blocked arrows closer together than this are a doubt. */
export const DOUBT = 0.3;
/** 2.1: on cells smaller than this (px), a free arrow this close (px) to the finger wins even over a direct touch: a finger is not that precise. */
export const SMALL_CELL = 28;
export const NEAR_PX = 14;

export function chooseTap(cands: readonly TapCandidate[], radius: number, cell = 99): TapChoice {
  const list = cands
    .map((c) => ({ c, d: Math.min(c.body, c.head - HEAD_BONUS) }))
    .filter((x) => x.c.body <= radius || x.c.head <= radius)
    .sort((a, b) => a.d - b.d || a.c.id - b.c.id);
  if (!list.length) return { id: -1, alt: -1 };
  const first = list[0];
  if (cell < SMALL_CELL && !first.c.free) for (const x of list) if (x.c.free && x.d * cell <= NEAR_PX) return { id: x.c.id, alt: -1 };
  if (first.d <= DIRECT || first.c.free) return { id: first.c.id, alt: -1 };
  for (const x of list) if (x.c.free && x.d <= first.d + FREE_SLACK) return { id: x.c.id, alt: -1 };
  const second = list[1];
  if (second && second.d - first.d < DOUBT) return { id: first.c.id, alt: second.c.id };
  return { id: first.c.id, alt: -1 };
}
