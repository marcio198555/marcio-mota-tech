// 5.0: a page for me: two players in one page meet on the real server and try everything the online duel needs, and
// everything its rules must refuse. Built by hand (see STATE: beta5/net.html); not part of the game.

import { LEAD_MS, Line, Room, find, leaveRace, raceAt, races, report } from './online';
import type { Answer, Who } from './online';
import { Live, RACE_BOARDS, Side, duelLevel, moveCode } from './duel';

const out = document.body.appendChild(document.createElement('pre'));
out.style.cssText = 'font: 15px/1.45 monospace; white-space: pre-wrap; padding: 12px';
let bad = 0;
const say = (s: string): void => void (out.textContent += s + '\n');
const ok = (what: string, v: unknown): void => {
  if (!v) bad++;
  say(`${v ? 'ok   ' : 'WRONG'} ${what}`);
};
const pause = (ms: number): Promise<void> => new Promise((r) => window.setTimeout(r, ms));
const me = (n: number): Who => ({ name: n, toy: n + 1, rank: n + 2 });
const yes = (): boolean => true;

async function player(as: string): Promise<Line> {
  history.replaceState(null, '', `?debug&as=${as}`);
  const l = new Line();
  const t = performance.now();
  await l.sign();
  say(`     player ${as}: signed in ${Math.round(performance.now() - t)} ms`);
  return l;
}

async function run(): Promise<void> {
  const a = await player('t1');
  const b = await player('t2');
  ok('two numbers', a.uid && b.uid && a.uid !== b.uid);
  let t = performance.now();
  const w = await a.ask('GET', 'v1/w');
  ok(`the ticket can be read: ${w.code} ${JSON.stringify(w.data)} (${Math.round(performance.now() - t)} ms)`, w.ok);
  t = performance.now();
  ok('nobody comes', (await find(a, me(1), 2500, yes)) === null);
  say(`     ${Math.round(performance.now() - t)} ms`);
  for (let k = 0; k < 3; k++) {
    t = performance.now();
    const [x, y] = await Promise.all([find(a, me(1), 9000, yes), pause(k * 300).then(() => find(b, me(2), 9000, yes))]);
    ok(`meeting ${k} (${Math.round(performance.now() - t)} ms)`, x && y && x.slot === y.slot && x.seed === y.seed);
    if (!x || !y) continue;
    ok(`they start together: ${Math.round(x.start - y.start)} ms apart, in ${Math.round(x.start - performance.now())} of ${LEAD_MS} ms`, Math.abs(x.start - y.start) < 120);
    if (!k) {
      const seed = x.seed;
      let all = '';
      let at = 0;
      const sent: number[] = [];
      const seen = new Live(seed, 1, RACE_BOARDS);
      const late: number[] = [];
      for (let r = 0; r < RACE_BOARDS; r++) {
        const s = new Side(duelLevel(r, false, 1, seed));
        while (s.board.remaining) {
          const free = s.board.freeArrows();
          at += 200;
          all += moveCode(0, false, at);
          s.board.remove(free[0]);
          x.tell(all);
          sent.push(performance.now());
          for (let q = 0; q < 20; q++) {
            await pause(10);
            const had = seen.waiting;
            seen.read(y.heard());
            for (let n = had; n < seen.waiting; n++) late.push(performance.now() - sent[n]);
          }
        }
      }
      for (let q = 0; q < 100 && seen.total < 0; q++) {
        await pause(20);
        const had = seen.waiting;
        seen.read(y.heard());
        for (let n = had; n < seen.waiting; n++) late.push(performance.now() - sent[n]);
      }
      late.sort((p, q) => p - q);
      ok(`all ${sent.length} arrows arrive; half of them within ${Math.round(late[late.length >> 1])} ms, the slowest ${Math.round(late[late.length - 1])} ms`, seen.total === at && !seen.bad);
      x.react(4);
      await pause(900);
      ok('a gesture', y.mood() === 4);
      const both = await Promise.all([x.again(5000), pause(400).then(() => y.again(5000))]);
      ok(`once more: ${Math.round(x.start - y.start)} ms apart`, both[0] && both[1] && x.game === 1 && y.game === 1 && Math.abs(x.start - y.start) < 120);
      await pause(4500);
      ok(`signs of life (${Math.round(y.quiet())} ms)`, y.quiet() < 5200);
      y.leave();
      await pause(900);
      ok('he has left', x.gone());
      x.leave();
    } else {
      x.leave();
      y.leave();
    }
    await pause(700);
  }
  const code = 'A'.repeat(130);
  const kept = await leaveRace(a, me(7), code, 43210);
  ok(`a race is left: ${JSON.stringify(kept)}`, kept && kept.at > 1e12);
  if (kept) {
    const l = (await races(b)).find((r) => r.at === kept.at);
    ok('the other one finds it', l && l.code === code && l.ms === 43210);
    await report(b, kept.i, true);
    await report(b, kept.i, false);
    await report(b, kept.i, false);
    const n = await raceAt(a, kept.i, kept.at);
    ok(`its owner sees how it went: ${n?.w} / ${n?.f}`, n?.w === 1 && n?.f === 2);
  }
  const no = async (what: string, p: Promise<Answer>): Promise<void> => {
    const r = await p;
    ok(`not allowed: ${what} (${r.code})`, r.code === 401);
  };
  const NOW = { '.sv': 'timestamp' };
  const own = await Room.open(a, me(1));
  if (!own) return ok('a room', false);
  await no('a room of somebody else', b.ask('PUT', `v1/m/${own.slot}`, { a: { u: b.uid, k: 'abcdefghij', n: 1, y: 1, l: 1, at: NOW }, d: 1 }));
  await no('the wrong key', b.ask('PUT', `v1/m/${own.slot}/b`, { u: b.uid, k: 'abcdefghij', n: 1, y: 1, l: 1, at: NOW }));
  await no('to look into it', b.ask('GET', `v1/m/${own.slot}`));
  await no('a text instead of a name', a.ask('PUT', `v1/m/${own.slot}/a/n`, 'hello'));
  await no('something else in it', a.ask('PUT', `v1/m/${own.slot}/a/text`, 'hello'));
  await no('everything', a.ask('GET', 'v1'));
  await no('all rooms', a.ask('GET', 'v1/m'));
  await no('to delete all races', a.ask('DELETE', 'v1/r'));
  if (kept) await no('to replace a new race', b.ask('PUT', `v1/r/${kept.i}`, { c: code, n: 1, y: 1, l: 1, t: 40000, at: NOW }));
  if (kept) await no('ten victories at once', b.ask('PUT', `v1/r/${kept.i}/w`, 12));
  await no('signs that are none', b.ask('PUT', 'v1/r/399', { c: '<script>alert(1)</script>...', n: 1, y: 1, l: 1, t: 40000, at: NOW }));
  await no('another place', a.ask('PUT', 'v2/x', 1));
  own.leave();
}
run()
  .catch((e) => ok('stopped: ' + String(e), false))
  .finally(() => say(bad ? `\n${bad} WRONG` : '\nALL GOOD'));
