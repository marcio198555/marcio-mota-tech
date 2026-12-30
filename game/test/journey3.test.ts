// 4.0: the 3D journey: every level is the same for everyone, its egg can be solved, and it does not take long to make.

import { makeBox } from '../src/box';
import { boxClay } from '../src/box-shape';
import { LANGS, setLanguage, t } from '../src/i18n';
import { STONES, cellsOf, isThing, journeyToys, level3 } from '../src/journey3';
import { makeLevel } from '../src/levels';
import { STRINGS_BOX } from '../src/strings-box';
import { toyKeys } from '../src/toy-data';

declare const process: { exit(code: number): never };
let bad = 0;
const check = (ok: boolean, what: string): void => {
  if (!ok) {
    bad++;
    console.log('FAIL ' + what);
  }
};
const keys = new Set(toyKeys());
// every toy of the journey can be named in every language
for (const lang of Object.keys(LANGS)) {
  setLanguage(lang);
  for (const k of journeyToys()) check(t('pic.name.' + k) !== 'pic.name.' + k, `${lang}: no name for ${k}`);
}
setLanguage('en');
let slowest = 0;
let all = 0;
let lastHard = 0;
for (const style of ['family', 'pure'] as const) {
  const seen = new Set<string>();
  for (let n = 1; n <= 48; n++) {
    const l = level3(style, n);
    const again = level3(style, n);
    check(JSON.stringify(l) === JSON.stringify(again), `${style} ${n}: the same twice`);
    check(l.shape.lid && l.shape.w >= 3 && l.shape.w <= 7 && l.shape.d >= 3 && l.shape.d <= 7 && l.shape.h >= 3 && l.shape.h <= 7, `${style} ${n}: size`);
    check(keys.has(l.key) && keys.has(l.others[0]) && keys.has(l.others[1]), `${style} ${n}: toys exist`);
    check(new Set([l.key, ...l.others]).size === 3, `${style} ${n}: three different names (${l.key}, ${l.others})`);
    // 4.0.2: the wrong names are of the kind of the right one: somebody among somebodies, a thing among things
    check(l.others.every((o) => isThing(o) === l.what) && isThing(l.key) === l.what, `${style} ${n}: names of one kind (${l.key}, ${l.others})`);
    check(l.stones >= 0 && l.stones < STONES.length, `${style} ${n}: stones`);
    if (n <= journeyToys().length) {
      check(!seen.has(l.key), `${style} ${n}: ${l.key} comes twice before all toys were found`);
      seen.add(l.key);
    }
    const t0 = Date.now();
    const b = makeBox(l.shape, l.seed);
    const ms = Date.now() - t0;
    slowest = Math.max(slowest, ms);
    all += ms;
    check(b.pieces.reduce((s, p) => s + p.cells.length, 0) === cellsOf(l.shape), `${style} ${n}: no hole`);
    check(b.rest().length === b.pieces.length, `${style} ${n}: can be solved`);
    check(b.frees().length >= 1, `${style} ${n}: an arrow is free at the start`);
    check(l.hard === 1 && JSON.stringify(level3(style, n, 1)) === JSON.stringify(l), `${style} ${n}: nothing chosen is medium`);
    if (n === 1) check(cellsOf(l.shape) < 60, `${style}: the first level is small`);
    lastHard = Math.max(lastHard, cellsOf(l.shape));
  }
}
check(lastHard >= 200, `the journey grows to large eggs (${lastHard} cells)`);
// 4.0: the player's own choice of how hard: every egg can be solved, and a harder choice never gives a smaller egg
for (const style of ['family', 'pure'] as const) {
  for (let n = 1; n <= 60; n++) {
    let before = 0;
    for (let pick = 0; pick <= 3; pick++) {
      if (pick === 1 && n > 26) continue; // (medium is the journey itself: checked above)
      const l = level3(style, n, pick);
      check(l.hard === pick, `${style} ${n} pick ${pick}: says how hard it is`);
      const b = makeBox(l.shape, l.seed);
      check(b.rest().length === b.pieces.length && b.frees().length >= 1, `${style} ${n} pick ${pick}: can be solved`);
      check(cellsOf(l.shape) >= before, `${style} ${n} pick ${pick}: not smaller than the easier one`);
      before = cellsOf(l.shape);
    }
  }
}
check(cellsOf(level3('pure', 1, 3).shape) > cellsOf(level3('pure', 1, 0).shape), 'an expert starts with a big ball');
// ... and in the flat game: medium is the game as it always was, the others are other boards of other sizes
for (const n of [1, 4, 9, 20, 45]) {
  const usual = makeLevel(n, false);
  check(JSON.stringify(makeLevel(n, false, 1)) === JSON.stringify(usual), `flat ${n}: medium is the usual board`);
  const sizes = [0, 1, 2, 3].map((h) => {
    const l = makeLevel(n, false, h);
    check(l.arrows.length >= 2, `flat ${n} hard ${h}: has arrows`);
    return l.w * l.h;
  });
  check(sizes[0] <= sizes[1] && sizes[1] <= sizes[2] && sizes[2] <= sizes[3], `flat ${n}: the boards grow with the choice: ${sizes}`);
}
// the texts of 4.0 are complete in every language of the game, with the same blanks to fill
const en = Object.keys(STRINGS_BOX.en);
const blanks = (x: string | undefined): string => ((x ?? '').match(/\{\w+\}/g) ?? []).join();
// (the six languages of i18n.ts and the fourteen that locales.ts adds when the game starts)
const TWENTY = ['en', 'fr', 'pt', 'es', 'de', 'it', 'ja', 'ko', 'zh-cn', 'zh-tw', 'ru', 'uk', 'pl', 'tr', 'nl', 'hi', 'id', 'vi', 'th', 'ar'];
check(Object.keys(LANGS).every((l) => TWENTY.includes(l)), 'every language of the game is on the list of this test');
for (const lang of TWENTY) {
  const own = STRINGS_BOX[lang] ?? {};
  for (const k of en) {
    check(k in own, `${lang}: text ${k} is missing`);
    check(blanks(own[k]) === blanks(STRINGS_BOX.en[k]), `${lang}: text ${k} has other blanks`);
  }
}
check(level3('family', 1).seed !== level3('pure', 1).seed, 'the two styles have their own eggs');

