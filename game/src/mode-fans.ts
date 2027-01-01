// 5.0: the four ways to play for those who love the puzzle itself (their rules: fans.ts): the pages in front of them, what
// counts while a board is played, and what comes after it. The board itself is the one of the whole game (main.ts).

import type { Board } from './board';
import { BLOCK, FLOORS, GOLDS, HEART_BACK, SIZES, cleanLevel, clearing, fitStep, floorBoard, freeLevel, goldBoard, goldStars, landingOf } from './fans';
import type { FanKind, FanSave, Rule, Shelved } from './fans';
import { askStep, bindChooser, chooserHtml, setStep, stepBadge, stepOf } from './difficulty';
import type { Step } from './difficulty';
import { t } from './i18n';
import { ICON } from './icons';
import { paintMini } from './mini';
import type { MiniInk } from './mini';
import { calm } from './motion';
import type { Native } from './native';
import type { Sfx } from './audio';
import { SETS, opened } from './sets';
import { setsBind, setsHtml } from './sets-ui';
import type { SetsHost } from './sets-ui';
import { sign } from './signs';
import type { Sign } from './signs';
import type { Store } from './store';
import { climbHtml, towerHtml } from './tower-ui';
import type { Level } from './types';
import type { UI, ModalAction } from './ui';
import type { BoardView, Theme } from './view';
import { RNG, hash32 } from './rng';
import { nameAt } from './names';
import { SPARE, choose, fitting, wayBoard, wayStars, webOf } from './modes';
import type { At, Way, WayBoard, Web } from './modes';
import type { Arrow } from './types';
import { encode, levelOf } from './workshop';
import type { Made } from './workshop';
import { shopBind, shopHtml } from './workshop-ui';
import type { ShopHost } from './workshop-ui';

/** What main.ts keeps beside a board that belongs to one of these four. */
export interface FanRun {
  kind: FanKind;
  title: string;
  /** Its name among the boards that are left halfway ('': it is not kept). */
  key: string;
  level: Level;
  /** Number of the world whose land lies behind it. */
  land: number;
  hearts: number;
  /** So many hearts are shown. */
  most: number;
  /** The number of the riddle, of the floor, of the board. */
  n: number;
  gold: number;
  par: number;
  need: Set<number>;
  /** Arrows that did not have to leave. */
  spare: number;
  rule: Rule;
  /** The clock of this board in milliseconds (0: there is none), and what is left of it. */
  ms: number;
  left: number;
  /** Arrows of the boards before this one (one heart). */
  before: number;
  size: number;
  grade: number;
  /** wind and thread: where the game stands, what has been paid, the mark and the most that may be paid. */
  way?: { web: Web; at: At; price: number; budget: number; ask: number };
  /** Its collection, when the board brings its own (the workshop). */
  look?: string;
  /** The next board comes from the side, right after the one before. */
  slide: boolean;
  mono: boolean;
}

/** The part of the game's `Play` that is needed here. */
export interface FanPlay {
  fan?: FanRun;
  level: Level;
  board: Board;
  hearts: number;
  mistakes: number;
  total: number;
  gone: number[];
  start: number;
  done: boolean;
  won: boolean;
  over: boolean;
  held?: number;
}

export interface FanHost {
  root: HTMLElement;
  store: Store;
  ui: UI;
  view: BoardView;
  sfx: Sfx;
  native: Native;
  /** In a browser the help costs nothing (there are no videos). */
  /** Help is given at once: on the web, and to a child (native.ts). */
  web(): boolean;
  pure(): boolean;
  inks(): { theme: Theme; mono: boolean };
  /** All arrows in one colour (a floor of the tower), or as the player likes them. */
  tint(one: boolean): void;
  /** Puts a board on the screen. */
  begin(run: FanRun): void;
  current(): FanPlay | null;
  /** A page of these four is on the screen: the land behind it, no board. */
  page(): void;
  home(): void;
  /** The board as it stands is kept (to go on with it later). */
  keep(): void;
  /** 3.17: the button on a board that is not one of these. */
  stepBack(): void;
  /** Where an ad may come. */
  pause(): Promise<void>;
  /** Hearts for a video (null: there is none now). */
  video(): (() => Promise<boolean>) | null;
  hero(): string;
  click(run: () => void): void;
  /** The race against the clock (rush.ts) has a card on the page of all of them. */
  blitz: { open(): boolean; go(): void };
  /** A board that is lost is not gone on with. */
  forget(key: string): void;
  daily: { done(): boolean; streak(): number; go(): void };
  /** The collections: colours of a set, and putting it on. */
  sets: Pick<SetsHost, 'themeOf' | 'wear'>;
  /** The film of a board that was solved, to be sent. */
  film(p: FanPlay, title: string, secs: number, stars: number): void;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
const clock = (secs: number): string => (secs >= 3600 ? `${Math.floor(secs / 3600)}:${String(Math.floor(secs / 60) % 60).padStart(2, '0')}` : String(Math.floor(secs / 60))) + ':' + String(Math.floor(secs) % 60).padStart(2, '0');
const grouped = (n: number): string => n.toLocaleString(document.documentElement.lang || undefined);
/** On boards with cells smaller than this (px), the player looks from near and has a little map. */
const SMALL = 17;
/** Size of a cell when one looks from near. */
const NEAR = 27;
/** How often an arrow may be taken back on a gold board, by step. */
const UNDOS = [99, 99, 3, 0];
const MARKS = [50, 100, 200, 400, 700, 1000, 1500, 2000, 3000, 5000, 7500, 10000];
/** One line under the four steps: what they change. */
const about = (s: Step): string => t('fan.about.' + s);

export type FanPage = 'hub' | 'sets' | FanKind;


export class FanMode {
  private page: FanPage = 'hub';
  /** The board that waits on the page « free play ». */
  private next: { size: number; grade: number; seed: number; level: Level } | null = null;
  private timer = 0;
  private last = 0;
  private second = -1;
  private map: HTMLCanvasElement | null = null;
  private climbing: HTMLElement | null = null;

  constructor(private readonly h: FanHost) {
    h.ui.onUndo = () =>
      h.click(() => {
        const p = h.current();
        if (p?.fan?.kind === 'wind') this.blow(p);
        else if (p?.fan) this.undo();
        else h.stepBack(); // 3.17
      });
  }

  private get save(): FanSave {
    return this.h.store.data.fan;
  }

  // ---- difficulty ----------------------------------------------------------------------------------------------------------------

  /** Puts the progress of the chosen step on the table. */
  private fit(kind: Shelved): Step {
    const step = stepOf(this.h.store.data, kind);
    fitStep(this.save, kind, step);
    return step;
  }

  private pick(kind: string, step: Step): void {
    setStep(this.h.store.data, kind, step);
    this.h.store.save();
  }

  /** The chooser on a page: another step, the same page again with its own progress. */
  private steps(el: HTMLElement, kind: Shelved): void {
    bindChooser(el, (s) => {
      this.pick(kind, s);
      this.open(kind);
    }, about);
  }

  /** Boards that are kept halfway are kept by step (medium: as before). */
  private tail(step: Step): string {
    return step === 1 ? '' : ` s${step}`;
  }

  // ---- pages -----------------------------------------------------------------------------------------------------------------------

