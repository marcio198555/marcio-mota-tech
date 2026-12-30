// 5.0: the games on the island: what all of them share. The player's toy, alive and steered by the thumb; the counter
// above; words in the middle of the picture; splashes, confetti, a shaking camera; the card at the end. A game itself
// (raft-game.ts, seek-game.ts, race-game.ts) says what happens; its rules are in files without a page (raft.ts, seek.ts, race.ts).

import type { Sfx } from './audio';
import { esc } from './duel-ui';
import type { Hero } from './hero';
import { t } from './i18n';
import { ICON } from './icons';
import { thing } from './island3d';
import type { Island3D } from './island3d';
import type { Focus } from './lens';
import type { IslandLife } from './island-life';
import { calm } from './motion';
import type { Native } from './native';
import type { Orbit } from './orbit';
import { LittleGame } from './little-game';
import { RaceGame } from './race-game';
import { RaftGame } from './raft-game';
import { Splashes } from './raft-show';
import { SeekGame } from './seek-game';
import { sign } from './signs';
import { Stick } from './stick';
import type { Store } from './store';
import { fetchToyData } from './toy-show';
import type { ShownToy, ToyShow } from './toy-show';
import type { Camera } from './toy3d';
import { trail } from './trail';

export type GameKind = 'raft' | 'seek' | 'race' | 'little';

export interface PlayHost {
  page: HTMLElement;
  show: ToyShow;
  land: Island3D;
  life: IslandLife;
  cam: Orbit;
  store: Store;
  sfx: Sfx;
  native: Native;
  /** The toy of the player. */
  hero: string;
  /** The place one looks at stands so much higher than the middle of the picture (halves of its height). */
  lift(v: number): void;
  /** The light of the island: 0 day, 1 night; null: as it is outside. */
  light(v: number | null): void;
  /** Back to the island. */
  end(): void;
}

/** What a game is for the frame. */
export interface Game {
  readonly hero: Hero;
  /** What the lens does in this game (sharp: the toy; without a word: as on the island), and how far the shadows reach. */
  readonly film?: Partial<Focus> & { reach?: number };
  /** `dt` seconds later: everything moves and is listed for the picture. */
  step(dt: number): void;
  /** Somebody touched the picture there (pixels of the page). */
  tap(x: number, y: number): void;
  jump(): void;
  /** The finger has moved by so many pixels to the right (games without a stick). */
  drag?(dx: number): void;
  /** Every finger that comes down, at once (the game for the littlest ones: no stick, no waiting). */
  touch?(x: number, y: number): void;
  /** The way back of the phone was used; true: the game does not let anybody out like that. */
  locked?(): boolean;
  again(): void;
  next(): void;
  /** The chip was taken away and has come back. */
  renew(): void;
  free(): void;
}

export interface EndCard {
  stars: number;
  title: string;
  /** Seconds, and the best time before (0: none). */
  secs: number;
  best: number;
  /** Text of the big button. */
  next: string;
  /** Not good enough for the next one: the big button is « again ». */
  retry?: boolean;
}

const RAD = Math.PI / 180;
/** Toys whose living copy is turned about its axis (tools/toys/toykit.py: TURN), in degrees. */
const TURNED: Record<string, number> = { fish: -46, dolphin: -42, whale: -30, plane: -36, bus: 30, train: -30, tractor: -30, car: 24 };
/** They roll or float instead of hopping. */
export const GLIDE = /^(car|bus|tractor|train|ufo|ghost|plane|bee|ladybug|sailboat|ship)$/;
const PAPER = [[1, 0.42, 0.55], [1, 0.82, 0.4], [0.35, 0.77, 1], [0.37, 0.89, 0.63], [0.72, 0.61, 1]].map((c) => c.map((v) => v ** 2.2));

export const clock = (s: number): string => {
  const d = Math.floor(s * 10);
  return `${Math.floor(d / 600)}:${String(Math.floor((d % 600) / 10)).padStart(2, '0')}.${d % 10}`;
};

