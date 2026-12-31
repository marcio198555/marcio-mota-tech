// 5.0: the page of the collections (sets.ts): every outfit on a real board, big; what is open can be worn, what is not says
// how to earn it. A touch shows it in play.

import type { Sfx } from './audio';
import { clearing, freeLevel } from './fans';
import { Board } from './board';
import { t } from './i18n';
import { ICON } from './icons';
import type { Native } from './native';
import { SETS, done, opened, setById, worn } from './sets';
import type { SetLook } from './sets';
import { openShow } from './show';
import type { Show } from './show';
import { ready, scene, strike } from './stage';
import type { Store } from './store';
import type { Level } from './types';
import type { Theme } from './view';

export interface SetsHost {
  root: HTMLElement;
  store: Store;
  sfx: Sfx;
  native: Native;
  /** The colours of a board in a set (null: as the world is). */
  themeOf(set: SetLook | null): { theme: Theme; mono: boolean };
  /** Wears it ('': as the world is). */
  wear(id: string): void;
  click(run: () => void): void;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
let level: Level | null = null;
/** The board all of them are shown on. */
const board = (): Level => (level ??= freeLevel(0, 1, 4711));
/** Counts the visits: a page that was left stops painting. */
let visit = 0;
let show: Show | null = null;

/** Closes the demo if one is open (the way back of the phone). */
export function closeSetShow(): boolean {
  if (!show) return false;
  show.close();
  show = null;
  return true;
}

export function setsHtml(h: SetsHost): string {
  const s = h.store.data;
  const on = worn(s)?.id ?? '';
  const card = (set: SetLook | null): string => {
    const id = set?.id ?? '';
    const open = !set || opened(s, set);
    const name = set ? t('set.name.' + set.id) : t('set.world');
    let under = '';
    if (id === on) under = `<em class="on">${ICON.check}<span>${esc(t('set.worn'))}</span></em>`;
    else if (open) under = `<em>${esc(t('set.wear'))}</em>`;
    else if (set) {
      const [deed, n] = set.need;
      const at = Math.min(n, done(s, deed));
      under = `<small>${esc(t('set.need.' + deed, { n }))}</small><span class="set-bar"><i style="width:${Math.round((at / n) * 100)}%"></i></span><small class="set-count">${at} / ${n}</small>`;
    }
    return `<button type="button" class="set-card${id === on ? ' cur' : ''}${open ? '' : ' shut'}" data-set="${id || 'world'}"><span class="set-pic"><canvas aria-hidden="true"></canvas>${open ? '' : `<i>${ICON.lock}</i>`}</span><b>${esc(name)}</b>${under}</button>`;
  };
  return `<div class="set-grid">${[null, ...SETS].map(card).join('')}</div>`;
}

export function setsBind(h: SetsHost, el: HTMLElement, again: () => void): void {
  const mine = ++visit;
  const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-set]'));
  cards.forEach((c) => c.addEventListener('click', () => h.click(() => look(h, c.dataset.set as string, again))));
  // the pictures come one after the other, so that the page is there at once
  let i = 0;
  const next = () => {
    if (mine !== visit || !el.isConnected) return;
    const c = cards[i++];
    if (!c) return strike();
    const set = setById(c.dataset.set as string);
    const out = c.querySelector('canvas') as HTMLCanvasElement;
    const { theme, mono } = h.themeOf(set);
    void ready(theme).then(() => {
      if (mine !== visit || !el.isConnected) return;
      const w = Math.min(640, Math.round(out.clientWidth * Math.min(3, window.devicePixelRatio || 1))) || 360;
      out.width = w;
      out.height = Math.round(w * 1.2);
      const g = out.getContext('2d') as CanvasRenderingContext2D;
      if (!show) scene(board(), theme, mono, out.width, out.height).into(g, 0, 0);
      window.setTimeout(next, show ? 400 : 16);
      if (show) i--; // the demo has the stage: this one waits
    });
  };
  next();
}

function look(h: SetsHost, key: string, again: () => void): void {
  const set = setById(key);
  const s = h.store.data;
  const open = !set || opened(s, set);
  const on = (worn(s)?.id ?? '') === (set?.id ?? '');
  const { theme, mono } = h.themeOf(set);
  const lv = board();
  closeSetShow();
  show = openShow({
    root: h.root,
    sfx: h.sfx,
    native: h.native,
    level: lv,
    theme,
    mono,
    order: clearing(new Board(lv)),
    title: set ? t('set.name.' + set.id) : t('set.world'),
    buttons:
      open && !on
        ? [
            {
              label: t('set.wear'),
              primary: true,
              icon: ICON.check,
              run: () => {
                closeSetShow();
                h.wear(set?.id ?? '');
                again();
              },
            },
          ]
        : [],
    note: open ? (on ? t('set.worn') : '') : t('set.need.' + (set as SetLook).need[0], { n: (set as SetLook).need[1] }),
    closed: () => (show = null),
  });
}