  /** Opens a page. The family's style has one page for all of them; the plain one shows them on its home screen. */
  open(page: FanPage): void {
    this.page = page;
    this.h.ui.show('fans');
    (this.h.root.querySelector('#scr-fans') as HTMLElement).dataset.page = page; // (the styles of this page, before it is measured)
    void (page === 'hub' ? this.hub() : page === 'free' ? this.free() : page === 'gold' ? this.gold() : page === 'clean' ? this.clean() : page === 'sets' ? this.sets() : page === 'shop' ? this.shop() : page === 'wind' || page === 'thread' ? this.ways(page) : this.tower());
    this.h.page();
  }

  /** The way back: from a page to the one before it, else to the home screen. */
  back(): void {
    if (this.page !== 'hub' && !this.h.pure()) this.open('hub');
    else this.h.home();
  }

  private render(title: string, html: string): HTMLElement {
    const el = this.h.ui.renderPage('fans', title, html);
    const b = el.querySelector('[data-back]') as HTMLElement;
    const own = b.cloneNode(true); // (the button of the other pages goes home)
    b.replaceWith(own);
    own.addEventListener('click', () => this.h.click(() => this.back()));
    return el;
  }

  private bind(el: HTMLElement, sel: string, run: (e: HTMLElement) => void): void {
    el.querySelectorAll<HTMLElement>(sel).forEach((b) => b.addEventListener('click', () => this.h.click(() => run(b))));
  }

  private ink(gold = -1): MiniInk {
    const { theme } = this.h.inks();
    return { dirs: theme.dirs, plate: theme.plate[0], edge: theme.rim, gold, quiet: theme.quiet };
  }

  private hub(): HTMLElement {
    const S = this.save;
    const data = this.h.store.data;
    // one mark for something new, on the first of these that was never tried
    const tried = (w: string) => Object.keys(S.ways ?? {}).some((k) => k.startsWith(w));
    const fresh = !tried('wind') ? 'wind' : !tried('thread') ? 'thread' : !data.shop ? 'shop' : '';
    /** A card: its picture, what it is, the best so far and what comes next (nothing yet: what it is about). */
    const card = (kind: string, ic: Sign, name: string, next: string, best: string): string =>
      `<button type="button" class="fan-card k-${kind}" data-go="${kind}"><span class="fan-pic">${sign(ic)}</span><span><b>${esc(name)}</b><small>${esc(next)}</small></span>${best ? `<em>${best}</em>` : kind === fresh ? `<em>${esc(t('fan.new'))}</em>` : ''}</button>`;
    const group = (name: string, cards: string): string => `<div class="fan-group" role="heading" aria-level="2">${esc(t('fan.group.' + name))}</div>${cards}`;
    const star = (n: number): string => (n ? `${grouped(n)}${ICON.star}` : '');
    const num = (n: number): string => (n ? grouped(n) : '');
    const wayCard = (way: Way, ic: Sign): string => {
      const step = stepOf(data, way);
      const got = Object.values(this.stars(way, step)).reduce((a, v) => a + v, 0);
      return card(way, ic, t(way + '.name'), got ? t('fan.next', { what: t('fan.riddle', { n: this.wayNow(way, step) }) }) : t(way + '.sub'), star(got));
    };
    const gold = Object.values(S.gold.stars).reduce((a, b) => a + b, 0);
    const locked = SETS.find((x) => !opened(data, x));
    const day = this.h.daily;
    const el = this.render(
      t('fan.name'),
      `<div class="fan-hub">
  ${group(
    'daily',
    card('daily', 'daily', t('daily.title'), t(day.done() ? 'fan.daily.done' : 'fan.daily.todo'), day.streak() ? `${day.streak()} ${sign('flame')}` : '') +
      card('clean', 'one', t('fan.clean'), t('fan.clean.sub'), num(S.clean.best)) +
      (this.h.blitz.open() ? card('blitz', 'blitz', t('rush.name'), t('rush.sub'), num(data.rush.best)) : ''),
  )}
  ${group(
    'long',
    card('tower', 'tower', t('fan.tower'), S.tower.best ? t('fan.next', { what: t('fan.floor', { n: S.tower.floor + 1 }) }) : t('fan.tower.sub'), num(S.tower.best)) +
      card('gold', 'gold', t('fan.gold'), gold ? t('fan.next', { what: t('fan.riddle', { n: Math.max(1, S.gold.at) }) }) : t('fan.gold.sub'), star(gold)) +
      wayCard('wind', 'wind') +
      wayCard('thread', 'thread'),
  )}
  ${group(
    'other',
    card('free', 'dice', t('fan.free'), t('fan.free.sub'), num(S.free.won)) +
      card('shop', 'board', t('shop.title'), t('shop.sub'), num(data.shop?.boards.length ?? 0)) +
      card('sets', 'hanger', t('set.title'), locked ? t('fan.next', { what: t('set.need.' + locked.need[0], { n: locked.need[1] }) }) : t('set.world'), `${SETS.filter((x) => opened(data, x)).length}/${SETS.length}`),
  )}
</div>`,
    );
    this.bind(el, '[data-go]', (b) => (b.dataset.go === 'daily' ? this.h.daily.go() : b.dataset.go === 'blitz' ? this.h.blitz.go() : this.open(b.dataset.go as FanPage)));
    return el;
  }

  // ---- the collections --------------------------------------------------------------------------------------------------------------

  private sets(): HTMLElement {
    const host: SetsHost = { root: this.h.root, store: this.h.store, sfx: this.h.sfx, native: this.h.native, click: (r) => this.h.click(r), ...this.h.sets };
    const el = this.render(t('set.title'), setsHtml(host));
    setsBind(host, el, () => {
      const at = el.querySelector('.scroll')?.scrollTop ?? 0;
      const now = this.sets();
      const box = now.querySelector('.scroll');
      if (box) box.scrollTop = at;
    });
    return el;
  }

  // ---- the workshop -----------------------------------------------------------------------------------------------------------------

  /** A board that came in from outside, for the next time the page is shown. */
  private came: Made | undefined;
  /** The board of the workshop that is being played. */
  private made: Made | null = null;

  private shop(): HTMLElement {
    const host: ShopHost = { root: this.h.root, store: this.h.store, sfx: this.h.sfx, native: this.h.native, click: (r) => this.h.click(r), ...this.h.sets, play: (m) => this.playShop(m) };
    const el = this.render(t('shop.title'), shopHtml());
    shopBind(host, el, this.came);
    this.came = undefined;
    return el;
  }

  /** Puts a board of the workshop on the screen (also one that came with a link). */
  playShop(m: Made): void {
    this.made = m;
    const look = m.set ? SETS[m.set - 1].id : '';
    this.h.begin(this.run('shop', nameAt(m.name), levelOf(m), { key: `shop ${hash32(...Array.from(encode(m), (c) => c.charCodeAt(0)))}`, n: m.name, land: 1 + (m.name % 20), look }));
  }

  // ---- wind and thread ----------------------------------------------------------------------------------------------------------------

  private waiting: { key: string; board: WayBoard } | null = null;

  private stars(way: Way, step: Step): Record<string, number> {
    return ((this.save.ways ??= {})[`${way} ${step}`] ??= {});
  }

  private wayNow(way: Way, step: Step): number {
    return 1 + Math.max(0, ...Object.keys(this.stars(way, step)).map(Number));
  }

