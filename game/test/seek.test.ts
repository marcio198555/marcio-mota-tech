// Walking on the island and hide and seek (5.0): a robot walks everywhere, nobody gets stuck, all five are found.
import { TOYS } from '../src/cards';
import { IslandLife } from '../src/island-life';
import { IsleGround } from '../src/isle-ground';
import { unpackLand } from '../src/land-data';
import { Seek, hidingPlaces, seekStars, wayTo } from '../src/seek';

declare const process: { exit(code: number): never };
const node = (name: string): Promise<unknown> => import('node:' + name);
(globalThis as { window?: unknown }).window ??= globalThis;
let bad = 0;
const ok = (c: boolean, what: string) => {
  if (c) return;
  bad++;
  if (bad < 25) console.error('FAIL', what);
};
async function main(): Promise<void> {
  const { readFileSync } = (await node('fs')) as { readFileSync(f: string): Uint8Array };
  const raw = readFileSync('assets/lands/island.bin');
  const land = await unpackLand(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
  if (!land.map) throw new Error('no map');
  const make = () => {
    const life = new IslandLife(land.info, land.map as NonNullable<typeof land.map>);
    life.settle(TOYS, {}, 3);
    return { life, g: new IsleGround(life) };
  };
  const { g } = make();
  const spots = hidingPlaces(g, 5);
  console.log('hiding places', spots.length);
  ok(spots.length >= 18, 'enough places to hide');
  let t0 = performance.now();
  for (const s of spots) wayTo(g, 0.65, 2.1, s[0], s[1]);
  console.log('a way takes', ((performance.now() - t0) / spots.length).toFixed(1), 'ms');
  // places everybody wants to see: the bridge, the landing stage, the hill, the lighthouse, the stage
  for (const [name, x, z] of [['bridge', -5.25, 1.5], ['jetty', 4.2, 10.2], ['hill', -4.25, -6.7], ['lighthouse', 8.0, -5.3], ['stage', 0.65, 0.55], ['far beach', -9, 2]] as const) {
    const w = wayTo(g, 0.65, 2.4, x, z);
    const e = w[w.length - 1] ?? [99, 99];
    ok(Math.hypot(e[0] - x, e[1] - z) < 0.9, `way to the ${name}: ends ${e.map((v) => v.toFixed(1))}`);
  }
  // hide and seek, played by a robot that walks to the nearest one
  const times: string[] = [];
  for (let k = 0; k < 14; k++) {
    const { life, g: ground } = make();
    const who = life.all.filter((d) => d.part.role === 'walk').slice(k, k + 5);
    const s = new Seek(life, ground, who, [0.65, 2.1], 100 + k);
    ok(s.hiders.length === 5, 'five hide');
    let calls = 0;
    s.on = (e) => {
      if (e.what === 'call') calls++;
    };
    let falls = 0;
    s.hero.on = (w) => {
      if (w === 'fall') falls++;
    };
    let aim = '';
    let t = 0;
    while (s.state === 'play' && t < 150) {
      life.step(1 / 30);
      s.step(1 / 30);
      t += 1 / 30;
      const n = s.nearest();
      if (n && (n.h.d.key !== aim || !s.way.length) && s.hero.state === 'ground') {
        aim = n.h.d.key;
        s.send(n.h.x, n.h.z);
      }
      ok(Number.isFinite(s.hero.x + s.hero.y + s.hero.z), 'numbers');
    }
    ok(s.state === 'won', `game ${k}: all found (${s.found}) at ${s.hero.x.toFixed(1)}, ${s.hero.z.toFixed(1)}`);
    times.push(`${t.toFixed(0)}/${s.par.toFixed(0)}/${seekStars(t, s.par)}*${falls ? ' wet ' + falls : ''}`);
    for (let i = 0; i < 90; i++) (life.step(1 / 30), s.step(1 / 30));
    s.free();
    for (let i = 0; i < 300; i++) life.step(1 / 30);
    ok(life.all.every((d) => d.doing !== 'game' && Number.isFinite(d.x + d.y + d.z)), 'everybody goes home');
  }
  console.log('robot seconds / par / stars:', times.join(', '));
  // somebody who only pushes the stick about: never in a wall, never lost
  for (let k = 0; k < 8; k++) {
    const { life, g: ground } = make();
    const s = new Seek(life, ground, life.all.filter((d) => d.part.role === 'walk').slice(0, 5), [0.65, 2.1], k);
    let a = k;
    let wall = 0;
    for (let i = 0; i < 30 * 150; i++) {
      if (i % 50 === 0) a = ((i * 7919 + k * 104729) % 628) / 100;
      if (i % 47 === 0) s.hero.jump();
      s.step(1 / 30, Math.sin(a), Math.cos(a));
      if (s.hero.state === 'ground' && ground.clear(s.hero.x, s.hero.z) < 0.05 && Math.hypot(s.hero.x - 0.65, s.hero.z - 0.55) > 1.3) wall++;
      ok(Math.hypot(s.hero.x, s.hero.z) < 14.5, `on the island (${s.hero.x.toFixed(1)}, ${s.hero.z.toFixed(1)}, ${s.hero.state})`);
    }
    ok(wall < 20, `inside a wall ${wall}`);
  }
  if (bad) {
    console.error(bad, 'errors');
    process.exit(1);
  }
  console.log('seek ok');
}
void main();
