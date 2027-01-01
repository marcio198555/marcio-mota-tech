// 2.1: the home screen. One big thing to do (play), two others beside each other (the daily
// challenge and the hidden pictures), then the rest, quieter. It grows with the player: a new
// one sees three things, the others come one by one with the levels. Players from before 2.1
// keep everything they had.
// 4.0.1 (second round): ONE big thing only. Everything else is a slim card of the same height, two in a row (the daily
// challenge and the pictures were tall cards that asked for as much attention as « Play »); the musical card is a gift
// at the top of the screen, opposite the gear.
// 5.0: a place instead of a list of boxes. Above: the land, and in it the player's own toy (the plain style: a small board that
// plays itself). Below: one sheet with ONE gold button, the way he has come, the switch 2D/3D with style and difficulty, four
// things to play, and a bar with the places of the game. The signs are of clay (signs.ts), no emoji.

import { BRIDGE, KIT_TITLE } from './portal';
import { painted, waiting } from './album';
import { BRAND, t } from './i18n';
import { ICON } from './icons';
import { cardsFirst, occasionsOn } from './cards'; // 3.0
import { eggLandName } from './egg-way'; // 5.0
import { CARDS } from './links'; // 3.0
import { worldName } from './journey-ui';
import { level3 } from './journey3';
import { claimable, finished } from './missions';
import { heroOf } from './mode-duel';
import { PICTURE_COUNT } from './pictures';
import { sceneryFace } from './scenery';
import { daySign, sign } from './signs';
import type { Sign } from './signs';
import type { Save } from './store';
import { WORLD_SIZE, progressOf, worldOf } from './worlds';

export interface HomeInfo {
  level: number;
  dailyDone: boolean;
  streak: number;
  /** The shield of this week is still there to save the streak. */
  shield: boolean;
  trophies: number;
  trophiesTotal: number;
  save: Save;
  winter: boolean;
  missions: boolean;
  rush?: { open: boolean; best: number };
  /** 5.0: the duel is open to this player. */
  duel?: boolean;
  /** 5.0: so many toys live on the island (0: it is not open yet). */
  isle?: number;
  /** 5.0: the game for the littlest ones works on this phone. */
  little?: boolean;
  /** 5.0: the pages of what keeps the game long. */
  long?: boolean;
  /** 5.0: the races are part of this version. */
  kart?: boolean;
  /** 4.0.1 (second round): back from a try-out of the 3D: its button glows, so that the player knows where it lives. */
  nudge3d?: boolean;
}

/** Levels from which a new player sees Blitz and the bottom row, then the missions. */
const FROM_MORE = 3;
export const FROM_ALL = 6;

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** The way he has come: a name, how far, and what waits at the end of it. `map`: a touch opens the map of the journey. */
function way(small: string, name: string, n: number, of: number, end: string, map = false): string {
  const pct = Math.max(n > 0 ? 4 : 0, Math.round((100 * Math.min(n, of)) / Math.max(1, of)));
  const tag = map ? 'button' : 'div';
  return `<${tag}${map ? ' id="a-way" type="button"' : ''} class="h5-way"><span class="h5-name"><small>${esc(small)}</small><b>${esc(name)}</b></span><span class="h5-count">${n}/${of}</span><span class="h5-end">${end}</span><span class="h5-bar"><i style="width:${pct}%"></i></span></${tag}>`;
}

function wayHtml(s: Save, pure: boolean): string {
  if (s.settings.view === '3d') {
    const n = s.d3[pure ? 'pure' : 'family'].level - 1;
    return pure ? way(t('mode.3d'), t('mode.pure'), n, 32, sign('star')) : way(t('mode.3d'), eggLandName(n + 1), n, 61, sign('egg'));
  }
  const w = worldOf(s.level);
  const p = progressOf(w, s);
  if (pure) return way(t('mode.2d'), t('mode.pure'), p.done, WORLD_SIZE, sign('star'));
  const after = progressOf(w + 1, s).theme;
  const face = sceneryFace(after.id, s.settings.theme);
  return way(t('journey.world.num', { n: w }), worldName(w), p.done, WORLD_SIZE, face ? `${face}<i class="h5-lock">${ICON.lock}</i>` : sign('chest'), true);
}

/** The one gold button. */
function playHtml(s: Save, pure: boolean): string {
  const d3 = s.settings.view === '3d';
  const l = d3 ? level3(pure ? 'pure' : 'family', s.d3[pure ? 'pure' : 'family'].level, s.settings.hard) : null;
  const sub = t('home.level', { n: l ? l.n : s.level });
  return `<button id="a-play" class="h5-play"><i>${ICON.play}</i><span><b>${esc(t('home.play'))}</b><small>${esc(sub)}</small></span></button>`;
}

/** A way to play: a sign of clay and a name. `mark`: a number or a tick in its corner. */
function tile(id: string, name: Sign, label: string, mark = '', cls = ''): string {
  return `<button id="${id}" class="h5-tile t-${name}${cls}"><span class="h5-ic">${name === 'daily' ? daySign() : sign(name)}${mark}</span><b>${esc(label)}</b></button>`;
}

