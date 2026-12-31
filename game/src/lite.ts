// 2.1: the light way of drawing, for a phone (or an emulator) without a graphics chip and for one that cannot
// follow: fewer pixels, no floating lights, small landscapes. The game stays the same.

let on = false;
const wake: (() => void)[] = [];

export function lite(): boolean {
  return on;
}

/** `f` runs when the phone turns out to be too slow while the game is on. */
export function onLite(f: () => void): void {
  wake.push(f);
}

/** Tests that look at the full effects on a machine without a graphics chip: ?debug&nolite, or ?cars=…&full for the pages that only show things. */
const never = typeof location !== 'undefined' && ((/[?&]debug\b/.test(location.search) && /[?&]nolite\b/.test(location.search)) || /[?&]full\b/.test(location.search));

export function goLite(): void {
  if (on || never) return;
  on = true;
  document.documentElement.dataset.lite = '1';
  for (const f of wake) f();
}

/** Pixels of a canvas for one pixel of the page. */
export function dprUpTo(most: number): number {
  return Math.min(window.devicePixelRatio || 1, on ? 1.25 : most);
}