  private boardOf(way: Way, n: number, step: Step): WayBoard {
    const key = `${way} ${n} ${step}`;
    if (this.waiting?.key !== key) this.waiting = { key, board: wayBoard(way, n, step) };
    return this.waiting.board;
  }

  private ways(way: Way): HTMLElement {
    const step = stepOf(this.h.store.data, way);
    const n = this.wayNow(way, step);
    const b = this.boardOf(way, n, step);
    const total = Object.values(this.stars(way, step)).reduce((a, v) => a + v, 0);
    const spare = (s: Step): string => (s === 0 ? t('way.spare.any') : s === 3 ? t('way.spare.none') : t('way.spare.n', { n: SPARE[s] }));
    const el = this.render(
      t(way + '.name'),
      // (5.0: the page of the arrow of gold, with its classes: the first draft had names that no style sheet knew)
      `<div class="fan-gold fan-way">
  <div class="fan-look"><canvas class="fan-mini" aria-hidden="true"></canvas>
    <span class="fan-count"><b>${esc(t('fan.riddle', { n }))}</b><small>${esc(t(way + '.par', { n: b.par }))}</small></span>
    ${total ? `<span class="fan-stars">${ICON.star}<b>${total}</b></span>` : ''}</div>
  <p class="fan-rule">${esc(t(way + '.rule'))}</p>
  ${chooserHtml(step, spare)}
  <button type="button" class="cta slim fan-go" data-play>${ICON.play}<span><b>${esc(t('fan.play'))}</b></span></button>
</div>`,
    );
    paintMini(el.querySelector('.fan-mini') as HTMLCanvasElement, b.level, this.ink());
    bindChooser(el, (s) => {
      this.pick(way, s);
      this.open(way);
    }, spare);
    this.bind(el, '[data-play]', () => this.playWay(way));
    return el;
  }

  private playWay(way: Way, at?: number): void {
    const step = stepOf(this.h.store.data, way);
    const n = at ?? this.wayNow(way, step);
    const b = this.boardOf(way, n, step);
    const web = webOf(b.level);
    const budget = SPARE[step] >= 99 ? 1e9 : b.par + SPARE[step];
    this.h.begin(this.run(way, `${t(way + '.name')} ${n}`, b.level, { key: `${way} ${n}${this.tail(step)}`, n, par: b.par, land: 1 + ((n + (way === 'wind' ? 6 : 12)) % 20), way: { web, at: { gone: new Uint8Array(web.n), wind: 0, last: -1 }, price: 0, budget, ask: -1 } }));
  }

  /** May this free arrow leave now? (A second touch on the same arrow cuts the thread.) */
  allow(p: FanPlay, id: number): boolean {
    const f = p.fan as FanRun;
    const w = f.way;
    if (!w) return true;
    const { ui, sfx, view } = this.h;
    const no = (text: string): boolean => {
      view.wobble(p.board.get(id) as Arrow);
      sfx.click();
      ui.note(t(text), 1800, 'rule');
      return false;
    };
    if (f.kind === 'wind') return w.web.dir[id] === w.at.wind || no('wind.no');
    if (w.at.last < 0 || w.web.near[w.at.last].has(id)) return true;
    if (w.price >= w.budget) return no('thread.none');
    if (w.ask !== id) {
      w.ask = id;
      view.doubt([id]);
      sfx.click();
      ui.note(t('thread.cut'), 2200, 'rule');
      return false;
    }
    w.price++;
    sfx.knock();
    return true;
  }

  /** The wind is turned by hand: a breath. */
  private blow(p: FanPlay): void {
    const w = (p.fan as FanRun).way;
    if (!w || p.done || p.over || w.price >= w.budget) return;
    w.price++;
    w.at.wind = (w.at.wind + 1) % 4;
    this.h.sfx.click();
    this.h.native.haptic('tap');
    this.settle(p);
  }

  /** After a move: what stands in the bar, what glows, and whether anything can still be done. */
  private settle(p: FanPlay): void {
    const f = p.fan as FanRun;
    const w = f.way as NonNullable<FanRun['way']>;
    if (w.price || p.gone.length) (this.save.wayAt ??= {})[f.key] = [w.price, w.at.wind, w.at.last];
    this.hud(p);
    if (!p.board.remaining) return;
    let need = 0;
    if (f.kind === 'wind') while (need < 3 && !fitting('wind', w.web, { ...w.at, wind: (w.at.wind + need) % 4 }).length) need++;
    else need = fitting('thread', w.web, w.at).length ? 0 : 1;
    if (w.price + need > w.budget) {
      p.over = true;
      delete this.save.wayAt?.[f.key];
      this.h.forget(f.key);
      this.h.sfx.fail();
      window.setTimeout(() => {
        if (this.h.current() !== p) return;
        this.h.ui.modal({
          title: t(f.kind + '.out'),
          lines: [t(f.kind + '.par', { n: f.par })],
          actions: [
            { label: t('fail.retry'), kind: 'primary', icon: ICON.restart, run: () => this.again(p) },
            { label: t('win.home'), kind: 'ghost', run: () => this.h.home() },
          ],
          onDismiss: () => this.again(p),
        });
      }, 700);
    } else if (stepOf(this.h.store.data, f.kind) === 0 && w.at.last >= 0) this.h.view.doubt(fitting(f.kind as Way, w.web, w.at));
  }

  // ---- free play --------------------------------------------------------------------------------------------------------------------

  private free(): HTMLElement {
    const F = this.save.free;
    if (!this.next || this.next.size !== F.size || this.next.grade !== F.grade || this.next.seed !== F.seed) this.next = { size: F.size, grade: F.grade, seed: F.seed, level: freeLevel(F.size, F.grade, F.seed) };
    const { level } = this.next;
    const run = this.h.store.data.runs.find((r) => r.key === this.freeKey() && r.total === level.arrows.length);
    const left = run ? level.arrows.length - run.gone.length : 0;
    const k = `${F.size}-${F.grade}`;
    const el = this.render(
      t('fan.free'),
      `<div class="fan-free">
  <div class="fan-look"><canvas class="fan-mini" aria-hidden="true"></canvas>
    <span class="fan-count"><b>${esc(t('fan.arrows', { n: grouped(level.arrows.length) }))}</b><small>${SIZES[F.size].w} × ${SIZES[F.size].h}</small></span>
    <button type="button" class="ibtn fan-dice" data-do="other" aria-label="${esc(t('fan.other'))}">${sign('dice')}</button></div>
  <div class="fan-sizes" role="group">${SIZES.map((s, i) => `<button type="button" data-size="${i}" class="${i === F.size ? 'on' : ''}" aria-pressed="${i === F.size}"><i class="g${i}"></i><b>${s.id}</b></button>`).join('')}</div>
  ${chooserHtml(F.grade as Step, about)}
  <button type="button" class="cta slim fan-go" data-do="play">${ICON.play}<span><b>${esc(run ? t('fan.on') : t('home.play'))}</b>${run ? `<small>${esc(t('fan.arrows', { n: grouped(left) }))}</small>` : ''}</span></button>
  <div class="stats3 two"><div><b>${F.best[k] ? clock(F.best[k]) : '–'}</b><span>${esc(t('fan.time'))}</span></div><div><b>${grouped(F.done[k] ?? 0)}</b><span>${esc(t('fan.done'))}</span></div></div>
</div>`,
    );
    paintMini(el.querySelector('.fan-mini') as HTMLCanvasElement, level, this.ink(), run ? new Set(run.gone) : undefined);
    const turn = (patch: Partial<FanSave['free']>) => {
      Object.assign(F, patch);
      this.h.store.save();
      this.open('free');
    };
    this.bind(el, '[data-size]', (b) => turn({ size: Number(b.dataset.size) }));
    bindChooser(el, (s) => {
      setStep(this.h.store.data, 'free', s);
      turn({ grade: s });
    }, about);
    this.bind(el, '[data-do=other]', () => turn({ seed: 1 + Math.floor(Math.random() * 1e6) }));
    this.bind(el, '[data-do=play]', () => this.playFree());
    return el;
  }

