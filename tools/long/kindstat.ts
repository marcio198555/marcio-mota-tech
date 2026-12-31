import { performance } from 'node:perf_hooks';
import { Board, validateLevel } from '../../game/src/board';
import { journeyLevel } from '../../game/src/long';
import { COMES, spread } from '../../game/src/kinds';
spread.on = true;
for (const step of [1, 2, 3] as const) {
  for (const n of [COMES.ice[step], COMES.ribbon[step], COMES.vane[step], 251, 252, 253, 254, 255, 300, 301, 302, 410]) {
    const t = performance.now();
    const l = journeyLevel(n, true, step, 1);
    const ms = performance.now() - t;
    const c = { ice: 0, rib: 0, vane: 0 };
    for (const a of l.arrows) { if (a.ice) c.ice++; if (a.ribbon !== undefined) c.rib++; if (a.vane) c.vane++; }
    console.log(step, n, l.arrows.length, l.special?.join(','), JSON.stringify(c), ms.toFixed(0) + 'ms', validateLevel(l).join(';') || 'ok');
  }
}
