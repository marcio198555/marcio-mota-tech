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

/** A treasure chest drawing (original art). `big` adds the light rays and sparkles used by the opening moment. */
export function chestSvg(state: 'closed' | 'ready' | 'open', big = false): string {
  const open = state === 'open';
  const wood = state === 'closed' ? '#8C6A52' : '#B8692E';
  const woodDark = state === 'closed' ? '#6B5242' : '#8A4A1E';
  const gold = state === 'closed' ? '#BFAE86' : '#F5C04A';
  const goldDark = state === 'closed' ? '#968862' : '#C98A1A';
  const rays = big
    ? `<g class="ch-rays">${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
        .map((a) => `<path d="M60 52 L53 -26 L67 -26 Z" transform="rotate(${a} 60 52)" fill="#FFE7A0"/>`)
        .join('')}</g>`
    : '';
  const glow = `<ellipse class="ch-glow" cx="60" cy="52" rx="${open || big ? 40 : 0}" ry="${open || big ? 10 : 0}" fill="#FFF3C4"/>`;
  const sparkles = big
    ? `<g class="ch-spark"><path d="M30 20 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#FFF3C4"/><path d="M92 14 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFF3C4"/><path d="M98 44 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#FFE7A0"/></g>`
    : '';
  const lid = `<g class="ch-lid"${open && !big ? ' transform="translate(0 -9) rotate(-13 14 50)"' : ''}>
<path d="M14 50 V38 C14 24 30 15 60 15 C90 15 106 24 106 38 V50 Z" fill="${wood}"/>
<path d="M14 50 V44 H106 V50 Z" fill="${woodDark}"/>
<path d="M27 50 V24 C30 22 33 20.5 38 19.6 V50 Z" fill="${gold}"/>
<path d="M82 19.6 C87 20.5 90 22 93 24 V50 H82 Z" fill="${gold}"/>
<path d="M22 34 C30 24 44 20 56 19.5" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="3" fill="none" stroke-linecap="round"/>
</g>`;
  return `<svg class="chest-svg ${state}" viewBox="0 0 120 100" aria-hidden="true">${rays}${glow}${sparkles}
<g class="ch-body">
<rect x="14" y="50" width="92" height="44" rx="9" fill="${wood}"/>
<rect x="14" y="80" width="92" height="14" rx="7" fill="${woodDark}"/>
<rect x="27" y="50" width="11" height="44" fill="${gold}"/>
<rect x="82" y="50" width="11" height="44" fill="${gold}"/>
<rect x="49" y="52" width="22" height="24" rx="5" fill="${gold}"/>
<rect x="49" y="70" width="22" height="6" rx="3" fill="${goldDark}"/>
<circle cx="60" cy="61" r="3.4" fill="${woodDark}"/><rect x="58.6" y="62" width="2.8" height="7" rx="1.4" fill="${woodDark}"/>
</g>${lid}</svg>`;
}
