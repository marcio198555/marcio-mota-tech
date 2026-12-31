declare const process: { argv: string[]; exit(code: number): never };
// 2.1: tests of the hidden pictures: the drawings, their boards (solvable, every cell covered or
// nearly, the same forever), the unlocking, the album and old saves. Run: tsx test/pictures.test.ts
// `--print` prints the fingerprints for test/pictures-baseline.ts (only before a version is released).

import { openedBetween, pageDone, pagesComplete, painted, picState, upcoming, waiting } from '../src/album';
import { Board, levelStats, validateLevel } from '../src/board';
import { totalStars } from '../src/palettes';
import {
  PAGE_COUNT, PAGE_SIZE, PICTURE_COUNT, RESERVE_COUNT, makePicture, needLevel, niceMove, pageIds, picture, pictures, unlockedCount,
} from '../src/pictures';
import { mergeSave } from '../src/store';
import type { Save } from '../src/store';
import { STRINGS_PICTURES } from '../src/strings-pictures';
import { TROPHIES, earned } from '../src/trophies';
import type { Arrow, Level } from '../src/types';
import { PICTURE_BOARDS, PICTURE_SHAPES, RESERVE_BOARDS } from './pictures-baseline';

let failures = 0;
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) {
    failures++;
    console.log('FAIL ' + msg);
  }
};

function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
const geom = (l: Level) => fnv(JSON.stringify(l.arrows.map((a) => [a.id, a.cells, a.dir])));

const album = Array.from({ length: PICTURE_COUNT }, (_, i) => i + 1);
const reserve = Array.from({ length: RESERVE_COUNT }, (_, i) => -(i + 1));

if (process.argv.includes('--print')) {
  console.log(`export const PICTURE_SHAPES = '${album.map((id) => picture(id)?.key).join(' ')}';`);
  console.log(`export const PICTURE_BOARDS = '${album.map((id) => geom(makePicture(id))).join(' ')}';`);
  console.log(`export const RESERVE_BOARDS = '${reserve.map((id) => geom(makePicture(id))).join(' ')}';`);
  process.exit(0);
}

