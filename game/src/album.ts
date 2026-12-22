// 2.1: progress in the album of hidden pictures, worked out from the save (no screen code here).

import { PICTURE_COUNT, SETS, needLevel, setIds, unlockedCount } from './pictures';
import type { Save } from './store';

/** Hints given for a finished collection. */
export const SET_HINTS = 5;

export type PicState = 'done' | 'open' | 'locked';

/** Best stars of a picture, 0 when it is not painted yet. */
export function picStars(s: Save, id: number): number {
  return Math.max(0, Math.min(3, (s.pics ?? {})[String(id)] ?? 0));
}

export function picState(s: Save, id: number): PicState {
  return picStars(s, id) > 0 ? 'done' : s.level >= needLevel(id) ? 'open' : 'locked';
}

/** Pictures painted so far. */
export function painted(s: Save): number {
  let n = 0;
  const pics = s.pics ?? {};
  for (const k of Object.keys(pics)) if ((pics[k] ?? 0) > 0 && Number(k) >= 1 && Number(k) <= PICTURE_COUNT) n++;
  return n;
}

/** The first open picture that is not painted yet, or 0. */
export function waiting(s: Save): number {
  const open = unlockedCount(s.level);
  for (let id = 1; id <= open; id++) if (!picStars(s, id)) return id;
  return 0;
}

/** The next picture to paint, open or not (0: the album is full). */
export function upcoming(s: Save): number {
  for (let id = 1; id <= PICTURE_COUNT; id++) if (!picStars(s, id)) return id;
  return 0;
}

/** The picture that opens when the player goes from one level to the next, or 0. */
export function openedBetween(before: number, after: number): number {
  const id = unlockedCount(after);
  return id > unlockedCount(before) ? id : 0;
}

/** Painted pictures of a collection. */
export function setDone(s: Save, set: number): number {
  return setIds(set).filter((id) => picStars(s, id) > 0).length;
}

export function setsComplete(s: Save): number {
  return SETS.filter((_, i) => setDone(s, i) === setIds(i).length).length;
}
