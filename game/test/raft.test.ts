// The raft of the island (5.0): every board can be solved by a robot that runs and jumps as the player's toy does.
import { Raft, RAFTS, parOf, raftLevel, raftStars } from '../src/raft';

declare const process: { exit(code: number): void };
let bad = 0;
const ok = (yes: boolean, what: string) => {
  if (!yes) {
    bad++;
    console.log('  FAILED', what);
  }
};
const COLORS = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1]];
const rows: string[] = [];
for (let n = 1; n <= RAFTS; n++) {
  const level = raftLevel(n);
  ok(!!level, `raft ${n} exists`);
  if (!level) continue;
  const again = raftLevel(n);
  ok(JSON.stringify(level) === JSON.stringify(again), `raft ${n} is always the same`);
  const r = new Raft(level, COLORS);
  const seen: Record<string, number> = {};
  r.on = (e) => (seen[e.what] = (seen[e.what] ?? 0) + 1);
  const moved: Record<string, number> = {};
  r.moved = (w) => (moved[w] = (moved[w] ?? 0) + 1);
  let t = 0;
  let wait = 0;
  while (r.state !== 'won' && t < 120) {
    r.step(1 / 60);
    t += 1 / 60;
    if (r.state !== 'play' || r.sent >= 0) continue;
    wait += 1 / 60;
    if (wait < 0.12) continue; // it looks for a moment
    wait = 0;
    const free = r.board.freeArrows();
    let best = -1;
    let near = 1e9;
    for (const id of free) for (const c of r.board.get(id)!.cells) {
      const [x, z] = [((c % level.w) - (level.w - 1) / 2) * 0.84, (Math.floor(c / level.w) - (level.h - 1) / 2) * 0.84];
      const d = Math.hypot(x - r.hero.x, z - r.hero.z);
      if (d < near) [near, best] = [d, id];
    }
    if (best >= 0) r.send(best);
  }
  ok(r.state === 'won', `raft ${n} solved (${level.arrows.length} arrows, ${level.shape}, left ${r.left})`);
  ok(!r.slips, `raft ${n}: no slip`);
  ok(seen.out === level.arrows.length, `raft ${n}: every arrow left once (${seen.out})`);
  ok((seen.dive ?? 0) >= level.arrows.length, `raft ${n}: splashes ${seen.dive}`);
  rows.push(`${n}:${level.w}x${level.h} ${level.shape} ${level.arrows.length}a par ${parOf(level).toFixed(1)} robot ${r.time.toFixed(1)} ${raftStars(r.time, r.par)}* falls ${moved.fall ?? 0} build ${r.ready.toFixed(1)}`);
}
console.log(rows.filter((_, i) => i < 12 || i % 6 === 0).join('\n'));

// a child that runs about with the stick: falls into the water, comes back, never gets stuck
for (let k = 0; k < 12; k++) {
  const r = new Raft(raftLevel(3 + k * 4), COLORS, true);
  let falls = 0;
  let back = 0;
  r.moved = (w) => {
    if (w === 'fall') falls++;
    if (w === 'back') back++;
  };
  let a = 0;
  for (let i = 0; i < 60 * 60 && r.state !== 'won'; i++) {
    if (i % 40 === 0) a = ((i * 7919 + k * 104729) % 628) / 100;
    if (i % 55 === 0) r.hero.jump();
    r.step(1 / 60, Math.sin(a), Math.cos(a));
    ok(Number.isFinite(r.hero.x + r.hero.z + r.hero.y), 'numbers');
    ok(Math.abs(r.hero.x) < 9 && Math.abs(r.hero.z) < 9, `it stays near the raft (${r.hero.x.toFixed(1)}, ${r.hero.z.toFixed(1)})`);
    if (bad > 20) break;
  }
  ok(back >= falls - 1, `falls ${falls}, back ${back}`);
}
console.log(bad ? `${bad} FAILED` : 'raft ok');
process.exit(bad ? 1 : 0);
