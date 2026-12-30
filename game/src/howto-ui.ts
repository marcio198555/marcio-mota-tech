// 5.0: the rules as small moving pictures, made of the same arrows as the boards (fletch-svg.ts), with one short sentence each.

import { E, N, S, W, fletched } from './fletch-svg';
import { t } from './i18n';
import { INTRO } from './mechanics';
import { sign } from './signs';
import type { Sign } from './signs';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** A sign of clay inside a drawing, its middle at x, y. */
const at = (name: Sign, x: number, y: number, size: number, cls = ''): string => {
  const src = /src="([^"]+)"/.exec(sign(name))?.[1] ?? '';
  return `<image href="${src}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"${cls ? ` class="${cls}"` : ''}/>`;
};
const dots = (w: number, h: number): string =>
  Array.from({ length: w * h }, (_, i) => `<circle cx="${(i % w) + 0.5}" cy="${Math.floor(i / w) + 0.5}" r=".05" class="hw-d"/>`).join('');
/** A small board: `w` by `h` cells, its own slab around it. What moves out of it is cut off at its edge. */
const board = (w: number, h: number, inner: string, id: string): string =>
  `<svg class="hw" viewBox="-.3 -.3 ${w + 0.6} ${h + 0.6}" aria-hidden="true"><clipPath id="hw-${id}"><rect x="-.3" y="-.3" width="${w + 0.6}" height="${h + 0.6}" rx=".42"/></clipPath><g clip-path="url(#hw-${id})"><rect x="-.3" y="-.3" width="${w + 0.6}" height="${h + 0.6}" class="hw-b"/>${dots(w, h)}${inner}</g></svg>`;
const ring = (x: number, y: number): string => `<circle cx="${x}" cy="${y}" r=".34" class="hw-tap"/>`;

/** `c`: the colours of the arrows by their direction: north, east, south, west. */
export function howToHtml(c: readonly string[], level: number): string {
  const rows: [string, string][] = [
    [board(3, 2, `${fletched([[2.5, 1.5], [1.5, 1.5]], W, c[3])}<g class="hw-fly">${fletched([[0.5, 0.5], [1.5, 0.5]], E, c[1])}</g>${ring(1, 0.5)}`, 'a'), t('tut.1')],
    [board(3, 2, `${fletched([[2.5, 0.5], [2.5, 1.5]], S, c[2])}<g class="hw-hit">${fletched([[0.5, 1.5], [1.5, 1.5]], E, c[1])}</g>${ring(1, 1.5)}${at('heart', 1.02, 0.56, 0.95, 'hw-heart')}`, 'b'), t('tut.2')],
    [board(3, 2, `${fletched([[2.5, 0.5], [2.5, 1.5]], S, c[2])}<path d="M1.1 1.5H3.4" class="hw-way"/>${fletched([[0.5, 0.5], [0.5, 1.5]], S, c[2])}${fletched([[1.5, 1.5], [1.5, 0.5]], N, c[0])}<path d="M1.5 .1V-.3" class="hw-way"/>${ring(1.5, 1)}`, 'c'), t('tut.4')],
    [board(3, 2, at('star', 1.5, 1, 1.7, 'hw-star'), 'd'), t('howto.5')],
  ];
  const more = (['lock', 'fog', 'bomb'] as const).filter((k) => level > INTRO[k]).map((k) => `<div class="hw-row more"><span class="hw-ic">${sign(({ lock: 'lock', fog: 'mystery', bomb: 'bomb' } as const)[k])}</span><span><b>${esc(t(`play.tut.${k}.title`))}</b>${esc(t(`play.tut.${k}.body`))}</span></div>`);
  return `<div class="hw-list">${rows.map(([pic, text]) => `<div class="hw-row">${pic}<span>${esc(text)}</span></div>`).join('')}<div class="hw-row more"><span class="hw-ic">${sign('hint')}</span><span>${esc(t('howto.4'))}</span></div>${more.join('')}</div>`;
}

/** The first padlock, the first mystery arrow, the first bomb: a drawing for the card that explains it. */
export function specialArt(kind: 'lock' | 'fog' | 'bomb', c: readonly string[]): string {
  const inner =
    kind === 'lock'
      ? `<path d="M3.5 1.45C3.4.9 2.6.9 1.9.75" class="hw-link"/>${fletched([[0.5, 0.5], [1.5, 0.5], [2.5, 0.5]], E, c[1])}${at('lock', 1.4, 0.48, 0.86)}${fletched([[4.5, 1.5], [3.5, 1.5], [2.5, 1.5]], W, c[3])}${at('key', 3.6, 1.5, 0.86)}`
      : kind === 'fog'
        ? `<g class="hw-veil">${fletched([[0.5, 0.5], [1.5, 0.5], [1.5, 1.5]], S, '#8C95B8')}</g>${at('mystery', 1.05, 0.52, 0.8)}<path d="M2.3 1H2.9" class="hw-link"/>${fletched([[3.5, 1.5], [3.5, 0.5], [4.5, 0.5]], E, c[1])}`
        : `${fletched([[0.5, 1.5], [1.5, 1.5], [2.5, 1.5]], E, c[1])}${at('bomb', 1.35, 1.36, 1.05)}<text x="1.31" y="1.63" class="hw-n">3</text>${fletched([[3.5, 1.5], [3.5, 0.5]], N, c[0])}${fletched([[4.5, 0.5], [4.5, 1.5]], S, c[2])}`;
  return board(5, 2, inner, 'k').replace('class="hw"', 'class="hw wide"');
}
