// The race of the arrows (5.0): four karts always arrive, good drivers win, bad ones do not, nobody leaves the road.
import { COURSES, LANE, LAPS, Race, course, raceStars } from '../src/race';
import { ROADS, Track } from '../src/track';

declare const process: { exit(code: number): never };
let bad = 0;
const ok = (c: boolean, what: string) => {
  if (c) return;
  bad++;
  if (bad < 25) console.error('FAIL', what);
};
const tracks = ROADS.flatMap((r) => [new Track(-1.42, r), new Track(-1.42, r, true)]);
for (const T of tracks) {
  const L = T.long;
  let tight = 99;
  let gap = 99;
  for (let s = 0; s < L; s += 0.5) {
    const [a, b] = [T.at(s), T.at(s + 1)];
    tight = Math.min(tight, 1 / Math.max(1e-6, Math.acos(Math.min(1, a.t[0] * b.t[0] + a.t[1] * b.t[1] + a.t[2] * b.t[2]))));
    ok(a.y > -1.42 + 0.25, `${T.road.id}: over the water ${a.y.toFixed(2)}`);
    ok(Math.abs(Math.hypot(...a.u) - 1) < 1e-3 && Math.abs(a.s[0] * a.t[0] + a.s[1] * a.t[1] + a.s[2] * a.t[2]) < 0.02, 'frame');
    ok(Math.abs(a.t[1]) < 0.26, `${T.road.id}: too steep ${a.t[1].toFixed(2)}`);
    // where it crosses itself, a kart and the camera fit between
    for (let q = s + 8; q < s + L - 8; q += 1) {
      const o = T.at(q);
      if (Math.hypot(o.x - a.x, o.z - a.z) < 4) gap = Math.min(gap, Math.abs(o.y - a.y));
    }
  }
  ok(tight > 2.8, `${T.road.id}: a bend of ${tight.toFixed(1)}`);
  ok(gap > 3.2, `${T.road.id}: crossing ${gap.toFixed(1)}`);
  const m = T.mesh();
  ok(m.points.points < 65000 && Math.max(...m.index) < m.points.points, 'mesh');
  if (tracks.indexOf(T) % 2 === 0) console.log(T.road.id, 'lap', L.toFixed(0), 'tightest', tight.toFixed(1), 'crossing', gap > 90 ? '-' : gap.toFixed(1), 'triangles', m.index.length / 3);
}

/** Drives the player's kart: looks `far` ahead, right with the chance `skill`. */
function drive(n: number, skill: number, seed: number): { rank: number; time: number; chain: number } {
  const c = course(n);
  const T = tracks[c.road * 2 + (c.back ? 1 : 0)];
  const race = new Race(c, T.long, ['fox', 'panda', 'lion', 'robot'], seed);
  let q = seed + 1;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  let rank = 0;
  let chain = 0;
  let row = -1;
  race.on = (e) => {
    if (e.what === 'done' && e.who === 0) rank = race.rankOf(0);
  };
  for (let i = 0; i < 30; i++) race.step(1 / 60);
  race.go();
  let t = 0;
  while (race.state !== 'over' && t < 180) {
    const me = race.racers[0];
    const at = ((me.s % T.long) + T.long) % T.long;
    const next = race.signs.filter((g) => g.s > at + 0.4).sort((a, b) => a.s - b.s)[0];
    if (next && next.s - at < 6 && (next.row !== row || next.turns)) {
      const all = race.signs.filter((g) => g.row === next.row);
      if (next.row !== row) row = next.row;
      const good = all.filter((g) => g.points === 0);
      race.aim = rnd() < skill && good.length ? good[0].u : next.turns && good.length ? good[0].u : all[Math.floor(rnd() * 3)].u;
    }
    race.step(1 / 60);
    t += 1 / 60;
    chain = Math.max(chain, me.chain);
    for (const r of race.racers) ok(Number.isFinite(r.s + r.u + r.v + r.y) && Math.abs(r.u) < 1.72, 'on the road');
  }
  ok(rank > 0, `course ${n}: the player arrives`);
  for (let i = 0; i < 60 * 25; i++) race.step(1 / 60);
  ok(race.racers.every((r) => r.done > 0), 'everybody arrives');
  return { rank, time: t, chain };
}
void LANE;
void LAPS;
const table: string[] = [];
for (let n = 1; n <= COURSES; n += n < 4 ? 1 : 4) {
  const cell = (skill: number) => {
    const R = Array.from({ length: 14 }, (_, k) => drive(n, skill, 11 + k * 97));
    return `${(R.reduce((a, r) => a + r.rank, 0) / R.length).toFixed(1)} (${(R.reduce((a, r) => a + raceStars(r.rank), 0) / R.length).toFixed(1)}*, ${(R.reduce((a, r) => a + r.time, 0) / R.length).toFixed(0)} s, chain ${Math.max(...R.map((r) => r.chain))})`;
  };
  table.push(`course ${n}: good ${cell(0.95)} | middling ${cell(0.6)} | asleep ${cell(0)}`);
}
console.log(table.join('\n'));
if (bad) {
  console.error(bad, 'errors');
  process.exit(1);
}
console.log('race ok');
