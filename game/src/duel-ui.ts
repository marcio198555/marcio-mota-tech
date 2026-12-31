// 5.0: the screen of a duel (rules: duel.ts, the living toys: duel-stage.ts, what comes before and after: mode-duel.ts).
//
// Two friends on one phone: each has his half, the upper one is turned round, the toys race on the bar in the middle.
// Alone against a toy, or against the race of a friend: the toys stand on their stage above, the board is below.

import type { Sfx } from './audio';
import { CHAIN, COVER_MS, FREEZE_MS, Ghost, Live, Player, RACE_BOARDS, STUN_MS, Side, WINS, YIELD, RANK_STARS, duelLevel, moveCode, raceMs, rankOf } from './duel';
import type { Move, Race, Rival, Size } from './duel';
import { DuelStage } from './duel-stage';
import { ClayArrows } from './gl';
import { t } from './i18n';
import { ICON } from './icons';
import { lite } from './lite';
import { calm } from './motion';
import type { Wire } from './online';
import { tones } from './relief';
import { hash32 } from './rng';
import { BoardView } from './view';
import type { Theme } from './view';

export interface ArenaHost {
  host: HTMLElement;
  sfx: Sfx;
  haptic(kind: 'tap' | 'bump' | 'win'): void;
  /** The colours of the arrows, as in the whole game. */
  theme: Theme;
  /** ... on a board made of the stuff of a land. */
  wear?: (land: string) => Theme;
  mono: boolean;
  /** Arrows in 3D (false: flat ones), and tests that read the canvas. */
  clay: boolean;
  keep: boolean;
  pure: boolean;
  night: boolean;
}

export type Foe =
  | { kind: 'pair' }
  | { kind: 'toy'; rival: Rival; pace: number }
  | { kind: 'race' }
  | { kind: 'ghost'; race: Race }
  /** Somebody far away, at this very moment. */
  | { kind: 'live'; wire: Wire };

export interface Setup {
  foe: Foe;
  seed: number;
  /** Toys and names of both: the player first (on one phone: the one who sits below). */
  toys: [string, string];
  names: [string, string];
  /** Sizes of the boards, for each of the two. */
  sizes: [Size, Size];
  land: string;
  /** What kind of race it is, in one or two words above the board: « live », « recorded ». */
  tag?: { text: string; live: boolean };
  /** Their ranks in the online duel (0: none is shown). */
  ranks?: [number, number];
  /** On one phone: the lands of the two halves, the duels won in this sitting, the toys to choose from. */
  lands?: [string, string];
  score?: [number, number];
  choice?: readonly string[];
  nameOf?: (toy: string) => string;
}

export interface Outcome {
  won: boolean;
  /** Rounds won by each. */
  rounds: [number, number];
  /** Longest chain of the player, blocked arrows he touched. */
  best: number;
  slips: number;
  /** What he played, for a friend (null on one phone). */
  race: Race | null;
  ms: number;
  /** Against somebody far away: when he had emptied his last board (-1: he had not), and how it ended: he left, or my connection broke. */
  his: number;
  how: 'race' | 'left' | 'cut';
  /** How much of all boards both had emptied at the end (0 to 1). */
  parts: [number, number];
}

export interface EndCard {
  title: string;
  stars?: number;
  lines: string[];
  /** A rank before and after (online duel). */
  rank?: { from: number; to: number };
  /** A small line that may change while the card is there. */
  note?: string;
  /** Gestures for the other one. */
  moods?: boolean;
  buttons: { label: string; icon?: string; main?: boolean; off?: boolean; run: () => void }[];
}

export interface ArenaHooks {
  /** The duel is over: what stands on the card at the end. */
  over(o: Outcome): EndCard;
  /** On one phone: a choice made on the ready page (kept for the next time). */
  chose(i: 0 | 1, toy: string, size: Size): void;
  again(): void;
  leave(): void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, html = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};
export const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.4 2.95 6 6.6.95-4.8 4.65 1.15 6.6L12 17.5l-5.9 3.1 1.15-6.6-4.8-4.65 6.6-.95Z"/></svg>';
/** Three boards, small to big. */
const grid = (n: number): string => {
  const s = [9, 13, 18][n];
  const a = (24 - s) / 2;
  let lines = '';
  for (let i = 1; i <= n + 1; i++) lines += `<path d="M${a + (s * i) / (n + 2)} ${a}v${s}M${a} ${a + (s * i) / (n + 2)}h${s}"/>`;
  return `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="${a}" y="${a}" width="${s}" height="${s}" rx="2.4" stroke-width="2"/>${lines}</svg>`;
};

/** Gestures for somebody far away: the only thing that can be « said ». */
export const MOODS: readonly string[] = ['👋', '👏', '😄', '😮', '❤️'];
/** The arrows of somebody far away are shown so much later than they happened (ms): they come in small groups, and are seen one by one. */
const LIVE_LATER = 330;

/** What flies at the other one: every toy throws something of its own. */
const GOO: Record<string, string> = {
  penguin: '#F4FAFF', snowman: '#F4FAFF', santa: '#F4FAFF', koala: '#9BD66B', frog: '#7BC950', turtle: '#5CCB9A', panda: '#8FD35F', rabbit: '#FF9F45', octopus: '#6A4BD8', owl: '#C9A27A',
  unicorn: '#FF9BD2', lion: '#FFC24B', robot: '#5A6480', fox: '#FF8A3D', bee: '#FFC629', icecream: '#FFB3CF', crab: '#FF7B5A', mushroom: '#E85D5D', pumpkin: '#FF9238', heart: '#FF6B8B', clover: '#56C271',
  tulip: '#FF7FA8', ladybug: '#E8474F', dogface: '#C98B5B',
};
export const gooOf = (toy: string, pure: boolean): string => (pure ? '#E8C46E' : GOO[toy] ?? '#F4FAFF');
/** The three tones of a lump of it: itself, its light, its shade (worked out here: old web views cannot mix colours). */
const shades = (c: string): string => `--c:${c};--l:${tones(c).shine};--d:${tones(c).deep}`;

