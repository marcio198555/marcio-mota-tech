// 5.0: everything around a duel: its page (two on this phone, the cup, the guest of the month, a friend far away), the
// invitation of a friend, what is kept, and what comes after the last arrow. The duel itself is duel-ui.ts.

import type { Sfx } from './audio';
import { TOYS } from './cards';
import { CUP, beaten, decodeRace, encodeRace, guestKey, guestOf, paceOf, raceMs } from './duel';
import type { DuelSave, Race, Rival, Size } from './duel';
import { Arena, STAR, esc, time } from './duel-ui';
import type { ArenaHost, EndCard, Foe, Outcome, Setup } from './duel-ui';
import { emit } from './events';
import { t } from './i18n';
import { ICON, SIGN } from './icons';
import { level3 } from './journey3';
import { raceLink } from './links';
import type { Native } from './native';
import { picture } from './pictures';
import type { Save, Store } from './store';
import { trail } from './trail';

/** Levels of the player from which the duel stands on his home screen. */
export const DUEL_FROM = 3;

export interface DuelDeps {
  host: HTMLElement;
  store: Store;
  sfx: Sfx;
  native: Native;
  /** The look of the game right now. */
  look(): Pick<ArenaHost, 'theme' | 'mono' | 'clay' | 'keep' | 'pure' | 'night'>;
  /** The game behind it rests (its board gives its memory back, its music steps back). */
  rest(on: boolean): void;
  adBreak(n: number): Promise<void>;
  home(): void;
}

/** Toys everybody has from the start. */
const FIRST: readonly string[] = ['heart', 'catface', 'dogface', 'teddy', 'bee', 'whale'];

/** The toys that can play for the player: the first ones, those he has found, and the opponents he has beaten. */
export function ownToys(s: Save): string[] {
  const out = new Set<string>(FIRST);
  for (const r of CUP) if ((s.duel.cup[r.key] ?? 0) > 0) out.add(r.key);
  for (const id of Object.keys(s.pics)) {
    const k = s.pics[id] > 0 ? picture(Number(id))?.key : null;
    if (k) out.add(k);
  }
  const eggs = Math.min(80, (s.d3?.family?.level ?? 1) - 1);
  for (let n = 1; n <= eggs; n++) out.add(level3('family', n).key);
  return [...out].filter((k) => TOYS.includes(k));
}

/** Pairs of lands for the two halves of a phone. */
const PAIRS: readonly (readonly [string, string])[] = [
  ['meadow', 'lagoon'],
  ['desert', 'glacier'],
  ['blossom', 'reef'],
  ['autumn', 'aurora'],
  ['candy', 'neon'],
  ['jungle', 'peaks'],
];

export class DuelMode {
  private page: HTMLElement | null = null;
  private arena: Arena | null = null;
  private busy = false;
  /** Duels won on this phone since the page was opened: below, above. */
  private score: [number, number] = [0, 0];
  private lands = Math.floor(Math.random() * PAIRS.length);
  /** What starts again with « Rematch ». */
  private last: (() => void) | null = null;

  constructor(private readonly d: DuelDeps) {}

  get active(): boolean {
    return !!this.page || !!this.arena;
  }

  private get save(): DuelSave {
    return this.d.store.data.duel;
  }

  private get toy(): string {
    const own = ownToys(this.d.store.data);
    return own.includes(this.save.toy) ? this.save.toy : own[0];
  }

  private look(): ArenaHost {
    const { host, sfx, native } = this.d;
    return { host, sfx, haptic: (k) => native.haptic(k), ...this.d.look() };
  }

  // ---- the page of the duel --------------------------------------------------------------

  /** Opens the page. */
  open(): void {
    this.leaveArena();
    this.d.rest(true);
    this.music(false);
    this.d.store.data.seen.duel = true;
    this.draw();
  }

