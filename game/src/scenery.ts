// 2.1: the clay landscapes of the worlds, modelled and lit for this game (tools/clay). They are separate
// files next to the page (assets/worlds/<id>.webp, <id>-day.webp for the light theme), loaded when a world
// is shown; without them its colours stay.

import { deepen, flatten } from './deep'; // 3.0
import { lite } from './lite';

export function sceneryUrl(id: string, mode: 'dark' | 'light'): string {
  return `assets/worlds/${id}${mode === 'light' ? '-day' : ''}.webp`;
}

/** Small picture of the ground of a world, for its card. */
export function sceneryThumb(id: string, mode: 'dark' | 'light'): string {
  return `<img class="w-scene" src="assets/worlds/t/${id}${mode === 'light' ? '-day' : ''}.webp" alt="" loading="lazy" decoding="async" onerror="this.remove()">`;
}

/** Shows the landscape of a world behind the board, or behind the home screen (where the cards stand on its ground). */
export function showScenery(box: HTMLElement, id: string, mode: 'dark' | 'light', place: 'game' | 'home'): void {
  box.classList.toggle('at-home', place === 'home');
  const img = box.querySelector('.bd-pic') as HTMLImageElement | null;
  if (!img) return;
  const url = sceneryUrl(id, mode);
  if (lite()) {
    small(box, img, url);
    return;
  }
  if (place === 'home') deepen(box, img, `${id}${mode === 'light' ? '-day' : ''}`, url); // 3.0
  else flatten();
  if (img.dataset.url === url) return;
  img.dataset.url = url;
  img.classList.remove('on');
  img.onload = () => img.classList.add('on');
  img.onerror = () => img.classList.remove('on');
  img.src = url;
}

/** The light way: the landscape on a small canvas, which costs a slow phone much less than the big picture. */
function small(box: HTMLElement, img: HTMLImageElement, url: string): void {
  let c = box.querySelector('canvas.bd-pic') as HTMLCanvasElement | null;
  if (!c) {
    c = document.createElement('canvas');
    c.className = 'bd-pic';
    c.width = 360;
    c.height = 720;
    img.after(c);
    img.classList.remove('on');
    img.removeAttribute('src');
    img.hidden = true;
  }
  if (c.dataset.url === url) return;
  c.dataset.url = url;
  c.classList.remove('on');
  const canvas = c;
  const big = new Image();
  big.decoding = 'async';
  big.onload = () => {
    if (canvas.dataset.url !== url) return;
    canvas.getContext('2d')?.drawImage(big, 0, 0, canvas.width, canvas.height);
    canvas.classList.add('on');
  };
  big.src = url;
}
