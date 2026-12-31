// 2.1: playing the hidden pictures. main.ts starts a picture board like any other board; this
// module knows the rest: what a win brings, the finale and its dialog, the album screen, the
// share, and the board that paints itself behind the home screen.

import { aboutRules, bindChooser, chooserHtml, setStep, stepOf } from './difficulty';
import { PAGE_HINTS, pageDone, painted, picStars, upcoming, waiting } from './album';
import { albumHtml, bigPicture, drawThumbs, shadowPicture, winHtml } from './album-ui';
import type { Sfx } from './audio';
import { Board } from './board';
import { throatOf } from './clayvoice'; // 3.0
import type { Score } from './tunes'; // 3.0
import { toySings, tuneButton, tuneLine } from './tune-ui'; // 3.0
import { makeCode } from './challenge';
import type { FriendCode } from './challenge';
import { emit } from './events';
import { ltr, t } from './i18n';
import { ICON } from './icons';
import { CARDS, playLink } from './links';
import { HINT_CAP } from './missions';
import { calm } from './motion';
import type { Native } from './native';
import { newlyUnlocked } from './palettes';
import { pictureCard } from './picture-card';
import { PICTURE_COUNT, RESERVE_COUNT, makePicture, needLevel, niceMove, pageIds, picture } from './pictures';
import type { Picture } from './pictures';
import type { Progress } from './progress';
import type { Settings, Store } from './store';
import { sceneryUrl } from './scenery'; // 3.0
import { WakeUp } from './toy-wake'; // 3.0
import { closing } from './tunes'; // 3.0
import { themeOf, worldOf } from './worlds'; // 3.0
import { TROPHIES, earned } from './trophies';
import type { Trophy } from './trophies';
import type { Arrow, Level } from './types';
import type { ModalAction, ModalOptions, UI } from './ui';
import type { BoardView } from './view';

/** What this module needs to know about the board in play (see Play in main.ts). */
export interface PicPlay {
  n: number;
  level: Level;
  board: Board;
  hearts: number;
  mistakes: number;
  start: number;
  friend?: FriendCode | null;
  /** 3.0: the tune of the board. */
  tune?: Score | null;
  /** 4.0.1 (last round): the picture is won and its result card is on its way, since this moment (0: no). */
  card?: number;
}

export interface PicHost {
  store: Store;
  ui: UI;
  native: Native;
  sfx: Sfx;
  view: BoardView;
  progress: Progress;
  /** Starts the board of a picture. */
  begin(id: number): void;
  /** The next level, after the usual ad break. */
  nextLevel(): void;
  /** 4.0.1: the very first win of a new player (he has not chosen his style yet): the card keeps to the picture, its stars and one way on. */
  lean?(): boolean;
  home(): void;
  /** Stops the home demo and shows the album screen behind the usual layers. */
  showAlbum(): void;
  /** The board in play (to know whether it is still the same one later on). */
  current(): unknown;
  stars(): number;
  trophyName(tr: Trophy): string;
  change(patch: Partial<Settings>): void;
  trace(msg: string): void;
  /** 3.0: a toy of the album sings: the music of the game steps back. */
  quiet(on: boolean): void;
  /** 3.0: this toy goes into a musical card for a friend. */
  sendToy(key: string): void;
}

export class PictureMode {
  private readonly h: PicHost;
  /** The picture whose finale is on screen: a tap goes straight to the dialog. */
  private hurry: (() => void) | null = null;
  readonly demo: PictureDemo;
  /** 3.0: the clay toy that wakes up out of a finished picture. */
  readonly toy: WakeUp;

  constructor(host: PicHost) {
    this.h = host;
    this.demo = new PictureDemo(host.view);
    this.toy = new WakeUp(host.ui.canvas.parentElement as HTMLElement);
    host.ui.canvas.addEventListener('pointerup', () => this.hurry && this.hurry());
  }

  // ---- a board ---------------------------------------------------------------

  /** Opens picture `id` at once: no card (its first arrow explains it) and never an ad before it. False when there is no such picture. */
  open(id: number): boolean {
    if (id < 1 || !picture(id)) return false;
    this.h.begin(id);
    return true;
  }

  /** 3.0: a board begins (0: not a picture): the toy of the last one goes, the next one is loaded. */
  begun(id: number): void {
    this.toy.leave();
    const mode = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    this.toy.prepare(picture(id)?.key ?? '', sceneryUrl(themeOf(worldOf(this.h.store.data.level)).id, mode), mode === 'dark');
  }