/** 5.0: the races: a wide picture out of the game itself. */
function raceHtml(s: Save): string {
  const wins = s.kart.wins;
  return `<button id="a-kart" class="h5-pic h5-race"><img src="assets/pics/k/home.webp" alt="" draggable="false" decoding="async"><span><b>${esc(t('kart.title'))}</b><small>${esc(t('kart.sub'))}</small></span>${wins ? mark(`${sign('cup')}${wins}`, ' wins') : s.kart.races ? '' : `<i class="h5-new">${esc(t('kart.new'))}</i>`}</button>`;
}

/** 5.0: his island, as it looks from the air at this hour. */
function isleHtml(s: Save, news: boolean): string {
  return `<button id="a-isle" class="h5-pic"><img src="assets/ui/isle${s.settings.theme === 'light' ? '' : '-night'}.webp" alt="" draggable="false" decoding="async"><span><b>${esc(t('isle.name'))}</b></span>${news ? dot : ''}</button>`;
}

/** A place of the game, in the bar at the bottom. */
function place(id: string, name: Sign, label: string, mark = ''): string {
  return `<button id="${id}" class="h5-place"><span class="h5-ic">${sign(name)}${mark}</span><span>${esc(label)}</span></button>`;
}

const dot = '<i class="h5-dot"></i>';
const mark = (text: string, cls = ''): string => `<i class="h5-mark${cls}">${text}</i>`;

/**
 * 3.0: the way to the musical cards. 4.0.1 (second round): a gift at the top of the screen, opposite the gear. At the
 * turn of the year it has a gold ring and moves a little now and then.
 */
function cardsCard(): string {
  if (!CARDS) return '';
  const now = new Date();
  const first = cardsFirst(now);
  const sub = occasionsOn(now)[0] === 'newyear' ? t('card.home.newyear') : t('card.home.sub');
  return `<button id="a-card" class="h5-corner h5-gift${first ? ' first' : ''}" aria-label="${esc(t('card.home'))}. ${esc(sub)}">${sign('gift')}</button>`;
}

/**
 * 4.0: the view and the style, right on the home screen: nobody has to look for them. 4.0.1: the two views stay side by
 * side; the style and the difficulty are one button that says what is chosen and opens their page (main.ts: askStyle).
 */
function modeBar(s: Save, nudge = false): string {
  const view = s.settings.view ?? '2d';
  const style = s.settings.style ?? 'family';
  const b = (g: string, v: string, label: string, on: boolean) => `<button data-g="${g}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(label)}</button>`;
  const hard = s.settings.hard === 0 || s.settings.hard === 2 || s.settings.hard === 3 ? s.settings.hard : 1;
  const chip = `<button id="a-tune" class="h5-chip" aria-label="${esc(t('mode.style'))}, ${esc(t('hard.pick'))}"><span>${esc(t('mode.' + style))}<i> · </i><em>${esc(t('hard.' + hard))}</em></span>${ICON.tune}</button>`;
  return `<div class="h5-mode" id="a-mode"><div class="h5-seg" role="group" aria-label="${esc(t('mode.view'))}">${b('view', '2d', t('mode.2d'), view === '2d')}${b('view', '3d', t('mode.3d'), view === '3d').replace('class="', nudge ? 'class="nudge ' : 'class="')}</div>${chip}</div>`;
}

/** "Shield ready" on the streak tile: only where there is a streak to save. */
const shielded = (info: HomeInfo): boolean => info.shield && info.streak > 1;
// (the family's tile is too narrow for the words: the shield sits on the calendar, and is read out)
const shieldBadge = (info: HomeInfo): string => (shielded(info) ? `<i class="h5-shield" role="img" aria-label="${esc(t('social.shield.ready'))}">${sign('shield')}</i>` : '');

/** 5.0: the plain style: the board of the day as it really is (ui.ts draws it), its date, its arrows, the row of days. */
function dayHtml(info: HomeInfo): string {
  const now = new Date();
  const lang = document.documentElement.lang || undefined;
  const month = now.toLocaleDateString(lang, { month: 'long' });
  const week = now.toLocaleDateString(lang, { weekday: 'long' });
  return `<button id="a-daily" class="h5-day${info.dailyDone ? ' is-done' : ''}"><canvas class="fan-mini" aria-hidden="true"></canvas><span class="h5-when"><small>${esc(t('home.daily'))}</small><b>${now.getDate()}</b><span>${esc(week)}<br>${esc(month)}</span><em>${
    info.dailyDone ? `<i class="ok">${ICON.check}</i>` : ''
  }${info.streak > 1 ? `<i class="fire">${sign('flame')}${info.streak}</i>` : ''}${shielded(info) ? `<i class="h5-shield-words">${sign('shield')}${esc(t('social.shield.ready'))}</i>` : '<i data-arrows></i>'}</em></span></button>`;
}

