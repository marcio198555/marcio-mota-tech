// 3.0.1: the way back into the game. While an ad (or another app) has the screen, a phone may take the graphics memory
// away: every canvas comes back empty, the 3D ones without their programs. The browser says so with an event, and only
// some time after the player is back, so whatever was painted once must be painted again right then.
//
// - A canvas that is painted once and then only shown: still2d(). It lives in ordinary memory, which nobody takes away.
// - A canvas that is painted again and again: onLost2d(), and `run` paints everything on it once more.
// - settling(): the first seconds after the return. The phone is busy putting the ad away: pictures that come late now
//   say nothing about how fast it is, and heavy work waits.

/** A canvas that is painted once and then only shown. */
export function still2d(c: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return c.getContext('2d', { willReadFrequently: true });
}

/** `run` is called when this canvas is empty because the phone had taken its memory away. */
export function onLost2d(c: HTMLCanvasElement, run: () => void): void {
  c.addEventListener('contextrestored', run);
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