  /** The last arrow is out: everything is counted at once, then the finale plays, then the dialog. */
  won(p: PicPlay): void {
    const { store, sfx, view, native } = this.h;
    const s = store.data;
    const id = p.n;
    const key = String(id);
    const stars = Math.max(1, 3 - p.mistakes);
    const ms = Date.now() - p.start;
    const secs = Math.max(1, Math.round(ms / 1000));
    this.h.trace(`won picture ${id} stars=${stars}`);
    const starsBefore = this.h.stars();
    const trophiesBefore = earned(s);
    const old = picStars(s, id);
    const first = old === 0;
    if (stars > old || (stars === old && secs < (s.picBest[key] || Infinity))) s.picBest[key] = secs;
    s.pics[key] = Math.max(old, stars);
    s.ads.since++; // counts like a level for the ad breaks between boards
    const page = Math.floor((id - 1) / pageIds(0).length);
    const pageFull = first && !s.picPages[String(page)] && pageDone(s, page) === pageIds(page).length;
    if (pageFull) {
      s.picPages[String(page)] = true;
      s.hints = Math.min(HINT_CAP, s.hints + PAGE_HINTS);
    }
    // The two rating requests: the third picture painted without a mistake, and one after the tenth.
    const review = first && stars === 3 && ((painted(s) >= 3 && s.seen.review < 1) || (painted(s) >= 10 && s.seen.review < 2));
    if (s.picRun && s.picRun.id === id) s.picRun = null;
    store.save();
    emit({ type: 'win', kind: 'picture', n: id, day: 0, stars, mistakes: p.mistakes, ms, first, live: false, friend: !!p.friend });

    const lines: string[] = [];
    if (first && p.friend) lines.push(t('pic.win.gift'));
    const unlocked = newlyUnlocked(starsBefore, this.h.stars());
    for (const u of unlocked) lines.push(t('win.unlock', { name: t('palette.' + u.id) }));
    const got = earned(s);
    for (const tr of TROPHIES) if (got.has(tr.id) && !trophiesBefore.has(tr.id)) lines.push(t('win.trophy', { name: this.h.trophyName(tr) }));

    const toy = this.toy.ready(picture(id)?.key ?? ''); // 3.0: else the finale of 2.1
    p.card = Date.now(); // 4.0.1 (last round): until dialog()
    const times = view.finishPicture(toy);
    if (toy) return this.wake(p, stars, secs, lines, unlocked.length ? unlocked[unlocked.length - 1].id : '', pageFull, review, times);
    // 3.0: while the picture appears, the toy sings the closing phrase; its last note opens the dialog.
    const song = p.tune ? sfx.box.close(times.close / 1000, throatOf(picture(id)?.key ?? '')) : null;
    const later = (run: () => void, after: number) => window.setTimeout(() => this.h.current() === p && run(), after);
    later(() => (p.tune ? sfx.sweep() : sfx.gather()), times.close);
    later(() => {
      if (!p.tune) sfx.picture();
      native.haptic('win');
    }, Math.max(0, times.crisp - 70));
    let shown = false;
    const dialog = () => {
      if (shown || this.h.current() !== p) return;
      shown = true;
      this.hurry = null;
      this.dialog(p, stars, secs, lines, unlocked.length ? unlocked[unlocked.length - 1].id : '', pageFull);
      if (pageFull) {
        if (p.tune) sfx.box.cheer(0.9); // 3.0: after the last chord of the phrase, in the same key
        else window.setTimeout(() => sfx.win(), calm() ? 0 : 300);
      }
      if (review) {
        later(() => {
          // Only while the picture is still on show, and counted only when it is really asked.
          if (!this.h.ui.modalOpen) return;
          s.seen.review++;
          store.save();
          native.review();
        }, 1400);
      }
    };
    later(dialog, calm() ? times.end + 250 : Math.max(times.end + 120, song ? song.final * 1000 : 0));
    // Once the picture is there, a tap is enough to go on.
    this.hurry = null;
    later(() => {
      this.hurry = () => {
        this.hurry = null;
        if (shown || this.h.current() !== p) return; // the player left meanwhile
        view.skipFinale();
        dialog();
      };
    }, times.crisp + 350);
  }

  /**
   * 3.0: the phone taps along while the toy sings: `at` in ms from now. native.beat() takes at most
   * eight notes within 1.5 s, so the song goes there in handfuls.
   */
  private tapAlong(at: number[], later: (run: () => void, after: number) => void): void {
    const { native } = this.h;
    let hand: number[] = [];
    const send = () => {
      const notes = hand;
      if (notes.length) later(() => native.beat(notes.map((x) => x - notes[0])), notes[0]);
      hand = [];
    };
    for (const x of at) {
      if (hand.length && (hand.length >= 8 || x - hand[0] > 1400)) send();
      hand.push(x);
    }
    send();
  }

