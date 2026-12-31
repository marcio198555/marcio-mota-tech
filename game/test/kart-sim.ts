// Not a test: thousands of races, to balance the surprises and the classes. npx tsx test/kart-sim.ts [races] [class] [courses,by,comma]
// The eighth driver stands for a person: a hand of a given skill (0 a small child, 1 very good).
import { Race, coinRows, racingLine, still } from '../src/kart';
import { Road } from '../src/kart-road';
declare const process: { argv: string[] };
const node = (name: string): Promise<any> => import('node:' + name);
const { readFileSync } = await node('fs');
const { gunzipSync } = await node('zlib');
const load = (id: string) => {
  const raw = gunzipSync(readFileSync(`assets/race/${id}.bin`));
  const n = raw.readUInt32LE(0);
  const info = JSON.parse(raw.subarray(4, 4 + n).toString());
  const [at, size] = info.parts.track;
  return { info, road: new Road(new Float32Array(raw.buffer.slice(raw.byteOffset + 4 + n + at, raw.byteOffset + 4 + n + at + size * 4)), info.L, info.ramps) };
};
const CARS = ['kart', 'formula', 'gt', 'duck', 'buggy', 'retro', 'shark', 'monster'];
const many = Number(process.argv[2] ?? 100);
const classes = process.argv[3] === undefined ? [0, 1, 2, 3] : [Number(process.argv[3])];
const tracks = (process.argv[4]?.split(',') ?? ['beach', 'mill', 'snow', 'city', 'canyon', 'sweet', 'jungle', 'space']).map((id) => ({ id, ...load(id) })).map((t) => ({ ...t, coins: coinRows(t.road, racingLine(t.road), t.info.start, t.info.items) }));
const SKILL = [0.28, 0.6, 0.92, 1];
const HELP = [0.86, 0.7, 0.6, 0.5];
for (const speed of classes) {
  for (const [name, good] of [['child', 0.1], ['middle', 0.55], ['good', 0.95]] as const) {
    const places = Array(8).fill(0);
    let sum = 0, hits = 0, got = 0, leads = 0, spread = 0, lastUp = 0, finalGap = 0, lastLapLead = 0;
    const byItem: Record<string, number> = {};
    for (let r = 0; r < many; r++) {
      const T = tracks[r % tracks.length];
      const race = new Race({ road: T.road, start: T.info.start, laps: T.info.laps, items: T.info.items, pads: T.info.pads, coins: T.coins, speed, skill: SKILL[speed], help: HELP[speed], seed: r * 31 + 7, drivers: CARS.map((car, i) => ({ toy: 'fox', car: CARS[(i + r) % 8], person: i === 7 })) });
      const hand = still();
      let steps = 0, lead = -1, wob = 0, atLast = -1;
      const me = race.karts[7];
      while (me.done === null && steps < 60 * 300) {
        race.step(() => {
          const k = me;
          const look = 4 + k.v * 0.35;
          if (steps % 40 === 0) wob = (race.rnd() - 0.5) * 2 * (1 - good) * 0.6;
          const want = Math.atan2(race.best(k.s + look) - k.u, look * 0.8);
          const st = Math.max(-1, Math.min(1, (want - k.psi) * (1.2 + 1.4 * good) + (T.road.bend(k.s + 1.5) * k.v * 0.5) / 1.95 * good + wob));
          Object.assign(hand, { steer: st, item: !!k.item && steps % (good > 0.5 ? 100 : 240) === 0, hop: false, drift: good > 0.7 && Math.abs(T.road.bend(k.s + 3)) > 0.055 && Math.abs(st) > 0.3 });
          if (steps === 0 || (race.t > -0.3 && race.t < -0.28)) hand.hop = good > 0.7;
          return hand;
        });
        for (const e of race.events) {
          if (e.k === 'hit') { hits += e.i === 7 ? 1 : 0; byItem[e.how] = (byItem[e.how] ?? 0) + 1; }
          if (e.k === 'got' && e.i === 7) got++;
        }
        race.events.length = 0;
        const first = race.karts.find((k) => k.place === 1)!.i;
        if (race.t > 3 && first !== lead) { if (lead >= 0) leads++; lead = first; }
        if (atLast < 0 && me.lap === T.info.laps) atLast = me.place;
        steps++;
      }
      const ways = race.karts.map((k) => k.way).sort((a, b) => b - a);
      spread += ways[0] - ways[5];
      places[me.place - 1]++;
      sum += me.place;
      lastUp += atLast - me.place;
      lastLapLead += atLast === 1 ? 1 : 0;
      finalGap += me.place === 1 ? ways[0] - ways[1] : ways[0] - me.way;
    }
    const n = many;
    console.log(`class ${speed} ${name.padEnd(6)} place ${(sum / n).toFixed(1)} win ${((places[0] / n) * 100).toFixed(0)}% top3 ${(((places[0] + places[1] + places[2]) / n) * 100).toFixed(0)}% last ${((places[7] / n) * 100).toFixed(0)}% | hit ${(hits / n).toFixed(1)}/race got ${(got / n).toFixed(1)} | leader changes ${(leads / n).toFixed(1)} field ${(spread / n).toFixed(0)} gap ${(finalGap / n).toFixed(0)} gained in last lap ${(lastUp / n).toFixed(1)} | ${Object.entries(byItem).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(' ')}`);
  }
}
