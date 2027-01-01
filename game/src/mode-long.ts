// 5.0: the pages of what keeps the game long (rules and boards: long.ts): the master journey, the week, the endless road,
// and what one has collected there. The board itself is the one of the whole game (main.ts).

import { aboutSized as about, bindChooser, chooserHtml, setStep, stepOf } from './difficulty';
import type { Step } from './difficulty';
import { t } from './i18n';
import { ICON } from './icons';
import {
  MASTER_WORLDS, MILES, OPEN_NEXT, PER_WEEK, PER_WORLD, SEASON_WEEKS, WEEK0,
  endlessLevel, laurel, laurels, masterLevel, masterStars, milesWon, seasonOf, seasonsWon, weekBadge, weekBadges, weekLevel, weekOfDay, weekStars, winMaster, winWeek, worldDone, worldOpen, worldStars,
} from './long';
import type { Sfx } from './audio';
import type { Native } from './native';
import { GOALS, STAMPS, doneIn, roundOf, stamps, stampsOf, tourTick, value } from './goals';
import type { Goal } from './goals';
import { sign } from './signs';
import type { Sign } from './signs';
import type { Store } from './store';
import type { Level } from './types';
import type { UI } from './ui';
import type { BoardView } from './view';
import { worldName } from './journey-ui';
import { themeOf } from './worlds';

export interface LongRun {
  kind: 'master' | 'week' | 'road';
  step: Step;
  /** World (master) or week (week). */
  at: number;
  /** Which board (from 0). */
  i: number;
  key: string;
  title: string;
  /** Number of the world whose land lies behind it. */
  land: number;
}

export interface LongPlay {
  long?: LongRun;
  mistakes: number;
  total: number;
  start: number;
  /** 3.17: it took a step back: two stars at most. */
  backs?: number;
}

export interface LongHost {
  store: Store;
  ui: UI;
  view: BoardView;
  sfx: Sfx;
  native: Native;
  begin(run: LongRun, level: Level): void;
  current(): LongPlay | null;
  /** A page of these is on the screen: the land behind it, no board. */
  page(): void;
  home(): void;
  /** Where an ad may come. */
  pause(): Promise<void>;
  click(run: () => void): void;
  today(): number;
}

export type LongPage = 'hub' | 'master' | 'world' | 'week' | 'road' | 'tour';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
const grouped = (n: number): string => n.toLocaleString(document.documentElement.lang || undefined);
const stars3 = (k: number): string => `<span class="st">${[1, 2, 3].map((q) => `<i class="${q <= k ? 'on' : ''}">${ICON.star}</i>`).join('')}</span>`;
/** The Monday of a week, as the player writes dates. */
const weekDate = (week: number): string =>
  new Date(Date.UTC(2026, 0, 1) + (WEEK0 + week * 7) * 86400000).toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The land of a world behind its number (the plain style has no pictures). */
const landPic = (w: number): string => {
  const { style, theme } = document.documentElement.dataset;
  return style === 'pure' ? '' : ` style="background-image:url(assets/worlds/t/${themeOf(w).id}${theme === 'light' ? '-day' : ''}.webp)"`;
};

export class LongMode {
  private page: LongPage = 'hub';
  private world = 1;
  private week = 0;

  constructor(private readonly h: LongHost) {}

  private get save() {
    return this.h.store.data.long;
  }

  private get step(): Step {
    return stepOf(this.h.store.data, 'master');
  }

  open(page: LongPage = 'hub'): void {
    this.page = page;
    if (tourTick(this.h.store.data, weekOfDay(this.h.today()))) this.h.store.save();
    if (page === 'week') this.week = weekOfDay(this.h.today());
    this.draw();
    this.h.page();
  }

  back(): void {
    if (this.page === 'world') return this.open('master');
    if (this.page !== 'hub') return this.open('hub');
    this.h.home();
  }

