declare const process: { argv: string[]; exit(code: number): never };
// Checks the generator: every level must be valid and solvable, the same
// number must always give the same board, and difficulty must rise.
// Run: tsx test/levels.test.ts [--show 1,7,30]

import { makeLevel, makeDaily, levelParams } from '../src/levels';
import { validateLevel, levelStats, Board } from '../src/board';
import { solvesInTime } from '../src/special';
import { winterDay } from '../src/season'; // 2.0.1 DYNAMIC:
import { FULL_1_20, GEOM_LEVELS, GEOM_DAILIES } from './baseline';
import type { Level } from '../src/types';

/** Short fingerprint of a string (same function that made test/baseline.ts). */
function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
const geom = (l: Level) => fnv(JSON.stringify(l.arrows.map((a) => [a.id, a.cells, a.dir])));

const HEAD = ['^', '>', 'v', '<'];

function ascii(level: Level): string {
  const g: string[] = new Array(level.w * level.h).fill(' ');
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  for (const a of level.arrows) {
    const ch = letters[a.id % letters.length];
    for (const c of a.cells) g[c] = ch;
    g[a.cells[a.cells.length - 1]] = HEAD[a.dir];
  }
  const rows: string[] = [];
  for (let y = 0; y < level.h; y++) rows.push(g.slice(y * level.w, (y + 1) * level.w).join(' '));
  return rows.join('\n');
}

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log('FAIL ' + msg);
};

const showArg = process.argv.indexOf('--show');
const show = showArg >= 0 ? process.argv[showArg + 1].split(',').map(Number) : [];

const N = 400;
const t0 = Date.now();
let worst = 0;
const rows: string[] = [];
const buckets: Record<string, { n: number; free: number; arrows: number; depth: number; holes: number }> = {};
for (let n = 1; n <= N; n++) {
  const t = Date.now();
  const lvl = makeLevel(n);
  const dt = Date.now() - t;
  worst = Math.max(worst, dt);
  const problems = validateLevel(lvl);
  if (problems.length) fail(`level ${n}: ${problems.slice(0, 3).join('; ')}`);
  const st = levelStats(lvl);
  if (st.arrows < 2) fail(`level ${n}: only ${st.arrows} arrow(s)`);
  if (st.free < 1) fail(`level ${n}: no free arrow at the start`);
  const again = makeLevel(n);
  if (JSON.stringify(again.arrows) !== JSON.stringify(lvl.arrows)) fail(`level ${n}: not deterministic`);
  const key = n <= 10 ? '001-010' : n <= 30 ? '011-030' : n <= 80 ? '031-080' : n <= 160 ? '081-160' : '161-400';
  const b = (buckets[key] ??= { n: 0, free: 0, arrows: 0, depth: 0, holes: 0 });
  b.n++;
  b.free += st.freeRatio;
  b.arrows += st.arrows;
  b.depth += st.depth;
  b.holes += st.holes;
  if (n <= 12 || n % 25 === 0) {
    const p = levelParams(n);
    rows.push(
      `L${String(n).padStart(3)} ${String(lvl.w).padStart(2)}x${String(lvl.h).padEnd(2)} ${lvl.shape.padEnd(9)} ${lvl.difficulty.padEnd(6)} arrows ${String(st.arrows).padStart(3)} free ${String(st.free).padStart(2)} (${(st.freeRatio * 100).toFixed(0).padStart(2)}% / target ${(p.freeTarget * 100).toFixed(0)}%) depth ${String(st.depth).padStart(2)} avgLen ${st.avgLen.toFixed(1)} holes ${st.holes} ${dt}ms`,
    );
  }
  if (show.includes(n)) console.log(`\n--- level ${n} (${lvl.shape}, ${lvl.difficulty})\n${ascii(lvl)}\n`);
}
const total = Date.now() - t0;
console.log(rows.join('\n'));
console.log('\nrange    levels  avg arrows  avg free%  avg depth  avg holes');
for (const k of Object.keys(buckets).sort()) {
  const b = buckets[k];
  console.log(
    `${k}  ${String(b.n).padStart(6)}  ${(b.arrows / b.n).toFixed(1).padStart(10)}  ${((b.free / b.n) * 100).toFixed(1).padStart(9)}  ${(b.depth / b.n).toFixed(1).padStart(9)}  ${(b.holes / b.n).toFixed(2).padStart(9)}`,
  );
}
console.log(`\n${N} levels in ${total} ms (twice each), slowest single level ${worst} ms`);

