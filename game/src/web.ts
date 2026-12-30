// 2.1: the web version (https://marcio198555.github.io/play/), opened most of the time from a
// friend's link: what a browser needs and the Android app does not. The address of the page, the
// way to the app for Android visitors (never in the way of the game), the home-screen tip on
// iPhone, and the help that a video gives in the app, free here.
// Like progress.ts, it adds its parts to the screens each time they are drawn, so ui.ts stays as it is.

import { on } from './events';
import { emblem } from './icons';
import { detectLanguage, LANGS, t } from './i18n';
import { appLink, rawCode, FIRST_TRANSFER, LAST_TRANSFER, PORTAL } from './links';
import type { Store } from './store';

declare const __SITE__: boolean;
declare const __APP_READY__: boolean;
/** The app on Google Play goes on from the level reached here (version 2.1 and later; site/config.json says so). */
const APP_READY: boolean = typeof __APP_READY__ === 'undefined' || __APP_READY__;

/** True in the web version (npm run build:site), false in the page shipped inside the Android app. */
export const SITE: boolean = typeof __SITE__ !== 'undefined' && __SITE__;

// ---- the device --------------------------------------------------------------

export type Device = 'android' | 'ios' | 'other';

/** iPads say they are Macs: a Mac with a touch screen is one. */
export function deviceOf(ua: string, touchPoints = 0): Device {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ios';
  return 'other';
}

const device = (): Device => deviceOf(navigator.userAgent, navigator.maxTouchPoints || 0);

/** Opened from its icon on the home screen, without the browser around it. */
function standalone(): boolean {
  try {
    return (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}

/** 4.0: shown inside the page of a game site (itch.io, Game Jolt): links open beside it, no home-screen tip. */
const FRAMED: boolean = (() => {
  try {
    return window.top !== window;
  } catch {
    return true;
  }
})();
const BESIDE = FRAMED ? ' target="_blank" rel="noopener"' : '';

/** A real iPhone browser with "Add to Home Screen" in its share menu, not the browser inside another app. */
const canAddToHome = (): boolean => /Safari\//.test(navigator.userAgent) && !/FBAN|FBAV|Instagram|Line\/|Snapchat|musical_ly|TikTok/i.test(navigator.userAgent);

// ---- help without videos -------------------------------------------------------

/** On the web there are no videos: every board gives each kind of help once, for free. */
export class FreeHelp {
  private board = '';
  private readonly used = new Set<string>();

  /** A board starts. The same board again (restart) does not bring the help back. */
  begin(board: string): void {
    if (board === this.board) return;
    this.board = board;
    this.used.clear();
  }

  ready(tag: string): boolean {
    return !this.used.has(tag);
  }

  take(tag: string): boolean {
    if (!this.ready(tag)) return false;
    this.used.add(tag);
    return true;
  }
}

// ---- sharing a picture -----------------------------------------------------------

/**
 * Shares a PNG (base64) with its text through the browser. False when that is not possible: the caller
 * then sends the text alone. On iPhone the text always goes alone: many apps there keep only the
 * picture, and the link, which matters most, would be lost.
 */
export function sharePicture(b64: string, text: string): boolean {
  if (device() !== 'android' || typeof navigator.canShare !== 'function' || typeof navigator.share !== 'function') return false;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const data = { files: [new File([bytes], 'fletch.png', { type: 'image/png' })], text };
  if (!navigator.canShare(data)) return false;
  navigator.share(data).catch(() => undefined);
  return true;
}

// ---- the address -------------------------------------------------------------------

/** The board the address asks for (?c=L37-3-83): null when it asks for none, '' when the code cannot be one. */
export function addressCode(): string | null {
  return rawCode(location.search);
}

/** Takes the code (and what messengers add) out of the address: a refresh or a bookmark opens the game, not the challenge again. */
export function cleanAddress(hash = ''): void {
  try {
    const q = new URLSearchParams(location.search);
    for (const k of ['c', 'card', 'duel', 'isle', 'fbclid', 'igshid', 'gclid']) q.delete(k); // 3.0: card
    const s = q.toString();
    history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + hash);
  } catch {
    /* a browser that refuses: the address keeps its code, nothing else changes */
  }
}

// ---- what this browser remembers (separate from the saved game) ----------------------

const KEY = 'fletch.web.v1';

interface Memory {
  /** The home-screen tip was shown (iPhone). */
  tip?: boolean;
  /** Last time the app card was shown (ms). */
  card?: number;
}

function recall(): Memory {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown;
    return m && typeof m === 'object' ? (m as Memory) : {};
  } catch {
    return {};
  }
}

