// Worlds: the 400 levels are grouped in 20 themed worlds of 20 levels each.
// A world gives the map card, the home hero card and the backdrop behind the
// board their colours and their floating motif. Levels after 400 loop the
// themes again as "World 21, 22..." so the journey never ends.

import type { Save } from './store';

/** Small shapes that float slowly behind the board (see backdrop.ts). */
export type Motif =
  | 'leaves'
  | 'bubbles'
  | 'sand'
  | 'snow'
  | 'embers'
  | 'neon'
  | 'petals'
  | 'stars'
  | 'clouds'
  | 'rain'
  | 'sprinkles'
  | 'crystals'
  | 'sparkles';

export interface World {
  /** Text key: journey.world.<id>. */
  id: string;
  emoji: string;
  /** Base hue (0-360), used for the cards. */
  hue: number;
  /** Backdrop gradient, top then bottom, for the dark theme. */
  dark: readonly [string, string];
  /** Backdrop gradient, top then bottom, for the light theme. */
  light: readonly [string, string];
  accent: string;
  motif: Motif;
  /** Colours of the motif shapes, per theme. */
  tint: { dark: readonly string[]; light: readonly string[] };
}

export const WORLD_SIZE = 20;

export const WORLDS: readonly World[] = [
  { id: 'meadow', emoji: '🌾', hue: 108, dark: ['#203B19', '#0C1C0A'], light: ['#EFFBEC', '#D2EACF'], accent: '#7EDC62', motif: 'leaves', tint: { dark: ['#9BE07A', '#D8E86A'], light: ['#4E8F34', '#7A8F1E'] } },
  { id: 'lagoon', emoji: '🏝️', hue: 176, dark: ['#193B39', '#0A1B1C'], light: ['#ECFBFA', '#CFE9EA'], accent: '#58E4DB', motif: 'bubbles', tint: { dark: ['#8FF2EA'], light: ['#1C8F88'] } },
  { id: 'desert', emoji: '🏜️', hue: 38, dark: ['#392E1B', '#1B170B'], light: ['#FAF5ED', '#E8E2D1'], accent: '#E4B158', motif: 'sand', tint: { dark: ['#F0CB86', '#E0A860'], light: ['#A8782A', '#8F6420'] } },
  { id: 'forest', emoji: '🌲', hue: 148, dark: ['#1B3929', '#0B1B15'], light: ['#EDFAF3', '#D1E8DE'], accent: '#58E499', motif: 'leaves', tint: { dark: ['#6FD99A', '#E8B45E'], light: ['#1F7A4C', '#9A6A1C'] } },
  { id: 'glacier', emoji: '❄️', hue: 198, dark: ['#19313B', '#0A141C'], light: ['#ECF6FB', '#CFDFEA'], accent: '#58BAE4', motif: 'snow', tint: { dark: ['#DDF3FF'], light: ['#4F8FB4'] } },
  { id: 'volcano', emoji: '🌋', hue: 10, dark: ['#3B1F19', '#1C100A'], light: ['#FBEFEC', '#EAD6CF'], accent: '#E47058', motif: 'embers', tint: { dark: ['#FF9B5E', '#FFCF6B'], light: ['#C2471F', '#B8770F'] } },
  { id: 'ocean', emoji: '🌊', hue: 214, dark: ['#19283B', '#0A101C'], light: ['#ECF3FB', '#CFD8EA'], accent: '#5895E4', motif: 'bubbles', tint: { dark: ['#9CC4FF'], light: ['#2C64B0'] } },
  { id: 'neon', emoji: '🌃', hue: 292, dark: ['#36193B', '#1C0A1C'], light: ['#F9ECFB', '#E9CFEA'], accent: '#D158E4', motif: 'neon', tint: { dark: ['#FF5CE1', '#4FF0FF', '#C38BFF'], light: ['#B4249A', '#0D8AA0', '#7A3DC2'] } },
  { id: 'zen', emoji: '🎋', hue: 78, dark: ['#2E3321', '#14180E'], light: ['#F5F7F0', '#DEE4D5'], accent: '#B2CF6D', motif: 'petals', tint: { dark: ['#F5B8CF', '#D9E6A8'], light: ['#C2577E', '#7C8F3A'] } },
  { id: 'space', emoji: '🚀', hue: 248, dark: ['#1E193B', '#0F0A1C'], light: ['#EEECFB', '#D6CFEA'], accent: '#7F6BEA', motif: 'stars', tint: { dark: ['#FFFFFF', '#BFB4FF'], light: ['#4B3FA8', '#7A6CD6'] } },
  { id: 'autumn', emoji: '🍂', hue: 26, dark: ['#3B2819', '#1C140A'], light: ['#FBF3EC', '#EADDCF'], accent: '#E49558', motif: 'leaves', tint: { dark: ['#F0965A', '#E8C25E', '#D8664A'], light: ['#B85A1C', '#9A7414', '#A8402A'] } },
  { id: 'aurora', emoji: '🌌', hue: 165, dark: ['#1B3932', '#0B1B19'], light: ['#EDFAF7', '#D1E8E5'], accent: '#58E4C1', motif: 'sparkles', tint: { dark: ['#7CF5CF', '#B89CFF'], light: ['#16866C', '#6A4FC2'] } },
  { id: 'reef', emoji: '🐠', hue: 352, dark: ['#3B191E', '#1C0A0A'], light: ['#FBECEE', '#EACFD0'], accent: '#EC6A7C', motif: 'bubbles', tint: { dark: ['#FFB0A8', '#FFD7A8'], light: ['#C0485A', '#B8692A'] } },
  { id: 'peaks', emoji: '🏔️', hue: 205, dark: ['#202C34', '#0E1318'], light: ['#EFF4F8', '#D5DCE4'], accent: '#6AA7D2', motif: 'clouds', tint: { dark: ['#D6E4F0'], light: ['#7F97AE'] } },
  { id: 'jungle', emoji: '🌴', hue: 128, dark: ['#193B1E', '#0A1C0F'], light: ['#ECFBEE', '#CFEAD6'], accent: '#58E46B', motif: 'leaves', tint: { dark: ['#5FE07A', '#B8F06A'], light: ['#1D8A35', '#5C8A12'] } },
  { id: 'blossom', emoji: '🌸', hue: 332, dark: ['#391B29', '#1B0B10'], light: ['#FAEDF3', '#E8D1D9'], accent: '#E45899', motif: 'petals', tint: { dark: ['#FFB8D6', '#FFE1EC'], light: ['#C23E7A', '#D86A9A'] } },
  { id: 'storm', emoji: '⛈️', hue: 222, dark: ['#212633', '#0E1018'], light: ['#F0F2F7', '#D5D8E4'], accent: '#7D96D8', motif: 'rain', tint: { dark: ['#A9B9E0'], light: ['#56709E'] } },
  { id: 'candy', emoji: '🍭', hue: 312, dark: ['#391B33', '#1B0B16'], light: ['#FAEDF7', '#E8D1E1'], accent: '#E458C8', motif: 'sprinkles', tint: { dark: ['#FF9ECF', '#A8E6FF', '#FFE08A', '#B9F5C4'], light: ['#C2337E', '#1F7FA8', '#9A7300', '#2C8A45'] } },
  { id: 'crystal', emoji: '💎', hue: 268, dark: ['#29193B', '#150A1C'], light: ['#F3ECFB', '#DECFEA'], accent: '#A46CF0', motif: 'crystals', tint: { dark: ['#C9A8FF', '#9CE8FF'], light: ['#6A35B8', '#1F7FA8'] } },
  { id: 'rainbow', emoji: '🌈', hue: 200, dark: ['#1D2F38', '#0C141A'], light: ['#EEF5F9', '#D2DEE7'], accent: '#5CB4E0', motif: 'sparkles', tint: { dark: ['#FF8A8A', '#FFD166', '#5FE3A1', '#58C4FF', '#C38BFF'], light: ['#C2333F', '#A87400', '#0B8F62', '#1273C4', '#7A3DC2'] } },
];