  private freeKey(): string {
    const F = this.save.free;
    return `free ${F.size}-${F.grade} ${F.seed}`;
  }

  private playFree(): void {
    const F = this.save.free;
    const level = this.next && this.next.size === F.size && this.next.grade === F.grade && this.next.seed === F.seed ? this.next.level : freeLevel(F.size, F.grade, F.seed);
    this.h.begin(this.run('free', t('fan.free') + ' · ' + SIZES[F.size].id, level, { key: this.freeKey(), n: F.seed, land: 1 + (hash32(F.seed, 5) >>> 0) % 20, size: F.size, grade: F.grade }));
  }

  // ---- the arrow of gold --------------------------------------------------------------------------------------------------------------

  private gold(): HTMLElement {
    const step = this.fit('gold');
    const G = this.save.gold;
    const stars = Object.values(G.stars).reduce((a, b) => a + b, 0);
    const first = goldBoard(Math.min(G.at, 99999), step);
    const upTo = Math.max(GOLDS, Math.ceil((G.at + 1) / 20) * 20);
    let tiles = '';
    for (let n = 1; n <= upTo; n++) {
      const k = G.stars[String(n)] ?? 0;
      const open = n <= G.at;
      tiles += `<button type="button" class="tile${n === G.at ? ' cur' : ''}${open ? '' : ' lock'}" data-n="${n}" ${open ? '' : 'disabled'}><b>${n}</b><span class="st">${[1, 2, 3].map((q) => `<i class="${q <= k ? 'on' : ''}">${ICON.star}</i>`).join('')}</span></button>`;
    }
    const el = this.render(
      t('fan.gold'),
      `<div class="fan-gold">
  <div class="fan-look"><canvas class="fan-mini" aria-hidden="true"></canvas>
    <span class="fan-count"><b>${esc(t('fan.riddle', { n: G.at }))}</b><small>${esc(t('fan.par', { n: first.par }))}</small></span>
    ${stars ? `<span class="fan-stars">${ICON.star}<b>${stars}</b></span>` : ''}</div>
  <p class="fan-rule">${esc(t('fan.gold.rule'))}</p>
  ${chooserHtml(step, about)}
  <button type="button" class="cta slim fan-go" data-do="play">${ICON.play}<span><b>${esc(t('home.play'))}</b></span></button>
  <div class="tiles fan-tiles">${tiles}</div>
</div>`,
    );
    paintMini(el.querySelector('.fan-mini') as HTMLCanvasElement, first.level, this.ink(first.gold));
    this.steps(el, 'gold');
    this.bind(el, '[data-do=play]', () => this.playGold(G.at));
    this.bind(el, '.fan-tiles [data-n]', (b) => this.playGold(Number(b.dataset.n)));
    return el;
  }

  private playGold(n: number, slide = false): void {
    const step = this.fit('gold');
    const g = goldBoard(n, step);
    this.h.begin(this.run('gold', t('fan.riddle', { n }), g.level, { key: `gold ${n}${this.tail(step)}`, n, land: 1 + Math.floor((n - 1) / 5) % 20, gold: g.gold, par: g.par, slide }));
  }

  // ---- one heart --------------------------------------------------------------------------------------------------------------------------

  private clean(): HTMLElement {
    const step = this.fit('clean');
    const C = this.save.clean;
    const on = C.seed > 0;
    const next = MARKS.find((m) => m > C.best) ?? 0;
    const el = this.render(
      t('fan.clean'),
      `<div class="fan-clean">
  <div class="fan-big">${sign('one')}<small>${esc(t('fan.record'))}</small><b>${grouped(C.best)}</b></div>
  <div class="fan-marks">${MARKS.slice(Math.max(0, Math.min(MARKS.length - 6, MARKS.indexOf(next) - 3)), Math.max(6, Math.min(MARKS.length, MARKS.indexOf(next) + 3))).map((m) => `<span class="${C.best >= m ? 'on' : ''}${m === next ? ' next' : ''}">${ICON.star}<b>${m}</b></span>`).join('')}</div>
  <p class="fan-rule">${esc(t('fan.clean.rule'))}</p>
  ${chooserHtml(step, about)}
  <button type="button" class="cta slim fan-go" data-do="play">${ICON.play}<span><b>${esc(on ? t('fan.on') : t('home.play'))}</b>${on ? `<small>${esc(t('fan.arrows', { n: grouped(this.cleanNow()) }))}</small>` : ''}</span></button>
</div>`,
    );
    this.steps(el, 'clean');
    this.bind(el, '[data-do=play]', () => this.playClean());
    return el;
  }

  /** Arrows of the run that is under way, with those of the board that was left halfway. */
  private cleanNow(): number {
    const C = this.save.clean;
    return C.arrows + (this.h.store.data.runs.find((r) => r.key === `clean ${C.seed}-${C.i}${this.tail(this.save.on.clean)}`)?.gone.length ?? 0);
  }

  private playClean(slide = false): void {
    const step = this.fit('clean');
    const C = this.save.clean;
    if (!C.seed) {
      Object.assign(C, { seed: 1 + Math.floor(Math.random() * 2e9), i: 0, arrows: 0, from: C.best });
      this.h.store.save();
    }
    const level = cleanLevel(C.i, C.seed, step);
    this.h.begin(this.run('clean', grouped(C.arrows), level, { key: `clean ${C.seed}-${C.i}${this.tail(step)}`, n: C.i, land: 1 + Math.floor(C.i / 2) % 20, hearts: 1, most: 1, before: C.arrows, slide }));
  }

  // ---- the tower ----------------------------------------------------------------------------------------------------------------------------

  private tower(): HTMLElement {
    const step = this.fit('tower');
    const T = this.save.tower;
    const el = this.render(t('fan.tower'), towerHtml(T, this.h.pure() ? '' : this.h.hero()));
    // the step stands on a button over the road: the tower keeps its whole page
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'fan-step';
    badge.innerHTML = stepBadge(step);
    el.querySelector('.tw-info')?.append(badge);
    badge.addEventListener('click', () =>
      this.h.click(() => {
        let now = step;
        askStep(this.h.ui, {
          title: t('fan.tower'),
          step,
          about,
          onPick: (s) => {
            now = s;
            this.pick('tower', s);
          },
          onGo: () => this.playFloor(),
          onDismiss: () => now !== step && this.open('tower'),
        });
      }),
    );
    this.bind(el, '[data-do=play]', () => this.playFloor());
    // the floor where he stands is in the middle of the screen
    const at = el.querySelector<HTMLElement>('.tw-f.now');
    const box = el.querySelector<HTMLElement>('.tw-road');
    if (at && box) box.scrollTop += at.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight * 0.5;
    return el;
  }

