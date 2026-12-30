// 5.0: the online duel as the player sees it: who he is there, the newest races of others, the search for somebody, and
// what comes after a race. The way to the server is online.ts, the race itself duel-ui.ts.
//
// Nobody can write anything to anybody: a toy, an invented name, a rank and the arrows are all that travels. When nobody is
// there, he runs against the race that a real player has left, and the game says so.

import type { Sfx } from './audio';
import { TOYS } from './cards';
import { decodeRace, encodeRace, raceMs, rankOf, starsAfter } from './duel';
import type { NetSave, Race } from './duel';
import { STAR, esc, rankBadge, tenths } from './duel-ui';
import type { Arena, ArenaHost, EndCard, Outcome, Setup } from './duel-ui';
import { emit } from './events';
import { language, t } from './i18n';
import { ICON } from './icons';
import { NAMES, nameAt } from './names';
import type { Native } from './native';
import { Line, NoLine, find, leaveRace, raceAt, races, report } from './online';
import type { Left, Room, Who } from './online';
import { RANK_STARS } from './duel';
import type { Store } from './store';
import { trail } from './trail';

declare const __PRIVACY_URL__: string;

/** So long the game looks for somebody (ms), and when the player wants to wait longer. */
const SEEK_MS = 12000;
const LONGER_MS = 60000;
/** So long the other one may think about a rematch. */
const REMATCH_MS = 25000;
/** Races shown on the page. */
const ROWS = 8;
/** Nobody frees arrows faster than this, on average (ms). */
const HUMAN_MS = 110;

const LANDS: readonly string[] = ['meadow', 'desert', 'blossom', 'autumn', 'candy', 'jungle', 'lagoon', 'glacier', 'reef', 'aurora', 'peaks'];

export interface NetDeps {
  host: HTMLElement;
  store: Store;
  sfx: Sfx;
  native: Native;
  look(): ArenaHost;
  toy(): string;
  /** The sheet with the toys, on this page. */
  pickToy(page: HTMLElement, then: () => void): void;
  /** A race on the screen. `leave`: what happens when he goes out of it. */
  play(s: Setup, over: (o: Outcome) => EndCard, leave: () => void): Arena;
  /** On, after an ad when one is due. */
  after(run: () => void, n: number): Promise<void>;
  /** Back to the page of the duel. */
  hub(): void;
}

/** A race that somebody has left, and what is in it. */
interface Course {
  left: Left;
  race: Race;
}

export class OnlineMode {
  page: HTMLElement | null = null;
  private line: Line | null = null;
  /** The newest races (null: not read yet). */
  private list: Course[] | null = null;
  private trouble = false;
  private news = '';
  /** Counts up with everything that ends a search or a page: whatever comes later is too late. */
  private turn = 0;
  private room: Room | null = null;
  private watch = 0;
  private spin = 0;

  constructor(private readonly d: NetDeps) {}

  get active(): boolean {
    return !!this.page;
  }

  private get net(): NetSave {
    return this.d.store.data.duel.net;
  }

  private get way(): Line {
    return (this.line ??= new Line());
  }

  private get me(): Who {
    const n = this.net;
    if (n.name < 0) {
      n.name = Math.floor(Math.random() * NAMES.length);
      this.d.store.save();
    }
    return { name: n.name, toy: Math.max(0, TOYS.indexOf(this.d.toy())), rank: rankOf(n.stars).rank };
  }

  // ---- his page --------------------------------------------------------------------------------

  /** Opens the page (the first time: what goes over the net, and does he want that?). */
  open(): void {
    this.quit();
    trail('duel: online');
    this.draw();
    if (!this.net.ok) return this.ask();
    void this.read();
  }

  /** Takes the page away. A room that is open is left. */
  close(): void {
    this.quit();
    this.page?.remove();
    this.page = null;
  }

  private quit(): void {
    this.turn++;
    window.clearInterval(this.watch);
    window.clearInterval(this.spin);
    this.room?.leave();
    this.room = null;
  }