/** The boards stay for the whole life of the page: a phone gives only a few 3D canvases, and it is slow to give one back. */
const pool: ({ box: HTMLElement; view: BoardView; dressed?: boolean } | undefined)[] = [];
function boardOf(i: number, o: ArenaHost, land = ''): { box: HTMLElement; view: BoardView } {
  let b = pool[i];
  if (!b) {
    const box = el('div', 'du-canvas');
    const canvas = () => box.appendChild(document.createElement('canvas'));
    const under = canvas();
    const clay = canvas();
    const top = canvas();
    const view = new BoardView(top, under, o.clay && !lite() ? new ClayArrows(clay, o.keep, true) : null);
    view.quick = true;
    view.brisk = true;
    b = pool[i] = { box, view };
  }
  if (land || !b.dressed) b.view.setTheme(land && o.wear ? o.wear(land) : o.theme, o.mono);
  b.dressed = true;
  return b;
}

/** One board on the screen with everything around it. */
class Half {
  readonly root: HTMLElement;
  readonly view: BoardView;
  private readonly hud: HTMLElement;
  private readonly chainEl: HTMLElement;
  private readonly winsEl: HTMLElement;
  private readonly word: HTMLElement;
  private readonly white: HTMLElement;
  private readonly boards: HTMLElement;
  private iceTimer = 0;

  constructor(
    private readonly o: ArenaHost,
    readonly i: number,
    parent: HTMLElement,
    land: string,
    /** The board is made of its stuff, if the land itself is painted elsewhere. */
    stuff = land,
  ) {
    const b = boardOf(i, o, stuff || 'daily');
    this.view = b.view;
    this.boards = b.box;
    this.root = el('section', `du-half h${i}`);
    const back = el('div', 'du-land');
    if (land && !o.pure) back.style.backgroundImage = `url(assets/worlds/${lite() ? 'c' : 't'}/${land}${o.night ? '' : '-day'}.webp)`;
    this.white = el('div', 'du-snow');
    this.word = el('div', 'du-word');
    this.word.setAttribute('role', 'status');
    this.hud = el('div', 'du-hud');
    this.chainEl = el('div', 'du-chain', '<i></i>'.repeat(CHAIN) + '<b></b>');
    this.chainEl.setAttribute('aria-hidden', 'true');
    this.winsEl = el('div', 'du-wins', STAR.repeat(WINS));
    this.hud.append(this.chainEl, this.winsEl);
    this.root.append(back, b.box, el('div', 'du-ice'), this.white, this.hud, this.word);
    parent.append(this.root);
    this.view.rest(false);
  }

  /** Something at the left end of the bar of this half (a face, a button). */
  lead(e: HTMLElement): void {
    this.hud.prepend(e);
  }

  layout(turned: boolean): void {
    this.view.turned = turned;
    this.view.pad = Math.max(8, Math.min(16, this.root.clientHeight * 0.036));
    const top = this.o.pure ? 4 : 4;
    this.view.resize();
    this.view.setInsets(top, this.hud.offsetHeight + 2);
  }

  /** The free place for the board, in its own (not turned) pixels. */
  get place(): { w: number; h: number } {
    return { w: this.root.clientWidth, h: this.root.clientHeight - this.hud.offsetHeight };
  }

  /** A big word in the middle of this half; '' takes it away. */
  say(text: string, cls = ''): void {
    this.word.className = 'du-word';
    this.word.replaceChildren();
    if (!text) return;
    void this.word.offsetWidth;
    this.word.className = `du-word on ${cls}`;
    this.word.append(el('b', '', esc(text)));
  }

  chain(n: number): void {
    const lit = n % CHAIN;
    [...this.chainEl.children].forEach((d, k) => k < CHAIN && d.classList.toggle('on', k < lit));
    if (n && !lit) {
      this.chainEl.classList.remove('full');
      void this.chainEl.offsetWidth;
      this.chainEl.classList.add('full');
    }
  }

  /** Where the balls are kept: a new one starts from here. */
  ballSpot(): { x: number; y: number } {
    const r = this.chainEl.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  middle(): { x: number; y: number } {
    const r = this.root.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  wins(n: number): void {
    [...this.winsEl.children].forEach((s, k) => s.classList.toggle('on', k < n));
  }

  /** A blocked arrow: this half is out of play for a moment. */
  freeze(ms: number): void {
    this.root.classList.add('frozen');
    window.clearTimeout(this.iceTimer);
    this.iceTimer = window.setTimeout(() => this.root.classList.remove('frozen'), ms);
  }

  /** A snowball has landed here: lumps lie on the board; a touch wipes one away, the others melt by themselves. */
  splash(color: string, seed: number, later: (ms: number, f: () => void) => void): void {
    const { w, h } = this.place;
    const most = Math.min(w, h);
    // like the five of a die, a little out of place
    const spots = [[0.5, 0.5], [0.22, 0.26], [0.78, 0.28], [0.24, 0.76], [0.77, 0.74]];
    spots.forEach(([x, y], k) => {
      const r = (n: number): number => (hash32(seed, k, n) % 1000) / 1000;
      const size = most * (0.36 + 0.13 * r(1));
      const lump = el('div', 'du-lump');
      lump.style.cssText = `left:${(x + (r(2) - 0.5) * 0.14) * w - size / 2}px;top:${(y + (r(3) - 0.5) * 0.14) * h - size / 2}px;width:${size}px;height:${size * 0.94}px;${shades(color)};--r:${Math.round(r(4) * 360)}deg;animation-delay:${k * 26}ms`;
      let gone = false;
      const off = (cls: string): void => {
        if (gone) return;
        gone = true;
        lump.classList.add(cls);
        window.setTimeout(() => lump.remove(), cls === 'popped' ? 170 : 420);
      };
      lump.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (gone) return;
        this.o.sfx.pop();
        this.o.haptic('tap');
        off('popped');
      });
      this.white.append(lump);
      later(COVER_MS + k * 90, () => off('melt'));
    });
  }

  clean(): void {
    this.white.replaceChildren();
    this.root.classList.remove('frozen');
  }

  dispose(): void {
    window.clearTimeout(this.iceTimer);
    this.view.onTap = () => {};
    this.view.setInteractive(false);
    this.view.rest(true);
    this.boards.remove();
  }
}

/** 'wait': my last board is empty, the other one has not been heard yet. */
type State = 'ready' | 'count' | 'play' | 'wait' | 'between' | 'over';

