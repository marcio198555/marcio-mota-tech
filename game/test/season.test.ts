// 5.0: Christmas is 18–26 December, New Year 27 December–1 January, and from 2 January nothing seasonal is shown.
// The boards and tunes of the day outside 27 December–6 January are those of before that change, bit for bit.
import { dailyIndex, dailyBoards } from './season-boards';

declare const process: { exit(code: number): never; env: Record<string, string | undefined> };
let bad = 0;
const ok = (cond: boolean, what: string): void => {
  if (!cond) {
    bad++;
    console.log('  FAILED:', what);
  }
};
import { heldBack, partyDay, winterDay, winterEvent, winterWins } from '../src/season';
import { WINTER_SHAPES } from '../src/shapes';
import { dailyParams } from '../src/levels';
import { scoreOfLevel, tuneOfDay, tuneOfPicture, tuneOfWorld } from '../src/tunes';
import { makeLevel } from '../src/levels';
import { WORLD_SIZE, WORLDS, themeOf, worldOf } from '../src/worlds';
import { PICTURE_COUNT, picture } from '../src/pictures';
import { cardsFirst, occasionsOn } from '../src/cards';
import { level3 } from '../src/journey3';

const sums = dailyBoards();
ok(sums.params === 2449026338, `the boards and tunes of the day outside 27 December–6 January have not moved (${sums.params})`);
ok(sums.christmas === 3259586630, `the boards themselves have not moved (${sums.christmas})`);

const at = (y: number, m: number, d: number): Date => new Date(y, m - 1, d, 12);
const CAROLS = ['tannenbaum', 'bells', 'halls'];
const board = (y: number, m: number, d: number) => {
  const day = dailyIndex(y, m, d);
  const shape = dailyParams(day).shape;
  return { day, shape, tune: tuneOfDay(day, shape).id, winter: winterDay(day), party: partyDay(day) };
};
for (const y of [2026, 2027, 2031]) {
  const xmas = board(y, 12, 20);
  ok(xmas.winter && !xmas.party && WINTER_SHAPES.includes(xmas.shape) && CAROLS.includes(xmas.tune) && winterEvent(at(y, 12, 20)), `20 December ${y} is Christmas`);
  for (const [yy, m, d] of [[y, 12, 27], [y, 12, 28], [y, 12, 30], [y, 12, 31], [y + 1, 1, 1]]) {
    const b = board(yy, m, d);
    ok(b.winter && b.party && b.shape === 'snowflake' && !CAROLS.includes(b.tune), `${d}.${m}.${yy}: New Year, snowflake, no carol (${b.shape}, ${b.tune})`);
    ok((b.tune === 'auld') === ((m === 12 && d === 31) || (m === 1 && d === 1)) || b.tune !== 'auld', `${d}.${m}: Auld Lang Syne`);
  }
  ok(board(y, 12, 31).tune === 'auld' && board(y + 1, 1, 1).tune === 'auld', 'Auld Lang Syne on the last and first day');
  for (const [m, d] of [[1, 2], [1, 6], [7, 15], [12, 17]]) {
    const b = board(y + 1, m, d);
    ok(!b.winter && !b.party && !WINTER_SHAPES.includes(b.shape) && !CAROLS.includes(b.tune) && !winterEvent(at(y + 1, m, d)), `${d}.${m}.${y + 1}: nothing seasonal (${b.shape}, ${b.tune})`);
  }
}
// what was won stays won: the trophy counts the window of 4.0.2, 18 December to 6 January
const done: Record<string, number> = {};
for (const [y, m, d] of [[2026, 12, 18], [2027, 1, 1], [2027, 1, 2], [2027, 1, 6], [2027, 1, 7], [2027, 12, 17]]) done[String(dailyIndex(y, m, d))] = 2;
ok(winterWins(done) === 4, `winter days won: ${winterWins(done)}`);

ok(occasionsOn(at(2026, 12, 1))[0] === 'newyear' && occasionsOn(at(2027, 1, 1))[0] === 'newyear', 'the New Year card from 1 December to 1 January');
ok([at(2027, 1, 2), at(2027, 1, 31), at(2027, 7, 15), at(2027, 11, 30)].every((d) => !occasionsOn(d).includes('newyear') && occasionsOn(d)[0] !== undefined), 'and not offered the rest of the year');
ok(cardsFirst(at(2026, 12, 28)) && cardsFirst(at(2027, 1, 1)) && !cardsFirst(at(2027, 1, 2)) && !cardsFirst(at(2026, 12, 27)), 'the card first: 28 December to 1 January');

