// 4.0: the plain style in the flat game, for the players who love the puzzle itself: no land, no toys, a dark quiet
// room; arrows of ivory, gold, steel and sand.

import type { World } from './worlds';

export const PURE_WORLD: World = {
  id: 'pure',
  emoji: '◆',
  hue: 42,
  dark: ['#232844', '#090A13'],
  light: ['#232844', '#090A13'], // the plain style is always dark
  accent: '#E8C46E',
  motif: 'sparkles',
  tint: { dark: ['#E8C46E', '#FFFFFF'], light: ['#E8C46E', '#FFFFFF'] },
};

/** Its arrows, by the way they point. */
export const PURE_DIRS: readonly [string, string, string, string] = ['#F0E6C8', '#E8C46E', '#8FA3C8', '#C9B8A0'];
