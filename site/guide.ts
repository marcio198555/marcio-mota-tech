// 4.0: the small boards of the guide. The boards stand in the page as pictures (tools/site.py); this makes them playable:
// a free arrow slides out along its own body, a blocked one bumps and shows what stands in its way.
interface Data {
  w: number;
  h: number;
  /** Cells from the tail to the head, and the way of the head: 0 up, 1 right, 2 down, 3 left. */
  a: [number[], number][];
}
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

for (const fig of document.querySelectorAll<HTMLElement>('.bd')) {
  const { w, h, a } = JSON.parse(fig.dataset.b as string) as Data;
  const arrows = [...fig.querySelectorAll<SVGGElement>('.ar')];
  const ray = fig.querySelector('.ray') as SVGLineElement;
  const say = fig.querySelector('[role=status]') as HTMLElement;
  const again = fig.querySelector('button') as HTMLButtonElement;
  const won = fig.querySelector('.won') as HTMLImageElement;
  const first = say.textContent ?? '';
  const own = new Int16Array(w * h);
  let left = 0;

  const calm = (): void => {
    ray.style.display = 'none';
    for (const g of arrows) g.classList.remove('no', 'stop');
  };
  const fill = (): void => {
    own.fill(-1);
    a.forEach(([cells], i) => cells.forEach((c) => (own[c] = i)));
    left = a.length;
    for (const g of arrows) {
      g.style.display = '';
      g.classList.remove('off');
      g.setAttribute('tabindex', '0');
      move(g, 0);
    }
    calm();
    say.textContent = first;
    again.hidden = won.hidden = true;
  };
  /** The arrow after it has slid `t` units along its way. */
  const move = (g: SVGGElement, t: number): void => {
    const i = arrows.indexOf(g);
    const d = a[i][1];
    for (const p of g.querySelectorAll<SVGPathElement>('.sh, .b, .hi')) p.style.strokeDashoffset = `${-t}`;
    for (const p of g.querySelectorAll<SVGPathElement>('.h, .hs')) p.style.translate = `${DX[d] * t}px ${DY[d] * t}px`;
    const tail = g.querySelector('.t') as SVGCircleElement;
    const at = (g.querySelector('.b') as SVGPathElement).getPointAtLength(t);
    tail.setAttribute('cx', `${at.x}`);
    tail.setAttribute('cy', `${at.y}`);
  };
  const gone = (g: SVGGElement): void => {
    g.style.display = 'none';
    if (left) return;
    say.textContent = fig.dataset.done as string;
    again.hidden = won.hidden = false;
  };
  const tap = (g: SVGGElement): void => {
    const i = arrows.indexOf(g);
    const [cells, d] = a[i];
    const head = cells[cells.length - 1];
    if (own[head] !== i) return; // already on its way
    calm();
    let x = (head % w) + DX[d];
    let y = Math.floor(head / w) + DY[d];
    while (x >= 0 && y >= 0 && x < w && y < h) {
      const by = own[y * w + x];
      if (by >= 0) {
        say.textContent = fig.dataset.no as string;
        arrows[by].classList.add('stop');
        void g.getBoundingClientRect(); // starts the bump again
        g.classList.add('no');
        const x0 = (head % w) * 10;
        const y0 = Math.floor(head / w) * 10;
        ray.setAttribute('x1', `${x0 + DX[d] * 7.4}`);
        ray.setAttribute('y1', `${y0 + DY[d] * 7.4}`);
        ray.setAttribute('x2', `${x * 10}`);
        ray.setAttribute('y2', `${y * 10}`);
        ray.style.display = '';
        return;
      }
      x += DX[d];
      y += DY[d];
    }
    for (const c of cells) own[c] = -1;
    left--;
    g.classList.add('off');
    say.textContent = first;
    g.setAttribute('tabindex', '-1');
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
  for (const g of arrows) {
    g.addEventListener('click', () => tap(g));
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      tap(g);
    });
  }
  again.addEventListener('click', fill);
  fill();
}
