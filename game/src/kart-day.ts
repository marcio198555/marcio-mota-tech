// The race of the day: one circuit a day against the clock, the same for everybody, from the date alone (no server).
import { COURSES } from './kart-save';
import type { CourseId, KartDay } from './kart-save';
import type { Medal } from './kart-champ';

/** Everybody drives it in the same class, so that the times can be compared. */
export const DAY_CLASS = 1;

/** Twelve days, twelve circuits: a step of five comes by every one of them and never twice in a row. */
export const dayCourse = (day: number): CourseId => COURSES[(((day * 5) % COURSES.length) + COURSES.length) % COURSES.length] as CourseId;

/** What was done on `day`; a new page for another day. */
export const dayOf = (kept: KartDay | null, day: number): KartDay => (kept && kept.n === day ? kept : { n: day, best: 0, medal: 0 });

/**
 * A drive of the day `day` (the day it was started on: midnight may have passed meanwhile) is over. Returns what is kept
 * from now on, whether it is the best time of that day, and the medals that are new. A later day is never written over.
 */
export function settleDay(kept: KartDay | null, day: number, ms: number, medal: Medal | 0): { keep: KartDay | null; record: boolean; fresh: Medal[] } {
  if (kept && kept.n > day) return { keep: kept, record: false, fresh: [] };
  const d = { ...dayOf(kept, day) };
  const had = d.medal || 4;
  const fresh: Medal[] = [];
  if (medal && medal < had) {
    for (let m: number = medal; m < had && m <= 3; m++) fresh.push(m as Medal);
    d.medal = medal;
  }
  const record = !d.best || ms < d.best;
  if (record) d.best = ms;
  return { keep: d, record, fresh };
}