  /** 3.0: the tiles have closed up: the toy swells out of them, lands, sings the closing phrase; the dialog comes under it. */
  private wake(p: PicPlay, stars: number, secs: number, lines: string[], palette: string, pageFull: boolean, review: boolean, times: { close: number; crisp: number }): void {
    const { sfx, view, native, store } = this.h;
    const here = () => this.h.current() === p;
    const later = (run: () => void, after: number) => window.setTimeout(() => here() && run(), after);
    let shown = false;
    const dialog = () => {
      if (shown || !here()) return;
      shown = true;
      this.hurry = null;
      this.dialog(p, stars, secs, lines, palette, pageFull);
      if (pageFull && p.tune) sfx.box.cheer(0.9);
      if (review)
        later(() => {
          if (!this.h.ui.modalOpen) return;
          store.data.seen.review++;
          store.save();
          native.review();
        }, 2600);
    };
    const skip = () => {
      this.hurry = null;
      this.toy.finish();
      dialog();
    };
    later(() => sfx.sweep(), times.close);
    later(() => {
      const film = this.toy.start({
        picture: picture(p.n) as Picture,
        rect: view.pictureRect(),
        mouth: () => sfx.box.mouth(),
        alive: here,
        onLand: () => native.haptic('win'),
        onTap: skip,
        onLeave: () => view.mark('toy-away', false),
      });
      view.mark('toy-away', true);
      if (p.tune) {
        const song = sfx.box.close(film.sing / 1000, throatOf(picture(p.n)?.key ?? ''));
        this.tapAlong(closing(p.tune.tune).sounds.filter((x) => x.role === 'lead').map((x) => ((song ? song.start : film.sing / 1000) + x.at) * 1000), later);
      } else sfx.picture();
      later(dialog, film.sheet);
      this.hurry = skip;
    }, times.crisp);
  }

  /** 4.0.1 (last round): the result card of the picture that has just been won comes now (a tap on « pause » or « restart » during its finale). */
  hasten(): void {
    if (this.hurry) this.hurry();
  }

  private dialog(p: PicPlay, stars: number, secs: number, lines: string[], palette: string, pageFull = false): void {
    p.card = 0; // 4.0.1 (last round)
    const s = this.h.store.data;
    const id = p.n;
    // The picture is the reward: under it only the stars, the time and the page of the album, whose end is always near.
    const page = Math.floor((id - 1) / pageIds(0).length);
    // 3.0: a full page shows its six pictures instead of the bar.
    const lean = !p.friend && !!this.h.lean?.(); // 4.0.1
    if (lean) lines = [];
    const html = lean
      ? winHtml({ id, stars, secs: 0, page: 0, done: 0, of: 0 })
      : tuneLine(p.tune) + winHtml({ id, stars, secs, page: pageFull ? 0 : page + 1, done: pageDone(s, page), of: pageIds(page).length }) + (pageFull ? this.pageStrip(page) : '');
    const share: ModalAction = {
      label: t('pic.share.btn'),
      icon: ICON.share,
      keepOpen: true,
      run: () => this.share(id, stars, secs),
    };
    if (p.friend) {
      // A friend sent it: their result first, with the picture on top.
      const o = this.h.progress.friendModal({ kind: 'picture', n: id, day: 0, friend: p.friend }, stars, secs, lines);
      o.art = bigPicture(id);
      o.html = tuneLine(p.tune); // 3.0
      o.actions[0].run = share.run;
      this.show(o);
      return;
    }
    const wait = waiting(s);
    const coming = upcoming(s);
    if (!wait && coming && !lean) lines = [...lines, t('pic.album.at', { n: needLevel(coming) })];
    const go: ModalAction = wait && !lean
      ? { label: t('pic.win.next'), kind: 'primary', run: () => void this.open(wait) }
      : { label: lean ? t('rush.quit.stay') : t('home.level', { n: s.level }), kind: 'primary', run: () => this.h.nextLevel() };
    const actions: ModalAction[] = [go];
    if (!lean) {
      if (palette) actions.push({ label: t('win.try'), keepOpen: true, run: () => this.h.change({ palette }) });
      // 3.0: what else one can do stands side by side, small: the way on is the big button.
      actions.push({ ...share, tile: true });
      if (CARDS) actions.push({ label: t('card.toy.short'), icon: ICON.gift, tile: true, run: () => this.h.sendToy(picture(id)?.key ?? '') });
      actions.push({ label: t('pic.album'), icon: ICON.grid, tile: true, run: () => this.album() });
    }
    this.show({
      title: t('pic.win.title', { name: t('pic.name.' + (picture(id)?.key ?? '')) }),
      art: bigPicture(id),
      html,
      lines,
      actions,
      cls: 'pic-sheet pic-win' + (pageFull ? ' full-page' : ''),
      onDismiss: () => this.h.home(),
    });
  }

