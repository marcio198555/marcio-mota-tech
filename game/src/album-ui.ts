// 2.1: what the hidden pictures look like outside the board: the album screen, the picture in
// the dialogs, the small moving teaser. Pictures are canvases marked with data-pic; drawThumbs()
// draws them at a whole number of device pixels per cell, so they stay sharp at any size.

import { still2d } from './back'; // 3.0.1
import { pageDone, painted, picState, picStars, upcoming, waiting } from './album';
import { Board } from './board';
import { clock } from './challenge';
import { whenHd } from './hd';
import { t } from './i18n';
import { ICON } from './icons';
import { calm } from './motion';
import { PAGE_COUNT, PICTURE_COUNT, makePicture, needLevel, niceMove, pageIds, picture } from './pictures';
import type { Save } from './store';
import type { Arrow } from './types';
import { BoardView, THEMES } from './view';

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

const LOCK =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="5" y="11" width="14" height="9.5" rx="3" fill="currentColor"/></svg>';

const nameOf = (id: number): string => t('pic.name.' + (picture(id)?.key ?? ''));

const starsHtml = (n: number, cls: string): string =>
  `<span class="${cls}">${[1, 2, 3].map((k) => `<i class="${k <= n ? 'on' : ''}">${ICON.star}</i>`).join('')}</span>`;

/** Place of a picture. `look`: '' its colours, 'flat' a silhouette in the text colour. `box`: size in px. */
export function thumb(id: number, box: number, look = ''): string {
  return `<canvas data-pic="${id}" data-box="${box}"${look ? ` data-look="${look}"` : ''} aria-hidden="true"></canvas>`;
}

/** 5.0: what is hidden there: the soft shape of the toy itself, no colours yet. */
function shape(id: number, box: number): string {
  return `<i class="pc-shape" style="--p:url(assets/pics/t/${picture(id)?.key ?? 'gift'}.webp);width:${box}px;height:${box}px" aria-hidden="true"></i>`;
}

/** The picture at the top of a dialog. */
export function bigPicture(id: number): string {
  return `<div class="pic-hero">${thumb(id, 196)}</div>`;
}

/** A picture that waits to be painted: its shape and a question mark. */
export function shadowPicture(id: number): string {
  return `<div class="pic-shadow">${shape(id, 118)}<b>?</b></div>`;
}

/** The hidden picture as the player will find it: arrows on grey tiles, a few of them already leaving colour behind. */
export function teaser(id: number): string {
  return `<div class="pic-teaser"><canvas data-teaser="${id}" aria-hidden="true"></canvas><b>?</b></div>`;
}

