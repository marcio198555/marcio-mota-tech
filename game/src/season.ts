// Seasonal events. Dates are the player's local calendar, every year.

/** The winter event runs from 18 December to 6 January. */
export function winterEvent(d: Date = new Date()): boolean {
  const m = d.getMonth();
  const day = d.getDate();
  return (m === 11 && day >= 18) || (m === 0 && day <= 6);
}

/** The same test for a daily challenge, from its day index (days since 1 January 2026, see levels.ts). */
export function winterDay(dayIdx: number): boolean {
  const d = new Date(Date.UTC(2026, 0, 1 + dayIdx));
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  return (m === 11 && day >= 18) || (m === 0 && day <= 6);
}

// 2.0.1 PROGRESS: daily challenges of winter days already won (winter trophy, Frost palette kept).
export function winterWins(done: Record<string, number>): number {
  let n = 0;
  for (const k of Object.keys(done)) if ((done[k] ?? 0) > 0 && winterDay(Number(k))) n++;
  return n;
}