  private draw(): void {
    const title = this.page === 'world' ? worldName(this.world) : t(this.page === 'hub' ? 'long.name' : 'long.' + this.page);
    const body = this.page === 'hub' ? this.hub() : this.page === 'master' ? this.master() : this.page === 'world' ? this.tiles() : this.page === 'week' ? this.weekPage() : this.page === 'tour' ? this.tour() : this.road();
    this.h.ui.show('fans');
    const scr = document.getElementById('scr-fans') as HTMLElement;
    scr.dataset.page = 'long';
    const el = this.h.ui.renderPage('fans', title, `<div class="lg lg-p-${this.page}">${body}</div>`);
    const b = el.querySelector('[data-back]') as HTMLElement;
    const own = b.cloneNode(true); // (the button of the other pages goes home)
    b.replaceWith(own);
    own.addEventListener('click', () => this.h.click(() => this.back()));
    bindChooser(el, (step) => {
      setStep(this.h.store.data, 'master', step);
      this.h.store.save();
      this.h.sfx.click();
      this.draw();
    }, about);
    el.querySelectorAll<HTMLElement>('[data-go]').forEach((c) => c.addEventListener('click', () => this.h.click(() => this.go(c.dataset.go as string, Number(c.dataset.n ?? 0)))));
    const cur = el.querySelector<HTMLElement>('.cur');
    if (cur && this.page !== 'hub') cur.scrollIntoView({ block: 'center' });
  }

  private go(what: string, n: number): void {
    if (what === 'master' || what === 'week' || what === 'road' || what === 'tour') return this.open(what);
    if (what === 'world') {
      this.world = n;
      return this.open('world');
    }
    if (what === 'at') {
      this.week = n;
      return this.draw();
    }
    if (what === 'board') return this.play('master', this.world, n);
    if (what === 'seven') return this.play('week', this.week, n);
    if (what === 'on') return this.play('road', 0, this.save.road[String(this.step)] ?? 0);
  }

  private bar(n: number, of: number): string {
    return `<span class="lg-bar"><i style="width:${Math.min(100, (100 * n) / Math.max(1, of))}%"></i></span>`;
  }

  private card(go: string, icon: Sign, name: string, sub: string, mark: string): string {
    return `<button type="button" class="lg-card" data-go="${go}">${sign(icon)}<span><b>${esc(name)}</b><small>${esc(sub)}</small></span><em>${mark}</em></button>`;
  }

  private hub(): string {
    const S = this.save;
    const week = weekOfDay(this.h.today());
    const step = this.step;
    let now = 0;
    for (let i = 0; i < PER_WEEK; i++) if (weekStars(S, week, i, step)) now++;
    let boards = 0;
    for (let w = 1; w <= MASTER_WORLDS; w++) boards += worldDone(S, w, step);
    const got = (icon: Sign, n: string, name: string): string => `<div>${sign(icon)}<b dir="ltr">${n}</b><span>${esc(name)}</span></div>`;
    return (
      this.card('master', 'medal', t('long.master'), t('long.master.sub'), `${boards}/${MASTER_WORLDS * PER_WORLD}`) +
      this.card('week', 'daily', t('long.week'), t('long.week.sub'), `${now}/${PER_WEEK}`) +
      this.card('road', 'arrow', t('long.road'), t('long.road.sub'), grouped(S.arrows)) +
      this.card('tour', 'chest', t('long.tour'), t('long.tour.sub'), `${stamps(this.h.store.data)}/${STAMPS}`) +
      `<div class="lg-got">${got('trophy', `${laurels(S)}/${MASTER_WORLDS * 4}`, t('long.laurels'))}${got('shield', `${weekBadges(S).length}`, t('long.badges'))}${got('cup', `${seasonsWon(S).length}`, t('long.seasons'))}${got('flag', `${milesWon(S)}/${MILES.length}`, t('long.goals'))}</div>`
    );
  }

  private master(): string {
    const S = this.save;
    const step = this.step;
    let rows = '';
    let cur = true;
    for (let w = 1; w <= MASTER_WORLDS; w++) {
      const open = worldOpen(S, w);
      const n = worldDone(S, w, step);
      const l = laurel(S, w, step);
      const here = open && cur && n < PER_WORLD;
      if (here) cur = false;
      rows += `<button type="button" class="lg-world${here ? ' cur' : ''}${open ? '' : ' shut'}" data-go="world" data-n="${w}" ${open ? '' : 'disabled'}><b class="lg-num"${landPic(w)}>${w}</b><span><b>${esc(worldName(w))}</b>${
        open ? this.bar(n, PER_WORLD) : `<small>${esc(t('long.locked', { n: OPEN_NEXT }))}</small>`
      }</span><em>${l ? `<i class="lg-laurel l${l}">${sign('trophy')}</i>` : open ? `${worldStars(S, w, step)}/${PER_WORLD * 3}` : sign('lock')}</em></button>`;
    }
    return chooserHtml(step, about) + rows;
  }

