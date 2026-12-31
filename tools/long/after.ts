// The journey after the change (every board new where it may be: since = 1), with the hearts of each step.
import { journeyLevel } from '../../game/src/long';
import { makeLevel } from '../../game/src/levels';
import { RULES } from '../../game/src/difficulty';
import type { Step } from '../../game/src/difficulty';
import { measure, play, PLAYERS } from './measure';

const avg = (l: number[]): number => l.reduce((a, b) => a + b, 0) / l.length;
for (const s of [0, 1, 2, 3] as Step[]) {
  for (const [a, b] of [[1, 20], [181, 200], [381, 400]]) {
    const set = Array.from({ length: 10 }, (_, i) => journeyLevel(Math.round(a + ((b - a) * i) / 9), true, s, 1));
    const m = set.map((l, i) => measure(l, i + 1));
    console.log(`step ${s} levels ${a}-${b}: arrows ${avg(m.map((x) => x.arrows)).toFixed(0)} depth ${avg(m.map((x) => x.depth)).toFixed(1)} free ${avg(m.map((x) => x.free)).toFixed(2)}`);
  }
  for (const [name, make] of [['before', (n: number) => makeLevel(n, true, s)], ['after', (n: number) => journeyLevel(n, true, s, 1)]] as const) {
    const set = Array.from({ length: 80 }, (_, i) => make(1 + i * 5 + (i % 5)));
    const t = PLAYERS.map((p) => set.map((l, i) => play(l, p, RULES[s].hearts, i + 3)));
    console.log(`ALL 400 step ${s} ${name.padEnd(6)} ` + PLAYERS.map((p, k) => `${p.name} ${((avg(t[k].map((x) => x.secs)) * 400) / 3600).toFixed(1)} h (lost ${avg(t[k].map((x) => x.fails)).toFixed(2)})`).join(' | '));
  }
}
