import { build } from '/home/claude/wt/final/game/node_modules/esbuild/lib/main.js';
import fs from 'fs';
await build({ stdin: { contents: "export * from '/home/claude/wt/final/game/src/pictures';", resolveDir: '/home/claude/wt/final/game/src', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: '/tmp/pics2.mjs' });
const m = await import('/tmp/pics2.mjs');
const out = [];
for (let i = 1; i <= m.PICTURE_COUNT; i++) { const p = m.picture(i); out.push({ id: i, key: p.key, w: p.w, h: p.h, cells: [...p.cells], colors: p.colors }); }
for (let i = 1; i <= m.RESERVE_COUNT; i++) { const p = m.picture(-i); if (p) out.push({ id: -i, key: p.key, w: p.w, h: p.h, cells: [...p.cells], colors: p.colors }); }
fs.writeFileSync('/home/claude/art/pics.json', JSON.stringify(out)); console.log(out.length);
