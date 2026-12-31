// 5.0: the champions of the races against the clock. Nobody has to record them: the rules drive one perfect race when the circuit is
// loaded (a few hundredths of a second), and that is the time for gold; silver and bronze are the same drive, a little slower.

import type { CourseInfo } from './course-data';
import { Race, still } from './kart';
import { Tape } from './kart-ghost';
import type { Ghost } from './kart-ghost';
import type { Road } from './kart-road';

export type Medal = 1 | 2 | 3;
/** How much slower than the perfect race: gold, silver, bronze. */
export const SLOWER: Record<Medal, number> = { 1: 1.015, 2: 1.07, 3: 1.15 };
/** Who drives it. */
const WHO: Record<Medal, { toy: string; car: string }> = { 1: { toy: 'lion', car: 'golden' }, 2: { toy: 'panda', car: 'shark' }, 3: { toy: 'penguin', car: 'duck' } };
/** Golden arrows for a medal that is won for the first time. */
export const MEDAL_PRIZE: Record<Medal, number> = { 1: 40, 2: 20, 3: 10 };

const kept = new Map<string, Ghost>();

/** The perfect race on this circuit in this class; null when the rules never came to an end. */
export function champion(info: CourseInfo, road: Road, speed: number): Ghost | null {
  const id = `${info.id}.${speed}`;
  const old = kept.get(id);
  if (old) return old;
  const race = new Race({ road, start: info.start, laps: info.laps, items: [], pads: info.pads, coins: [], speed, skill: 1, help: 0.5, seed: 3, plain: true, drivers: [{ toy: WHO[1].toy, car: WHO[1].car, person: false }] });
  const tape = new Tape();
  const k = race.karts[0];
  for (let i = 0; i < 60 * 300 && k.done === null; i++) {
    race.step(still);
    race.events.length = 0;
    if (race.t > 0) tape.add(race.t, k.way, k.u, k.h, k.psi + k.skew);
  }
  if (k.done === null) return null;
  const g = tape.ghost(Math.round(k.done * 1000), k.car, k.toy, info.laps * road.L);
  kept.set(id, g);
  return g;
}

/** Milliseconds for a medal. */
export const goal = (best: Ghost, m: Medal): number => Math.round(best.ms * SLOWER[m]);

/** What a time is worth: 1 gold, 2 silver, 3 bronze, 0 nothing yet. */
export function medalOf(best: Ghost, ms: number): Medal | 0 {
  for (const m of [1, 2, 3] as const) if (ms > 0 && ms <= goal(best, m)) return m;
  return 0;
}

/** The champion of a medal: the perfect drive, played as much slower as it needs to be. */
export const rivalFor = (best: Ghost, m: Medal): Ghost => ({ ...best, ...WHO[m], ms: goal(best, m), slow: SLOWER[m] });
