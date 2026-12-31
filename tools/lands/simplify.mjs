// node simplify.mjs in.raw out.raw triangles [vertices] : fewer triangles, the same look (called by land.py).
// in: nv, nt, na (int32), positions (3 floats), attributes (na floats, already weighted), indices. out: nv, nt, error, order of the kept vertices, indices.
// Unlike tools/toys/simplify.mjs it aims at triangles, because a prop stands in a land many times.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder, MeshoptSimplifier } from '../toys/node_modules/meshoptimizer/index.js';
const [, , src, dst, want, most] = process.argv;
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const raw = readFileSync(src);
const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const [nv, nt, na] = new Int32Array(buf, 0, 3);
const pos = new Float32Array(buf, 12, nv * 3);
const att = new Float32Array(buf, 12 + nv * 12, nv * na);
const idx = new Uint32Array(buf, 12 + nv * 12 + nv * na * 4, nt * 3);
let t = Math.min(nt, Number(want));
let out, error;
for (let i = 0; i < 8; i++) {
  [out, error] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, att, na, new Array(na).fill(1), null, t * 3, 1e6, ['ErrorAbsolute', 'RegularizeLight', ...(process.argv.includes('prune') ? ['Prune'] : []), ...(process.argv.includes('lock') ? ['LockBorder'] : [])]);
  if (!Number(most) || new Set(out).size <= Number(most)) break;
  t = Math.round(t * 0.93);
}
out = new Uint32Array(out);
const [remap, count] = MeshoptEncoder.reorderMesh(out, true, false);
const order = new Uint32Array(count);
for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) order[remap[i]] = i;
const head = Buffer.alloc(12);
head.writeInt32LE(count, 0);
head.writeInt32LE(out.length / 3, 4);
head.writeFloatLE(error, 8);
writeFileSync(dst, Buffer.concat([head, Buffer.from(order.buffer), Buffer.from(out.buffer)]));
