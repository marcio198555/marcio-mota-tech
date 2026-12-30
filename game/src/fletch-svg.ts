// 5.0: arrows of the game as drawings (SVG): thumbnails, the little board of the plain home screen, the loading sign. The
// same shape as on a board (gl.ts, view.ts): shaft, cushioned head, two swept feathers that are paler than the arrow.

import { paler, tones } from './relief';

type Pt = readonly [number, number];
export const N: Pt = [0, -1];
export const E: Pt = [1, 0];
export const S: Pt = [0, 1];
export const W: Pt = [-1, 0];

const r = (v: number): string => String(Math.round(v * 1000) / 1000);

/** One arrow over the cells `at` (their middles, tail first), pointing to `d` at its end. A cell is one unit. */
export function fletched(at: readonly Pt[], d: Pt, color: string): string {
  const [a, b] = at.length > 1 ? at : [at[0], [at[0][0] + d[0], at[0][1] + d[1]] as Pt];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const e = at[at.length - 1];
  const p = (o: Pt, w: Pt, x: number, y: number): string => `${r(o[0] - w[1] * x + w[0] * y)} ${r(o[1] + w[0] * x + w[1] * y)}`;
  const f = 0.25;
  const vane = [[0, 1.02], [1, 0.1], [1, -1.22], [0, -0.3], [-1, -1.22], [-1, 0.1]].map(([x, y]) => p(a, u, x * f, y * f)).join('L');
  const shaft = [p(a, u, 0, 0.15), ...at.slice(1, -1).map((c) => `${r(c[0])} ${r(c[1])}`), p(e, d, 0, 0)].join('L');
  const head = [[-0.33, -0.1], [0.33, -0.1], [0, 0.42]].map(([x, y]) => p(e, d, x, y)).join('L');
  const tone = tones(color);
  const coat = (c: string, v: string, w: number): string =>
    `<path d="M${vane}Z" fill="${v}" stroke="${v}" stroke-width="${r(w * 0.3)}"/><path d="M${shaft}" fill="none" stroke="${c}" stroke-width="${r(w)}"/><path d="M${head}Z" fill="${c}" stroke="${c}" stroke-width="${r(w * 0.42)}"/>`;
  return `<g stroke-linejoin="round" stroke-linecap="round"><g transform="translate(0 .035)">${coat(tone.deep, tone.deep, 0.29)}</g>${coat(color, paler(color), 0.255)}<path d="M${shaft}" fill="none" stroke="${tone.shine}" stroke-width=".05" opacity=".55" transform="translate(-.045 -.06)"/></g>`;
}

interface Piece {
  at: Pt[];
  d: Pt;
  c: number;
}

/** A small board that plays itself: every arrow leaves when its way is free, then all of them come back. In the order in which they leave. */
const LOOP: readonly Piece[] = [
  { at: [[1, 0], [2, 0], [3, 0]], d: E, c: 1 },
  { at: [[0, 3], [0, 2], [0, 1], [0, 0]], d: N, c: 0 },
  { at: [[3, 1], [3, 2], [3, 3]], d: S, c: 2 },
  { at: [[2, 1], [1, 1]], d: W, c: 3 },
  { at: [[2, 3], [1, 3]], d: W, c: 3 },
  { at: [[1, 2], [2, 2]], d: E, c: 1 },
];

const STEP = 1350;

/** The self-playing board as an element. `colors`: north, east, south, west. */
export function liveBoard(colors: readonly string[], calm: boolean): HTMLElement {
  const box = document.createElement('div');
  box.className = 'h5-board';
  box.setAttribute('aria-hidden', 'true');
  const pad = 0.42;
  box.innerHTML = `<svg viewBox="${-0.5 - pad} ${-0.5 - pad} ${4 + 2 * pad} ${4 + 2 * pad}">${Array.from({ length: 16 }, (_, i) => `<circle cx="${i % 4}" cy="${i >> 2}" r=".045" class="d"/>`).join('')}${LOOP.map((p) => `<g class="a">${fletched(p.at, p.d, colors[p.c])}</g>`).join('')}</svg>`;
  if (calm || typeof box.animate !== 'function') return box;
  const total = (LOOP.length + 2.2) * STEP;
  box.querySelectorAll<SVGGElement>('.a').forEach((g, i) => {
    const { d } = LOOP[i];
    const t0 = ((i + 0.8) * STEP) / total;
    const t1 = t0 + 520 / total;
    const away = `translate(${d[0] * 6}px,${d[1] * 6}px)`;
    g.animate(
      [
        { transform: 'translate(0,0)', opacity: 1, offset: 0, easing: 'linear' },
        { transform: 'translate(0,0)', opacity: 1, offset: t0, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: away, opacity: 1, offset: t1 },
        { transform: away, opacity: 0, offset: t1 + 0.001 },
        { transform: 'translate(0,0)', opacity: 0, offset: Math.min(0.9, t1 + 0.002) },
        { transform: 'translate(0,0)', opacity: 0, offset: 0.94, easing: 'ease-out' },
        { transform: 'translate(0,0)', opacity: 1, offset: 1 },
      ],
      { duration: total, iterations: Infinity },
    );
  });
  return box;
}