export class Arena {
  readonly root: HTMLElement;
  private readonly halves: Half[] = [];
  private readonly sides: [Side, Side];
  private stage: DuelStage | null = null;
  private vs: HTMLElement | null = null;
  private bar: HTMLElement | null = null;
  private clockEl: HTMLElement | null = null;
  private state: State = 'ready';
  private round = 0;
  private gone = false;
  private raf = 0;

  // The clock of the duel stands still while it is paused.
  private off = 0;
  private stoppedAt = -1;
  private tasks: { at: number; f: () => void }[] = [];
  private begun = 0;
  private startAll = 0;

  private toy: Player | null = null;
  private ghost: Ghost | null = null;
  private live: Live | null = null;
  /** All my arrows as they were sent, when my last board was empty (ms since the start), when an arrow of his was shown last. */
  private sent = '';
  private mine = -1;
  private shown = 0;
  private dozing = false;
  private asking = false;
  private moodAt = 0;
  /** Boards done by each in a race over several boards, and when their present one began. */
  private readonly done: [number, number] = [0, 0];
  private readonly since: [number, number] = [0, 0];
  private readonly runs: Move[][] = [];
  private lastAt = 0;
  private slipped = false;
  private wiped = false;
  private readonly ready: [boolean, boolean] = [false, false];
  private best = 0;
  private slips = 0;

  constructor(
    private readonly o: ArenaHost,
    private readonly s: Setup,
    private readonly hooks: ArenaHooks,
  ) {
    const pair = s.foe.kind === 'pair';
    this.root = el('div', `du-page ${pair ? 'pair' : 'solo'}${o.pure ? ' pure' : ''}${o.night ? ' night' : ''}`);
    this.sides = [new Side(this.level(0)), new Side(this.level(1))];
    if (pair) this.buildPair();
    else this.buildSolo();
    this.halves[0].view.onTap = (id, alt) => this.tap(0, id, alt);
    if (pair) this.halves[1].view.onTap = (id, alt) => this.tap(1, id, alt);
    o.host.append(this.root);
    window.addEventListener('resize', this.layout);
    this.layout();
    this.raf = requestAnimationFrame(this.tick);
    if (pair) this.askReady();
    else void this.enter();
  }

  private get pair(): boolean {
    return this.s.foe.kind === 'pair';
  }

  /** One race over several boards, without rounds: alone, against the race of a friend, or against somebody far away. */
  private get long(): boolean {
    const k = this.s.foe.kind;
    return k === 'race' || k === 'ghost' || k === 'live';
  }

  private get wire(): Wire | null {
    return this.s.foe.kind === 'live' ? this.s.foe.wire : null;
  }

  private get boards(): number {
    return this.s.foe.kind === 'ghost' ? this.s.foe.race.runs.length : RACE_BOARDS;
  }

  private level(i: number) {
    return duelLevel(this.long ? this.done[i] : this.round, this.pair, this.s.sizes[i], this.s.seed);
  }

  // ---- how it looks ----------------------------------------------------------------------

  private face(i: number): string {
    if (this.o.pure) return `<span class="du-coin c${i}"></span>`;
    return `<img src="assets/pics/t/${this.s.toys[i]}.webp" alt="" draggable="false">`;
  }

  private buildPair(): void {
    const top = new Half(this.o, 1, this.root, this.s.lands?.[1] ?? 'lagoon');
    const mid = (this.bar = el('div', 'du-mid'));
    mid.dir = 'ltr';
    mid.innerHTML = [1, 0].map((i) => `<div class="du-lane l${i}"><i></i><span class="du-run">${this.face(i)}</span></div>`).join('');
    const pause = el('button', 'du-pause', ICON.pause);
    pause.type = 'button';
    pause.setAttribute('aria-label', t('common.back'));
    pause.onclick = () => this.pause();
    mid.append(pause);
    this.root.append(mid);
    const low = new Half(this.o, 0, this.root, this.s.lands?.[0] ?? 'meadow');
    this.halves.push(low, top);
    this.halves.forEach((h, i) => h.lead(el('span', 'du-face', this.face(i))));
  }

  private buildSolo(): void {
    const { foe, toys, names } = this.s;
    this.root.style.setProperty('--land', `url(assets/worlds/c/${this.s.land}${this.o.night ? '' : '-day'}.webp)`);
    const top = el('div', 'du-top');
    const alone = foe.kind === 'race';
    const vs = (this.vs = el('div', 'du-vs'));
    vs.dir = 'ltr';
    const rank = (i: number): string => (this.s.ranks?.[i] ? rankBadge(this.s.ranks[i]) : '');
    const who = (i: number): string => `<div class="du-p p${i}"><b${rank(i) ? ' class="ranked"' : ''}>${i ? '' : rank(0)}<span>${esc(names[i])}</span>${i ? rank(1) : ''}</b><span class="du-fill"><i></i></span>${this.long ? '' : `<span class="du-wins">${STAR.repeat(WINS)}</span>`}</div>`;
    vs.innerHTML = alone ? who(0) + '<time class="du-time">0:00</time>' : `${who(0)}<em>VS</em>${who(1)}`;
    if (this.s.tag) top.append(el('div', `du-tag${this.s.tag.live ? ' live' : ''}`, `<i></i>${esc(this.s.tag.text)}`));
    this.clockEl = vs.querySelector('.du-time');
    const scene = el('div', 'du-stage');
    top.append(scene, vs);
    this.root.append(top);
    const low = new Half(this.o, 0, this.root, '', this.s.land);
    this.halves.push(low);
    const pause = el('button', 'du-pause', ICON.pause);
    pause.type = 'button';
    pause.setAttribute('aria-label', t('common.back'));
    pause.onclick = () => this.pause();
    low.lead(pause);
    if (!this.o.pure) this.stage = new DuelStage(scene, [toys[0], alone ? '' : toys[1]], this.s.land, this.o.night);
    else if (alone) top.classList.add('bare'); // (nothing to show there)
    else {
      // The plain style: the other one's own board, small, instead of toys.
      scene.classList.add('mini');
      const b = boardOf(1, this.o, this.s.land || 'daily');
      b.view.turned = false;
      scene.append(b.box);
      b.view.rest(false);
      b.view.setInteractive(false);
    }
  }

