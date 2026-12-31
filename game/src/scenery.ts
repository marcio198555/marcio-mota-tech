// 2.1: the clay landscapes of the worlds, modelled and lit for this game (tools/clay). They are separate
// files next to the page (assets/worlds/<id>.webp, <id>-day.webp for the light theme), loaded when a world
// is shown; without them its colours stay.

import { still2d, whenBack } from './back'; // 3.0.1
import { deepen, flatten } from './deep'; // 3.0
import { FINE } from './films-list';
import { lite } from './lite';

export function sceneryUrl(id: string, mode: 'dark' | 'light'): string {
  const name = `${id}${mode === 'light' ? '-day' : ''}`;
  return `assets/worlds/${wide() && FINE.indexOf(name) >= 0 ? '4k/' : ''}${name}.webp`;
}

/** 3.0: this screen shows more than the 1080 pixels of the usual pictures, and the phone has memory for the 4K ones. */
function wide(): boolean {
  if (lite() || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 4) return false;
  const px = window.devicePixelRatio || 1;
  // (a computer or a tablet lying on its side: the picture is as wide as the window, css/wide.css)
  const across = innerHeight > 560 && innerWidth > innerHeight ? innerWidth : 0;
  return Math.max(Math.min(screen.width, screen.height), across) * px > 1200;
}

/** 3.0: the first landscape is there: the app takes its start picture away (MainActivity.java waits for this mark, but not for long). */
export function landed(): void {
  document.documentElement.dataset.ready = '1';
}

/** Small picture of the ground of a world, for its card. */
export function sceneryThumb(id: string, mode: 'dark' | 'light'): string {
  return `<img class="w-scene" src="assets/worlds/t/${id}${mode === 'light' ? '-day' : ''}.webp" alt="" loading="lazy" decoding="async" onerror="this.remove()">`;
}

/** 3.0: where the figure of a world has its face on the small picture (0 to 1), and how much of its width the face takes. */
const FACE: Record<string, readonly [number, number, number]> = {
  aurora: [0.722, 0.24, 0.25],
  autumn: [0.225, 0.37, 0.31],
  blossom: [0.806, 0.35, 0.345],
  candy: [0.181, 0.27, 0.27],
  crystal: [0.322, 0.26, 0.24],
  daily: [0.5, 0.66, 0.42],
  desert: [0.175, 0.44, 0.22],
  forest: [0.193, 0.50, 0.27],
  glacier: [0.535, 0.82, 0.19],
  jungle: [0.305, 0.25, 0.26],
  lagoon: [0.57, 0.66, 0.17],
  meadow: [0.305, 0.385, 0.20],
  neon: [0.222, 0.585, 0.26],
  newyear: [0.812, 0.66, 0.28],
  ocean: [0.645, 0.42, 0.28],
  peaks: [0.755, 0.32, 0.27],
  rainbow: [0.181, 0.275, 0.26],
  reef: [0.22, 0.2, 0.22],
  rush: [0.231, 0.41, 0.26],
  space: [0.259, 0.39, 0.215],
  storm: [0.72, 0.25, 0.25],
  volcano: [0.235, 0.53, 0.25],
  winter: [0.722, 0.16, 0.17],
  zen: [0.272, 0.51, 0.25],
};

/** 3.0: the figure of a world as a round portrait; null when the world has none yet (then its emoji). */
export function sceneryFace(id: string, mode: 'dark' | 'light'): string | null {
  const f = FACE[id];
  if (!f) return null;
  const z = 1 / f[2];
  const x = (0.5 - f[0] * z) / (1 - z);
  const y = (0.5 - (f[1] * z) / 2) / (1 - z / 2);
  const pc = (v: number) => `${Math.round(Math.max(0, Math.min(1, v)) * 1000) / 10}%`;
  return `<i class="w-face" style="background-image:url(assets/worlds/t/${id}${mode === 'light' ? '-day' : ''}.webp);background-size:${Math.round(z * 100)}% auto;background-position:${pc(x)} ${pc(y)}"></i>`;
}

