// 5.0: the year of daily boards. A month whose every board is won (or was saved by the shield) gets a seal and a
// small present, once. Nothing here touches the page (test/year.test.ts).

import { dayIndex } from './levels';
import type { Save } from './store';

type Daily = Save['daily'];

/** Hints for a full month. */
export const MONTH_GIFT = 3;

/** A month by one number: year * 12 + month (0 = January). */
export const monthKey = (year: number, month: number): number => year * 12 + month;
/** The first month with daily boards: January 2026 (day 0). */
export const FIRST_MONTH = monthKey(2026, 0);

export function monthOf(key: number): { year: number; month: number; first: number; days: number } {
  const year = Math.floor(key / 12);
  const month = key - year * 12;
  const first = dayIndex(year, month + 1, 1);
  return { year, month, first, days: dayIndex(year, month + 2, 1) - first };
}

export const wonDay = (d: Daily, day: number): boolean => (d.done[String(day)] ?? 0) > 0;

export function monthFull(d: Daily, key: number): boolean {
  const m = monthOf(key);
  for (let i = m.first; i < m.first + m.days; i++) if (!wonDay(d, i) && !d.kept.includes(i)) return false;
  return true;
}

/** The months that are full and were not celebrated yet (up to `now`); they are written down as celebrated. */
export function claimMonths(d: Daily, now: number): number[] {
  const fresh: number[] = [];
  for (let key = FIRST_MONTH; key <= now; key++) if (!d.months?.includes(key) && monthFull(d, key)) fresh.push(key);
  if (fresh.length) d.months = [...(d.months ?? []), ...fresh];
  return fresh;
}