  private readonly layout = (): void => {
    if (this.gone) return;
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    // Two players side by side on a wide screen: nobody sits opposite.
    const beside = this.pair && w > h * 1.1;
    this.root.classList.toggle('beside', beside);
    this.root.classList.toggle('across', !this.pair && w > h * 1.1);
    this.halves.forEach((x, i) => x.layout(this.pair && i === 1 && !beside));
    this.stage?.place();
    if (!this.pair && this.o.pure && this.s.foe.kind !== 'race') {
      const v = boardOf(1, this.o).view;
      v.pad = 6;
      v.resize();
      v.setInsets(this.vs?.offsetHeight ?? 0, 2);
    }
    this.standing();
  };

  /** How far both are. */
  private part(i: number): number {
    const at = this.long ? (this.done[i] + (this.done[i] < this.boards ? this.sides[i].done : 0)) / this.boards : this.sides[i].done;
    return Math.max(0, Math.min(1, at));
  }

  private standing(): void {
    for (const i of [0, 1]) {
      const v = this.part(i);
      if (this.bar) (this.bar.querySelector(`.l${i}`) as HTMLElement).style.setProperty('--p', String(v));
      const p = this.vs?.querySelector(`.p${i} .du-fill i`) as HTMLElement | null;
      if (p) p.style.transform = `scaleX(${v})`;
    }
  }

  private showWins(): void {
    this.halves.forEach((h, i) => this.pair && h.wins(this.sides[i].wins));
    for (const i of [0, 1]) this.vs?.querySelectorAll(`.p${i} .du-wins svg`).forEach((s, k) => s.classList.toggle('on', k < this.sides[i].wins));
  }

  // ---- the clock -------------------------------------------------------------------------

  private get now(): number {
    return (this.stoppedAt >= 0 ? this.stoppedAt : performance.now()) - this.off;
  }

  private readonly later = (ms: number, f: () => void): void => {
    this.tasks.push({ at: this.now + ms, f });
  };

  private readonly tick = (): void => {
    this.raf = 0;
    if (this.gone) return;
    this.raf = requestAnimationFrame(this.tick);
    if (this.stoppedAt >= 0) return;
    const now = this.now;
    const due = this.tasks.filter((x) => x.at <= now);
    if (due.length) {
      this.tasks = this.tasks.filter((x) => x.at > now);
      due.sort((a, b) => a.at - b.at);
      for (const x of due) {
        x.f();
        if (this.gone) return;
      }
    }
    if (this.state === 'play' || this.state === 'wait') this.other(now);
    if (this.wire && !this.gone) {
      const m = this.wire.mood();
      if (m >= 0) this.mood(1, m);
    }
    if (this.clockEl && this.state === 'play') this.clockEl.textContent = time(now - this.startAll);
  };

  get paused(): boolean {
    return this.stoppedAt >= 0 || this.asking;
  }

  /** Somebody far away plays along: the clock cannot stand still. */
  get far(): boolean {
    return !!this.wire;
  }

  /** The button in the middle, the app in the background, « back ». */
  pause(): void {
    if (this.gone || this.paused || this.state === 'over') return;
    if (this.wire) this.asking = true; // the race goes on behind it
    else {
      this.stoppedAt = performance.now();
      for (const h of this.halves) h.view.setInteractive(false);
    }
    const p = el('div', 'du-stop');
    const b = (cls: string, icon: string, label: string, run: () => void) => {
      const x = el('button', cls, icon);
      x.type = 'button';
      x.setAttribute('aria-label', label);
      x.onclick = () => {
        this.o.sfx.click();
        run();
      };
      p.append(x);
    };
    // signs only: on one phone the two players read from two sides
    b('du-home', ICON.home, t('rush.quit.go'), () => this.hooks.leave());
    b('du-on', ICON.play, t('rush.quit.stay'), () => this.goOn());
    this.root.append(p);
  }

  goOn(): void {
    if (this.gone || !this.paused) return;
    this.root.querySelector('.du-stop')?.remove();
    if (this.asking) {
      this.asking = false;
      return;
    }
    this.off += performance.now() - this.stoppedAt;
    this.stoppedAt = -1;
    if (this.state === 'play') for (const h of this.halves) h.view.setInteractive(true);
  }

  // ---- before it starts ------------------------------------------------------------------

  /** On one phone: everybody chooses his toy and the size of his board, and says when he is ready. */
  private askReady(): void {
    this.state = 'ready';
    this.ready[0] = this.ready[1] = false;
    this.halves.forEach((h, k) => {
      const i = k as 0 | 1;
      const box = el('div', 'du-ready');
      const list = this.s.choice ?? [];
      const nameOf = this.s.nameOf ?? ((x: string) => x);
      const pick = el('div', 'du-pick');
      if (this.o.pure) pick.innerHTML = `<span class="du-coin big c${i}"></span>`;
      else {
        const img = el('img', 'du-toy');
        img.alt = '';
        img.draggable = false;
        const name = el('b', '');
        const set = (key: string): void => {
          this.s.toys[i] = key;
          img.src = `assets/pics/${key}.webp`;
          name.textContent = nameOf(key);
          const run = this.bar?.querySelector(`.l${i} .du-run`);
          if (run) run.innerHTML = this.face(i);
          const f = h.root.querySelector('.du-face');
          if (f) f.innerHTML = this.face(i);
        };
        const step = (d: number): void => {
          this.o.sfx.click();
          let n = list.indexOf(this.s.toys[i]);
          do n = (n + d + list.length) % list.length;
          while (list.length > 1 && list[n] === this.s.toys[1 - i]);
          set(list[n]);
          img.classList.remove('hop');
          void img.offsetWidth;
          img.classList.add('hop');
        };
        const arrow = (d: number, icon: string, cls: string): HTMLElement => {
          const b = el('button', 'du-step ' + cls, icon);
          b.type = 'button';
          b.setAttribute('aria-label', t('duel.toy'));
          b.onclick = () => step(d);
          return b;
        };
        pick.append(arrow(-1, ICON.back, 'less'), img, arrow(1, ICON.back, 'more'), name);
        img.onclick = () => step(1);
        set(this.s.toys[i]);
      }
      const sizes = el('div', 'du-sizes');
      sizes.setAttribute('role', 'group');
      sizes.setAttribute('aria-label', t('duel.size'));
      ([0, 1, 2] as Size[]).forEach((z) => {
        const b = el('button', z === this.s.sizes[i] ? 'on' : '', grid(z));
        b.type = 'button';
        b.setAttribute('aria-label', t('duel.size.' + z));
        b.onclick = () => {
          this.o.sfx.click();
          this.s.sizes[i] = z;
          [...sizes.children].forEach((c, n) => c.classList.toggle('on', n === z));
        };
        sizes.append(b);
      });
      const go = el('button', 'du-go', esc(t('duel.ready')));
      go.type = 'button';
      go.onclick = () => {
        if (this.ready[i]) return;
        this.o.sfx.unlock();
        this.o.sfx.hint();
        this.o.haptic('tap');
        this.ready[i] = true;
        this.hooks.chose(i, this.s.toys[i], this.s.sizes[i]);
        box.classList.add('set');
        if (this.ready[0] && this.ready[1]) this.later(380, () => this.play1());
        else h.say(t('duel.wait'), 'small');
      };
      const right = el('div', 'du-opts');
      right.append(el('small', '', esc(t('duel.size'))), sizes, go);
      box.append(pick, right);
      h.root.append(box);
      h.root.classList.add('asking');
      h.wins(0);
    });
  }

