// 2.1: the home screen. One big thing to do (play), two others beside each other (the daily
// challenge and the hidden pictures), then the rest, quieter. It grows with the player: a new
// one sees three things, the others come one by one with the levels. Players from before 2.1
// keep everything they had.
// 4.0.1 (second round): ONE big thing only. Everything else is a slim card of the same height, two in a row (the daily
// challenge and the pictures were tall cards that asked for as much attention as « Play »); the musical card is a gift
// at the top of the screen, opposite the gear.

import { BRIDGE, KIT_TITLE } from './portal';
import { painted, waiting } from './album';
import { BRAND, language, t } from './i18n';
import { ICON, SIGN } from './icons';
import { cardsFirst, occasionsOn } from './cards'; // 3.0
import { CARDS } from './links'; // 3.0
import { heroHtml, missionsCardHtml } from './journey-ui';
import { PICTURE_COUNT } from './pictures';
import { STATS_ICON } from './progress';
import { rushCardHtml } from './rush-ui';
import type { Save } from './store';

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
  /** 5.0: the duel is open to this player. */
  duel?: boolean;
  /** 5.0: so many toys live on the island (0: it is not open yet). */
  isle?: number;
  /** 4.0.1 (second round): back from a try-out of the 3D: its button glows, so that the player knows where it lives. */
  nudge3d?: boolean;
}

/** Levels from which a new player sees Blitz and the bottom row, then the missions. */
const FROM_MORE = 3;
export const FROM_ALL = 6;

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/**
 * A slim card: a name over the whole width of the card (in twenty languages some names are long), and under it a little
 * picture and a few signs that need no translation (a date, a count). The same card as Blitz and the missions.
 */
function hcard(id: string, art: string, title: string, sub: string, extra = '', cls = '', sign = ''): string {
  return `<button id="${id}" class="card-btn slimcard${cls}"><span class="m-ic">${art}</span><span><b>${esc(title)}</b><small>${sign}${esc(sub)}</small></span>${extra}</button>`;
}

function dailyCard(info: HomeInfo): string {
  const now = new Date();
  let date = '';
  try {
    date = now.toLocaleDateString(language(), { day: 'numeric', month: 'short' }); // (short: « 28 déc. »: the card is slim)
  } catch {
    date = t('home.daily.todo');
  }
  const fire = info.streak > 1; // 4.0.1: a drawn flame in front of the streak
  // (second round) a slim card: the days in a row are a flame and their number, a challenge that is done has a tick
  // in the place of the little calendar
  const sub = fire ? String(info.streak) : date;
  return hcard(
    'a-daily',
    info.dailyDone ? `<i class="done">${ICON.check}</i>` : `<span class="hc-day mini"><i></i>${now.getDate()}</span>`,
    t('home.daily'),
    sub,
    '',
    info.dailyDone ? ' is-done' : '',
    fire ? SIGN.flame : '',
  );
}

/** A framed picture, in colour (the sign of the hidden pictures on their slim card). */
const PIC_SIGN =
  '<svg class="sign" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="3.5" width="19" height="17" rx="3.5" fill="#7ecbff" stroke="#fff4dc" stroke-width="2"/><circle cx="15.8" cy="9" r="2.1" fill="#ffd166"/><path d="M3.6 17.2 8.4 12l3.6 3.6 2.4-2.2 6 5.2v.4a1.5 1.5 0 0 1-1.5 1.5H5.1a1.5 1.5 0 0 1-1.5-1.5z" fill="#5fd38a"/></svg>';

function picturesCard(s: Save): string {
  const wait = waiting(s);
  const n = painted(s);
  // The count, and a gold dot while one is waiting. 3.0: the first one is open from the start.
  // (second round) a slim card: the count alone (« 2/60 »): its words were cut off in half of the languages
  const sub = `${n}/${PICTURE_COUNT}`;
  // (second round) a framed picture as its sign: the tiny drawing of the next picture could not be read at this size
  const art = `<span class="hc-pic">${PIC_SIGN}</span>`;
  return hcard('a-pictures', art, t('pic.home'), sub, wait ? '<i class="dot gold"></i>' : '');
}

