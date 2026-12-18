// 2.0: Texts shared after a win: emojis, short, in the player's language.
// 2.0.1 PROGRESS: every text carries a friend code with the score to beat, and
// a past day can be shared from the calendar (hearts and time may be unknown).

import { t } from './i18n';
import { clock, makeCode } from './challenge';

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
  url: string;
}

const starLine = (stars: number): string => '⭐'.repeat(Math.max(1, Math.min(3, Math.round(stars) || 1)));

export function dailyShareText(o: DailyShare): string {
  const parts = [starLine(o.stars)];
  if (typeof o.hearts === 'number' && o.hearts >= 0) {
    const hearts = Math.max(0, Math.min(3, Math.round(o.hearts)));
    parts.push(`${'❤️'.repeat(hearts)}${'🖤'.repeat(3 - hearts)}`);
  }
  if (o.secs && o.secs > 0) parts.push(`⏱ ${clock(o.secs)}`);
  const lines = [t('social.share.title', { n: o.day + 1 }), parts.join(' ')];
  if (o.streak >= 2) lines.push(t('social.share.streak', { n: o.streak }));
  lines.push(t('social.share.code', { code: makeCode('daily', o.day, o.stars, o.secs && o.secs > 0 ? o.secs : 0) }));
  lines.push(`${t('social.share.cta')} ${o.url || ''}`.trim());
  return lines.join('\n');
}

export interface LevelShare {
  n: number;
  stars: number;
  secs: number;
  url: string;
}

export function levelShareText(o: LevelShare): string {
  return [
    t('social.share.level', { n: o.n }),
    `${starLine(o.stars)} ⏱ ${clock(o.secs)}`,
    t('social.share.code', { code: makeCode('level', o.n, o.stars, o.secs) }),
    `${t('social.share.cta')} ${o.url || ''}`.trim(),
  ].join('\n');
}