  /** On one phone: both are ready. */
  private play1(): void {
    for (const h of this.halves) {
      h.root.querySelector('.du-ready')?.remove();
      h.root.classList.remove('asking');
      h.say('');
    }
    this.sides[0].load(this.level(0));
    this.sides[1].load(this.level(1));
    this.count(true);
  }

  /** Against a toy: the stage first, then the count. */
  private async enter(): Promise<void> {
    this.state = 'count';
    const h = this.halves[0];
    h.say(this.s.foe.kind === 'race' ? t('duel.race') : `${this.s.names[1]}`, 'small');
    const opened = this.stage?.open() ?? Promise.resolve();
    await Promise.race([opened, new Promise((r) => window.setTimeout(r, 1500))]);
    if (this.gone) return;
    if (!this.wire) return this.later(700, () => this.count(true));
    // both of them start at the same moment, wherever they are; until then they greet each other
    this.later(350, () => this.stage?.hop(1));
    this.later(700, () => this.stage?.hop(0));
    this.later(Math.max(0, this.wire.start - this.now - 3 * 640), () => this.count(true));
  }

  /** 3, 2, 1, go. `whole`: the first round; the others start sooner. */
  private count(whole: boolean): void {
    this.state = 'count';
    this.standing();
    const last = !this.long && this.sides[0].wins + this.sides[1].wins === 2 * WINS - 2;
    if (!this.long && !whole) this.o.sfx.music.tempo(last ? 1.1225 : 1); // the last round: everything a little faster, one tone higher
    if (last && !whole) this.o.sfx.setKey(293.66, false);
    const words = whole ? ['3', '2', '1'] : [t('duel.round', { n: this.round + 1 })];
    words.forEach((w, k) =>
      this.later(k * 640, () => {
        for (const h of this.halves) h.say(w, whole ? 'num' : 'small');
        this.o.sfx.count(false);
        this.o.haptic('tap');
      }),
    );
    this.later(whole ? 3 * 640 : 1000, () => {
      for (const h of this.halves) h.say(t('rush.go'), 'num go');
      this.o.sfx.count(true);
      this.start();
      this.later(460, () => this.halves.forEach((h) => h.say('')));
    });
  }

  /** The boards come in: from now on every arrow counts. */
  private start(): void {
    this.halves.forEach((h, i) => {
      h.clean();
      h.chain(0);
      h.view.setInteractive(true);
      h.view.load(this.sides[i].level, this.sides[i].board, { slide: true });
    });
    if (!this.pair && this.o.pure && this.s.foe.kind !== 'race') boardOf(1, this.o).view.load(this.sides[1].level, this.sides[1].board, { slide: true });
    this.state = 'play';
    this.begun = this.wire ? this.wire.start : this.now;
    this.since[0] = this.since[1] = this.begun;
    this.lastAt = this.begun;
    this.slipped = false;
    if (!this.long || !this.runs.length) this.runs.push([]);
    if (!this.startAll) this.startAll = this.begun;
    this.stage?.again();
    const f = this.s.foe;
    if (f.kind === 'toy') this.toy = new Player(this.sides[1], f.rival, f.pace, hash32(this.s.seed, this.round, 77));
    if (f.kind === 'ghost') this.ghost = new Ghost(f.race.runs[0]);
    if (f.kind === 'live') this.live = new Live(this.s.seed, this.s.sizes[1], this.boards);
    this.standing();
  }

  // ---- playing ---------------------------------------------------------------------------

  private tap(i: 0 | 1, id: number, alt: number): void {
    if (this.state !== 'play' || this.paused) return;
    const s = this.sides[i];
    const h = this.halves[i];
    const now = this.now;
    this.o.sfx.unlock();
    if (now < s.frozen) return;
    if (alt >= 0) {
      // a touch between two blocked arrows: nothing happens, nothing is lost
      h.view.doubt([id, alt]);
      return;
    }
    const a = s.board.get(id);
    if (!a) return;
    const free = this.live ? s.board.freeArrows().indexOf(id) : 0;
    const r = s.tap(id, now);
    if (r.what === 'none') return;
    if (r.what === 'blocked') {
      h.view.bump(a, r.steps, r.blocker);
      h.freeze(FREEZE_MS);
      h.chain(0);
      if (i === 0) this.slips++;
      this.slipped = true;
      this.o.sfx.knock();
      this.o.haptic('bump');
      if (i === 0) this.stage?.slip(0);
      return;
    }
    h.view.exit(a, r.steps);
    if (i === 0) this.o.sfx.note(s.chain - 1);
    else this.o.sfx.note2(s.chain - 1);
    this.o.haptic('tap');
    h.chain(s.chain);
    if (i === 0) {
      this.best = Math.max(this.best, s.chain);
      this.runs[this.runs.length - 1].push({ id, dt: now - this.lastAt, slip: this.slipped });
      if (this.live) this.wire?.tell((this.sent += moveCode(free, this.slipped, now - this.startAll)));
      this.lastAt = now;
      this.slipped = false;
      this.stage?.hop(0);
    }
    this.standing();
    if (r.ball && !r.empty && this.s.foe.kind !== 'race') this.ball(i);
    if (r.empty) this.empty(i, now);
  }

