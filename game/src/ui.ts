// Everything that is not the board: screens, bars, dialogs. Plain DOM.

import { BRAND, LANGS, t } from './i18n';
import { numbered } from './online';
import { ICON } from './icons';
import type { Save, Settings } from './store';
import { mapHtml, worldHtml, worldName } from './journey-ui'; // 2.0: journey
import { layRoad } from './road-map'; // 5.0
import type { Difficulty } from './types';
import { PALETTES, isOpen, usablePalette } from './palettes'; // 2.0.1 PROGRESS: isOpen (winter set)
import { drawThumbs } from './album-ui'; // 2.1
import { aboutRules, bindChooser, chooserHtml, stepBadge, stepOf } from './difficulty';
import type { Step } from './difficulty';
import { calm } from './motion';
import { sceneryUrl } from './scenery'; // 5.0
import { themeOf } from './worlds';
import { FROM_ALL, homeHtml } from './home-ui'; // 2.1
import { daySign, sign } from './signs'; // 5.0
import type { Sign } from './signs';
import type { HomeInfo } from './home-ui'; // 2.1

export type Screen = 'home' | 'game' | 'levels' | 'daily' | 'settings' | 'stats' | 'album' | 'card' | 'fans'; // 5.0: fans; 3.0: card; // 2.0.1 PROGRESS: stats; 2.1: album

export interface ModalAction {
  label: string;
  kind?: 'primary' | 'ghost' | 'danger';
  icon?: string;
  /** Leaves the dialog open (e.g. sharing from the win screen). */
  keepOpen?: boolean;
  /** 3.0: one of a few small buttons side by side, the icon above its word. */
  tile?: boolean;
  run: () => void;
}

export interface ModalOptions {
  title: string;
  body?: string;
  stars?: number;
  /** 2.0 PLAY: small drawing shown above the title (trusted markup made in the code). */
  art?: string;
  /** 5.0: or one big sign of clay. */
  sign?: Sign;
  lines?: string[];
  /** 2.0: trusted markup shown under the text (missions panel). */
  html?: string;
  /** 2.1: extra class of the dialog box. */
  cls?: string;
  actions: ModalAction[];
  /** Called when the dialog is closed by the back button or a tap outside. */
  onDismiss?: () => void;
}

export interface Handlers {
  /** 5.0: a dialog comes (with so many stars), goes, one of its buttons is pressed: what one hears. */
  sound?(what: 'open' | 'shut' | 'tap', stars?: number): void;
  play(): void;
  openDaily(): void;
  showMonth(key: number): void;
  openLevels(): void;
  /** 5.0: the pages of what keeps the game long. */
  openLong(): void;
  /** 5.0: the difficulty of a game was chosen on its page. */
  pickStep(game: string, step: Step): void;
  /** 5.0: the same in a dialog of its own. */
  askStep(game: string): void;
  openTrophies(): void;
  openSettings(): void;
  openMissions(): void; // 2.0: journey
  openStats(): void; // 2.0.1 PROGRESS
  openRush(): void;
  openIsle(): void; // 5.0
  openKart(): void;
  openLittle(): void;
  uncover(): void;
  /** 5.0: free play, the arrow of gold, one heart, the tower, or the page with all of them. */
  openFans(page: string): void;
  /** 5.0: his toy on the home screen was touched. */
  hero(): void;
  openDuel(): void; // 5.0 // 2.0.1 DYNAMIC:
  openAlbum(): void; // 2.1
  openCards(): void; // 3.0
  home(): void;
  /** 3.0: the button at the top of a board. */
  pause(): void;
  /** 3.0: a picture that came by itself is left for later. */
  skip(): void;
  restart(): void;
  hint(): void;
  /** 4.0.1: the page of the style and the difficulty, from the home screen. */
  tune(): void;
  fit(): void;
  pickLevel(n: number): void;
  playDaily(): void;
  /** Plays a past daily challenge from the calendar (day index). */
  playPastDay(day: number): void;
  change(patch: Partial<Settings>): void;
  /** 4.0: the view or the style is changed on the home screen. */
  mode(patch: Partial<Settings>): void;
  /** 3.0: the switch for the sound around the head is on. */
  space(): boolean;
  howTo(): void;
  privacy(e: Event): void;
  /** Erase the number this phone has for the games over the net (online.ts). */
  forget(): void;
  /** 5.0: the question about the year of birth once more (a grown-up has asked for it). */
  age(): void;
  reset(): void;
  adChoices(): void;
  feedback(): void;
  rate(): void;
  /** 3.0.2: the version line of the settings was held: the report of the app, if this shell has one. */
  report?(): void;
}

const $ = <T extends HTMLElement>(root: ParentNode, sel: string): T => root.querySelector(sel) as T;

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** 2.1: how long the name of a new world stays. */
export const ARRIVE_MS = 1700;

/**
 * 5.0: words that are wider than their place get smaller letters (down to 10.5 px). A name of several words that would need smaller
 * ones takes two lines instead; a single long word goes down to 9.5 px. What is still too long ends in dots.
 */
export function fitWords(root: ParentNode, sel: string): void {
  root.querySelectorAll<HTMLElement>(sel).forEach((e) => {
    e.style.fontSize = '';
    e.classList.remove('two');
    if (!e.clientWidth) return;
    e.style.textOverflow = 'clip'; // (a third of a pixel too wide is no reason for three dots; whole pixels are seen below)
    const over = (): boolean => e.scrollWidth > e.clientWidth;
    const fit = (least: number): boolean => {
      if (!over()) return true;
      const now = parseFloat(getComputedStyle(e).fontSize);
      // letters do not shrink evenly: from the size that should do, a little smaller until it really does
      for (let px = Math.max(least, Math.floor((now * e.clientWidth * 10) / e.scrollWidth) / 10); px >= least - 0.01; px -= 0.2) {
        e.style.fontSize = `${px.toFixed(1)}px`;
        if (!over()) return true;
      }
      e.style.fontSize = '';
      return false;
    };
    if (fit(10.7)) return;
    if (/\S[\s\u00a0]\S|[\u3040-\u30ff\u4e00-\u9fff]{4}/.test(e.textContent ?? '')) e.classList.add('two');
    if (!fit(9)) e.style.fontSize = '9px';
  });
}