// 4.0: the eggs and their clay are made much faster than at first (tables instead of searching, plain numbers instead of
// lists). A faster way must never change what comes out: the same eggs for everyone, the same clay to the last number.
{
  const fnv = (h: number, x: number): number => Math.imul(h ^ (x >>> 0), 16777619) >>> 0;
  const f32 = new Float32Array(1);
  const u32 = new Uint32Array(f32.buffer);
  // (5.0: the arrows have feathers now: new numbers for the clay; the boards are the same as ever)
  const known: Record<string, number> = {
    'board family 1 1': 2694520905,
    'clay family 1 1': 1149445709,
    'board pure 7 1': 3256918977,
    'clay pure 7 1': 1846042246,
    'board family 20 2': 1774412566,
    'board pure 33 3': 680914027,
  };
  for (const [style, n, pick] of [['family', 1, 1], ['pure', 7, 1], ['family', 20, 2], ['pure', 33, 3]] as const) {
    const l = level3(style, n, pick);
    const b = makeBox(l.shape, l.seed);
    let h = 2166136261;
    for (const p of b.pieces) {
      h = fnv(h, p.dir);
      for (const c of p.cells) h = fnv(h, c + 7);
      h = fnv(h, 9999);
    }
    check(h === known[`board ${style} ${n} ${pick}`], `${style} ${n} (${pick}): the egg is the one it always was (${h})`);
    if (n > 7) continue;
    const t0 = Date.now();
    const c = boxClay(b);
    const ms = Date.now() - t0;
    let g = 2166136261;
    for (const heap of [c.slabs, c.rods, c.shade]) {
      for (const v of heap.v) {
        f32[0] = v;
        g = fnv(g, u32[0]);
      }
      for (const i of heap.i) g = fnv(g, i);
    }
    check(g === known[`clay ${style} ${n} ${pick}`], `${style} ${n} (${pick}): its clay is the one it always was (${g})`);
    check(ms < 1500, `${style} ${n}: the clay is made quickly (${ms} ms)`);
  }
  // the biggest egg of the journey: made in a time a phone can wait for (this machine is several times faster than a phone)
  const big = level3('pure', 32);
  const t0 = Date.now();
  const board = makeBox(big.shape, big.seed);
  const t1 = Date.now();
  const clay = boxClay(board);
  const t2 = Date.now();
  check(t1 - t0 < 400 && t2 - t1 < 1200, `the biggest egg is made quickly (board ${t1 - t0} ms, clay ${t2 - t1} ms, ${clay.slabs.points} points)`);
  console.log(`   biggest egg: board ${t1 - t0} ms, clay ${t2 - t1} ms`);
}
console.log(bad ? `${bad} FAILED` : `journey3: 96 levels ok, slowest ${slowest} ms, all ${all} ms`);
if (bad) process.exit(1);
