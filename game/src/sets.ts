// 5.0: collections. Outfits for the flat boards: a set is arrows of one stuff (gl.ts), a slab with its relief and trim
// (view.ts plate), a sound when an arrow goes and what it leaves behind. Each is earned by playing: nothing is bought,
// nothing is drawn by chance, nothing runs out. What is worn is kept with the other fan things (fans.ts).

import { allSteps } from './fans';
import type { MATS, Slab, Stuff } from './stuffs';
import type { Theme } from './view';
import type { Save } from './store';

/** What an arrow sounds like when it goes (audio.ts). */
export type Voice = 'leather' | 'wood' | 'glass' | 'stone' | 'chalk' | 'metal' | 'thread' | 'ink' | 'neon' | 'stars';
/** What it leaves behind (view.ts). */
export type Leave = 'stitch' | 'chip' | 'petal' | 'flake' | 'dust' | 'spark' | 'thread' | 'blot' | 'streak' | 'star';
/** What a player has done, as far as the sets ask. */
export type Deed = 'levels' | 'gold' | 'daily' | 'tower' | 'perfect' | 'clean' | 'combo' | 'arrows';

/** The band around the face of a slab: its two colours, dashed (stitches) or not, its width in cells. */
export interface Trim {
  a: string;
  b: string;
  dash: boolean;
  w: number;
}

export interface SetLook {
  id: string;
  arrows: keyof typeof MATS;
  /** The four colours by direction: they still say which way an arrow flies. */
  dirs: readonly [string, string, string, string];
  /** All arrows in one colour (ink, chalk …) keep their four colours too, only closer ones. */
  slab: Slab;
  /** A pale slab: soft shadows, dark dots. */
  pale?: boolean;
  tile: string;
  deep: number;
  cells: number;
  shine?: readonly [string, number];
  glow?: number;
  /** The raised frame, if it is of another stuff than the face. */
  frame?: readonly [string, string];
  trim: Trim;
  voice: Voice;
  leave: Leave;
  need: readonly [Deed, number];
}

const slab = (a: string, b: string, lip: string, rim: string, dot: string): Slab => ({ plate: [a, b], lip, rim, dot });

export const SETS: readonly SetLook[] = [
  { id: 'leather', arrows: 'leather', dirs: ['#4F8FA8', '#D89A45', '#B4483E', '#7D9A52'], slab: slab('#4A2F22', '#33201A', '#170C08', 'rgba(255,214,170,0.40)', 'rgba(255,220,180,0.20)'),
    tile: 'leather', deep: 0.62, cells: 4.5, trim: { a: '#F3DDB4', b: '#C9A76F', dash: true, w: 0.075 }, voice: 'leather', leave: 'stitch', need: ['levels', 5] },
  { id: 'walnut', arrows: 'wood', dirs: ['#8FB0B8', '#E2B368', '#B8563C', '#97A055'], slab: slab('#3F2616', '#29170C', '#130903', 'rgba(244,200,140,0.42)', 'rgba(244,206,150,0.20)'),
    tile: 'plank', deep: 0.52, cells: 7, frame: ['#8A5730', '#5C351B'], trim: { a: '#FFE3A0', b: '#A8792F', dash: false, w: 0.06 }, voice: 'wood', leave: 'chip', need: ['levels', 15] },
  { id: 'porcelain', arrows: 'porcelain', dirs: ['#2F63C4', '#E08A2E', '#C43D63', '#2E8F78'], slab: slab('#FBF8F0', '#E9E4D8', '#B8B1A2', '#FFFFFF', 'rgba(50,80,150,0.24)'), pale: true,
    tile: 'petals', deep: 0.22, cells: 7, frame: ['#3E6CC0', '#28488A'], trim: { a: '#FFE9B0', b: '#C79A3A', dash: false, w: 0.055 }, voice: 'glass', leave: 'petal', need: ['daily', 3] },
  { id: 'embroidery', arrows: 'thread', dirs: ['#2E6FA8', '#D9921E', '#BF3B52', '#4B8A4A'], slab: slab('#F3E8D2', '#E3D1B0', '#B59C74', '#FFFCF2', 'rgba(130,90,40,0.28)'), pale: true,
    tile: 'linen', deep: 0.46, cells: 5, frame: ['#C98F5A', '#9A6434'], trim: { a: '#D2445A', b: '#A12D44', dash: true, w: 0.085 }, voice: 'thread', leave: 'thread', need: ['gold', 9] },
  { id: 'slate', arrows: 'chalk', dirs: ['#A9DCF5', '#FBE39A', '#F7A9B5', '#B7E8B0'], slab: slab('#313A42', '#232A31', '#101418', 'rgba(220,232,240,0.30)', 'rgba(230,240,250,0.18)'),
    tile: 'shale', deep: 0.40, cells: 8, frame: ['#B98451', '#82552F'], trim: { a: 'rgba(245,248,250,0.55)', b: 'rgba(245,248,250,0.30)', dash: false, w: 0.03 }, voice: 'chalk', leave: 'dust', need: ['clean', 40] },
  { id: 'marble', arrows: 'gilt', dirs: ['#1D5F8F', '#8E5BB0', '#B0243F', '#16734F'], slab: slab('#F6F4F1', '#E2DEDA', '#ABA49B', '#FFFFFF', 'rgba(120,95,40,0.26)'), pale: true,
    tile: 'veins', deep: 0.34, cells: 9, trim: { a: '#FFE9A8', b: '#B8862B', dash: false, w: 0.10 }, voice: 'stone', leave: 'flake', need: ['perfect', 20] },
  { id: 'ink', arrows: 'ink', dirs: ['#1F4E8C', '#B4590F', '#A32645', '#1E6B4C'], slab: slab('#FBF4E2', '#F0E3C4', '#BFA77A', '#FFFDF5', 'rgba(90,60,30,0.24)'), pale: true,
    tile: 'paper', deep: 0.30, cells: 8, frame: ['#3A2A20', '#241812'], trim: { a: '#C9372C', b: '#8F1F18', dash: false, w: 0.045 }, voice: 'ink', leave: 'blot', need: ['daily', 10] },
  { id: 'steel', arrows: 'steel', dirs: ['#5CC8FF', '#FFC14D', '#FF6F79', '#63E0A4'], slab: slab('#2C333F', '#1C212B', '#0A0D13', 'rgba(200,220,255,0.44)', 'rgba(200,220,255,0.18)'),
    tile: 'hull', deep: 0.58, cells: 7, frame: ['#8D9AAE', '#545F72'], trim: { a: '#EAF1FF', b: '#7E8BA0', dash: true, w: 0.09 }, voice: 'metal', leave: 'spark', need: ['tower', 10] },
  { id: 'neon', arrows: 'light', dirs: ['#27E9FF', '#FFE83D', '#FF3DBE', '#46FF8A'], slab: slab('#130C2C', '#0A0619', '#04020B', 'rgba(120,220,255,0.75)', 'rgba(190,160,255,0.18)'),
    tile: 'grid', deep: 0.40, cells: 4, shine: ['#38B6FF', 0.45], glow: 0.9, trim: { a: '#FF6AD5', b: '#6AE8FF', dash: false, w: 0.055 }, voice: 'neon', leave: 'streak', need: ['combo', 20] },
  { id: 'night', arrows: 'star', dirs: ['#8FD8FF', '#FFDB7A', '#FF97C1', '#93F2C4'], slab: slab('#17245A', '#0B1233', '#04071A', 'rgba(190,206,255,0.55)', 'rgba(210,220,255,0.16)'),
    tile: 'sky', deep: 0.34, cells: 9, shine: ['#FFF3D0', 1], glow: 0.55, trim: { a: '#FFE7A6', b: '#B98E3E', dash: false, w: 0.05 }, voice: 'stars', leave: 'star', need: ['arrows', 3000] },
];

