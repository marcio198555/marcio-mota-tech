// 2.0: Text shared after a daily win: emojis, short, in the player's language.

import { t } from './i18n';

export interface DailyShare {
  /** Day index of the board (days since 1 January 2026). */
  day: number;
  stars: number;
  /** Hearts left (0-3). */
  hearts: number;
  secs: number;
  /** Days in a row, shown from 2. */
  streak: number;
  url: string;
}

export function dailyShareText(o: DailyShare): string {
  const m = Math.floor(o.secs / 60);
  const s = String(o.secs % 60).padStart(2, '0');
  const hearts = Math.max(0, Math.min(3, o.hearts));
  const lines = [
    t('social.share.title', { n: o.day + 1 }),
    `${'⭐'.repeat(Math.max(1, Math.min(3, o.stars)))} ${'❤️'.repeat(hearts)}${'🖤'.repeat(3 - hearts)} ⏱ ${m}:${s}`,
  ];
  if (o.streak >= 2) lines.push(t('social.share.streak', { n: o.streak }));
  lines.push(`${t('social.share.cta')} ${o.url}`);
  return lines.join('\n');
}