  private draw(): void {
    const { pure, night } = this.look();
    const old = this.page;
    const at = old?.querySelector('.du-scroll')?.scrollTop ?? 0;
    const p = document.createElement('main');
    p.className = `du-hub${pure ? ' pure' : ''}${night ? ' night' : ''}${old ? ' still' : ''}`;
    const n = beaten(this.save);
    const now = new Date();
    const guest = guestOf(now, n);
    const got = this.save.guests[guestKey(now)] ?? 0;
    const stars = (k: number): string => `<span class="du-got">${[0, 1, 2].map((i) => STAR.replace('<svg', `<svg class="${i < k ? 'on' : ''}"`)).join('')}</span>`;
    const pic = (key: string): string => `<img src="assets/pics/t/${key}.webp" alt="" draggable="false">`;
    const road = CUP.map((r, i) => {
      const s = this.save.cup[r.key] ?? 0;
      const state = s ? 'won' : i === n ? 'next' : 'shut';
      const inner = pure ? `<span class="du-num">${ROMAN[i]}</span>` : pic(r.key);
      return `<button type="button" class="du-foe ${state}" data-foe="${i}" aria-label="${esc(this.nameOf(r, i))}${s ? ', ' + s + '/3' : ''}">${inner}${state === 'shut' ? SIGN.padlock : ''}<b>${pure ? '' : esc(r.name)}</b>${s ? stars(s) : ''}</button>`;
    }).join('');
    const goal = n < CUP.length ? CUP[n] : null;
    p.innerHTML = `
<header class="du-head"><button type="button" class="ibtn" data-do="home" aria-label="${esc(t('common.back'))}">${ICON.back}</button><h1>${esc(t('duel.name'))}</h1>${
      pure ? '<span class="ibtn none"></span>' : `<button type="button" class="ibtn du-mine" data-do="toy" aria-label="${esc(t('duel.toy'))}">${pic(this.toy)}</button>`
    }</header>
<div class="du-scroll">
  <button type="button" class="du-card pair" data-do="pair">${pairArt(pure, this.toy)}<span><b>${esc(t('duel.pair'))}</b><small>${esc(t('duel.pair.sub'))}</small></span></button>
  <section class="du-cup">
    <h2>${SIGN.cup}${esc(t('duel.cup'))}<small>${n}/${CUP.length}</small></h2>
    <p>${esc(n < CUP.length ? t('duel.cup.sub') : t('duel.cup.won'))}</p>
    <div class="du-road">${road}</div>
    ${goal ? `<button type="button" class="du-btn main" data-do="next">${ICON.play}<span>${esc(t('duel.foe', { name: this.nameOf(goal, n) }))}</span></button>` : ''}
  </section>
  <div class="du-two">
    ${pure ? '' : `<button type="button" class="du-card guest" data-do="guest">${pic(guest.key)}<span><b>${esc(guest.name)}</b><small>${esc(t('duel.guest'))}</small>${got ? stars(got) : ''}</span></button>`}
    <button type="button" class="du-card far" data-do="far">${PLANE}<span><b>${esc(t('duel.far'))}</b><small>${esc(t('duel.far.sub'))}</small></span></button>
  </div>
  <p class="du-rule">${esc(t('duel.rule'))}</p>
</div>`;
    p.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      this.d.sfx.unlock();
      this.d.sfx.click();
      const foe = b.dataset.foe;
      if (foe !== undefined) return this.pickFoe(Number(foe), b);
      switch (b.dataset.do) {
        case 'home':
          return this.leave();
        case 'toy':
          return this.chooseToy();
        case 'pair':
          this.score = [0, 0];
          return this.pairUp();
        case 'next':
          return this.against(beaten(this.save));
        case 'guest':
          return this.against(-1);
        case 'far':
          return this.race();
      }
    });
    if (old) old.replaceWith(p);
    else this.d.host.append(p);
    this.page = p;
    const sc = p.querySelector('.du-scroll');
    if (sc) sc.scrollTop = at;
  }

  private nameOf(r: Rival, i: number): string {
    return this.look().pure ? t('duel.foe.n', { n: i + 1 }) : r.name;
  }

  private pickFoe(i: number, b: HTMLElement): void {
    const n = beaten(this.save);
    if (i <= n) return this.against(i);
    // not yet: it shakes its head, and says who comes first
    b.classList.remove('no');
    void b.offsetWidth;
    b.classList.add('no');
    this.tell(t('duel.shut', { name: this.nameOf(CUP[n], n) }));
  }

  private tellTimer = 0;
  private tell(text: string): void {
    const p = this.page;
    if (!p) return;
    let x = p.querySelector<HTMLElement>('.du-tell');
    if (!x) {
      x = document.createElement('div');
      x.className = 'du-tell';
      x.setAttribute('role', 'status');
      p.append(x);
    }
    x.textContent = text;
    x.classList.add('on');
    window.clearTimeout(this.tellTimer);
    this.tellTimer = window.setTimeout(() => x?.classList.remove('on'), 2200);
  }

  /** The toys that can play for him. */
  private chooseToy(): void {
    const p = this.page;
    if (!p) return;
    const own = ownToys(this.d.store.data);
    const s = document.createElement('div');
    s.className = 'du-sheet';
    s.innerHTML = `<div class="du-box"><h2>${esc(t('duel.toy'))}</h2><div class="du-toys">${own
      .map((k) => `<button type="button" data-toy="${k}" class="${k === this.toy ? 'on' : ''}" aria-label="${esc(k)}"><img src="assets/pics/t/${k}.webp" alt="" loading="lazy" draggable="false"></button>`)
      .join('')}</div></div>`;
    s.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-toy]');
      if (!b && e.target !== s) return;
      this.d.sfx.click();
      if (b?.dataset.toy) {
        this.save.toy = b.dataset.toy;
        this.d.store.save();
      }
      s.remove();
      this.draw();
    });
    p.append(s);
  }

  // ---- the duels -------------------------------------------------------------------------

  private begin(s: Setup, over: (o: Outcome) => EndCard, chose: (i: 0 | 1, toy: string, size: Size) => void = () => {}): void {
    this.leaveArena();
    this.d.rest(true);
    this.page?.remove();
    this.page = null;
    this.music(true);
    trail(`duel: ${s.foe.kind}`);
    this.arena = new Arena(this.look(), s, {
      over: (o) => {
        this.d.store.data.ads.since++;
        const card = over(o);
        this.d.store.save();
        return card;
      },
      chose,
      again: () => void this.after(() => this.last?.(), 1), // (this button is only on the page for two)
      leave: () => this.open(),
    });
  }

  /** The next duel, after an ad when one is due. */
  private async after(run: () => void, n = 0): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.d.adBreak(n);
    } finally {
      this.busy = false;
    }
    if (this.active) run();
  }

  private seed(): number {
    return (Math.random() * 0xffffffff) >>> 0;
  }

  /** Two on this phone. */
  pairUp(): void {
    this.last = () => this.pairUp();
    const own = ownToys(this.d.store.data);
    const mine = this.toy;
    const other = own.includes(this.save.toy2 ?? '') && this.save.toy2 !== mine ? (this.save.toy2 as string) : own.find((k) => k !== mine) ?? own[0];
    this.lands = (this.lands + 1) % PAIRS.length;
    const nameOf = (k: string): string => [...CUP].find((r) => r.key === k)?.name ?? t('pic.name.' + k);
    this.begin(
      {
        foe: { kind: 'pair' },
        seed: this.seed(),
        toys: [mine, other],
        names: ['', ''],
        sizes: [...this.save.sizes],
        land: '',
        lands: [PAIRS[this.lands][0], PAIRS[this.lands][1]],
        score: this.score,
        choice: own,
        nameOf,
      },
      (o) => {
        this.save.pairs++;
        this.score[o.won ? 0 : 1]++;
        emit({ type: 'duel', won: true, foe: 'pair' });
        return { title: '', lines: [], buttons: [] };
      },
      (i, toy, size) => {
        this.save.sizes[i] = size;
        if (i === 0) this.save.toy = toy;
        else this.save.toy2 = toy;
        this.d.store.save();
      },
    );
  }

  /** Against a toy of the cup (`i`), or the guest of the month (-1). */
  against(i: number): void {
    const n = beaten(this.save);
    const guest = i < 0;
    if (!guest && (i > n || i >= CUP.length)) return this.open();
    this.last = () => this.against(i);
    const r = guest ? guestOf(new Date(), n) : CUP[i];
    const s = this.d.store.data;
    const pace = paceOf(r, s.settings.hard ?? 1, this.save.lost[r.key] ?? 0);
    this.begin(
      { foe: { kind: 'toy', rival: r, pace }, seed: this.seed(), toys: [this.toy, r.key], names: [t('duel.you'), this.nameOf(r, i)], sizes: [1, 1], land: r.land },
      (o) => {
        this.save.played++;
        emit({ type: 'duel', won: o.won, foe: guest ? 'guest' : 'cup' });
        if (!o.won) {
          this.save.lost[r.key] = (this.save.lost[r.key] ?? 0) + 1;
          return {
            title: t('duel.lost'),
            lines: [t('duel.best', { n: o.best })],
            buttons: [
              { label: t('duel.again'), icon: ICON.restart, main: true, run: () => void this.after(() => this.against(i), 10 + i) },
              { label: t('common.back'), run: () => this.open() },
            ],
          };
        }
        this.save.won++;
        delete this.save.lost[r.key];
        const stars = o.rounds[1] ? 2 : 3;
        const book = guest ? this.save.guests : this.save.cup;
        const key = guest ? guestKey(new Date()) : r.key;
        const first = !(book[key] > 0);
        book[key] = Math.max(book[key] ?? 0, stars);
        const m = beaten(this.save);
        const next = !guest && i + 1 < CUP.length ? i + 1 : -1;
        const race = o.race;
        const cupWon = !guest && first && m === CUP.length;
        return {
          title: cupWon ? t('duel.cup.won') : t('duel.won'),
          stars,
          lines: [first && !guest && !this.look().pure ? t('duel.plays', { name: r.name }) : t('duel.best', { n: o.best })],
          buttons: [
            next >= 0 ? { label: t('duel.next', { name: this.nameOf(CUP[next], next) }), icon: ICON.play, main: true, run: () => void this.after(() => this.against(next), 10 + next) } : { label: t('duel.again'), icon: ICON.restart, main: true, run: () => void this.after(() => this.against(i), 10 + i) },
            ...(race ? [{ label: t('duel.send'), icon: ICON.share, run: () => this.send(race, 'duel.text') }] : []),
            { label: t('common.back'), run: () => this.open() },
          ],
        };
      },
    );
  }

  /** Alone against the clock: the race for a friend. */
  race(): void {
    this.last = () => this.race();
    const land = PAIRS[(this.lands = (this.lands + 1) % PAIRS.length)][0];
    this.begin({ foe: { kind: 'race' }, seed: this.seed(), toys: [this.toy, ''], names: [t('duel.you'), ''], sizes: [1, 1], land }, (o) => {
      const race = o.race;
      return {
        title: t('duel.race'),
        lines: [t('duel.time', { t: time(o.ms) }), t('duel.best', { n: o.best })],
        buttons: [
          ...(race ? [{ label: t('duel.send'), icon: ICON.share, main: true, run: () => this.send(race, 'duel.text') }] : []),
          { label: t('duel.again'), icon: ICON.restart, run: () => void this.after(() => this.race(), 2) },
          { label: t('common.back'), run: () => this.open() },
        ],
      };
    });
  }

  /** The race of a friend that came with a link. */
  private meet(g: Race): void {
    this.last = () => this.meet(g);
    const name = g.from || t('duel.from.none').replace(/[!！].*$/, '').slice(0, 0) || '?';
    this.begin({ foe: { kind: 'ghost', race: g }, seed: g.seed, toys: [this.toy, g.toy], names: [t('duel.you'), g.from || name], sizes: [g.size, g.size], land: PAIRS[g.seed % PAIRS.length][0] }, (o) => {
      const race = o.race;
      emit({ type: 'duel', won: o.won, foe: 'friend' });
      this.save.played++;
      if (o.won) this.save.won++;
      return {
        title: o.won ? t('duel.won') : t('duel.lost'),
        lines: o.won ? [`${time(o.ms)}  ·  ${g.from || '?'} ${time(raceMs(g))}`] : [t('duel.time', { t: time(raceMs(g)) })],
        buttons: [
          ...(race ? [{ label: t('duel.reply'), icon: ICON.share, main: true, run: () => this.send(race, 'duel.reply.text') }] : [{ label: t('duel.again'), icon: ICON.restart, main: true, run: () => void this.after(() => this.meet(g)) }]),
          { label: t('duel.new'), icon: ICON.play, run: () => void this.after(() => this.race(), 2) },
          { label: t('common.back'), run: () => this.open() },
        ],
      };
    });
  }

  /** Sends a race: the sheet of the phone opens with the text and the link. */
  private send(r: Race, text: string): void {
    const code = encodeRace({ ...r, from: this.save.name });
    if (!code) return;
    this.d.native.share(`${t(text, { t: time(raceMs(r)) })} ${raceLink(code)}`);
  }

  /** A link with a race: who sends it, his toy, and one button. False: the code is damaged. */
  invite(code: string): boolean {
    const g = decodeRace(code);
    if (!g) return false;
    this.leaveArena();
    this.d.rest(true);
    this.page?.remove();
    const { pure, night } = this.look();
    const p = document.createElement('main');
    p.className = `du-hub du-invite${pure ? ' pure' : ''}${night ? ' night' : ''}`;
    p.innerHTML = `
<header class="du-head"><button type="button" class="ibtn" data-do="home" aria-label="${esc(t('common.back'))}">${ICON.back}</button><h1>${esc(t('duel.name'))}</h1><span class="ibtn none"></span></header>
<div class="du-call">
  ${pure ? '<span class="du-coin big c1"></span>' : `<img src="assets/pics/${g.toy}.webp" alt="" draggable="false">`}
  <h2>${esc(g.from ? t('duel.from', { name: g.from }) : t('duel.from.none'))}</h2>
  <p>${esc(t('duel.from.sub'))}</p>
  <p class="du-time0">${esc(t('duel.time', { t: time(raceMs(g)) }))}</p>
  <button type="button" class="du-btn main" data-do="go">${ICON.play}<span>${esc(t('duel.go'))}</span></button>
</div>`;
    p.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      this.d.sfx.unlock();
      this.d.sfx.click();
      if (b.dataset.do === 'go') this.meet(g);
      else this.leave();
    });
    this.d.host.append(p);
    this.page = p;
    return true;
  }

  // ---- coming and going ------------------------------------------------------------------

  private music(on: boolean): void {
    const { pure } = this.look();
    if (on) this.d.sfx.music.play({ [pure ? 'pur-theme' : 'prairie-theme']: pure ? 0.75 : 0.8 }, 0.9);
    else if (pure) this.d.sfx.music.play({ 'pur-theme': 0.55 });
    else this.d.sfx.music.stop();
    this.d.sfx.setKey(261.63, false); // both pieces are in C
  }

  private leaveArena(): void {
    const a = this.arena;
    this.arena = null;
    a?.dispose();
  }

  /** Home. */
  leave(): void {
    this.close();
    this.d.home();
  }

  close(): void {
    const was = this.active;
    this.leaveArena();
    this.page?.remove();
    this.page = null;
    if (!was) return;
    if (!this.look().pure) this.d.sfx.music.stop();
    this.d.rest(false);
  }

  /** « Back »: a duel stops first, then it is left; the page goes home. */
  back(): void {
    const sheet = this.page?.querySelector('.du-sheet');
    if (sheet) return sheet.remove();
    if (this.arena && !this.arena.over && !this.arena.paused) return this.arena.pause();
    if (this.arena) return this.open();
    this.leave();
  }

  /** After an ad the page was loaded afresh: on with what was to come (see `after`). */
  resume(n: number): void {
    if (n === 1) this.pairUp();
    else if (n === 2) this.race();
    else if (n === 9) this.against(-1);
    else if (n >= 10) this.against(n - 10);
    else this.open();
  }

  /** During an ad the boards of the duel keep no pictures in memory. */
  rest(on: boolean): void {
    this.arena?.rest(on);
  }

  /** The app goes into the background. */
  hide(): void {
    this.arena?.pause();
  }

  /** Test mode. */
  auto(): void {
    if (!this.arena) return (this.page?.querySelector('[data-do="next"], [data-do="go"]') as HTMLElement | null)?.click();
    if (this.arena.over) (document.querySelector('.du-end .du-btn.main') as HTMLElement | null)?.click();
    else this.arena.auto();
  }
}

const ROMAN: readonly string[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/** A phone between two players, seen from above. */
function pairArt(pure: boolean, toy: string): string {
  const face = (cls: string, key: string, coin: string): string => (pure ? `<span class="du-coin ${coin} ${cls}"></span>` : `<img class="${cls}" src="assets/pics/t/${key}.webp" alt="" draggable="false">`);
  return `<span class="du-art">${face('a', toy === 'catface' ? 'dogface' : 'catface', 'c1')}<i></i>${face('b', toy, 'c0')}</span>`;
}

const PLANE =
  '<svg class="du-plane" viewBox="0 0 48 48" aria-hidden="true"><path d="M5 23.5 43 6 34 41l-11.500-8.500L16 40l-1-11.800Z" fill="#8FD3FF"/><path d="M43 6 15 28.200 16 40l6.500-7.500L34 41Z" fill="#58C4FF"/><path d="M43 6 22.500 32.500 16 40l-1-11.800Z" fill="#2E8FD0"/></svg>';

export type { Foe };
