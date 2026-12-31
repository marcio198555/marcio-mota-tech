// 2.0.1 PROGRESS: lifetime statistics. The game events (events.ts) update the
// counters in the save; what can be worked out from the progress itself
// (levels, stars, daily challenges, streaks) is read from it, so saves made
// before 2.0 show true numbers from the first day.

import { on } from './events';
import type { GameEvent } from './events';
import { totalStars } from './palettes';
import type { Save } from './store';
import { TROPHIES, earned } from './trophies';
import { WORLD_SIZE, firstLevel } from './worlds';

/** A pause longer than this between two moves is not counted as time played. */
const IDLE_MS = 60000;

let last = 0;

/** Weeks begin on Monday, by the clock of the phone. */
export const weekOf = (now: number): number => Math.floor((Math.floor((now - new Date(now).getTimezoneOffset() * 60000) / 86400000) + 3) / 7);

/** The line of this week (made when the first thing of a week happens). */
function thisWeek(s: Save, now: number): number[] {
  const w = weekOf(now);
  const all = (s.stats.weeks ??= []);
  let row = all.find((r) => r[0] === w);
  if (!row) {
    all.push((row = [w, 0, 0, 0, 0, 0]));
    s.stats.weeks = all.slice(-2);
  }
  return row;
}

/** Arrows out, slips, boards and the longest combo of the week and of the step. */
function tally(s: Save, e: GameEvent, now: number): void {
  if (e.type !== 'exit' && e.type !== 'mistake' && e.type !== 'win') return;
  const w = thisWeek(s, now);
  const steps = e.step === undefined ? null : ((s.stats.steps ??= [0, 1, 2, 3].map(() => [0, 0, 0, 0]))[e.step] ?? null);
  if (e.type === 'exit') {
    w[1]++;
    w[5] = Math.max(w[5], e.combo + 1);
    if (steps) {
      steps[1]++;
      steps[3] = Math.max(steps[3], e.combo + 1);
    }
  } else if (e.type === 'mistake') {
    w[2]++;
    if (steps) steps[2]++;
  } else {
    w[3]++;
    if (steps) steps[0]++;
  }
}

/** Applies one game event to the counters. `now` in ms. Returns true when something changed. */
export function applyEvent(s: Save, e: GameEvent, now: number): boolean {
  const st = s.stats;
  // Time played: the sum of the gaps between moves on a board, each gap capped,
  // so a board left open (or the app in the background) does not count.
  if (e.type === 'start') {
    last = now;
    return false;
  }
  if (last > 0) {
    const gap = Math.max(0, Math.min(IDLE_MS, now - last));
    st.playMs += gap;
    if (gap) thisWeek(s, now)[4] += gap;
    last = e.type === 'win' || e.type === 'fail' ? 0 : now;
  }
  tally(s, e, now);
  switch (e.type) {
    case 'exit':
      st.arrows++;
      st.bestCombo = Math.max(st.bestCombo, e.combo + 1);
      break;
    case 'win':
      if (e.kind === 'daily') st.dailies++;
      else if (e.kind === 'level') st.levels++; // 2.1: hidden pictures are counted in the album
      if (e.mistakes === 0) st.perfect++;
      break;
    case 'hint':
      st.hints++;
      break;
    case 'unlock':
      st.unlocks++;
      break;
    case 'defuse':
      st.defuses++;
      break;
    case 'reveal':
      st.reveals += Math.max(1, e.count || 1);
      break;
    default:
      break;
  }
  return true;
}

/** Listens to the game for good. */
export function trackStats(save: () => Save, persist: () => void): void {
  on((e) => {
    if (applyEvent(save(), e, Date.now())) persist();
  });
}

export interface StatsView {
  levels: number;
  stars: number;
  perfect: number;
  arrows: number;
  bestCombo: number;
  playMs: number;
  dailies: number;
  streak: number;
  best: number;
  shields: number;
  repairs: number;
  unlocks: number;
  reveals: number;
  defuses: number;
  hints: number;
  worlds: number;
  chests: number;
  trophies: number;
  trophiesTotal: number;
  /** Blitz record and runs played. */
  rushBest: number;
  rushRuns: number;
}

export function statsView(s: Save, streakNow: number): StatsView {
  const lv = Object.keys(s.stars).filter((k) => (s.stars[k] ?? 0) > 0);
  let worlds = 0;
  for (let w = 1; firstLevel(w) < s.level; w++) {
    let n = 0;
    for (let k = firstLevel(w); k < firstLevel(w) + WORLD_SIZE; k++) if ((s.stars[String(k)] ?? 0) > 0) n++;
    if (n === WORLD_SIZE) worlds++;
  }
  return {
    levels: lv.length,
    stars: totalStars(s.stars, s.daily.done, s.pics), // 2.1
    perfect: lv.filter((k) => s.stars[k] >= 3).length,
    arrows: s.stats.arrows,
    bestCombo: s.stats.bestCombo,
    playMs: s.stats.playMs,
    dailies: Object.keys(s.daily.done).filter((k) => (s.daily.done[k] ?? 0) > 0).length,
    streak: streakNow,
    best: s.daily.best,
    shields: s.daily.kept.length,
    repairs: s.daily.fixed.length,
    unlocks: s.stats.unlocks,
    reveals: s.stats.reveals,
    defuses: s.stats.defuses,
    hints: s.stats.hints,
    worlds,
    chests: Object.keys(s.chests).filter((k) => s.chests[k]).length,
    trophies: earned(s).size,
    trophiesTotal: TROPHIES.length,
    rushBest: s.rush ? s.rush.best : 0,
    rushRuns: s.rush ? s.rush.runs : 0,
  };
}