/** 3.0: behind the map, the album, the settings...: the landscape very softly out of focus, painted once on a small canvas (no work while scrolling). */
export function softScenery(box: HTMLElement, id: string, mode: 'dark' | 'light'): boolean {
  if (lite()) return false;
  let c = box.querySelector('canvas.bd-soft') as HTMLCanvasElement | null;
  if (!c) {
    c = document.createElement('canvas');
    c.className = 'bd-soft';
    c.width = 60;
    c.height = 120;
    box.prepend(c);
  }
  const url = `assets/worlds/${id}${mode === 'light' ? '-day' : ''}.webp`;
  if (c.dataset.url === url) return true;
  c.dataset.url = url;
  box.style.removeProperty('--soil');
  c.classList.remove('on');
  const canvas = c;
  const big = new Image();
  big.decoding = 'async';
  big.onload = () => {
    if (canvas.dataset.url !== url) return;
    // in steps: a phone that reads only a few pixels for a very small copy would show spots
    const mid = document.createElement('canvas');
    mid.width = 240;
    mid.height = 480;
    const m = mid.getContext('2d');
    const g = still2d(canvas); // 3.0.1
    if (!m || !g) return;
    m.imageSmoothingQuality = g.imageSmoothingQuality = 'high';
    m.drawImage(big, 0, 0, 240, 480);
    if ('filter' in g) g.filter = 'blur(1.4px)';
    g.drawImage(mid, -2, -2, 64, 124);
    canvas.classList.add('on');
    // the colour of its ground, for what lies below the picture on the home screen
    try {
      m.drawImage(big, 0, big.naturalHeight * 0.95, big.naturalWidth, big.naturalHeight * 0.05, 0, 0, 8, 8);
      const d = m.getImageData(0, 0, 8, 8).data;
      const sum = [0, 0, 0];
      for (let i = 0; i < 256; i += 4) for (let k = 0; k < 3; k++) sum[k] += d[i + k] / 64;
      box.style.setProperty('--soil', `rgb(${sum.map(Math.round).join(',')})`);
    } catch {
      // a page opened as a file may not read its own pictures: the colour of the theme stays
    }
  };
  big.src = url;
  return true;
}

/**
 * 4.0.2: behind a board that is being played the land goes out of focus and a little darker, like the background of a
 * portrait: the board is the only sharp thing on the screen. It comes back sharp at the win (main.ts focus()).
 * (Four reviews in a row: « the scenery competes with the puzzle ».) Painted once on a small canvas, which the phone
 * only has to stretch: no work while playing.
 */
export function calmScenery(box: HTMLElement, id: string, mode: 'dark' | 'light'): void {
  if (lite()) return;
  let c = box.querySelector('canvas.bd-dof') as HTMLCanvasElement | null;
  if (!c) {
    const veil = box.querySelector('.bd-veil');
    if (!veil) return;
    c = document.createElement('canvas');
    c.className = 'bd-dof';
    c.width = 108;
    c.height = 216;
    veil.before(c);
    // After an ad a phone may have emptied it (seen in the test of the way back: the land stood sharp behind the board
    // again): it is painted once more when the game is shown again, and when the browser gives its memory back.
    const canvas = c;
    const again = (): void => {
      const url = canvas.dataset.url;
      if (url && canvas.isConnected) paintCalm(canvas, url, canvas.dataset.mode === 'light' ? 'light' : 'dark');
    };
    canvas.addEventListener('contextrestored', again);
    whenBack(again);
  }
  const url = `assets/worlds/${id}${mode === 'light' ? '-day' : ''}.webp`;
  if (c.dataset.url === url) return;
  c.dataset.url = url;
  c.dataset.mode = mode;
  c.classList.remove('on');
  paintCalm(c, url, mode);
}

/** Paints the land out of focus on its small canvas (again: over what is there, which stays shown meanwhile). */
function paintCalm(canvas: HTMLCanvasElement, url: string, mode: 'dark' | 'light'): void {
  const big = new Image();
  big.decoding = 'async';
  big.onload = () => {
    if (canvas.dataset.url !== url) return;
    // in steps, as softScenery does
    const mid = document.createElement('canvas');
    mid.width = 324;
    mid.height = 648;
    const m = mid.getContext('2d');
    const g = still2d(canvas);
    if (!m || !g) return;
    m.imageSmoothingQuality = g.imageSmoothingQuality = 'high';
    m.drawImage(big, 0, 0, 324, 648);
    if ('filter' in g) g.filter = 'none';
    g.clearRect(0, 0, canvas.width, canvas.height);
    if ('filter' in g) g.filter = mode === 'light' ? 'blur(1.5px) saturate(0.9)' : 'blur(1.5px) saturate(0.84) brightness(0.8)';
    g.drawImage(mid, -3, -3, canvas.width + 6, canvas.height + 6);
    canvas.classList.add('on');
  };
  big.src = url;
}

/** Shows the landscape of a world behind the board, or behind the home screen (where the cards stand on its ground). */
export function showScenery(box: HTMLElement, id: string, mode: 'dark' | 'light', place: 'game' | 'home'): void {
  box.classList.toggle('at-home', place === 'home');
  document.documentElement.dataset.face = (FACE[id]?.[0] ?? 0) > 0.5 ? 'right' : 'left'; // css/wide.css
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
  img.onload = () => {
    img.classList.add('on');
    landed();
  };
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
    still2d(canvas)?.drawImage(big, 0, 0, canvas.width, canvas.height);
    canvas.classList.add('on');
    landed();
  };
  big.src = url;
}