  private tiles(): string {
    const step = this.step;
    let out = '';
    let cur = true;
    for (let i = 0; i < PER_WORLD; i++) {
      const k = masterStars(this.save, this.world, i, step);
      const here = !k && cur;
      if (here) cur = false;
      out += `<button type="button" class="tile${here ? ' cur' : ''}${k ? ' won' : ''}" data-go="board" data-n="${i}"><b>${i + 1}</b>${stars3(k)}</button>`;
    }
    return chooserHtml(step, about) + `<div class="tiles lg-tiles">${out}</div>`;
  }

  private weekPage(): string {
    const S = this.save;
    const step = this.step;
    const now = weekOfDay(this.h.today());
    let out = '';
    let cur = true;
    for (let i = 0; i < PER_WEEK; i++) {
      const k = weekStars(S, this.week, i, step);
      const here = !k && cur;
      if (here) cur = false;
      out += `<button type="button" class="tile${here ? ' cur' : ''}${k ? ' won' : ''}" data-go="seven" data-n="${i}"><b>${i + 1}</b>${stars3(k)}</button>`;
    }
    const season = seasonOf(this.week);
    const inSeason = weekBadges(S).filter((w) => seasonOf(w) === season).length;
    // the weeks gone by stay open: nothing is ever lost
    let past = '';
    for (let w = now; w >= Math.max(0, now - 51); w--) {
      const badge = weekBadge(S, w);
      past += `<button type="button" class="lg-wk${w === this.week ? ' on' : ''}" data-go="at" data-n="${w}"><span>${esc(weekDate(w))}</span>${badge >= 0 ? `<i class="df-${badge}">${sign('shield')}</i>` : '<i></i>'}</button>`;
    }
    return (
      `<p class="lg-head">${esc(t('long.week.of', { d: weekDate(this.week) }))}</p>` +
      chooserHtml(step, about) +
      `<div class="tiles lg-tiles lg-seven">${out}</div>` +
      `<div class="lg-season">${sign('cup')}<span><b>${esc(t('long.season', { n: SEASON_WEEKS }))}</b>${this.bar(inSeason, SEASON_WEEKS)}</span><em dir="ltr">${inSeason}/${SEASON_WEEKS}</em></div>` +
      (now > 0 ? `<div class="lg-past">${past}</div>` : '')
    );
  }

  private road(): string {
    const S = this.save;
    const step = this.step;
    const next = MILES.find((m) => S.arrows < m);
    const before = [...MILES].reverse().find((m) => S.arrows >= m) ?? 0;
    const at = (S.road[String(step)] ?? 0) + 1;
    return (
      chooserHtml(step, about) +
      `<button type="button" class="cta slim lg-play" data-go="on">${ICON.play}<span><b>${esc(t('home.play'))}</b><small>${esc(t('long.board', { n: at }))}</small></span></button>` +
      `<p class="lg-head">${esc(t('long.freed', { n: grouped(S.arrows) }))}</p>` +
      (next ? this.bar(S.arrows - before, next - before) + `<p class="lg-next">${esc(t('long.next', { n: grouped(next) }))}</p>` : '') +
      `<div class="lg-miles">${MILES.map((m) => `<span class="${S.arrows >= m ? 'on' : ''}">${sign('medal')}<b>${grouped(m)}</b></span>`).join('')}</div>`
    );
  }

  /** The grand tour: the round of the week, then every game with its stamps. */
  private tour(): string {
    const s = this.h.store.data;
    const row = (g: Goal, n: number, of: number, extra: string): string =>
      `<div class="lg-goal">${sign(g.sign)}<span><b>${esc(t(g.name))}</b>${this.bar(n, of)}${extra}</span><em dir="ltr">${grouped(n)}/${grouped(of)}</em></div>`;
    const round = roundOf(s.tour.week).map((g) => row(g, doneIn(s, g), g.round, '')).join('');
    const all = GOALS.map((g) => {
      const n = value(s, g);
      const got = stampsOf(s, g);
      const pips = `<span class="lg-pips">${g.at.map((_, k) => `<i${k < got ? ' class="on"' : ''}></i>`).join('')}</span>`;
      return row(g, Math.min(n, g.at[Math.min(got, g.at.length - 1)]), g.at[Math.min(got, g.at.length - 1)], pips);
    }).join('');
    return (
      `<p class="lg-head">${esc(t('long.tour.week'))}${s.tour.got ? ' ✓' : ''}</p>${round}` +
      `<p class="lg-next">${esc(t('long.tour.done', { n: s.tour.rounds }))}</p>` +
      `<p class="lg-head">${esc(t('long.stamps', { n: `${stamps(s)}/${STAMPS}` }))}</p>${all}`
    );
  }

