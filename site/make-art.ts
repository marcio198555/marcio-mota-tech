// 2.1: the drawings of the website, made from the same parts as the game: the emblem's four arrows
// and a board of arrows with a picture under it. Run by tools/site_art.py, which turns them into files.
//   game/node_modules/.bin/tsx site/make-art.ts <folder>

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KNOT, knotPaths } from '../game/src/icons';
import { hash32 } from '../game/src/rng';
import { cover, DX, DY, type Placed } from './cover';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2];
if (!out) throw new Error('usage: make-art.ts <folder>');
mkdirSync(out, { recursive: true });

const PAGE = '#0B1026';
const TILE = '#212C5A';
const IVORY = '#F6F1E3';
const f = (n: number): string => String(Math.round(n * 100) / 100);

interface Board {
  id: string;
  w: number;
  h: number;
  rows: string[];
  colors: Record<string, string>;
  arrows: [number, string][];
}
const boards = JSON.parse(readFileSync(join(here, 'boards.json'), 'utf8')) as Board[];

function placed(b: Board): Placed[] {
  return b.arrows.map(([first, steps]) => {
    const cells = [first];
    let dir = 0;
    for (const m of steps) {
      dir = 'URDL'.indexOf(m);
      cells.push(cells[cells.length - 1] + DX[dir] + DY[dir] * b.w);
    }
    return { cells, dir };
  });
}

/** Rounded tiles: one shape in the file, used again for every cell. */
function tiles(id: string, cells: [number, number][], cs: number, part: number, color: string): string {
  const s = cs * part;
  const shift = (cs - s) / 2;
  const uses = cells.map(([x, y]) => `<use href="#${id}" x="${f(x * cs + shift)}" y="${f(y * cs + shift)}"/>`).join('');
  return `<defs><rect id="${id}" width="${f(s)}" height="${f(s)}" rx="${f(s * 0.14)}"/></defs><g fill="${color}">${uses}</g>`;
}

/** Arrows with the proportions of the game: line, tail bead, head. */
function arrowPaths(list: Placed[], w: number, cs: number, color = IVORY, ox = 0, oy = 0): string {
  const lw = cs * 0.26;
  let lines = '';
  let beads = '';
  let heads = '';
  for (const a of list) {
    const p = a.cells.map((c) => [(ox + (c % w) + 0.5) * cs, (oy + Math.floor(c / w) + 0.5) * cs]);
    // Only corners are written down.
    const keep = p.filter((q, i) => i === 0 || i === p.length - 1 || (p[i - 1][0] !== p[i + 1][0] && p[i - 1][1] !== p[i + 1][1]));
    lines += keep.map(([x, y], i) => (i ? 'L' : 'M') + f(x) + ' ' + f(y)).join('');
    const [tx, ty] = p[0];
    beads += `<circle cx="${f(tx)}" cy="${f(ty)}" r="${f(lw * 0.78)}"/>`;
    const [hx, hy] = p[p.length - 1];
    const dx = DX[a.dir];
    const dy = DY[a.dir];
    const half = cs * 0.31;
    const bx = hx - dx * cs * 0.1;
    const by = hy - dy * cs * 0.1;
    heads += `M${f(hx + dx * cs * 0.42)} ${f(hy + dy * cs * 0.42)}L${f(bx - dy * half)} ${f(by + dx * half)}L${f(bx + dy * half)} ${f(by - dx * half)}z`;
  }
  return `<path d="${lines}" fill="none" stroke="${color}" stroke-width="${f(lw)}" stroke-linecap="round" stroke-linejoin="round"/><g fill="${color}">${beads}<path d="${heads}" stroke="${color}" stroke-width="${f(cs * 0.07)}" stroke-linejoin="round"/></g>`;
}

/** A board on which the first `gone` arrows have left; what they covered is painted. */
function board(b: Board, gone: number, cs: number, ox = 0, oy = 0): string {
  const all = placed(b);
  const painted = new Set(all.slice(0, gone).flatMap((a) => a.cells));
  const byColor = new Map<string, [number, number][]>();
  b.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const color = painted.has(y * b.w + x) ? b.colors[ch] : TILE;
      byColor.set(color, [...(byColor.get(color) ?? []), [x + ox, y + oy]]);
    });
  });
  const ground = [...byColor].map(([color, cells], i) => tiles('t' + i, cells, cs, color === TILE ? 0.88 : 0.94, color)).join('');
  return ground + arrowPaths(all.slice(gone), b.w, cs, IVORY, ox, oy);
}

