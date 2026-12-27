// 3.0.1: the way back into the game. While an ad (or another app) has the screen, a phone may take the graphics memory
// away: every canvas comes back empty, the 3D ones without their programs. The browser says so with an event, and only
// some time after the player is back, so whatever was painted once must be painted again right then.
//
// - A canvas that is painted once and then only shown: still2d(). It lives in ordinary memory, which nobody takes away.
// - A canvas that is painted again and again: onLost2d(), and `run` paints everything on it once more.
// - settling(): the first seconds after the return. The phone is busy putting the ad away: pictures that come late now
//   say nothing about how fast it is, and heavy work waits.
// - Curtain: before an ad the game gives its graphics memory back by itself (see main.ts, ad()).

import { nameOf, timersRun, trail } from './trail'; // 3.0.2

// 3.0.2: ask, do not wait. A context can be lost long before the browser says so with an event (and on one phone the
// event never came). Every context a canvas gets is noted here, so that the page can ask each one: are you lost?
interface Askable {
  isContextLost?: () => boolean;
}
const ctxOf = new WeakMap<HTMLCanvasElement, Askable>();
if (typeof HTMLCanvasElement !== 'undefined') {
  const get = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, ...a: unknown[]) => unknown;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]): unknown {
    const c = get.apply(this, a);
    if (c && typeof c === 'object') ctxOf.set(this, c as Askable);
    return c;
  } as typeof HTMLCanvasElement.prototype.getContext;
}

/** The canvases shown on the page whose context is lost right now, by name: each is a white box with a sad face. One at rest (1x1) is not asked. */
export function lostNow(): string[] {
  const out: string[] = [];
  if (typeof document === 'undefined') return out;
  for (const c of Array.from(document.querySelectorAll('canvas'))) {
    if (c.width <= 1 && c.height <= 1) continue;
    if (c.hidden || c.style.visibility === 'hidden' || c.style.display === 'none') continue; // its owner has put it away: nothing white to see
    const x = ctxOf.get(c);
    try {
      if (x && typeof x.isContextLost === 'function' && x.isContextLost()) out.push(nameOf(c));
    } catch {
      out.push(nameOf(c));
    }
  }
  return out;
}

/** What the Android shell asks before it shows the game again: JSON, `ok` and why not. `shut`: the curtain is closed. */
export function health(shut: boolean): string {
  const gone = lostNow();
  for (const c of lost) if (c.isConnected && !gone.includes(nameOf(c))) gone.push(nameOf(c));
  const ready = document.documentElement.dataset.ready === '1';
  return JSON.stringify({ ok: ready && !shut && !gone.length && timersRun(), ready, shut, lost: gone, timers: timersRun(), hidden: document.hidden });
}

/** A canvas that is painted once and then only shown. */
export function still2d(c: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return c.getContext('2d', { willReadFrequently: true });
}

const lost = new Set<HTMLCanvasElement>();
/** Called when a canvas of the page stays lost: the game cannot be seen any more. */
export const broken = { run: (): void => {} };

/**
 * `run` is called when this canvas is empty because the phone had taken its memory away. Until it is back the canvas is
 * hidden: the browser paints a lost one white, with a small sad face, over everything that lies below it.
 */
export function onLost2d(c: HTMLCanvasElement, run: () => void): void {
  c.addEventListener('contextlost', () => {
    trail(`lost 2d ${nameOf(c)}`); // 3.0.2
    lost.add(c);
    c.style.visibility = 'hidden';
    // 3.0.2: the browser tries for two seconds to give it back. After that it is the shell's turn (a fresh page).
    const check = (): void => {
      if (!lost.has(c) || !c.isConnected) return;
      if (document.hidden) document.addEventListener('visibilitychange', () => window.setTimeout(check, 2500), { once: true });
      else broken.run();
    };
    window.setTimeout(check, 2500);
  });
  c.addEventListener('contextrestored', () => {
    trail(`back 2d ${nameOf(c)}`); // 3.0.2
    lost.delete(c);
    c.style.visibility = '';
    run();
  });
}

/** Every canvas of the page that is on the screen can be painted. */
export function allWell(): boolean {
  for (const c of lost) if (c.isConnected) return false;
  return !lostNow().length; // 3.0.2: asked, not only told
}

/** Waits `ms`. 3.0.2: also when the timers of the page stand still, as long as pictures come. */
const pause = (ms: number) =>
  new Promise<void>((r) => {
    const t0 = performance.now();
    window.setTimeout(r, ms);
    const look = (): void => {
      if (performance.now() - t0 >= ms + 250) r();
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });

/** The page is shown (not under an ad or another app), or `most` ms are over. */
function shownPage(most: number): Promise<void> {
  if (!document.hidden) return Promise.resolve();
  return new Promise<void>((r) => {
    const done = (): void => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', done);
      r();
    };
    document.addEventListener('visibilitychange', done);
    window.setTimeout(r, most);
  });
}

/** The next picture of the page has been drawn (or 300 ms are over: a page that is not shown draws none). */
export const drawn = (): Promise<unknown> => Promise.race([new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))), pause(300)]);

/**
 * The curtain between the game and an ad: the landscape of the board, out of focus. It closes before the ad, then the
 * game gives its graphics memory back, so that the ad has room and nothing of the game can be taken away; after the ad it
 * opens when everything is painted again.
 */
export class Curtain {
  private readonly el = document.createElement('div');
  /** `free`: gives the memory back (true) or takes it again (false). */
  constructor(root: HTMLElement, private readonly free: (on: boolean) => void) {
    this.el.className = 'curtain';
    this.el.setAttribute('aria-hidden', 'true');
    root.append(this.el);
  }

  /** From the moment it closes until everything is painted again. */
  shut = false;

  /** `picture`: small picture of the landscape; `face`: the figure of the world, in the middle while the ad is on its way. */
  async close(picture: string, face: string): Promise<void> {
    this.shut = true;
    trail('curtain closes'); // 3.0.2
    this.el.style.backgroundImage = picture ? `url(${picture})` : '';
    this.el.innerHTML = face;
    this.el.classList.add('on');
    await pause(260);
    document.documentElement.dataset.shut = '1';
    this.free(true);
    await drawn();
  }

  async open(): Promise<void> {
    // 3.0.2: whatever happens on the way, the curtain does not stay shut, and the board gets its size back
    try {
      this.el.innerHTML = '';
      await shownPage(4000); // not while the ad still has the screen: a page that is not shown paints nothing
      this.free(false);
      const t0 = performance.now();
      await drawn();
      while (!allWell() && performance.now() - t0 < 2500) await pause(60);
      trail(`curtain opens after ${Math.round(performance.now() - t0)} ms${allWell() ? '' : ', lost: ' + lostNow().join('; ')}`);
      if (!allWell()) {
        broken.run(); // the shell covers the game and loads a fresh page; an older shell does nothing
        await pause(1500);
      }
    } finally {
      delete document.documentElement.dataset.shut;
      this.shut = false;
      this.el.classList.remove('on');
    }
  }
}

const SETTLE_MS = 3500;
let backAt = -1e9;

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) backAt = performance.now();
  });
}

/** How long the phone still needs after the return to the game, in ms (0: it is at rest). */
export function settling(): number {
  return Math.max(0, backAt + SETTLE_MS - performance.now());
}

/** Calls `run` now and twice more: once the memory is back even on phones that do not tell. */
export function whenBack(run: () => void): void {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    run();
    for (const ms of [450, 1600]) window.setTimeout(() => !document.hidden && run(), ms);
  });
}
