// Missions of the day: three small goals per calendar day, the same for every
// player on a given day (seeded by the day index). Each one claimed gives a
// hint, and claiming all three gives a bonus. Progress comes from the game
// events (events.ts), so the play code never has to know about missions.

import type { Sign } from './signs'; // 5.0
import type { GameEvent } from './events';
import { INTRO } from './mechanics';
import { RUSH_UNLOCK } from './rush'; // 2.0.1 DYNAMIC:
import { hash32, RNG } from './rng';
import type { Mission, Save } from './store';

export type MissionKind = 'levels' | 'perfect' | 'combo' | 'arrows' | 'daily' | 'stars' | 'unlock' | 'reveal' | 'defuse' | 'rush' | 'kartday'; // 2.0.1 DYNAMIC: rush

const KINDS: readonly MissionKind[] = ['levels', 'perfect', 'combo', 'arrows', 'daily', 'stars', 'unlock', 'reveal', 'defuse', 'rush', 'kartday']; // 2.0.1 DYNAMIC: rush

/** Hints for each claimed mission, and once all three are claimed. */
export const MISSION_REWARD = 1;
export const MISSION_BONUS = 2;
/** Stock of hints never goes above this (chests and missions may go past the usual 9). */
export const HINT_CAP = 99;

export const MISSION_SIGN: Record<string, Sign> = {
  levels: 'flag',
  perfect: 'perfect',
  combo: 'blitz',
  arrows: 'arrow',
  daily: 'daily',
  stars: 'star',
  unlock: 'unlock',
  reveal: 'mystery',
  defuse: 'bomb',
  rush: 'clock', // 2.0.1 DYNAMIC:
  kartday: 'flag',
};

/** Padlocks, mystery arrows and bombs only once the player has met them (and kept them on). */
export function eligible(kind: string, s: Save): boolean {
  const special = s.settings.special !== false;
  if (kind === 'unlock') return special && s.level > INTRO.lock;
  if (kind === 'reveal') return special && s.level > INTRO.fog;
  if (kind === 'defuse') return special && s.level > INTRO.bomb;
  if (kind === 'rush') return s.level >= RUSH_UNLOCK + 2; // 2.0.1 DYNAMIC: Blitz known for a while
  if (kind === 'kartday') return (s.kart?.races ?? 0) > 0; // the race of the day: for whoever has raced
  return KINDS.indexOf(kind as MissionKind) >= 0;
}

function goalOf(kind: MissionKind, day: number, s: Save): number {
  const rng = new RNG(hash32(day, KINDS.indexOf(kind), 0x6d155));
  const beginner = s.level < 25;
  switch (kind) {
    case 'levels':
      return rng.range(2, 5);
    case 'perfect':
      return rng.range(1, 3);
    case 'combo':
      return beginner ? 5 : rng.range(5, 10);
    case 'arrows':
      return beginner ? 60 : 60 + 10 * rng.range(0, 14);
    case 'daily':
      return 1;
    case 'stars':
      return rng.range(5, 12);
    case 'unlock':
      return rng.range(2, 5);
    case 'reveal':
      return rng.range(4, 10);
    case 'defuse':
      return rng.range(1, 3);
    case 'rush': // 2.0.1 DYNAMIC:
      return beginner ? 15 : 5 * rng.range(4, 8);
  }
  return 1;
}

/** The three missions of a day for this player. Same day and same stage of the game: same missions. */
export function makeMissions(day: number, s: Save): Mission[] {
  const order = new RNG(hash32(day, 0x3a1551)).shuffle(KINDS.slice());
  const picked = order.filter((k) => eligible(k, s)).slice(0, 3);
  return picked.map((kind) => ({ kind, goal: goalOf(kind, day, s), have: 0, claimed: false }));
}

/** New day, new missions. Returns true when the list was replaced. */
export function ensureDay(s: Save, day: number): boolean {
  const m = s.missions;
  if (m && m.day === day && Array.isArray(m.list) && m.list.length) return false;
  s.missions = { day, list: makeMissions(day, s), bonus: false };
  return true;
}

export function done(m: Mission): boolean {
  return m.have >= m.goal;
}

/** Missions finished and not claimed yet. */
export function claimable(s: Save): number {
  return s.missions.list.filter((m) => done(m) && !m.claimed).length;
}

export function finished(s: Save): number {
  return s.missions.list.filter(done).length;
}

/** Applies one game event. Returns the indices of the missions it just finished. */
export function track(s: Save, e: GameEvent): number[] {
  const out: number[] = [];
  const list = s.missions.list;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (done(m)) continue;
    let add = 0;
    switch (m.kind) {
      case 'levels':
        if (e.type === 'win' && e.kind === 'level') add = 1;
        break;
      case 'perfect':
        if (e.type === 'win' && e.mistakes === 0) add = 1;
        break;
      case 'combo':
        if (e.type === 'exit') m.have = Math.max(m.have, e.combo + 1);
        break;
      case 'arrows':
        if (e.type === 'exit') add = 1;
        break;
      case 'daily':
        if (e.type === 'win' && e.kind === 'daily' && e.live) add = 1;
        break;
      case 'stars':
        if (e.type === 'win') add = e.stars;
        break;
      case 'unlock':
        if (e.type === 'unlock') add = 1;
        break;
      case 'reveal':
        if (e.type === 'reveal') add = Math.max(0, e.count | 0);
        break;
      case 'defuse':
        if (e.type === 'defuse') add = 1;
        break;
      case 'kartday':
        if (e.type === 'kartday') add = 1;
        break;
      case 'rush': // 2.0.1 DYNAMIC: best score of a finished Blitz run
        if (e.type === 'rush') m.have = Math.max(m.have, e.score);
        break;
    }
    m.have = Math.min(m.goal, m.have + add);
    if (done(m)) out.push(i);
  }
  return out;
}

export interface ClaimResult {
  hints: number;
  /** All three are now claimed: the bonus was added too. */
  bonus: boolean;
}

/** Collects the reward of mission `i`. */
export function claim(s: Save, i: number): ClaimResult {
  const ms = s.missions;
  const m = ms.list[i];
  if (!m || !done(m) || m.claimed) return { hints: 0, bonus: false };
  m.claimed = true;
  let gain = MISSION_REWARD;
  let bonus = false;
  if (!ms.bonus && ms.list.every((x) => x.claimed)) {
    ms.bonus = true;
    bonus = true;
    gain += MISSION_BONUS;
  }
  const before = s.hints;
  s.hints = Math.min(HINT_CAP, s.hints + gain);
  return { hints: s.hints - before, bonus };
}
