// 5.0: what stays on the graphics chip after a player has left a place in 3D, so that coming right back is quick: the land of an egg, a
// circuit with its garage, the island. One rule for all of them: only the place that was left last stays, only for some seconds (hardly
// any on a weak phone), and it goes at once when another place opens, when the page is hidden for long and when Android asks for memory.

import { rank } from './chip';
import { lite } from './lite';

/** Seconds a place stays, by the strength of the phone (0 to 3). */
const STAY = [0.6, 4, 8, 12]; // (even the weakest one needs a moment: the next egg opens right after the last one closed)
const HIDDEN = 20000;

let last: { what: string; free: () => void } | null = null;
let timer = 0;
/** What can be made again at once and is not needed while nobody looks (the buffers of the lens). */
const spare: (() => void)[] = [];

/** How strong this phone is for this question: its chip, but never more than its memory allows. */
export function roomy(): 0 | 1 | 2 | 3 {
  const gb = (globalThis.navigator as { deviceMemory?: number } | undefined)?.deviceMemory ?? 8;
  return lite() || gb <= 2 ? 0 : (Math.min(rank(), gb <= 3 ? 1 : gb <= 4 ? 2 : 3) as 0 | 1 | 2 | 3);
}

/** Somebody has left `what`: `free` gives its memory back, now or a little later. */
export function left(what: string, free: () => void): void {
  if (last && last.what !== what) letGo();
  last = { what, free };
  clearTimeout(timer);
  timer = setTimeout(letGo, STAY[roomy()] * 1000) as unknown as number;
}

/** `what` opens: it finds its own things where it left them; what belongs to another place goes first. */
export function entered(what: string): void {
  if (last && last.what !== what) letGo();
  last = null;
  clearTimeout(timer);
}

/** Everything that nobody uses goes now. */
export function letGo(): void {
  const q = last;
  last = null;
  clearTimeout(timer);
  q?.free();
}

/** `f` gives back what is only needed while somebody looks. */
export function onSpare(f: () => void): void {
  spare.push(f);
}

/** The phone needs memory (Android asks), or the page has been hidden for long. */
export function lowMemory(): void {
  letGo();
  if (typeof document === 'undefined' || document.hidden) for (const f of spare) f();
}

if (typeof document !== 'undefined' && document.addEventListener) {
  let away = 0;
  document.addEventListener('visibilitychange', () => {
    clearTimeout(away);
    if (document.hidden) away = setTimeout(lowMemory, HIDDEN) as unknown as number;
  });
}
