// 4.0: the 3D journey: every level is the same for everyone, its egg can be solved, and it does not take long to make.

import { makeBox } from '../src/box';
import { LANGS, setLanguage, t } from '../src/i18n';
import { STONES, cellsOf, journeyToys, level3 } from '../src/journey3';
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
    if (n === 1) check(l.hard === 0, `${style}: the first level is easy`);
    lastHard = Math.max(lastHard, l.hard);
  }
}
check(lastHard === 3, 'the journey reaches expert');
// the texts of 4.0 are complete in every language of the game, with the same blanks to fill
const en = Object.keys(STRINGS_BOX.en);
const blanks = (x: string | undefined): string => ((x ?? '').match(/\{\w+\}/g) ?? []).join();
for (const lang of Object.keys(LANGS)) {
  const own = STRINGS_BOX[lang] ?? {};
  for (const k of en) {
    check(k in own, `${lang}: text ${k} is missing`);
    check(blanks(own[k]) === blanks(STRINGS_BOX.en[k]), `${lang}: text ${k} has other blanks`);
  }
}
check(level3('family', 1).seed !== level3('pure', 1).seed, 'the two styles have their own eggs');
console.log(bad ? `${bad} FAILED` : `journey3: 96 levels ok, slowest ${slowest} ms, all ${all} ms`);
if (bad) process.exit(1);
