// A race over the net without a net: several phones (each with its own rules of the race) on a real circuit, their lines
// travelling late, unevenly and sometimes not at all; one player leaves in the middle, another one puts the app aside.
import { Race, STEP, coinRows, racingLine, still } from '../src/kart';
import type { Kart, KartInput } from '../src/kart';
import { Road } from '../src/kart-road';
import { Link, START_AFTER } from '../src/kart-link';
import type { LinkSetup, Person } from '../src/kart-link';
import { computers, dice, friendCode, gridOf, readPacket, roomOfCode, writePacket, Judge, fastest, sendEvery } from '../src/kart-net';
import type { Sample } from '../src/kart-net';
declare const process: { exit(code: number): never; env: Record<string, string | undefined> };
interface Raw extends Uint8Array {
  readUInt32LE(at: number): number;
  subarray(a: number, b?: number): Raw;
}
const node = (name: string): Promise<unknown> => import('node:' + name);
const { readFileSync } = (await node('fs')) as { readFileSync(p: string): Uint8Array };
const { gunzipSync } = (await node('zlib')) as { gunzipSync(b: Uint8Array): Raw };
let bad = 0;
const ok = (c: boolean, text: string) => {
  if (!c) {
    bad++;
    console.log('  FAIL ' + text);
  }
};
const load = (id: string) => {
  const raw = gunzipSync(readFileSync(`assets/race/${id}.bin`));
  const n = raw.readUInt32LE(0);
  const info = JSON.parse(raw.subarray(4, 4 + n).toString());
  const [at, size] = info.parts.track;
  const track = new Float32Array(raw.buffer.slice(raw.byteOffset + 4 + n + at, raw.byteOffset + 4 + n + at + size * 4));
  return { info, road: new Road(track, info.L, info.ramps) };
};

