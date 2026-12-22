// 2.1: the home screen. One big thing to do (play), two others beside each other (the daily
// challenge and the hidden pictures), then the rest, quieter. It grows with the player: a new
// one sees three things, the others come one by one with the levels. Players from before 2.1
// keep everything they had.

import { painted, upcoming, waiting } from './album';
import { thumb } from './album-ui';
import { BRAND, language, t } from './i18n';
import { ICON } from './icons';
import { heroHtml, missionsCardHtml, worldName } from './journey-ui';
import { PICTURE_COUNT, needLevel } from './pictures';
import { STATS_ICON } from './progress';
import { rushCardHtml } from './rush-ui';
import type { Save } from './store';
import { themeOf, worldOf } from './worlds';

export interface HomeInfo {
  level: number;
  dailyDone: boolean;
  streak: number;
  trophies: number;
  trophiesTotal: number;
  save: Save;
  winter: boolean;
  missions: boolean;
  rush?: { open: boolean; best: number };
}

/** Levels from which a new player sees the pictures card (and the bottom row), then the missions and Blitz. */
const FROM_PICTURES = 3;
const FROM_ALL = 6;

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

function hcard(id: string, art: string, title: string, sub: string, extra = '', cls = ''): string {
  return `<button id="${id}" class="hcard${cls}"><span class="hc-top">${art}${extra}</span><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
}

function dailyCard(info: HomeInfo): string {
  const now = new Date();
  let date = '';
  try {
    date = now.toLocaleDateString(language(), { day: 'numeric', month: 'long' });
  } catch {
    date = t('home.daily.todo');
  }
  const sub = info.streak > 1 ? '🔥 ' + t('home.streak', { n: info.streak }) : info.dailyDone ? t('home.daily.done') : date;
  return hcard(
    'a-daily',
    `<span class="hc-day"><i></i>${now.getDate()}</span>`,
    t('home.daily'),
    sub,
    info.dailyDone ? `<i class="done">${ICON.check}</i>` : '',
  );
}

function picturesCard(s: Save): string {
  const wait = waiting(s);
  const next = upcoming(s);
  const n = painted(s);
  const first = needLevel(1);
  // Before the first one opens: when it does. Then the count, and a gold dot while one is waiting.
  const sub = !n && !wait ? t('home.level', { n: first }) : wait && !n ? t('pic.home.wait') : t('pic.home.sub', { n, t: PICTURE_COUNT });
  const art = `<span class="hc-pic">${thumb(next || PICTURE_COUNT, 42, next ? 'flat' : '')}${next ? '<b>?</b>' : ''}</span>`;
  return hcard('a-pictures', art, t('pic.home'), sub, wait ? '<i class="dot gold"></i>' : '', !n && !wait ? ' off' : '');
}

export function homeHtml(info: HomeInfo): string {
  const s = info.save;
  const all = !s.born || s.level >= FROM_ALL;
  const more = all || s.level >= FROM_PICTURES;
  const nav = (id: string, icon: string, label: string) => `<button id="${id}" class="navbtn">${icon}<span>${esc(label)}</span></button>`;
  const w = worldOf(s.level);
  const second = more
    ? picturesCard(s)
    : hcard('a-levels', `<span class="hc-emoji">${themeOf(w).emoji}</span>`, t('journey.btn.map'), worldName(w));
  const blitz = info.rush && more ? rushCardHtml(info.rush) : '';
  const missions = info.missions && all ? missionsCardHtml(s) : '';
  return `
<div class="home">
  <button id="a-settings" class="ibtn home-gear" aria-label="${esc(t('home.settings'))}">${ICON.gear}</button>
  <div class="brand">
    <h1 class="logo"><img src="assets/ui/logo.webp" alt="${BRAND}" width="225" height="94" onerror="this.replaceWith(this.alt)"></h1>
    <p>${esc(t('home.tagline'))}</p>
    ${info.winter && more ? `<span class="ribbon">❄️ ${esc(t('social.winter'))}</span>` : ''}
  </div>
  <div class="home-actions">
    ${heroHtml(s)}
    <div class="duo">${dailyCard(info)}${second}</div>
    ${blitz || missions ? `<div class="row2${blitz && missions ? '' : ' one'}">${blitz}${missions}</div>` : ''}
    ${
      more
        ? `<div class="navrow">${nav('a-levels', ICON.grid, t('journey.btn.map'))}${nav('a-trophies', ICON.trophy, t('home.trophies'))}${nav('a-stats', STATS_ICON, t('social.btn.stats'))}</div>`
        : ''
    }
  </div>
</div>`;
}