  private playFloor(slide = false): void {
    const step = this.fit('tower');
    const T = this.save.tower;
    const floor = T.floor + 1;
    const b = floorBoard(floor, T.turn, step);
    this.h.begin(
      this.run('tower', t('fan.floor', { n: floor }), b.level, {
        key: `tower ${floor} ${T.turn}${this.tail(step)}`, n: floor, land: 1 + Math.floor((floor - 1) / BLOCK) * 3 % 20, hearts: T.hearts, gold: b.gold, par: b.par, rule: b.rule, ms: b.ms, mono: b.rule === 'mono', slide,
      }),
    );
  }

  // ---- a board --------------------------------------------------------------------------------------------------------------------------------

  private run(kind: FanKind, title: string, level: Level, patch: Partial<FanRun>): FanRun {
    return { kind, title, key: '', level, land: 1, hearts: 3, most: 3, n: 0, gold: -1, par: 0, need: new Set(), spare: 0, rule: 'plain', ms: 0, left: 0, before: 0, size: 0, grade: 1, slide: false, mono: false, ...patch };
  }

  /** The board is on the screen (`kept`: it goes on where it was left). */
  begun(p: FanPlay): void {
    const f = p.fan as FanRun;
    const { ui, view } = this.h;
    this.stop();
    this.h.root.classList.add('fan-on');
    this.h.root.dataset.fan = f.kind;
    if (f.gold >= 0) {
      f.need = new Set(p.board.mustLeaveFirst(f.gold));
      // (of those that are gone already, the needed ones are known by the number that is still missing)
      f.spare = Math.max(0, p.gone.length - (f.par - 1 - f.need.size));
      view.setGold(f.gold);
    }
    f.left = Math.max(0, f.ms - (Date.now() - p.start));
    ui.setHearts(p.hearts, false, f.most);
    if (f.way) {
      const was = p.gone.length ? this.save.wayAt?.[f.key] : undefined;
      if (was) {
        for (const id of p.gone) f.way.at.gone[id] = 1;
        [f.way.price, f.way.at.wind, f.way.at.last] = was;
      }
      this.settle(p);
    } else this.hud(p);
    // a very big board: first all of it, then from near
    const small = view.fitCell < SMALL;
    this.showMap(small ? p : null);
    if (small && !p.done) {
      const free = p.board.freeArrows();
      const rng = new RNG(hash32(f.n, p.gone.length, 3));
      const a = p.board.get(free[rng.int(free.length)] ?? -1);
      const c = a ? a.cells[a.cells.length - 1] : 0;
      const go = () => {
        if (this.h.current() === p && !view.zoomed) view.glide((c % p.level.w) + 0.5, Math.floor(c / p.level.w) + 0.5, NEAR, 900);
      };
      window.setTimeout(go, calm() ? 0 : 1500);
    }
    const rule = f.kind === 'tower' && f.rule !== 'plain' ? t('fan.rule.' + f.rule, { n: Math.round(f.ms / 1000) }) : f.kind === 'gold' && f.n <= 3 && !p.gone.length ? t('fan.gold.sub') : '';
    if (rule) ui.note(rule, 3200, 'rule');
    if (f.ms) this.tick();
  }

  /** What stands beside the name in the bar: arrows left, taps, the clock. */
  private hud(p: FanPlay): void {
    const f = p.fan as FanRun;
    const { ui } = this.h;
    let tag = '';
    let cls = '';
    let title = f.title;
    if (f.way) {
      tag = `${f.way.price}/${f.par}`;
      cls = f.way.price > f.par ? 'over' : 'gold';
    } else if (f.gold >= 0) {
      const n = p.gone.length;
      tag = `${n}/${f.par}`;
      cls = f.spare ? 'over' : 'gold';
    } else if (f.ms) {
      tag = clock(Math.ceil(f.left / 1000));
      cls = f.left < 10000 ? 'low' : 'clock';
    } else if (f.kind === 'clean') title = grouped(f.before + p.gone.length);
    else if (f.kind === 'free' || f.kind === 'shop') tag = grouped(p.board.remaining);
    ui.setTag(title, tag, 'fan-tag ' + cls);
    if (f.kind === 'wind' && f.way) {
      const w = f.way;
      const left = w.budget >= 1e9 ? 99 : Math.max(0, w.budget - w.price);
      ui.setUndo(left, !p.done && !p.over, { turn: w.at.wind, color: this.h.inks().mono ? '#fff' : this.h.inks().theme.dirs[w.at.wind], label: t('wind.blow'), call: !!p.board.remaining && !fitting('wind', w.web, w.at).length });
    } else ui.setUndo(f.kind === 'gold' && UNDOS[stepOf(this.h.store.data, 'gold')] > 0 ? this.undos(f) : null, p.gone.length > 0 && !p.done);
    if (f.ms) ui.setProgress(f.left / f.ms);
    else if (f.gold < 0) ui.setProgress(1 - p.board.remaining / p.total);
    else ui.setProgress(Math.min(1, (f.par - 1 - f.need.size) / Math.max(1, f.par - 1)));
  }

  /** Takes the last arrow back (gold riddles). A board where this was done gives two stars at most. */
  undo(): void {
    const p = this.h.current();
    const f = p?.fan;
    if (!p || !f || f.kind !== 'gold' || p.done || p.over || !p.gone.length || this.undos(f) <= 0) return;
    const id = p.gone.pop() as number;
    const a = p.level.arrows.find((x) => x.id === id);
    if (!a) return;
    p.board.restore(a);
    (this.save.gold.undid ??= {})[f.key] = (this.save.gold.undid?.[f.key] ?? 0) + 1;
    f.need = new Set(p.board.mustLeaveFirst(f.gold));
    f.spare = Math.max(0, p.gone.length - (f.par - 1 - f.need.size));
    this.h.view.restore(id);
    this.h.sfx.click();
    this.h.keep();
    this.h.store.save();
    this.hud(p);
    if (this.map) this.drawMap();
  }

  private undos(f: FanRun): number {
    const all = UNDOS[stepOf(this.h.store.data, 'gold')];
    return all >= 99 ? 99 : Math.max(0, all - (this.save.gold.undid?.[f.key] ?? 0));
  }