  /** 3.0: a whole page is painted: its six pictures and the prize, in the dialog of the last one. */
  private pageStrip(page: number): string {
    const of = pageIds(page);
    const all = of.map((id) => `<canvas data-pic="${id}" data-box="34"></canvas>`).join('');
    return `<div class="pic-page"><div class="pic-strip">${all}</div><p><b>${t('pic.page.done')}</b> ${ltr('💡+' + PAGE_HINTS)}</p></div>`;
  }

  /** Opens a dialog that holds pictures. */
  show(o: ModalOptions): void {
    this.h.ui.modal(o);
    drawThumbs(this.h.ui.sheetEl);
    this.toy.above(this.h.ui.sheetEl); // 3.0
  }

  share(id: number, stars: number, secs: number): void {
    const text = t('pic.share.text', { url: playLink(makeCode('picture', id, stars, secs)) });
    this.h.native.shareImage(this.cardUrl(id, stars, secs), text);
  }

  /** The share card as a PNG data URL ('' when it cannot be drawn: the text goes alone). */
  cardUrl(id: number, stars: number, secs: number): string {
    try {
      return pictureCard(id, { stars, secs, line: t('pic.card.line') }).toDataURL('image/png');
    } catch {
      return '';
    }
  }

  // ---- after a level -----------------------------------------------------------

  /** 3.0: a dialog after a level also says that picture `id` is open: its line, its shadow and the button that starts it. */
  offer(id: number): { line: string; art: string; action: ModalAction } {
    return {
      line: t('pic.win.opened'),
      art: shadowPicture(id),
      action: { label: t('pic.reveal'), kind: 'primary', icon: ICON_PICTURE, run: () => void this.open(id) },
    };
  }

  // ---- album ---------------------------------------------------------------------

  album(): void {
    const s = this.h.store.data;
    this.h.showAlbum();
    const el = this.h.ui.renderPage('album', t('pic.album'), chooserHtml(stepOf(s, 'pictures'), aboutRules) + albumHtml(s));
    bindChooser(el, (step) => {
      setStep(s, 'pictures', step);
      this.h.store.save();
      this.h.sfx.click();
    }, aboutRules);
    drawThumbs(el);
    el.querySelector('.album')?.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-id]') as HTMLElement | null;
      if (!b) return;
      this.h.sfx.unlock();
      const id = Number(b.dataset.id);
      const state = b.dataset.state;
      if (state !== 'done' || !s.settings.melodies) this.h.sfx.click(); // 3.0: else its toy sings
      if (state === 'done') this.big(id);
      else if (state === 'open') this.open(id);
      else this.h.ui.toast(t('pic.album.locked', { n: b.dataset.need ?? '' }));
    });
    // Seen now: the badges go away the next time.
    let top = s.picSeen;
    for (let id = 1; id <= PICTURE_COUNT; id++) if (el.querySelector(`[data-id="${id}"]:not([data-state="locked"])`)) top = Math.max(top, id);
    if (top !== s.picSeen) {
      s.picSeen = top;
      this.h.store.save();
    }
  }

  /** A painted picture of the album, big. 3.0: it sings its tune. */
  private big(id: number): void {
    const s = this.h.store.data;
    const stars = picStars(s, id);
    const secs = s.picBest[String(id)] ?? 0;
    const key = picture(id)?.key ?? '';
    const sings = s.settings.melodies;
    let stop = () => {};
    this.show({
      title: t('pic.name.' + key),
      art: bigPicture(id),
      html: (sings ? tuneButton(key) : '') + winHtml({ id, stars, secs, page: 0, done: 0, of: 0 }),
      actions: [
        {
          label: t('win.replay'),
          kind: 'primary',
          icon: ICON.restart,
          run: () => {
            stop();
            this.open(id);
          },
        },
        { label: t('pic.share.btn'), icon: ICON.share, keepOpen: true, run: () => this.share(id, stars, secs) },
        { label: t('common.close'), run: () => stop() },
      ],
      cls: 'pic-sheet',
      onDismiss: () => stop(),
    });
    // 3.0: the toy itself, on a small stand; a tap makes it giggle and sing
    this.toy.visit(key, {
      mouth: () => this.h.sfx.box.mouth(),
      alive: () => this.h.ui.modalOpen,
      poked: () => !this.h.sfx.box.performing && (this.h.ui.sheetEl.querySelector('.tune-play') as HTMLElement | null)?.click(),
    });
    this.toy.above(this.h.ui.sheetEl);
    if (sings) stop = toySings(this.h.ui.sheetEl, key, this.h.sfx.box, (on) => this.h.quiet(on));
  }

  // ---- hooks for the tests, the screenshots and the trailer (?debug) ----------------

  /** Plays free arrows at once until that share of the picture is painted (1: the last arrow flies out normally). */
  solve(fraction: number, tap: (id: number) => void): void {
    const p = this.h.current() as (PicPlay & { total: number }) | null;
    const paint = this.h.view.paint;
    if (!p || !paint) return;
    let last: Arrow | null = null;
    while (p.board.remaining > (fraction >= 1 ? 1 : 0) && paint.share < fraction) {
      const a = niceMove(p.board, last);
      if (!a) return;
      p.board.remove(a.id);
      paint.fill(a.cells);
      last = a;
    }
    this.h.ui.setProgress(1 - p.board.remaining / p.total);
    this.h.view.invalidate();
    if (fraction >= 1) {
      const a = niceMove(p.board, last);
      if (a) tap(a.id);
    }
  }

  /** Plays one arrow every `ms`, region after region, like a good player. Resolves when the board is empty. */
  solveSlow(ms: number, tap: (id: number) => void): Promise<void> {
    const p = this.h.current() as PicPlay | null;
    return new Promise((resolve) => {
      let last: Arrow | null = null;
      const step = () => {
        if (!p || this.h.current() !== p || !p.board.remaining) return resolve();
        const a = niceMove(p.board, last);
        if (!a) return resolve();
        last = a;
        tap(a.id);
        window.setTimeout(step, ms);
      };
      step();
    });
  }
}

