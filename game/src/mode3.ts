// 4.0: the game in 3D inside the real game: the next egg (family) or ball (plain) of the player's journey, its stars,
// the way on to the next one, and the way back home. The board itself is box-ui.ts.

import type { Sfx } from './audio';
import { BoxScreen } from './box-ui';
import { adsMayWake } from './flow';
import type { Riddle } from './box-ui';
import { t } from './i18n';
import { GEMS, STONES, keepAt, keptOf, level3, gemCutOf } from './journey3';
import type { Style3 } from './journey3';
import type { Native } from './native';
import type { Store } from './store';
import { trail } from './trail';

export interface Mode3Host {
  host: HTMLElement;
  store: Store;
  sfx: Sfx;
  native: Native;
  /** The land of the world the player is in, as a picture, and whether it is night there. */
  land(): { picture: string; night: boolean };
  /** A pause for an ad, when one is due; the game goes on with level `n` afterwards. */
  adBreak(n: number): Promise<void>;
  /** The music of the flat game steps back while a 3D board plays. */
  quiet(on: boolean): void;
  home(): void;
  /** This phone cannot show 3D: the game goes on flat. */
  flat(): void;
  /** 4.0.1 (second round): the player goes on to the next egg or ball (he likes it: a try-out becomes his view). */
  onward?(): void;
  /** 4.0.2: this egg is a try-out from the flat game: its end also offers the way back. */
  trial?(): boolean;
}

/** 5.0: the land of a level (tests: ?debug&eggland=snow:1). */
const eggLandOf = (_n: number): string => /[?&]debug/.test(location.search) ? (/[?&]eggland=([a-z]+:?\d?)/.exec(location.search)?.[1] ?? 'meadow') : 'meadow';

export class Mode3 {
  private page: BoxScreen | null = null;
  private busy = false;

  constructor(private readonly d: Mode3Host) {}

  get active(): boolean {
    return !!this.page;
  }

  private style(): Style3 {
    return this.d.store.data.settings.style === 'pure' ? 'pure' : 'family';
  }

  /** The next level of the player's journey in his style. */
  start(): void {
    const style = this.style();
    const way = this.d.store.data.d3[style];
    const l = level3(style, way.level, this.d.store.data.settings.hard);
    const land = this.d.land();
    // 4.0.1: the same level at the same difficulty, left half done: it comes back as it was
    const kept = keptOf(way, l.n, l.hard);
    const riddle: Riddle = {
      key: l.key,
      others: l.others,
      what: l.what,
      shape: l.shape,
      seed: l.seed,
      land: land.picture,
      night: style === 'pure' ? true : land.night,
      land3: style === 'family' ? eggLandOf(l.n) : undefined,
      round: 1,
      pure: style === 'pure',
      stones: STONES[l.stones],
      title: `${t('egg.level', { n: l.n })} · ${t('hard.' + l.hard)}`,
      kept,
      slipEvery: style === 'family' ? (l.hard >= 2 ? 3 : l.hard === 1 ? 5 : 0) : 0,
      early: l.n <= 3, // (4.0.2: the plain style too: its first balls say how the stars are kept)
      // (eight colours, four cuts: thirty-two levels before one comes back)
      gem: style === 'pure' ? GEMS[(l.n - 1) % GEMS.length] : undefined,
      gemCut: gemCutOf(l.n),
      n: l.n,
      trial: !!this.d.trial?.(),
    };
    this.close(false);
    this.d.quiet(true);
    const page = new BoxScreen(
      this.d.host,
      this.d.sfx,
      riddle,
      {
        haptic: (k) => this.d.native.haptic(k),
        beat: (w) => this.d.native.beat(w),
        done: (stars) => this.keep(style, l.n, stars),
        mark: (k) => {
          keepAt(this.d.store.data.d3[style], { n: l.n, hard: l.hard, ...k });
          this.d.store.save();
        },
        next: () => void this.on(l.n),
        home: () => this.leave(),
      },
      way.level === 1,
    );
    this.page = page;
    void page.open().then(
      (ok) => {
        if (this.page !== page) return;
        trail(ok ? `egg: ${style} level ${l.n} is open` : 'egg: no 3D on this phone, the game goes on flat');
        if (ok) return;
        // no 3D on this phone: back to the flat game, and it stays there
        this.close(true);
        this.d.flat();
      },
      () => {
        if (this.page !== page) return;
        trail('egg: the 3D page failed, the game goes on flat');
        this.close(true);
        this.d.flat();
      },
    );
  }

  /** A level is won: its stars are kept at once, whatever the player does next. */
  private keep(style: Style3, n: number, stars: number): void {
    const way = this.d.store.data.d3[style];
    way.stars[String(n)] = Math.max(way.stars[String(n)] ?? 0, stars);
    if (way.level <= n) way.level = n + 1;
    way.at = null; // 4.0.1: nothing is left half done (at any difficulty: the level is behind him)
    way.more = [];
    this.d.store.data.ads.since++; // counts like a flat level for the ad breaks between boards
    this.d.store.save();
    if (adsMayWake(this.d.store.data)) this.d.native.startAds(); // in silence, as after a flat level
    trail(`egg: ${style} level ${n} won, ${stars} stars`);
  }

  /** On to the next level, after an ad when one is due. */
  private async on(n: number): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.d.onward?.();
    try {
      await this.d.adBreak(n + 1);
    } finally {
      this.busy = false;
    }
    if (this.page) this.start();
  }

  /** Test mode: one step of the journey playing by itself: a free arrow, a name, or the way on. */
  auto(): void {
    const next = document.querySelector('.box-name.next') as HTMLElement | null;
    if (next) return next.click();
    const page = this.page as unknown as { play?: { open: boolean; used: number; board: { left: number; frees(): number[] }; tap(i: number): void } } | null;
    const p = page?.play;
    if (!p || !p.open) return;
    const names = [...document.querySelectorAll('.box-name')] as HTMLButtonElement[];
    const name = names.find((b) => !b.disabled);
    if (this.style() !== 'pure' && p.used >= 1 && name) return name.click();
    const free = p.board.frees();
    if (free.length) p.tap(free[0]);
  }

  /** The player goes home. */
  leave(): void {
    this.close(true);
    this.d.home();
  }

  close(music: boolean): void {
    const p = this.page;
    this.page = null;
    if (!p) return;
    p.close();
    if (music) {
      if (this.style() !== 'pure') this.d.sfx.music.stop(); // the plain style keeps its music on the home screen
      this.d.quiet(false);
    }
  }
}
