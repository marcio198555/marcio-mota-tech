// 2.0.1 PROGRESS: daily streak with a weekly shield and the repair of yesterday.
//
// - Shield: one per calendar week (Monday to Sunday). When exactly one day was
//   missed, the next win keeps the streak going and uses the shield of the week
//   of the missed day.
// - Repair: yesterday's board, won today, counts as if it had been won
//   yesterday. Only yesterday can be repaired.
// The rules only ever keep a streak longer than the 1.x rules did, so nobody
// loses a streak because of the update.

import type { Save } from './store';

type Daily = Save['daily'];

/** Calendar week of a day index (day 0 = Thursday 1 January 2026; weeks start on Monday). */
export function weekOf(day: number): number {
  return Math.floor((day + 3) / 7);
}

/** The shield of the week of `missed` can still be used. */
export function shieldReady(d: Daily, missed: number): boolean {
  return d.shield !== weekOf(missed);
}

const won = (d: Daily, day: number): boolean => (d.done[String(day)] ?? 0) > 0;

/** Records the first win of the board of `day`, counted for the streak (today's board, or yesterday's as a repair). */
function chain(d: Daily, day: number): void {
  const gap = day - d.last;
  if (gap <= 0) return;
  if (gap === 1) d.streak += 1;
  else if (gap === 2 && d.streak > 0 && shieldReady(d, day - 1)) {
    d.shield = weekOf(day - 1);
    d.kept.push(day - 1);
    d.streak += 1;
  } else {
    // Exactly one day missed and no shield: the old streak can still come back
    // today by repairing yesterday (see repair below).
    const back = gap === 2 || (gap === 3 && shieldReady(d, day - 2));
    d.lost = back && d.streak > 0 ? [d.streak, d.last] : [];
    d.streak = 1;
  }
  d.last = day;
  d.best = Math.max(d.best, d.streak);
}

/** The clock has come forward again to where the row stood before it was set back: the row is as it was. */
function returned(d: Daily, today: number): Daily {
  const w = d.was;
  return w && w[1] > d.last && today >= w[1] && today - w[1] <= 2 ? { ...d, streak: Math.max(w[0], d.streak), last: w[1] } : d;
}

/**
 * The first win of a daily board that counts for the streak: today's board
 * (`day === today`) or yesterday's (`day === today - 1`, a repair).
 * Returns 'repaired' when the win saved or gave back a streak.
 */
export function recordDaily(d: Daily, day: number, today: number): 'live' | 'repaired' | 'none' {
  // a win « in the future » (the phone's clock was ahead once): the streak goes on from today instead of standing still.
  // Where the row stood is remembered: the clock may only have been set back for a while (travel, a wrong clock).
  if (d.last > today) {
    if (!d.was || d.last > d.was[1] || d.was[1] > today + 400) d.was = [d.streak, d.last];
    d.last = today - 1;
  }
  Object.assign(d, returned(d, today));
  if (day === today) {
    chain(d, day);
    return 'live';
  }
  if (day !== today - 1) return 'none';
  d.fixed.push(day);
  if (d.last === today) {
    // Today was won first. Give back what the missed day took.
    const k = d.kept.indexOf(day);
    if (k >= 0) {
      d.kept.splice(k, 1);
      if (d.shield === weekOf(day)) d.shield = -1;
      return 'repaired';
    }
    const viaShield = d.lost.length === 2 && d.lost[1] === day - 2 && shieldReady(d, day - 1);
    if (d.lost.length === 2 && (d.lost[1] === day - 1 || viaShield)) {
      if (viaShield) {
        d.shield = weekOf(day - 1);
        d.kept.push(day - 1);
      }
      d.streak = d.lost[0] + 2;
      d.lost = [];
      d.best = Math.max(d.best, d.streak);
      return 'repaired';
    }
    return 'none';
  }
  const before = d.streak;
  const alive = d.last >= day - 2;
  chain(d, day);
  return alive && d.streak > before ? 'repaired' : 'none';
}

export type StreakState =
  /** Today is won. */
  | 'done'
  /** Yesterday won: play today to go on. */
  | 'ok'
  /** Yesterday missed, the shield of its week will cover it. */
  | 'shield'
  /** The streak needs yesterday's board, won today. */
  | 'repair'
  | 'none';

export interface StreakInfo {
  /** Days in a row shown to the player. */
  value: number;
  state: StreakState;
  /** What a repair would bring the streak to (state 'repair'). */
  repairTo: number;
  /** The shield of this week is still available. */
  shieldFree: boolean;
}

/** The streak as it stands today, and what the player can do about it. */
export function streakInfo(d: Daily, today: number): StreakInfo {
  d = returned(d, today);
  const shieldFree = d.shield !== weekOf(today);
  const yesterdayOpen = !won(d, today - 1);
  const out = (value: number, state: StreakState, repairTo = 0): StreakInfo => ({ value, state, repairTo, shieldFree });
  if (d.last > today) return out(d.streak, 'ok'); // the clock was ahead once (see recordDaily)
  if (d.last === today) {
    const l = d.lost;
    if (yesterdayOpen && l.length === 2 && (l[1] === today - 2 || (l[1] === today - 3 && shieldReady(d, today - 2))))
      return out(d.streak, 'repair', l[0] + 2);
    return out(d.streak, 'done');
  }
  if (d.streak <= 0) return out(0, 'none');
  if (d.last === today - 1) return out(d.streak, 'ok');
  if (d.last === today - 2) {
    if (shieldReady(d, today - 1)) return out(d.streak, 'shield');
    return out(d.streak, 'repair', d.streak + 1);
  }
  if (d.last === today - 3 && yesterdayOpen && shieldReady(d, today - 2)) return out(d.streak, 'repair', d.streak + 1);
  return out(0, 'none');
}

/** Yesterday's board can be played as a repair right now. */
export function canRepair(d: Daily, today: number): boolean {
  return streakInfo(d, today).state === 'repair';
}
