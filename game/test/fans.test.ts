// 5.0: the four ways to play for the fans: every board can be solved, the number of the arrow of gold is the smallest one.
import { Board, isSolvable, levelStats, validateLevel } from '../src/board';
import { BLOCK, allSteps, fitStep, FLOORS, SIZES, cleanLevel, clearing, fanSave, findGold, floorBoard, freeLevel, freshFans, goldBoard, goldStars, landingOf, parOf, ruleOf } from '../src/fans';

declare const process: { exit(code: number): never };
let bad = 0;
const ok = (cond: boolean, what: string): void => {
  if (!cond) {
    bad++;
    console.log('  FAILED:', what);
  }
};

// free play: every size and grade
for (let s = 0; s < SIZES.length; s++)
  for (let g = 0; g < 4; g++) {
    const t = Date.now();
    const runs = s > 3 ? 2 : 5;
    let [n, free] = [0, 0];
    for (let k = 1; k <= runs; k++) {
      const l = freeLevel(s, g, k);
      const p = s > 4 ? (isSolvable(l) ? [] : ['cannot be solved']) : validateLevel(l);
      ok(!p.length, `free ${SIZES[s].id} ${g} seed ${k}: ${p[0]}`);
      const q = levelStats(l);
      n += q.arrows;
      free += q.free;
      ok(q.free >= 1, `free ${SIZES[s].id} ${g}: nothing can leave`);
      ok(q.holes <= Math.max(3, l.cellCount * 0.03), `free ${SIZES[s].id} ${g} seed ${k}: ${q.holes} holes of ${l.cellCount}`);
    }
    console.log(`free ${SIZES[s].id.padEnd(3)} grade ${g}: ${Math.round(n / runs)} arrows, ${Math.round(free / runs)} free, ${Math.round((Date.now() - t) / runs)} ms`);
  }
ok(JSON.stringify(freeLevel(2, 1, 5)) === JSON.stringify(freeLevel(2, 1, 5)), 'the same seed gives the same board');

// the arrow of gold
let line = '';
for (let n = 1; n <= 100; n += n < 12 ? 1 : 8) {
  const g = goldBoard(n);
  const b = new Board(g.level);
  ok(!validateLevel(g.level).length, `gold ${n}: board`);
  ok(Math.abs(g.par - parOf(n)) <= 2, `gold ${n}: par ${g.par}, wanted ${parOf(n)}`);
  const need = b.mustLeaveFirst(g.gold);
  ok(need.length + 1 === g.par, `gold ${n}: closure`);
  // it really is the smallest number: with only the needed ones gone it can leave, and with any one of them still there it cannot
  const left = new Set(need);
  for (let go = true; go; ) {
    go = false;
    for (const id of Array.from(left)) if (b.canLeave(id)) (b.remove(id), left.delete(id), (go = true));
  }
  ok(!left.size && b.canLeave(g.gold), `gold ${n}: the needed ones do not open the way`);
  for (const spare of need) {
    const c = new Board(g.level);
    for (let go = true; go; ) {
      go = false;
      for (const id of c.freeArrows()) if (id !== spare && id !== g.gold) (c.remove(id), (go = true));
    }
    ok(!c.canLeave(g.gold), `gold ${n}: arrow ${spare} is not needed`);
  }
  b.remove(g.gold);
  const rest = clearing(b);
  ok(rest.length === b.remaining, `gold ${n}: ${b.remaining - rest.length} arrows cannot leave at the end`);
  line += ` ${n}:${g.par}/${g.level.arrows.length}`;
}
console.log('gold (needed/arrows):' + line);
ok(goldStars(8, 8) === 3 && goldStars(10, 8) === 2 && goldStars(11, 8) === 1, 'stars');
ok(findGold(goldBoard(5).level, 4).gold >= 0, 'findGold');

// one heart
line = '';
for (let i = 0; i < 18; i++) {
  const l = cleanLevel(i, 77);
  ok(!validateLevel(l).length, `clean ${i}`);
  line += ' ' + l.arrows.length;
}
console.log('one heart, arrows:' + line);

// the tower
line = '';
for (let f = 1; f <= FLOORS; f++) {
  const b = floorBoard(f, 0);
  ok(!validateLevel(b.level).length, `floor ${f}: ${validateLevel(b.level)[0]}`);
  ok(b.rule === ruleOf(f), 'rule');
  if (b.rule === 'gold') ok(new Board(b.level).mustLeaveFirst(b.gold).length + 1 === b.par, `floor ${f}: gold`);
  if (b.rule === 'clock') ok(b.ms >= b.level.arrows.length * 900, `floor ${f}: ${b.ms} ms for ${b.level.arrows.length}`);
  if (b.rule === 'lock' || b.rule === 'fog' || b.rule === 'bomb') ok((b.level.special ?? []).indexOf(b.rule) >= 0, `floor ${f}: no ${b.rule}`);
  if (f % BLOCK === 0) ok(b.rule === 'boss', `floor ${f}: no big board`);
  if (f % 5 === 0 || f < 6) line += ` ${f}:${b.rule}/${b.level.arrows.length}${b.ms ? '/' + b.ms / 1000 + 's' : ''}${b.par ? '/' + b.par : ''}`;
}
console.log('tower:' + line);
ok(landingOf(1) === 0 && landingOf(10) === 0 && landingOf(11) === 10 && landingOf(100) === 90, 'landings');
ok(JSON.stringify(floorBoard(7, 0).level.arrows) !== JSON.stringify(floorBoard(7, 1).level.arrows), 'another turn, other boards');

