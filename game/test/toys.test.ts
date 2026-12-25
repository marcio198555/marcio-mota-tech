// 3.0: the clay toys: every file unpacks and is sound, every picture has its toy and its place on it, and the moves
// never break a toy, whatever the player does with it.

import fits from '../assets/toys/fit.json';
import { pictures, picture, RESERVE_COUNT } from '../src/pictures';
import { STRIDE, toyInfo, unpack } from '../src/toy-data';
import type { ToyData } from '../src/toy-data';
import { Life } from '../src/toy-moves';
import { MAX_BONES } from '../src/toy3d';
import { standData } from '../src/toy-stand';

declare const process: { exit(code: number): never };
// no Node types in this project: only these few functions are needed
const node = (name: string): Promise<unknown> => import('node:' + name);
const { existsSync, readFileSync, statSync } = (await node('fs')) as { existsSync(f: string): boolean; readFileSync(f: string): Uint8Array; statSync(f: string): { size: number } };
const { gunzipSync } = (await node('zlib')) as { gunzipSync(b: Uint8Array): Uint8Array };

let bad = 0;
const check = (ok: boolean, what: string): void => {
  if (!ok) {
    bad++;
    console.log('FAIL ' + what);
  }
};
const keys = [...pictures().map((p) => p.key), ...Array.from({ length: RESERVE_COUNT }, (_, i) => picture(-i - 1)?.key ?? '')];
const FIT = fits as unknown as Record<string, number[]>;
const file = (k: string): string => new URL(`../assets/toys/${k}.bin`, import.meta.url).pathname;
let bytes = 0;
let most = 0;
let time = 0;
let steps = 0;

function sound(d: ToyData): string {
  const { v, bones, up, pivots, paint, ground, hi, lo } = d.info;
  if (d.indices.some((i) => i >= v)) return 'an index beyond the vertices';
  if (new Set(d.indices).size !== v) return 'vertices that nothing uses';
  if (bones.length > MAX_BONES || bones.length !== up.length || bones.length !== pivots.length) return 'bones';
  if (up.some((u, i) => u >= i)) return 'a bone hangs on a later one';
  if (paint.length > 32 || paint.some((r) => r.length > 5)) return 'colours';
  if (ground[0] * ground[1] ** 2 * 4 !== d.ground.length) return 'ground';
  if (lo[1] < -1.2 || hi[1] > 1.45) return 'too low or too tall';
  const u8 = new Uint8Array(d.vertices);
  for (let i = 0; i < v; i++) if ((u8[i * STRIDE + 6] & 31) >= bones.length || (u8[i * STRIDE + 19] & 31) >= paint.length) return 'bone or colour of a vertex';
  return '';
}

function play(d: ToyData): string {
  const l = new Life(d, d.info.v);
  let s = d.info.v;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let landed = 0;
  l.onLand = () => landed++;
  const t0 = performance.now();
  for (let i = 0; i < 60 * 40; i++) {
    if (r() < 0.02) l.poke(r() * 2 - 1, r() * 2 - 1);
    if (r() < 0.01) l.hop(r() * 0.6, Math.round(r() * 2 - 1));
    if (r() < 0.004) l.dance(l.dancing ? 0 : 90 + 60 * r());
    if (r() < 0.02) l.grab();
    if (r() < 0.2) l.drag(r() - 0.5, 0.016);
    if (r() < 0.05) l.release();
    l.sing(i % 300 < 120 ? Math.max(0, Math.sin(i * 0.4)) : 0);
    l.step(1 / 60);
    steps++;
    const p = l.pose;
    if (![p.squash, p.lean, p.twist, p.yaw, p.lift].every(Number.isFinite) || p.bones.some((x) => !Number.isFinite(x) || Math.abs(x) > 12)) return 'a bone flies away';
    if (p.squash < 0.6 || p.squash > 1.35 || p.lift < 0 || p.lift > 1.2 || Math.abs(p.lean) > 0.9 || Math.abs(p.twist) > 0.31) return `out of shape: ${[p.squash, p.lift, p.lean, p.twist].map((x) => x.toFixed(2))}`;
  }
  time += performance.now() - t0;
  if (!landed) return 'it never landed';
  l.release();
  l.dance(0);
  l.sing(0);
  for (let i = 0; i < 60 * 45; i++) l.step(1 / 60);
  if (!l.still) return 'it never falls asleep';
  if (Math.abs(l.pose.yaw - Math.PI * 2 * Math.round(l.pose.yaw / Math.PI / 2)) > 0.25) return 'it does not turn back to the player';
  l.poke();
  return l.still ? 'a touch does not wake it' : '';
}

for (const k of keys) {
  check(!!FIT[k] && FIT[k].length === 4 && FIT[k][2] > 0.4 && FIT[k][3] > 0.4, `${k}: place of the picture on the toy`);
  const info = toyInfo(k);
  check(!!info && existsSync(file(k)), `${k}: no toy`);
  if (!info || !existsSync(file(k))) continue;
  const n = statSync(file(k)).size;
  bytes += n;
  most = Math.max(most, n);
  try {
    const d = unpack(k, info, new Uint8Array(gunzipSync(readFileSync(file(k)))));
    const wrong = sound(d) || play(d);
    check(!wrong, `${k}: ${wrong}`);
  } catch (e) {
    check(false, `${k}: ${String(e)}`);
  }
}
check(sound(standData('#FFFFFF')) === '', 'the stand: ' + sound(standData('#FFFFFF')));
check(bytes < 48 * 1024 * 1024, `all toys together: ${(bytes / 1048576).toFixed(1)} MB`);
console.log(`${keys.length} toys, ${(bytes / 1048576).toFixed(1)} MB, the largest ${Math.round(most / 1024)} KB; one step of life takes ${(time / Math.max(1, steps)).toFixed(3)} ms; ${bad ? bad + ' FAILED' : 'all good'}`);
if (bad) process.exit(1);
