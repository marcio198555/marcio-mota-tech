// Writes boards as JSON for tools/long/sheet.py. Run from game/: npx tsx ../tools/long/dump.ts out.json
import { writeFileSync } from 'node:fs';
import { buildBoard, masterSpec } from '../../game/src/long';
import type { Step } from '../../game/src/difficulty';
const out: unknown[] = [];
for (const step of [0, 1, 2, 3] as Step[])
  for (let k = 0; k < 100; k++) {
    const w = 1 + Math.floor(k / 5), i = (k * 7) % 30;
    const s = masterSpec(w, i, step);
    const l = buildBoard(s);
    out.push({ step, w: l.w, h: l.h, label: `${w}.${i + 1} ${s.shape} ${s.kind}`, arrows: l.arrows.map((a) => [a.cells, a.dir, a.lock !== undefined ? 1 : a.key !== undefined ? 2 : a.fog ? 3 : a.bomb !== undefined ? 4 : 0]) });
  }
writeFileSync(process.argv[2], JSON.stringify(out));