  private show(html: string, cls: string, act: (what: string, b: HTMLElement) => void): HTMLElement {
    const { pure, night } = this.d.look();
    const old = this.page;
    const p = document.createElement('main');
    p.className = `du-hub du-net ${cls}${pure ? ' pure' : ''}${night ? ' night' : ''}${old ? ' still' : ''}`;
    p.innerHTML = html;
    p.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do], [data-race]');
      if (!b || !p.contains(b)) return;
      this.d.sfx.unlock();
      this.d.sfx.click();
      act(b.dataset.do ?? 'race', b);
    });
    if (old) old.replaceWith(p);
    else this.d.host.append(p);
    this.page = p;
    return p;
  }

  private head(what = 'home'): string {
    return `<header class="du-head"><button type="button" class="ibtn" data-do="${what}" aria-label="${esc(t('common.back'))}">${ICON.back}</button><h1>${esc(t('net.name'))}</h1><span class="ibtn none"></span></header>`;
  }

  private face(toy: string, i: 0 | 1, big = false): string {
    if (this.d.look().pure) return `<span class="du-coin${big ? ' big' : ''} c${i}"></span>`;
    return `<img src="assets/pics/${big ? '' : 't/'}${toy}.webp" alt="" draggable="false">`;
  }

  private draw(): void {
    const me = this.me;
    const { stars } = rankOf(this.net.stars);
    const got = Array.from({ length: RANK_STARS }, (_, k) => STAR.replace('<svg', `<svg class="${k < stars ? 'on' : ''}"`)).join('');
    const at = this.page?.querySelector('.du-scroll')?.scrollTop ?? 0;
    const p = this.show(
      `${this.head()}
<div class="du-scroll">
  <section class="dn-me">
    <button type="button" class="dn-toy" data-do="toy" aria-label="${esc(t('duel.toy'))}">${this.face(this.d.toy(), 0, true)}</button>
    <div class="dn-id">
      <span class="dn-name"><b>${esc(nameAt(me.name))}</b><button type="button" data-do="name" aria-label="${esc(t('net.another'))}">${DICE}</button></span>
      <span class="dn-rank">${rankBadge(me.rank)}<span class="du-got">${got}</span></span>
    </div>
    <button type="button" class="du-btn main" data-do="play">${ICON.play}<span>${esc(t('net.play'))}</span></button>
    <p class="dn-news"${this.news ? '' : ' hidden'}>${esc(this.news)}</p>
  </section>
  <section class="du-cup dn-last">
    <h2>${WORLD}<span>${esc(t('net.last'))}</span></h2>
    <div class="dn-rows">${this.rows()}</div>
  </section>
  <p class="du-rule">${esc(t('net.rule'))}</p>
</div>`,
      '',
      (what, b) => {
        if (what === 'race') return this.against(this.list?.find((c) => String(c.left.at) === b.dataset.race) ?? null);
        if (what === 'home') return this.d.hub();
        if (what === 'play') return void this.seek(SEEK_MS);
        if (what === 'retry') return void this.read();
        if (what === 'toy') return this.d.pickToy(p, () => this.draw());
        if (what === 'name') this.rename(b);
      },
    );
    const sc = p.querySelector('.du-scroll');
    if (sc) sc.scrollTop = at;
  }

  /** Another invented name. */
  private rename(b: HTMLElement): void {
    const n = this.net;
    n.name = (n.name + 1 + Math.floor(Math.random() * (NAMES.length - 1))) % NAMES.length;
    this.d.store.save();
    const x = this.page?.querySelector<HTMLElement>('.dn-name b');
    if (x) {
      x.textContent = nameAt(n.name);
      x.classList.remove('pop');
      void x.offsetWidth;
      x.classList.add('pop');
    }
    b.classList.toggle('roll');
  }

  private rows(): string {
    if (this.trouble) return `<p class="dn-empty">${esc(t('net.off.sub'))}</p><button type="button" class="du-btn" data-do="retry">${ICON.restart}<span>${esc(t('net.retry'))}</span></button>`;
    if (!this.list) return '<span class="dn-wait"><i></i><i></i><i></i></span>';
    if (!this.list.length) return `<p class="dn-empty">${esc(t('net.last.none'))}</p>`;
    return this.list
      .slice(0, ROWS)
      .map(({ left, race }) => {
        const been = this.net.met.includes(left.at);
        return `<button type="button" class="dn-row${been ? ' been' : ''}" data-race="${left.at}">${this.face(race.toy, 1)}<span><b>${esc(nameAt(left.who.name))}${rankBadge(left.who.rank)}</b><small>${esc(ago(left.at, this.way.time))}</small></span><time>${tenths(raceMs(race))}</time>${been ? ICON.check : ICON.play}</button>`;
      })
      .join('');
  }

  /** Reads the newest races, and how his own have done. */
  private async read(): Promise<void> {
    const turn = this.turn;
    this.trouble = false;
    try {
      const got = await races(this.way);
      this.list = got.map(open).filter((c): c is Course => !!c && !this.mine(c.left));
      await this.reports();
    } catch (e) {
      if (!(e instanceof NoLine)) throw e;
      this.trouble = !this.list;
    }
    if (turn === this.turn && this.page && !this.page.querySelector('.du-sheet') && this.page.querySelector('.dn-me')) this.draw();
  }

  private mine(l: Left): boolean {
    return this.net.kept.some((k) => k.i === l.i && k.at === l.at);
  }

  /** How many have run against his races since he looked last. */
  private async reports(): Promise<void> {
    const n = this.net;
    let ran = 0;
    let won = 0;
    const still = [];
    for (const k of n.kept) {
      const l = await raceAt(this.way, k.i, k.at);
      if (!l) continue; // newer races have pushed it out
      ran += Math.max(0, l.w - k.w) + Math.max(0, l.f - k.f);
      won += Math.max(0, l.w - k.w);
      still.push({ ...k, w: l.w, f: l.f });
    }
    n.kept = still;
    if (ran) this.news = t('net.news', { n: ran, w: won });
    this.d.store.save();
  }

  /** The first time: what the others see, and which way it goes. */
  private ask(): void {
    const p = this.page;
    if (!p) return;
    const s = document.createElement('div');
    s.className = 'du-sheet dn-ask';
    s.innerHTML = `<div class="du-box">${WORLD}<h2>${esc(t('net.ask'))}</h2><ul><li>${esc(t('net.ask.1'))}</li><li>${esc(t('net.ask.2'))}</li><li>${esc(t('net.ask.3'))}</li></ul>
<div class="du-acts"><button type="button" class="du-btn main" data-do="yes">${ICON.check}<span>${esc(t('net.ask.go'))}</span></button><button type="button" class="du-btn" data-do="no"><span>${esc(t('net.ask.no'))}</span></button></div>
<a class="dn-more" href="${__PRIVACY_URL__}" target="_blank" rel="noopener">${esc(t('settings.privacy'))}</a></div>`;
    s.addEventListener('click', (e) => {
      e.stopPropagation();
      const a = (e.target as HTMLElement).closest('a');
      if (a && this.d.native.bridge) {
        e.preventDefault();
        return this.d.native.openUrl(__PRIVACY_URL__);
      }
      const what = (e.target as HTMLElement).closest<HTMLElement>('[data-do]')?.dataset.do;
      if (!what) return;
      this.d.sfx.unlock();
      this.d.sfx.click();
      if (what === 'no') return this.d.hub();
      this.net.ok = true;
      this.d.store.save();
      s.remove();
      void this.read();
    });
    p.append(s);
  }

  // ---- somebody to play with -------------------------------------------------------------------

  /** Looks for somebody who is there right now. */
  private async seek(ms: number): Promise<void> {
    this.quit();
    const turn = this.turn;
    const on = (): boolean => turn === this.turn;
    const me = this.me;
    trail('online: seek');
    const p = this.show(
      `${this.head('stop')}
<div class="du-call dn-seek">
  <div class="dn-two">${this.face(this.d.toy(), 0, true)}<em>VS</em><span class="dn-who">${this.face('heart', 1, true)}</span></div>
  <h2>${esc(t('net.seek'))}</h2>
  <span class="dn-bar"><i style="animation-duration:${ms}ms"></i></span>
  <button type="button" class="du-btn" data-do="stop"><span>${esc(t('net.stop'))}</span></button>
</div>`,
      'seeking',
      () => this.open(),
    );
    const img = p.querySelector<HTMLImageElement>('.dn-who img');
    if (img) {
      let k = Math.floor(Math.random() * TOYS.length);
      this.spin = window.setInterval(() => (img.src = `assets/pics/t/${TOYS[(k = (k + 7) % TOYS.length)]}.webp`), 170);
    }
    let room: Room | null = null;
    try {
      room = await find(this.way, me, ms, on);
    } catch (e) {
      if (!(e instanceof NoLine)) throw e;
      if (on()) this.offline(() => void this.seek(ms));
      return;
    }
    if (!on()) return room?.leave();
    window.clearInterval(this.spin);
    if (!room) return void this.nobody();
    this.d.sfx.hint();
    this.live(room);
  }

  /** Nobody is there: the race of a real player, or he leaves one himself. */
  private async nobody(): Promise<void> {
    const turn = this.turn;
    try {
      const got = await races(this.way);
      this.list = got.map(open).filter((c): c is Course => !!c && !this.mine(c.left));
    } catch (e) {
      if (!(e instanceof NoLine)) throw e;
      if (turn === this.turn) this.offline(() => void this.seek(SEEK_MS));
      return;
    }
    if (turn !== this.turn) return;
    const c = this.choose();
    trail(`online: nobody, ${c ? 'a race' : 'no race'}`);
    const name = c ? nameAt(c.left.who.name) : '';
    this.show(
      `${this.head()}
<div class="du-call">
  ${c ? this.face(c.race.toy, 1, true) : this.face(this.d.toy(), 0, true)}
  <h2>${esc(t('net.nobody'))}</h2>
  <p>${esc(c ? t('net.nobody.race', { name, when: ago(c.left.at, this.way.time) }) : t('net.alone'))}</p>
  <button type="button" class="du-btn main" data-do="go">${ICON.play}<span>${esc(c ? t('net.against', { name }) : t('net.alone.go'))}</span></button>
  <button type="button" class="du-btn" data-do="longer"><span>${esc(t('net.longer'))}</span></button>
</div>`,
      '',
      (what) => {
        if (what === 'longer') return void this.seek(LONGER_MS);
        if (what === 'home') return this.open();
        if (c) this.against(c);
        else this.alone();
      },
    );
  }

  private offline(again: () => void): void {
    this.quit();
    this.show(
      `${this.head()}
<div class="du-call">
  ${this.face(this.d.toy(), 0, true)}
  <h2>${esc(t('net.off'))}</h2>
  <p>${esc(t('net.off.sub'))}</p>
  <button type="button" class="du-btn main" data-do="again">${ICON.restart}<span>${esc(t('net.retry'))}</span></button>
</div>`,
      '',
      (what) => (what === 'again' ? again() : this.open()),
    );
  }

  /** A race he has not met yet, by somebody about as fast as he is. */
  private choose(): Course | null {
    const all = this.list ?? [];
    const pool = all.filter((c) => !this.net.met.includes(c.left.at));
    const from = (pool.length ? pool : all).slice();
    const mine = this.net.ms;
    if (mine) from.sort((a, b) => Math.abs(raceMs(a.race) - mine) - Math.abs(raceMs(b.race) - mine));
    return from[Math.floor(Math.random() * Math.min(3, from.length))] ?? null;
  }

  // ---- the races -----------------------------------------------------------------------------------

  private setup(seed: number, toy: string, name: string, rank: number): Omit<Setup, 'foe'> {
    const me = this.me;
    return { seed, toys: [this.d.toy(), toy], names: [t('duel.you'), name], sizes: [1, 1], land: LANDS[seed % LANDS.length], ranks: [me.rank, rank] };
  }

  /** The page goes, the race comes. */
  private play(s: Setup, over: (o: Outcome) => EndCard, leave: () => void): Arena {
    this.page?.remove();
    this.page = null;
    return this.d.play(s, over, leave);
  }

  /** Somebody is there: both start at the same moment. */
  private live(room: Room): void {
    this.room = room;
    window.clearInterval(this.watch);
    const him = room.other;
    const name = nameAt(him.name);
    const arena = this.play(
      { foe: { kind: 'live', wire: room }, tag: { text: t('net.live'), live: true }, ...this.setup(room.seed, TOYS[him.toy] ?? 'heart', name, him.rank) },
      (o) => {
        const from = this.net.stars;
        if (o.how !== 'cut') this.count(o, starsAfter(from, o.won, o.how === 'race'));
        const close = o.how === 'race' && o.his >= 0 && o.race ? Math.abs(o.his - o.ms) : Infinity;
        const card: EndCard = {
          title: o.how === 'cut' ? t('net.cut') : o.how === 'left' ? t('net.left', { name }) : o.won ? t('duel.won') : t('duel.lost'),
          lines: [...(o.how === 'race' ? [`${o.race ? tenths(o.ms) : part(o.parts[0])}  ·  ${name} ${o.his >= 0 ? tenths(o.his) : part(o.parts[1])}`] : []), ...(close < 1500 ? [t('net.near', { t: seconds(close) })] : [])],
          rank: { from, to: this.net.stars },
          moods: o.how === 'race',
          note: '',
          buttons: [],
        };
        this.afterLive(arena, card, room, name, o.how === 'race');
        return card;
      },
      () => this.open(),
    );
  }

  /** While the card after a live race is there: does he want another one, has he gone? */
  private afterLive(arena: Arena, card: EndCard, room: Room, name: string, there: boolean): void {
    let state: 'free' | 'asked' | 'gone' = there && !room.gone() ? 'free' : 'gone';
    const write = (note: string): void => {
      const next = { label: t('net.new'), icon: ICON.play, main: state === 'gone', run: () => this.fresh() };
      card.note = note;
      card.moods = card.moods && state !== 'gone';
      card.buttons = [
        ...(state === 'gone' ? [] : [{ label: state === 'asked' ? t('net.asked', { name }) : t('duel.again'), icon: ICON.restart, main: true, off: state === 'asked', run: () => void ask() }]),
        next,
        { label: t('common.back'), run: () => this.open() },
      ];
    };
    const turn = this.turn;
    const ask = async (): Promise<void> => {
      if (state !== 'free') return;
      state = 'asked';
      write('');
      arena.card(card);
      const yes = await room.again(REMATCH_MS);
      if (turn !== this.turn) return;
      if (yes) return this.live(room);
      state = 'gone';
      write(t('net.gone', { name }));
      arena.card(card);
    };
    write('');
    let wants = false;
    window.clearInterval(this.watch);
    this.watch = window.setInterval(() => {
      if (state !== 'free') return;
      if (room.gone() || room.quiet() > 20000) {
        state = 'gone';
        write(there ? t('net.gone', { name }) : '');
        arena.card(card);
      } else if (room.asked && !wants) {
        wants = true;
        this.d.sfx.hint();
        write(t('net.wants', { name }));
        arena.card(card);
      }
    }, 400);
  }

  /** Somebody else, after an ad when one is due. */
  private fresh(): void {
    this.quit();
    void this.d.after(() => void this.seek(SEEK_MS), 3);
  }

  /** ... and after an ad for which the page was loaded again. */
  resume(): void {
    this.open();
    if (this.net.ok) void this.seek(SEEK_MS);
  }

  /** Against the race that somebody has left. */
  private against(c: Course | null): void {
    if (!c) return;
    this.quit();
    const { left, race } = c;
    const name = nameAt(left.who.name);
    const first = !this.net.met.includes(left.at);
    this.play(
      { foe: { kind: 'ghost', race }, tag: { text: `${t('net.kept')} · ${ago(left.at, this.way.time)}`, live: false }, ...this.setup(race.seed, race.toy, name, left.who.rank) },
      (o) => {
        const from = this.net.stars;
        this.count(o, first ? starsAfter(from, o.won, false) : from);
        if (first) {
          this.net.met = [...this.net.met, left.at].slice(-80);
          void report(this.way, left.i, !o.won).catch(() => {});
        }
        const his = raceMs(race);
        const near = o.race ? Math.abs(his - o.ms) : Infinity;
        return {
          title: o.won ? t('duel.won') : t('duel.lost'),
          lines: [`${o.race ? tenths(o.ms) : part(o.parts[0])}  ·  ${name} ${tenths(his)}`, ...(near < 1500 ? [t('net.near', { t: seconds(near) })] : [])],
          rank: { from, to: this.net.stars },
          buttons: [
            { label: t('net.new'), icon: ICON.play, main: true, run: () => this.fresh() },
            { label: t('duel.again'), icon: ICON.restart, run: () => this.against(c) },
            { label: t('common.back'), run: () => this.open() },
          ],
        };
      },
      () => this.open(),
    );
  }

  /** Nobody there, and no race of anybody: he leaves the first one. */
  private alone(): void {
    this.quit();
    const seed = (Math.random() * 0xffffffff) >>> 0;
    this.play({ foe: { kind: 'race' }, ...this.setup(seed, '', '', 0), ranks: undefined }, (o) => {
      this.keep(o);
      return {
        title: t('duel.race'),
        lines: [t('duel.time', { t: tenths(o.ms) }), t('net.waits')],
        buttons: [
          { label: t('net.new'), icon: ICON.play, main: true, run: () => this.fresh() },
          { label: t('common.back'), run: () => this.open() },
        ],
      };
    }, () => this.open());
  }

  /** What a race against somebody changes in his book. */
  private count(o: Outcome, stars: number): void {
    const n = this.net;
    const d = this.d.store.data.duel;
    n.played++;
    d.played++;
    if (o.won) {
      n.won++;
      d.won++;
    }
    n.stars = stars;
    emit({ type: 'duel', won: o.won, foe: 'net' });
    this.keep(o);
    this.d.store.save();
  }

  /** His own race stays for those who find nobody. */
  private keep(o: Outcome): void {
    if (!o.race) return;
    const n = this.net;
    n.ms = Math.round(n.ms ? n.ms * 0.6 + o.ms * 0.4 : o.ms);
    const code = encodeRace({ ...o.race, from: '' });
    if (!code) return;
    void leaveRace(this.way, this.me, code, raceMs(o.race))
      .then((k) => {
        if (!k) return;
        n.kept = [...n.kept, { ...k, w: 0, f: 0 }].slice(-6);
        this.d.store.save();
      })
      .catch(() => {}); // (no connection: it is not kept)
  }

  // ---- coming and going ------------------------------------------------------------------------------

  /** « Back » on one of these pages. */
  back(): void {
    const s = this.page?.querySelector('.du-sheet');
    if (s && !s.classList.contains('dn-ask')) return s.remove();
    if (this.page?.querySelector('.dn-me')) return this.d.hub();
    this.open();
  }

  /** The app goes into the background: nobody waits in vain for him. */
  hide(): void {
    if (this.page?.classList.contains('seeking')) this.open();
  }
}

