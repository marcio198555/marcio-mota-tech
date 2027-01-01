// The mends of the senior review (31.12): damaged saves, the streak when the clock was ahead, a late finish, the questions of a new player.
import { mergeSave } from '../src/store';
import { recordDaily, streakInfo } from '../src/streak';
import { interrupted, mayInterrupt } from '../src/flow';

let bad = 0;
const ok = (c: boolean, what: string): void => {
  if (!c) bad++;
  console.log((c ? '  ok   ' : '  FAIL ') + what);
};
const merge = (o: unknown) => mergeSave(o as Parameters<typeof mergeSave>[0]);

const s = merge({ v: 1, level: 1e12, hints: 'x', wins: -4, settings: { theme: 7, sound: 'no', lang: 'de' }, missions: { day: 0, list: [null, 5] }, shop: -1, daily: { streak: 'many', last: 'x' } });
ok(s.level === 1e7 && s.hints === 0 && s.wins === 0, 'wrong numbers become whole numbers in reason');
ok(s.settings.theme === 'dark' && s.settings.sound === true && s.settings.lang === 'de', 'a setting of the wrong kind is the usual one');
ok(Array.isArray(s.missions.list) && s.missions.list.length === 0 && s.missions.day === -1, 'missions of rubbish are made new');
ok(s.shop === undefined && s.daily.streak === 0 && s.daily.last === -1, 'a broken workshop goes, a broken streak starts again');
const w = merge({ v: 1, level: 3, shop: { boards: null } }).shop;
ok(!!w && Array.isArray(w.boards) && w.boards.length === 0 && w.draft === '', 'a workshop without its boards has none');
ok(merge({ v: 1, level: 3, age: { g: 0, at: 5, n: 2 } }).age?.n === 2, 'how often the year was not told is kept');

// the clock was ahead once: day 365 is kept, the phone says 363
const fresh = () => merge({ v: 1, level: 9, daily: { done: { 365: 3 }, streak: 16, best: 16, last: 365 } }).daily;
let d = fresh();
ok(streakInfo(d, 363).value === 16, 'the streak is still shown');
ok(recordDaily(d, 363, 363) === 'live' && d.last === 363 && d.streak >= 16, `and goes on from today (${d.streak}, ${d.last})`);
// begun on its own day, finished after midnight: main.ts gives the day of the board as « today »
d = merge({ v: 1, level: 9, daily: { done: { 363: 3 }, streak: 5, best: 5, last: 363 } }).daily;
ok(recordDaily(d, 364, 364) === 'live' && d.streak === 6 && d.fixed.length === 0, 'a late finish is no repair');

const p = merge({ v: 1, level: 3, wins: 2 });
ok(mayInterrupt(p), 'the first question may come');
interrupted(p);
ok(!mayInterrupt(p), 'not a second one at once');
p.wins = 3;
ok(!mayInterrupt(p), 'nor after one board');
p.wins = 4;
ok(mayInterrupt(p), 'after two boards');
const odd = merge({ v: 1, level: 40, settings: { theme: 'pink', colors: 'nothing' } }).settings;
ok(odd.theme === 'dark' && odd.colors === 'dir', 'a word the game does not know falls back (a theme « pink » stopped the start)');
ok(!('style' in merge({ v: 1, settings: { style: 'x' } }).settings), 'an unknown style is forgotten (the home page wrote « mode.x »)');
console.log(bad ? `${bad} FAILED` : 'ALL OK');
if (bad) throw new Error('review');
