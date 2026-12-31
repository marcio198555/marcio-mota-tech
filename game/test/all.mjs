// All tests, one after the other: every file test/*.test.ts (npm test). `npm test -- cars flow` runs only these.
// The released boards come first: nothing else matters when they have changed.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const first = ['levels', 'next', 'links', 'pictures'];
const all = readdirSync(here).filter((f) => f.endsWith('.test.ts')).map((f) => f.slice(0, -8));
const want = process.argv.slice(2);
const list = [...first.filter((n) => all.includes(n)), ...all.filter((n) => !first.includes(n)).sort()].filter((n) => !want.length || want.includes(n));
const bad = [];
for (const n of list) {
  const t = Date.now();
  const r = spawnSync('npx', ['tsx', join('test', n + '.test.ts')], { cwd: dirname(here), stdio: 'inherit' });
  if (r.status !== 0) bad.push(n);
  console.log(`-- ${n}: ${r.status === 0 ? 'ok' : 'FAILED'} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
}
console.log(bad.length ? `FAILED: ${bad.join(', ')}` : `ALL OK (${list.length} files)`);
process.exit(bad.length ? 1 : 0);
