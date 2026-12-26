// 3.0: the screens of the musical cards (see cards.ts for what a card is).
//   the friend:  gift -> board -> end (letters in clay, the toy says the wish and sings)
//   the sender:  occasion, name, toy, with the real board playing above; then the share sheet
// The board is the one of the game (view.ts) with its arrows and its music box; everything else is one page of its own
// (#scr-card). main.ts only opens it, hands it the taps while it is there, and takes over when it is left.

import type { Sfx } from './audio';
import { Board } from './board';
import { INFO, TOYS, cardBoard, cardPicture, cardYear, cleanName, decodeCard, encodeCard, occasionsOn, rude } from './cards';
import type { Card, CardPicture, Occasion } from './cards';
import { Sky, clayImage, claySide } from './card-fx';
import { prepareToy, showReal } from './card-toy';
import type { ShowToy, ToyOnShow } from './card-toy';
import { throatOf } from './clayvoice';
import { lendHd } from './hd';
import { language, t } from './i18n';
import { ICON } from './icons';
import { PORTAL, cardLink, storeLink } from './links';
import { lite } from './lite';
import { calm } from './motion';
import type { Native } from './native';
import { lendPicture, niceMove } from './pictures';
import type { Store } from './store';
import { arrange, closing, tune } from './tunes';
import type { Score } from './tunes';
import { NoteRow } from './tune-ui';
import type { Arrow, Level } from './types';
import type { UI } from './ui';
import type { BoardView } from './view';
import { SITE, cleanAddress, deviceOf } from './web';
import { hasFilm, playFilm, readyFilm } from './film';
import type { Showing } from './film';
import { WINTER_THEME, WORLDS } from './worlds';
import type { World } from './worlds';

export interface CardHost {
  store: Store;
  ui: UI;
  native: Native;
  sfx: Sfx;
  view: BoardView;
  /** Whatever is on makes way for the page of the card. */
  show(): void;
  /** Bars and backdrop for what the page shows now. */
  layout(): void;
  /** Somebody who came for a card wants to play the game itself. */
  play(): void;
  home(): void;
}

interface Run {
  pic: CardPicture;
  level: Level;
  board: Board;
  score: Score;
  /** Its letters in clay, now or in a moment. */
  clay: HTMLImageElement;
  total: number;
  done: boolean;
  last: Arrow | null;
}

type Step = '' | 'lost' | 'gift' | 'board' | 'end' | 'make';

/** The hand comes back when nothing happens for this long. */
const IDLE_MS = 6000;
/** Pieces of the wrapping fly for this long. */
const UNWRAP_MS = 680;
/** From the last arrow to the letters in clay, on show for a moment (picture-paint.ts: its finale). */
const LETTERS_MS = 1500;
const FLY_MS = 760;
const MEMORY = 'fletch.card.from';

/** A name inside a sentence of another script: the order of both stays. */
const apart = (name: string): string => '\u2068' + name + '\u2069';

const $ = <T extends HTMLElement>(root: ParentNode, sel: string): T => root.querySelector(sel) as T;
/** Names and sentences are always plain text. `dir`: a sentence that is still in English reads from left to right in an Arabic page too. */
const text = (root: ParentNode, sel: string, s: string): void => {
  const el = $(root, sel);
  el.textContent = s;
  el.dir = 'auto';
};
const toyUrl = (key: string, small = false): string => `assets/pics/${small ? 't/' : ''}${key}.webp`;