  /** What the toy, or the friend of the link, does meanwhile. */
  private other(now: number): void {
    if (this.live) return this.meanwhile(now, this.live);
    const s = this.sides[1];
    const from = this.since[1];
    for (let guard = 0; guard < 8 && this.state === 'play'; guard++) {
      if (this.toy) {
        this.toy.lead = s.done - this.sides[0].done;
        const d = this.toy.next();
        if (!d || from + d.at > now) return;
        this.toy.take(d.at);
        if (d.what === 'nap') {
          this.stage?.nap(1, true);
          this.later(d.ms, () => this.state === 'play' && this.stage?.nap(1, false));
          this.root.querySelector('.du-top')?.classList.add('zz');
          this.later(d.ms, () => this.root.querySelector('.du-top')?.classList.remove('zz'));
          continue;
        }
        this.deed(d.id, now);
      } else if (this.ghost) {
        const d = this.ghost.next();
        if (!d || this.since[1] + d.at > now) return;
        this.ghost.take();
        if (d.slip) {
          s.chain = 0;
          this.stage?.slip(1);
          continue;
        }
        this.deed(d.id, this.since[1] + d.at);
      } else return;
    }
  }

  /** Somebody far away: his arrows as they come in, and who was first. */
  private meanwhile(now: number, live: Live): void {
    const wire = this.wire;
    if (!wire) return;
    live.read(wire.heard());
    // nothing has been heard of him for a while: his toy nods off
    const doze = wire.quiet() > 5400 && live.total < 0;
    if (doze !== this.dozing) {
      this.dozing = doze;
      this.stage?.nap(1, doze);
      this.root.querySelector('.du-top')?.classList.toggle('zz', doze);
    }
    for (let guard = 0; guard < 6; guard++) {
      const d = live.next();
      if (!d || now < this.startAll + d.at + LIVE_LATER || now - this.shown < (live.waiting > 5 ? 0 : 60)) break;
      live.take();
      this.shown = now;
      if (d.slip) {
        this.sides[1].chain = 0;
        this.stage?.slip(1);
      }
      this.deed(d.id, this.startAll + d.at);
    }
    // who was first? Both phones count from the same moment and tell each other the time of their last arrow.
    if (this.mine >= 0) {
      if (live.total >= 0) return this.finish(this.mine < live.total || (this.mine === live.total && wire.first) ? 0 : 1);
      if (live.yielded || live.bad || wire.gone() || now - this.startAll - this.mine > 4500) return this.finish(0);
      return;
    }
    if (live.total >= 0 && now - this.startAll > live.total) {
      wire.tell((this.sent += YIELD));
      return this.finish(1);
    }
    if (wire.cut()) return this.finish(1, 'cut');
    if (wire.gone() || live.bad || wire.quiet() > 16000) this.finish(0, 'left');
  }

  private deed(id: number, at: number): void {
    const s = this.sides[1];
    const a = s.board.get(id);
    if (!a) return;
    const r = s.tap(id, this.ghost || this.live ? Infinity : at);
    const mini = !this.pair && this.o.pure ? boardOf(1, this.o).view : null;
    if (r.what === 'blocked') {
      mini?.bump(a, r.steps, r.blocker);
      this.stage?.slip(1);
      return;
    }
    if (r.what !== 'out') return;
    mini?.exit(a, r.steps);
    this.stage?.hop(1);
    this.o.sfx.other(s.chain - 1);
    this.standing();
    if (r.ball && !r.empty) this.ball(1);
    if (r.empty) this.empty(1, at);
  }