/** Framed picture (win dialog button, home card). Drawn for this game, same stroke as icons.ts. */
export const ICON_PICTURE =
  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="m4 16.5 4.6-4.4 3.6 3.4 2.6-2.4 5.2 4.6"/><circle cx="15.4" cy="9" r="1.4" fill="currentColor" stroke="none"/></svg>';

/** Pace of the demo: one arrow, the finished picture on show, the change to the next one. */
const DEMO_MOVE = 520;
const DEMO_HOLD = 2300;
const DEMO_FADE = 380;

/** Behind the title of the home screen, a picture paints itself, then the next one. */
export class PictureDemo {
  private timer = 0;
  private board: Board | null = null;
  private last: Arrow | null = null;
  /** Which picture of the reserve is on. */
  private at = Math.floor(Math.random() * RESERVE_COUNT);
  /** Tests ask for a given picture. */
  force = 0;

  constructor(private readonly view: BoardView) {}

  get running(): boolean {
    return this.board !== null;
  }

  start(): void {
    this.stop();
    this.load();
  }

  stop(): void {
    window.clearTimeout(this.timer);
    this.timer = 0;
    this.board = null;
  }

  private wait(ms: number, run: () => void): void {
    const board = this.board;
    this.timer = window.setTimeout(() => {
      if (this.board === board && board) run();
    }, ms);
  }

  private load(): void {
    const level = makePicture(this.force || -(this.at + 1));
    this.at = (this.at + 1) % RESERVE_COUNT;
    const board = new Board(level);
    this.board = board;
    this.last = null;
    this.view.load(level, board);
    this.view.mark('demo-out', false);
    if (calm()) {
      // Nothing moves: a picture painted halfway says it all.
      while (this.view.paint && this.view.paint.share < 0.5) {
        const a = niceMove(board, this.last);
        if (!a) break;
        board.remove(a.id);
        this.view.paint.fill(a.cells);
        this.last = a;
      }
      this.view.invalidate();
      return;
    }
    this.wait(900, () => this.step());
  }

  private step(): void {
    const board = this.board as Board;
    if (document.hidden) return this.wait(1000, () => this.step());
    const a = niceMove(board, this.last);
    if (a) {
      const steps = board.probe(a.id).steps;
      board.remove(a.id);
      this.last = a;
      this.view.exit(a, steps);
      return this.wait(DEMO_MOVE, () => this.step());
    }
    const times = this.view.finishPicture();
    this.wait(times.end + DEMO_HOLD, () => {
      this.view.mark('demo-out', true);
      this.wait(DEMO_FADE, () => this.load());
    });
  }
}