const svg = (w: number, h: number, body: string, box = `0 0 ${w} ${h}`): string => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${body}</svg>\n`;

// ---- icons ----

const ground = '<defs><radialGradient id="g" cx=".35" cy=".25" r=".95"><stop offset="0" stop-color="#1F2A57"/><stop offset="1" stop-color="#131A36"/></radialGradient></defs>';
writeFileSync(join(out, 'icon.svg'), svg(100, 100, `${ground}<rect width="100" height="100" rx="24" fill="url(#g)"/>${knotPaths(100, 0.17)}`));
/** Full square: iOS and Android cut the corners themselves. */
writeFileSync(join(out, 'icon-square.svg'), svg(100, 100, `${ground}<rect width="100" height="100" fill="url(#g)"/>${knotPaths(100, 0.19)}`));
/** Everything inside the middle 80 %, which no launcher shape cuts. */
writeFileSync(join(out, 'icon-maskable.svg'), svg(100, 100, `${ground}<rect width="100" height="100" fill="url(#g)"/>${knotPaths(100, 0.25)}`));

/** The emblem of the page head: each arrow is a group (k0 to k3) whose colour the stylesheet decides. */
{
  const tags = knotPaths(100, 0.02, KNOT.map(() => 'currentColor')).split('/>').filter(Boolean).map((q) => q + '/>');
  const groups = KNOT.map((a, i) => `<g class="k k${a.dir}">${tags.slice(i * 3, i * 3 + 3).join('')}</g>`).join('');
  writeFileSync(join(out, 'emblem.svg'), `<svg viewBox="0 0 100 100" aria-hidden="true">${groups}</svg>\n`);
}

// ---- the board shown without JavaScript, and behind the video button ----

const fox = boards.find((b) => b.id === 'fox') as Board;
{
  const cs = 40;
  const x = (fox.w * cs - 640) / 2;
  const y = (fox.h * cs - 600) / 2;
  writeFileSync(join(out, 'board.svg'), svg(640, 600, board(fox, Math.round(fox.arrows.length * 0.55), cs), `${x} ${y} 640 600`));
}

// ---- a field of arrows; in the middle, where they have left, the picture ----

/** w x h cells of cs pixels. The picture's own arrows from number `gone` on are still there. */
function field(b: Board, gone: number, w: number, h: number, cs: number): string {
  const ox = Math.floor((w - b.w) / 2);
  const oy = Math.floor((h - b.h) / 2);
  const rows = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => ((b.rows[y - oy]?.[x - ox] ?? '.') === '.' ? 'x' : '.')).join(''),
  );
  let best: { list: Placed[]; score: number } | null = null;
  for (let k = 0; k < 400; k++) {
    const { arrows, holes } = cover(rows, hash32(k, 21, 7));
    const short = arrows.filter((a) => a.cells.length < 3).length;
    const dirs = [0, 1, 2, 3].map((d) => arrows.filter((a) => a.dir === d).length);
    const score = holes * 50 + short * 4 + Math.max(...dirs) - Math.min(...dirs);
    if (!best || score < best.score) best = { list: arrows, score };
  }
  const s = cs * 0.88;
  const tile = `<pattern id="p" width="${cs}" height="${cs}" patternUnits="userSpaceOnUse"><rect x="${f((cs - s) / 2)}" y="${f((cs - s) / 2)}" width="${f(s)}" height="${f(s)}" rx="${f(s * 0.14)}" fill="${TILE}"/></pattern>`;
  const size = `width="${w * cs}" height="${h * cs}"`;
  return `<defs>${tile}</defs><rect ${size} fill="${PAGE}"/><rect ${size} fill="url(#p)"/>${arrowPaths((best as { list: Placed[] }).list, w, cs)}${board(b, gone, cs, ox, oy)}`;
}

/** Link preview (og:image), 1200 x 630; the square that WhatsApp cuts out of the middle holds the whole fox. */
const wide = 30 + (fox.w % 2); // the picture in the very middle
const high = 16 + (fox.h % 2);
writeFileSync(join(out, 'og.svg'), svg(1200, 630, field(fox, fox.arrows.length, wide, high, 40), `${(wide * 40 - 1200) / 2} ${(high * 40 - 630) / 2} 1200 630`));
/** Behind the play button of the video: a square that can be cut to an upright or a wide shape. */
const mushroom = boards.find((b) => b.id === 'mushroom') as Board;
writeFileSync(join(out, 'poster.svg'), svg(640, 640, field(mushroom, mushroom.arrows.length - 9, 32, 32, 20)));

console.log('art written to', out);
