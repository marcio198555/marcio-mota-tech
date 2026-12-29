// 4.0: a board that stands in a page as a picture (board.ts) becomes playable: a free arrow slides out along its own body,
// a blocked one bumps and shows what stands in its way.
import { DX, DY } from './board';
import type { Drawn } from './board';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Played {
  /** Shows an arrow that can leave. */
  hint(): void;
  again(): void;
}
export interface Watch {
  /** After each tap on an arrow: did it leave, how many are left. */
  tap?(ok: boolean, left: number): void;
  won?(): void;
}

export function playBoard(fig: HTMLElement, watch: Watch = {}): Played {
  const { w, h, a } = JSON.parse(fig.dataset.b as string) as Drawn;
  const arrows = [...fig.querySelectorAll<SVGGElement>('.ar')];
  const ray = fig.querySelector('.ray') as SVGLineElement;
  const say = fig.querySelector('[role=status]') as HTMLElement;
  const again = fig.querySelector('.again') as HTMLButtonElement;
  const help = fig.querySelector('.help') as HTMLButtonElement | null;
  const won = fig.querySelector('.won') as HTMLImageElement;
  const first = say.textContent ?? '';
  const own = new Int16Array(w * h);
  let left = 0;
  /** Arrows on their way out. */
  let flying = 0;

  const calm = (): void => {
    ray.style.display = 'none';
    for (const g of arrows) g.classList.remove('no', 'stop');
  };
  /** The cell in front of an arrow that is not empty, or -1. */
  const wall = (i: number): number => {
    const [cells, d] = a[i];
    const head = cells[cells.length - 1];
    let x = (head % w) + DX[d];
    let y = Math.floor(head / w) + DY[d];
    while (x >= 0 && y >= 0 && x < w && y < h) {
      if (own[y * w + x] >= 0) return y * w + x;
      x += DX[d];
      y += DY[d];
    }
    return -1;
  };
  /** The arrow after it has slid `t` units along its way. */
  const move = (g: SVGGElement, t: number): void => {
    const d = a[arrows.indexOf(g)][1];
    for (const p of g.querySelectorAll<SVGPathElement>('.sh, .b, .hi')) p.style.strokeDashoffset = `${-t}`;
    for (const p of g.querySelectorAll<SVGPathElement>('.h, .hs')) p.style.translate = `${DX[d] * t}px ${DY[d] * t}px`;
    const tail = g.querySelector('.t') as SVGCircleElement;
    const at = (g.querySelector('.b') as SVGPathElement).getPointAtLength(t);
    tail.setAttribute('cx', `${at.x}`);
    tail.setAttribute('cy', `${at.y}`);
  };
  const fill = (): void => {
    own.fill(-1);
    a.forEach(([cells], i) => cells.forEach((c) => (own[c] = i)));
    left = a.length;
    flying = 0;
    for (const g of arrows) {
      g.style.display = '';
      g.classList.remove('off');
      g.setAttribute('tabindex', '0');
      move(g, 0);
    }
    calm();
    say.textContent = first;
    again.hidden = won.hidden = true;
    if (help) help.hidden = false;
  };
  const gone = (g: SVGGElement): void => {
    g.style.display = 'none';
    flying--;
    if (left || flying) return; // the last one
    say.textContent = fig.dataset.done as string;
    again.hidden = won.hidden = false;
    if (help) help.hidden = true;
    watch.won?.();
  };
  const tap = (g: SVGGElement): void => {
    const i = arrows.indexOf(g);
    const [cells, d] = a[i];
    const head = cells[cells.length - 1];
    if (own[head] !== i) return; // already on its way
    calm();
    const at = wall(i);
    if (at >= 0) {
      say.textContent = fig.dataset.no as string;
      arrows[own[at]].classList.add('stop');
      void g.getBoundingClientRect(); // starts the bump again
      g.classList.add('no');
      ray.setAttribute('x1', `${(head % w) * 10 + DX[d] * 7.4}`);
      ray.setAttribute('y1', `${Math.floor(head / w) * 10 + DY[d] * 7.4}`);
      ray.setAttribute('x2', `${(at % w) * 10}`);
      ray.setAttribute('y2', `${Math.floor(at / w) * 10}`);
      ray.style.display = '';
      watch.tap?.(false, left);
      return;
    }
    for (const c of cells) own[c] = -1;
    left--;
    flying++;
    g.classList.add('off');
    say.textContent = first;
    g.setAttribute('tabindex', '-1');
    watch.tap?.(true, left);
    const far = Number(g.dataset.out);
    if (still) return gone(g);
    const from = performance.now();
    const time = 330 + far * 4.2;
    const step = (now: number): void => {
      const k = Math.min(1, (now - from) / time);
      move(g, far * k * k * (1.35 - 0.35 * k));
      if (k < 1) requestAnimationFrame(step);
      else gone(g);
    };
    requestAnimationFrame(step);
  };
  const hint = (): void => {
    const i = a.findIndex(([cells], k) => own[cells[cells.length - 1]] === k && wall(k) < 0);
    if (i < 0) return;
    calm();
    arrows[i].classList.add('stop');
    say.textContent = fig.dataset.free as string;
  };
  for (const g of arrows) {
    g.addEventListener('click', () => tap(g));
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      tap(g);
    });
  }
  again.addEventListener('click', fill);
  help?.addEventListener('click', hint);
  fill();
  return { hint, again: fill };
}
