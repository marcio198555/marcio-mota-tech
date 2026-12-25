// 2.0.1: fair taps. Which arrow a touch means, decided from the distances between the
// finger and the arrows near it (pure logic, so it is tested on its own).
//
// 3.0: a finger is not a needle. What a touch can mean, in this order:
// - Nothing near it: nothing happens.
// - A free arrow is the nearest: that one (between two free arrows, the nearest).
// - A blocked arrow is the nearest, but a free one is within NEAR_PX of the finger: the free one.
//   A finger that aims at a free arrow and lands on its neighbour never costs a heart.
// - Where arrows stand closer together than a fingertip, and a free one is only a little farther than that:
//   unclear. Both glow and nothing is lost; a second touch on the same arrow means it.
// - Two blocked arrows that are about as close: unclear too, always for free.
// - Else the nearest.
// The head of an arrow (the drawn point) counts a little closer than its body.

export interface TapCandidate {
  id: number;
  /** Distance (cells) from the touch to the drawn body of the arrow. */
  body: number;
  /** Distance (cells) from the touch to the head of the arrow (the point and its base). */
  head: number;
  /** The arrow can leave now. */
  free: boolean;
  /** 3.0: a mystery arrow: it does not leave, but a touch on it costs nothing. */
  harmless?: boolean;
}

export interface TapChoice {
  /** The arrow the touch means, or -1. */
  id: number;
  /** When the touch is unclear: the second arrow it could mean (both glow, nothing fires). */
  alt: number;
  /** 3.0: unclear only once: a second touch on the same arrow means it. */
  ask?: boolean;
}

/** The head counts this much closer than it is. */
export const HEAD_BONUS = 0.2;
/** Closer than this to an arrow is a direct touch. */
export const DIRECT = 0.14;
/** On big cells a free arrow this much farther (cells) than the nearest blocked one still wins. */
export const FREE_SLACK = 0.45;
/** Two blocked arrows closer together than this are a doubt. */
export const DOUBT = 0.3;
/** 3.0: a free arrow this close to the finger (CSS px, about 3.5 mm) wins over a blocked one that is nearer. */
export const NEAR_PX = 22;
/** 3.0: on cells smaller than SMALL_CELL (px), a free arrow this close makes the touch unclear. */
export const UNSURE_PX = 31;
export const SMALL_CELL = 28;

/** `cands`: the arrows around the touch, `radius`: how far (cells) a touch reaches, `cell`: size of a cell (px). */
export function chooseTap(cands: readonly TapCandidate[], radius: number, cell = 99): TapChoice {
  const all = cands.map((c) => ({ c, d: Math.min(c.body, c.head - HEAD_BONUS) })).sort((a, b) => a.d - b.d || a.c.id - b.c.id);
  const list = all.filter((x) => x.c.body <= radius || x.c.head <= radius);
  if (!list.length) return { id: -1, alt: -1 };
  const first = list[0];
  if (first.c.free) return { id: first.c.id, alt: -1 };
  const free = all.find((x) => x.c.free);
  if (free && free.d * cell <= NEAR_PX) return { id: free.c.id, alt: -1 };
  if (first.c.harmless) return { id: first.c.id, alt: -1 };
  if (first.d > DIRECT) for (const x of list) if ((x.c.free || x.c.harmless) && x.d <= first.d + FREE_SLACK) return { id: x.c.id, alt: -1 };
  if (free && cell < SMALL_CELL && free.d * cell <= UNSURE_PX) return { id: first.c.id, alt: free.c.id, ask: true };
  if (first.d <= DIRECT) return { id: first.c.id, alt: -1 };
  const second = list[1];
  if (second && second.d - first.d < DOUBT) return { id: first.c.id, alt: second.c.id };
  return { id: first.c.id, alt: -1 };
}