/** 2.1: theme of the winter boards of the daily challenge (18 December to 6 January). */
export const WINTER_THEME: World = {
  id: 'winter',
  emoji: '🎄',
  hue: 214,
  dark: ['#16305C', '#081226'],
  light: ['#EAF4FC', '#C9DDEF'],
  accent: '#7FD4FF',
  motif: 'snow',
  tint: { dark: ['#FFFFFF', '#CFE8FF'], light: ['#5E9CC6', '#7FA9D6'] },
};

/** 3.0: the same around New Year: the village with the clock and the fireworks. */
export const PARTY_THEME: World = { ...WINTER_THEME, id: 'newyear', emoji: '🎆', dark: ['#1B1F5E', '#0A0C2A'], light: ['#8FA6E8', '#DCE4FB'] };

/** Theme of the daily challenge board (not one of the 20 worlds). */
export const DAILY_THEME: World = {
  id: 'daily',
  emoji: '📅',
  hue: 40,
  dark: ['#2A2418', '#110E0A'],
  light: ['#FBF6EA', '#ECE2CC'],
  accent: '#FFC94A',
  motif: 'sparkles',
  tint: { dark: ['#FFD98A', '#FFFFFF'], light: ['#A87400', '#C28A1A'] },
};

/** World number (1, 2, ...) of a level. */
export function worldOf(n: number): number {
  return Math.max(1, Math.ceil(n / WORLD_SIZE));
}

