// 3.0.1: the way back into the game. While an ad (or another app) has the screen, a phone may take the graphics memory
// away: every canvas comes back empty, the 3D ones without their programs. The browser says so with an event, and only
// some time after the player is back, so whatever was painted once must be painted again right then.
//
// - A canvas that is painted once and then only shown: still2d(). It lives in ordinary memory, which nobody takes away.
// - A canvas that is painted again and again: onLost2d(), and `run` paints everything on it once more.
// - settling(): the first seconds after the return. The phone is busy putting the ad away: pictures that come late now
//   say nothing about how fast it is, and heavy work waits.
// - Curtain: before an ad the game gives its graphics memory back by itself (see main.ts, ad()).

import { nameOf, trail } from './trail'; // 3.0.2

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
    window.setTimeout(() => {
      if (lost.has(c) && c.isConnected && !document.hidden) broken.run();
    }, 6000);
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
  return true;
}

const pause = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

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
    this.el.innerHTML = '';
    this.free(false);
    const t0 = performance.now();
    await drawn();
    while (!allWell() && performance.now() - t0 < 8000) await pause(60);
    trail(`curtain opens after ${Math.round(performance.now() - t0)} ms${allWell() ? '' : ', canvases still lost'}`); // 3.0.2
    delete document.documentElement.dataset.shut;
    await drawn();
    this.shut = false;
    this.el.classList.remove('on');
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
