// 2.0: Texts shared after a win: emojis, short, in the player's language.
// 2.0.1 PROGRESS: a past day can be shared from the calendar (hearts and time may be unknown).
// 2.1: every text ends with a play link: the friend taps it and is on the same board at once,
// with the score to beat, in the browser or in the app. There is no code to type any more.

import { t } from './i18n';
import { clock, makeCode } from './challenge';
import type { BoardKind } from './challenge';
import { playLink } from './links';

export interface DailyShare {
  /** Day index of the board (days since 1 January 2026). */
  day: number;
  stars: number;
  /** Hearts left (0-3); undefined when not recorded (days won before 2.0.1). */
  hearts?: number;
  /** Seconds; undefined or 0 when not recorded. */
  secs?: number;
  /** Days in a row, shown from 2. */
  streak: number;
}

const starLine = (stars: number): string => '⭐'.repeat(Math.max(1, Math.min(3, Math.round(stars) || 1)));

/** Last line of every text: the question and the link to the board. */
const cta = (code = ''): string => t('links.share.cta', { url: playLink(code) });

export function dailyShareText(o: DailyShare): string {
  const secs = o.secs && o.secs > 0 ? o.secs : 0;
  const parts = [starLine(o.stars)];
  if (typeof o.hearts === 'number' && o.hearts >= 0) {
    const hearts = Math.max(0, Math.min(3, Math.round(o.hearts)));
    parts.push(`${'❤️'.repeat(hearts)}${'🖤'.repeat(3 - hearts)}`);
  }
  if (secs) parts.push(`⏱ ${clock(secs)}`);
  const lines = [t('social.share.title', { n: o.day + 1 }), parts.join(' ')];
  if (o.streak >= 2) lines.push(t('social.share.streak', { n: o.streak }));
  lines.push(cta(makeCode('daily', o.day, o.stars, secs)));
  return lines.join('\n');
}

export interface BoardShare {
  /** Level or picture number. */
  n: number;
  stars: number;
  secs: number;
}

/** `usual` false: the player chose another hardness, his board is not the one a friend would get: the link opens the game itself. */
export function levelShareText(o: BoardShare, usual = true, grown = false): string {
  return [t('links.share.level', { n: o.n, time: clock(o.secs), stars: starLine(o.stars) }), cta(usual ? makeCode('level', o.n, o.stars, o.secs, grown) : '')].join('\n');
}

/** A hidden picture, without its name: that is the friend's surprise. (The pictures feature sends its own card and text.) */
export function pictureShareText(o: BoardShare): string {
  return [t('links.share.picture', { n: o.n, time: clock(o.secs), stars: starLine(o.stars) }), cta(makeCode('picture', o.n, o.stars, o.secs))].join('\n');
}

/** A board of the lovers of the puzzle (mode-fans.ts): no one else has the same, so the link opens the game itself. */
export function fanShareText(title: string, secs: number): string {
  return [`${title} ⏱ ${clock(secs)}`, cta()].join('\n');
}

/** Blitz boards are different for everyone: the link opens the game itself. */
export function rushShareText(score: number): string {
  return [t('links.share.rush', { n: score }), cta()].join('\n');
}

/** Answer to a friend's challenge, on the same board. `n` is the day index for a daily challenge; `won`: the friend is beaten. */
export function answerText(kind: BoardKind, n: number, stars: number, secs: number, won: boolean, grown = false): string {
  const board =
    kind === 'level' ? t('home.level', { n }) : kind === 'picture' ? t('links.back.picture', { n }) : t('social.share.title', { n: n + 1 });
  return [
    t(won ? 'links.back.won' : 'links.back.done'),
    `${board} ${starLine(stars)} ⏱ ${clock(secs)}`,
    t('links.back.cta', { url: playLink(makeCode(kind, n, stars, secs, grown)) }),
  ].join('\n');
}
