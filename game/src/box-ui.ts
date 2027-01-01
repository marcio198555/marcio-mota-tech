// 4.0: what the player reads and presses around a box (box-play.ts): the question, how many arrows he used, the names
// to choose from, and the end.

import type { Sfx } from './audio';
import { eggRowHtml, gemRowHtml } from './journey3';
import type { BoxShape } from './box';
import { BoxPlay } from './box-play';
import { throatOf } from './clayvoice';
import { t } from './i18n';
import { lite } from './lite';
import { mouth } from './musicbox';
import { PALETTES } from './palettes';
import { sign } from './signs';
import { loadScene } from './toy-scene';
import { fetchToyData, toyStage } from './toy-show';
import { skinOf } from './egg-way';
import { land3Left, land3Of } from './land-of';
import { PURE_TUNE } from './pure-tune';
import { arrange, tuneOfPicture } from './tunes';

export interface Riddle {
  /** Who is inside. */
  key: string;
  /** The wrong names. */
  others: readonly string[];
  /** 4.0.2: a thing is inside: the question is « what is in the egg? ». */
  what?: boolean;
  shape: BoxShape;
  seed: number;
  /** Address of the landscape. */
  land: string;
  night: boolean;
  /** 5.0: a picture for the moment before the land is there. */
  far?: string;
  /** 4.0: the same land in real 3D ('meadow'), where it exists. */
  land3?: string;
  /** 4.0: how round the box is (0 = a box, 1 = an egg). */
  round?: number;
  /** 4.0: the plain look for the players who love the puzzle itself: a ball of stone, arrows of gold, a crystal, no toy to guess. */
  pure?: boolean;
  /** 4.0: the stones of the plain look, by the way an arrow points (journey3.ts STONES). */
  stones?: readonly string[];
  /** 4.0: a line above the question: the level and how hard it is. */
  title?: string;
  /** 4.0.1: the player left this board half done: it opens as he left it. */
  kept?: Kept | null;
  /** 4.0.1, plain look: the colour of the crystal inside and its cut (every level frees another one). */
  gem?: string;
  gemCut?: number;
  /** 4.0.2: the number of the level (plain look: the crystal it frees is the n-th of the collection). */
  n?: number;
  /** 4.0.2: a try-out from the flat game: at its end a second button leads back there. */
  trial?: boolean;
  /** 4.0.1: the hard boards of the family look: three blocked arrows cost a star. */
  strict?: boolean;
  /** 4.0.1 (second round): so many blocked arrows cost a star (0: none do). Instead of `strict`. */
  slipEvery?: number;
  /** 4.0.1 (second round): one of the first eggs: the line under the question says how the stars are won. */
  early?: boolean;
}

/** 4.0.1: what there is to know of a board under way. */
export interface Kept {
  off: number[];
  blocked: number;
  hints: number;
  no: string[];
  secs: number;
}

const CONFETTI = ['#FFD166', '#FF7F72', '#79CCFF', '#B5E352', '#D3BDFF', '#FFFFFF'];
/** 4.0.1: the feast of the plain look. */
const GOLD_DUST = ['#E8C46E', '#F3E6C4', '#FFFFFF', '#C99A3C', '#9FB4E8'];
/** The stones of the plain look, by the way an arrow points: ivory, sand, slate, night. */
const STONES = ['#9FA9BC', '#75839E', '#4D5B7A', '#2A3048']; // (last round) as the first set of journey3.ts
const el = (tag: string, cls: string, text = ''): HTMLElement => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export interface BoxHooks {
  haptic(kind: 'tap' | 'bump' | 'win'): void;
  beat(at: number[]): void;
  /** The player wants to go on. `stars`: 1 to 3. */
  next(stars: number): void;
  /** 4.0: the player leaves the board (a button at the top left, if this is given). */
  home?(): void;
  /** 4.0: the board is won (before the player presses « next »): the moment to keep his stars. */
  done?(stars: number): void;
  /** 4.0.1: the board as it is now, after each step of the player: kept, so that he can leave and come back. */
  mark?(k: Kept): void;
}

