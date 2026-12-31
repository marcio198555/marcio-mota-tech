// 2.1: addresses the game hands out. A friend who opens a play link gets the
// very same board in the browser (or in the app when it is installed).

import { parseCode } from './challenge';
import { language } from './i18n'; // 5.0
import type { FriendCode } from './challenge';

declare const __PORTAL__: boolean;

/**
 * True in the version made for game portals (npm run build:portal). Portals allow no link to a store or
 * to another website inside the game: friends get the code of the board instead, to type in the game.
 */
export const PORTAL: boolean = typeof __PORTAL__ !== 'undefined' && __PORTAL__;

/** 3.0: musical cards can be sent from here: they need a link, which a portal does not allow. */
export const CARDS = !PORTAL;

/** The web version of the game. */
export const PLAY_URL: string = typeof __PORTAL__ !== 'undefined' && __PORTAL__ ? '' : 'https://marcio198555.github.io/play/';
/** Google Play page of the game. */
export const STORE_URL: string = typeof __PORTAL__ !== 'undefined' && __PORTAL__ ? '' : 'https://play.google.com/store/apps/details?id=com.motagames.arrows';

/** Levels a new install can take over from the browser (install referrer, lv=N). */
export const FIRST_TRANSFER = 2;
export const LAST_TRANSFER = 60;

/** Link to a board, e.g. https://marcio198555.github.io/play/?c=L37-3-83 (no code: the game itself). */
export function playLink(code = ''): string {
  if (PORTAL) return code ? `Fletch ${code}` : 'Fletch';
  return code ? `${PLAY_URL}?c=${encodeURIComponent(code)}` : PLAY_URL;
}

/**
 * 3.0: link to a musical card. It goes to the page of its occasion (tools/site.py), which has the picture that messengers
 * show and opens the game at once. The code stands behind the #: it is never sent to a server.
 */
export function cardLink(occasion: string, lang: string, code: string): string {
  return PORTAL ? '' : `${PLAY_URL.replace(/play\/$/, 'card/')}${occasion}/${lang}/#${code}`;
}

/**
 * 5.0: link to a race for a friend: the page « duel » (tools/site.py) has the picture that messengers show and opens the
 * game at once; the race stands behind the #, so it is never sent to a server.
 */
export function raceLink(code: string, lang = language()): string {
  return PORTAL ? '' : `${PLAY_URL.replace(/play\/$/, 'duel/')}${lang}/#${code}`;
}

/** 5.0: link to an island: the page « island » (tools/site.py) shows its picture and opens the game at once; the island stands behind the #. */
export function isleLink(code: string, lang = language()): string {
  return PORTAL ? '' : `${PLAY_URL.replace(/play\/$/, 'island/')}${lang}/#${code}`;
}

/** 5.0: link to a race over the net with a friend: opens the web version, which takes him into the room. The code stands behind the #. */
export function kartLink(code: string): string {
  return PORTAL ? '' : `${PLAY_URL}#kart=${code}`;
}

/** The code of a friend's race that an address or a link asks for (ten arrows as digits), or null. */
export function kartInUrl(url: string): string | null {
  const m = /[?&#]kart=([0-3]{10})(?![0-9])/.exec(url);
  return m ? m[1] : null;
}

/** 5.0: link to a board made in the workshop; the board stands behind the #, so it is never sent to a server. */
export function shopLink(code: string): string {
  return PORTAL ? '' : `${PLAY_URL}#w=${code}`;
}

/** Google Play link that tells Play Console where the install came from (UTM words in the referrer). */
export function storeLink(source: string, extra: Record<string, string | number> = {}): string {
  const ref = new URLSearchParams({ utm_source: source, utm_medium: 'game' });
  for (const k of Object.keys(extra)) ref.set(k, String(extra[k]));
  return `${STORE_URL}&referrer=${encodeURIComponent(ref.toString())}`;
}

/** Google Play link of the web version: the level reached goes along, and the app starts there. */
export function appLink(level: number): string {
  return storeLink('web', level >= FIRST_TRANSFER ? { lv: Math.min(LAST_TRANSFER, Math.floor(level)) } : {});
}

/**
 * What a play link asks for: null when the address names no board at all, '' when it tries to but
 * the code cannot be one. Whatever a messenger glues behind the code (a full stop, a bracket) is ignored.
 */
export function rawCode(url: string): string | null {
  const m = /[?&#]c=([^&#\s]*)/.exec(url);
  if (!m) return null;
  const code = /^[A-Za-z0-9-]{2,24}/.exec(m[1]);
  return code ? code[0] : '';
}

/** The friend code inside a play link or a query string, if any. */
export function codeFromUrl(url: string): FriendCode | null {
  const code = rawCode(url);
  return code ? parseCode(code) : null;
}

/** Reads what a player pastes: a play link, a whole message with a link in it, or a code typed by hand. */
export function readCode(text: string): FriendCode | null {
  return codeFromUrl(text) ?? parseCode(text);
}