/** Opens a race; null: it is damaged, or no human was that fast. */
function open(left: Left): Course | null {
  const race = decodeRace(left.code);
  if (!race || race.runs.some((run) => run.reduce((a, m) => a + m.dt, 0) < run.length * HUMAN_MS)) return null;
  return { left, race };
}

/** « 5 minutes ago », in the language of the game. */
function ago(at: number, now: number): string {
  const s = Math.max(0, (now - at) / 1000);
  const [n, unit]: [number, Intl.RelativeTimeFormatUnit] = s < 3600 ? [Math.max(1, Math.round(s / 60)), 'minute'] : s < 86400 ? [Math.round(s / 3600), 'hour'] : [Math.round(s / 86400), 'day'];
  try {
    return new Intl.RelativeTimeFormat(language(), { numeric: 'auto' }).format(-n, unit);
  } catch {
    return new Date(at).toLocaleDateString(language(), { day: 'numeric', month: 'short' });
  }
}

/** How far somebody got: 70 %. */
function part(v: number): string {
  try {
    return new Intl.NumberFormat(language(), { style: 'percent', maximumFractionDigits: 0 }).format(v);
  } catch {
    return `${Math.round(v * 100)} %`;
  }
}

/** 0.3 (with the comma or the point of the language). */
function seconds(ms: number): string {
  return (Math.max(1, Math.round(ms / 100)) / 10).toLocaleString(language(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

const DICE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4.6" fill="none" stroke="currentColor" stroke-width="2.1"/><g fill="currentColor"><circle cx="8.300" cy="8.300" r="1.550"/><circle cx="15.700" cy="8.300" r="1.550"/><circle cx="12" cy="12" r="1.550"/><circle cx="8.300" cy="15.700" r="1.550"/><circle cx="15.700" cy="15.700" r="1.550"/></g></svg>';
export const WORLD =
  '<svg class="dn-world" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#3FA9F5"/><path d="M9.500 15.500c3.400-4.700 8-6.300 12.500-5.700 1.700 2.600-.8 4.100-3.200 5.100-.7 2.200 1.700 2.900.7 5.100-2.300 1.500-4.900.5-6.200 2.800-1.400 1.900-4.700 1.200-7.200.2.200-2.900 1.300-5.600 3.400-7.500Zm16.200 8.700c3.200-1.700 7.400-.8 8.900 1.900 1.900 1 4.300.5 5.700 2.100-.9 4.600-3.500 8.500-7.200 11-2.500-.5-2.300-3.300-3.700-5-2.400-1.500-5.600-2.600-5.200-6 .3-1.500.6-3 1.500-4Zm5.700-13.200c3.200 1.300 5.700 3.500 7.500 6.300-1.600 1.300-3.600.5-5.100-.7-2.300-.4-4.300-1.500-4-3.500.3-.9.9-1.600 1.600-2.100ZM15 34.500c2 .3 3.300 1.900 3 4-2.200-.8-4.300-2-6-3.600.8-.5 1.900-.6 3-.4Z" fill="#7BD36B"/><path d="M13 10.500a18 18 0 0 1 9-4.300" stroke="#fff" stroke-width="2.600" stroke-linecap="round" fill="none" opacity=".75"/></svg>';