/** Two arrows against each other. */
const DUEL_SIGN =
  '<svg class="sign" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.2h12.6M11.8 4 16 8.2l-4.2 4.200" stroke="#FFD166"/><path d="M21 15.800H8.400M12.200 11.600 8 15.800l4.200 4.200" stroke="#FF6B8B"/></svg>';

/** 5.0: the way to the island of the toys: a round picture of it above the cards, by day or by night, with how many live there. */
function isleGlobe(s: Save, toys: number): string {
  const dark = s.settings.theme === 'dark';
  return `<button id="a-isle" class="isle-globe${s.isle.here.length < toys ? ' new' : ''}" aria-label="${esc(t('isle.name'))}. ${esc(t('isle.sub', { n: toys }))}"><i style="background-image:url(assets/ui/isle${dark ? '-night' : ''}.webp)"></i><b>${esc(t('isle.name'))}</b></button>`;
}

/** 5.0: the duel: a gold dot until the player has been there. */
function duelCard(s: Save): string {
  return hcard('a-duel', DUEL_SIGN, t('duel.name'), t('duel.sub'), s.seen.duel ? '' : '<i class="dot gold"></i>');
}

/**
 * 3.0: the way to the musical cards. 4.0.1 (second round): a gift at the top of the screen, opposite the gear: as a
 * wide card under « Play » it asked for as much attention as the game itself. At the turn of the year it has a gold
 * ring and moves a little now and then.
 */
function cardsCard(): string {
  if (!CARDS) return '';
  const now = new Date();
  const first = cardsFirst(now);
  const sub = occasionsOn(now)[0] === 'newyear' ? t('card.home.newyear') : t('card.home.sub');
  return `<button id="a-card" class="ibtn home-gift${first ? ' first' : ''}" aria-label="${esc(t('card.home'))}. ${esc(sub)}"><img src="assets/pics/t/gift.webp" alt="" width="30" height="30"></button>`;
}

/**
 * 4.0: the view and the style, right on the home screen: nobody has to look for them. Two pairs of buttons; the one
 * that is on is the way the big button plays.
 */
/** 4.0: the sign of the plain style on its home screen: a crystal, and the four ways an arrow can leave. Drawn here, no picture file.
 *  4.0.1 (last round): the crystal is bigger and stands in two quiet rings with three sparks (the reviewers: « a tiny crystal in a void »). */
const PURE_MARK = `<div class="pure-mark" aria-hidden="true"><svg viewBox="0 0 200 200">
<defs>
<radialGradient id="pm-glow"><stop offset="0" stop-color="#e8c46e" stop-opacity=".34"/><stop offset=".55" stop-color="#e8c46e" stop-opacity=".08"/><stop offset="1" stop-color="#e8c46e" stop-opacity="0"/></radialGradient>
<linearGradient id="pm-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3cf"/><stop offset="1" stop-color="#c99a3c"/></linearGradient>
<linearGradient id="pm-b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c46e"/><stop offset="1" stop-color="#7d5f20"/></linearGradient>
</defs>
<circle class="pm-glow" cx="100" cy="100" r="96" fill="url(#pm-glow)"/>
<circle cx="100" cy="100" r="90" fill="none" stroke="#e8c46e" stroke-opacity=".2" stroke-width="1"/>
<circle class="pm-dash" cx="100" cy="100" r="78" fill="none" stroke="#e8c46e" stroke-opacity=".32" stroke-width="1" stroke-dasharray="2 7"/>
<g class="pm-sparks" fill="#fff3cf"><path d="M155.4 23.9 L156.9 27.6 L160.6 29.1 L156.9 30.5 L155.4 34.3 L154.0 30.5 L150.2 29.1 L154.0 27.6Z"/><path d="M16.6 129.5 L17.7 132.5 L20.8 133.7 L17.7 134.9 L16.6 137.9 L15.4 134.9 L12.4 133.7 L15.4 132.5Z"/><path d="M139.5 177.3 L140.5 179.9 L143.1 180.9 L140.5 181.9 L139.5 184.5 L138.4 181.9 L135.9 180.9 L138.4 179.9Z"/></g>
<g class="pm-big"><g class="pm-gem">
<polygon points="100,58 132,96 100,102" fill="url(#pm-a)"/><polygon points="100,58 68,96 100,102" fill="url(#pm-b)"/>
<polygon points="68,96 100,102 100,146" fill="#a8822f"/><polygon points="132,96 100,102 100,146" fill="#d9ae52"/>
<polyline points="100,58 132,96 100,146 68,96 100,58" fill="none" stroke="#fff3cf" stroke-opacity=".7" stroke-width="1.2" stroke-linejoin="round"/>
</g></g>
<g fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
<g class="pm-n" stroke="#F0E6C8"><path d="M100 38V16M92 24l8-9 8 9"/></g>
<g class="pm-e" stroke="#E8C46E"><path d="M162 100h22M176 92l9 8-9 8"/></g>
<g class="pm-s" stroke="#8FA3C8"><path d="M100 162v22M92 176l8 9 8-9"/></g>
<g class="pm-w" stroke="#C9B8A0"><path d="M38 100H16M24 92l-9 8 9 8"/></g>
</g></svg></div>`;