function remember(patch: Memory): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...recall(), ...patch }));
  } catch {
    /* storage blocked: the tip may come back, nothing worse */
  }
}

/**
 * Someone who comes from a translated page of the site (/pt/) plays in the language of that page, even
 * when the browser speaks another one. The page leaves a note (site/page.ts); a language chosen in
 * Settings wins. Call before the settings are applied.
 */
export function keepLanguage(store: Store): void {
  if (!SITE) return;
  try {
    const asked = localStorage.getItem('fletch.hl');
    if (!asked) return;
    localStorage.removeItem('fletch.hl');
    const s = store.data.settings;
    if (s.lang !== 'auto' || asked === detectLanguage() || !Object.prototype.hasOwnProperty.call(LANGS, asked)) return;
    s.lang = asked;
    store.save();
  } catch {
    /* storage blocked: the language of the browser, as always */
  }
}

// ---- the screens ----------------------------------------------------------------------

/** At most one app card in this time. */
export const CARD_GAP_MS = 3 * 60000;
/** The app card gets ready after these levels: 5, 10, 15... */
export const CARD_EVERY = 5;

/** Does this win call for the app card (Android visitors)? */
export function cardDue(e: { kind: string; n: number; first: boolean; friend?: boolean }, now: number, last: number): boolean {
  if (now - last < CARD_GAP_MS && now >= last) return false;
  if (e.friend) return true;
  return e.kind === 'level' && e.first && e.n >= CARD_EVERY && e.n % CARD_EVERY === 0;
}

export interface WebHost {
  store: Store;
  /** First visit from the icon on the home screen: go on from the level reached in the browser. */
  startAt(level: number): void;
  /** 4.0: something was added to the home screen: measure again what has room on it. */
  refit(): void;
}

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

const ICONS = {
  /** A phone receiving something. */
  get: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 13.5V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2"/><path d="M16 3v7"/><path d="m13 7.2 3 3 3-3"/><path d="M11 18h2"/></svg>',
  /** A sheet with an arrow going up. */
  share: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14.5V3"/><path d="m8.2 6.6 3.8-3.8 3.8 3.8"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>',
};

export class Web {
  private readonly device = device();
  /** The app card goes into the next win dialog. */
  private due = false;
  private tipOpen = false;

  constructor(private readonly h: WebHost) {}

  /** Call once, when the screens exist and before the first one is shown. Does nothing inside the Android app. */
  start(): void {
    if (!SITE) return;
    this.watch('scr-settings', (el) => this.settings(el));
    // Closing the tab must not lose the last level (the game also saves when the page is hidden).
    window.addEventListener('pagehide', () => this.h.store.flush());
    if (PORTAL) return; // a game portal: no way to the app, no home-screen tip
    this.watch('scr-home', (el) => this.home(el));
    this.watch('sheet', (el) => this.sheet(el));
    on((e) => {
      // 3.0: most levels end without a dialog: the card waits for the next one with stars (a picture, a daily, a trophy).
      if (e.type === 'win' && this.device === 'android' && cardDue(e, Date.now(), recall().card ?? 0)) this.due = true;
    });
    this.fromHomeScreen();
  }

  private watch(id: string, fn: (el: HTMLElement) => void): void {
    const el = document.getElementById(id);
    if (!el) return;
    new MutationObserver(() => {
      try {
        fn(el);
      } catch (err) {
        console.warn('web: decoration failed', err);
      }
    }).observe(el, { childList: true });
  }

