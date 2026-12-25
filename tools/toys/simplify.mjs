// node simplify.mjs in.raw out.raw target : fewer triangles, the same look (called by export.py).
// in: nv, nt, na (int32), positions (3 floats), attributes (na floats, already weighted), indices. out: nv, nt, error, order of the kept vertices, indices.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const [, , src, dst, want] = process.argv;
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const raw = readFileSync(src);
const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const [nv, nt, na] = new Int32Array(buf, 0, 3);
const pos = new Float32Array(buf, 12, nv * 3);
const att = new Float32Array(buf, 12 + nv * 12, nv * na);
const idx = new Uint32Array(buf, 12 + nv * 12 + nv * na * 4, nt * 3);
const used = (a) => new Set(a).size;
// The number of vertices decides (16-bit indices, size of the file), so look for the triangle count that gives it.
let lo = 1000, hi = nt, best = null, error = 0;
for (let i = 0; i < 7; i++) {
  const t = i ? Math.round((lo + hi) / 2) : Math.min(nt, Math.round(want * 1.95));
  const [r, e] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, att, na, new Array(na).fill(1), null, t * 3, 1, ['ErrorAbsolute', 'RegularizeLight']);
  const n = used(r);
  if (n <= want) {
    best = r;
    error = e;
    lo = t;
    if (n > want * 0.985) break;
  } else hi = t;
}
const out = new Uint32Array(best);
const [remap, count] = MeshoptEncoder.reorderMesh(out, true, false);
const order = new Uint32Array(count);
for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) order[remap[i]] = i;
const head = Buffer.alloc(12);
head.writeInt32LE(count, 0);
head.writeInt32LE(out.length / 3, 4);
head.writeFloatLE(error, 8);
writeFileSync(dst, Buffer.concat([head, Buffer.from(order.buffer), Buffer.from(out.buffer)]));