  /** An arrow has left (it is already among those that are gone). */
  exit(p: FanPlay, id: number): void {
    const f = p.fan as FanRun;
    const { ui, sfx, native } = this.h;
    if (f.gold >= 0) {
      if (id === f.gold) return this.freed(p);
      if (f.need.has(id)) f.need.delete(id);
      else {
        f.spare++;
        ui.shakeTag();
        sfx.knock();
        if (f.kind === 'tower') {
          p.hearts--;
          this.save.tower.hearts = Math.max(1, p.hearts);
          native.haptic('bump');
          ui.setHearts(p.hearts, true, f.most);
        }
      }
    }
    // on a big board a heart comes back now and then
    if (f.kind === 'free' && p.total >= 100 && p.gone.length % HEART_BACK === 0 && p.gone.length && p.hearts < f.most && p.board.remaining) {
      p.hearts++;
      ui.setHearts(p.hearts, false, f.most);
      ui.note(t('fan.heart'), 1600, 'gain');
      sfx.hint();
    }
    if (f.kind === 'clean') {
      const n = f.before + p.gone.length;
      const C = this.save.clean;
      if (n > C.best) C.best = n;
      if (MARKS.indexOf(n) >= 0) {
        ui.note(t('fan.arrows', { n: grouped(n) }), 1900, 'combo c3 big');
        sfx.combo(2);
      } else if (n === C.from + 1 && C.from > 0) {
        ui.note(t('rush.record'), 2000, 'combo c4 big');
        sfx.combo(3);
      }
    }
    if (f.way) {
      const w = f.way;
      w.at.gone[id] = 1;
      w.at.last = id;
      w.at.wind = (w.at.wind + 1) % 4;
      w.ask = -1;
      this.settle(p);
    } else this.hud(p);
    if (this.map) this.drawMap();
  }
  /** A blocked arrow was touched (its heart is already gone). */
  slip(p: FanPlay): void {
    const f = p.fan as FanRun;
    if (f.kind === 'tower') {
      this.save.tower.hearts = Math.max(1, p.hearts);
      this.h.store.save();
    }
    this.h.ui.setHearts(p.hearts, true, f.most);
  }

  /** 5.0: no arrow points with the wind: a hint could only show one that may not leave. The player is told to turn the wind (its button
   *  calls already) and keeps his hint. */
  stuck(p: FanPlay): boolean {
    const f = p.fan as FanRun;
    if (f.kind !== 'wind' || !f.way || fitting('wind', f.way.web, f.way.at).length) return false;
    this.h.ui.note(t('wind.turn'), 2000, 'rule');
    return true;
  }

  /** Which arrow the hint shows. */
  hintFor(p: FanPlay): number {
    const f = p.fan as FanRun;
    if (f.way) {
      const fit = fitting(f.kind as Way, f.way.web, f.way.at);
      if (fit.length) return choose(f.kind as Way, f.way.web, f.way.at, fit, new RNG(p.gone.length + 1));
    }
    if (f.gold < 0) return p.board.bestHint();
    const free = p.board.freeArrows();
    return free.find((id) => id === f.gold) ?? free.find((id) => f.need.has(id)) ?? p.board.bestHint();
  }

  /** Is there a hint on this board at all? */
  hints(f: FanRun): boolean {
    return f.kind !== 'clean';
  }

  /** The arrow of gold is out: all the others follow it, one after the other. */
  private freed(p: FanPlay): void {
    const { view, sfx, native } = this.h;
    p.done = true;
    this.stop();
    this.hud(p);
    const order = clearing(p.board);
    const step = Math.max(9, Math.min(42, 1100 / Math.max(1, order.length)));
    sfx.combo(3);
    native.haptic('win');
    order.forEach((id, i) => {
      window.setTimeout(() => {
        const a = p.board.get(id);
        if (!a || this.h.current() !== p) return;
        const { steps } = p.board.probe(id);
        p.board.remove(id);
        view.exit(a, steps);
        if (i % 3 === 0) sfx.note(i / 3);
      }, calm() ? 0 : 260 + i * step);
    });
  }

  // ---- the clock of a floor -------------------------------------------------------------------------------------------------------------------

  private tick(): void {
    this.last = performance.now();
    this.second = -1;
    this.timer = window.setInterval(() => {
      const p = this.h.current();
      const f = p?.fan;
      const now = performance.now();
      const dt = Math.min(250, now - this.last);
      this.last = now;
      if (!p || !f || !f.ms || p.done || p.over) return this.stop();
      if (document.hidden || p.held || this.h.ui.modalOpen) {
        p.start += dt; // it stands still
        return;
      }
      f.left = Math.max(0, f.left - dt);
      this.hud(p);
      const s = Math.ceil(f.left / 1000);
      if (s !== this.second && s <= 10 && s > 0) this.h.sfx.tick(s <= 3 ? 1 : 3);
      this.second = s;
      if (f.left > 0) return;
      // too late: a heart, and the same floor once more
      this.stop();
      p.over = true;
      p.hearts--;
      this.save.tower.hearts = Math.max(1, p.hearts);
      this.h.store.save();
      this.h.ui.setHearts(p.hearts, true, f.most);
      this.h.ui.note(t('fan.late'), 2200, 'penalty');
      this.h.sfx.fail();
      this.h.native.haptic('bump');
      window.setTimeout(() => {
        if (this.h.current() !== p) return;
        if (p.hearts <= 0) this.fell();
        else {
          this.h.store.data.runs = this.h.store.data.runs.filter((r) => r.key !== f.key);
          this.playFloor();
        }
      }, 1300);
    }, 100);
  }