/** Theme of world `w`: after the 20th, the themes come round again. */
export function themeOf(w: number): World {
  return WORLDS[(((w - 1) % WORLDS.length) + WORLDS.length) % WORLDS.length];
}

/** 5.0: a theme by its name. */
export const worldById = (id: string): World | undefined => WORLDS.find((w) => w.id === id);

export function firstLevel(w: number): number {
  return (w - 1) * WORLD_SIZE + 1;
}

export function lastLevel(w: number): number {
  return w * WORLD_SIZE;
}

/** How many worlds the map shows: the 20 themes, more once the player goes past level 400. */
export function worldCount(s: Save): number {
  return Math.max(WORLDS.length, worldOf(s.level));
}

export interface WorldProgress {
  w: number;
  theme: World;
  first: number;
  last: number;
  /** Levels won at least once. */
  done: number;
  stars: number;
  /** Its first level can be played. */
  open: boolean;
  /** All 20 levels won. */
  complete: boolean;
  /** The world of the next level to play. */
  current: boolean;
  /** 'closed' (world not finished), 'ready' (finished, chest not opened yet), 'open'. */
  chest: 'closed' | 'ready' | 'open';
}

export function progressOf(w: number, s: Save): WorldProgress {
  const first = firstLevel(w);
  const last = lastLevel(w);
  let done = 0;
  let stars = 0;
  for (let n = first; n <= last; n++) {
    const k = s.stars[String(n)] ?? 0;
    if (k > 0) done++;
    stars += Math.min(3, Math.max(0, k));
  }
  const complete = done === WORLD_SIZE;
  const opened = !!(s.chests && s.chests[String(w)]);
  return {
    w,
    theme: themeOf(w),
    first,
    last,
    done,
    stars,
    open: s.level >= first,
    complete,
    current: worldOf(s.level) === w,
    chest: opened ? 'open' : complete ? 'ready' : 'closed',
  };
}

/** Colours of a world card, for the current theme. */
export function cardColors(t: World, theme: 'dark' | 'light'): [string, string] {
  return theme === 'dark'
    ? [`hsl(${t.hue}, 40%, 25%)`, `hsl(${(t.hue + 10) % 360}, 42%, 14%)`]
    : [`hsl(${t.hue}, 70%, 92%)`, `hsl(${(t.hue + 8) % 360}, 52%, 83%)`];
}
