// 3.0.2: where the game goes on. After an ad the Android shell loads the page afresh (every canvas new: nothing to
// restore, nothing that can stay lost), so the page writes down beforehand what was to come next. A page that starts
// reads the note and goes there instead of the home screen. A note older than ten minutes is forgotten.

import type { BoardKind } from './challenge';

export interface After {
  kind: BoardKind | 'rush' | 'home' | 'egg' | 'duel'; // 4.0: egg = the next board of the 3D journey; 5.0: duel
  n: number;
  day: number;
  at: number;
}

const KEY = 'fletch.after';
const FRESH_MS = 600000;

export function keepAfter(a: Omit<After, 'at'>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...a, at: Date.now() }));
  } catch {
    /* no storage: the game starts on its home screen */
  }
}

export function dropAfter(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to drop */
  }
}

/**
 * The note. It stays where it is: if this page does not come to life either, the next one (a new web view, a new
 * process) needs it too. The page throws it away once it is settled (dropAfter). Null: there is none, or it is old.
 */
export function readAfter(now = Date.now()): After | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const a = JSON.parse(raw) as Partial<After>;
    const kinds = ['level', 'daily', 'picture', 'rush', 'home', 'egg', 'duel', 'fan'];
    if (!a || !kinds.includes(String(a.kind)) || !(Number(a.at) > now - FRESH_MS) || Number(a.at) > now + 60000) return null;
    return { kind: a.kind as After['kind'], n: Math.max(0, Math.floor(Number(a.n) || 0)), day: Math.floor(Number(a.day) || 0), at: Number(a.at) };
  } catch {
    return null;
  }
}