/** Stars, time and page of the album in the win dialog (and of a painted picture seen from the album: `of` 0). */
export function winHtml(o: { id: number; stars: number; secs: number; page: number; done: number; of: number }): string {
  const facts: string[] = [];
  if (o.secs > 0) facts.push(o.of ? t('win.time', { t: clock(o.secs) }) : t('pic.album.best', { t: clock(o.secs) }));
  return `<div class="stars small">${[1, 2, 3]
    .map((k) => `<i class="${k <= o.stars ? 'on' : ''}" style="animation-delay:${k * 110}ms">${ICON.star}</i>`)
    .join('')}</div>${facts.length ? `<p class="pic-facts">${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</p>` : ''}${
    o.of
      ? `<div class="pic-album"><span>${esc(t('pic.page', { n: o.page }))}</span><span class="pic-dots">${Array.from({ length: o.of }, (_, i) => `<i${i < o.done ? ' class="on"' : ''}></i>`).join(
          '',
        )}</span><span>${o.done}/${o.of}</span></div>`
      : ''
  }`;
}

function card(s: Save, id: number): string {
  const state = picState(s, id);
  if (state === 'done') {
    return `<button class="pcard is-done" data-id="${id}" data-state="done"><span class="pc-art">${thumb(id, 86)}</span>${starsHtml(picStars(s, id), 'pc-stars')}<span class="pc-name">${esc(
      nameOf(id),
    )}</span></button>`;
  }
  if (state === 'open') {
    const fresh = id > s.picSeen;
    return `<button class="pcard is-open${fresh ? ' is-new' : ''}" data-id="${id}" data-state="open" aria-label="${esc(t('pic.hud', { n: id }))}"><span class="pc-art">${shape(id, 78)}<b>?</b></span><span class="pc-go">${ICON.play}<span>${esc(fresh ? t('pic.new') : t('home.play'))}</span></span></button>`;
  }
  const need = needLevel(id);
  return `<button class="pcard is-lock" data-id="${id}" data-state="locked" data-need="${need}"><span class="pc-lock">${LOCK}</span><span class="pc-name">${esc(t('home.level', { n: need }))}</span></button>`;
}

/** The album: what is next, then its pages of six. */
export function albumHtml(s: Save): string {
  const n = painted(s);
  const wait = waiting(s);
  const next = upcoming(s);
  const bar = `<span class="wbar"><i style="width:${Math.round((100 * n) / PICTURE_COUNT)}%"></i></span>`;
  let head: string;
  if (wait) {
    head = `<button class="al-next" data-id="${wait}" data-state="open"><span class="al-art">${shape(wait, 104)}<b>?</b></span><span class="al-txt"><b>${esc(
      t('pic.album.wait'),
    )}</b><span class="mbtn primary">${ICON.play}<span>${esc(t('pic.reveal'))}</span></span></span></button>`;
  } else {
    const line = next ? t('pic.album.at', { n: needLevel(next) }) : t('pic.album.full');
    head = `<div class="al-next rest"><span class="al-txt"><b>${esc(line)}</b></span></div>`;
  }
  const pages = Array.from({ length: PAGE_COUNT }, (_, i) => {
    const ids = pageIds(i);
    const have = pageDone(s, i);
    return `<section class="al-set${have === ids.length ? ' full' : ''}"><h3><span>${esc(t('pic.page', { n: i + 1 }))}</span><small>${have}/${ids.length}</small><span class="wbar"><i style="width:${Math.round(
      (100 * have) / ids.length,
    )}%"></i></span></h3><div class="al-grid">${ids.map((id) => card(s, id)).join('')}</div></section>`;
  }).join('');
  return `<div class="album">${head}<div class="al-total"><span>${esc(t('pic.album.count', { n, t: PICTURE_COUNT }))}</span>${bar}</div>${pages}</div>`;
}

/** Up to this size a picture is shown with its light drawing. */
const SMALL_BOX = 88;

/** Draws every picture canvas under `root` (and starts the teasers). */
export function drawThumbs(root: ParentNode): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 4);
  root.querySelectorAll('canvas[data-pic]').forEach((el) => {
    const c = el as HTMLCanvasElement;
    const p = picture(Number(c.dataset.pic));
    if (!p) return;
    const box = Number(c.dataset.box) || 60;
    const px = Math.max(1, Math.floor((box * dpr) / Math.max(p.w, p.h)));
    c.width = p.w * px;
    c.height = p.h * px;
    c.style.width = `${c.width / dpr}px`;
    c.style.height = `${c.height / dpr}px`;
    const ctx = still2d(c); // 3.0.1
    if (!ctx) return;
    const flat = c.dataset.look === 'flat' ? getComputedStyle(c).color : '';
    for (let i = 0; i < p.cells.length; i++) {
      if (!p.cells[i]) continue;
      ctx.fillStyle = flat || p.colors[p.cells[i] - 1];
      ctx.fillRect((i % p.w) * px, Math.floor(i / p.w) * px, px, px);
    }
    // A painted picture is shown as its 3D drawing.
    if (!flat) {
      whenHd(p.key, (img) => {
        const n = Math.round(box * dpr);
        c.width = c.height = n;
        c.style.width = c.style.height = `${box}px`;
        const g = still2d(c);
        if (!g) return;
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, n, n);
      }, box <= SMALL_BOX);
    }
  });
  root.querySelectorAll('canvas[data-teaser]').forEach((el) => runTeaser(el as HTMLCanvasElement));
}

const TEASER_MOVES = 5;

/** A real board in miniature: a few arrows slide out and paint what they covered, then it waits for the player. */
function runTeaser(canvas: HTMLCanvasElement): void {
  const level = makePicture(Number(canvas.dataset.teaser));
  const board = new Board(level);
  const view = new BoardView(canvas);
  view.setTheme(THEMES[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'], false);
  view.setInteractive(false);
  view.resize();
  view.load(level, board);
  let last: Arrow | null = null;
  let n = 0;
  const step = () => {
    // The dialog was closed: its board stops too (a hidden element has no box).
    if (!canvas.isConnected || !canvas.getClientRects().length || n++ >= TEASER_MOVES) return;
    const a = niceMove(board, last);
    if (!a) return;
    const steps = board.probe(a.id).steps;
    board.remove(a.id);
    last = a;
    if (calm()) {
      view.paint?.fill(a.cells);
      view.invalidate();
      step();
      return;
    }
    view.exit(a, steps);
    window.setTimeout(step, 640);
  };
  if (calm()) step();
  else window.setTimeout(step, 1000);
}
