// The phone's clock goes back (travel, a wrong clock) and comes forward again: nothing is taken away.
import { recordDaily, streakInfo } from '../src/streak';
import type { Save } from '../src/store';

let bad = 0;
const ok = (c: boolean, what: string) => { console.log((c ? '  ok   ' : '  FAIL ') + what); if (!c) bad++; };
type Daily = Save['daily'];
// as progress.ts does it: only the first win of a board counts
const win = (d: Daily, day: number, today = day) => { if (d.done[String(day)]) return; d.done[String(day)] = 3; recordDaily(d, day, today); };
const row = (end: number, n: number): Daily => {
  const d: Daily = { done: {}, streak: 0, best: 0, last: -1, shield: -1, kept: [], fixed: [], lost: [], score: {} };
  for (let i = n - 1; i >= 0; i--) win(d, end - i);
  return d;
};
// 100: any day; 365 is 1 January 2027 (day 0 = 1 January 2026)
for (const now of [100, 365, 366]) {
  for (const [back, len] of [[1, 5], [3, 5], [3, 2], [40, 5]]) {
    for (const plays of [false, true]) {
      const d = row(now, len);
      const days = Object.keys(d.done);
      const then = now - back;
      ok(streakInfo(d, then).value === len, `day ${now}, ${back} back: the row is shown`);
      if (plays) {
        win(d, then);
        ok(streakInfo(d, then).value >= len, `day ${now}, ${back} back, won there: the row goes on`);
      }
      ok(streakInfo(d, now).value >= len && days.every((k) => d.done[k] === 3), `day ${now}, ${back} back${plays ? ', won there' : ''}, forward again: all is there (${streakInfo(d, now).value})`);
      win(d, now + 1);
      ok(d.streak >= len + 1 && d.best >= len + 1, `day ${now}, ${back} back${plays ? ', won there' : ''}: the next day counts on (${d.streak})`);
    }
  }
}
// with a shield: one day missed, then the clock goes back and comes again
const s = row(100, 5);
ok(streakInfo(s, 102).state === 'shield', 'one day missed: the shield stands ready');
win(s, 99);
ok(streakInfo(s, 102).value === 5 && streakInfo(s, 102).state === 'shield', 'clock back and forward: the shield is still there');
win(s, 102);
ok(s.streak === 6 && s.kept.includes(101), `the shield covers the missed day (${s.streak})`);
// a clock that was ahead once and is set right: the row goes on from the real day
const a = row(900, 4);
win(a, 100);
win(a, 101);
ok(a.streak === 6 && a.last === 101, `ahead once: counts on from the real day (${a.streak})`);
console.log(bad ? `${bad} FAILED` : 'ALL OK');
if (bad) throw new Error('clock');