// Daily challenges for a whole year.
for (let d = 300; d < 665; d++) {
  const lvl = makeDaily(d);
  const problems = validateLevel(lvl);
  if (problems.length) fail(`daily ${d}: ${problems.join('; ')}`);
}
console.log('365 daily challenges checked');

// The hint must always point at an arrow that can really leave.
for (const n of [3, 17, 60, 140]) {
  const lvl = makeLevel(n);
  const b = new Board(lvl);
  let guard = 0;
  while (b.remaining > 0 && guard++ < 5000) {
    const id = b.bestHint();
    if (id < 0 || !b.canLeave(id)) {
      fail(`level ${n}: hint gave a blocked arrow`);
      break;
    }
    b.remove(id);
  }
  if (b.remaining !== 0) fail(`level ${n}: following hints did not clear the board`);
}
console.log('hints checked');

// ---- 2.0 PLAY: special arrows --------------------------------------------------------------

// Levels 1-20 are exactly the levels of Fletch 1.2; the arrows of every level and daily keep their geometry.
{
  const full = FULL_1_20.split(' ');
  for (let n = 1; n <= 20; n++) {
    const l = makeLevel(n);
    if (fnv(JSON.stringify(l)) !== full[n - 1]) fail(`level ${n}: differs from Fletch 1.2`);
    if (l.special) fail(`level ${n}: has special arrows`);
  }
  const gl = GEOM_LEVELS.split(' ');
  for (let n = 1; n <= 400; n++) {
    if (geom(makeLevel(n)) !== gl[n - 1]) fail(`level ${n}: arrows moved`);
    const c = makeLevel(n, false);
    if (geom(c) !== gl[n - 1]) fail(`level ${n}: classic arrows moved`);
    if (c.special || c.arrows.some((a) => a.lock !== undefined || a.key !== undefined || a.fog || a.bomb !== undefined)) {
      fail(`level ${n}: special=false still has special arrows`);
    }
  }
  const gd = GEOM_DAILIES.split(' ');
  for (let d = 0; d <= 730; d++) {
    if (!winterDay(d) && geom(makeDaily(d)) !== gd[d]) fail(`daily ${d}: arrows moved`); // 2.0.1 DYNAMIC: winter days get a winter shape
    if (d % 40 === 0 && makeDaily(d, false).special) fail(`daily ${d}: special=false has special arrows`);
  }
  console.log('levels 1-20 identical to 1.2; geometry of 400 levels and 731 dailies unchanged');
}

/** Plays a level to the end following the hints and checks every rule on the way. */
function playChecked(label: string, lvl: Level): void {
  const b = new Board(lvl);
  const lockedAtStart = lvl.arrows.filter((a) => a.lock !== undefined);
  for (const a of lockedAtStart) if (!b.locked(a.id)) fail(`${label}: padlock open at the start`);
  let guard = 0;
  while (b.remaining > 0 && guard++ < 5000) {
    // Fairness: whatever can leave is already revealed, and is never held by a padlock.
    for (const a of b.arrows) {
      if (!a) continue;
      if (b.isFree(a.id) && b.isHidden(a.id)) fail(`${label}: free arrow ${a.id} still hidden`);
    }
    const id = b.bestHint();
    if (id < 0) return fail(`${label}: stuck`);
    if (b.locked(id)) fail(`${label}: hint on a locked arrow`);
    if (b.isHidden(id)) fail(`${label}: hint on a mystery arrow`);
    const r = b.remove(id);
    if (r.exploded >= 0) return fail(`${label}: bomb ${r.exploded} exploded on a proven order`);
    for (const l of r.unlocked) if (b.locked(l)) fail(`${label}: reported unlocked but still locked`);
  }
  if (b.remaining) fail(`${label}: not cleared`);
}

