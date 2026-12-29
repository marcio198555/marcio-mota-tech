// 4.0: the board of the day on the page /daily/: small enough for a phone, the same for everyone with the same date, easy on
// Monday and hard on Sunday. Made by the generator of the game from the date alone; day-seeds.json (tools/site_boards.ts)
// says which of the first 36 tries of a day is the nicest board.
import { generate } from '../game/src/gen';
import type { GenParams } from '../game/src/gen';
import type { Level, ShapeName } from '../game/src/types';
import { rounds } from './board';
import type { Drawn } from './board';
import seeds from './day-seeds.json';

/** Days since 1 January 2026, as in the game (dayIndex in levels.ts). */
export const dayOf = (d: Date): number => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 86400000);
export const dateOf = (day: number): Date => new Date(2026, 0, 1 + day, 12);
/** 0 = Monday. 1 January 2026 was a Thursday. */
export const weekday = (day: number): number => (((day + 3) % 7) + 7) % 7;

/** Monday to Sunday: width, height, shapes by turns, longest arrow, share of arrows that can start. */
const WEEK: [number, number, ShapeName[], number, number][] = [
  [6, 7, ['rect'], 5, 0.36],
  [7, 8, ['rect', 'round', 'heart'], 6, 0.32],
  [8, 9, ['diamond', 'heart', 'rect', 'ellipse'], 7, 0.28],
  [8, 10, ['rect', 'hexagon', 'plus', 'round'], 8, 0.22],
  [9, 11, ['star', 'rect', 'heart', 'ring'], 9, 0.18],
  [10, 12, ['rect', 'hourglass', 'hexagon', 'heart'], 10, 0.13],
  [11, 14, ['rect', 'ellipse', 'rect', 'star'], 11, 0.09],
];
/** Days with a shape of their own (month * 100 + day). */
const FEASTS: Record<number, ShapeName> = { 101: 'snowflake', 214: 'heart', 1224: 'tree', 1225: 'gift', 1226: 'tree', 1231: 'star' };

export function dayParams(day: number, k: number): GenParams {
  const [w0, h0, shapes, lenMax, freeTarget] = WEEK[weekday(day)];
  const date = dateOf(day);
  const feast = FEASTS[(date.getMonth() + 1) * 100 + date.getDate()];
  const w = feast ? Math.max(w0, 11) : w0;
  const h = feast ? Math.max(h0, 12) : h0;
  return { n: 0, w, h, shape: feast ?? shapes[Math.floor((day + 3) / 7) % shapes.length], difficulty: 'normal', lenMin: 2, lenMax, freeTarget, straight: 0.45, seed: day * 97 + k * 7919 + 11 };
}
export const asDrawn = (l: Level): Drawn => {
  const r = rounds(l.w, l.h, l.arrows.map((a) => [a.cells, a.dir]));
  return { w: l.w, h: l.h, a: l.arrows.map((a, i) => [a.cells, a.dir, r[i]]) };
};
export const dayBoard = (day: number): Drawn => asDrawn(generate(dayParams(day, parseInt(seeds.best[day - seeds.first] ?? '0', 36))));