export const setById = (id: string): SetLook | null => SETS.find((s) => s.id === id) ?? null;

export function done(s: Save, deed: Deed): number {
  switch (deed) {
    case 'levels':
      return Math.max(s.stats.levels, s.wins);
    case 'gold':
      return allSteps(s.fan, 'gold').reduce((n, g) => n + Object.values(g.stars).reduce((a, b) => a + b, 0), 0);
    case 'daily':
      return Math.max(s.stats.dailies, Object.keys(s.daily.done).length);
    case 'tower':
      return Math.max(...allSteps(s.fan, 'tower').map((x) => x.best));
    case 'perfect':
      return Math.max(s.stats.perfect, Object.values(s.stars).filter((n) => n >= 3).length);
    case 'clean':
      return Math.max(...allSteps(s.fan, 'clean').map((x) => x.best));
    case 'combo':
      return s.stats.bestCombo;
    case 'arrows':
      return s.stats.arrows;
  }
}

/** Once earned, a set stays: what it asks for only grows, and `told` remembers it too. */
export const opened = (s: Save, set: SetLook): boolean => s.fan.told.indexOf(set.id) >= 0 || done(s, set.need[0]) >= set.need[1];

/** The set that is worn, if it is one that is open. */
export function worn(s: Save): SetLook | null {
  const set = setById(s.fan.worn);
  return set && opened(s, set) ? set : null;
}

/** The first set that has opened and was not told yet; it is told from now on. */
export function news(s: Save): SetLook | null {
  const set = SETS.find((x) => s.fan.told.indexOf(x.id) < 0 && done(s, x.need[0]) >= x.need[1]);
  if (set) s.fan.told.push(set.id);
  return set ?? null;
}

/** The colours of a board in a set. `mono`: the player wants all arrows alike. */
export function setTheme(base: Theme, set: SetLook): Theme {
  const stuff: Stuff = { arrows: set.arrows, glow: set.glow, tile: set.tile, deep: [set.deep, set.deep], cells: set.cells, shine: set.shine, dark: set.slab };
  return {
    ...base,
    ...set.slab,
    dirs: set.dirs,
    mono: set.pale ? '#3B4560' : '#E9EEF8',
    quiet: set.pale ? '#8C93A6' : '#77829B',
    ink: set.pale ? '#243056' : base.ink,
    spark: [...set.dirs, set.trim.a],
    drop: set.pale ? 'rgba(40,30,20,0.30)' : base.drop,
    stuff,
    deep: set.deep,
    set,
  };
}