  private get level(): number {
    return this.h.store.data.level;
  }

  // ---- Android: the way to the app ----

  /** Google Play, with the level reached: the app goes on from there. */
  private appHref(): string {
    return esc(appLink(APP_READY ? this.level : 1));
  }

  private home(el: HTMLElement): void {
    const box = el.querySelector('.home');
    if (!box) return;
    if (this.device === 'android' && !box.querySelector('.w-app')) {
      const link = (place: string) => `<a class="w-app${place}"${BESIDE} href="${this.appHref()}" aria-label="${esc(t('links.app.btn'))}">${ICONS.get}<span>${esc(t('links.app.btn'))}</span></a>`;
      const brand = box.querySelector('.brand');
      if (brand && box.querySelector('.home-gift')) {
        // 4.0: the corner belongs to the gift (it lay on the button). The way to the app stands under the title; on a phone
        // too low for it, its icon has the corner and the gift waits (css/web.css, ui.ts fitHome).
        box.classList.add('has-app');
        box.insertAdjacentHTML('afterbegin', link(' corner'));
        brand.insertAdjacentHTML('beforeend', link(' under'));
        this.h.refit();
      } else box.insertAdjacentHTML('afterbegin', link(' lone')); // the plain home: its title is wide, so the icon alone
    }
    if (this.device === 'ios') this.iosHome(box);
  }

  /** The win dialog: a small card under the buttons. */
  private sheet(el: HTMLElement): void {
    if (!this.due || !el.querySelector('.stars') || el.querySelector('.w-card')) return;
    this.due = false;
    remember({ card: Date.now() });
    const keep = APP_READY && this.level >= FIRST_TRANSFER ? `<small class="w-keep">${esc(t('links.app.keep', { n: Math.min(LAST_TRANSFER, this.level) }))}</small>` : '';
    el.insertAdjacentHTML(
      'beforeend',
      `<a class="w-card"${BESIDE} href="${this.appHref()}">${emblem(44)}<span><b>${esc(t('links.app.title'))}</b><small>${esc(t('links.app.text'))}</small>${keep}</span><i>${ICONS.get}</i></a>`,
    );
  }

  /** Settings: no rating here (there is no app to rate); the phone may have no vibration. */
  private settings(el: HTMLElement): void {
    el.querySelector('#s-rate')?.remove();
    if (PORTAL) el.querySelector('#s-feedback')?.remove(); // an e-mail link is a way out of the portal too
    if (typeof navigator.vibrate !== 'function') el.querySelector('#s-haptics')?.closest('.rowi')?.remove();
  }

  // ---- iPhone: the home screen ----

  private iosHome(box: Element): void {
    if (standalone() || FRAMED) return;
    // An icon added to the home screen opens the address of this moment, in a store of its own, separate
    // from Safari's: the level travels in the address (read by fromHomeScreen, ignored everywhere else).
    cleanAddress(this.level >= FIRST_TRANSFER ? '#lv=' + Math.min(LAST_TRANSFER, this.level) : '');
    const s = this.h.store.data;
    if (!this.tipOpen) {
      // Once, and only for someone who has already played.
      if (recall().tip || !canAddToHome() || !(s.stats.levels + s.stats.dailies > 0)) return;
      this.tipOpen = true;
      remember({ tip: true });
    }
    if (box.querySelector('.w-tip')) return;
    box.insertAdjacentHTML(
      'beforeend',
      `<div class="w-tip" role="note">${ICONS.share}<span>${esc(t('links.ios.tip'))}</span><button aria-label="${esc(t('common.close'))}">${ICONS.close}</button></div>`,
    );
    box.querySelector('.w-tip button')?.addEventListener('click', () => {
      this.tipOpen = false;
      box.querySelector('.w-tip')?.remove();
    });
  }

  private fromHomeScreen(): void {
    const m = /[#&]lv=(\d{1,3})(?!\d)/.exec(location.hash);
    if (!m) return;
    if (standalone()) this.h.startAt(Number(m[1]));
    cleanAddress();
  }
}
