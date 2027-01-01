// Seasonal events. Dates are the player's local calendar, every year.
//   18–26 December: Christmas. 27 December–1 January: New Year. From 2 January on: nothing seasonal.

/** Christmas (18–26 December) and New Year (to 1 January) of a month (0 to 11) and a day of it. */
const christmas = (m: number, day: number): boolean => m === 11 && day >= 18 && day <= 26;
const newYear = (m: number, day: number): boolean => (m === 11 && day >= 27) || (m === 0 && day === 1);

/** The winter event runs from 18 December to 1 January. */
export function winterEvent(d: Date = new Date()): boolean {
  return christmas(d.getMonth(), d.getDate()) || newYear(d.getMonth(), d.getDate());
}

/** The calendar day of a day index (days since 1 January 2026, see levels.ts). */
const dateOf = (dayIdx: number): Date => new Date(Date.UTC(2026, 0, 1 + dayIdx));

/** The same test for a daily challenge. */
export function winterDay(dayIdx: number): boolean {
  const d = dateOf(dayIdx);
  return christmas(d.getUTCMonth(), d.getUTCDate()) || newYear(d.getUTCMonth(), d.getUTCDate());
}

/** The daily challenges of New Year: the village with the fireworks, snowflake boards, no carol. */
export function partyDay(dayIdx: number): boolean {
  const d = dateOf(dayIdx);
  return newYear(d.getUTCMonth(), d.getUTCDate());
}

/**
 * The two toys of Christmas. From 1 to 26 December they are toys like the others; the rest of the year the game does not
 * bring them out by itself (a player who has them keeps them, and a link or a picture shows what it always showed).
 */
export function heldBack(key: string, d: Date = new Date()): boolean {
  return (key === 'santa' || key === 'tree') && !carolDays(d);
}

/** 1 to 26 December: the days of the two toys of Christmas and of the carols. */
const carolDays = (d: Date): boolean => d.getMonth() === 11 && d.getDate() <= 26;

/** What is played instead of a carol the rest of the year (Shchedryk, the song of Ukrainian phones, is a New Year carol too). */
const FOR_CAROL: Readonly<Record<string, string>> = { bells: 'susanna', halls: 'entertainer', tannenbaum: 'greensleeves', shchedryk: 'jacques' };

/**
 * The tune to play when `id` is asked for on a level, a picture or a toy: a carol only from 1 to 26 December, and Auld
 * Lang Syne, which is a New Year song in most of the world, never (the daily challenge of 31 December and 1 January and
 * the New Year card ask for it by name and do not come here).
 */
export function tuneInSeason(id: string, d: Date = new Date()): string {
  if (id === 'auld') return 'grace';
  return carolDays(d) ? id : FOR_CAROL[id] ?? id;
}

// 2.0.1 PROGRESS: daily challenges of winter days already won (winter trophy, Frost palette kept).
export function winterWins(done: Record<string, number>): number {
  let n = 0;
  for (const k of Object.keys(done)) if ((done[k] ?? 0) > 0 && trophyDay(Number(k))) n++;
  return n;
}

/** The days that count for the winter trophy: 18 December to 6 January, as until 4.0.2: nothing earned is lost. */
function trophyDay(dayIdx: number): boolean {
  const d = dateOf(dayIdx);
  return (d.getUTCMonth() === 11 && d.getUTCDate() >= 18) || (d.getUTCMonth() === 0 && d.getUTCDate() <= 6);
}
