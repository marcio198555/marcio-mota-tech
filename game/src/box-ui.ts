// 4.0: what the player reads and presses around a box (box-play.ts): the question, how many arrows he used, the names
// to choose from, and the end.

import type { Sfx } from './audio';
import type { BoxShape } from './box';
import { BoxPlay } from './box-play';
import { throatOf } from './clayvoice';
import { t } from './i18n';
import { lite } from './lite';
import { mouth } from './musicbox';
import { PALETTES } from './palettes';
import { loadScene } from './toy-scene';
import { fetchToyData, toyStage } from './toy-show';
import { land3Of } from './land-of';
import { PURE_TUNE } from './pure-tune';
import { arrange, tuneOfPicture } from './tunes';

export interface Riddle {
  /** Who is inside. */
  key: string;
  /** The wrong names. */
  others: readonly string[];
  shape: BoxShape;
  seed: number;
  /** Address of the landscape. */
  land: string;
  night: boolean;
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
}

const CONFETTI = ['#FFD166', '#FF7F72', '#79CCFF', '#B5E352', '#D3BDFF', '#FFFFFF'];
/** The stones of the plain look, by the way an arrow points: ivory, sand, slate, night. */
const STONES = ['#EFEADF', '#CDBFA6', '#5F6E88', '#2C3042'];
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
  private won = false;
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
    const top = el('div', 'box-top');
    this.ask = el('div', 'box-ask', t(this.egg + '.who'));
    this.ask.setAttribute('role', 'status');
    this.tip = el('div', 'box-tip');
    if (riddle.title) top.append(el('div', 'box-level', riddle.title));
    top.append(this.ask, this.tip);
    this.count = el('div', 'box-count');
    this.bulb = el('button', 'box-bulb') as HTMLButtonElement;
    this.bulb.type = 'button';
    this.bulb.setAttribute('aria-label', t('game.hint'));
    this.bulb.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.8.7 1.3 1.5 1.3 2.4h5c0-.9.5-1.7 1.3-2.4A6 6 0 0 0 12 3Z"/></svg>';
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
      night: this.riddle.night ? 1 : 0,
      colors: this.riddle.pure ? this.riddle.stones ?? STONES : PALETTES[0].dark,
      round: this.riddle.round ?? 0,
      pure: this.riddle.pure,
      onOff: (nth, _piece, rush) => this.off(nth, rush),
      onBlocked: () => {
        this.blocked++;
        this.sfx.box.dull();
        this.sfx.knock();
        this.hooks.haptic('bump');
        this.say(t('box.blocked'));
      },
      onLand: () => {
        if (this.riddle.pure && this.won) return; // no toy lands there
        this.sfx.knock();
        this.hooks.haptic('tap');
        if (this.music === 'meadow' && !this.won) this.sfx.music.play({ 'prairie-bed': 1 }, 2.4); // the quiet bed under the riddle
      },
      onTurn: () => this.first && this.play?.used === 0 && this.say(t('box.tap')),
      onFree: () => this.freed(),
      onPoke: () => this.sfx.click(),
      onPeek: () => this.hooks.haptic('tap'),
      mouth,
    });
    this.play = play;
    this.total = play.board.pieces.length;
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
    const p = this.play;
    if (!p) return;
    const r = this.root.getBoundingClientRect();
    const a = this.root.querySelector('.box-top')?.getBoundingClientRect();
    const y = (a ? a.bottom - r.top : 90) + 56;
    const low = r.height - 112;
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

  private say(text: string): void {
    this.tip.textContent = text;
    this.tip.classList.remove('on');
    void this.tip.offsetWidth;
    this.tip.classList.add('on');
  }

  private hint(): void {
    this.sfx.unlock();
    if (this.won) return;
    this.hints++;
    this.sfx.hint();
    this.play?.hint();
  }

  private off(nth: number, rush: boolean): void {
    const plan = this.sfx.box.tap(nth);
    if (this.music) this.sfx.music.duck();
    if (plan) this.hooks.beat(plan.wait.map((x) => x * 1000));
    else this.hooks.haptic('tap');
    if (rush) return;
    const n = this.play?.used ?? nth + 1;
    this.count.textContent = n === 1 ? t('box.used.1') : t('box.used', { n });
    this.count.classList.add('on');
    if (!this.began) this.began = performance.now();
    if (this.first && n === 2) this.say(t('box.hold'));
    if (this.riddle.pure) {
      if (this.play && this.play.board.left === 0) this.win(true); // nothing to guess: the last arrow frees the crystal
      return;
    }
    if (n === 1) this.showNames();
    if (this.play && this.play.board.left === 0) this.win(false);
  }

  private showNames(): void {
    if (this.names.childElementCount) return;
    const all = [this.riddle.key, ...this.riddle.others].map((k) => ({ k, name: t('pic.name.' + k) }));
    all.sort((a, b) => a.name.localeCompare(b.name));
    for (const { k, name } of all) {
      const b = el('button', 'box-name', name) as HTMLButtonElement;
      b.type = 'button';
      b.onclick = () => this.guess(k, b);
      this.names.append(b);
    }
    void this.names.offsetWidth;
    this.names.classList.add('on');
    this.say(t('box.guess'));
  }

  private guess(key: string, b: HTMLButtonElement): void {
    this.sfx.unlock();
    if (this.won || b.disabled) return;
    if (key === this.riddle.key) {
      b.classList.add('yes');
      return this.win(true);
    }
    this.wrong++;
    b.disabled = true;
    b.classList.add('no');
    this.sfx.bump();
    this.hooks.haptic('bump');
    this.play?.life.poke(0, 0);
    this.say(t(this.egg + '.no'));
  }

  /** Three stars for a look through a small hole, one when the box was nearly empty. */
  get stars(): number {
    const p = this.play;
    if (!p) return 1;
    if (this.riddle.pure) return Math.max(1, 3 - Math.min(2, this.blocked + this.hints)); // three for a way without a slip
    const share = p.used / this.total;
    return Math.max(1, (share <= 0.24 ? 3 : share <= 0.5 ? 2 : 1) - this.wrong);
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
    if (!guessed) this.wrong = 9;
    p.release();
  }

  private freed(): void {
    const p = this.play;
    if (!p) return;
    const pure = !!this.riddle.pure;
    this.hooks.done?.(this.stars);
    if (!pure) p.confetti(CONFETTI, lite() ? 0 : 100); // (in the plain look the crystal itself is the feast)
    this.hooks.haptic('win');
    if (!pure) this.sfx.box.close(0.25, throatOf(this.riddle.key)); // (the plain look has its own closing chord)
    else this.sfx.box.hush(0.6);
    if (this.music === 'meadow' && !lite()) window.setTimeout(() => !this.gone && this.sfx.music.play({ 'prairie-theme': 0.9 }, 2.4), 2600); // after its song
    const n = p.used;
    const name = t('pic.name.' + this.riddle.key);
    this.ask.textContent = pure ? t('pure.done') : t('box.yes', { name });
    const stars = el('div', 'box-stars');
    for (let i = 0; i < 3; i++) stars.append(el('i', i < this.stars ? 'got' : ''));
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
      this.hooks.next(this.stars);
    };
    this.names.replaceChildren(next);
    window.setTimeout(() => !this.gone && this.names.classList.add('on'), 1300);
  }

  close(): void {
    if (this.gone) return;
    this.gone = true;
    window.clearInterval(this.timer);
    window.removeEventListener('resize', this.layout);
    this.play?.dispose();
    this.play = null;
    this.sfx.box.hush(0.4);
    this.root.remove();
  }
}