ok(!heldBack('santa', at(2027, 12, 1)) && !heldBack('tree', at(2027, 12, 26)) && heldBack('santa', at(2027, 12, 27)) && heldBack('tree', at(2027, 1, 2)) && heldBack('santa', at(2027, 7, 15)) && !heldBack('snowman', at(2027, 7, 15)), 'the two toys of Christmas');
// the wrong names of the egg, on a day in July
const Real = Date;
const pretend = (when: Date) => {
  globalThis.Date = class extends Real {
    constructor(...a: unknown[]) {
      if (a.length) super(...(a as [number]));
      else super(when.getTime());
    }
  } as DateConstructor;
};
pretend(at(2027, 7, 15));
let wrong = 0;
let same = 0;
const july: string[] = [];
for (let n = 1; n <= 300; n++) {
  const l = level3('family', n);
  wrong += l.others.filter((k) => k === 'santa' || k === 'tree').length;
  if (l.others[0] === l.others[1] || l.others.includes(l.key)) same++;
  july.push(l.key);
}
pretend(at(2027, 12, 20));
let keys = 0;
for (let n = 1; n <= 300; n++) if (level3('family', n).key !== july[n - 1]) keys++;
globalThis.Date = Real;
ok(wrong === 0 && same === 0, `eggs in July: ${wrong} wrong names of Christmas, ${same} doubles`);
ok(keys === 0, 'what is in each egg does not depend on the date (what was found stays found)');
console.log('eggs with Santa or the tree: ' + july.map((k, i) => (k === 'santa' || k === 'tree' ? `${i + 1} ${k}` : '')).filter(Boolean).slice(0, 4).join(', '));
// no carol outside 1 to 26 December: worlds, levels in every language with a song, pictures and toys, the daily challenge
const NOT_NOW = [...CAROLS, 'shchedryk', 'auld'];
const heardOn = (when: Date): Set<string> => {
  const heard = new Set<string>();
  for (const w of WORLDS) heard.add(tuneOfWorld(w.id, when).id);
  for (let n = 1; n <= WORLDS.length * WORLD_SIZE; n++) {
    const arrows = makeLevel(n).arrows.length;
    for (const lang of n <= WORLD_SIZE ? ['en', 'fr', 'de', 'ja', 'pl', 'uk', 'es'] : ['en']) heard.add(scoreOfLevel(n, themeOf(worldOf(n)).id, arrows, lang, undefined, when).tune.id);
  }
  for (let id = 1; id <= PICTURE_COUNT; id++) heard.add(tuneOfPicture((picture(id) as { key: string }).key, when).id);
  return heard;
};
const inJuly = heardOn(at(2027, 7, 15));
ok(NOT_NOW.every((id) => !inJuly.has(id)), `15 July: no carol and no Auld Lang Syne (${NOT_NOW.filter((id) => inJuly.has(id)).join()})`);
for (let d = 0; d < 365; d++) {
  const day = dailyIndex(2027, 1, 1) + d;
  const when = new Date(2027, 0, 1 + d);
  const id = tuneOfDay(day, dailyParams(day).shape).id;
  if (CAROLS.includes(id)) ok(when.getMonth() === 11 && when.getDate() >= 18 && when.getDate() <= 26, `daily of ${when.toDateString()}: ${id}`);
}
const inDecember = heardOn(at(2027, 12, 20));
ok(CAROLS.every((id) => inDecember.has(id)) && !inDecember.has('auld'), 'December: the carols are back');
ok(tuneOfPicture('santa', at(2027, 12, 26)).id === 'bells' && tuneOfPicture('tree', at(2027, 12, 1)).id === 'tannenbaum' && tuneOfPicture('santa', at(2027, 12, 27)).id === 'susanna' && tuneOfPicture('tree', at(2027, 11, 30)).id === 'greensleeves', 'Santa and the tree: their carol from 1 to 26 December');
ok(['bell', 'snowman', 'gift'].every((k) => !CAROLS.includes(tuneOfPicture(k, at(2027, 12, 20)).id)), 'bell, snowman and gift: no carol at any time');
console.log(bad ? `season: ${bad} failures` : 'season: ALL OK');
if (bad) process.exit(1);