const count: Record<string, Record<string, number>> = {};
let multiBombs = 0;
const check = (label: string, lvl: Level, bucket: string) => {
  const key = lvl.special ? lvl.special.join('+') : 'classic';
  const c = (count[bucket] ??= {});
  c[key] = (c[key] ?? 0) + 1;
  playChecked(label, lvl);
  if (!solvesInTime(lvl)) fail(`${label}: a bomb cannot be defused in time`);
  const ar = lvl.arrows;
  if (lvl.special && lvl.special.indexOf('bomb') >= 0 && lvl.special.indexOf('fog') >= 0) fail(`${label}: bomb and mystery together`);
  if (ar.filter((a) => a.bomb !== undefined).length > 1) multiBombs++;
  if (ar.filter((a) => a.lock !== undefined).length > 3) fail(`${label}: more than 3 padlocks`);
  if (ar.filter((a) => a.bomb !== undefined).length > (lvl.n >= 150 ? 2 : 1)) fail(`${label}: too many bombs`);
  if (lvl.n > 0 && lvl.n < 21 && lvl.special) fail(`${label}: special before level 21`);
};
for (let n = 1; n <= N; n++) check(`level ${n}`, makeLevel(n), String(Math.floor((n - 1) / 100) * 100 + 1).padStart(3, '0'));
for (let d = 300; d < 665; d++) check(`daily ${d}`, makeDaily(d), 'dailies');
console.log('\nspecial arrows per 100 levels:');
for (const k of Object.keys(count).sort()) console.log(`  ${k}: ${JSON.stringify(count[k])}`);
for (const k of Object.keys(count)) {
  if (k === 'dailies' || k === '001') continue;
  const tot = Object.values(count[k]).reduce((a, b) => a + b, 0);
  if ((count[k].classic ?? 0) / tot < 0.3) fail(`levels from ${k}: fewer than 30% classic`);
}
console.log(`levels with two bombs: ${multiBombs}`);
for (const n of [21, 41, 61]) {
  const want = n === 21 ? 'lock' : n === 41 ? 'fog' : 'bomb';
  if (!makeLevel(n).special?.includes(want as 'lock')) fail(`level ${n}: first ${want} level has none`);
}
// Daily rhythm: Monday padlocks, Wednesday mystery, Friday bomb, others classic (day 0 is a Thursday).
for (let d = 300; d < 314; d++) {
  const wd = (d + 3) % 7;
  const want = wd === 0 ? 'lock' : wd === 2 ? 'fog' : wd === 4 ? 'bomb' : null;
  const got = makeDaily(d).special?.[0] ?? null;
  if (want !== got) fail(`daily ${d}: weekday ${wd} should give ${want}, got ${got}`);
}

