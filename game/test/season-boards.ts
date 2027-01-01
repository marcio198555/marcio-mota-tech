// What must not move (season.test.ts): a sum over the boards and tunes of the day of 2026–2029, outside 27 December–6 January.
import { dailyParams, makeDaily } from '../src/levels';
import { dailyLevel } from '../src/long';
import { tuneOfDay } from '../src/tunes';

export const dailyIndex = (y: number, m: number, d: number): number => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000);

function fnv(text: string, h: number): number {
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}

export function dailyBoards(): { params: number; christmas: number } {
  let params = 2166136261;
  let christmas = 2166136261;
  for (let day = 0; day < dailyIndex(2030, 1, 1); day++) {
    const date = new Date(Date.UTC(2026, 0, 1 + day));
    const m = date.getUTCMonth();
    const d = date.getUTCDate();
    if ((m === 11 && d >= 27) || (m === 0 && d <= 6)) continue;
    const p = dailyParams(day);
    params = fnv(JSON.stringify(p) + tuneOfDay(day, p.shape).id, params);
    // the winter days in full, and the board of every 29th day of the rest
    if ((m === 11 && d >= 18) || day % 29 === 0) {
      christmas = fnv(JSON.stringify(makeDaily(day)), christmas);
      for (const step of [0, 1, 2, 3] as const) christmas = fnv(JSON.stringify(dailyLevel(day, true, step)), christmas);
    }
  }
  return { params, christmas };
}