  // ---- a board --------------------------------------------------------------------------------------------------------------

  private play(kind: LongRun['kind'], at: number, i: number, step: Step = this.step): void {
    const level = kind === 'master' ? masterLevel(at, i, step) : kind === 'week' ? weekLevel(at, i, step) : endlessLevel(i, step);
    const title = kind === 'master' ? `${worldName(at)} · ${i + 1}` : kind === 'week' ? `${t('long.week')} · ${i + 1}/${PER_WEEK}` : t('long.board', { n: i + 1 });
    const land = 1 + ((kind === 'master' ? at - 1 : kind === 'week' ? at + i : Math.floor(i / 10)) % MASTER_WORLDS);
    this.h.begin({ kind, step, at, i, key: `long ${kind} ${at} ${i} ${step}`, title, land }, level);
  }

  /** The button « again », and the way back from the settings. */
  again(p: LongPlay): void {
    const r = p.long as LongRun;
    this.play(r.kind, r.at, r.i, r.step);
  }

  /** The button « page » of the pause. */
  pageOf(r: LongRun): void {
    if (r.kind === 'master') {
      this.world = r.at;
      return this.open('world');
    }
    this.open(r.kind);
    if (r.kind === 'week') {
      this.week = r.at;
      this.draw();
    }
  }

  won(p: LongPlay, quiet = false): void {
    const r = p.long as LongRun;
    const S = this.save;
    const stars = Math.max(1, Math.min(p.backs ? 2 : 3, 3 - p.mistakes));
    const before = { laurels: laurels(S), badges: weekBadges(S).length, miles: milesWon(S) };
    if (r.kind === 'master') winMaster(S, r.at, r.i, r.step, stars);
    else if (r.kind === 'week') winWeek(S, r.at, r.i, r.step, stars);
    else {
      S.road[String(r.step)] = Math.max(S.road[String(r.step)] ?? 0, r.i + 1);
      S.arrows += p.total;
    }
    this.h.store.save();
    if (quiet) return;
    this.h.view.celebrate();
    this.h.sfx.win();
    this.h.native.haptic('win');
    const lines: string[] = [];
    if (laurels(S) > before.laurels) lines.push('🏆 ' + t('long.laurel.won'));
    if (weekBadges(S).length > before.badges) lines.push('🏆 ' + t('long.badge.won'));
    if (milesWon(S) > before.miles) lines.push('🏆 ' + t('long.next', { n: grouped(MILES[milesWon(S) - 1]) }) + ' ✓');
    // the next board of the run that is not done yet
    const of = r.kind === 'master' ? PER_WORLD : r.kind === 'week' ? PER_WEEK : Infinity;
    const done = (i: number): number => (r.kind === 'master' ? masterStars(S, r.at, i, r.step) : r.kind === 'week' ? weekStars(S, r.at, i, r.step) : 0);
    let next = r.i + 1;
    while (next < of && done(next)) next++;
    if (next >= of) for (next = 0; next < of && done(next); ) next++;
    const actions = [];
    if (next < of)
      actions.push({ label: t('long.board', { n: next + 1 }), kind: 'primary' as const, icon: ICON.play, run: () => void this.after(() => this.play(r.kind, r.at, next, r.step)) });
    actions.push({ label: t('long.name'), tile: true, icon: ICON.grid, run: () => this.pageOf(r) });
    actions.push({ label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() });
    this.h.ui.modal({ title: p.mistakes ? t('win.title') : t('win.perfect'), stars, lines, actions, onDismiss: () => this.pageOf(r) });
  }

  failed(p: LongPlay, reason: 'hearts' | 'bomb', again: () => void): void {
    const r = p.long as LongRun;
    if (reason === 'hearts') this.h.sfx.fail();
    const actions = [
      { label: t('fail.retry'), kind: 'primary' as const, run: again },
      { label: t('long.name'), kind: 'ghost' as const, run: () => this.pageOf(r) },
    ];
    this.h.ui.modal({
      title: reason === 'bomb' ? t('play.bomb.title') : t('fail.title'), sign: reason === 'bomb' ? 'bomb' : 'heart',
      body: reason === 'bomb' ? t('play.bomb.body') : t('fail.body'),
      actions, onDismiss: again,
    });
  }

  private async after(then: () => void): Promise<void> {
    const p = this.h.current();
    await this.h.pause();
    if (this.h.current() === p) then();
  }
}
