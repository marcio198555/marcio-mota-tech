// 2.0.1 PROGRESS: world chests. The first time all 20 levels of a world are
// won, its chest opens: +3 hints (may go past the usual stock, up to 99).
// Worlds finished before this version show a chest ready to open on the map.

import { HINT_CAP } from './missions';
import type { Save } from './store';
import { WORLD_SIZE, firstLevel, worldOf } from './worlds';

export const CHEST_HINTS = 3;

export function worldComplete(s: Save, w: number): boolean {
  const a = firstLevel(w);
  for (let n = a; n < a + WORLD_SIZE; n++) if (!((s.stars[String(n)] ?? 0) > 0)) return false;
  return true;
}

/** Chest state of world `w`. */
export function chestState(s: Save, w: number): 'closed' | 'ready' | 'open' {
  if (s.chests[String(w)]) return 'open';
  return worldComplete(s, w) ? 'ready' : 'closed';
}

/** Opens the chest of world `w` if it is ready. Returns the hints given (0 when nothing happened). */
export function openChest(s: Save, w: number): number {
  if (chestState(s, w) !== 'ready') return 0;
  s.chests[String(w)] = true;
  const before = s.hints;
  s.hints = Math.min(HINT_CAP, s.hints + CHEST_HINTS);
  return Math.max(1, s.hints - before);
}

/** After the win of level `n`: the world whose chest just opened, or 0. */
export function chestAfterWin(s: Save, n: number): { w: number; hints: number } | null {
  const w = worldOf(n);
  const hints = openChest(s, w);
  return hints ? { w, hints } : null;
}
