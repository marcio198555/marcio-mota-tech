// 3.0: the way from one board to the next. Only rules here, no screen code, so that they are tested on their own.
//
// - Somebody who has never played starts on picture 1, the heart. Everybody else goes on where they were.
// - After an ordinary level its stars show for a moment and the next board comes by itself; the result waits in the
//   top bar. A dialog comes only for a real event (a picture, a chest, a trophy), and one dialog says everything.
// - A picture that opens is the next board of a player who has painted all the others. Nobody else is led to it.
// - Google's consent question and the ads come late, between two levels, never next to a picture.

import { grown } from './age'; // 5.0
import { openedBetween, painted, waiting } from './album';
import type { Save } from './store';

/** Saves made by 3.0 (Save.born). */
export const BORN_3 = 30;
/** The first board of all: a heart. */
export const HEART = 1;

/** The stars of a finished level stand in the middle for this long. */
export const STARS_MS = 1300; // 5.0: (was 950) the toy of the player jumps, too // 4.0.1: (was 600) the win is a moment of its own: stars and a word, then the next board (still within 1.5 s)
/** The result of a level stays in the top bar of the next board for this long. */
export const STRIP_MS = 3200; // 4.0.1 (second round): (was 5000) the name of the new level and its hearts are back sooner

/** Levels won before Google's consent question may come (only where the law asks for it); it gets ready one level earlier. */
export const CONSENT_AFTER_WINS = 6;
/** Levels won before the first full-screen ad, then at most one every ADS_EVERY wins and every ADS_GAP_MS. */
export const ADS_AFTER_WINS = 8;
export const ADS_EVERY = 3;
export const ADS_GAP_MS = 120000;

/**
 * This player has finished nothing yet. `fresh`: there was no save at all.
 * 4.0.2: he starts on level 1, a tiny board that is won in a few seconds, then level 2; the heart, the first hidden
 * picture, comes by itself after level 2 (comesNext). (From 3.0 to 4.0.1 the heart came first: fourteen arrows, and
 * the two tiny levels after it: big, then small. Two reviewers asked for the gentle way up.)
 */
export function brandNew(s: Save, fresh: boolean): boolean {
  return (fresh || s.born >= BORN_3) && s.level === 1 && !s.wins && !painted(s) && !Object.keys(s.daily.done).length;
}

/** The picture that comes by itself after a level that took the player from one level to the next, or 0. */
export function comesNext(s: Save, before: number, after: number): number {
  const id = waiting(s);
  if (!id || before === after) return 0;
  if (openedBetween(before, after) === id) return id;
  // A beginner who has not painted the heart yet: it comes after his second level (4.0.2: not after the first one any
  // more: two tiny boards first). If he leaves it (the house in the strip, the game closed), it comes again after his
  // next level, up to level 5, until he paints it or says « later » himself (4.0.2: it used to come once only, and a
  // player who left at that moment never met the pictures: found by a reviewer who played).
  return id === HEART && s.born > 0 && before >= 2 && before <= 5 && !s.seen.picLater ? id : 0;
}

/** An open picture to point at without leading there: one that has just opened, or the first time one waits. Or 0. */
export function pointsAt(s: Save, before: number, after: number): number {
  const id = waiting(s);
  if (!id || comesNext(s, before, after)) return 0;
  // 4.0.2: a beginner's heart is not pointed at after level 1: it comes by itself after level 2
  if (id === HEART && s.born > 0 && before < 2 && !s.seen.picAsk && !s.seen.picLater) return 0;
  return openedBetween(before, after) || !s.seen.picAsk ? id : 0;
}

/**
 * A new player is not stopped twice in a row: between two things that come by themselves (the heart, the style page, the
 * difficulty, the offer of the 3D, the year of birth, Google's question, the first advertisement) lie two boards or more.
 */
export const QUIET_BOARDS = 2;
export const mayInterrupt = (s: Save): boolean => wonAll(s) - (s.seen.askedAt ?? -QUIET_BOARDS) >= QUIET_BOARDS;
export const interrupted = (s: Save): void => {
  s.seen.askedAt = wonAll(s);
};

/** The consent question can be prepared, without showing anything. 5.0: only for somebody who has said that he is 13 or more (age.ts). */
export function adsMayWake(s: Save): boolean {
  return wonAll(s) >= CONSENT_AFTER_WINS - 1 && grown(s);
}

/** 4.0: the levels won in 3D count like the flat ones for the question and the ads between two boards. */
export function wonAll(s: Save): number {
  const d = s.d3;
  return s.wins + (d ? Math.max(0, (d.pure?.level ?? 1) - 1) + Math.max(0, (d.family?.level ?? 1) - 1) : 0);
}

/** Between two levels: the consent question may be asked. */
export function mayAsk(s: Save): boolean {
  return wonAll(s) >= CONSENT_AFTER_WINS && grown(s);
}

/** Between two levels: an ad break is due. */
export function adDue(s: Save, now: number): boolean {
  return wonAll(s) >= ADS_AFTER_WINS && s.ads.since >= ADS_EVERY && now - s.ads.lastAt > ADS_GAP_MS && grown(s);
}
