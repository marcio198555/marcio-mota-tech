// 5.0: difficulty and long life: the chooser's memory, the new boards (solvable, the same for everybody, for ever), what is kept.
import { isSolvable, levelStats, validateLevel } from '../src/board';
import { RULES, setStep, stepOf } from '../src/difficulty';
import type { Step } from '../src/difficulty';
import { makeDaily, makeLevel } from '../src/levels';
import { raftLevel } from '../src/raft';
import { GOALS, STAMPS, roundOf, stamps, tourTick } from '../src/goals';
import * as L from '../src/long';
import { mergeSave } from '../src/store';
import { STRINGS_LONG } from '../src/strings-long';
import type { Level } from '../src/types';

declare const process: { exit(code: number): never };
let bad = 0;
const ok = (cond: boolean, what: string): void => {
  if (!cond) {
    bad++;
    console.log('  FAILED:', what);
  }
};

// the choice of difficulty
{
  const s = mergeSave({});
  ok(stepOf(s, 'daily') === stepOf(s, 'journey'), 'a game not chosen yet follows the journey');
  setStep(s, 'daily', 3);
  setStep(s, 'journey', 0);
  ok(stepOf(s, 'daily') === 3 && stepOf(s, 'pictures') === 0 && s.settings.hard === 0, 'each game remembers its own step');
  ok(RULES.every((r, i) => i === 0 || r.hearts <= RULES[i - 1].hearts), 'harder never gives more hearts');
  // a save of version 4 has neither of the two new things
  const old = JSON.parse(JSON.stringify(mergeSave({}))) as Record<string, unknown>;
  delete old.steps;
  delete old.long;
  const m = mergeSave(old);
  ok(JSON.stringify(m.long) === JSON.stringify(L.freshLong()) && Object.keys(m.steps).length === 0, 'an old save opens');
  const junk = mergeSave({ steps: { a: 9, b: 2 }, long: { master: { '1.0': 'xx', '2.1': '3'.repeat(99) }, arrows: -4, road: { '1': 'a' } } } as never);
  ok(junk.steps.a === undefined && junk.steps.b === 2 && junk.long.master['1.0'] === undefined && junk.long.master['2.1'].length === L.PER_WORLD && junk.long.arrows === 0, 'junk is cleaned');
}

// the boards
const check = (l: Level, what: string): void => {
  const p = validateLevel(l);
  ok(!p.length && isSolvable(l), `${what}: ${p[0] ?? 'cannot be solved'}`);
  ok(levelStats(l).free >= 1, `${what}: nothing can leave`);
};
const sum = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
};
const prints: number[] = [];
for (const step of [0, 1, 2, 3] as Step[]) {
  const set: Level[] = [];
  for (const w of [1, 7, 13, 20]) for (const i of [0, 9, 29]) set.push(L.masterLevel(w, i, step));
  for (const w of [0, 30]) for (let i = 0; i < L.PER_WEEK; i++) set.push(L.weekLevel(w, i, step));
  for (const i of [0, 1, 2, 3, 40, 57, 500, 5000]) set.push(L.endlessLevel(i, step));
  set.forEach((l, i) => check(l, `step ${step} board ${i}`));
  prints.push(sum(JSON.stringify(set)));
  console.log(`long step ${step}: ${set.length} boards, ${Math.round(set.reduce((a, l) => a + levelStats(l).arrows, 0) / set.length)} arrows on average`);
}
// Once a version with these pages is out, these boards are fixed: a change here moves the players' stars onto other boards.
const FIXED: number[] = [3758243786, 938851190, 1008440699, 3815246828];
ok(FIXED.join() === prints.join(), `the boards changed: ${prints.join(', ')}`);
console.log('prints', prints.join(', '));