export class CardMode {
  /** How the toy at the end is shown. */
  showToy: ShowToy = showReal;
  step: Step = '';
  private card: Card | null = null;
  private run: Run | null = null;
  /** Every change of the page: whatever was planned before it does not happen any more. */
  private turn = 0;
  private toy: ToyOnShow | null = null;
  private sky: Sky | null = null;
  private row: NoteRow | null = null;
  private idle = 0;
  /** Address of the letters in clay (they live in the memory of the page). */
  private url = '';
  /** When the toy has finished its song. */
  private quiet = 0;
  /** The tallest page so far: without a keyboard. */
  private tall = 0;
  /** The toy that came along from a finished picture: it stays the first one, whatever the occasion. */
  private gave = '';
  /** What the sender has chosen so far. */
  private draft: { occasion: Occasion; to: string; from: string; toy: string; toys: string[] } = { occasion: 'birthday', to: '', from: '', toy: 'cake', toys: [] };

  constructor(private readonly h: CardHost) {
    // The browser hides an animation when the page is left: the sky does not go on without it.
    document.addEventListener('visibilitychange', () => document.hidden && this.sky?.stop());
    window.visualViewport?.addEventListener('resize', () => this.keyboard());
  }

  /**
   * The keyboard of the phone comes or goes while a card is made. While it is there, only the names stand on it: the
   * board above them shows every letter as it is typed. Some phones make the page smaller, others only cover it.
   */
  private keyboard(): void {
    const vv = window.visualViewport;
    if (!vv || !this.active || this.step !== 'make') return;
    const el = this.el;
    this.tall = Math.max(this.tall, window.innerHeight);
    const typing = this.tall - vv.height > 140 && vv.scale < 1.05 && !!el.querySelector('input:focus');
    const under = typing ? Math.max(0, Math.round(window.innerHeight - vv.height)) : 0;
    if (typing === el.classList.contains('typing') && el.style.bottom === (under ? under + 'px' : '')) return;
    el.classList.toggle('typing', typing);
    el.style.bottom = under ? under + 'px' : '';
    if (typing) window.scrollTo(0, 0);
    this.h.layout();
    this.h.view.setDim(this.h.ui.insets().roomy ? 1 : 0);
  }

  /** The page of the cards is on the screen: taps on the board are for it. */
  get active(): boolean {
    return this.h.ui.current === 'card';
  }

  private get el(): HTMLElement {
    return document.getElementById('scr-card') as HTMLElement;
  }

  private get night(): boolean {
    return this.atNight || this.h.store.data.settings.theme === 'dark';
  }

  /** The card on show has its own night (main.ts then uses the dark theme). */
  get atNight(): boolean {
    return this.active && this.step !== '' && this.step !== 'lost' && !!INFO[this.occasion].night;
  }

  private film: Showing | null = null;

  private get occasion(): Occasion {
    return this.step === 'make' ? this.draft.occasion : (this.card?.occasion ?? occasionsOn()[0]);
  }

  /** The landscape of the card on show. */
  get scene(): string {
    return INFO[this.occasion].scene;
  }

  /** Its colours and what floats in its air. */
  get world(): World {
    const id = INFO[this.occasion].world;
    return id === 'winter' ? WINTER_THEME : (WORLDS.find((w) => w.id === id) ?? WORLDS[0]);
  }

  /** Something stands on the ground of the landscape (the gift, the toy): it comes up a little behind the buttons. */
  get onGround(): boolean {
    return this.step === 'gift' || this.step === 'end';
  }

  private later(ms: number, run: () => void): void {
    const turn = this.turn;
    window.setTimeout(() => {
      if (turn === this.turn && this.active) run();
    }, ms);
  }

  private enter(step: Step, html: string): HTMLElement {
    this.clear();
    this.step = step;
    const el = this.el;
    el.dataset.step = step;
    el.className = 'screen card' + (this.active ? '' : ' hidden');
    el.style.bottom = '';
    this.tall = window.innerHeight;
    el.innerHTML = html;
    if (!this.active) this.h.show();
    return el;
  }

  /** Everything that moves or sounds on this page stops. */
  private clear(): void {
    this.turn++;
    this.film?.stop();
    this.film = null;
    window.clearTimeout(this.idle);
    this.toy?.remove();
    this.toy = null;
    this.sky?.stop();
    this.sky = null;
    this.row = null;
    this.run = null;
  }