/** Half tones that bring a song from its key to C major (or to A minor, which lives on the same notes). */
function toC(key: string): number {
  const m = /^([A-G])([#b]?)(m?)$/.exec(key);
  if (!m) return 0;
  const at = ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 } as Record<string, number>)[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const d = (((m[3] ? 9 : 0) - at) % 12 + 12) % 12;
  return d > 6 ? d - 12 : d;
}

/** One riddle on the screen, from the box that falls onto the ground to the button « next ». */
export class BoxScreen {
  play: BoxPlay | null = null;
  readonly root: HTMLElement;
  private readonly ask: HTMLElement;
  private readonly tip: HTMLElement;
  private readonly count: HTMLElement;
  private readonly names: HTMLElement;
  private readonly bulb: HTMLButtonElement;
  /** 4.0: 'egg' when the box is round: then the texts say egg. */
  private get egg(): string {
    return this.riddle.pure ? 'pure' : (this.riddle.round ?? 0) > 0.5 ? 'egg' : 'box';
  }
  /** 4.0, plain look: arrows that were blocked, hints taken, and when the first arrow left. */
  private blocked = 0;
  private hints = 0;
  private began = 0;
  /** 4.0: which music plays under this riddle ('' = none). */
  private music = '';
  private wrong = 0;
  /** (second round) the last arrow left before any right name: the egg is open, nothing was guessed. */
  private cleared = false;
  private won = false;
  /** 4.0.1: the arrows the player took off, in his order, and the names he tried in vain. */
  private offs: number[] = [];
  private bad: string[] = [];
  /** 4.0.1: the stars of the win, fixed at the moment of the win. */
  private kept = 0;
  /** 4.0.1: the stars a right name is worth now, above the names. */
  private worth: HTMLElement | null = null;
  /** 4.0.2: the same stars beside the level, there from the start. */
  private now: HTMLElement | null = null;
  private total = 0;
  private timer = 0;
  private gone = false;

  constructor(
    host: HTMLElement,
    private readonly sfx: Sfx,
    private readonly riddle: Riddle,
    private readonly hooks: BoxHooks,
    private readonly first: boolean,
  ) {
    this.root = el('div', riddle.pure ? 'box-page pure' : 'box-page');
    if (riddle.far && !riddle.pure) {
      // 5.0: the painted land that looks like the one that is coming, with the egg on its way
      const far = el('div', 'box-far');
      far.innerHTML = `<i></i>${sign('egg')}`;
      (far.firstChild as HTMLElement).style.backgroundImage = `url(${riddle.far})`;
      far.setAttribute('aria-hidden', 'true');
      this.root.append(far);
    }
    const top = el('div', 'box-top');
    this.ask = el('div', 'box-ask', t(riddle.what && this.egg === 'egg' ? 'egg.what' : this.egg + '.who'));
    this.ask.setAttribute('role', 'status');
    this.tip = el('div', 'box-tip');
    if (riddle.title) {
      // 4.0.2: the stars the player holds at this moment stand beside the level from the first second, in both styles
      // (a reviewer, twice: « no mistake counter is visible in 3D until a line of text appears »)
      const chip = el('div', 'box-level');
      chip.append(el('span', 'box-title', riddle.title));
      const now = el('span', 'box-now');
      now.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 3; i++) now.append(el('i', 'got'));
      chip.append(now);
      this.now = now;
      top.append(chip);
    }
    top.append(this.ask, this.tip);
    this.count = el('div', 'box-count');
    this.bulb = el('button', 'box-bulb') as HTMLButtonElement;
    this.bulb.type = 'button';
    this.bulb.setAttribute('aria-label', t('game.hint'));
    this.bulb.innerHTML = sign('hint', '', !!riddle.pure);
    this.bulb.onclick = () => this.hint();
    this.names = el('div', 'box-names');
    this.root.append(top, this.count, this.bulb, this.names);
    if (hooks.home) {
      const back = el('button', 'box-back') as HTMLButtonElement;
      back.type = 'button';
      back.setAttribute('aria-label', t('common.back'));
      back.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
      back.onclick = () => hooks.home?.();
      this.root.append(back);
    }
    host.append(this.root);
  }

  /** Loads the toy and its land, then lets the box fall. False: this phone cannot show it. */
  async open(): Promise<boolean> {
    const stage = toyStage();
    if (!stage) return this.no('no stage');
    const [data, land3] = await Promise.all([fetchToyData(this.riddle.key), this.riddle.land3 ? land3Of(stage, this.riddle.land3) : null]);
    const scene = land3 || this.riddle.pure ? null : await loadScene(this.riddle.land, this.riddle.night);
    if (!data) return this.no('no toy');
    if (this.gone) return this.no('closed');
    if (!stage.ready(true)) return this.no(stage.gl.isContextLost() ? 'stage: context lost' : 'stage not ready');
    const play = new BoxPlay(this.root, stage, {
      shape: this.riddle.shape,
      seed: this.riddle.seed,
      data,
      scene,
      land3,
      skin: land3 && this.riddle.land3 ? skinOf(this.riddle.land3) : 'clay',
      night: this.riddle.night ? 1 : 0,
      colors: this.riddle.pure ? this.riddle.stones ?? STONES : PALETTES[0].dark,
      round: this.riddle.round ?? 0,
      pure: this.riddle.pure,
      gem: this.riddle.gem,
      gemCut: this.riddle.gemCut,
      onOff: (nth, piece, rush) => this.off(nth, piece, rush),
      onBlocked: () => {
        const before = this.stars;
        this.blocked++;
        this.sfx.box.dull();
        this.sfx.knock();
        this.hooks.haptic('bump');
        // (second round) the blocked arrow that costs a star says so: « 5 blocked arrows », and the star jumps
        // (last round: also while the row of stars is not on the screen yet, on a hard egg: the star is lost all the same)
        const cost = !this.riddle.pure && this.stars < before;
        this.say(cost ? `${t('pure.slips', { n: this.blocked })}\u00a0: −1\u00a0★` : t('box.blocked')); // (4.0.2: its signs stay together)
        this.worthNow();
        this.mark();
      },
      onLand: () => {
        if (this.riddle.pure && this.won) return; // no toy lands there
        this.sfx.knock();
        this.hooks.haptic('tap');
        if (this.music === 'meadow' && !this.won) this.sfx.music.play({ 'prairie-bed': 1 }, 2.4); // the quiet bed under the riddle
      },
      onTurn: () => this.first && this.play?.used === 0 && this.say(t('box.tap')),
      onFree: () => this.freed(),
      onPoke: () => (this.won ? this.sfx.isle('giggle', 0.5, this.riddle.key) : this.sfx.click()), // 5.0: found, it laughs with its own voice
      onPeek: () => this.hooks.haptic('tap'),
      mouth,
    });
    this.play = play;
    this.total = play.board.pieces.length;
    // 4.0.1: a board the player had left comes back as he left it
    const k = this.riddle.kept;
    const back = k && k.off.length ? play.restore(k.off) : 0;
    // (second round: blocked arrows and lamps from before the first arrow count too: leaving must not wipe them)
    if (k && (back > 0 || !k.off.length)) {
      this.offs = k.off.slice(0, back);
      this.blocked = k.blocked;
      this.hints = k.hints;
      this.bad = k.no.filter((x) => this.riddle.others.includes(x));
      this.wrong = this.bad.length;
      this.began = performance.now() - k.secs * 1000;
      if (back > 0) {
        this.count.textContent = back === 1 ? t('box.used.1') : t('box.used', { n: back });
        this.count.classList.add('on');
        if (!this.riddle.pure) this.showNames(true);
      }
    }
    this.worthNow(); // 4.0.2: the stars beside the level (a board that comes back may have lost some already)
    // The arrows of the plain look play our own five notes; in the meadow they play their song in C, so that it
    // fits the music that plays under it (soundtrack.ts).
    const song = tuneOfPicture(this.riddle.key);
    const tune = this.riddle.pure ? PURE_TUNE : land3 ? { ...song, up: song.up + toC(song.key) } : song;
    this.sfx.box.start(arrange(tune, this.total));
    this.music = this.riddle.pure ? 'pure' : land3 ? 'meadow' : '';
    if (this.music === 'pure') this.sfx.music.play({ 'pur-theme': 0.8 });
    else if (this.music) this.sfx.music.play(lite() ? { 'prairie-bed': 1 } : { 'prairie-theme': 0.9 }); // the theme while the camera flies in
    this.layout();
    window.addEventListener('resize', this.layout);
    const c = stage.canvas;
    c.style.opacity = '0';
    void c.offsetWidth;
    c.style.opacity = '1';
    play.play();
    if (this.first) this.say(t(this.egg + '.turn'));
    this.timer = window.setInterval(() => this.nudge(), 1000);
    return true;
  }

  /** Why the box could not open (told on the page of the try). */
  why = '';
  private no(why: string): false {
    this.why = why;
    return false;
  }

  private readonly layout = (): void => {
    if (this.names?.classList.contains('on')) this.fitNames(); // (another width: the names are fitted again)
    const p = this.play;
    if (!p) return;
    const r = this.root.getBoundingClientRect();
    const a = this.root.querySelector('.box-top')?.getBoundingClientRect();
    const y = (a ? a.bottom - r.top : 90) + 30;
    // 5.0: below, the three answers with their pictures, and the strip with the number of arrows above them
    const low = r.height - (this.riddle.pure ? 104 : r.width > r.height ? 132 : Math.min(72, Math.max(38, r.height * 0.08)) + 96);
    p.space(y, Math.max(160, low - y));
  };

  /** A player who does not move gets a hint of what he can do. */
  private nudge(): void {
    const p = this.play;
    if (!p || this.won || !p.open) return;
    if (this.first && p.used === 0 && p.waiting > 4) {
      p.hint();
      this.say(t('box.tap'));
    }
  }

  /** `long`: a line the player should have the time to read twice (how the stars are won). */
  private say(text: string, long = false): void {
    this.tip.textContent = text;
    this.tip.classList.remove('on', 'long', 'stay');
    void this.tip.offsetWidth;
    this.tip.classList.add('on');
    // (a long line stays until the next thing has to be said: how the stars are won must not slip by)
    if (long) this.tip.classList.add('long', 'stay');
  }

  private hint(): void {
    this.sfx.unlock();
    if (this.won) return;
    this.hints++;
    this.sfx.hint();
    this.play?.hint();
    this.worthNow();
    this.mark();
  }

  private off(nth: number, piece: number, rush: boolean): void {
    const plan = this.sfx.box.tap(nth);
    if (this.music) this.sfx.music.duck();
    if (plan) this.hooks.beat(plan.wait.map((x) => x * 1000));
    else this.hooks.haptic('tap');
    if (rush) return;
    const n = this.play?.used ?? nth + 1;
    this.count.textContent = n === 1 ? t('box.used.1') : t('box.used', { n });
    this.count.classList.add('on');
    if (!this.began) this.began = performance.now();
    this.offs.push(piece);
    this.worthNow();
    this.mark(); // (before a win: the win wipes it)
    // (second round) in the first eggs the line about the stars has the screen first; « hold an arrow » comes a little later
    if (this.first && n === (this.riddle.early ? 4 : 2)) this.say(t('box.hold'));
    if (this.riddle.pure) {
      // 4.0.2: in the first balls a line says how the stars are kept (a reviewer: « the stars mean something else in
      // each style: say it beside them »)
      if (n === 1 && this.riddle.early) this.say(t('pure.early'), true);
      if (this.play && this.play.board.left === 0) this.win(true); // nothing to guess: the last arrow frees the crystal
      return;
    }
    if (n === 1) this.showNames();
    if (this.play && this.play.board.left === 0) this.win(false);
  }

  private showNames(quiet = false): void {
    if (this.names.childElementCount) return;
    // 4.0.1: what a right name is worth now: the stars go out one by one as the egg opens.
    // 4.0.2: they stand beside the level, at the top, from the first second; a second row above the names said the
    // same thing twice (a reviewer). Only a board without that line at the top still gets its row here.
    if (!this.now) {
      const worth = el('div', 'box-stars box-worth');
      for (let i = 0; i < 3; i++) worth.append(el('i', ''));
      this.names.append(worth);
      this.worth = worth;
    }
    const all = [this.riddle.key, ...this.riddle.others].map((k) => ({ k, name: t('pic.name.' + k) }));
    all.sort((a, b) => a.name.localeCompare(b.name));
    for (const { k, name } of all) {
      // 5.0: every answer with its picture: also for a player who cannot read yet
      const b = el('button', 'box-name') as HTMLButtonElement;
      const pic = new Image();
      pic.src = `assets/pics/t/${k}.webp`;
      pic.alt = '';
      pic.draggable = false;
      b.append(pic, el('span', '', name));
      b.type = 'button';
      b.onclick = () => this.guess(k, b);
      if (this.bad.includes(k)) {
        b.disabled = true;
        b.classList.add('no');
      }
      this.names.append(b);
    }
    void this.names.offsetWidth;
    this.names.classList.add('on');
    this.fitNames();
    this.worthNow();
    // (second round) in the first eggs the line says how the stars are won: a name given early is worth more
    if (!quiet) this.say(t(this.riddle.early ? 'egg.early' : this.riddle.what ? 'box.guess.what' : 'box.guess'), !!this.riddle.early); // (4.0.2: « what » for a thing)
  }

  /** 4.0.1 (second round): a name never breaks inside a word: on a narrow phone a long one is written smaller. */
  private fitNames(): void {
    for (const b of this.names.querySelectorAll<HTMLElement>('.box-name:not(.next)')) {
      // the name as it is written, with the places where it may break (« gre·nouille »), and as one piece per word
      const w = b.querySelector('span'); // (5.0: beside its picture)
      if (!w) continue;
      const full = b.dataset.name ?? (b.dataset.name = w.textContent ?? '');
      const plain = full.replace(/\u00ad/g, '');
      const rects = (): DOMRect[] => {
        const r = document.createRange();
        r.selectNodeContents(w);
        return [...r.getClientRects()];
      };
      // (4.0.2, third round) the room for the words is the button without its padding: `scrollWidth` alone only said
      // « too wide » once the words had run through the padding to the very edge (« Une grenouille », « Eine Kamera »
      // stood from edge to edge: a reviewer who played)
      const room = (): number => {
        const c = getComputedStyle(b);
        return b.clientWidth - (parseFloat(c.paddingLeft) || 0) - (parseFloat(c.paddingRight) || 0);
      };
      const wide = (): boolean => b.scrollWidth > b.clientWidth + 1 || rects().some((x) => x.width > room() + 0.5);
      const lines = (): number => new Set(rects().map((x) => Math.round(x.top))).size;
      // on one line if it fits there, a little smaller if need be
      w.textContent = plain;
      b.style.fontSize = '';
      b.style.whiteSpace = 'nowrap';
      const base = parseFloat(getComputedStyle(b).fontSize) || 16;
      let px = base;
      // (4.0.2: down to 15 px only, it was 13: on two lines a long name has air)
      while (px > 15 && wide()) b.style.fontSize = (px -= 0.5) + 'px';
      if (!wide()) continue;
      // else on two lines, broken BETWEEN its words (third round: with its soft hyphens in, the browser filled the
      // first line and wrote « Une gre- / nouille »), a little smaller while one word alone is too wide
      b.style.whiteSpace = '';
      b.style.fontSize = '';
      px = base;
      while (px > 13 && (wide() || lines() > 2)) b.style.fontSize = (px -= 0.5) + 'px';
      if (!wide() && lines() <= 2) continue;
      // else where the name itself allows it (« champi-gnon »)
      w.textContent = full;
      b.style.fontSize = '';
      px = base;
      while (px > 13 && (wide() || lines() > 2)) b.style.fontSize = (px -= 0.5) + 'px';
      if (!wide() && lines() <= 2) continue;
      // else on three lines (« Der / Weihnachts- / mann », « Un / bonhomme / de neige »): letters of a readable size on
      // three lines, not tiny ones on two (a reviewer: such a name was half as big as its neighbours; 19 of the 1220
      // names of all languages on a phone 360 px wide)
      px = Math.min(base, 14.5);
      b.style.fontSize = px + 'px';
      while (px > 10 && (wide() || lines() > 3)) b.style.fontSize = (px -= 0.5) + 'px';
    }
  }

  /** 4.0.1: the stars a right name is worth at this moment. */
  private worthNow(): void {
    if (this.won) return;
    const n = this.stars;
    for (const w of [this.worth, this.now]) {
      if (!w) continue;
      [...w.children].forEach((c, i) => {
        const had = c.classList.contains('got');
        c.classList.toggle('got', i < n);
        // (second round) a star that goes out says so: it jumps and falls (the eye is on the egg, not on this row)
        if (had && i >= n) {
          c.classList.remove('lost');
          void (c as HTMLElement).offsetWidth;
          c.classList.add('lost');
        }
      });
    }
  }

  /** 4.0.1: the board as it is now is kept: the player can leave and find it again. */
  private mark(): void {
    if (this.won || (!this.offs.length && !this.blocked && !this.hints && !this.bad.length)) return;
    this.hooks.mark?.({
      off: this.offs.slice(),
      blocked: this.blocked,
      hints: this.hints,
      no: this.bad.slice(),
      secs: this.began ? Math.round((performance.now() - this.began) / 1000) : 0,
    });
  }

  private guess(key: string, b: HTMLButtonElement): void {
    this.sfx.unlock();
    if (this.won || b.disabled) return;
    if (key === this.riddle.key) {
      b.classList.add('yes');
      return this.win(true);
    }
    this.wrong++;
    this.bad.push(key);
    b.disabled = true;
    b.classList.add('no');
    this.sfx.bump();
    this.hooks.haptic('bump');
    this.play?.life.poke(0, 0);
    this.say(t(this.egg + '.no'));
    this.worthNow();
    this.mark();
  }

  /** Three stars for a look through a small hole, one when the box was nearly empty. */
  get stars(): number {
    const p = this.play;
    if (!p) return 1;
    if (this.riddle.pure) return Math.max(1, 3 - Math.min(2, this.blocked + this.hints)); // three for a way without a slip
    // (second round) the whole egg opened without a name: two stars for a way without any slip, one otherwise
    if (this.cleared) return this.wrong === 0 && this.blocked === 0 ? 2 : 1;
    const share = p.used / this.total;
    // 4.0.1: blocked arrows cost a star: three of them on the hard boards, five on the medium ones, none on the easy ones
    const every = this.riddle.slipEvery ?? (this.riddle.strict ? 3 : 0);
    const slips = every ? Math.floor(this.blocked / every) : 0;
    return Math.max(1, (share <= 0.24 ? 3 : share <= 0.5 ? 2 : 1) - this.wrong - slips);
  }

  private win(guessed: boolean): void {
    if (this.won) return;
    this.won = true;
    const p = this.play;
    if (!p) return;
    this.names.classList.remove('on');
    this.bulb.classList.add('off');
    this.count.classList.remove('on');
    this.tip.classList.remove('on');
    this.ask.classList.add('off');
    this.sfx.reveal();
    if (this.music === 'pure') this.sfx.music.once('pur-win', 0.9);
    else if (this.music && guessed) this.sfx.music.once('prairie-win', 0.7);
    if (!guessed) this.cleared = true;
    // 4.0.1: the win is kept at this very moment: a player who leaves during the feast has still won
    this.kept = this.stars;
    if (this.now) [...this.now.children].forEach((c, i) => c.classList.toggle('got', i < this.kept)); // 4.0.2
    this.worth = null;
    this.hooks.done?.(this.kept);
    p.release();
  }

  private freed(): void {
    const p = this.play;
    if (!p) return;
    const pure = !!this.riddle.pure;
    if (!pure) p.confetti(CONFETTI, lite() ? 0 : 100);
    else {
      // 4.0.1: the crystal has its feast too: gold dust, a breathing glow and little stars that twinkle around it
      p.confetti(GOLD_DUST, lite() ? 0 : 70);
      const shine = el('div', 'box-shine');
      shine.setAttribute('aria-hidden', 'true');
      if (this.riddle.gem) shine.style.setProperty('--gem', this.riddle.gem);
      for (let i = 0; i < 8; i++) shine.append(el('i', ''));
      this.root.append(shine);
    }
    // 4.0.2: what was freed joins the others: the row of his crystals, or of his eggs, the new one popping in
    if (this.riddle.n) {
      const gems = el('div', 'box-gems');
      gems.innerHTML = pure ? gemRowHtml(this.riddle.n, true) : eggRowHtml(this.riddle.n, true);
      this.root.append(gems);
      window.setTimeout(() => !this.gone && gems.classList.add('on'), pure ? 1500 : 2200);
    }
    this.hooks.haptic('win');
    if (!pure) this.sfx.box.close(0.25, throatOf(this.riddle.key)); // (the plain look has its own closing chord)
    else this.sfx.box.hush(0.6);
    if (this.music === 'meadow' && !lite()) window.setTimeout(() => !this.gone && this.sfx.music.play({ 'prairie-theme': 0.9 }, 2.4), 2600); // after its song
    const n = p.used;
    const name = t('pic.name.' + this.riddle.key);
    this.ask.textContent = pure ? t('pure.done') : t('box.yes', { name });
    const stars = el('div', 'box-stars');
    for (let i = 0; i < 3; i++) stars.append(el('i', i < this.kept ? 'got' : ''));
    this.ask.prepend(stars);
    this.ask.classList.remove('off');
    this.ask.classList.add('box-done');
    if (pure) {
      const s = Math.max(1, Math.round((performance.now() - this.began) / 1000));
      const time = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      const slips = this.blocked === 0 ? t('pure.clean') : this.blocked === 1 ? t('pure.slips.1') : t('pure.slips', { n: this.blocked });
      this.tip.textContent = `${t('box.used', { n })} · ${time} · ${slips}`;
    } else this.tip.textContent = n === 1 ? t('box.found.1') : t('box.found', { n });
    this.tip.classList.add('on', 'stay');
    const next = el('button', 'box-name next', t(this.egg + '.next')) as HTMLButtonElement;
    next.type = 'button';
    next.onclick = () => {
      this.sfx.click();
      this.hooks.next(this.kept);
    };
    this.names.replaceChildren(next);
    // 4.0.2: a try-out: « next egg » makes the 3D his view; the way back to the flat game has a button of its own
    // (a reviewer: « the end of the try-out offers only the next egg and a small arrow »)
    if (this.riddle.trial && this.hooks.home) {
      const back = el('button', 'box-name back', t('common.back')) as HTMLButtonElement;
      back.type = 'button';
      back.onclick = () => {
        this.sfx.click();
        this.hooks.home?.();
      };
      this.names.append(back);
    }
    window.setTimeout(() => !this.gone && this.names.classList.add('on'), 1300);
  }

  close(): void {
    if (this.gone) return;
    this.gone = true;
    window.clearInterval(this.timer);
    window.removeEventListener('resize', this.layout);
    this.play?.dispose();
    this.play = null;
    land3Left();
    this.sfx.box.hush(0.4);
    this.root.remove();
  }
}
