// 5.0: the workshop: what is proposed can be cleared, a board goes into a link and comes back the same, rubbish is refused.
import { MAX_LEN, GRIDS, cropped, decode, encode, propose, shopInUrl, sound, stuck, tieable, levelOf, vaneRisk, without } from '../src/workshop';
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
// the pieces of the journey: ice, a ribbon, a weathercock
// three short arrows side by side, all pointing up
const three: Made = { w: 4, h: 4, name: 1, set: 0, arrows: [{ cells: [13, 9], dir: 0, ice: 1 }, { cells: [14, 10], dir: 0 }, { cells: [15, 11], dir: 0 }] };
ok(sound(three), 'ice with a neighbour that can leave');
ok(JSON.stringify(decode(encode(three))) === JSON.stringify(three), 'ice goes through the link');
ok(levelOf(three).special?.join() === 'ice', 'the level says what is on it');
const tied: Made = { ...three, arrows: [{ cells: [13, 9], dir: 0, ribbon: 1 }, { cells: [14, 10], dir: 0, ribbon: 0 }, { cells: [3], dir: 0, vane: true }] };
ok(JSON.stringify(decode(encode(tied))) === JSON.stringify(tied), 'ribbon and weathercock go through the link');
ok(tieable({ ...three, arrows: three.arrows.map((a) => ({ cells: a.cells, dir: a.dir })) }, 0, 1), 'neighbours can be tied');
ok(!tieable(three, 0, 1) && !tieable(three, 1, 1), 'not one in ice, not itself');
ok(without(tied.arrows, 0)[0].ribbon === undefined && without(tied.arrows, 2)[1].ribbon === 0, 'taking an arrow away unties');
// ice that no neighbour can crack
const cold: Made = { ...three, arrows: [{ cells: [13, 9], dir: 0, ice: 2 }, three.arrows[1], three.arrows[2]] };
ok(!sound(cold) && stuck(cold).includes(0), 'ice that cannot break is refused');
// a weathercock in the column of an arrow that cannot leave by itself
const shut: Made = { w: 5, h: 3, name: 0, set: 0, arrows: [{ cells: [0, 1], dir: 1 }, { cells: [4, 3], dir: 3 }, { cells: [11], dir: 0, vane: true }] };
ok(vaneRisk(shut) && !sound(shut), 'a weathercock that could get stuck is refused');
console.log(bad ? `workshop: ${bad} failures` : `workshop: ALL OK (longest code ${longest} letters)`);
if (bad) process.exit(1);
