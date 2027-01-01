// The way to the server of the online duel (online.ts), tried with the stand-in of tools/online, which checks the real
// rules for every request. Without its parts (npm ci in tools/online) this test is left out.
//   npx tsx test/online.test.ts

declare const process: { argv: string[]; exit(c: number): void; execPath: string; stdout: { write(s: string): void } };
const node = (name: string): Promise<any> => import('node:' + name); // eslint-disable-line @typescript-eslint/no-explicit-any

let bad = 0;
const ok = (what: string, v: unknown): void => {
  if (!v) {
    bad++;
    console.log('  WRONG: ' + what);
  }
};
const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
// (the machine may be crowded: wait for what is expected, not for a fixed time)
const till = async (done: () => boolean, ms = 15000): Promise<void> => {
  for (const end = Date.now() + ms; !done() && Date.now() < end; ) await pause(20);
};

async function main(): Promise<void> {
  const { spawn } = await node('child_process');
  const fs = await node('fs');
  const { fileURLToPath } = await node('url');
  const dir = fileURLToPath(new URL('../../tools/online/', import.meta.url));
  if (!fs.existsSync(dir + 'node_modules/targaryen')) {
    console.log('online: left out (npm ci in tools/online first)');
    return;
  }
  const child = spawn(process.execPath, [dir + 'server.mjs', '0', '40'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const port: number = await new Promise((r) => child.stdout.on('data', (d: unknown) => r(JSON.parse(String(d)).port)));
  const base = `http://127.0.0.1:${port}`;

  // what a browser has and Node does not
  const g = globalThis as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const kept = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  g.window = g;
  g.location = { search: `?debug&net=${port}` };
  g.EventSource = class {
    readyState = 0;
    onerror: (() => void) | null = null;
    private on: Record<string, ((e: { data: string }) => void)[]> = {};
    private stop = new AbortController();
    constructor(url: string) {
      void this.run(url);
    }
    addEventListener(k: string, f: (e: { data: string }) => void): void {
      (this.on[k] ??= []).push(f);
    }
    close(): void {
      this.readyState = 2;
      this.stop.abort();
    }
    private async run(url: string): Promise<void> {
      try {
        const r = await fetch(url, { headers: { Accept: 'text/event-stream' }, signal: this.stop.signal });
        if (!r.ok) throw new Error(String(r.status));
        this.readyState = 1;
        const read = r.body!.getReader();
        let text = '';
        for (;;) {
          const { done, value } = await read.read();
          if (done) break;
          text += new TextDecoder().decode(value);
          let i;
          while ((i = text.indexOf('\n\n')) >= 0) {
            const [a, b] = text.slice(0, i).split('\n');
            text = text.slice(i + 2);
            for (const f of this.on[a.slice(7)] ?? []) f({ data: b.slice(6) });
          }
        }
      } catch {
        if (this.readyState === 2) return;
        this.readyState = 2;
        this.onerror?.();
      }
    }
  };

  const O = await import('../src/online');
  const D = await import('../src/duel');
  const line = async (as: string): Promise<InstanceType<typeof O.Line>> => {
    g.location.search = `?debug&net=${port}&as=${as}`;
    const l = new O.Line();
    await l.sign();
    return l;
  };
  const me = (n: number): import('../src/online').Who => ({ name: n, toy: n + 1, rank: n + 2 });
  const dump = async (): Promise<any> => (await fetch(base + '/_dump')).json(); // eslint-disable-line @typescript-eslint/no-explicit-any
  const log = async (): Promise<string[]> => (await fetch(base + '/_log')).json();
  const yes = (): boolean => true;

  try {
    // ---- a number of its own, the same the next time
    const a = await line('1');
    const b = await line('2');
    ok('two phones, two numbers', a.uid && b.uid && a.uid !== b.uid);
    const a2 = await line('1');
    ok('the same phone keeps its number', a2.uid === a.uid);

    // ---- nobody there
    let t = Date.now();
    ok('nobody comes', (await O.find(a, me(1), 700, yes)) === null);
    ok('... and it did not take for ever', Date.now() - t < 8000);
    await pause(200);
    let d = await dump();
    ok('nothing is left behind', !d?.v1?.w && !d?.v1?.m);

    // ---- two who look for somebody at the same moment, ten times
    for (let k = 0; k < 10; k++) {
      const [x, y] = await Promise.all([O.find(a, me(1), 20000, yes), pause(k * 40).then(() => O.find(b, me(2), 20000, yes))]);
      ok(`meeting ${k}: both are in a room`, x && y);
      if (!x || !y) continue;
      if (x.start - performance.now() < 5000) console.log(`  (meeting ${k} took long: ${Math.round(x.start - performance.now())} ms left)`);
      ok(`meeting ${k}: the same one`, x.slot === y.slot && x.seed === y.seed && x.role !== y.role);
      ok(`meeting ${k}: they see each other`, x.other.name === 2 && x.other.toy === 3 && x.other.rank === 4 && y.other.name === 1);
      ok(`meeting ${k}: they start together (${Math.round(x.start - y.start)} ms)`, Math.abs(x.start - y.start) < 150 && x.start - performance.now() > 3500);
      if (k === 0) {
        // a race: both send their arrows, both can read them
        const seed = x.seed;
        const run = (pace: number): string[] => {
          const out: string[] = [];
          let at = 0;
          let all = '';
          for (let r = 0; r < D.RACE_BOARDS; r++) {
            const s = new D.Side(D.duelLevel(r, false, 1, seed));
            while (s.board.remaining) {
              const free = s.board.freeArrows();
              const i = (r * 7 + free.length * 3) % free.length;
              at += pace;
              all += D.moveCode(i, free.length === 2, at);
              s.board.remove(free[i]);
              out.push(all);
            }
          }
          return out;
        };
        const [mine, his] = [run(500), run(610)];
        const seen = new D.Live(seed, 1, D.RACE_BOARDS);
        for (let i = 0; i < Math.max(mine.length, his.length); i++) {
          if (mine[i]) x.tell(mine[i]);
          if (his[i]) y.tell(his[i]);
          seen.read(y.heard());
          await pause(4);
        }
        await till(() => y.heard() === mine[mine.length - 1] && x.heard() === his[his.length - 1]);
        seen.read(y.heard());
        const back = new D.Live(seed, 1, D.RACE_BOARDS);
        back.read(x.heard());
        ok('all my arrows have arrived', y.heard() === mine[mine.length - 1] && !seen.bad);
        ok('all of his too', x.heard() === his[his.length - 1] && !back.bad);
        ok('the times are right', seen.total === mine.length * 500 && back.total === Math.round((his.length * 610) / 20) * 20);
        // gestures
        x.react(3);
        let felt = -1;
        await till(() => (felt = y.mood()) !== -1);
        ok('a gesture', felt === 3 && y.mood() === -1);
        // once more
        const both = await Promise.all([x.again(15000), pause(300).then(() => y.again(15000))]);
        ok('once more', both[0] && both[1] && x.game === 1 && y.game === 1);
        ok('other boards', x.seed === y.seed && x.seed !== seed && x.heard() === '');
        ok(`again together (${Math.round(x.start - y.start)} ms)`, Math.abs(x.start - y.start) < 150);
        x.tell(D.moveCode(0, false, 900));
        await till(() => y.heard().length === 4);
        ok('the new race has its own arrows', y.heard().length === 4);
        // he is quiet, he is gone
        ok('signs of life', y.quiet() < 3000);
        y.leave();
        await till(() => x.gone());
        ok('he has left', x.gone() && !x.cut());
        x.leave();
        await pause(250);
        d = await dump();
        ok('the room is cleared', !d?.v1?.m);
      } else {
        x.leave();
        await pause(120);
        y.leave();
        await pause(120);
      }
    }
    d = await dump();
    ok('all rooms are cleared, no ticket is left', !d?.v1?.m && !d?.v1?.w);

    // ---- whoever comes in and is gone again does not count: the one who waits goes on, and the next one meets him
    {
      const c = await line('3');
      let told = false;
      const waits = O.find(a, me(1), 30000, yes).then((r) => ((told = true), r));
      let w: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
      await till(() => {
        void dump().then((x) => (w = x?.v1?.w ?? null));
        return !!w;
      });
      const short = await O.Room.join(b, me(2), String(w.s), String(w.k));
      await pause(400);
      short?.leave();
      await pause(900);
      ok('a visitor who leaves at once is nobody met', !!short && !told);
      const [x, y] = await Promise.all([waits, O.find(c, me(3), 20000, yes)]);
      ok('... and the next one is met', x && y && x.slot === y.slot);
      x?.leave();
      y?.leave();
      await pause(300);
    }

    // ---- a pass that has run out is not « no »
    const before = a.uid;
    await fetch(base + '/_expire', { method: 'POST' });
    const again = await a.ask('GET', 'v1/w');
    ok('a new pass and the same question once more', again.ok && a.uid === before && a.dead === 0);
    for (const l of [b]) await l.ask('GET', 'v1/w');

    // ---- five at once: two pairs, one stays alone
    const five = await Promise.all(['1', '2', '3', '4', '5'].map((k) => line(k)));
    const got = await Promise.all(five.map((l, i) => pause(i * 25).then(() => O.find(l, me(i), 5000, yes))));
    const rooms = got.filter((r) => r);
    const slots = new Map<string, number>();
    for (const r of rooms) slots.set(r!.slot, (slots.get(r!.slot) ?? 0) + 1);
    ok(`five at once: ${rooms.length} are in ${slots.size} rooms`, rooms.length === 4 && slots.size === 2 && [...slots.values()].every((n) => n === 2));
    for (const r of rooms) r!.leave();
    await pause(400);

    // ---- a ticket of somebody who has gone away is worth nothing after a while
    const ghost = await O.Room.open(a, me(1));
    await a.ask('PUT', 'v1/w', { u: a.uid, s: ghost!.slot, k: ghost!.key, at: { '.sv': 'timestamp' } });
    t = Date.now();
    const lone = O.find(b, me(2), 9000, yes);
    await pause(5200);
    await fetch(base + '/_clock?add=13000', { method: 'POST' });
    const third = await O.find(five[2], me(3), 9000, yes);
    const second = await lone;
    ok('after somebody who does not answer, the next one is found', !!third && !!second && third.slot === second.slot);
    third?.leave();
    second?.leave();
    ghost?.leave();

    // ---- races that lie ready
    ok('no race yet', (await O.races(a)).length === 0);
    const code = 'A'.repeat(130);
    const k1 = await O.leaveRace(a, me(7), code, 43210.4);
    ok('a race is left there', k1 && k1.at > 1e12);
    const list = await O.races(b);
    ok('the others find it', list.length === 1 && list[0].code === code && list[0].who.name === 7 && list[0].ms === 43210 && list[0].at === k1!.at);
    await O.report(b, list[0].i, true);
    await O.report(b, list[0].i, true);
    await O.report(b, list[0].i, false);
    const now = await O.raceAt(a, k1!.i, k1!.at);
    ok('its owner sees how it went', now?.w === 2 && now?.f === 1);
    ok('another race is not mine', (await O.raceAt(a, k1!.i, k1!.at - 1)) === null);

    // ---- what the rules do not allow
    const no = async (what: string, p: Promise<import('../src/online').Answer>): Promise<void> => ok('not allowed: ' + what, (await p).code === 401);
    const own = await O.Room.open(a, me(1));
    await no('a room of somebody else', b.ask('PUT', `v1/m/${own!.slot}`, { a: { u: b.uid, k: 'abcdefghij', n: 1, y: 1, l: 1, at: { '.sv': 'timestamp' } }, d: 1 }));
    await no('the wrong key', b.ask('PUT', `v1/m/${own!.slot}/b`, { u: b.uid, k: 'abcdefghij', n: 1, y: 1, l: 1, at: { '.sv': 'timestamp' } }));
    await no('to look into it', b.ask('GET', `v1/m/${own!.slot}`));
    await no('a text instead of a name', a.ask('PUT', `v1/m/${own!.slot}/a/n`, 'hello'));
    await no('something else in it', a.ask('PUT', `v1/m/${own!.slot}/a/text`, 'hello'));
    await no('to read everything', a.ask('GET', 'v1'));
    await no('all rooms', a.ask('GET', 'v1/m'));
    await no('to delete all races', a.ask('DELETE', 'v1/r'));
    await no('to replace a new race', b.ask('PUT', `v1/r/${k1!.i}`, { c: code, n: 1, y: 1, l: 1, t: 40000, at: { '.sv': 'timestamp' } }));
    await no('ten victories at once', b.ask('PUT', `v1/r/${k1!.i}/w`, 12));
    await no('a race in letters that are none', b.ask('PUT', 'v1/r/399', { c: '<script>alert(1)</script>...', n: 1, y: 1, l: 1, t: 40000, at: { '.sv': 'timestamp' } }));
    await no('another place', a.ask('PUT', 'v2/x', 1));
    own!.leave();

    // ---- no connection
    await fetch(base + '/_down?on=1', { method: 'POST' });
    t = Date.now();
    let said = '';
    await O.find(a, me(1), 5000, yes).catch((e: Error) => (said = e instanceof O.NoLine ? 'no line' : String(e)));
    ok('no connection is said at once', said === 'no line' && Date.now() - t < 4500);
    await fetch(base + '/_down?on=0', { method: 'POST' });

    const strange = (await log()).filter((l) => !/hello|v2|text|abcdefghij|399|\/w 12|DELETE v1\/r|read|"t":40000/.test(l));
    if (process.argv.includes('-v')) console.log(strange.join('\n'));
  } finally {
    child.kill();
  }
  console.log(bad ? `online: ${bad} WRONG` : 'online ok');
  process.exit(bad ? 1 : 0);
}
void main();
