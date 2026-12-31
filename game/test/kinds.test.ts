declare const process: { exit(code: number): never };
// Ice, ribbon and weathercock: the rules, the generator, no dead ends, hints, taking back. Run: tsx test/kinds.test.ts
// (KINDS_BOARDS=750 boards of every step by default; 3000 for the full run.)

import { Board, validateLevel } from '../src/board';
import { COMES, LATER, MANY_FROM, spread } from '../src/kinds';
import { LANGS, setLanguage, t } from '../src/i18n';
import { makeLevel } from '../src/levels';
import { journeyLevel } from '../src/long';
import { RNG } from '../src/rng';
import type { Arrow, Level } from '../src/types';

declare const performance: { now(): number };
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;

let failures = 0;
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) {
    failures++;
    console.log('FAIL ' + msg);
  }
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ---- the rules, on small boards written by hand ------------------------------------------------
const level = (w: number, h: number, arrows: Arrow[]): Level => ({ n: 1, w, h, shape: 'rect', difficulty: 'easy', seed: 1, arrows, cellCount: w * h });
{
  // ice: arrow 0 (top row) needs one crack, arrow 1 lies under it
  const l = level(3, 3, [
    { id: 0, cells: [0, 1], dir: 1, ice: 1 },
    { id: 1, cells: [3, 4], dir: 1 },
    { id: 2, cells: [6, 7], dir: 1 },
  ]);
  check(validateLevel(l).length === 0, 'ice board is fine: ' + validateLevel(l));
  const b = new Board(l);
  check(b.isFree(0) && !b.canLeave(0) && b.iceLeft(0) === 1, 'ice holds a free arrow');
  check(same(b.remove(2).cracked, []), 'an arrow further away makes no crack');
  const res = b.remove(1);
  check(same(res.cracked, [0]) && same(res.thawed, [0]) && b.canLeave(0), 'the arrow beside it cracks and bursts the ice');
  b.restore(l.arrows[1]);
  check(b.iceLeft(0) === 1 && !b.canLeave(0), 'taking back freezes it again');
  const two = level(3, 3, [{ id: 0, cells: [3, 4], dir: 1, ice: 2 }, { id: 1, cells: [0, 1], dir: 1 }, { id: 2, cells: [6, 7], dir: 1 }]);
  const c = new Board(two);
  const first = c.remove(1);
  check(same(first.cracked, [0]) && !first.thawed.length && c.iceLeft(0) === 1, 'two cracks: the first one shows');
  check(same(c.remove(2).thawed, [0]) && c.canLeave(0), 'the second one bursts it');
  check(validateLevel(level(3, 1, [{ id: 0, cells: [0, 1], dir: 1, ice: 1 }])).length > 0, 'ice without a neighbour is refused');
}
{
  // ribbon: 0 is free, 1 is behind 2
  const l = level(4, 2, [
    { id: 0, cells: [0, 1], dir: 1, ribbon: 1 },
    { id: 1, cells: [4, 5], dir: 1, ribbon: 0 },
    { id: 2, cells: [6, 7], dir: 1 },
  ]);
  check(validateLevel(l).length === 0, 'ribbon board is fine: ' + validateLevel(l));
  const b = new Board(l);
  check(b.isFree(0) && !b.canLeave(0) && !b.canLeave(1) && b.partner(0) === 1, 'tied arrows wait for each other');
  b.remove(2);
  check(b.canLeave(0) && b.canLeave(1), 'both ways free: both may go');
  b.remove(0);
  check(b.canLeave(1) && b.partner(1) === -1, 'the second goes with it');
  check(validateLevel(level(4, 1, [{ id: 0, cells: [0, 1], dir: 1, ribbon: 1 }, { id: 1, cells: [2, 3], dir: 1, ribbon: 0 }])).length > 0, 'a ribbon to an arrow in its own way is refused');
}
{
  // weathercock in the middle, looking right at an arrow
  const l = level(5, 3, [
    { id: 0, cells: [7], dir: 1, vane: true },
    { id: 1, cells: [8, 9], dir: 1 },
    { id: 2, cells: [0, 1], dir: 3 },
    { id: 3, cells: [10, 11], dir: 1 },
  ]);
  check(l.arrows[2].dir === 3 && validateLevel({ ...l, arrows: [l.arrows[0], l.arrows[1], { id: 2, cells: [1, 0], dir: 3 }, l.arrows[3]] }).length === 0, 'weathercock board is fine');
  const b = new Board(l);
  check(b.dirOf(0) === 1 && !b.canLeave(0), 'it looks at an arrow: it waits');
  const res = b.remove(2);
  check(same(res.turned, [0]) && b.dirOf(0) === 2, 'an arrow leaves: a quarter turn, the way of a clock');
  check(b.canLeave(0), 'now it looks down an empty way');
  b.restore(l.arrows[2]);
  check(b.dirOf(0) === 1, 'taking back turns it back');
  b.remove(3);
  b.remove(1);
  check(b.dirOf(0) === 3 && b.remove(0).turned.length === 0 && b.remaining === 1, 'it leaves where it points; its own exit turns nothing');
  const locked = level(5, 1, [{ id: 0, cells: [0], dir: 1, vane: true }, { id: 1, cells: [1, 2], dir: 3 }]);
  locked.arrows[1].cells = [2, 1];
  check(validateLevel(locked).length > 0, 'a weathercock and an arrow that wait for each other are refused');
}