// ---- the letters ------------------------------------------------------------------------------------------------------------
{
  const q: Sample = { seat: 3, way: -7.4, u: -3.21, h: 1.2, v: 14.37, psi: -0.4, steer: 0.7, air: true, slide: -1, level: 2, spin: false, bubble: true, ride: false, rain: true, rough: false, push: true, magnet: false, splash: true, flat: false, away: false, coins: 7, item: 'spring', done: null };
  const text = writePacket({ t: 12.34, karts: [q, { ...q, seat: 5, done: 98765, slide: 1 }], events: [{ n: 9, k: 'use', seat: 3, t: 12.1, item: 'arrow', back: true, again: true, s: 444.4, u: -2, v: 15, to: 6 }, { n: 10, k: 'hit', seat: 5, t: 12.2, by: 3, how: 'honey' }, { n: 11, k: 'saved', seat: 5, t: 12.3 }] });
  const p = readPacket(text);
  ok(!!p && p.karts.length === 2 && p.events.length === 3, 'a packet comes back');
  ok(!!p && Math.abs(p.t - 12.34) < 0.011 && Math.abs(p.karts[0].way + 7.4) < 0.03 && Math.abs(p.karts[0].u + 3.21) < 0.03 && Math.abs(p.karts[0].v - 14.37) < 0.03, 'numbers come back');
  ok(!!p && p.karts[0].item === 'spring' && p.karts[0].slide === -1 && p.karts[0].level === 2 && p.karts[0].coins === 7 && p.karts[1].done === 98765 && p.karts[1].slide === 1, 'states come back');
  ok(/^[A-Za-z0-9_.~-]+$/.test(text), 'only letters the server takes');
  for (const junk of ['', 'x', '!!!.???', 'AAA.zz~u~h~~', text.slice(0, 11), 5, null]) {
    const r = readPacket(junk);
    ok(!r || (r.karts.length === 0 && r.events.length === 0), `junk is no packet: ${String(junk)}`);
  }
  const big = writePacket({ t: 100, karts: Array.from({ length: 8 }, (_, seat) => ({ ...q, seat, done: 200000 })), events: Array.from({ length: 14 }, (_, n) => ({ n, k: 'use' as const, seat: 1, t: 100, item: 'arrow' as const, back: false, again: false, s: 1, u: 1, v: 1, to: 1 })) });
  ok(big.length <= 600, `the longest line fits: ${big.length}`);
  for (let room = 0; room < 1000; room += 37) ok(roomOfCode(friendCode(room, 777)) === room, 'code ' + room);
  ok(roomOfCode('0123') === -1 && roomOfCode('9999999999') === -1, 'no code');
  ok(new Set(gridOf(5)).size === 8 && gridOf(5).join() === gridOf(5).join() && gridOf(5).join() !== gridOf(6).join(), 'the grid from the dice');
  ok(computers(5, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'], ['x', 'y'], 100).length === 8 && dice(1)() === dice(1)(), 'the computers from the dice');
  ok(sendEvery(1) === 0 && sendEvery(2) >= 125 && sendEvery(8) <= 200, 'how often');
  const j = new Judge(fastest(1));
  ok(j.take(q, 1) && !j.take({ ...q, way: 400 }, 1.2) && j.wrong === 1 && !j.finish(10000, 3, 400) , 'nobody jumps ahead');
}

// ---- whole races ------------------------------------------------------------------------------------------------------------

interface Phone {
  seat: number;
  link: Link;
  race: Race;
  /** Offset of its clock against the true one (s). */
  skew: number;
  alive: boolean;
  asleep: boolean;
}

function play(course: string, speed: number, humans: number[], opts: { leave?: [number, number]; sleep?: [number, number, number]; lag?: [number, number]; loss?: number; seed?: number } = {}) {
  const { info, road } = load(course);
  const line = racingLine(road);
  const seed = opts.seed ?? 12345;
  const people: (Person | null)[] = Array.from({ length: 8 }, (_, s) => (humans.includes(s) ? { toy: 'fox', car: 'kart', name: s, rank: 1 } : null));
  const rnd = dice(seed + 7);
  const [lagMin, lagMax] = opts.lag ?? [0.08, 0.3];
  const phones: Phone[] = humans.map((seat) => {
    const setup: LinkSetup = { course: course as LinkSetup['course'], speed, seed, people, me: seat, toys: ['panda', 'lion', 'robot', 'penguin', 'rabbit', 'frog', 'koala', 'owl'], cars: ['kart', 'gt', 'duck', 'buggy'], names: 100 };
    const link = new Link(setup);
    const race = new Race({ road, start: info.start, laps: info.laps, items: info.items, pads: info.pads, coins: coinRows(road, line, info.start, info.items, seed), speed, skill: 0.6, help: 0.6, drivers: link.grid, seed });
    race.t = -START_AFTER;
    link.begin(race);
    return { seat, link, race, skew: (rnd() - 0.5) * 0.04, alive: true, asleep: false };
  });
  let mail: { at: number; to: number; from: number; text: string }[] = [];
  const think = (race: Race, k: Kart): KartInput => ({ ...(race as unknown as { think(k: Kart): KartInput }).think(k) });
  let now = -START_AFTER;
  let worst = 0;
  let sum = 0;
  let count = 0;
  let jump = 0;
  let steps = 0;
  let longest = 0;
  const hits = { own: 0, seen: 0 };
  while (now < 400) {
    now += STEP;
    steps++;
    if (opts.leave && now >= opts.leave[1]) phones.find((p) => p.seat === opts.leave![0])!.alive = false;
    for (const ph of phones) {
      if (!ph.alive) continue;
      if (opts.sleep && ph.seat === opts.sleep[0]) {
        const sleeping = now >= opts.sleep[1] && now < opts.sleep[2];
        if (sleeping && !ph.asleep) {
          ph.asleep = true;
          const last = ph.link.line(now * 1000, true);
          if (last) for (const to of phones) if (to !== ph) mail.push({ at: now + 0.2, to: to.seat, from: ph.seat, text: last });
        }
        if (!sleeping && ph.asleep) {
          ph.asleep = false;
          ph.race.t = now + ph.skew;
          ph.link.returned(opts.sleep[2] - opts.sleep[1]);
        }
        if (ph.asleep) continue;
      }
      for (const m of mail) if (m.to === ph.seat && m.at <= now) ph.link.hear(m.from, m.text);
      const { race, link } = ph;
      link.before();
      const me = race.karts[link.self];
      race.step((i) => (i === link.self && race.t > 0 ? { ...think(race, me), item: !!me.item && rnd() < 0.005 } : still()));
      link.after(race.events);
      for (const e of race.events) if (e.k === 'hit') e.i === link.self ? hits.own++ : hits.seen++;
      race.events.length = 0;
      const text = link.line(now * 1000);
      if (text) {
        longest = Math.max(longest, text.length);
        for (const to of phones) if (to !== ph && to.alive && !to.asleep && rnd() > (opts.loss ?? 0.03)) mail.push({ at: now + lagMin + rnd() * (lagMax - lagMin), to: to.seat, from: ph.seat, text });
      }
    }
    mail = mail.filter((m) => m.at > now);
    // how far is what a phone shows from what the owner of the kart has? (a tenth of a second is the price of the way)
    if (steps % 30 === 0 && now > 4) {
      for (const a of phones) if (a.alive && !a.asleep) for (const k of a.race.karts) {
        if (!k.remote || k.done !== null) continue;
        const owner = phones.find((p) => p.alive && !p.asleep && !p.race.karts[k.i].remote);
        if (!owner || owner.race.karts[k.i].done !== null) continue;
        const d = Math.abs(owner.race.karts[k.i].way - k.way);
        // (a moment after somebody has left or come back everybody finds his place again)
        const settling = (opts.leave && Math.abs(now - opts.leave[1] - 3) < 4) || (opts.sleep && ((now > opts.sleep[1] && now < opts.sleep[1] + 2) || (now > opts.sleep[2] && now < opts.sleep[2] + 3)));
        if (settling) continue;
        worst = Math.max(worst, d);
        sum += d;
        count++;
      }
    }
    for (const ph of phones) if (ph.alive && !ph.asleep) for (const k of ph.race.karts) if (k.remote && now > 2 && !(opts.sleep && ph.seat === opts.sleep[0] && now < opts.sleep[2] + 2)) {
      if (Math.abs(k.ds) > 0.9 && process.env.DEBUG) console.log('jump', now.toFixed(2), 'phone', ph.seat, 'kart of', ph.link.seatOf[k.i], k.ds.toFixed(1), ph.link.present(ph.link.seatOf[k.i]));
      jump = Math.max(jump, Math.abs(k.ds));
    }
    if (phones.every((p) => !p.alive || p.race.karts.every((k) => k.done !== null))) break;
  }
  return { phones, now, worst, mean: sum / Math.max(1, count), jump, hits, longest };
}

function check(name: string, r: ReturnType<typeof play>, mean = 1.2) {
  const live = r.phones.filter((p) => p.alive);
  ok(live.every((p) => p.race.karts.every((k) => k.done !== null)), `${name}: everybody comes to the end on every phone (${live.map((p) => p.race.karts.filter((k) => k.done === null).length).join()} missing)`);
  const orders = live.map((p) => [...p.race.karts].sort((a, b) => (a.done ?? 1e9) - (b.done ?? 1e9)).map((k) => k.i));
  const times = live.map((p) => p.race.karts.map((k) => k.done ?? 0));
  const differ = Math.max(...times[0].map((t, i) => Math.max(...times.map((x) => Math.abs(x[i] - t)))));
  ok(differ < 0.05, `${name}: the same times everywhere (${differ.toFixed(3)} s)`);
  ok(r.mean < mean, `${name}: others are where they are shown (mean ${r.mean.toFixed(2)} m, worst ${r.worst.toFixed(1)})`);
  ok(r.jump < 0.9, `${name}: nothing jumps (${r.jump.toFixed(2)} m in a step)`);
  console.log(`  ${name}: ${r.now.toFixed(0)} s, error mean ${r.mean.toFixed(2)} m worst ${r.worst.toFixed(1)} m, step ${r.jump.toFixed(2)}, hits own ${r.hits.own} seen ${r.hits.seen}, line <= ${r.longest}, order ${orders[0].join('')}`);
}

check('two people', play('beach', 1, [0, 1]));
check('four people', play('mill', 2, [0, 2, 3, 6], { seed: 99 }));
check('eight people, bad line', play('canyon', 1, [0, 1, 2, 3, 4, 5, 6, 7], { lag: [0.2, 0.7], loss: 0.15, seed: 4 }), 2.5);
check('the first one leaves', play('beach', 1, [0, 3, 5], { leave: [0, 20], seed: 31 }), 1.5);
check('app put aside and back', play('snow', 1, [1, 4], { sleep: [4, 15, 32], seed: 8 }), 1.5);

console.log(bad ? `${bad} FAILED` : 'kart-net: all ok');
if (bad) process.exit(1);
