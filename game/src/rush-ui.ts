// 2.0.1: what Blitz mode shows: the home card, the countdown in the top bar, the 3-2-1 start
// and the results. Everything sits in the bars or in the dialog, never over a board in play.

import { t } from './i18n';
import { SIGN } from './icons'; // 4.0.1
import { rushClock, RUSH_LOW_MS } from './rush';
import type { World } from './worlds';

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

function q<T extends HTMLElement = HTMLElement>(root: ParentNode, sel: string): T | null {
  return root.querySelector(sel) as T | null;
}

/** The Blitz card of the home screen: the record when open, the level that opens it when not. */
export function rushCardHtml(info: { open: boolean; best: number }): string {
  const sub = info.open ? (info.best > 0 ? t('rush.best', { n: info.best }) : t('rush.sub')) : t('rush.locked');
  return `<button id="a-rush" class="card-btn slimcard rushcard${info.open ? '' : ' off'}"${
    info.open ? '' : ' aria-disabled="true"'
  }><span class="m-ic">${info.open ? SIGN.bolt : SIGN.padlock}</span><span><b>${esc(t('rush.name'))}</b><small>${esc(sub)}</small></span></button>`;
}

/** Backdrop of a Blitz board (electric violet). */
export const RUSH_THEME: World = {
  id: 'rush',
  emoji: '⚡',
  hue: 268,
  dark: ['#241A44', '#0C0820'],
  light: ['#F3EEFF', '#E2D8FA'],
  accent: '#B28CFF',
  motif: 'sparkles',
  tint: { dark: ['#C9B2FF', '#FFFFFF'], light: ['#6B3FD1', '#8A5BE8'] },
};

/** The top bar during a run: the clock takes the place of the hearts, the score the place of the title. */
export function rushHud(root: HTMLElement, ms: number, score: number, mult: number): void {
  const hearts = q(root, '#h-hearts');
  const name = q(root, '#h-name');
  const tag = q(root, '#h-tag');
  if (!hearts || !name || !tag) return;
  if (!hearts.classList.contains('clock')) {
    hearts.className = 'hearts clock';
    hearts.innerHTML = '<b></b>';
    root.classList.add('rushing');
  }
  const b = hearts.firstElementChild as HTMLElement;
  const txt = rushClock(ms);
  if (b.textContent !== txt) b.textContent = txt;
  hearts.classList.toggle('low', ms <= RUSH_LOW_MS && ms > 0);
  hearts.setAttribute('aria-label', txt);
  const sc = `⚡ ${score}`;
  if (name.textContent !== sc) name.textContent = sc;
  const m = mult > 1 ? `×${mult}` : '';
  if (tag.textContent !== m) {
    tag.textContent = m;
    tag.className = mult > 1 ? `tag mult m${mult}` : 'tag none';
  }
}

/** Back to the hearts and the level title (any normal board). */
export function rushHudOff(root: HTMLElement): void {
  const hearts = q(root, '#h-hearts');
  if (hearts && hearts.classList.contains('clock')) {
    hearts.className = 'hearts';
    hearts.textContent = '';
  }
  root.classList.remove('rushing');
  rushCount(root, null);
}

let flashTimer = 0;

/** Red flash of the clock after a mistake (and the time it cost, beside it). */
export function rushHit(root: HTMLElement): void {
  const el = q(root, '#h-hearts');
  if (!el) return;
  el.classList.remove('hit', 'plus');
  void el.offsetWidth;
  el.classList.add('hit');
  window.clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => el.classList.remove('hit'), 600);
}

/** Green flash of the clock when a board is cleared (time added). */
export function rushBonus(root: HTMLElement): void {
  const el = q(root, '#h-hearts');
  if (!el) return;
  el.classList.remove('hit', 'plus');
  void el.offsetWidth;
  el.classList.add('plus');
  window.clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => el.classList.remove('plus'), 600);
}

/** The 3-2-1 before a run, in the middle of the empty board area (no board is on screen yet). */
export function rushCount(root: HTMLElement, text: string | null): void {
  let el = q(root, '#rush-count');
  if (!text) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'rush-count';
    el.className = 'rush-count';
    el.setAttribute('role', 'status');
    root.appendChild(el);
  }
  el.innerHTML = `<b>${esc(text)}</b>`;
}

export interface RushResult {
  score: number;
  boards: number;
  combo: number;
  best: number;
  record: boolean;
  /** Best score before this run. */
  before: number;
}

/** Body of the results dialog. */
export function rushResultHtml(r: RushResult): string {
  const badge = r.record
    ? `<div class="rush-rec">🏆 ${esc(t('rush.record'))}${r.before > 0 ? ` <small>${esc(t('rush.was', { n: r.before }))}</small>` : ''}</div>`
    : `<div class="rush-prev">${esc(t('rush.prevbest', { n: r.best }))}</div>`;
  return `<div class="rush-res${r.record ? ' rec' : ''}">
  <div class="rush-big"><span>⚡</span><b>${r.score}</b></div>
  <div class="rush-pts">${esc(t('rush.points'))}</div>
  ${badge}
  <div class="rush-stats">
    <div><b>${r.boards}</b><small>${esc(t('rush.boards'))}</small></div>
    <div><b>${r.combo > 0 ? "×" + r.combo : "—"}</b><small>${esc(t('rush.combo'))}</small></div>
  </div>
</div>`;
}