  /** The player goes somewhere else. */
  private leave(go: () => void): void {
    this.clear();
    this.step = '';
    this.card = null;
    this.el.innerHTML = '';
    if (!this.h.native.bridge) cleanAddress();
    this.h.sfx.box.hush(0.4);
    go();
  }

  private press(sel: string, run: () => void): void {
    this.el.querySelector(sel)?.addEventListener('click', () => {
      this.h.sfx.unlock();
      this.h.sfx.click();
      run();
    });
  }

  /** Back button of the phone, Escape. */
  back(): void {
    this.leave(() => this.h.home());
  }

  // ---- the friend ----------------------------------------------------------------------------------------------------

  /** A link asks for this card. */
  open(code: string): void {
    if (code === 'new') return this.make();
    const c = decodeCard(code);
    if (c) this.gift(c);
    else this.lost();
  }

  private lost(): void {
    this.card = null;
    const el = this.enter('lost', `<div class="c-lost"><img src="${toyUrl('ghost')}" alt="" width="170" height="170"><h2></h2><p></p><button class="mbtn primary" id="c-make"></button><button class="mbtn" id="c-play"></button></div>`);
    text(el, 'h2', t('card.lost'));
    text(el, 'p', t('card.lost.text'));
    text(el, '#c-make', t('card.make'));
    text(el, '#c-play', t('card.play'));
    this.press('#c-make', () => this.make());
    this.press('#c-play', () => this.leave(() => this.h.play()));
    this.h.view.setDim(0);
    this.h.layout();
  }

  /** The wrapped gift: the first thing the friend sees, long before anything else is loaded. */
  private gift(c: Card): void {
    this.card = c;
    const piece = (cls: string) => `<img class="${cls}" src="${toyUrl('gift')}" alt="" draggable="false" fetchpriority="high">`;
    const el = this.enter(
      'gift',
      `<div class="c-gift o-${c.occasion}"><header><p></p><h1></h1></header>
<div class="c-box" id="c-box"><i class="c-shade"></i><i class="c-light"></i><span>${piece('gl')}${piece('gr')}${piece('gb')}</span><b class="c-tag"></b></div>
<button class="cta" id="c-open"><b></b></button></div>`,
    );
    text(el, 'header p', t('card.got'));
    text(el, 'h1', t('card.for', { name: apart(c.to) }));
    const tag = $(el, '.c-tag');
    if (c.from) tag.textContent = t('card.by', { name: apart(c.from) });
    else tag.remove();
    text(el, '#c-open b', t('card.open'));
    const open = () => this.unwrap(c);
    $(el, '#c-open').addEventListener('click', open);
    $(el, '#c-box').addEventListener('click', open);
    this.h.view.setDim(0);
    this.h.view.setInteractive(false);
    this.h.layout();
    // The board, its letters in clay and the instruments of its song get ready while the gift waits: after its picture.
    this.afterPictures(() => {
      this.run = this.build(c);
      this.h.sfx.box.start(this.run.score);
      const toy = new Image();
      toy.src = toyUrl(c.toy);
    });
  }

