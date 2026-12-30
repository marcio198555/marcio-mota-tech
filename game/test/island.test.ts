// 5.0: the island: nobody walks into the sea, a house or the pond; everything of an island survives its link.
import { TOYS } from '../src/cards';
import { decodeIsle, encodeIsle, isleInUrl, isleSave } from '../src/isle-code';
import { IslandLife, PARTS, partOf } from '../src/island-life';
import { unpackLand } from '../src/land-data';
import { nightAt, winterNow } from '../src/mode-island';
import { Orbit } from '../src/orbit';

declare const process: { exit(code: number): never };
// no Node types in this project: only these few functions are needed
const node = (name: string): Promise<unknown> => import('node:' + name);
(globalThis as { window?: unknown }).window ??= globalThis;
let bad = 0;
const ok = (c: boolean, what: string) => {
  if (c) return;
  bad++;
  console.error('FAIL', what);
};

async function main(): Promise<void> {
  const { readFileSync } = (await node('fs')) as { readFileSync(f: string): Uint8Array };
  // ---- links
  for (let i = 0; i < 400; i++) {
    const keys = TOYS.filter((_, k) => (k * 7 + i * 13) % 11 < (i % 11) + 1);
    const at: Record<string, [number, number]> = {};
    keys.slice(0, i % 9).forEach((k, j) => (at[k] = [Math.round((j - 4) * 7.3) / 5, Math.round((4 - j) * 9.1) / 5]));
    const from = ['', 'Marcio', 'Zoë', 'Юля', '小明'][i % 5];
    const code = encodeIsle({ keys: [...keys], at, from });
    const back = decodeIsle(code);
    ok(!!back && back.from === from && back.keys.join() === keys.join() && Object.keys(at).every((k) => Math.abs((back.at[k]?.[0] ?? 99) - at[k][0]) < 0.101 && Math.abs((back.at[k]?.[1] ?? 99) - at[k][1]) < 0.101), `link ${i}`);
    ok(isleInUrl('https://x.y/play/?isle=' + code) === code, 'address');
    const broken = code.slice(0, 5) + (code[5] === 'A' ? 'B' : 'A') + code.slice(6);
    ok(decodeIsle(broken) === null, 'damaged link ' + i);
  }
  const all = encodeIsle({ keys: [...TOYS], at: Object.fromEntries(TOYS.map((k) => [k, [1, 1] as [number, number]])), from: 'Marcio Filipe' });
  console.log('longest island code', all.length);
  ok(all.length < 330, 'length');
  const odd = isleSave({ here: ['fox', 'fox', 'nobody', 5 as never], at: { fox: [99, 0], bee: [1, 2], x: [1, 1] }, told: -3 as never });
  ok(odd.here.join() === 'fox' && !odd.at.fox && odd.at.bee[1] === 2 && odd.told === 0, 'save');
  ok(isleSave(undefined).here.length === 0, 'no save');

  // ---- hours and seasons
  ok(winterNow(new Date(2027, 0, 5), 'Europe/Zurich') && !winterNow(new Date(2027, 6, 5), 'Europe/Zurich') && winterNow(new Date(2027, 6, 5), 'America/Sao_Paulo') && !winterNow(new Date(2027, 0, 5), 'Australia/Sydney'), 'seasons');
  ok(nightAt(new Date(2027, 0, 5, 12), true) === 0 && nightAt(new Date(2027, 0, 5, 23), true) === 1 && nightAt(new Date(2027, 0, 5, 3), true) === 1 && nightAt(new Date(2027, 6, 5, 20), false) < 0.5, 'hours');

  // ---- life
  const raw = readFileSync('assets/lands/island.bin');
  const land = await unpackLand(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
  if (!land.map) throw new Error('no map');
  ok(Object.keys(PARTS).every((k) => TOYS.includes(k)), 'parts are toys');
  let wet = 0;
  let far = 0;
  let n = 0;
  for (const seed of [1, 77, 4242]) {
    const life = new IslandLife(land.info, land.map);
    life.settle(TOYS, {}, seed);
    const start = new Map(life.all.map((d) => [d.key, [d.x, d.z]]));
    const roam = new Map<string, number>();
    for (let i = 0; i < 9000; i++) {
      life.night = i > 5200 && i < 7000 ? 1 : 0;
      if (i === 3000) life.dance(true);
      if (i === 4200) life.dance(false);
      if (life.party) life.beat += 0.09;
      life.step(0.05);
      if (i % 10) continue;
      for (const d of life.all) {
        ok([d.x, d.y, d.z, d.yaw, d.squash, d.roll, d.nod].every(Number.isFinite), `numbers of ${d.key}`);
        ok(d.squash > 0.4 && d.squash < 1.5, `${d.key} is ${d.squash} tall`);
        const r = d.part.role;
        if (r === 'walk' || r === 'beach') {
          n++;
          const k = life.kind(d.x, d.z);
          if (k === 0 || k === 2) wet++;
          const s = start.get(d.key) as number[];
          roam.set(d.key, Math.max(roam.get(d.key) ?? 0, Math.hypot(d.x - s[0], d.z - s[1])));
        }
        if (r === 'sea' && life.shore(d.x, d.z) > -0.6) far++;
        if (bad > 20) process.exit(1);
      }
    }
    const lazy = [...roam].filter(([, v]) => v < 0.4).map(([k]) => k);
    ok(lazy.length < 4, 'they stand still: ' + lazy.join());
    // each in its own place
    let close = 0;
    const feet = life.all.filter((d) => d.part.role === 'walk');
    feet.forEach((a, i) => feet.slice(i + 1).forEach((b) => (Math.hypot(a.x - b.x, a.z - b.z) < 0.22 ? close++ : 0)));
    ok(close < 5, `${close} pairs stand in each other`);
  }
  ok(wet / n < 0.002, `in the water: ${wet} of ${n}`);
  ok(far === 0, `swimmers on the beach: ${far}`);
  // every toy has a place to live, and can be put somewhere else
  const life = new IslandLife(land.info, land.map);
  life.settle(TOYS, { lion: [0.6, 3.1], apple: [50, 50] }, 3);
  const lion = life.of('lion');
  ok(!!lion && Math.hypot(lion.x - 0.6, lion.z - 3.1) < 0.01 && !!lion.home, 'where the player put it');
  ok(!!life.of('apple') && !life.of('apple')?.home, 'a place outside is not taken');
  ok(!life.fits({ key: 'lion', size: 0.44 }, 0, 11.6) && !life.fits({ key: 'lion', size: 0.44 }, -5.25, 1.55) && life.fits({ key: 'lion', size: 0.44 }, 2.6, 0.55), 'sea, pond, grass');
  console.log('roles', [...new Set(TOYS.map((k) => partOf(k).role))].join(' '));

  // ---- camera
  const c = new Orbit();
  c.set({ x: 1, y: -1, z: 2, yaw: 0.7, pitch: 0.5, far: 20 });
  for (const [x, z] of [[0, 0], [3, 1], [-4, 6]]) {
    const [sx, sy] = c.spot(x, -1, z);
    const g = c.ground(sx, sy, () => -1);
    ok(!!g && Math.hypot(g[0] - x, g[2] - z) < 0.02, `finger at ${x} ${z}: ${g}`);
  }
  if (bad) {
    console.error(bad + ' failures');
    process.exit(1);
  }
  console.log('island ok');
}
void main();
