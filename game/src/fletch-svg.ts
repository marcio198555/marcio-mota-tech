// 5.0: arrows of the game as drawings (SVG): thumbnails, the loading sign. The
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