// what is kept
const s = freshFans();
ok(JSON.stringify(fanSave(JSON.parse(JSON.stringify(s)))) === JSON.stringify(s), 'saved and read');
ok(JSON.stringify(fanSave(null)) === JSON.stringify(s) && JSON.stringify(fanSave({ free: 3, gold: { at: 'x', stars: { 1: 9, 2: 'a' } }, tower: { floor: -4, hearts: 77 } })) === JSON.stringify({ ...s, gold: { at: 1, stars: { 1: 3 } } }), 'damaged save');

// 5.0: the wind and the thread keep their stars and a riddle left halfway (they were written and never read)
{
  const w = { ...freshFans(), ways: { 'wind 1': { 1: 3, 2: 2 }, 'thread 3': { 1: 1 } }, wayAt: { 'wind 3 h1': [2, 3, 17] as [number, number, number], 'thread 1': [0, 0, -1] as [number, number, number] } };
  ok(JSON.stringify(fanSave(JSON.parse(JSON.stringify(w)))) === JSON.stringify(w), 'the wind and the thread: saved and read');
  const odd = fanSave({ ways: { 'wind 1': { 1: 9, 2: 'x', 3: 0 }, 'wind 7': { 1: 3 }, other: { 1: 3 }, 'thread 0': 5 }, wayAt: { a: [1, 9, -5], b: [1, 2], c: 'x', d: [1.7, 2, 3] } });
  ok(JSON.stringify(odd.ways) === JSON.stringify({ 'wind 1': { 1: 3, 3: 1 }, 'thread 0': {} }), 'the wind and the thread: a damaged table of stars');
  ok(JSON.stringify(odd.wayAt) === JSON.stringify({ a: [1, 3, -1], d: [1, 2, 3] }), 'the wind and the thread: a damaged riddle halfway');
  ok(!('ways' in fanSave({})) && !('wayAt' in fanSave({ ways: 3, wayAt: [] })), 'nothing of them in a save that has none');
  const g = fanSave({ gold: { at: 4, stars: { 1: 3 }, undid: { 'gold 4': 2, 'gold 5': 'x', 'gold 6': 500 } } });
  ok(JSON.stringify(g.gold) === JSON.stringify({ at: 4, stars: { 1: 3 }, undid: { 'gold 4': 2, 'gold 6': 99 } }) && !('undid' in fanSave({ gold: { at: 2 } }).gold), 'the arrows taken back on a riddle of gold are kept');
}

console.log(bad ? `${bad} FAILED` : 'ALL OK');
if (bad) process.exit(1);

// the four steps of difficulty: medium is the plain board, the others differ, every one can be solved, and no progress is lost
{
  ok(JSON.stringify(goldBoard(9, 1)) === JSON.stringify(goldBoard(9)) && JSON.stringify(cleanLevel(3, 77, 1)) === JSON.stringify(cleanLevel(3, 77)) && JSON.stringify(floorBoard(5, 0, 1)) === JSON.stringify(floorBoard(5, 0)), 'medium: as without a step');
  const size = [0, 0, 0, 0];
  for (const step of [0, 1, 2, 3] as const) {
    for (const l of [goldBoard(30, step).level, cleanLevel(10, 5, step), floorBoard(25, 0, step).level, floorBoard(30, 0, step).level]) {
      ok(clearing(new Board(l)).length === l.arrows.length, `step ${step}: every board can be solved`);
      size[step] += l.arrows.length;
    }
  }
  console.log('arrows by step:', size.join(' '));
  ok(size[0] < size[1] && size[1] < size[2] && size[2] < size[3], 'harder steps, more arrows');
  const S = freshFans();
  S.gold.at = 12;
  fitStep(S, 'gold', 3);
  ok(S.gold.at === 1, 'a step that was never played starts at the beginning');
  S.gold.at = 4;
  ok(fanSave(JSON.parse(JSON.stringify(S))).gold.at === 4 && allSteps(S, 'gold').length === 2, 'kept and read again');
  fitStep(S, 'gold', 1);
  ok(S.gold.at === 12 && (S.shelf.gold3 as { at: number }).at === 4, 'nothing is lost');
}