  /** Everything that runs beside a board ends (another board, another page). */
  stop(): void {
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  /** The board is no longer one of these. */
  leave(): void {
    this.h.ui.setUndo(null);
    this.stop();
    this.showMap(null);
    this.h.tint(false);
    this.climbing?.remove();
    this.climbing = null;
    this.h.root.classList.remove('fan-on');
    delete this.h.root.dataset.fan;
  }

  // ---- the little map of a big board ----------------------------------------------------------------------------------------------------------

  private showMap(p: FanPlay | null): void {
    this.map?.remove();
    this.map = null;
    this.h.root.classList.toggle('has-map', !!p);
    this.h.view.onSeen = () => undefined;
    if (!p) return;
    const c = document.createElement('canvas');
    c.id = 'fan-map';
    c.setAttribute('aria-hidden', 'true');
    c.style.aspectRatio = `${p.level.w} / ${p.level.h}`;
    this.h.root.querySelector('#hud-bottom')?.append(c);
    this.map = c;
    const go = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * p.level.w;
      const y = ((e.clientY - r.top) / r.height) * p.level.h;
      this.h.view.glide(x, y, this.h.view.zoomed ? 0 : NEAR, e.type === 'pointerdown' ? 260 : 0);
    };
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      c.setPointerCapture?.(e.pointerId);
      go(e);
    });
    c.addEventListener('pointermove', (e) => e.buttons && go(e));
    this.h.view.onSeen = () => this.frameMap();
    this.drawMap();
  }

  private picture: HTMLCanvasElement | null = null;
  private drawMap(): void {
    const p = this.h.current();
    if (!this.map || !p) return;
    // the arrows are drawn once and kept; only the frame moves
    const pic = (this.picture ??= document.createElement('canvas'));
    const k = Math.min(3, window.devicePixelRatio || 1);
    const [w, h] = [this.map.clientWidth || 48, this.map.clientHeight || 72];
    pic.width = this.map.width = Math.round(w * k);
    pic.height = this.map.height = Math.round(h * k);
    const g = pic.getContext('2d');
    if (!g) return;
    const { theme, mono } = this.h.inks();
    const cell = pic.width / p.level.w;
    g.lineWidth = Math.max(1, cell * 0.62);
    g.lineCap = 'round';
    for (const a of p.board.arrows) {
      if (!a) continue;
      g.strokeStyle = mono ? theme.mono : theme.dirs[a.dir];
      g.beginPath();
      a.cells.forEach((c, i) => {
        const x = ((c % p.level.w) + 0.5) * cell;
        const y = (Math.floor(c / p.level.w) + 0.5) * cell;
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.stroke();
    }
    this.frameMap();
  }

  private frameMap(): void {
    const p = this.h.current();
    const c = this.map;
    const g = c?.getContext('2d');
    if (!p || !c || !g || !this.picture) return;
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(this.picture, 0, 0);
    const [x0, y0, x1, y1] = this.h.view.seen();
    const k = c.width / p.level.w;
    const [a, b] = [Math.max(0, x0) * k, Math.max(0, y0) * k];
    const [w, h] = [Math.min(p.level.w, x1) * k - a, Math.min(p.level.h, y1) * k - b];
    if (w >= c.width - 1 && h >= c.height - 1) return;
    g.fillStyle = 'rgba(4,8,30,0.5)';
    g.fillRect(0, 0, c.width, b);
    g.fillRect(0, b + h, c.width, c.height - b - h);
    g.fillRect(0, b, a, h);
    g.fillRect(a + w, b, c.width - a - w, h);
    g.strokeStyle = '#fff';
    g.lineWidth = Math.max(1.5, c.width / 34);
    g.strokeRect(a, b, w, h);
  }

  // ---- after a board ------------------------------------------------------------------------------------------------------------------------------

  /** The board is empty (or the arrow of gold is out and all others have followed). `quiet`: the player is leaving: it only counts. */
  won(p: FanPlay, quiet = false): void {
    const f = p.fan as FanRun;
    const S = this.save;
    const secs = Math.max(1, Math.round((Date.now() - p.start) / 1000));
    this.stop();
    if (f.way) {
      const way = f.kind as Way;
      const stars = Math.max(1, wayStars(f.way.price, f.par) - (p.mistakes > 1 ? 1 : 0));
      const all = this.stars(way, stepOf(this.h.store.data, way));
      all[String(f.n)] = Math.max(all[String(f.n)] ?? 0, stars);
      delete S.wayAt?.[f.key]; // (what it had cost halfway is of no use any more)
      this.h.store.save();
      if (quiet) return;
      this.cheer();
      const actions: ModalAction[] = [{ label: t('fan.riddle', { n: f.n + 1 }), kind: 'primary', icon: ICON.play, run: () => void this.after(() => this.playWay(way, f.n + 1)) }];
      if (stars < 3) actions.push({ label: t('win.replay'), tile: true, icon: ICON.restart, run: () => this.playWay(way, f.n) });
      actions.push({ label: t('win.share'), tile: true, icon: ICON.share, keepOpen: true, run: () => this.h.film(p, f.title, secs, stars) });
      actions.push({ label: t(way + '.name'), tile: true, icon: ICON.grid, run: () => this.open(way) }, { label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() });
      this.h.ui.modal({ title: t('fan.cleared'), stars, lines: [t(way + '.price', { n: f.way.price, par: f.par })], actions, onDismiss: () => this.open(way) });
      return;
    }
    if (f.kind === 'shop') {
      this.h.store.save();
      if (quiet) return;
      this.cheer();
      const stars = Math.max(1, 3 - p.mistakes);
      const made = this.made;
      this.h.ui.modal({
        title: t('fan.cleared'),
        stars,
        lines: [nameAt(f.n), t('fan.arrows', { n: grouped(p.total) }) + ' · ' + clock(secs)],
        actions: [
          { label: t('shop.title'), kind: 'primary', icon: ICON.grid, run: () => { this.came = made ?? undefined; this.open('shop'); } },
          { label: t('win.replay'), tile: true, icon: ICON.restart, run: () => made && this.playShop(made) },
          { label: t('win.share'), tile: true, icon: ICON.share, keepOpen: true, run: () => this.h.film(p, f.title, secs, stars) },
          { label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() },
        ],
        onDismiss: () => this.open('shop'),
      });
      return;
    }
    if (f.kind === 'free') {
      const k = `${f.size}-${f.grade}`;
      const was = S.free.best[k] ?? 0;
      const record = !was || secs < was;
      if (record) S.free.best[k] = secs;
      S.free.done[k] = (S.free.done[k] ?? 0) + 1;
      S.free.won++;
      S.free.seed = 1 + (hash32(f.n, S.free.won, 0x5eed) >>> 1) % 1e6;
      this.h.store.save();
      if (quiet) return;
      this.cheer();
      const lines = [t('fan.arrows', { n: grouped(p.total) }) + ' · ' + clock(secs)];
      this.h.ui.modal({
        title: t('fan.cleared'),
        stars: Math.max(1, 3 - p.mistakes),
        html: record && was ? `<p class="fan-new">${esc(t('rush.record'))} <small>${esc(clock(was))}</small></p>` : was ? `<p class="fan-was">${esc(t('fan.time'))} · ${clock(S.free.best[k])}</p>` : '',
        lines,
        actions: [
          { label: t('fan.next'), kind: 'primary', icon: ICON.play, run: () => void this.after(() => this.playFree()) },
          { label: t('fan.free'), tile: true, icon: ICON.grid, run: () => this.open('free') },
          { label: t('win.share'), tile: true, icon: ICON.share, keepOpen: true, run: () => this.h.film(p, f.title, secs, Math.max(1, 3 - p.mistakes)) },
          { label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() },
        ],
        onDismiss: () => this.open('free'),
      });
      return;
    }
    if (f.kind === 'gold') {
      const taps = p.gone.length;
      const undone = (S.gold.undid?.[f.key] ?? 0) > 0;
      const stars = Math.min(undone ? 2 : 3, Math.max(1, goldStars(taps, f.par) - (p.mistakes > 1 ? 1 : 0)));
      if (S.gold.undid) delete S.gold.undid[f.key];
      S.gold.stars[String(f.n)] = Math.max(S.gold.stars[String(f.n)] ?? 0, stars);
      if (f.n >= S.gold.at) S.gold.at = f.n + 1;
      this.h.store.save();
      if (quiet) return;
      this.cheer();
      const actions: ModalAction[] = [{ label: t('fan.riddle', { n: f.n + 1 }), kind: 'primary', icon: ICON.play, run: () => void this.after(() => this.playGold(f.n + 1, true)) }];
      if (stars < 3) actions.push({ label: t('win.replay'), tile: true, icon: ICON.restart, run: () => this.playGold(f.n) });
      actions.push({ label: t('win.share'), tile: true, icon: ICON.share, keepOpen: true, run: () => this.h.film(p, f.title, secs, stars) });
      actions.push({ label: t('fan.gold'), tile: true, icon: ICON.grid, run: () => this.open('gold') }, { label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() });
      this.h.ui.modal({
        title: f.spare ? t('fan.gold.free') : t('fan.gold.exact'),
        stars,
        lines: [t('fan.taps', { n: taps }), ...(f.spare ? [t('fan.gold.more', { n: f.spare })] : []), ...(undone ? [t('fan.undone')] : [])],
        actions,
        onDismiss: () => this.open('gold'),
      });
      return;
    }
    if (f.kind === 'clean') {
      const C = S.clean;
      C.arrows = f.before + p.total;
      C.i++;
      C.best = Math.max(C.best, C.arrows);
      this.h.store.save();
      if (quiet) return;
      this.h.view.clearBurst();
      this.h.sfx.round();
      this.playClean(true);
      return;
    }
    // a floor
    const T = S.tower;
    T.floor = f.n;
    T.best = Math.max(T.best, T.floor);
    T.hearts = Math.max(1, p.hearts);
    const landing = T.floor % BLOCK === 0;
    if (landing) Object.assign(T, { hearts: 3, turn: 0, saved: false });
    this.h.store.save();
    if (quiet) return;
    if (landing) {
      this.cheer();
      const top = T.floor === FLOORS;
      this.h.ui.modal({
        title: top ? t('fan.tower.top') : t('fan.landing', { n: T.floor }),
        sign: top ? 'cup' : 'flag',
        body: t('fan.tower.saved'),
        actions: [
          { label: t('fan.floor', { n: T.floor + 1 }), kind: 'primary', icon: ICON.play, run: () => void this.after(() => this.playFloor()) },
          { label: t('fan.tower'), tile: true, icon: ICON.grid, run: () => this.open('tower') },
          { label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() },
        ],
        onDismiss: () => this.open('tower'),
      });
      return;
    }
    this.h.sfx.round();
    this.h.native.haptic('win');
    this.climb(p, () => this.playFloor(true));
  }

  /** One floor higher: a piece of the tower, and he goes up. A touch cuts it short. */
  private climb(p: FanPlay, then: () => void): void {
    const T = this.save.tower;
    if (calm()) return then();
    const e = document.createElement('div');
    e.className = 'fan-climb';
    e.innerHTML = climbHtml(T.floor, T.hearts, this.h.pure() ? '' : this.h.hero());
    this.h.root.append(e);
    this.climbing = e;
    void e.offsetWidth;
    e.classList.add('go');
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      e.classList.add('off');
      window.setTimeout(() => e.remove(), 260);
      if (this.climbing === e) this.climbing = null;
      if (this.h.current() === p) then();
    };
    e.addEventListener('pointerdown', go);
    window.setTimeout(() => this.h.sfx.isle('land', 0.5), 620);
    window.setTimeout(go, 1500);
  }

  private cheer(): void {
    this.h.view.celebrate();
    this.h.sfx.win();
    this.h.native.haptic('win');
  }

  private async after(then: () => void): Promise<void> {
    const p = this.h.current();
    await this.h.pause();
    if (this.h.current() === p) then();
  }

  /** No heart is left (or a bomb went off). */
  failed(p: FanPlay, reason: 'hearts' | 'bomb'): void {
    const f = p.fan as FanRun;
    this.stop();
    const { ui, sfx } = this.h;
    if (f.kind === 'tower') {
      if (reason === 'bomb' && p.hearts > 1) {
        // a bomb costs a heart, and the floor begins again
        this.save.tower.hearts = p.hearts - 1;
        this.h.store.data.runs = this.h.store.data.runs.filter((r) => r.key !== f.key);
        this.h.store.save();
        this.playFloor();
        return;
      }
      return this.fell();
    }
    if (reason === 'hearts') sfx.fail();
    if (f.kind === 'clean') {
      const C = this.save.clean;
      const n = f.before + p.gone.length;
      const record = n > C.from;
      C.best = Math.max(C.best, n);
      Object.assign(C, { seed: 0, i: 0, arrows: 0 });
      this.h.store.data.runs = this.h.store.data.runs.filter((r) => r.key !== f.key);
      this.h.store.save();
      ui.modal({
        title: t('fan.arrows', { n: grouped(n) }),
        sign: record ? 'cup' : 'one',
        html: record ? `<p class="fan-new">${esc(t('rush.record'))}</p>` : `<p class="fan-was">${esc(t('fan.clean.more', { n: grouped(C.best - n + 1) }))}</p>`,
        actions: [
          { label: t('rush.again'), kind: 'primary', icon: ICON.restart, run: () => void this.after(() => this.playClean()) },
          { label: t('fan.clean'), tile: true, icon: ICON.star, run: () => this.open('clean') },
          { label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() },
        ],
        onDismiss: () => this.open('clean'),
      });
      return;
    }
    const again = () => {
      this.h.store.data.runs = this.h.store.data.runs.filter((r) => r.key !== f.key);
      this.again(p);
    };
    const video = this.h.video();
    const actions: ModalAction[] = [];
    if (video)
      actions.push({
        label: t(this.h.web() ? 'links.free.hearts' : 'fail.continue'),
        kind: 'primary',
        run: () =>
          void video().then((ok) => {
            if (this.h.current() !== p) return;
            if (!ok) {
              ui.toast(t('ad.unavailable'));
              return void (ui.current === 'game' && this.failed(p, reason)); // (never over another page)
            }
            p.hearts = f.most;
            p.over = false;
            ui.setHearts(p.hearts, false, f.most);
          }),
      });
    actions.push({ label: t('fail.retry'), kind: actions.length ? 'ghost' : 'primary', run: again });
    if (f.kind === 'free') actions.push({ label: t('fan.other'), kind: 'ghost', run: () => this.open('free') });
    ui.modal({ title: t('fail.title'), sign: 'heart', body: t('fail.body'), actions, onDismiss: again });
  }

  /** Down to the last landing. */
  private fell(): void {
    const T = this.save.tower;
    const p = this.h.current();
    const at = landingOf(T.floor + 1);
    const here = { floor: T.floor, turn: T.turn };
    const { ui, sfx } = this.h;
    sfx.fail();
    const video = T.saved ? null : this.h.video();
    this.h.store.data.runs = this.h.store.data.runs.filter((r) => r.key !== p?.fan?.key);
    // (written down at once: closing the app does not save him from the fall)
    Object.assign(T, { floor: at, hearts: 3, turn: T.turn + 1 });
    this.h.store.save();
    const actions: ModalAction[] = [];
    if (video)
      actions.push({
        label: t(this.h.web() ? 'fan.tower.stay' : 'fan.tower.keep'),
        kind: 'primary',
        run: () =>
          void video().then((ok) => {
            // another page may have come during the video (a link, a notification): it stays; the floor is given back all the same
            const shown = this.h.current() === p && ui.current === 'game';
            if (!ok) {
              ui.toast(t('ad.unavailable'));
              return void (shown && this.open('tower'));
            }
            if (T.turn !== here.turn + 1 || T.floor !== at) return;
            Object.assign(T, { ...here, hearts: 3, saved: true });
            this.h.store.save();
            if (shown) this.playFloor();
          }),
      });
    actions.push({ label: t('fan.tower.up'), kind: actions.length ? 'ghost' : 'primary', icon: ICON.play, run: () => void this.after(() => this.playFloor()) });
    actions.push({ label: t('fan.tower'), tile: true, icon: ICON.grid, run: () => this.open('tower') }, { label: t('win.home'), tile: true, icon: ICON.home, run: () => this.h.home() });
    ui.modal({ title: at ? t('fan.tower.fall', { n: at }) : t('fan.tower.ground'), sign: 'tower', body: t('fan.floor', { n: here.floor + 1 }) + (T.best > here.floor ? ` · ${t('fan.record')} ${T.best}` : ''), actions, onDismiss: () => this.open('tower') });
  }

  /** The button « again ». */
  again(p: FanPlay): void {
    const f = p.fan as FanRun;
    if (f.kind === 'gold' && this.save.gold.undid) delete this.save.gold.undid[f.key];
    if (f.kind === 'free') this.playFree();
    else if (f.kind === 'gold') this.playGold(f.n);
    else if (f.kind === 'clean') this.playClean();
    else if (f.kind === 'wind' || f.kind === 'thread') this.playWay(f.kind, f.n);
    else if (f.kind === 'shop') {
      if (this.made) this.playShop(this.made);
    }
    else this.playFloor();
  }
}