// ---- drawings ----------------------------------------------------------------------------------
check(PICTURE_COUNT === 60 && PAGE_COUNT === 10 && PAGE_SIZE === 6, '60 pictures on 10 pages of 6');
check(pictures().map((p) => p.key).join(' ') === PICTURE_SHAPES, 'the order of the pictures never changes');
check(new Set(pictures().map((p) => p.key)).size === 60, 'every picture has its own key');
for (const id of [...album, ...reserve]) {
  const p = picture(id);
  check(!!p && p.w <= 16 && p.h <= 20 && p.count >= (id === 1 ? 60 : 100) && p.count === p.cells.filter((c) => c > 0).length, `picture ${id}: a size that fits a phone`);
  if (p) check(p.colors.every((c) => /^#[0-9A-F]{6}$/i.test(c)) && p.colors.indexOf(p.main) >= 0, `picture ${id}: known colours`);
}
check(picture(0) === null && picture(61) === null && picture(-99) === null, 'no picture 0, 61 or -99');
for (let i = 0; i < PAGE_COUNT; i++) {
  const ids = pageIds(i);
  check(ids.length === 6 && ids.every((id) => (picture(id)?.page ?? -1) === i), `page ${i + 1} has its 6 pictures`);
}

// ---- texts ---------------------------------------------------------------------------------------
{
  const master = Object.keys(STRINGS_PICTURES.en).sort().join(' ');
  for (const l of ['en', 'fr', 'pt', 'es', 'de', 'it']) {
    const d = STRINGS_PICTURES[l] ?? {};
    check(Object.keys(d).sort().join(' ') === master, `${l}: the same texts as in English`);
    check(Object.values(d).every((v) => v.trim().length > 0), `${l}: no empty text`);
    check(pictures().every((p) => !!d['pic.name.' + p.key]), `${l}: every picture has a name`);
    check(new Set(pictures().map((p) => d['pic.name.' + p.key])).size === 60, `${l}: 60 different names`);
    for (const k of Object.keys(d)) {
      const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      check(vars(d[k]) === vars(STRINGS_PICTURES.en[k]), `${l}: ${k} has the same placeholders`);
    }
  }
  check(!Object.values(STRINGS_PICTURES.fr).some((v) => / [!?:;]/.test(v)), 'French: non-breaking spaces before ! ? : ;');
}

// ---- boards ----------------------------------------------------------------------------------------
{
  const want = PICTURE_BOARDS.split(' ');
  const wantR = RESERVE_BOARDS.split(' ');
  let holes = 0;
  let worst = 0;
  const free: number[] = [];
  for (const id of [...album, ...reserve]) {
    const p = picture(id);
    if (!p) continue;
    const t = Date.now();
    const l = makePicture(id);
    worst = Math.max(worst, Date.now() - t);
    const bad = validateLevel(l); // cells side by side, no overlap, no arrow of one cell, solvable
    check(bad.length === 0, `board ${id} ${p.key}: ${bad.slice(0, 2).join('; ')}`);
    check(l.pic === id && l.w === p.w && l.h === p.h && l.cellCount === p.count, `board ${id}: made for its picture`);
    check(l.arrows.every((a) => a.cells.every((c) => p.cells[c] > 0) && a.lock === undefined && a.fog === undefined && a.bomb === undefined), `board ${id}: classic arrows, on the picture only`);
    const st = levelStats(l);
    holes += st.holes;
    check(st.holes <= p.count * 0.06, `board ${id} ${p.key}: ${st.holes} cells without an arrow`);
    check(st.free >= 3, `board ${id}: a few arrows are free at the start (${st.free})`);
    if (id > 0) free.push(st.freeRatio);
    check(geom(makePicture(id)) === geom(l), `board ${id}: deterministic`);
    check(geom(l) === (id > 0 ? want[id - 1] : wantR[-id - 1]), `board ${id} ${p.key}: the same board as always`);
    // The demo and the tests clear it with niceMove, one free arrow after another.
    const b = new Board(l);
    let last: Arrow | null = null;
    for (;;) {
      const a = niceMove(b, last);
      if (!a) break;
      check(b.canLeave(a.id), `board ${id}: niceMove gives a free arrow`);
      b.remove(a.id);
      last = a;
    }
    check(b.remaining === 0, `board ${id}: cleared move after move`);
  }
  const avg = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  check(avg(free.slice(0, 15)) > avg(free.slice(45)) + 0.05, `pictures get gently harder (free arrows ${avg(free.slice(0, 15)).toFixed(2)} -> ${avg(free.slice(45)).toFixed(2)})`);
  console.log(`${album.length + reserve.length} boards checked, ${holes} cells without an arrow in all, slowest ${worst} ms`);
}

// ---- unlocking and album -----------------------------------------------------------------------------
// 3.0: the heart is the first board of all: it is open from the start.
check([1, 2, 3, 4, 5, 6, 60].map(needLevel).join() === '1,5,7,9,12,15,177', 'the heart is open from the start, the others at levels 5, 7, 9, 12, 15... 177');
check(unlockedCount(1) === 1 && unlockedCount(4) === 1 && unlockedCount(6) === 2 && unlockedCount(177) === 60 && unlockedCount(999) === 60, 'number of open pictures by level');
check(openedBetween(2, 3) === 0 && openedBetween(3, 4) === 0 && openedBetween(11, 12) === 5 && openedBetween(30, 30) === 0, 'which win opens a picture');
{
  const s = mergeSave({ level: 9, stars: { '1': 3 }, pics: { '1': 2, '7': 3 } } as Partial<Save>);
  check(painted(s) === 2, 'a picture got from a friend counts');
  check(waiting(s) === 2 && upcoming(s) === 2, 'the next picture is the first open one that is not painted');
  check(picState(s, 1) === 'done' && picState(s, 4) === 'open' && picState(s, 5) === 'locked' && picState(s, 7) === 'done', 'states of the album');
  check(pageDone(s, 0) === 1 && pageDone(s, 1) === 1 && pagesComplete(s) === 0, 'progress of a page');
  for (const id of pageIds(0)) s.pics[String(id)] = 1;
  check(pageDone(s, 0) === 6 && pagesComplete(s) === 1, 'a complete page');
  check(totalStars(s.stars, s.daily.done, s.pics) === 3 + 6 + 3, 'picture stars count');
  for (const id of [8, 9, 10]) s.pics[String(id)] = 2;
  check(earned(s).has('pic1') && earned(s).has('pic10') && !earned(s).has('pic30'), 'picture trophies');
  check(TROPHIES.filter((t) => t.kind === 'picture').map((t) => t.goal).join() === '1,10,30,60', 'trophies at 1, 10, 30 and 60 pictures');
  const none = mergeSave({ level: 5 } as Partial<Save>);
  for (const id of album) none.pics[String(id)] = 3;
  check(waiting(none) === 0 && upcoming(none) === 0 && pagesComplete(none) === 10, 'a full album');
}

// ---- a save of 2.0.1 ------------------------------------------------------------------------------------
{
  const old = {
    v: 1, level: 37, stars: { '1': 3, '36': 2 }, hints: 6, wins: 36,
    settings: { sound: false, haptics: true, theme: 'light', colors: 'mono', palette: 'ocean', lang: 'fr', zen: true, music: false, special: true, effects: true, praise: false },
    daily: { done: { '300': 3 }, streak: 4, best: 9, last: 300, shield: 42, kept: [298], fixed: [], lost: [], score: { '300': [3, 61] } },
    seen: { blocked: true, zoom: true, review: 1, peek: true, lock: true, bomb: false, fog: false, tap: true },
    ads: { lastAt: 5, since: 1 }, stats: { arrows: 900, levels: 36, perfect: 20, bestCombo: 14, playMs: 1e6, unlocks: 3, defuses: 0, reveals: 0, hints: 4, dailies: 1 },
    missions: { day: 300, list: [{ kind: 'arrows', goal: 60, have: 12, claimed: false }], bonus: false }, chests: { '1': true }, rush: { best: 71, runs: 5 },
  };
  const s = mergeSave(JSON.parse(JSON.stringify(old)) as Partial<Save>) as unknown as Record<string, unknown>;
  // 3.0: one new setting, the melodies: on for everybody.
  check((s.settings as Record<string, unknown>).melodies === true, '2.0.1 save: the melodies are on');
  delete (s.settings as Record<string, unknown>).melodies;
  // 3.0: and day and night by the clock, unless the day had been chosen.
  check((s.settings as Record<string, unknown>).clock === (old.settings.theme !== 'light'), '2.0.1 save: day and night by the clock');
  delete (s.settings as Record<string, unknown>).clock;
  // (a later version may add marks of its own to `seen`; what stood there stays)
  const same = (now: unknown, was: unknown): boolean => (was && typeof was === 'object' && !Array.isArray(was) ? Object.entries(was).every(([q, v]) => JSON.stringify((now as Record<string, unknown>)[q]) === JSON.stringify(v)) : JSON.stringify(now) === JSON.stringify(was));
  for (const k of Object.keys(old) as (keyof typeof old)[]) check(same(s[k], old[k]), `2.0.1 save: ${k} is kept as it was`);
  check(JSON.stringify([s.pics, s.picBest, s.picPages, s.picSeen, s.born]) === '[{},{},{},0,0]', '2.0.1 save: an empty album, and the whole home screen');
}

console.log(`${checks} checks`);
if (failures) {
  console.log(`${failures} FAILED (pictures)`);
  process.exit(1);
}
console.log('ALL OK (pictures)');
