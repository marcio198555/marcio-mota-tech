// 5.0: the workshop: what is proposed can be cleared, a board goes into a link and comes back the same, rubbish is refused.
import { MAX_LEN, GRIDS, cropped, decode, encode, propose, shopInUrl, stuck } from '../src/workshop';
import type { Made } from '../src/workshop';
import { buildMask } from '../src/shapes';
import { RNG } from '../src/rng';

declare const process: { exit(code: number): never };
let bad = 0;
const ok = (cond: boolean, what: string): void => {
  if (!cond) {
    bad++;
    console.log('  FAILED:', what);
  }
};
let longest = 0;
for (const [w, h] of GRIDS)
  for (let grade = 0; grade < 4; grade++)
    for (const shape of ['rect', 'heart', 'star', 'ring', 'diamond'] as const) {
      const mask = buildMask(shape, w, h, new RNG(5));
      const m: Made = { w, h, name: 7, set: 2, arrows: propose(w, h, mask, grade, 11 + grade) };
      const what = `${shape} ${w}x${h} grade ${grade}`;
      ok(m.arrows.length >= 3, `${what}: ${m.arrows.length} arrows`);
      ok(!stuck(m).length, `${what}: cannot be cleared`);
      ok(m.arrows.every((a) => a.cells.every((c) => mask[c])), `${what}: outside the shape`);
      const code = encode(m);
      longest = Math.max(longest, code.length);
      ok(JSON.stringify(decode(code)) === JSON.stringify(m), `${what}: the code does not give it back`);
      const c = cropped(m);
      ok(!stuck(c).length && JSON.stringify(decode(encode(c))) === JSON.stringify(c), `${what}: cropped`);
      ok(m.arrows.every((a) => a.cells.length <= MAX_LEN), `${what}: an arrow is too long`);
    }
// two arrows that point at each other can never leave
const lock: Made = { w: 5, h: 1, name: 0, set: 0, arrows: [{ cells: [0, 1], dir: 1 }, { cells: [4, 3], dir: 3 }] };
ok(stuck(lock).length === 2, 'two arrows that face each other are stuck');
const good = encode(lock);
ok(decode(good) !== null, 'even a stuck board has a code');
ok(decode(good.slice(0, -2)) === null && decode(good + '!') === null && decode('') === null && decode('AAAAAAAAAAAA') === null, 'rubbish is refused');
let slipped = 0;
for (let i = 0; i < good.length; i++) if (decode(good.slice(0, i) + (good[i] === 'x' ? 'y' : 'x') + good.slice(i + 1))) slipped++;
ok(slipped <= 1, `${slipped} damaged codes were read`);
ok(shopInUrl('https://x/play/#w=' + good) === good && shopInUrl('?w=' + good) === good && shopInUrl('?c=L3') === null, 'the link');
console.log(bad ? `workshop: ${bad} failures` : `workshop: ALL OK (longest code ${longest} letters)`);
if (bad) process.exit(1);
