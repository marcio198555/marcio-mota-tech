// 4.0: a board as a picture (SVG), 10 units a cell. tools/site.py draws the boards of the pages with it (boards-cli.ts), the
// page of the day draws its own in the browser. `boardSvg` is to play (play-board.ts), `paperSvg` is to print or to explain.
export interface Drawn {
  w: number;
  h: number;
  /** Cells from the tail to the head, the way of the head (0 up, 1 right, 2 down, 3 left), the round in which it leaves. */
  a: [number[], number, number?][];
}
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];
/** Colours of the arrows by their direction, as in the game by day. */
const COLOURS = ['#1273C4', '#E8640A', '#D42F5C', '#0B8F62'];
const R = 3.8;
const n = (v: number): string => `${+v.toFixed(2)}`;
export const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

/** The body as one line with round corners. */
function line(cells: number[], w: number): { d: string; length: number; at: [number, number][] } {
  const at = cells.map((c): [number, number] => [(c % w) * 10, Math.floor(c / w) * 10]);
  let d = `M${at[0][0]} ${at[0][1]}`;
  let length = 0;
  for (let k = 1; k < at.length; k++) {
    const [x, y] = at[k];
    const dx = (x - at[k - 1][0]) / 10;
    const dy = (y - at[k - 1][1]) / 10;
    length += 10;
    if (k + 1 >= at.length) continue;
    const ex = (at[k + 1][0] - x) / 10;
    const ey = (at[k + 1][1] - y) / 10;
    if (ex === dx && ey === dy) continue;
    d += `L${n(x - dx * R)} ${n(y - dy * R)}A${R} ${R} 0 0 ${dx * ey - dy * ex > 0 ? 1 : 0} ${n(x + ex * R)} ${n(y + ey * R)}`;
    length += R * (3.14159265 / 2 - 2);
  }
  return { d, length, at };
}
const head = (x: number, y: number, dx: number, dy: number, tip = 5.2, back = 1.6, side = 4): string =>
  `M${n(x + dx * tip)} ${n(y + dy * tip)}L${n(x - dx * back - dy * side)} ${n(y - dy * back + dx * side)}L${n(x - dx * back + dy * side)} ${n(y - dy * back - dx * side)}Z`;

/** To play. An arrow is one line, drawn as a dash as long as its body; the line goes on out of the board, so a script only
    has to push the dash along. */
export function boardSvg(b: Drawn, arrow: string, title: string): string {
  const { w, h } = b;
  let out = '';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out += `<circle class="dot" cx="${x * 10}" cy="${y * 10}" r="1"/>`;
  b.a.forEach(([cells, way], i) => {
    const { d, length, at } = line(cells, w);
    const [x, y] = at[at.length - 1];
    const dx = DX[way];
    const dy = DY[way];
    const far = [y, (w - 1) * 10 - x, (h - 1) * 10 - y, x][way] + length + 16;
    const [tx, ty] = at[0];
    const [sx, sy] = at[1];
    // what may be tapped: the cells of the body, from the edge behind the tail to the one before the head
    const body = `M${tx - (sx - tx) / 2} ${ty - (sy - ty) / 2}${d.replace('M', 'L')}L${x + dx * 5} ${y + dy * 5}`;
    const whole = `${d}L${n(x + dx * (far + 2))} ${n(y + dy * (far + 2))}`;
    const tip = head(x, y, dx, dy);
    const dash = `stroke-dasharray="${n(length)} 999"`;
    out +=
      `<g class="ar" role="button" tabindex="0" aria-label="${esc(arrow)} ${i + 1}" data-out="${n(far)}" style="--c:${COLOURS[way]};--dx:${n(dx * 1.6)}px;--dy:${n(dy * 1.6)}px">` +
      `<path class="hit" d="${body}"/><path class="sh" transform="translate(.4 1.5)" d="${whole}" ${dash}/><path class="hs" transform="translate(.4 1.5)" d="${tip}"/>` +
      `<path class="b" d="${whole}" ${dash}/><circle class="t" cx="${tx}" cy="${ty}" r="3.1"/><path class="hi" transform="translate(-.7 -.9)" d="${whole}" ${dash}/><path class="h" d="${tip}"/></g>`;
  });
  return `<svg viewBox="-8 -8 ${(w - 1) * 10 + 16} ${(h - 1) * 10 + 16}" role="group" aria-label="${esc(title)}">${out}<line class="ray" style="display:none"/></svg>`;
}

/** Soft colours of the rounds, from the first (yellow) round the wheel to the last. */
const tint = (r: number, most: number): string => `hsl(${Math.round(46 + (most > 1 ? ((r - 1) / (most - 1)) * 268 : 0)) % 360} 86% ${r % 2 ? 80 : 86}%)`;

/** On paper: white arrows with a black edge and a circle at the tail for the number of the round. Up to the round `answers`
    the numbers stand in the circles and each round has its colour. */
export function paperSvg(b: Drawn, title: string, answers = 0): string {
  const { w, h } = b;
  const own = new Set(b.a.flatMap((a) => a[0]));
  const most = Math.max(...b.a.map((a) => a[2] ?? 1));
  let out = '';
  for (let c = 0; c < w * h; c++) if (!own.has(c)) out += `<circle cx="${(c % w) * 10}" cy="${Math.floor(c / w) * 10}" r=".7" fill="#a9adb8"/>`;
  for (const [cells, way, round = 1] of b.a) {
    const { d, at } = line(cells, w);
    const [x, y] = at[at.length - 1];
    const body = `${d}L${x} ${y}`;
    const tip = head(x, y, DX[way], DY[way], 5, 1.8, 4.1);
    const known = round <= answers;
    const fill = known ? tint(round, most) : '#fff';
    out +=
      `<path d="${body}" fill="none" stroke="#15151c" stroke-width="6.2"/><path d="${tip}" fill="#15151c" stroke="#15151c" stroke-width="1.9"/>` +
      `<path d="${body}" fill="none" stroke="${fill}" stroke-width="4.9"/><path d="${tip}" fill="${fill}" stroke="${fill}" stroke-width=".6"/>` +
      `<circle cx="${at[0][0]}" cy="${at[0][1]}" r="3.9" fill="#fff" stroke="#15151c" stroke-width=".65"/>` +
      (known ? `<text x="${at[0][0]}" y="${n(at[0][1] + 1.85)}">${round}</text>` : '');
  }
  return `<svg class="paper" viewBox="-7 -7 ${(w - 1) * 10 + 14} ${(h - 1) * 10 + 14}" role="img" aria-label="${esc(title)}">${out}</svg>`;
}

/** The round in which each arrow leaves when all that can leave do so together: 1 at once, 2 when all the 1s are gone, ... */
export function rounds(w: number, h: number, a: [number[], number][]): number[] {
  const own = new Int16Array(w * h).fill(-1);
  a.forEach(([cells], i) => cells.forEach((c) => (own[c] = i)));
  const known: number[] = [];
  const of = (i: number): number => {
    if (known[i]) return known[i];
    const [cells, d] = a[i];
    const head = cells[cells.length - 1];
    let most = 0;
    for (let x = (head % w) + DX[d], y = Math.floor(head / w) + DY[d]; x >= 0 && y >= 0 && x < w && y < h; x += DX[d], y += DY[d]) {
      const by = own[y * w + x];
      if (by >= 0 && by !== i) most = Math.max(most, of(by));
    }
    return (known[i] = most + 1);
  };
  return a.map((_, i) => of(i));
}
