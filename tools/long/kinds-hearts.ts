// 3000 boards with ice, ribbon and weathercock (750 of every step): can each be emptied, how often each kind comes, and
// how many hearts the model players lose (a tap on ice only rings: it is never a mistake). Run: tsx tools/long/kinds-hearts.ts
import { Board } from '../../game/src/board';
import { journeyLevel } from '../../game/src/long';
import { COMES, LATER, spread } from '../../game/src/kinds';
import { RULES } from '../../game/src/difficulty';
import type { Step } from '../../game/src/difficulty';
import { RNG } from '../../game/src/rng';
import { PLAYERS } from './measure';
import type { Level } from '../../game/src/types';

const PER = Number(process.env.KINDS_BOARDS || 750);

/** One go without giving up: the hearts this player would lose on the whole board. */
function lost(level: Level, p: (typeof PLAYERS)[number], seed: number): { hearts: number; stuck: boolean } {
  const rng = new RNG(seed);
  const b = new Board(level);
  b.zen = true;
  let hearts = 0;
  while (b.remaining > 0) {
    const f = b.freeArrows();
    if (!f.length) return { hearts, stuck: true };
    const left = b.remaining;
    const looks = Math.min(left, (left + 1) / (f.length + 1));
    const ids = b.arrows.filter((a) => a && !b.canLeave(a.id) && !b.iceLeft(a.id));
    if (ids.length) {
      const a = ids[rng.int(ids.length)]!;
      const risk = p.err * Math.min(3, looks - 1 + 0.3) * (b.probe(a.id).steps >= 2 ? 2 : 0.6);
      if (rng.chance(Math.min(0.5, risk))) hearts++;
    }
    b.remove(f[rng.int(f.length)]);
  }
  return { hearts, stuck: false };
}

spread.on = !process.env.WITHOUT; // WITHOUT=1: the same levels without the three kinds, to compare
for (const step of [0, 1, 2, 3] as Step[]) {
  const have = { ice: 0, ribbon: 0, vane: 0 };
  const hearts = PLAYERS.map(() => 0);
  const over = PLAYERS.map(() => 0);
  let stuck = 0;
  let any = 0;
  for (let i = 0; i < PER; i++) {
    const n = COMES.ice[step] + i;
    const l = journeyLevel(n, true, step, 1);
    for (const k of LATER) if (l.special?.includes(k)) have[k]++;
    if (LATER.some((k) => l.special?.includes(k))) any++;
    PLAYERS.forEach((p, j) => {
      const r = lost(l, p, i * 13 + j + step * 7919);
      if (r.stuck) stuck++;
      hearts[j] += r.hearts;
      if (r.hearts >= RULES[step].hearts) over[j]++;
    });
  }
  const pc = (x: number) => ((x / PER) * 100).toFixed(1) + '%';
  console.log(`step ${step} (${RULES[step].hearts} hearts): ${PER} boards from level ${COMES.ice[step]}, unsolvable ${stuck}, a new kind on ${pc(any)} (ice ${pc(have.ice)}, ribbon ${pc(have.ribbon)}, weathercock ${pc(have.vane)}); ` +
    PLAYERS.map((p, j) => `${p.name}: ${(hearts[j] / PER).toFixed(2)} hearts a board, out of hearts ${pc(over[j])}`).join(' | '));
}
