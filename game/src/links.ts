// 2.1: addresses the game hands out. A friend who opens a play link gets the
// very same board in the browser (or in the app when it is installed).

import { parseCode } from './challenge';
import type { FriendCode } from './challenge';

/** The web version of the game. */
export const PLAY_URL = 'https://marcio198555.github.io/play/';
/** Google Play page of the game. */
export const STORE_URL = 'https://play.google.com/store/apps/details?id=com.motagames.arrows';

/** Link to a board, e.g. https://marcio198555.github.io/play/?c=L37-3-83 (no code: the game itself). */
export function playLink(code = ''): string {
  return code ? `${PLAY_URL}?c=${encodeURIComponent(code)}` : PLAY_URL;
}

/** Google Play link that tells Play Console where the install came from (UTM words in the referrer). */
export function storeLink(source: string, extra: Record<string, string | number> = {}): string {
  const ref = new URLSearchParams({ utm_source: source, utm_medium: 'game' });
  for (const k of Object.keys(extra)) ref.set(k, String(extra[k]));
  return `${STORE_URL}&referrer=${encodeURIComponent(ref.toString())}`;
}

/** The friend code inside a play link or a query string, if any. */
export function codeFromUrl(url: string): FriendCode | null {
  const m = /[?&#]c=([A-Za-z0-9-]{2,24})/.exec(url);
  return m ? parseCode(m[1]) : null;
}