export class UI {
  readonly canvas: HTMLCanvasElement;
  /** 5.0: the plain home screen: here the board of the day is drawn (main.ts). */
  dayBoard: HTMLCanvasElement | null = null;
  private readonly root: HTMLElement;
  private readonly h: Handlers;
  private screen: Screen = 'home';
  private dismiss: (() => void) | null = null;
  private toastTimer = 0;
  /** 2.0: world whose levels are shown on the levels screen (null = the map). */
  world: number | null = null;
  private arriveTimer = 0;
  private pullT = 0;
  private noteTimer = 0;

  constructor(root: HTMLElement, handlers: Handlers) {
    this.root = root;
    this.h = handlers;
    root.innerHTML = `
<div id="backdrop" class="backdrop hidden"><img class="bd-pic" alt="" decoding="async"><i class="bd-veil"></i><canvas></canvas></div>
<canvas id="under" aria-hidden="true"></canvas>
<canvas id="clay" aria-hidden="true"></canvas>
<canvas id="board"></canvas>
<div id="arrive" class="arrive" aria-live="polite"></div>
<div id="wstars" class="wstars" aria-hidden="true"></div>
<header id="hud-top" class="hud hud-top hidden">
  <div class="hud-row">
    <button id="b-pause" class="ibtn">${ICON.pause}</button>
    <div class="hud-mid"><div class="hud-title"><span id="h-name"></span><span id="h-tag" class="tag"></span></div><div class="prog"><i id="h-prog"></i></div></div>
    <div id="h-hearts" class="hearts"></div>
  </div>
  <div id="h-note" class="hud-note" role="status"></div>
</header>
<div id="banner" class="banner hidden" role="status"></div>
<footer id="hud-bottom" class="hud hud-bottom hidden">
  <button id="b-restart" class="ibtn round">${ICON.restart}</button>
  <button id="b-undo" class="ibtn round hidden">${ICON.undo}<b></b></button>
  <button id="b-hint" class="hintbtn"><i id="b-hint-ic"></i><span id="b-hint-label"></span><b id="b-hint-n">0</b></button>
  <button id="b-fit" class="ibtn round ghosted">${ICON.fit}</button>
  <button id="b-skip" class="ibtn round ghosted">${ICON.skip}</button>
</footer>
<main id="scr-home" class="screen"></main>
<main id="scr-levels" class="screen solid hidden"></main>
<main id="scr-daily" class="screen solid hidden"></main>
<main id="scr-settings" class="screen solid hidden"></main>
<main id="scr-stats" class="screen solid hidden"></main>
<main id="scr-album" class="screen solid hidden"></main>
<main id="scr-fans" class="screen solid hidden"></main>
<main id="scr-card" class="screen card hidden"></main>
<div id="modal" class="modal hidden" role="dialog" aria-modal="true"><div class="sheet" id="sheet"></div></div>
<canvas id="snow" class="snow hidden"></canvas>
<div id="toast" class="toast hidden" role="status"></div>
<div id="veil" class="veil hidden"><div class="veil-box">${ICON.video}<p id="veil-text"></p><div class="veil-bar"><i id="veil-fill"></i></div></div></div>`;
    this.canvas = $<HTMLCanvasElement>(root, '#board');
    $(root, '#b-pause').addEventListener('click', () => this.h.pause());
    $(root, '#b-skip').addEventListener('click', () => this.h.skip());
    $(root, '#b-restart').addEventListener('click', () => this.h.restart());
    $(root, '#b-hint').addEventListener('click', () => this.h.hint());
    $(root, '#b-undo').addEventListener('click', () => this.onUndo());
    $(root, '#b-fit').addEventListener('click', () => this.h.fit());
    $(root, '#modal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget && this.dismiss) this.closeModal(true);
    });
  }

  // ---- screens ------------------------------------------------------------

  get current(): Screen {
    return this.screen;
  }

  show(screen: Screen): void {
    this.h.uncover(); // 5.0: what lies over the screens goes: a screen that is shown is seen
    const from = this.screen;
    this.screen = screen;
    for (const s of ['home', 'levels', 'daily', 'settings', 'stats', 'album', 'card', 'fans']) { // 2.0.1 PROGRESS: stats; 2.1: album
      const e = $(this.root, '#scr-' + s);
      e.classList.toggle('hidden', s !== screen);
      e.classList.remove('leave');
      if (from !== screen) e.classList.remove('enter');
    }
    if (from !== screen) this.pull(from, screen);
    if (screen !== 'home' && screen !== 'game') this.oneLine($(this.root, '#scr-' + screen));
    const game = screen === 'game';
    $(this.root, '#hud-top').classList.toggle('hidden', !game);
    $(this.root, '#hud-bottom').classList.toggle('hidden', !game);
    if (!game) this.banner(null);
    if (screen === 'home') this.placeLand(); // 3.0
  }

  /** 5.0: a pull of focus from one page to the next (css/zz9.css): both are there for a moment, only the new one can be touched. */
  private pull(from: Screen, to: Screen): void {
    window.clearTimeout(this.pullT);
    if (to !== 'game' && to !== 'card') $(this.root, '#scr-' + to).classList.add('enter');
    if (from !== 'game' && from !== 'card' && !calm()) $(this.root, '#scr-' + from).classList.add('leave');
    this.pullT = window.setTimeout(() => {
      this.root.querySelectorAll('.screen.leave').forEach((e) => e.classList.remove('leave'));
      this.pullT = window.setTimeout(() => this.root.querySelectorAll('.screen.enter').forEach((e) => e.classList.remove('enter')), 800);
    }, 200);
  }

  /** Heights of the two bars, so the board can be laid out between them. */
  insets(): { top: number; bottom: number; roomy: boolean; side?: number } {
    if (this.screen === 'game') {
      // 2.0.1 DYNAMIC: on a low landscape screen the buttons stand on the right side (css/next.css).
      const hb = $(this.root, '#hud-bottom');
      const side = hb.offsetHeight > this.root.clientHeight * 0.6;
      return {
        top: $(this.root, '#hud-top').offsetHeight,
        bottom: side ? 0 : hb.offsetHeight,
        side: side ? hb.offsetWidth : 0,
        roomy: true,
      };
    }
    if (this.screen === 'card') {
      // 3.0: the board of a musical card, between what stands above it and what stands below.
      const H = this.root.clientHeight;
      const top = this.root.querySelector('#scr-card [data-top]')?.getBoundingClientRect().bottom ?? 0;
      const low = this.root.querySelector('#scr-card [data-low]')?.getBoundingClientRect();
      const bottom = low ? H - low.top : 0;
      return { top, bottom, roomy: H - top - bottom > 112 };
    }
    return { top: 0, bottom: 0, roomy: false };
  }

  labels(): void {
    $(this.root, '#b-pause').setAttribute('aria-label', t('game.pause')); // 3.0
    $(this.root, '#b-skip').setAttribute('aria-label', t('pic.later'));
    $(this.root, '#b-restart').setAttribute('aria-label', t('game.restart'));
    $(this.root, '#b-fit').setAttribute('aria-label', t('game.fit'));
    $(this.root, '#b-hint-label').textContent = t('game.hint');
    $(this.root, '#b-hint-ic').innerHTML = sign('hint'); // 5.0: (in the metal of the style)
  }

  /** 2.1: the home screen lives in home-ui.ts; the buttons shown depend on the player's level. */
  renderHome(info: HomeInfo): void {
    const el = $(this.root, '#scr-home');
    el.querySelector('.h5')?.remove(); // 5.0: (the living toy beside it stays: home-toy.ts)
    el.insertAdjacentHTML('afterbegin', homeHtml(info));
    drawThumbs(el);
    const bind = (sel: string, run: () => void) => el.querySelector(sel)?.addEventListener('click', run);
    bind('#a-play', () => this.h.play());
    bind('#a-duel', () => this.h.openDuel()); // 5.0
    bind('#a-isle', () => this.h.openIsle());
    bind('#a-kart', () => this.h.openKart());
    bind('#a-little', () => this.h.openLittle());
    const hero = el.querySelector<HTMLElement>('#a-hero');
    hero?.addEventListener('click', () => {
      hero.classList.remove('hop');
      void hero.offsetWidth;
      hero.classList.add('hop');
      this.h.hero();
    });
    for (const page of ['free', 'gold', 'tower', 'clean', 'sets', 'shop', 'wind', 'thread']) bind('#a-' + page, () => this.h.openFans(page)); // 5.0
    bind('#a-fans', () => this.h.openFans('hub'));
    const day = el.querySelector<HTMLCanvasElement>('.h5-day .fan-mini');
    if (day) this.dayBoard = day;
    bind('#a-daily', () => this.h.openDaily());
    bind('#a-pictures', () => this.h.openAlbum());
    bind('#a-card', () => this.h.openCards()); // 3.0
    bind('#a-levels', () => this.h.openLevels());
    bind('#a-long', () => this.h.openLong());
    bind('#a-way', () => this.h.openLevels()); // 5.0
    bind('#a-trophies', () => this.h.openTrophies());
    bind('#a-settings', () => this.h.openSettings());
    bind('#a-stats', () => this.h.openStats());
    bind('#a-rush', () => this.h.openRush());
    bind('#a-missions', () => this.h.openMissions());
    el.querySelector('#a-mode')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('#a-tune')) return this.h.tune(); // 4.0.1
      const b = (e.target as HTMLElement).closest('[data-g]') as HTMLElement | null;
      if (!b || b.classList.contains('on')) return;
      if (b.dataset.g === 'hard') this.h.mode({ hard: Number(b.dataset.v) });
      else this.h.mode({ [b.dataset.g as string]: b.dataset.v } as Partial<Settings>);
    });
    this.placeLand();
  }

  /**
   * 5.0: the toy on the home screen needs its place, and nothing may lie below the edge of the screen. Where the phone is
   * low (or lies on its side, or has larger letters) the sheet gets lower step by step, `.fit1` to `.fit4` in
   * css/zz5.css, and only as far as this phone needs it: measured on the phone itself. Then long words get smaller letters.
   */
  private fitHome(): void {
    const home = this.root.querySelector('#scr-home .h5') as HTMLElement | null;
    const stage = home?.querySelector('.h5-stage') as HTMLElement | null;
    const sheet = home?.querySelector('.h5-sheet') as HTMLElement | null;
    if (!home || !stage || !sheet || !home.clientHeight) return;
    const steps = ['fit1', 'fit2', 'fit3', 'fit4'];
    // 5.0: where the last thing ends without its movement: what still slides in must not count as « too low »
    const end = (e: HTMLElement): number => Math.max(0, ...Array.from(e.children as HTMLCollectionOf<HTMLElement>, (c) => (getComputedStyle(c).position === 'absolute' ? 0 : c.offsetTop + c.offsetHeight)));
    home.classList.remove(...steps);
    for (const step of steps) {
      if (stage.clientHeight >= 138 && end(home) <= home.clientHeight + 1 && end(sheet) <= sheet.clientHeight + 1) break;
      home.classList.add(step);
    }
    fitWords(home, '.h5-tile > b, .h5-place > span:last-child, .h5-chip span, .h5-name b, .h5-event span, .h5-little b, .h5-pic b');
  }

  /** 3.0: the land of the world is a stage above the cards: its figure stands right on top of them (css/journey.css). */
  placeLand(): void {
    const cards = this.root.querySelector('#scr-home .h5-sheet') as HTMLElement | null;
    const H = this.root.clientHeight;
    if (!cards || !H || this.screen !== 'home') return;
    this.fitHome(); // 4.0: first as low as the phone needs it, then the land on top of it
    const y = cards.getBoundingClientRect().top - this.root.getBoundingClientRect().top;
    const s = this.backdropEl.style;
    s.setProperty('--cut', `${Math.round(y)}px`);
    // 5.0: its ground runs on behind the first things of the sheet and is lost in the haze there (css/zz9.css)
    s.setProperty('--ground', `${Math.round(H - y - (cards.closest('.pure') ? 14 : H * 0.085))}px`);
  }

  private header(title: string): string {
    return `<div class="bar"><button class="ibtn" data-back>${ICON.back}</button><h2>${esc(title)}</h2><span class="ibtn spacer"></span></div>`;
  }

  /** 5.0: the title of a page stays on one line, in smaller letters when it is long. */
  private oneLine(el: HTMLElement): void {
    const h = el.querySelector<HTMLElement>('.bar h2');
    if (!h || !h.clientWidth) return;
    h.style.cssText = 'white-space: nowrap';
    for (let px = parseFloat(getComputedStyle(h).fontSize); px > 19 && h.scrollWidth > h.clientWidth; ) h.style.fontSize = `${--px}px`;
    if (h.scrollWidth > h.clientWidth) h.style.cssText = 'font-size: 20px'; // (two lines)
  }

  private bindBack(el: HTMLElement): void {
    this.oneLine(el);
    const b = el.querySelector('[data-back]') as HTMLElement | null;
    if (b) {
      b.setAttribute('aria-label', t('common.back'));
      b.addEventListener('click', () => this.h.home());
    }
  }

  /** The world map (`world` null) or the level tiles of one world. */
  renderLevels(save: Save, world: number | null = null): void {
    const el = $(this.root, '#scr-levels');
    this.world = world;
    if (world === null) {
      // 5.0: the difficulty of the journey and the way to the master boards, always in sight above the map
      const door = !save.born || save.level >= FROM_ALL ? `<button type="button" class="lg-door">${sign('medal')}<b>${esc(t('long.name'))}</b></button>` : '';
      el.innerHTML = `${this.header(t('journey.map.title'))}<div class="lg-mapbar"><button type="button" class="lg-step">${stepBadge(stepOf(save, 'journey'))}</button>${door}</div><div class="scroll">${mapHtml(save)}</div>`;
      this.bindBack(el);
      $(el, '.lg-step').addEventListener('click', () => this.h.askStep('journey'));
      el.querySelector('.lg-door')?.addEventListener('click', () => this.h.openLong());
      $(el, '.wmap').addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest('[data-w]') as HTMLElement | null;
        if (b) this.renderLevels(save, Number(b.dataset.w));
      });
      layRoad($(el, '.wmap'), save); // 5.0
      const cur = el.querySelector('.wcard.cur') as HTMLElement | null;
      if (cur) cur.scrollIntoView({ block: 'center' });
      return;
    }
    // 5.0: the land itself stands behind the upper half of the page
    el.innerHTML = `<div class="w-sky" aria-hidden="true"><img src="${sceneryUrl(themeOf(world).id, save.settings.style === 'pure' ? 'dark' : save.settings.theme)}" alt="" decoding="async"></div>${this.header(worldName(world))}<div class="scroll">${worldHtml(save, world)}</div>`;
    const back = $(el, '[data-back]');
    back.setAttribute('aria-label', t('common.back'));
    back.addEventListener('click', () => this.renderLevels(save, null));
    $(el, '.tiles').addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-n]') as HTMLButtonElement | null;
      if (b && !b.disabled) this.h.pickLevel(Number(b.dataset.n));
    });
    const cur = el.querySelector('.tile.cur') as HTMLElement | null;
    if (cur) cur.scrollIntoView({ block: 'center' });
  }

  /** Back button inside the levels screen: from a world to the map. Returns false when already on the map. */
  levelsBack(save: Save): boolean {
    if (this.screen !== 'levels' || this.world === null) return false;
    this.renderLevels(save, null);
    return true;
  }

  renderDaily(info: {
    dateLabel: string;
    done: boolean;
    streak: number;
    best: number;
    total: number;
    step: Step;
    month: { key: number; here: number; label: string; firstWeekday: number; days: number; doneDays: number[]; today: number; firstIdx: number };
    year: { key: number; name: string; full: boolean; open: boolean; days: number[] }[];
    seals: number;
  }): void {
    const el = $(this.root, '#scr-daily');
    let cells = '';
    for (let i = 0; i < info.month.firstWeekday; i++) cells += '<i class="pad"></i>';
    for (let d = 1; d <= info.month.days; d++) {
      const cls = [info.month.doneDays.indexOf(d) >= 0 ? 'on' : '', d === info.month.today ? 'today' : ''].join(' ');
      cells +=
        info.month.key < info.month.here || d < info.month.today
          ? `<button class="${cls} past" data-day="${info.month.firstIdx + d - 1}">${d}</button>`
          : `<i class="${cls}">${d}</i>`;
    }
    el.innerHTML = `${this.header(t('daily.title'))}
<div class="scroll"><div class="daily">
  <div class="daily-card">
    <div class="daily-date">${daySign()}<span>${esc(info.dateLabel)}</span>${info.done ? `<i class="done">${ICON.check}</i>` : ''}</div>
    <button id="d-play" class="cta slim">${ICON.play}<span><b>${esc(info.done ? t('daily.replay') : t('daily.play'))}</b></span></button>
  </div>
  ${chooserHtml(info.step, aboutRules)}
  <div class="stats3">
    <div><b>${info.streak}</b><span>${esc(t('daily.streak'))}</span></div>
    <div><b>${info.best}</b><span>${esc(t('daily.best'))}</span></div>
    <div><b>${info.total}</b><span>${esc(t('daily.total'))}</span></div>
  </div>
  <div class="cal"><div class="cal-head"><button type="button" data-month="${info.month.key - 1}" aria-label="‹" ${info.year.length && info.month.key - 1 >= 2026 * 12 ? '' : 'disabled'}>‹</button><h3>${esc(info.month.label)}</h3><button type="button" data-month="${info.month.key + 1}" aria-label="›" ${info.month.key < info.month.here ? '' : 'disabled'}>›</button></div><div class="cal-grid" id="d-cal" data-base="${info.month.firstIdx}">${cells}</div>${
    info.month.today !== 1 ? `<p class="cal-note">${esc(t('daily.archive'))}</p>` : ''
  }</div>
  <div class="cal cal-year"><h3>${Math.floor(info.month.key / 12)}</h3><div class="cal-months">${info.year
    .map(
      (m) =>
        `<button type="button" data-month="${m.key}" class="${m.key === info.month.key ? 'on' : ''}${m.full ? ' full' : ''}" ${m.open ? '' : 'disabled'}><b>${esc(m.name)}${m.full ? ICON.star : ''}</b><span>${m.days.map((v) => `<i class="${v === 1 ? 'w' : v === 2 ? 'k' : ''}"></i>`).join('')}</span></button>`,
    )
    .join('')}</div><p class="cal-note">${esc(t('cal.about', { n: 3 }))}${info.seals ? ` · ${esc(t('cal.seals', { n: info.seals }))}` : ''}</p></div>
</div></div>`;
    this.bindBack(el);
    $(el, '#d-play').addEventListener('click', () => this.h.playDaily());
    bindChooser(el, (step) => this.h.pickStep('daily', step), aboutRules);
    el.querySelectorAll<HTMLElement>('[data-month]').forEach((b) => b.addEventListener('click', () => this.h.showMonth(Number(b.dataset.month))));
    $(el, '#d-cal').addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-day]') as HTMLElement | null;
      if (b) this.h.playPastDay(Number(b.dataset.day));
    });
  }

  renderSettings(s: Settings, version: string, privacyUrl: string, adChoices: boolean, stars = 0): void {
    const el = $(this.root, '#scr-settings');
    const toggle = (id: string, label: string, on: boolean) =>
      `<label class="rowi"><span>${esc(label)}</span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i class="sw"></i></label>`;
    const seg = (id: string, label: string, opts: [string, string][], val: string) =>
      `<div class="rowi"><span>${esc(label)}</span><div class="seg" id="${id}">${opts
        .map(([v, l]) => `<button data-v="${v}" class="${v === val ? 'on' : ''}">${esc(l)}</button>`)
        .join('')}</div></div>`;
    const head = (ic: Sign, key: string) => `<h3 class="set-h">${sign(ic)}${esc(t(key))}</h3>`; // 5.0
    const langs = [['auto', t('settings.language.auto')] as [string, string]].concat(
      Object.keys(LANGS).map((k) => [k, LANGS[k].name] as [string, string]),
    );
    const current = usablePalette(s.palette, stars).id;
    const pals = PALETTES.map((p) => {
      const open = isOpen(p, stars); // 2.0.1 PROGRESS: winter set
      const dots = p[s.theme].map((c) => `<i style="background:${c}"></i>`).join('');
      const name = p.winter ? t('social.palette.frost') : t('palette.' + p.id); // 2.0.1 PROGRESS
      const label = open ? name : p.winter ? `❄️ ${t('social.frost.locked')}` : `🔒 ${t('settings.palette.need', { n: p.need })}`;
      return `<button class="pal${p.winter ? ' winter' : ''}${p.id === current ? ' on' : ''}${open ? '' : ' locked'}" data-p="${p.id}" ${open ? '' : 'disabled'} aria-label="${esc(name)}"><span class="dots">${dots}</span><span class="pn">${esc(label)}</span></button>`;
    }).join('');
    el.innerHTML = `${this.header(t('settings.title'))}
<div class="scroll"><div class="settings">
  ${head('sound', 'set.sound')}<div class="group">
    ${toggle('s-sound', t('settings.sound'), s.sound)}
    ${toggle('s-music', t('settings.music'), s.music !== false)}
    <label class="rowi"><span>${esc(t('settings.melodies'))}<small class="hint">${esc(t('settings.melodies.hint'))}</small></span><input type="checkbox" id="s-melodies" ${s.melodies !== false ? 'checked' : ''}><i class="sw"></i></label>
    <label class="rowi"><span>${esc(t('settings.space'))}<small class="hint">${esc(t('settings.space.hint'))}</small></span><input type="checkbox" id="s-space" ${this.h.space() ? 'checked' : ''}><i class="sw"></i></label>
    ${toggle('s-haptics', t('settings.haptics'), s.haptics)}
  </div>
  ${head('board', 'set.play')}<div class="group">
    ${seg('s-hard', t('hard.pick'), [['0', t('hard.0')], ['1', t('hard.1')], ['2', t('hard.2')], ['3', t('hard.3')]], String(s.hard === 0 || s.hard === 2 || s.hard === 3 ? s.hard : 1))}
    ${toggle('s-zen', t('settings.zen'), s.zen)}
    ${toggle('s-guide', t('set.guide'), s.guide !== false)}
    <label class="rowi"><span>${esc(t('journey.settings.special'))}<small class="hint">${esc(t('journey.settings.special.hint'))}</small></span><input type="checkbox" id="s-special" ${s.special !== false ? 'checked' : ''}><i class="sw"></i></label>
    ${toggle('s-effects', t('journey.settings.effects'), s.effects !== false)}
    ${toggle('s-praise', t('journey.settings.praise'), s.praise !== false)}
  </div>
  ${head('hanger', 'set.look')}<div class="group">
    ${seg('s-style', t('mode.style'), [['pure', t('mode.pure')], ['family', t('mode.family')]], s.style ?? 'family')}
    ${seg('s-view', t('mode.view'), [['2d', t('mode.2d')], ['3d', t('mode.3d')]], s.view ?? '2d')}
    ${seg('s-theme', t('settings.theme'), [['clock', t('settings.theme.clock')], ['light', t('settings.theme.light')], ['dark', t('settings.theme.dark')]], s.clock ? 'clock' : s.theme)}
    ${seg('s-colors', t('settings.colors'), [['dir', t('settings.colors.dir')], ['mono', t('settings.colors.mono')]], s.colors)}
    <div class="rowi col"><span>${esc(t('settings.palette'))} <b class="star-total">★ ${stars}</b></span><div class="pals" id="s-pal">${pals}</div></div>
    <label class="rowi"><span>${esc(t('settings.language'))}</span><select id="s-lang">${langs
      .map(([v, l]) => `<option value="${v}" ${v === s.lang ? 'selected' : ''}>${esc(l)}</option>`)
      .join('')}</select></label>
  </div>
  ${head('two', 'set.more')}<div class="group">
    <button class="rowi link" id="s-feedback"><span>${esc(t('settings.feedback'))}</span></button>
    <button class="rowi link" id="s-rate"><span>${esc(t('settings.rate'))}</span></button>
  </div>
  <div class="group">
    <button class="rowi link" id="s-howto"><span>${esc(t('settings.howto'))}</span></button>
    ${privacyUrl ? `<a class="rowi link" id="s-privacy" href="${esc(privacyUrl)}" target="_blank" rel="noopener"><span>${esc(t('settings.privacy'))}</span></a>` : ''}
    ${numbered() ? `<button class="rowi link" id="s-forget"><span>${esc(t('kn.forget'))}</span></button>` : ''}
    ${adChoices ? `<button class="rowi link" id="s-adchoices"><span>${esc(t('settings.adchoices'))}</span></button>` : ''}
    <button class="rowi link" id="s-age"><span>${esc(t('age.row'))}<small class="hint">${esc(t('little.hold'))}</small></span></button>
    <button class="rowi link danger" id="s-reset"><span>${esc(t('settings.reset'))}</span></button>
  </div>
  <div class="group credits"><div class="rowi" id="s-credits"><span>${esc(t('pic.credits'))}<small class="hint">${esc(t('pic.credits.text'))}<br>Nunito, Manrope: SIL Open Font License 1.1</small></span></div></div>
  <p class="ver">${BRAND} · ${esc(t('settings.version', { v: version }))}</p>
</div></div>`;
    this.bindBack(el);
    { // 3.0.2: a finger held on the version line sends the report (nobody finds it by chance)
      const ver = $(el, '.ver');
      let hold = 0;
      const off = () => window.clearTimeout(hold);
      ver.addEventListener('pointerdown', () => {
        off();
        hold = window.setTimeout(() => this.h.report?.(), 1200);
      });
      for (const e of ['pointerup', 'pointercancel', 'pointerleave']) ver.addEventListener(e, off);
      ver.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    $<HTMLInputElement>(el, '#s-sound').addEventListener('change', (e) =>
      this.h.change({ sound: (e.target as HTMLInputElement).checked }),
    );
    $<HTMLInputElement>(el, '#s-guide').addEventListener('change', (e) => this.h.change({ guide: (e.target as HTMLInputElement).checked }));
    $<HTMLInputElement>(el, '#s-zen').addEventListener('change', (e) =>
      this.h.change({ zen: (e.target as HTMLInputElement).checked }),
    );
    for (const k of ['music', 'melodies', 'space', 'special', 'effects', 'praise'] as const) { // 2.0.1 DYNAMIC: music; 3.0: melodies
      $<HTMLInputElement>(el, '#s-' + k).addEventListener('change', (e) =>
        this.h.change({ [k]: (e.target as HTMLInputElement).checked } as Partial<Settings>),
      );
    }
    $<HTMLInputElement>(el, '#s-haptics').addEventListener('change', (e) =>
      this.h.change({ haptics: (e.target as HTMLInputElement).checked }),
    );
    const segBind = (id: string, key: 'colors' | 'style' | 'view') =>
      $(el, id).addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest('[data-v]') as HTMLElement | null;
        if (b) this.h.change({ [key]: b.dataset.v } as Partial<Settings>);
      });
    $(el, '#s-theme').addEventListener('click', (e) => {
      const v = ((e.target as HTMLElement).closest('[data-v]') as HTMLElement | null)?.dataset.v;
      if (v === 'clock') this.h.change({ clock: true });
      else if (v === 'dark' || v === 'light') this.h.change({ clock: false, theme: v });
    });
    { // 5.0: the year of birth again: a grown-up holds the row for three seconds
      const row = $(el, '#s-age');
      let hold = 0;
      const off = (): void => {
        window.clearTimeout(hold);
        row.classList.remove('held');
      };
      row.addEventListener('pointerdown', () => {
        off();
        row.classList.add('held');
        hold = window.setTimeout(() => {
          off();
          this.h.age();
        }, 3000);
      });
      for (const e of ['pointerup', 'pointercancel', 'pointerleave']) row.addEventListener(e, off);
      row.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    segBind('#s-colors', 'colors');
    segBind('#s-style', 'style'); // 4.0
    segBind('#s-view', 'view');
    $(el, '#s-hard').addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-v]') as HTMLElement | null;
      if (b) this.h.change({ hard: Number(b.dataset.v) });
    });
    $(el, '#s-pal').addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-p]') as HTMLButtonElement | null;
      if (b && !b.disabled) this.h.change({ palette: b.dataset.p as string });
    });
    $<HTMLSelectElement>(el, '#s-lang').addEventListener('change', (e) =>
      this.h.change({ lang: (e.target as HTMLSelectElement).value }),
    );
    $(el, '#s-howto').addEventListener('click', () => this.h.howTo());
    $(el, '#s-feedback').addEventListener('click', () => this.h.feedback());
    $(el, '#s-rate').addEventListener('click', () => this.h.rate());
    const pr = el.querySelector('#s-privacy');
    if (pr) pr.addEventListener('click', (e) => this.h.privacy(e));
    el.querySelector('#s-forget')?.addEventListener('click', () => this.h.forget());
    const ac = el.querySelector('#s-adchoices');
    if (ac) ac.addEventListener('click', () => this.h.adChoices());
    $(el, '#s-reset').addEventListener('click', () => this.h.reset());
  }

  /** 2.0.1 PROGRESS: a simple page under a header with a back button (statistics; 2.1: the album). `html` is trusted markup. */
  renderPage(screen: 'stats' | 'album' | 'fans', title: string, html: string): HTMLElement {
    const el = $(this.root, '#scr-' + screen);
    el.innerHTML = `${this.header(title)}<div class="scroll">${html}</div>`;
    this.bindBack(el);
    return el;
  }

  // ---- game bars ----------------------------------------------------------

  /** `brand`: 4.0.2: the very first board of a new player: the logo of the game stands in the place of its name. */
  setHud(name: string, difficulty: Difficulty | null, brand = false): void {
    $(this.root, '#h-name').textContent = name;
    ($(this.root, '#h-name').parentElement as HTMLElement).classList.toggle('brand', brand);
    // ... and nothing but the lesson: no lamp, no restart, no line of notes yet (two reviewers: « the hint supply and
    // the musical decoration compete with the lesson »)
    this.root.classList.toggle('lesson', brand);
    const tag = $(this.root, '#h-tag');
    if (difficulty && difficulty !== 'normal' && difficulty !== 'easy') {
      // 4.0.1: flames, not the words « hard » and « expert »: those words now belong to the difficulty the player
      // chooses, and a level marked EXPERT under the choice « medium » looked like a choice that was ignored.
      tag.innerHTML = sign('flame').repeat(difficulty === 'expert' ? 2 : 1);
      tag.className = 'tag flames ' + difficulty;
      tag.setAttribute('aria-label', t('diff.' + difficulty));
      tag.setAttribute('role', 'img');
    } else {
      tag.textContent = '';
      tag.className = 'tag none';
      tag.removeAttribute('aria-label');
      tag.removeAttribute('role');
    }
    this.fitName();
    requestAnimationFrame(() => this.fitName()); // (where the bar comes on the page only now)
  }

  /** 5.0: a long name gets smaller letters, or two lines. */
  fitName(): void {
    fitWords(this.root, '#h-name');
  }

  /** 5.0: free play, the tower and their like: the name in the bar, and beside it what counts there. */
  setTag(name: string, text: string, cls: string): void {
    const n = $(this.root, '#h-name');
    const tag = $(this.root, '#h-tag');
    const fresh = n.textContent !== name || (tag.textContent ?? '').length !== text.length;
    if (n.textContent !== name) n.textContent = name;
    if (tag.textContent !== text) tag.textContent = text;
    const c = text ? 'tag ' + cls : 'tag none';
    if (tag.className !== c && tag.className !== c + ' hit') tag.className = c;
    if (fresh) this.fitName();
  }

  shakeTag(): void {
    const tag = $(this.root, '#h-tag');
    tag.classList.remove('hit');
    void tag.offsetWidth;
    tag.classList.add('hit');
  }

  /** 3.0: Zen: no hearts are lost. */
  endless = false;

  /** `most` (5.0): so many are shown. */
  setHearts(n: number, lost = false, most = 3): void {
    const el = $(this.root, '#h-hearts');
    el.innerHTML = this.endless ? `<i class="on">${sign('heart')}</i><b class="endless">∞</b>` : Array.from({ length: most }, (_, i) => i).map((i) => `<i class="${i < n ? 'on' : 'off'}">${sign('heart')}</i>`).join('');
    el.setAttribute('aria-label', String(n));
    if (lost) {
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
    }
  }

  /** 3.0: nothing has happened on this board yet: there is nothing to start again. */
  setFresh(on: boolean): void {
    $(this.root, '#b-restart').classList.toggle('fresh', on);
  }

  setProgress(frac: number): void {
    $(this.root, '#h-prog').style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
  }

  /** 5.0: nothing has happened for a while: the hint button lights up. */
  callHint(on: boolean): void {
    $(this.root, '#b-hint').classList.toggle('call', on);
  }

  setHintCount(n: number): void {
    const b = $(this.root, '#b-hint-n');
    b.textContent = String(n);
    b.classList.toggle('zero', n <= 0);
  }

  /** 5.0: taking the last arrow back (the gold riddles): null = no such button, else how often it still works. */
  setUndo(left: number | null, on = false, look?: { turn: number; color: string; label: string; call: boolean }): void {
    const b = $<HTMLButtonElement>(this.root, '#b-undo');
    b.classList.toggle('hidden', left === null);
    $(this.root, '#hud-bottom').classList.toggle('has-undo', left !== null); // 3.17: the bar makes room (css/fans.css)
    b.classList.toggle('call', !!look?.call);
    b.disabled = !on || left === 0;
    b.setAttribute('aria-label', look ? look.label : t('fan.undo'));
    const svg = b.querySelector('svg') as SVGElement;
    const want = look ? ICON.jump : ICON.undo;
    if (b.dataset.icon !== (look ? 'wind' : 'undo')) {
      b.dataset.icon = look ? 'wind' : 'undo';
      svg.outerHTML = want;
    }
    const now = b.querySelector('svg') as SVGElement;
    now.style.transform = look ? `rotate(${look.turn * 90}deg) scale(1.35)` : '';
    now.style.color = look ? look.color : '';
    (b.querySelector('b') as HTMLElement).textContent = left !== null && left < 99 ? String(left) : '';
  }

  onUndo: () => void = () => {};

  setFit(visible: boolean): void {
    $(this.root, '#b-fit').classList.toggle('ghosted', !visible);
  }

  /** 3.0: the button that leaves this picture for later (until its first arrow is out). */
  setSkip(visible: boolean): void {
    $(this.root, '#b-skip').classList.toggle('ghosted', !visible);
  }

  /** 2.0: short note in the bar above the board (combo, mission done). Never over the board. */
  note(text: string | null, ms = 1500, kind = ''): void {
    const el = $(this.root, '#h-note');
    window.clearTimeout(this.noteTimer);
    // 4.0.2: while a line stands under the bar, a tip takes its place below it (« Flammes : niveau corsé ! » was
    // half covered by the tip about the zoom on a small phone)
    this.root.classList.toggle('noted', !!text);
    if (!text) {
      el.textContent = '';
      el.className = 'hud-note';
      return;
    }
    el.textContent = text;
    el.className = 'hud-note on ' + kind;
    // (second round) never cut off (« Une nouvelle image cachée t'att… » on a narrow phone): a long one is written smaller
    el.style.fontSize = '';
    let px = parseFloat(getComputedStyle(el).fontSize) || 15;
    while (px > 11 && el.scrollWidth > el.clientWidth + 1) el.style.fontSize = (px -= 0.5) + 'px';
    void el.offsetWidth;
    el.classList.add('pop');
    this.noteTimer = window.setTimeout(() => this.note(null), ms);
  }

  /** 2.1: a new world: its name over its landscape, before the board comes in. Goes away by itself; a touch goes through. */
  arrive(line: string, name: string, emoji: string, film = 0): void {
    const box = $(this.root, '#arrive');
    window.clearTimeout(this.arriveTimer);
    box.innerHTML = '<span class="ar-emoji"></span><small></small><b></b>';
    if (emoji[0] === '<') box.children[0].innerHTML = emoji; // portals: the little picture of the world
    else (box.children[0] as HTMLElement).textContent = emoji;
    (box.children[1] as HTMLElement).textContent = line;
    (box.children[2] as HTMLElement).textContent = name;
    box.className = film ? 'arrive on over-film' : 'arrive on';
    this.arriveTimer = window.setTimeout(() => this.arrived(), film || ARRIVE_MS);
  }

  /** Takes the name of the world away. */
  arrived(): void {
    window.clearTimeout(this.arriveTimer);
    $(this.root, '#arrive').className = 'arrive';
  }

  get homeEl(): HTMLElement {
    return $(this.root, '#scr-home');
  }

  get backdropEl(): HTMLElement {
    return $(this.root, '#backdrop');
  }

  get snowEl(): HTMLCanvasElement {
    return $(this.root, '#snow');
  }

  banner(text: string | null): void {
    const el = $(this.root, '#banner');
    if (!text) {
      el.classList.add('hidden');
      return;
    }
    el.textContent = text;
    el.classList.remove('hidden');
  }

  /** 2.0.1 NATIVE: "Daily reminder" switch (Android only), last row of the first Settings group. */
  reminderRow(label: string, hint: string, on: boolean, change: (on: boolean) => void): void {
    const group = this.root.querySelector('#scr-settings .settings .group');
    if (!group) return;
    let input = group.querySelector<HTMLInputElement>('#s-reminder');
    if (!input) {
      const row = document.createElement('label');
      row.className = 'rowi';
      row.innerHTML = `<span>${esc(label)}<small class="hint">${esc(hint)}</small></span><input type="checkbox" id="s-reminder"><i class="sw"></i>`;
      group.appendChild(row);
      input = $<HTMLInputElement>(row, '#s-reminder');
      input.addEventListener('change', (e) => change((e.target as HTMLInputElement).checked));
    }
    input.checked = on;
  }

  // ---- dialogs ------------------------------------------------------------

  get modalOpen(): boolean {
    return !$(this.root, '#modal').classList.contains('hidden');
  }

  modal(o: ModalOptions): void {
    const sheet = $(this.root, '#sheet');
    sheet.className = o.cls ? 'sheet ' + o.cls : 'sheet'; // 2.1
    const stars =
      o.stars !== undefined
        ? `<div class="stars">${[1, 2, 3]
            .map((k) => `<i class="${k <= (o.stars as number) ? 'on' : ''}" style="animation-delay:${k * 110}ms">${sign('star')}</i>`)
            .join('')}</div>`
        : '';
    const mark = o.sign ? `<div class="dl-sign">${sign(o.sign)}</div>` : '';
    sheet.innerHTML = `${stars}${mark}${o.art ?? ''}<h2>${esc(o.title)}</h2>${o.body ? `<p>${esc(o.body)}</p>` : ''}${
      o.html ?? ''}${
      o.lines && o.lines.length ? `<ul class="lines">${o.lines.map((l) => `<li${/^(🏆|🎨|🖼|🎁)/u.test(l) ? ' class="gain"' : ''}>${esc(l)}</li>`).join('')}</ul>` : ''
    }<div class="actions${o.actions.some((a) => a.tile) ? ' has-tiles' : ''}">${o.actions
      .map(
        (a, i) =>
          `<button data-i="${i}" class="mbtn ${a.kind ?? 'ghost'}${a.tile ? ' tile' : ''}">${a.icon ?? ''}<span>${esc(a.label)}</span></button>`,
      )
      .join('')}</div>`;
    sheet.querySelectorAll('[data-i]').forEach((b) =>
      b.addEventListener('click', () => {
        const a = o.actions[Number((b as HTMLElement).dataset.i)];
        this.h.sound?.('tap'); // 5.0
        if (!a.keepOpen) this.closeModal(false);
        a.run();
      }),
    );
    this.dismiss = o.onDismiss ?? null;
    this.h.sound?.('open', o.stars ?? 0); // 5.0
    $(this.root, '#modal').classList.remove('hidden');
    fitWords(sheet, '.actions .tile span');
    this.fitSheet();
  }

  /** 5.0: a dialog that is higher than the screen: everything gets smaller first; if that is not enough, its buttons stay in view. */
  fitSheet(): void {
    const sheet = $(this.root, '#sheet');
    sheet.classList.remove('low');
    // (its last line, the buttons: rays and shines may hang over the edge)
    const last = sheet.querySelector('.actions') ?? sheet.lastElementChild;
    const prop = sheet.querySelector('.dl-sign'); // (it stands on the upper edge)
    const over = (): boolean => {
      if (!last) return false;
      if (prop && prop.getBoundingClientRect().top < 4) return true;
      const r = sheet.getBoundingClientRect();
      const k = r.height / (sheet.offsetHeight || 1); // (it grows while it comes in)
      return last.getBoundingClientRect().bottom + parseFloat(getComputedStyle(sheet).paddingBottom) * k > r.bottom + 2;
    };
    if (!over()) return;
    sheet.classList.add('low');
    if (over()) sheet.classList.add('long');
  }

  /** 2.1: the dialog box (pictures are drawn in it once it is open). */
  get sheetEl(): HTMLElement {
    return $(this.root, '#sheet');
  }

  /** Closes the dialog. `byUser` means back button or a tap outside. */
  closeModal(byUser: boolean): boolean {
    if (!this.modalOpen) return false;
    if (byUser && !this.dismiss) return true; // this dialog needs an answer
    const d = this.dismiss;
    this.dismiss = null;
    $(this.root, '#modal').classList.add('hidden');
    if (byUser) this.h.sound?.('shut'); // 5.0
    if (byUser && d) d();
    return true;
  }

  /** 2.1: `ms` leaves more time to read what appears while the game is still opening. */
  toast(text: string, ms = 1900): void {
    const el = $(this.root, '#toast');
    el.textContent = text;
    el.classList.remove('hidden');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.add('hidden'), ms);
  }

  /** Short full-screen notice used by the web demo where an ad would play. */
  veil(text: string, ms: number): Promise<void> {
    const el = $(this.root, '#veil');
    $(el, '#veil-text').textContent = text;
    const fill = $(el, '#veil-fill');
    fill.style.transition = 'none';
    fill.style.width = '0%';
    el.classList.remove('hidden');
    void fill.offsetWidth;
    fill.style.transition = `width ${ms}ms linear`;
    fill.style.width = '100%';
    return new Promise((resolve) =>
      window.setTimeout(() => {
        el.classList.add('hidden');
        resolve();
      }, ms),
    );
  }
}