function modeBar(s: Save, nudge = false): string {
  const view = s.settings.view ?? '2d';
  const style = s.settings.style ?? 'family';
  const b = (g: string, v: string, label: string, on: boolean) => `<button data-g="${g}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(label)}</button>`;
  const hard = s.settings.hard === 0 || s.settings.hard === 2 || s.settings.hard === 3 ? s.settings.hard : 1;
  // 4.0.1: one slim row under the big button. The two views stay side by side (nobody has to look for the 3D); the
  // style and the difficulty are one button that says what is chosen and opens their page (main.ts: askStyle).
  const chip = `<button id="a-tune" class="modechip" aria-label="${esc(t('mode.style'))}, ${esc(t('hard.pick'))}"><span>${esc(t('mode.' + style))} · ${esc(t('hard.' + hard))}</span>${ICON.tune}</button>`;
  return `<div class="modebar" id="a-mode"><div class="seg" role="group" aria-label="${esc(t('mode.view'))}">${b('view', '2d', t('mode.2d'), view === '2d')}${b('view', '3d', t('mode.3d'), view === '3d').replace('class="', nudge ? 'class="nudge ' : 'class="')}</div>${chip}</div>`;
}

export function homeHtml(info: HomeInfo): string {
  const s = info.save;
  const all = !s.born || s.level >= FROM_ALL;
  const more = all || s.level >= FROM_MORE;
  const nav = (id: string, icon: string, label: string) => `<button id="${id}" class="navbtn">${icon}<span>${esc(label)}</span></button>`;
  const pure = s.settings.style === 'pure'; // 4.0: nothing for children pushed forward
  const blitz = info.rush && (more || pure) ? rushCardHtml(info.rush) : '';
  const missions = info.missions && all ? missionsCardHtml(s) : '';
  // 4.0.1 (second round): the slim cards, two in a row; an odd last one takes the whole row (css/box.css: .slims)
  // 5.0: the duel comes first: it is what brings somebody else
  const slims = [info.duel ? duelCard(s) : '', dailyCard(info), pure ? '' : picturesCard(s), blitz, missions].filter(Boolean);
  return `
<div class="home">
  <button id="a-settings" class="ibtn home-gear" aria-label="${esc(t('home.settings'))}">${ICON.gear}</button>
  ${more && !pure ? cardsCard() : ''}
  <div class="brand">
    <h1 class="logo"><img src="assets/ui/logo.webp" alt="${BRAND}" width="225" height="94" onerror="this.replaceWith(this.alt)"></h1>
    ${BRIDGE ? `<p dir="ltr">${KIT_TITLE}</p>` : more ? '' : `<p>${esc(t('home.tagline'))}</p>`}
    ${info.winter && more ? `<span class="ribbon">${SIGN.snow}${esc(t('social.winter'))}</span>` : ''}
  </div>
  ${pure ? PURE_MARK : ''}
  <div class="home-actions">
    ${info.isle && !pure ? isleGlobe(s, info.isle) : ''}
    ${heroHtml(s)}
    ${modeBar(s, !!info.nudge3d)}
    <div class="row2 slims">${slims.join('')}</div>
    ${
      more
        ? `<div class="navrow">${nav('a-levels', ICON.grid, t('journey.btn.map'))}${nav('a-trophies', ICON.trophy, t('home.trophies'))}${nav('a-stats', STATS_ICON, t('social.btn.stats'))}</div>`
        : ''
    }
  </div>
</div>`;
}