  /** Five in a row: a snowball flies to the other one. */
  private ball(from: 0 | 1): void {
    const to = (1 - from) as 0 | 1;
    const color = gooOf(this.s.toys[from], this.o.pure);
    this.stage?.fling(from);
    const a = this.pair || !this.stage ? (from === 1 && !this.pair ? this.top() : this.halves[from].ballSpot()) : from === 0 ? this.stage.spot(0) : this.stage.spot(1);
    const b = to === 0 ? this.halves[0].middle() : this.pair ? this.halves[1].middle() : this.stage ? this.stage.spot(1) : this.top();
    const r = this.root.getBoundingClientRect();
    const fly = el('div', 'du-ball');
    fly.style.cssText = shades(color);
    const ms = 460;
    const big = to === 0 || this.pair ? 2.6 : 1.1;
    this.root.append(fly);
    if (!calm() && typeof fly.animate === 'function') {
      const up = Math.min(150, Math.abs(b.y - a.y) * 0.25 + 50) * (a.y > b.y ? 1 : 0.4);
      const frames: Keyframe[] = [];
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        frames.push({ transform: `translate(${a.x - r.left + (b.x - a.x) * u}px, ${a.y - r.top + (b.y - a.y) * u - Math.sin(u * Math.PI) * up}px) translate(-50%, -50%) scale(${1 + (big - 1) * u}) rotate(${u * 320}deg)` });
      }
      fly.animate(frames, { duration: ms, easing: 'linear', fill: 'forwards' });
    } else fly.style.visibility = 'hidden';
    this.o.sfx.whoosh();
    const round = this.round;
    this.later(ms, () => {
      fly.remove();
      if (this.state !== 'play' || this.round !== round) return;
      this.o.sfx.splat();
      if (to === 0 || this.pair) {
        this.o.haptic('bump');
        this.halves[to].splash(color, hash32(this.s.seed, Math.round(this.now)), this.later);
        if (!this.wiped) {
          this.wiped = true;
          this.halves[to].say(t('duel.wipe'), 'tip');
          this.later(1900, () => this.state === 'play' && this.halves[to].say(''));
        }
        return;
      }
      this.stage?.struck(1);
      this.mess(b, color);
      this.toy?.hit(this.now - this.since[1]);
      this.ghost?.hit(this.now - this.since[1]);
    });
  }

  private top(): { x: number; y: number } {
    const r = (this.root.querySelector('.du-stage') ?? this.root).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /** What sticks to a toy that was hit, for as long as it shakes itself. */
  private mess(at: { x: number; y: number }, color: string): void {
    const r = this.root.getBoundingClientRect();
    const m = el('div', 'du-mess', '<i></i><i></i><i></i>');
    m.style.cssText = `left:${at.x - r.left}px;top:${at.y - r.top}px;${shades(color)}`;
    this.root.append(m);
    this.later(STUN_MS - 250, () => m.classList.add('off'));
    this.later(STUN_MS + 100, () => m.remove());
  }

  /** Somebody has emptied his board. */
  private empty(i: 0 | 1, at: number): void {
    if (this.long) {
      this.done[i]++;
      if (this.done[i] >= this.boards) {
        if (!this.live) return this.finish(i);
        this.standing();
        if (i === 1) return;
        // the other one may have been a blink of an eye faster: his answer is on its way
        this.mine = Math.round((this.now - this.startAll) / 20) * 20;
        this.state = 'wait';
        this.halves[0].view.setInteractive(false);
        this.halves[0].clean();
        this.later(900, () => this.state === 'wait' && this.halves[0].say('…', 'small'));
        return;
      }
      this.sides[i].load(this.level(i));
      this.since[i] = i === 1 ? at : this.now;
      if (i === 1) {
        if (this.s.foe.kind === 'ghost') this.ghost = new Ghost(this.s.foe.race.runs[this.done[1]]);
        const mini = this.o.pure ? boardOf(1, this.o).view : null;
        mini?.load(this.sides[1].level, this.sides[1].board, { slide: true });
        return this.standing();
      }
      this.runs.push([]);
      this.lastAt = this.now;
      const h = this.halves[0];
      h.clean();
      h.view.clearBurst();
      h.view.load(this.sides[0].level, this.sides[0].board, { slide: true });
      h.chain(0);
      this.o.sfx.cleared();
      this.standing();
      return;
    }
    this.state = 'between';
    this.sides[i].wins++;
    this.toy = null;
    this.tasks = [];
    const over = this.sides[i].wins >= WINS;
    this.halves.forEach((h, k) => {
      h.view.setInteractive(false);
      h.clean();
      const mine = k === i;
      if (this.pair || mine || !over) h.say(over ? (mine ? t('duel.won') : '') : mine ? t('duel.round.won') : t('duel.round.lost'), mine ? 'good' : 'bad');
      if (mine) h.view.celebrate();
    });
    this.root.querySelectorAll('.du-ball, .du-mess').forEach((x) => x.remove());
    this.root.querySelector('.du-top')?.classList.remove('zz');
    this.showWins();
    this.stage?.end(i, over);
    if (this.pair || i === 0) {
      if (over) this.o.sfx.win();
      else this.o.sfx.round();
      this.o.haptic('win');
    } else this.o.sfx.timeUp();
    if (over) return this.later(this.pair ? 1300 : 1500, () => this.finish(i));
    this.later(1650, () => {
      this.round++;
      this.sides[0].load(this.level(0));
      this.sides[1].load(this.level(1));
      this.count(false);
    });
  }

  private finish(winner: 0 | 1, how: Outcome['how'] = 'race'): void {
    if (this.long) {
      for (const h of this.halves) {
        h.view.setInteractive(false);
        h.clean();
        if (this.wire) h.say('');
      }
      if (this.live) {
        if (this.live.total >= 0) this.done[1] = this.boards;
        this.standing();
        this.root.querySelector('.du-top')?.classList.remove('zz');
        this.root.querySelectorAll('.du-ball, .du-mess').forEach((x) => x.remove());
        this.goOn();
      }
      if (how !== 'cut') this.stage?.end(winner, true);
      if (how === 'cut') this.o.sfx.knock();
      else if (winner === 0) {
        this.halves[0].view.celebrate();
        this.o.sfx.win();
        this.o.haptic('win');
      } else this.o.sfx.timeUp();
    }
    this.state = 'over';
    this.tasks = [];
    // what he played can be sent to a friend when he emptied every board
    const whole = !this.pair && this.runs.length >= (this.long ? this.boards : 1) && (this.long || winner === 0) && this.runs.every((run, k) => run.length === duelLevel(k, false, this.s.sizes[0], this.s.seed).arrows.length);
    const race: Race | null = whole ? { seed: this.s.seed, size: this.s.sizes[0], toy: this.s.toys[0], from: '', runs: this.runs } : null;
    const card = this.hooks.over({
      won: winner === 0,
      rounds: [this.sides[0].wins, this.sides[1].wins],
      best: this.best,
      slips: this.slips,
      race,
      ms: this.mine >= 0 ? this.mine : race ? raceMs(race) : this.now - this.startAll,
      his: this.live?.total ?? -1,
      how,
      parts: [this.part(0), this.part(1)],
    });
    if (this.pair) this.endPair(winner, card);
    else this.later(this.long ? 900 : 0, () => this.endSolo(card));
  }

  // ---- the end ---------------------------------------------------------------------------

  private button(b: EndCard['buttons'][number]): HTMLElement {
    const x = el('button', b.main ? 'du-btn main' : 'du-btn', (b.icon ?? '') + `<span>${esc(b.label)}</span>`);
    x.type = 'button';
    x.disabled = !!b.off;
    x.onclick = () => {
      this.o.sfx.click();
      b.run();
    };
    return x;
  }

  private endSolo(card: EndCard): void {
    const h = this.halves[0];
    h.say('');
    h.root.append(el('div', 'du-end'));
    h.root.classList.add('ended');
    this.card(card);
  }

  /** Writes the card at the end (again: something on it has changed). */
  card(card: EndCard): void {
    const c = this.root.querySelector('.du-end');
    if (!c || this.gone) return;
    const old = c.childElementCount > 0;
    c.classList.toggle('still', old);
    c.replaceChildren(el('h2', '', esc(card.title)));
    if (card.stars !== undefined) c.append(el('div', 'du-got', [0, 1, 2].map((k) => STAR.replace('<svg', `<svg class="${k < (card.stars ?? 0) ? 'on' : ''}" style="animation-delay:${k * 130}ms"`)).join('')));
    for (const l of card.lines) c.append(el('p', '', esc(l)));
    if (card.rank) c.append(rankBar(card.rank.from, card.rank.to, old));
    if (card.moods) {
      const m = el('div', 'du-moods');
      m.setAttribute('role', 'group');
      MOODS.forEach((x, k) => {
        const b = el('button', '', x);
        b.type = 'button';
        b.onclick = () => {
          const now = performance.now();
          if (!this.wire || this.wire.gone() || now - this.moodAt < 700) return;
          this.moodAt = now;
          this.wire.react(k);
          this.mood(0, k);
        };
        m.append(b);
      });
      c.append(m);
    }
    if (card.note !== undefined) c.append(el('p', 'du-note', esc(card.note)));
    const row = el('div', 'du-acts');
    row.append(...card.buttons.map((b) => this.button(b)));
    c.append(row);
    // 5.0: a low screen: everything a little closer, before the first line slips under the picture above
    c.classList.remove('tight');
    if (c.scrollHeight > c.clientHeight + 1) c.classList.add('tight');
  }

  /** A gesture appears above a toy (or above the name, where there is no toy). */
  private mood(i: 0 | 1, k: number): void {
    const text = MOODS[k];
    if (!text) return;
    const r = this.root.getBoundingClientRect();
    const p = this.stage ? this.stage.spot(i) : null;
    const q = this.vs?.querySelector(`.p${i}`)?.getBoundingClientRect();
    const [x, y] = p ? [p.x, p.y - 34] : q ? [q.left + q.width / 2, q.top] : [r.left + r.width / 2, r.top + 60];
    const b = el('div', `du-mood m${i}`, esc(text));
    b.style.cssText = `left:${x - r.left}px;top:${Math.max(48, y - r.top)}px`;
    this.root.append(b);
    this.stage?.hop(i);
    this.o.sfx.pop();
    window.setTimeout(() => b.remove(), 1900);
  }

  /** On one phone everybody reads his own end, from his own side. */
  private endPair(winner: 0 | 1, card: EndCard): void {
    this.halves.forEach((h, i) => {
      h.say('');
      const mine = i === winner;
      const c = el('div', `du-end two ${mine ? 'good' : 'bad'}`);
      const art = el('div', 'du-hero', this.o.pure ? `<span class="du-coin big c${i}"></span>` : `<img src="assets/pics/${this.s.toys[i]}.webp" alt="" draggable="false">`);
      const text = el('div', 'du-says');
      text.append(el('h2', '', esc(mine ? t('duel.won') : t('duel.good'))));
      const sc = this.s.score ?? [0, 0];
      text.append(el('p', 'du-score', `<b>${sc[i]}</b> : <span>${sc[1 - i]}</span>`));
      text.append(this.button({ label: t('duel.again'), icon: ICON.restart, main: true, run: () => this.hooks.again() }));
      c.append(art, text);
      h.root.append(c);
      h.root.classList.add('ended');
    });
    const b = this.bar?.querySelector('.du-pause') as HTMLButtonElement | null;
    if (b) {
      b.innerHTML = ICON.home;
      b.classList.add('go-home');
      b.setAttribute('aria-label', t('win.home'));
      b.onclick = () => {
        this.o.sfx.click();
        this.hooks.leave();
      };
    }
    void card;
  }

  /** Test mode: the player plays by himself, one arrow every `ms`. */
  auto(): void {
    const go = [...this.root.querySelectorAll<HTMLElement>('.du-go')].find((b) => !b.closest('.set'));
    if (go) return go.click();
    if (this.paused) return this.goOn();
    if (this.state !== 'play') return;
    this.root.querySelectorAll('.du-lump').forEach((l) => l.dispatchEvent(new Event('pointerdown')));
    this.tap(0, this.sides[0].board.bestHint(), -1);
  }

  /** During an ad: the boards give their memory back; they are painted again afterwards. */
  rest(on: boolean): void {
    for (const h of this.halves) h.view.rest(on);
    if (!on) this.layout();
  }

  get over(): boolean {
    return this.state === 'over';
  }

  dispose(): void {
    if (this.gone) return;
    this.gone = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.layout);
    this.stage?.dispose();
    for (const h of this.halves) h.dispose();
    if (!this.pair && this.o.pure && this.s.foe.kind !== 'race') {
      const b = boardOf(1, this.o, this.s.land || 'daily');
      b.view.rest(true);
      b.box.remove();
    }
    this.o.sfx.music.tempo(1);
    this.root.remove();
  }
}

