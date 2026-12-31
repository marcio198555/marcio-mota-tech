declare const process: { exit(code: number): never };
// 2.0.1 DYNAMIC: tests of Blitz rules and boards, fair taps, winter boards, the music moods
// and the Blitz mission and trophy. Run: tsx test/next.test.ts

import { chooseTap } from '../src/taps';
import type { TapCandidate } from '../src/taps';
import {
  newRush, rushCleared, rushClock, rushExit, rushLevel, rushMistake, rushMult, rushSize, rushTick,
  RUSH_BONUS_MS, RUSH_CAP_MS, RUSH_PENALTY_MS, RUSH_START_MS,
} from '../src/rush';
import { isSolvable, levelStats, validateLevel } from '../src/board';
import { makeDaily, dayIndex } from '../src/levels';
import { winterDay } from '../src/season';
import { WINTER_SHAPES, buildMask } from '../src/shapes';
import { RNG } from '../src/rng';
import { moodOf } from '../src/music';
import { makeMissions, track } from '../src/missions';
import { freshDuel } from '../src/duel';
import { freshIsle } from '../src/isle-code';
import { freshFans } from '../src/fans';
import { TROPHIES, earned } from '../src/trophies';
import { solvesInTime } from '../src/special';
import { STRINGS_NEXT } from '../src/strings-next';

let failures = 0;
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) {
    failures++;
    console.log('FAIL ' + msg);
  }
};

// ---- fair taps -------------------------------------------------------------------------------
const c = (id: number, body: number, head: number, free: boolean): TapCandidate => ({ id, body, head, free });
check(chooseTap([], 0.6).id === -1, 'no arrow near: nothing');
check(chooseTap([c(1, 0.05, 2, false), c(2, 0.3, 2, false)], 0.6).alt === -1, 'a touch right on an arrow is that arrow, no doubt');
check(chooseTap([c(1, 0.05, 2, false), c(2, 0.3, 2, false)], 0.6).id === 1, 'direct touch picks the touched arrow');
check(chooseTap([c(1, 0.3, 2, false), c(2, 0.4, 0.25, false)], 0.6).id === 2, 'a touch near a head counts for that arrow');
{
  const r = chooseTap([c(1, 0.3, 2, false), c(2, 0.38, 2, false)], 0.6);
  check(r.id === 1 && r.alt === 2, 'between two blocked arrows about as close: a doubt, both named');
}
check(chooseTap([c(1, 0.3, 2, false), c(2, 0.38, 2, true)], 0.6).id === 2 && chooseTap([c(1, 0.3, 2, false), c(2, 0.38, 2, true)], 0.6).alt === -1,
  'between a blocked and a free arrow: the free one');
check(chooseTap([c(1, 0.2, 2, false), c(2, 0.7, 2, true)], 0.8).id === 1, 'a free arrow much farther away does not steal a clear touch');
check(chooseTap([c(1, 0.2, 2, false), c(2, 0.62, 2, false)], 0.8).alt === -1, 'two blocked arrows far apart: no doubt');
check(chooseTap([c(1, 0.9, 2, false)], 0.6).id === -1, 'too far from every arrow: nothing');
check(chooseTap([c(1, 0.3, 2, true), c(2, 0.32, 2, true)], 0.6).id === 1, 'two free arrows: the nearest');

// ---- Blitz rules -----------------------------------------------------------------------------
check(rushMult(1) === 1 && rushMult(4) === 1 && rushMult(5) === 2 && rushMult(10) === 3 && rushMult(15) === 4 && rushMult(40) === 4,
  'multiplier ×1, ×2 at 5, ×3 at 10, ×4 from 15');
{
  const r = newRush(7, false);
  check(r.left === RUSH_START_MS, 'a run starts with 60 s');
  rushExit(r, 1);
  rushExit(r, 5);
  check(r.score === 3 && r.bestCombo === 5, 'points per arrow times the multiplier, best combo kept');
  rushMistake(r);
  check(r.left === RUSH_START_MS - RUSH_PENALTY_MS, 'a mistake costs 3 s');
  rushCleared(r);
  check(r.left === RUSH_START_MS - RUSH_PENALTY_MS + RUSH_BONUS_MS && r.boards === 1 && r.index === 1, 'a cleared board gives 5 s and the next board');
  for (let i = 0; i < 20; i++) rushCleared(r);
  check(r.left === RUSH_CAP_MS, 'the clock never goes above 90 s');
  check(!rushTick(r, 1000) && rushTick(r, RUSH_CAP_MS), 'the clock runs out');
  check(r.left === 0 && rushMistake(r), 'never below zero');
  check(rushClock(60000) === '1:00' && rushClock(9001) === '0:10' && rushClock(0) === '0:00', 'clock text');
}
check(rushSize(0) === 5 && rushSize(2) === 6 && rushSize(8) === 9 && rushSize(30) === 9, 'boards grow from 5×5 to 9×9');
{
  let worst = 0;
  let locks = 0;
  for (let seed = 1; seed <= 60; seed++) {
    for (let i = 0; i < 14; i++) {
      const t = Date.now();
      const lvl = rushLevel(i, seed * 7919, true);
      worst = Math.max(worst, Date.now() - t);
      const p = validateLevel(lvl);
      if (p.length) check(false, `blitz board ${seed}/${i}: ${p[0]}`);
      if (!isSolvable(lvl)) check(false, `blitz board ${seed}/${i}: not solvable`);
      if (lvl.arrows.some((a) => a.lock !== undefined)) {
        locks++;
        check(i >= 4 && solvesInTime(lvl), `blitz board ${seed}/${i}: padlock only from the 5th board, and solvable`);
      }
      const st = levelStats(lvl);
      check(st.arrows >= 3 && st.free >= 1, `blitz board ${seed}/${i}: at least 3 arrows and a free one`);
      if (seed === 1) check(JSON.stringify(rushLevel(i, seed * 7919, true).arrows) === JSON.stringify(lvl.arrows), `blitz board ${i}: same seed, same board`);
    }
    check(rushLevel(4, seed, false).arrows.every((a) => a.lock === undefined), 'no padlocks when the player has not met them');
  }
  check(locks > 20, `padlocks appear in later Blitz boards (${locks})`);
  check(worst < 60, `each Blitz board is made quickly (worst ${worst} ms)`);
  console.log(`blitz boards checked (worst ${worst} ms, ${locks} with padlocks)`);
}

