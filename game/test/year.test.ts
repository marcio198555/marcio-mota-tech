// 5.0: the year of daily boards: months, full months, the present only once.
import { FIRST_MONTH, claimMonths, monthFull, monthKey, monthOf } from '../src/year';
import type { Save } from '../src/store';

declare const process: { exit(code: number): never };
let bad = 0;
const ok = (cond: boolean, what: string): void => {
  if (!cond) {
    bad++;
    console.log('  FAILED:', what);
  }
};
const daily = (): Save['daily'] => ({ done: {}, streak: 0, best: 0, last: -1, shield: -1, kept: [], fixed: [], lost: [], score: {} });

ok(monthOf(FIRST_MONTH).first === 0 && monthOf(FIRST_MONTH).days === 31, 'January 2026');
ok(monthOf(monthKey(2028, 1)).days === 29 && monthOf(monthKey(2026, 11)).days === 31, 'leap year and December');
const d = daily();
for (let i = 0; i < 31; i++) if (i !== 9) d.done[String(i)] = 2;
ok(!monthFull(d, FIRST_MONTH) && claimMonths(d, FIRST_MONTH + 3).length === 0, 'one day missing');
d.kept.push(9);
ok(monthFull(d, FIRST_MONTH), 'a day saved by the shield counts');
ok(claimMonths(d, FIRST_MONTH + 3).join() === String(FIRST_MONTH), 'celebrated');
ok(claimMonths(d, FIRST_MONTH + 3).length === 0, 'only once');
console.log(bad ? `year: ${bad} failures` : 'year: ALL OK');
if (bad) process.exit(1);