// Bomb rules in play: counting, defusing, zen mode.
{
  let lvl: Level | null = null;
  for (let n = 61; n < 200 && !lvl; n++) {
    const l = makeLevel(n);
    if (l.special?.[0] === 'bomb') lvl = l;
  }
  if (!lvl) fail('no bomb level found');
  else {
    const bomb = lvl.arrows.find((a) => a.bomb !== undefined);
    if (!bomb) throw new Error('unreachable');
    const start = bomb.bomb as number;
    // Taking arrows that do not help makes the bomb go off...
    const b = new Board(lvl);
    let boom = -1;
    let guard = 0;
    while (b.remaining > 1 && boom < 0 && guard++ < 999) {
      const pick = b.freeArrows().find((id) => id !== bomb.id);
      if (pick === undefined) break;
      boom = b.remove(pick).exploded;
    }
    if (b.get(bomb.id) && boom < 0 && b.bombLeft[bomb.id] > 0) console.log('  (bomb level cleared before the bomb mattered)');
    // ...in zen mode the count goes back to its start instead.
    const z = new Board(lvl);
    z.zen = true;
    let fizzled = 0;
    guard = 0;
    while (z.remaining > 1 && guard++ < 999) {
      const pick = z.freeArrows().find((id) => id !== bomb.id);
      if (pick === undefined) break;
      const r = z.remove(pick);
      if (r.exploded >= 0) fail('zen mode: bomb exploded');
      fizzled += r.fizzled.length;
    }
    if (boom < 0 && b.get(bomb.id)) console.log('  (could not make this bomb explode with free arrows only)');
    if (fizzled === 0 && z.get(bomb.id) && start < lvl.arrows.length - 2) fail('zen mode: count never fizzled');
    // Leaving defuses.
    const d = new Board(lvl);
    d.zen = false;
    const order = d.mustLeaveFirst(bomb.id);
    let defused = false;
    for (const id of order.concat([bomb.id])) {
      const r = d.remove(id);
      if (r.defused) defused = true;
    }
    // (order may not be removable one by one in arbitrary sequence, but removal itself never refuses)
    if (!defused) fail('defuse not reported');
  }
}
console.log('special arrows checked');

// ---- 4.0: the player's own choice of how hard (0 easy, 1 medium = the game as it always was, 2 hard, 3 expert) ----
// Every board of every choice must be valid, must be cleared by following the hints, and its bombs must leave time.
{
  const t1 = Date.now();
  let boards = 0;
  let slowest = 0;
  const area: number[][] = [[], [], [], []];
  for (let n = 1; n <= 320; n++) {
    if (JSON.stringify(makeLevel(n, true, 1)) !== JSON.stringify(makeLevel(n))) fail(`level ${n}: medium is not the usual board`);
    for (const h of [0, 2, 3]) {
      const t = Date.now();
      const lvl = makeLevel(n, true, h);
      slowest = Math.max(slowest, Date.now() - t);
      boards++;
      const label = `level ${n} hard ${h}`;
      const problems = validateLevel(lvl);
      if (problems.length) fail(`${label}: ${problems.slice(0, 3).join('; ')}`);
      if (lvl.n !== n) fail(`${label}: says it is level ${lvl.n}`);
      if (lvl.w > 16 || lvl.h > 24) fail(`${label}: too large: ${lvl.w}x${lvl.h}`);
      playChecked(label, lvl);
      if (!solvesInTime(lvl)) fail(`${label}: a bomb cannot be defused in time`);
      if (n < 21 && lvl.special) fail(`${label}: special arrows before level 21`);
      if (JSON.stringify(makeLevel(n, true, h)) !== JSON.stringify(lvl)) fail(`${label}: not the same board twice`);
      area[h].push(lvl.w * lvl.h);
      if (n % 9 === 0) {
        // without special arrows (the switch in the settings)
        const c = makeLevel(n, false, h);
        if (c.special || c.arrows.some((a) => a.lock !== undefined || a.key !== undefined || a.fog || a.bomb !== undefined)) fail(`${label}: special=false still has special arrows`);
        playChecked(label + ' classic', c);
        boards++;
      }
    }
    area[1].push(makeLevel(n).w * makeLevel(n).h);
  }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const m = area.map(mean);
  if (!(m[0] < m[1] && m[1] < m[2] && m[2] < m[3])) fail(`the boards do not grow with the choice: ${m.map((x) => x.toFixed(0)).join(' ')}`);
  console.log(`how hard: ${boards} boards of the three other choices played to the end, slowest to make ${slowest} ms, mean sizes ${m.map((x) => x.toFixed(0)).join(' < ')} cells, ${Date.now() - t1} ms`);
}

console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL OK');
process.exit(failures ? 1 : 0);
