// 5.0: the trophies as a page of their own: what is nearly won stands first, what is won shines below.

import { sign } from './signs';
import type { Sign } from './signs';
import type { Save } from './store';
import { TROPHIES, earned, worth } from './trophies';
import type { Trophy } from './trophies';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

const SIGNS: Readonly<Record<string, Sign>> = {
  first: 'flag', levels: 'flag', perfect: 'perfect', daily1: 'daily', daily: 'daily', streak: 'flame', stars: 'star', rush: 'blitz', picture: 'images', winter: 'snow',
  duel: 'duel', cup: 'cup', isle: 'island', games: 'flag', tower: 'tower', gold: 'gold', clean: 'one', giant: 'dice', race1: 'flag', race: 'flag', cars: 'flag', prix: 'cup', // 5.0
};

export function trophiesHtml(s: Save, name: (tr: Trophy) => string): string {
  const got = earned(s);
  const share = (tr: Trophy): number => Math.min(1, worth(tr, s) / tr.goal);
  const row = (tr: Trophy): string => {
    const own = got.has(tr.id);
    const ic = sign(SIGNS[tr.kind] ?? 'trophy');
    return own
      ? `<div class="tr-row own"><span class="tr-ic">${ic}</span><span class="tr-txt"><b>${esc(name(tr))}</b></span><span class="tr-cup">${sign('trophy')}</span></div>`
      : `<div class="tr-row"><span class="tr-ic">${ic}</span><span class="tr-txt"><b>${esc(name(tr))}</b><span class="wbar"><i style="width:${Math.round(100 * share(tr))}%"></i></span></span><span class="m-n">${Math.min(worth(tr, s), tr.goal)}/${tr.goal}</span></div>`;
  };
  const open = TROPHIES.filter((tr) => !got.has(tr.id)).sort((a, b) => share(b) - share(a));
  const won = TROPHIES.filter((tr) => got.has(tr.id));
  return `<div class="tr-page"><div class="tr-head">${sign('trophy')}<span><b>${got.size}<small>/${TROPHIES.length}</small></b><span class="wbar"><i style="width:${Math.round((100 * got.size) / TROPHIES.length)}%"></i></span></span></div>${open.map(row).join('')}${won.reverse().map(row).join('')}</div>`;
}