// the journey: what was played stays, what comes is new and harder
{
  const same = (a: Level, b: Level): boolean => JSON.stringify(a) === JSON.stringify(b);
  for (const step of [0, 1, 2, 3] as Step[]) {
    ok(same(L.journeyLevel(50, true, step, 51), makeLevel(50, true, step)), 'a level played stays');
    ok(same(L.journeyLevel(200, false, step, 1), makeLevel(200, false, step)) === step < 2, `level 200 at step ${step}`); // (without the special arrows: ice, ribbon and weathercock join from level 81)
    const set: Level[] = [1, 2, 3, 10, 27, 100, 201, 400, 777].map((n) => L.journeyLevel(n, true, step, 1));
    set.forEach((l) => check(l, `journey ${l.n} step ${step}`));
    console.log(`journey step ${step}: ${set.map((l) => levelStats(l).arrows).join(' ')} arrows`);
  }
  ok(mergeSave({ level: 57 } as never).newFrom === 57 && mergeSave({}).newFrom === 1 && mergeSave({ level: 57, newFrom: 9 } as never).newFrom === 9, 'where the new boards begin');
  ok(mergeSave({ level: 57, runs: [{ key: 'level 57 1 h3' }] } as never).newFrom === 58, 'a begun board stays');
}

// the board of the day by step, and the rafts
{
  for (const step of [0, 1, 2, 3] as Step[]) {
    for (const day of [360, 365, 371]) check(L.dailyLevel(day, true, step), `daily ${day} step ${step}`);
    for (const n of [1, 9, 30, 60]) check(raftLevel(n, 0, step), `raft ${n} step ${step}`);
  }
  ok(JSON.stringify(L.dailyLevel(400, true, 1)) === JSON.stringify(makeDaily(400, true)), 'the medium daily board stays');
}

// what is collected
{
  const s = L.freshLong();
  ok(L.worldOpen(s, 1) && !L.worldOpen(s, 2), 'only the first world is open at first');
  for (let i = 0; i < L.OPEN_NEXT; i++) L.winMaster(s, 1, i, (i % 4) as Step, 1);
  ok(L.worldOpen(s, 2), 'the next world opens, at whatever steps');
  for (let i = 0; i < L.PER_WORLD; i++) L.winMaster(s, 3, i, 2, i < 15 ? 3 : 2);
  L.winMaster(s, 3, 0, 2, 1);
  ok(L.masterStars(s, 3, 0, 2) === 3, 'stars never get fewer');
  ok(L.laurel(s, 3, 2) === 2 && L.laurels(s) === 1, 'laurel');
  for (let w = 0; w < L.SEASON_WEEKS; w++) for (let i = 0; i < L.PER_WEEK; i++) L.winWeek(s, w, i, 1, 2);
  ok(L.weekBadges(s).length === L.SEASON_WEEKS && L.weekBadge(s, 0) === 1 && L.seasonsWon(s).length === 1, 'week shields and a season');
  ok(L.weekOfDay(L.WEEK0) === 0 && L.weekOfDay(L.WEEK0 + 6) === 0 && L.weekOfDay(L.WEEK0 + 7) === 1 && L.weekOfDay(0) === 0, 'weeks');
  ok(JSON.stringify(L.longSave(JSON.parse(JSON.stringify(s)))) === JSON.stringify(s), 'what is kept comes back as it was');
}

// the grand tour
{
  const s = mergeSave({});
  ok(stamps(s) === 0 && STAMPS === GOALS.length * 8, 'no stamp at the start');
  ok(GOALS.every((g) => g.at.every((n, i) => i === 0 || n > g.at[i - 1])), 'stamps get further apart');
  tourTick(s, 3);
  const round = roundOf(3);
  ok(round.length === 4 && new Set(round).size === 4 && s.tour.week === 3 && !s.tour.got, 'a round of four games');
  for (const g of round) s.tour.top[g.id] = (s.tour.base[g.id] ?? 0) + g.round;
  tourTick(s, 3);
  tourTick(s, 3);
  ok(s.tour.rounds === 1 && s.tour.got, 'a round counts once');
  tourTick(s, 4);
  ok(!s.tour.got && s.tour.rounds === 1, 'the next week starts again');
}

// every language says everything, with the same blanks
{
  const en = STRINGS_LONG.en;
  const holes = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort().join();
  ok(Object.keys(STRINGS_LONG).length === 20, 'twenty languages');
  for (const [lang, d] of Object.entries(STRINGS_LONG)) {
    ok(Object.keys(d).join() === Object.keys(en).join(), `${lang}: keys`);
    for (const k of Object.keys(en)) ok(!!d[k] && holes(d[k]) === holes(en[k]), `${lang}: ${k}`);
  }
}

console.log(bad ? `long: ${bad} FAILED` : 'long: all good');
if (bad) process.exit(1);
