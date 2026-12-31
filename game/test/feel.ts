// Not a test: how a beginner, a player and a good player end up in the three classes (npx tsx test/feel.ts [circuit]).
import { ITEMS, Race, coinRows, racingLine, still } from '../src/kart';
import type { KartInput } from '../src/kart';
import { Road } from '../src/kart-road';
void ITEMS;
interface Raw extends Uint8Array { readUInt32LE(at: number): number; subarray(a: number, b?: number): Raw }
const node = (name: string): Promise<unknown> => import('node:' + name);
const { readFileSync, readdirSync } = (await node('fs')) as { readFileSync(p: string): Uint8Array; readdirSync(p: string): string[] };
const { gunzipSync } = (await node('zlib')) as { gunzipSync(b: Uint8Array): Raw };
const { argv } = (await node('process')) as { argv: string[] };
const HELP = [0.86, 0.7, 0.6];
const SKILL = [0.28, 0.6, 0.92];
const CARS = ['kart', 'formula', 'gt', 'duck', 'buggy', 'retro', 'shark', 'monster'];
for (const file of readdirSync('assets/race/').filter((f) => f.endsWith('.bin') && (!argv[2] || f.startsWith(argv[2])))) {
  const raw = gunzipSync(readFileSync('assets/race/' + file));
  const n = raw.readUInt32LE(0);
  const info = JSON.parse(raw.subarray(4, 4 + n).toString());
  const [at, size] = info.parts.track;
  const road = new Road(new Float32Array(raw.buffer.slice(raw.byteOffset + 4 + n + at, raw.byteOffset + 4 + n + at + size * 4)), info.L, info.ramps);
  const line = racingLine(road);
  const out: string[] = [];
  for (const speed of [0, 1, 2]) for (const who of ['beginner', 'player', 'good']) {
    const places: number[] = [];
    let rough = 0;
    let steps = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const race = new Race({ road, start: info.start, laps: info.laps, items: info.items, pads: info.pads, coins: coinRows(road, line, info.start, info.items, seed), speed, skill: SKILL[speed], help: HELP[speed], seed, drivers: CARS.map((car, i) => ({ toy: 'fox', car, person: i === 5 })) });
      const me = race.karts[5];
      const hand: KartInput = still();
      const [late, off, wobble] = who === 'beginner' ? [22, 1.2, 0.55] : who === 'player' ? [13, 0.6, 0.25] : [8, 0.2, 0.08];
      const past: number[] = [];
      let drift = 0;
      let rnd = seed * 77;
      const dice = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
      let aim = 0;
      for (let i = 0; i < 60 * 500 && me.done === null; i++) {
        if (i % 50 === 0) aim = (dice() - 0.5) * 2 * off;
        const look = 4 + me.v * (who === 'beginner' ? 0.22 : 0.32);
        const want = Math.atan2(race.best(me.s + look) + aim - me.u, look * 0.8);
        const now = road.bend(me.s + 1.5);
        past.push(Math.max(-1, Math.min(1, (want - me.psi) * 2.2 + (now * me.v * 0.45) / 1.95 + (dice() - 0.5) * wobble)));
        hand.steer = past.length > late ? (past.shift() as number) : 0;
        hand.item = !!me.item && who !== 'beginner' ? i % (who === 'good' ? 60 : 200) === 0 : i % 500 === 0;
        // the bends: a player slides now and then, a good one always
        hand.hop = false;
        if (who !== 'beginner' && !drift && Math.abs(now) > 0.05 && me.v > 9 && (who === 'good' || dice() < 0.02)) { drift = 1; hand.hop = true; }
        if (drift && Math.abs(road.bend(me.s + 3)) < 0.03) drift = 0;
        hand.drift = !!drift;
        race.step((k) => (k === 5 ? hand : still()));
        race.events.length = 0;
        if (me.rough) rough++;
        steps++;
      }
      places.push(me.place);
    }
    out.push(`${speed} ${who}: ${(places.reduce((a, b) => a + b, 0) / places.length).toFixed(1)} [${places.join('')}] ${((100 * rough) / steps).toFixed(1)} %`);
  }
  console.log(file.replace('.bin', '') + '\n  ' + out.join('\n  '));
}
