// Trophies: long-term goals worked out from the saved progress, so nothing new
// has to be recorded and old saves already count.

import type { Save } from './store';
import { totalStars } from './palettes';
import { winterWins } from './season'; // 2.0.1 PROGRESS
import { painted } from './album'; // 2.1
import { CUP, beaten } from './duel'; // 5.0
import { SIZES } from './fans';
import { GARAGE } from './kart-save';

export interface Trophy {
  id: string;
  /** Text key (trophy.<kind>), with {n} replaced by the goal. */
  kind: 'first' | 'levels' | 'perfect' | 'daily1' | 'daily' | 'streak' | 'stars' | 'rush' | 'winter' | 'picture' | 'duel' | 'cup' | 'isle' | 'games' | 'tower' | 'gold' | 'clean' | 'giant' | 'race1' | 'race' | 'cars' | 'prix'; // 5.0: the last twelve; 2.0.1 DYNAMIC: rush; 2.0.1 PROGRESS: winter; 2.1: picture
  /** 2.0.1 PROGRESS: text key when it is not trophy.<kind>. */
  key?: string;
  /** Target value. */
  goal: number;
  /** Current value for this save. */
  value: (s: Save) => number;
}

const levelsDone = (s: Save) => Math.max(0, s.level - 1);
const perfect = (s: Save) => Object.keys(s.stars).filter((k) => s.stars[k] >= 3).length;
const dailies = (s: Save) => Object.keys(s.daily.done).length;
const bestStreak = (s: Save) => s.daily.best;
const stars = (s: Save) => totalStars(s.stars, s.daily.done, s.pics); // 2.1: picture stars
const rushBest = (s: Save) => (s.rush ? s.rush.best : 0); // 2.0.1 DYNAMIC:

// 5.0
const sum = (l: readonly (number | null | undefined)[]): number => l.reduce<number>((a, b) => a + (b ?? 0), 0);
const giants = (s: Save) => sum([0, 1, 2, 3].map((g) => s.fan.free.done[`${SIZES.length - 1}-${g}`]));

/** 5.0: cups of the Grand Prix won, every class counts. */
const golds = (s: Save) => Object.values(s.kart.cups).filter((p) => p === 1).length;

export const TROPHIES: readonly Trophy[] = [
  { id: 'first', kind: 'first', goal: 1, value: levelsDone },
  { id: 'lv10', kind: 'levels', goal: 10, value: levelsDone },
  { id: 'lv50', kind: 'levels', goal: 50, value: levelsDone },
  { id: 'lv100', kind: 'levels', goal: 100, value: levelsDone },
  { id: 'lv250', kind: 'levels', goal: 250, value: levelsDone },
  { id: 'lv500', kind: 'levels', goal: 500, value: levelsDone },
  { id: 'perfect10', kind: 'perfect', goal: 10, value: perfect },
  { id: 'perfect100', kind: 'perfect', goal: 100, value: perfect },
  { id: 'daily1', kind: 'daily1', goal: 1, value: dailies },
  { id: 'daily30', kind: 'daily', goal: 30, value: dailies },
  { id: 'streak7', kind: 'streak', goal: 7, value: bestStreak },
  { id: 'streak30', kind: 'streak', goal: 30, value: bestStreak },
  { id: 'stars100', kind: 'stars', goal: 100, value: stars },
  { id: 'stars500', kind: 'stars', goal: 500, value: stars },
  { id: 'rush50', kind: 'rush', goal: 50, value: rushBest }, // 2.0.1 DYNAMIC: Blitz trophy
  // 2.1: hidden pictures
  { id: 'pic1', kind: 'picture', key: 'pic.trophy.first', goal: 1, value: painted },
  { id: 'pic10', kind: 'picture', key: 'pic.trophy.n', goal: 10, value: painted },
  { id: 'pic30', kind: 'picture', key: 'pic.trophy.n', goal: 30, value: painted },
  { id: 'pic60', kind: 'picture', key: 'pic.trophy.n', goal: 60, value: painted },
  // 2.0.1 PROGRESS: winter trophy: 12 daily challenges of the winter event won.
  // 5.0: duels, the island, the challenges
  { id: 'duel1', kind: 'duel', goal: 1, value: (s) => s.duel.won },
  { id: 'cup12', kind: 'cup', goal: CUP.length, value: (s) => beaten(s.duel) },
  { id: 'isle20', kind: 'isle', goal: 20, value: (s) => s.isle.here.length },
  { id: 'games30', kind: 'games', goal: 30, value: (s) => sum(s.isle.raft.stars) + sum(s.isle.race.stars) },
  { id: 'tower10', kind: 'tower', goal: 10, value: (s) => s.fan.tower.best },
  { id: 'tower50', kind: 'tower', goal: 50, value: (s) => s.fan.tower.best },
  { id: 'tower100', kind: 'tower', goal: 100, value: (s) => s.fan.tower.best },
  { id: 'gold10', kind: 'gold', goal: 10, value: (s) => Object.keys(s.fan.gold.stars).length },
  { id: 'gold50', kind: 'gold', goal: 50, value: (s) => Object.keys(s.fan.gold.stars).length },
  { id: 'gold100', kind: 'gold', goal: 100, value: (s) => Object.keys(s.fan.gold.stars).length },
  { id: 'clean100', kind: 'clean', goal: 100, value: (s) => s.fan.clean.best },
  { id: 'clean400', kind: 'clean', goal: 400, value: (s) => s.fan.clean.best },
  { id: 'giant', kind: 'giant', goal: 1, value: giants },
  // the races
  { id: 'race1', kind: 'race1', goal: 1, value: (s) => s.kart.wins },
  { id: 'race25', kind: 'race', goal: 25, value: (s) => s.kart.wins },
  { id: 'race100', kind: 'race', goal: 100, value: (s) => s.kart.wins },
  { id: 'prix1', kind: 'prix', goal: 1, value: (s) => golds(s) },
  { id: 'prix6', kind: 'prix', goal: 6, value: (s) => golds(s) },
  { id: 'cars10', kind: 'cars', goal: GARAGE.length, value: (s) => s.kart.cars.length },
  { id: 'winter12', kind: 'winter', key: 'social.trophy.winter', goal: 12, value: (s) => winterWins(s.daily.done) },
];

/** How far a trophy is; a save from long ago may lack a part of the game: 0. */
export function worth(tr: Trophy, s: Save): number {
  try {
    return tr.value(s) || 0;
  } catch {
    return 0;
  }
}

export function earned(s: Save): Set<string> {
  const out = new Set<string>();
  for (const tr of TROPHIES) if (worth(tr, s) >= tr.goal) out.add(tr.id);
  return out;
}