/** The shield of a rank. Its colour changes every five ranks. */
export function rankBadge(rank: number): string {
  const hue = ['#c98a52', '#9fb2c9', '#f0b83a', '#4fc3a1', '#58a6ff', '#a47cf0', '#ff7fa8', '#ff8a4c', '#e5505f', '#3a3f66'][Math.min(9, Math.floor((rank - 1) / 5))];
  return `<svg class="du-rank" viewBox="0 0 28 32" aria-hidden="true"><path d="M14 1.500 26 5.200v11.300c0 6.800-4.700 11.400-12 14-7.300-2.600-12-7.200-12-14V5.200Z" fill="${hue}" stroke="#fff" stroke-width="2"/><text x="14" y="20.500" text-anchor="middle">${Math.min(99, rank)}</text></svg>`;
}

/** The stars of a rank, before and after a race. `still`: it has been seen already. */
function rankBar(from: number, to: number, still: boolean): HTMLElement {
  const [a, b] = [rankOf(from), rankOf(to)];
  const box = el('div', `du-ranks${b.rank > a.rank ? ' up' : b.rank < a.rank ? ' down' : ''}${still ? ' still' : ''}`);
  const stars = Array.from({ length: RANK_STARS }, (_, k) => {
    const had = b.rank === a.rank ? k < a.stars : false;
    const has = k < b.stars;
    return STAR.replace('<svg', `<svg class="${has ? (had ? 'on' : 'on new') : had ? 'lost' : ''}" style="animation-delay:${300 + k * 110}ms"`);
  }).join('');
  box.innerHTML = `${rankBadge(b.rank)}<span class="du-got">${stars}</span>`;
  return box;
}

/** ... and as 1:05.3, when two were close. */
export function tenths(ms: number): string {
  const d = Math.max(0, Math.round(ms / 100));
  return `${Math.floor(d / 600)}:${String(Math.floor(d / 10) % 60).padStart(2, '0')}.${d % 10}`;
}

/** Milliseconds as 1:05. */
export function time(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