export class IslandPlay {
  readonly ui: HTMLElement;
  readonly stick: Stick;
  readonly wet: Splashes;
  /** Height of the calm sea. */
  readonly sea: number;
  toy: ShownToy | null = null;
  private game: Game | null = null;
  private closed = false;
  private shaking = 0;
  private said = 0;
  private endAt = -1;
  private card: EndCard | null = null;
  private paper: number[] = [];
  private lastStep = 0;

  constructor(readonly h: PlayHost) {
    this.sea = h.land.info?.level ?? -1.42;
    this.wet = new Splashes(this.sea);
    const ui = (this.ui = document.createElement('div'));
    ui.className = 'ip';
    ui.innerHTML = `
<header class="ip-top"><button type="button" class="is-b" data-ip="back" aria-label="${esc(t('common.back'))}">${ICON.back}</button>
<div class="ip-count" role="status"></div>
<button type="button" class="is-b" data-ip="again" aria-label="${esc(t('play.again'))}">${ICON.restart}</button></header>
<div class="ip-say" aria-live="polite"></div>
<div class="ip-hint" role="status"></div>
<button type="button" class="ip-jump" data-ip="jump" aria-label="${esc(t('play.jump'))}">${ICON.jump}</button>
<section class="ip-end" hidden></section>`;
    h.page.append(ui);
    this.stick = new Stick(ui, { tap: (x, y) => this.card || this.game?.tap(x, y), jump: () => this.card || this.game?.jump() });
    ui.addEventListener('pointerdown', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ip]');
      if (b?.dataset.ip !== 'jump') return;
      e.preventDefault();
      h.sfx.unlock();
      this.hint('');
      this.game?.jump();
    });
    ui.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ip]');
      if (!b || b.dataset.ip === 'jump') return;
      h.sfx.unlock();
      h.sfx.click();
      switch (b.dataset.ip) {
        case 'back':
          return this.back();
        case 'again':
          this.begin();
          return this.game?.again();
        case 'next':
          this.begin();
          return this.game?.next();
      }
    });
    h.page.classList.add('playing');
  }

  // ---- begin and end --------------------------------------------------------------------------------------------------------

  async start(kind: GameKind, n = 0): Promise<boolean> {
    trail('game ' + kind);
    const { h } = this;
    const [ok, data] = await Promise.all([h.land.games(), fetchToyData(h.hero)]);
    if (this.closed || !ok || !data) return false;
    this.toy = h.show.add(data, { x: 0, z: 0, y: -40, scale: 0.42, bare: true });
    h.show.stage.bitLow = this.sea + 0.02;
    h.sfx.music.play({ 'prairie-theme': 0.62 }, 0.8);
    this.begin();
    this.ui.classList.add(kind);
    this.game = kind === 'raft' ? new RaftGame(this, n) : kind === 'race' ? new RaceGame(this, n) : kind === 'little' ? new LittleGame(this) : new SeekGame(this);
    return true;
  }

  /** A new round: the card goes. */
  private begin(): void {
    this.card = null;
    this.endAt = -1;
    const e = this.ui.querySelector<HTMLElement>('.ip-end');
    if (e) e.hidden = true;
    this.ui.classList.remove('over');
    this.stick.rest();
    this.h.lift(0);
  }

  back(): void {
    if (!this.game?.locked?.()) this.h.end();
  }

  free(): void {
    this.closed = true;
    const { h } = this;
    this.stick.free();
    this.game?.free();
    this.game = null;
    h.land.things = [];
    h.land.casters = [];
    h.land.shades = [];
    h.land.ripples = [];
    h.land.auras = [];
    h.show.stage.bitLow = -0.985;
    if (this.toy) {
      const i = h.show.toys.indexOf(this.toy);
      if (i >= 0) h.show.toys.splice(i, 1);
      h.show.stage.free(this.toy.mesh);
    }
    h.sfx.music.stop(0.6);
    window.clearTimeout(this.said);
    window.clearTimeout(this.hintTimer);
    h.page.classList.remove('playing');
    this.ui.remove();
  }

  renew(): void {
    void this.h.land.games().then(() => this.game?.renew());
  }

  /** The round is over: the card comes up in a moment. */
  end(card: EndCard, wait = 1.5): void {
    this.card = card;
    this.endAt = wait;
  }

  // ---- every picture ----------------------------------------------------------------------------------------------------------

  /** `dt` seconds later (before the camera moves). */
  frame(dt: number): void {
    const { h } = this;
    h.land.things.length = h.land.shades.length = h.land.ripples.length = h.land.auras.length = h.land.casters.length = 0;
    this.dress = () => {};
    this.game?.step(dt);
    this.wet.show(h.land, h.show.clock);
    this.shaking = Math.max(0, this.shaking - dt * 3);
    if (this.endAt >= 0) {
      this.endAt -= dt;
      if (this.endAt < 0) this.showCard();
    }
  }

  /** The living toy stands there now. `foot`: height of its feet; `ground`: of what is under it (null: water). */
  wear(x: number, foot: number, z: number, yaw: number, ground: number | null, slope: readonly number[] = [0, 0], shade = true, cast = true): void {
    const { h, toy } = this;
    const H = this.game?.hero;
    if (!toy || !H) return;
    toy.x = x;
    toy.z = z;
    toy.y = foot + H.lift;
    toy.scale = H.size;
    const turn = yaw - (TURNED[h.hero] ?? 0) * RAD;
    const p = toy.pose;
    this.dress = () => {
      p.yaw += turn;
      p.squash *= H.squash;
      p.lean += H.lean;
    };
    if (cast) {
      Object.assign(this.double, { mesh: h.hero, x, z, y: toy.y + H.size, size: H.size, yaw, squash: H.squash, roll: H.lean });
      h.land.casters.push(this.double);
    }
    if (!shade || H.state === 'wet') return;
    const g = ground ?? this.sea + 0.01;
    const up = Math.max(0, toy.y - g);
    const k = 0.62 / (1 + 1.1 * up);
    const r = H.size * (1.05 + 0.4 * up);
    h.land.shades.push(x + 0.04, g + 0.012, z - 0.02, k, r, 0, 0, r, slope[0], slope[1]);
    h.land.shades.push(x + 0.02, g + 0.013, z, k * 0.8, r * 0.62, 0, 0, r * 0.62, slope[0], slope[1]);
  }

  /** The living toy is drawn by itself: for the sun its light copy stands there. */
  private readonly double = thing('', 0.4, { reach: 1.5 });

  /** What the toy does by itself is written just before it is drawn; what the player does comes on top. */
  dress: () => void = () => {};

  get film(): Game['film'] {
    return this.game?.film;
  }

  /** The camera of this picture. */
  look(c: Camera): Camera {
    if (this.shaking > 0 && !calm()) {
      const s = this.shaking * this.shaking * 0.09;
      const q = this.h.show.clock * 41;
      c.look = [c.look[0] + s * Math.sin(q), c.look[1] + s * Math.sin(q * 1.31 + 1), c.look[2]];
    }
    return c;
  }

  shake(v: number): void {
    this.shaking = Math.max(this.shaking, v);
  }

  // ---- fingers ------------------------------------------------------------------------------------------------------------------

  /** The finger that steers, and where it was (games without a stick). */
  private pull = { id: -1, x: 0 };

  down(id: number, x: number, y: number): void {
    if (this.card) return;
    if (this.game?.touch) return this.game.touch(x, y);
    if (this.game?.drag) this.pull = { id, x };
    else this.hint('');
    this.stick.down(id, x, y);
  }
  move(id: number, x: number, y: number): void {
    this.stick.move(id, x, y);
    if (id !== this.pull.id || !this.stick.held || this.card) return;
    this.game?.drag?.(x - this.pull.x);
    this.pull.x = x;
  }
  up(id: number, x: number, y: number, ok: boolean): void {
    this.stick.up(id, x, y, ok);
  }

  // ---- what every toy does --------------------------------------------------------------------------------------------------------

  /** Sounds and swinging ears for a step of the player's toy at a place of the island. */
  felt(what: string, force: number, x: number, z: number, level = this.sea): void {
    const { h, toy } = this;
    const life = toy?.life;
    const now = h.show.clock;
    if (what === 'step') {
      life?.jolt(9 * force, 0, 0.5);
      if (now - this.lastStep > 0.12) h.sfx.isle('land', 0.26);
      this.lastStep = now;
    } else if (what === 'jump') {
      life?.jolt(-34);
      h.sfx.isle('take', 0.5);
    } else if (what === 'land') {
      life?.jolt(20 + 30 * force);
      if (force > 0.4) h.sfx.isle('land', 0.55);
    } else if (what === 'fall') {
      this.wet.add(x, z, now, 0.7, calm(), level);
      h.sfx.isle('splash', 0.3);
      h.native.haptic('bump');
      this.say(t('raft.splash'), 800, 'small');
      life?.stagger(1);
    } else if (what === 'back') {
      life?.jolt(26);
      h.sfx.isle('land', 0.4);
    }
  }

  /** Pieces of paper fly up from a place (`wide`: from all over it). */
  confetti(x: number, y: number, z: number, n: number, wide = 0, power = 1): void {
    if (calm()) return;
    const now = this.h.show.clock;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const c = PAPER[i % PAPER.length];
      const out = 1.4 * Math.random() * power;
      this.paper.push(x + (Math.random() - 0.5) * wide, y, z + (Math.random() - 0.5) * wide, now + Math.random() * 0.2 * (wide ? 1 : 0.3), Math.cos(a) * out, (3.4 + 4 * Math.random()) * power, Math.sin(a) * out, 0.05, c[0], c[1], c[2], Math.random());
    }
    if (this.paper.length > 12 * 480) this.paper.splice(0, this.paper.length - 12 * 480);
    this.h.show.stage.throwBits(new Float32Array(this.paper));
  }

  // ---- words ----------------------------------------------------------------------------------------------------------------------

  private counted = '';
  /** What stands in the counter above. */
  count(html: string): void {
    if (html === this.counted) return;
    this.counted = html;
    const c = this.ui.querySelector('.ip-count');
    if (c) c.innerHTML = html;
  }

  /** A word in the middle of the picture. */
  say(text: string, ms: number, cls = ''): void {
    const s = this.ui.querySelector<HTMLElement>('.ip-say');
    if (!s) return;
    const b = document.createElement('b');
    b.className = cls;
    b.textContent = text;
    b.style.animationDuration = ms + 'ms';
    s.replaceChildren(b);
    window.clearTimeout(this.said);
    this.said = window.setTimeout(() => b.remove(), ms);
  }

  private hintTimer = 0;
  hint(text: string, ms = 5000): void {
    const s = this.ui.querySelector<HTMLElement>('.ip-hint');
    if (!s) return;
    window.clearTimeout(this.hintTimer);
    s.classList.toggle('on', !!text);
    if (!text) return;
    s.textContent = text;
    this.hintTimer = window.setTimeout(() => s.classList.remove('on'), ms);
  }

  private showCard(): void {
    const c = this.card;
    const e = this.ui.querySelector<HTMLElement>('.ip-end');
    if (!e || !c) return;
    const star = (k: number) => `<i class="${k < c.stars ? 'on' : ''}" style="--k:${k}">${sign('star')}</i>`;
    const record = c.best > 0 && c.secs < c.best;
    e.innerHTML = `<div class="ip-stars">${[0, 1, 2].map(star).join('')}</div>
<h2>${esc(c.title)}</h2>
<p><b>${clock(c.secs)}</b>${record ? `<em>${esc(t('raft.record'))}</em>` : c.best > 0 ? `<span>${esc(t('raft.best', { t: clock(c.best) }))}</span>` : ''}</p>
<div class="ip-acts">${c.retry ? `<button type="button" class="main" data-ip="again">${ICON.restart}<span>${esc(t('play.again'))}</span></button>` : `<button type="button" class="main" data-ip="next">${ICON.play}<span>${esc(c.next)}</span></button><button type="button" data-ip="again">${ICON.restart}<span>${esc(t('play.again'))}</span></button>`}<button type="button" data-ip="back">${ICON.home}<span>${esc(t('isle.name'))}</span></button></div>`;
    e.hidden = false;
    this.ui.classList.add('over');
    const { cam } = this.h;
    this.h.lift(cam.h > 520 ? Math.min(0.5, (e.offsetHeight + 20) / Math.max(1, cam.h)) : 0);
    this.h.sfx.round();
  }
}
