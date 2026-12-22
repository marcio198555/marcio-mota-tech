// Trophies: long-term goals worked out from the saved progress, so nothing new
// has to be recorded and old saves already count.

import type { Save } from './store';
import { totalStars } from './palettes';
import { winterWins } from './season'; // 2.0.1 PROGRESS
import { painted } from './album'; // 2.1

export interface Trophy {
  id: string;
  /** Text key (trophy.<kind>), with {n} replaced by the goal. */
  kind: 'first' | 'levels' | 'perfect' | 'daily1' | 'daily' | 'streak' | 'stars' | 'rush' | 'winter' | 'picture'; // 2.0.1 DYNAMIC: rush; 2.0.1 PROGRESS: winter; 2.1: picture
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
  { id: 'winter12', kind: 'winter', key: 'social.trophy.winter', goal: 12, value: (s) => winterWins(s.daily.done) },
];

export function earned(s: Save): Set<string> {
  const out = new Set<string>();
  for (const tr of TROPHIES) if (tr.value(s) >= tr.goal) out.add(tr.id);
  return out;
}