  /** Runs once the pictures of the page are here (the landscape too), or after three seconds. */
  private afterPictures(run: () => void): void {
    let left = 1;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      this.later(120, run);
    };
    const one = () => --left <= 0 && go();
    const all = [...this.el.querySelectorAll('img'), ...this.h.ui.backdropEl.querySelectorAll('img')].filter((i) => i.getAttribute('src') && !i.complete);
    for (const i of all) {
      left++;
      i.addEventListener('load', one, { once: true });
      i.addEventListener('error', one, { once: true });
    }
    one();
    this.later(3000, go);
  }

  private build(c: Pick<Card, 'occasion' | 'to' | 'year'>): Run {
    const pic = cardPicture(c);
    const level = cardBoard(c, pic);
    const board = new Board(level);
    lendPicture(pic);
    const px = Math.min(lite() ? 420 : 860, Math.round(Math.min(window.innerWidth, 560) * Math.min(3, window.devicePixelRatio || 1)));
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = '';
    const clay = clayImage(pic, px, (url) => (this.url = url));
    lendHd(pic.key, clay);
    return { pic, level, board, clay, score: arrange(tune(INFO[c.occasion].song), level.arrows.length), total: level.arrows.length, done: false, last: null };
  }

  private unwrap(c: Card): void {
    const box = $(this.el, '.c-gift');
    if (box.classList.contains('open')) return;
    this.h.sfx.unlock();
    this.h.native.haptic('win');
    this.h.sfx.sweep();
    box.classList.add('open');
    this.later(calm() ? 0 : UNWRAP_MS, () => this.board(c));
  }

  /** The arrows that spell the name. */
  private board(c: Card): void {
    const { view, sfx } = this.h;
    const ready = this.run;
    const el = this.enter('board', `<header class="c-top" data-top><h2></h2><canvas id="c-row" aria-hidden="true"></canvas></header><p class="c-tip" data-low role="status"></p>`);
    const run = ready ?? this.build(c);
    this.run = run;
    // The name again when the arrows form a sign (Japanese, Arabic...), else the wish waits for the end.
    text(el, 'h2', run.pic.spelled ? `${INFO[c.occasion].emoji} ${t('card.for', { name: apart(c.to) })}` : c.to);
    $(el, 'h2').classList.toggle('big', !run.pic.spelled);
    text(el, '.c-tip', t('card.tip'));
    this.row = new NoteRow($<HTMLCanvasElement>(el, '#c-row'));
    this.row.show(run.score);
    this.h.layout();
    view.setDim(1);
    view.setInteractive(true);
    view.brisk = false;
    view.load(run.level, run.board);
    sfx.box.start(run.score);
    this.point(true);
    prepareToy(c.toy, INFO[c.occasion].scene, this.night);
    const mode = this.night ? 'dark' : 'light';
    if (hasFilm(INFO[c.occasion].scene, mode)) this.later(6000, () => void readyFilm(INFO[c.occasion].scene, mode)); // after the instruments and the toy
  }

  /** The hand shows an arrow that can leave; it comes back when nothing happens for a while. */
  private point(now: boolean): void {
    const { view } = this.h;
    window.clearTimeout(this.idle);
    const show = () => {
      const run = this.run;
      if (!run || run.done || !this.active || this.step !== 'board') return;
      const a = niceMove(run.board, run.last);
      if (!a) return;
      view.pointer = true;
      view.setHint(a.id);
    };
    if (now) show();
    else this.idle = window.setTimeout(show, IDLE_MS);
  }

  /** The board was touched. `alt`: a second arrow that could be meant. */
  tap(id: number, alt: number): void {
    const run = this.run;
    const { view, sfx, native } = this.h;
    if (!run || run.done || this.step !== 'board') return;
    sfx.unlock();
    const a = run.board.get(id);
    if (!a) return;
    const pr = run.board.probe(id);
    if (alt >= 0 || !pr.free) {
      // Nothing is lost on a card: the arrow only shows what stands in its way.
      if (alt >= 0) view.doubt([id, alt]);
      else view.bump(a, pr.steps, pr.blocker);
      sfx.box.dull();
      native.haptic('bump');
      this.point(false);
      return;
    }
    this.release(run, a);
    native.haptic('tap');
    const out = run.total - run.board.remaining;
    if (out === 3) $(this.el, '.c-tip').classList.add('off'); // understood
    if (out < 2) this.point(true);
    else {
      view.pointer = false;
      this.point(false);
    }
  }

  /** An arrow leaves and plays its bite of the song. */
  private release(run: Run, a: Arrow, silent = false): void {
    const { view, sfx } = this.h;
    const steps = run.board.probe(a.id).steps;
    run.board.remove(a.id);
    run.last = a;
    const nth = run.total - run.board.remaining - 1;
    const color = view.noteColor(a);
    const own = run.score.from[nth];
    const plan = silent ? null : sfx.box.tap(nth);
    view.exit(a, steps, { color, pair: run.score.from[nth + 1] - own > 1 });
    if (plan) this.row?.light(plan, own, color);
    if (!run.board.remaining) run.done = true;
  }

  /** The last arrow has left the screen. */
  settled(): void {
    const run = this.run;
    if (!run || !run.done || (this.step !== 'board' && this.step !== 'make')) return;
    const { view, sfx, native } = this.h;
    const times = view.finishPicture();
    this.later(times.close, () => sfx.sweep());
    if (this.step === 'make') return;
    window.clearTimeout(this.idle);
    this.later(Math.max(0, times.crisp - 60), () => native.haptic('win'));
    const c = this.card as Card;
    this.later(calm() ? 700 : LETTERS_MS, () => this.climax(c, run));
  }

  /** The land of the card comes to life behind the finished name, when it has a film (New Year: midnight strikes); then the toy arrives. */
  private climax(c: Card, run: Run): void {
    const land = INFO[c.occasion].scene;
    const mode = this.night ? 'dark' : 'light';
    if (!hasFilm(land, mode)) return this.end(c, run);
    const turn = this.turn;
    const go = () => {
      this.film = null;
      if (turn === this.turn && this.active) this.end(c, run);
    };
    this.film = playFilm(this.h.ui.backdropEl, land, mode, { begun: () => this.h.sfx.world(land), still: go, failed: go });
  }

  /** Where the finished letters stand on the page: the square of their drawing (see PicturePaint.drawing). */
  private lettersAt(p: CardPicture): { x: number; y: number; side: number } {
    const i = this.h.ui.insets();
    const r = this.h.ui.canvas.getBoundingClientRect();
    const cell = Math.max(4, Math.min((r.width - 28) / p.w, (r.height - i.top - i.bottom - 28) / p.h, 58));
    return { x: r.left + r.width / 2, y: r.top + i.top + (r.height - i.top - i.bottom) / 2, side: claySide(p) * cell };
  }

  /** The end: the letters fly up, the toy hops in, says the wish and sings the closing phrase. */
  private end(c: Card, run: Run): void {
    const { view, native } = this.h;
    const from = this.lettersAt(run.pic);
    const android = SITE && !PORTAL && deviceOf(navigator.userAgent) === 'android';
    const el = this.enter(
      'end',
      `<canvas class="c-sky" aria-hidden="true"></canvas><div class="c-end">
<div class="c-name" role="img"><img alt="" draggable="false"></div>
<p class="c-say" role="status"><b></b><small></small></p>
<div class="c-toy" id="c-toy"></div>
<footer><button class="cta" id="c-own"><b></b></button><div class="c-two"><button class="mbtn" id="c-play">${ICON.play}<span></span></button><button class="mbtn" id="c-again">${ICON.restart}<span></span></button></div>${
        android ? `<a class="c-app" href="${storeLink('card')}"></a>` : ''
      }</footer></div>`,
    );
    this.run = run;
    text(el, '.c-say b', t('card.say.' + c.occasion, { name: apart(c.to) }));
    text(el, '.c-say small', c.from ? t('card.by', { name: apart(c.from) }) : '');
    text(el, '#c-own b', t('card.own'));
    text(el, '#c-play span', t('card.play'));
    text(el, '#c-again span', t('card.again'));
    if (android) text(el, '.c-app', t('links.app.btn'));
    this.press('#c-own', () => this.make(c.occasion));
    this.press('#c-play', () => this.leave(() => this.h.play()));
    this.press('#c-again', () => this.end(c, run));
    // The letters: the same drawing as on the board, from its place there to the top of the page.
    const name = $(el, '.c-name');
    name.setAttribute('aria-label', c.to);
    const p = run.pic;
    const most = claySide(p);
    name.style.setProperty('--w', String(p.w));
    name.style.setProperty('--h', String(p.h));
    const img = $<HTMLImageElement>(name, 'img');
    if (run.clay.src) img.src = run.clay.src;
    else run.clay.addEventListener('load', () => (img.src = run.clay.src), { once: true });
    img.style.width = `${(most / p.w) * 100}%`;
    img.style.height = `${(most / p.h) * 100}%`;
    const first = view.canvas.style.opacity !== '0';
    view.setInteractive(false);
    view.setDim(0);
    this.h.layout();
    const r = name.getBoundingClientRect();
    if (first && r.width && !calm()) {
      const k = from.side / most / (r.width / p.w);
      name.style.transition = 'none';
      name.style.transform = `translate(${from.x - r.left - r.width / 2}px, ${from.y - r.top - r.height / 2}px) scale(${k})`;
      void name.offsetWidth;
      name.style.transition = `transform ${FLY_MS}ms cubic-bezier(.3,.05,.2,1.12)`;
      name.style.transform = '';
    }
    const wait = first && !calm() ? FLY_MS - 260 : 120;
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      el.classList.add('c-done');
    };
    this.later(wait, () => {
      const box = $(el, '#c-toy');
      const turn = this.turn;
      void this.showToy(box, c.toy, () => turn === this.turn && this.sing(c, run, finish)).then((toy) => {
        if (turn === this.turn) this.toy = toy;
        else toy.remove();
      });
      native.haptic('tap');
      box.addEventListener('click', () => {
        // A tap on the toy: straight to the end; later on it sings once more.
        if (!ended) finish();
        else if (performance.now() > this.quiet) this.sing(c, run, finish);
      });
    });
    // Never without a way on, and a tap is enough to go on.
    this.later(9000, finish);
    $(el, '.c-end').addEventListener('click', (e) => !(e.target as HTMLElement).closest('#c-toy') && this.later(0, finish));
  }

  /** The closing phrase, note by note: in the sky, in the hand, from the toy. */
  private sing(c: Card, run: Run, finish: () => void): void {
    const { sfx, native } = this.h;
    this.el.classList.add('says');
    const end = closing(run.score.tune);
    const song = sfx.box.close(0.12, throatOf(c.toy));
    const start = song ? song.start : 0.12;
    const notes = end.sounds.filter((s) => s.role === 'lead');
    this.quiet = performance.now() + (start + end.final) * 1000 + 300;
    if (!this.sky) this.sky = new Sky($<HTMLCanvasElement>(this.el, '.c-sky'), c.occasion, this.night);
    const sky = this.sky;
    if (calm()) sky.still();
    else {
      const box = $(this.el, '#c-toy').getBoundingClientRect();
      const page = this.el.getBoundingClientRect();
      const x = (box.left + box.width / 2 - page.left) / page.width;
      const y = (box.top + box.height * 0.35 - page.top) / page.height;
      notes.forEach((n, i) =>
        this.later((start + n.at) * 1000, () => {
          sky.note(i, i === notes.length - 1, x, y);
          native.haptic('tap');
        }),
      );
    }
    this.later((start + end.final) * 1000 + 250, finish);
  }

  // ---- the sender ----------------------------------------------------------------------------------------------------

  /** The page where a card is made. `occasion`, `toy`: chosen already (an answer to a card; a toy just finished). */
  make(occasion?: Occasion, toy?: string): void {
    const list = occasionsOn();
    const occ = occasion && list.indexOf(occasion) >= 0 ? occasion : list[0];
    let from = '';
    try {
      from = cleanName(localStorage.getItem(MEMORY) ?? '');
    } catch {
      /* storage blocked: the name is typed again */
    }
    this.draft = { occasion: occ, to: '', from, toy: '', toys: [] };
    this.gave = toy && TOYS.indexOf(toy) >= 0 ? toy : '';
    const el = this.enter(
      'make',
      `<header class="c-bar" data-top><button class="ibtn" id="c-back">${ICON.back}</button><h2></h2><button class="ibtn" id="c-listen">${ICON.play}</button></header>
<div class="c-panel" data-low><div class="c-occ" id="c-occ" role="radiogroup"></div>
<div class="c-names"><input id="c-to" type="text" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="words" enterkeyhint="done" dir="auto"><input id="c-from" type="text" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="words" enterkeyhint="done" dir="auto"></div>
<div class="c-toys" id="c-toys" role="radiogroup"></div>
<button class="cta" id="c-send">${ICON.share}<b></b></button></div>`,
    );
    text(el, 'h2', t('card.title'));
    $(el, 'h2').classList.toggle('small', t('card.title').length > 15);
    text(el, '#c-send b', t('card.send'));
    $(el, '#c-back').setAttribute('aria-label', t('common.back'));
    $(el, '#c-listen').setAttribute('aria-label', t('card.listen'));
    $(el, '#c-toys').setAttribute('aria-label', t('card.toy'));
    const occs = $(el, '#c-occ');
    for (const o of list) {
      const b = document.createElement('button');
      b.dataset.o = o;
      b.setAttribute('role', 'radio');
      b.innerHTML = '<i></i><span></span>';
      text(b, 'i', INFO[o].emoji);
      text(b, 'span', t('card.occ.' + o));
      b.addEventListener('click', () => {
        this.h.sfx.unlock();
        if (this.draft.occasion !== o) this.choose(o);
        this.preview(true);
      });
      occs.appendChild(b);
    }
    this.name('#c-to', 'to', t('card.to'));
    this.name('#c-from', 'from', t('card.from'));
    $(el, '#c-from').setAttribute('aria-label', t('card.from.label'));
    this.press('#c-back', () => this.back());
    $(el, '#c-listen').addEventListener('click', () => {
      this.h.sfx.unlock();
      this.preview(true);
    });
    $(el, '#c-send').addEventListener('click', () => this.send());
    this.h.view.setInteractive(false);
    this.choose(occ);
    this.preview(true);
  }

  private name(sel: string, key: 'to' | 'from', label: string): void {
    const i = $<HTMLInputElement>(this.el, sel);
    i.placeholder = label;
    i.setAttribute('aria-label', label);
    i.value = this.draft[key];
    let wait = 0;
    const read = (settle: boolean) => {
      const name = cleanName(i.value);
      // Too long or a sign that a card cannot carry: taken out at once, but never while a word is being composed.
      if (settle || name.length < i.value.replace(/[\s'’-]+$/, '').trim().length) i.value = name;
      if (name === this.draft[key]) return;
      this.draft[key] = name;
      i.classList.toggle('bad', rude(name));
      if (key !== 'to') return;
      window.clearTimeout(wait);
      wait = window.setTimeout(() => this.step === 'make' && this.active && this.preview(false), 260);
    };
    i.addEventListener('input', (e) => !(e as InputEvent).isComposing && read(false));
    i.addEventListener('compositionend', () => read(false));
    i.addEventListener('change', () => read(true));
    i.addEventListener('keydown', (e) => {
      e.stopPropagation(); // Escape and the arrows belong to the field
      if (e.key === 'Enter' && !e.isComposing) i.blur();
    });
  }

  /** Another occasion: its toys, its landscape. */
  private choose(o: Occasion): void {
    const d = this.draft;
    d.occasion = o;
    d.toys = this.gave ? [this.gave, ...INFO[o].toys.filter((k) => k !== this.gave)].slice(0, 6) : [...INFO[o].toys];
    d.toy = d.toys[0];
    const el = this.el;
    el.querySelectorAll<HTMLElement>('#c-occ button').forEach((b) => {
      b.classList.toggle('on', b.dataset.o === o);
      b.setAttribute('aria-checked', String(b.dataset.o === o));
    });
    const box = $(el, '#c-toys');
    box.textContent = '';
    for (const k of d.toys) {
      const b = document.createElement('button');
      b.dataset.k = k;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', t('pic.name.' + k));
      const img = document.createElement('img');
      img.src = toyUrl(k, true);
      img.alt = '';
      b.appendChild(img);
      b.addEventListener('click', () => {
        this.h.sfx.unlock();
        this.h.sfx.click();
        d.toy = k;
        this.toys();
      });
      box.appendChild(b);
    }
    this.toys();
    this.h.layout();
  }

  private toys(): void {
    this.el.querySelectorAll<HTMLElement>('#c-toys button').forEach((b) => {
      b.classList.toggle('on', b.dataset.k === this.draft.toy);
      b.setAttribute('aria-checked', String(b.dataset.k === this.draft.toy));
    });
  }

  /** The real board above the choices: it plays itself in the rhythm of its song (`loud`), or quickly while a name is being typed. */
  private preview(loud: boolean): void {
    const { view, sfx } = this.h;
    const d = this.draft;
    const turn = ++this.turn;
    const to = d.to && !rude(d.to) ? d.to : t('card.you');
    const run = this.build({ occasion: d.occasion, to, year: d.occasion === 'newyear' ? cardYear() : 0 });
    this.run = run;
    const roomy = this.h.ui.insets().roomy;
    view.setDim(roomy ? 1 : 0);
    view.brisk = false;
    view.load(run.level, run.board);
    sfx.box.start(loud ? run.score : null);
    if (!roomy) return;
    if (calm()) {
      // Nothing moves: the name with half of its colours.
      while (run.board.remaining > run.total / 2) {
        const a = niceMove(run.board, run.last);
        if (!a) break;
        run.board.remove(a.id);
        run.last = a;
        view.paint?.fill(a.cells);
      }
      view.invalidate();
      return;
    }
    const t0 = performance.now() + 700;
    const next = (k: number) => {
      const note = run.score.notes[run.score.from[k]];
      const at = loud ? note.at * run.score.beat * 1000 : k * 210;
      window.setTimeout(() => {
        if (turn !== this.turn || !this.active || this.run !== run) return;
        const a = niceMove(run.board, run.last);
        if (!a) return;
        this.release(run, a, !loud);
        if (run.board.remaining) next(k + 1);
      }, Math.max(0, t0 + at - performance.now()));
    };
    next(0);
  }

  /** The card on its way: the share sheet of the phone with a short text and the link. */
  private send(): void {
    const { native, sfx, ui } = this.h;
    const d = this.draft;
    sfx.unlock();
    for (const sel of ['#c-to', '#c-from']) $<HTMLInputElement>(this.el, sel).dispatchEvent(new Event('change'));
    const bad = !d.to || rude(d.to) ? '#c-to' : rude(d.from) ? '#c-from' : '';
    if (bad) {
      const i = $<HTMLInputElement>(this.el, bad);
      i.classList.remove('bad');
      void i.offsetWidth;
      i.classList.add('bad');
      i.focus();
      ui.toast(t(d.to || bad === '#c-from' ? 'card.rude' : 'card.need'));
      return;
    }
    sfx.click();
    try {
      if (d.from) localStorage.setItem(MEMORY, d.from);
      else localStorage.removeItem(MEMORY);
    } catch {
      /* storage blocked */
    }
    native.share(this.message({ occasion: d.occasion, to: d.to, from: d.from, toy: d.toy, year: d.occasion === 'newyear' ? cardYear() : 0 }));
  }

  /** What is sent: one short line and the link, in the language of the sender (tools/site.py makes a page for every language of the game). */
  message(c: Card): string {
    return t('card.share.' + c.occasion, { name: c.to, url: cardLink(c.occasion, language(), encodeCard(c)) });
  }
}
