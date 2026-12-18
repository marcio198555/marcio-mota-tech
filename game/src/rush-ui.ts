// 2.0.1: markup of the Blitz entry on the home screen.

import { t } from './i18n';
import type { World } from './worlds';

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** The Blitz card: record when open, the unlock level when not. */
export function rushCardHtml(info: { open: boolean; best: number }): string {
  const sub = info.open ? (info.best > 0 ? t('rush.best', { n: info.best }) : t('rush.sub')) : t('rush.locked');
  return `<button id="a-rush" class="card-btn slimcard rushcard${info.open ? '' : ' off'}" ${
    info.open ? '' : 'aria-disabled="true"'
  }><span class="m-ic">${info.open ? '⚡' : '🔒'}</span><span><b>${esc(t('rush.name'))}</b><small>${esc(sub)}</small></span></button>`;
}

/** Backdrop of a Blitz board (electric violet). */
export const RUSH_THEME: World = {
  id: 'rush',
  emoji: '⚡',
  hue: 268,
  dark: ['#241A44', '#0C0820'],
  light: ['#F2EDFF', '#DDD2F8'],
  accent: '#B28CFF',
  motif: 'sparkles',
  tint: { dark: ['#C9B2FF', '#FFFFFF'], light: ['#6B3FD1', '#8A5BE8'] },
};