// ---- winter boards ---------------------------------------------------------------------------
{
  const first = dayIndex(2026, 12, 18);
  const seen = new Set<string>();
  for (let d = first - 2; d <= first + 22; d++) {
    const lvl = makeDaily(d);
    const winter = winterDay(d);
    if (winter) seen.add(lvl.shape);
    check(winter === (WINTER_SHAPES.indexOf(lvl.shape) >= 0), `daily ${d}: winter shape only during the winter event (${lvl.shape})`);
    check(validateLevel(lvl).length === 0 && isSolvable(lvl) && solvesInTime(lvl), `daily ${d}: valid and solvable`);
    const st = levelStats(lvl);
    if (winter) check(st.arrows >= 25 && st.free >= 2, `winter daily ${d}: a full board (${st.arrows} arrows, ${st.free} free)`);
    check(JSON.stringify(makeDaily(d).arrows) === JSON.stringify(lvl.arrows), `daily ${d}: deterministic`);
  }
  check(seen.size === 3, 'the three winter shapes all come up');
  // The silhouettes themselves: a good share of the box is inside, all in one piece.
  for (const shape of WINTER_SHAPES) {
    for (const [w, h] of [[13, 15], [15, 17], [14, 16]] as const) {
      const m = buildMask(shape, w, h, new RNG(3));
      let n = 0;
      for (const v of m) if (v) n++;
      const share = n / (w * h);
      check(share > 0.38 && share < 0.85, `${shape} ${w}x${h}: fills ${(share * 100).toFixed(0)}% of its box`);
    }
  }
  const j1 = dayIndex(2027, 1, 7);
  check(!winterDay(j1) && WINTER_SHAPES.indexOf(makeDaily(j1).shape) < 0, '7 January is back to the usual shapes');
  console.log('winter dailies checked: ' + Array.from(seen).join(', '));
}

// ---- music moods ------------------------------------------------------------------------------
for (const key of ['home', 'daily', 'rush', ...Array.from({ length: 40 }, (_, i) => 'w' + (i + 1))]) {
  const m = moodOf(key);
  check(m.prog.length === 4 && m.prog.every((d) => d >= 0 && d < 5), `mood ${key}: a chord progression`);
  check(m.root > 150 && m.root < 340 && m.bpm >= 60 && m.bpm <= 110, `mood ${key}: comfortable key and tempo`);
}
check(moodOf('rush').bpm > moodOf('home').bpm + 20, 'Blitz music is livelier');

// ---- mission and trophy ----------------------------------------------------------------------
{
  const save = {
    level: 30,
    settings: { special: true },
    missions: { day: 0, list: [{ kind: 'rush', goal: 25, have: 0, claimed: false }], bonus: false },
    stars: {}, daily: { done: {}, streak: 0, best: 0, last: 0 }, rush: { best: 0, runs: 0 },
    duel: freshDuel(), isle: freshIsle(), fan: freshFans(), // 5.0: the trophies read these too; a stored game always has them
  } as unknown as Parameters<typeof track>[0];
  track(save, { type: 'rush', score: 12, boards: 2, combo: 4, record: true });
  check(save.missions.list[0].have === 12, 'Blitz mission follows the best score of a run');
  const done = track(save, { type: 'rush', score: 31, boards: 5, combo: 9, record: true });
  check(done.length === 1 && save.missions.list[0].have === 25, 'Blitz mission done at its goal');
  let any = false;
  for (let d = 0; d < 60; d++) if (makeMissions(d, save).some((m) => m.kind === 'rush')) any = true;
  check(any, 'Blitz missions come up for a player who has Blitz');
  const fresh = { ...save, level: 5 } as typeof save;
  let early = false;
  for (let d = 0; d < 60; d++) if (makeMissions(d, fresh).some((m) => m.kind === 'rush')) early = true;
  check(!early, 'no Blitz mission before Blitz is open');
  const tr = TROPHIES.find((x) => x.id === 'rush50');
  check(!!tr && !earned(save).has('rush50'), 'Blitz trophy exists, not earned at 0');
  (save as unknown as { rush: { best: number } }).rush.best = 50;
  check(earned(save).has('rush50'), 'Blitz trophy earned at 50 points');
  delete (save as unknown as { rush?: unknown }).rush;
  check(!earned(save).has('rush50'), 'an old save without Blitz data counts 0');
}

// ---- texts ---------------------------------------------------------------------------------------
{
  const keys = Object.keys(STRINGS_NEXT.en);
  for (const lang of ['fr', 'pt', 'es', 'de', 'it']) {
    for (const k of keys) check(!!STRINGS_NEXT[lang][k], `${lang}: text ${k}`);
    check(Object.keys(STRINGS_NEXT[lang]).length === keys.length, `${lang}: no extra texts`);
  }
}

console.log(`${checks} checks`);
if (failures) {
  console.log(`${failures} FAILED`);
  process.exit(1);
}
console.log('ALL OK (next)');