// ---- which boards ------------------------------------------------------------------------------
check(!spread.on, 'the kinds are not handed out until the pictures are approved');
for (const n of [81, 121, 181, 400]) check(same(journeyLevel(n, true, 1, 1).arrows, makeLevel(n, true, 1).arrows) || n > 200, `level ${n}: nothing changes while the switch is off`);
spread.on = true;
for (const step of [0, 1, 2, 3] as const) {
  for (const k of LATER) {
    const n = COMES[k][step];
    const l = journeyLevel(n, true, step, 1);
    check(same(l.special, [k]), `step ${step}, level ${n}: the lesson of ${k} stands alone (${l.special})`);
    check(!journeyLevel(n - 1, true, step, 1).special?.includes(k), `step ${step}: no ${k} before level ${n}`);
  }
}
for (const n of [81, 121, 181, 260]) {
  check(same(journeyLevel(n, true, 1, n + 1).arrows, makeLevel(n, true, 1).arrows) && same(journeyLevel(n, true, 1, n + 1).special, makeLevel(n, true, 1).special), `level ${n} already played: the released board`);
  check(!journeyLevel(n, false, 1, 1).special, `level ${n} with the special arrows switched off: none`);
}

// ---- the generator: every board can be solved, never a dead end --------------------------------
const PER = Number(env.KINDS_BOARDS || 750);
const hinted = (l: Level): boolean => {
  const b = new Board(l);
  let guard = 0;
  while (b.remaining > 0 && guard++ < 2000) {
    const id = b.bestHint();
    if (id < 0) return false;
    const tied = b.partner(id);
    if (b.remove(id).exploded >= 0) return false;
    if (tied >= 0 && b.remove(tied).exploded >= 0) return false;
  }
  return b.remaining === 0;
};
/** Plays at random, only allowed moves: a dead end is a board that stops before it is empty. */
const wander = (l: Level, rng: RNG): { done: boolean; forced: number; moves: number } => {
  const b = new Board(l);
  let forced = 0;
  let moves = 0;
  while (b.remaining > 0) {
    const free = b.freeArrows();
    if (!free.length) return { done: false, forced, moves };
    if (free.length === 1) forced++;
    moves++;
    const id = rng.pick(free);
    const tied = b.partner(id);
    b.remove(id);
    if (tied >= 0) b.remove(tied);
  }
  return { done: true, forced, moves };
};
for (const step of [0, 1, 2, 3] as const) {
  let bad = 0;
  let stuck = 0;
  let lost = 0;
  let forced = 0;
  let moves = 0;
  let worst = 0;
  let total = 0;
  const have = { ice: 0, ribbon: 0, vane: 0 };
  let tooMany = 0;
  for (let i = 0; i < PER; i++) {
    const from = COMES.ice[step];
    const n = from + ((i * 7) % 520);
    const at = performance.now();
    const l = journeyLevel(n, true, step, 1);
    const ms = performance.now() - at;
    total += ms;
    worst = Math.max(worst, ms);
    const problems = validateLevel(l);
    if (problems.length) {
      bad++;
      if (bad < 4) console.log(step, n, problems.slice(0, 3));
    }
    const kinds = l.special ?? [];
    for (const k of LATER) if (kinds.indexOf(k) >= 0) have[k]++;
    if (n < MANY_FROM && kinds.length > 2) tooMany++;
    const bombs = l.arrows.some((a) => a.bomb !== undefined);
    if (!hinted(l)) lost++;
    if (!bombs) {
      const rng = new RNG(n * 31 + step);
      for (let k = 0; k < 4; k++) {
        const w = wander(l, rng);
        if (!w.done) stuck++;
        forced += w.forced;
        moves += w.moves;
      }
    }
  }
  console.log(`step ${step}: ${PER} boards, ice ${have.ice} ribbon ${have.ribbon} weathercock ${have.vane}, forced moves ${((forced / moves) * 100).toFixed(1)}%, ${(total / PER).toFixed(1)} ms a board, worst ${worst.toFixed(0)} ms`);
  check(bad === 0, `step ${step}: ${bad} boards are not right`);
  check(stuck === 0, `step ${step}: ${stuck} dead ends in random play`);
  check(lost === 0, `step ${step}: following the hints fails on ${lost} boards`);
  check(tooMany === 0, `step ${step}: ${tooMany} boards with more than two kinds of trouble before level ${MANY_FROM}`);
  check(have.ice > PER / 20 && have.ribbon > PER / 30 && have.vane > PER / 40, `step ${step}: each kind really comes`);
}
spread.on = false;

// ---- words -------------------------------------------------------------------------------------
for (const lang of Object.keys(LANGS)) {
  setLanguage(lang);
  for (const k of LATER) {
    check(t(`play.tut.${k}.title`) !== `play.tut.${k}.title` && t(`play.tut.${k}.body`) !== `play.tut.${k}.body`, `${lang}: the lesson of ${k} has words`);
    check(lang === 'en' || !/^(Ice|Ribbon|Weathercock)$/.test(t(`play.tut.${k}.title`)), `${lang}: ${k} is translated`);
  }
}

console.log(failures ? `${failures} FAILED of ${checks}` : `all ${checks} checks passed`);
if (failures) process.exit(1);