export function homeHtml(info: HomeInfo): string {
  const s = info.save;
  const all = !s.born || s.level >= FROM_ALL;
  const more = all || s.level >= FROM_MORE;
  const pure = s.settings.style === 'pure'; // 4.0: nothing for children pushed forward
  const fire = info.streak > 1;
  const wait = waiting(s);
  const n = painted(s);
  const F = s.fan;
  const goldStars = Object.keys(F.gold.stars).length;
  // 5.0: the plain style has every way to play right here; in the family's they are behind one tile
  const fans = [
    tile('a-wind', 'wind', t('wind.name'), ''),
    tile('a-thread', 'thread', t('thread.name'), ''),
    tile('a-shop', 'board', t('shop.title'), ''),
    tile('a-free', 'dice', t('fan.free'), F.free.won ? mark(`${F.free.won > 999 ? '999+' : F.free.won}`) : ''),
    tile('a-gold', 'gold', t('fan.gold'), goldStars ? mark(`${goldStars}`) : ''),
    tile('a-tower', 'tower', t('fan.tower'), F.tower.best ? mark(`${F.tower.best}`) : ''),
    tile('a-clean', 'one', t('fan.clean'), F.clean.best ? mark(`${F.clean.best > 999 ? '999+' : F.clean.best}`) : ''),
    info.rush ? tile('a-rush', 'blitz', t('rush.name'), info.rush.open ? '' : mark(ICON.lock, ' shut'), info.rush.open ? '' : ' off') : '',
    info.duel ? tile('a-duel', 'duel', t('duel.name'), s.seen.duel ? '' : dot) : '',
    info.long ? tile('a-long', 'medal', t('long.name')) : '',
  ].filter(Boolean);
  const tiles = pure ? fans : [
    info.duel ? tile('a-duel', 'duel', t('duel.name'), s.seen.duel ? '' : dot) : '',
    tile('a-daily', 'daily', t('home.daily'), (info.dailyDone ? mark(ICON.check, ' ok') : fire ? mark(`${info.streak}`, ' fire') : '') + shieldBadge(info), info.dailyDone ? ' is-done' : ''),
    tile('a-pictures', 'images', t('pic.home'), n ? mark(`${n}/${PICTURE_COUNT}`, wait ? ' new' : '') : wait ? dot : ''),
    more ? tile('a-fans', 'tower', t('fan.name'), F.tower.best ? mark(`${F.tower.best}`) : '') : '',
    info.long ? tile('a-long', 'medal', t('long.name')) : '',
  ].filter(Boolean);
  // the two big games beside the boards, as pictures
  const big = pure ? [] : [info.kart && more ? raceHtml(s) : '', info.isle ? isleHtml(s, s.isle.here.length < info.isle) : ''].filter(Boolean);
  const done = finished(s);
  const got = claimable(s) > 0;
  const places = [
    place('a-levels', 'worlds', t('journey.btn.map')),
    pure ? place('a-sets', 'hanger', t('set.title')) : '',
    info.kart && pure ? place('a-kart', 'flag', t('kart.title')) : '',
    info.missions && all ? place('a-missions', 'missions', t('journey.missions'), got ? dot : done ? mark(`${done}/3`) : '') : '',
    place('a-trophies', 'trophy', t('home.trophies')),
    place('a-stats', 'stats', t('social.btn.stats')),
  ].filter(Boolean);
  return `
<div class="h5${pure ? ' pure' : ''}${more ? '' : ' first'}">
  <button id="a-settings" class="h5-corner h5-gear" aria-label="${esc(t('home.settings'))}">${ICON.gear}</button>
  ${more && !pure ? cardsCard() : ''}
  <div class="h5-brand">
    <h1 class="logo"><img src="assets/ui/logo.webp" alt="${BRAND}" width="225" height="94" onerror="this.replaceWith(this.alt)"></h1>
    ${BRIDGE ? `<p dir="ltr">${KIT_TITLE}</p>` : more ? '' : `<p>${esc(t('home.tagline'))}</p>`}
    ${info.winter && more && !pure ? `<span class="h5-event">${sign('snow')}<span>${esc(t('social.winter'))}</span></span>` : ''}
  </div>
  <div class="h5-stage">${pure ? dayHtml(info) : `<button id="a-hero" class="h5-hero" aria-label="${esc(t('pic.name.' + heroOf(s)))}"><i></i><img src="assets/pics/${heroOf(s)}.webp" alt="" draggable="false"></button>`}${info.little && !pure ? `<button id="a-little" class="h5-little" aria-label="${esc(t('little.title'))}">${sign('little')}<b>${esc(t('little.home'))}</b></button>` : ''}</div>
  <div class="h5-sheet">
    ${wayHtml(s, pure)}
    ${playHtml(s, pure)}
    ${modeBar(s, !!info.nudge3d)}
    ${big.length ? `<div class="h5-big n${big.length}">${big.join('')}</div>` : ''}
    <div class="h5-tiles n${tiles.length}">${tiles.join('')}</div>
  </div>
  ${more ? `<nav class="h5-nav">${places.join('')}</nav>` : ''}
</div>`;
}
