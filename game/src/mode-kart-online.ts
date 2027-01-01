// 5.0: the races over the net as the player sees them: « against anybody » or « with a friend » (a code of ten arrows),
// the waiting room, the names over the cars, the results and the next round. The race itself runs in mode-kart.ts; what
// travels is kart-link.ts, the room is kart-room.ts. Nobody can write anything: a toy, a car, an invented name, a rank,
// where the car is, and two gestures. One switch turns all of it off: ONLINE in online.ts.

import { doorOpens, grown, small } from './age';
import { TOYS } from './cards';
import { chooserHtml, stepBadge, toStep } from './difficulty';
import { rankOf } from './duel';
import { esc, rankBadge } from './duel-ui';
import { t } from './i18n';
import { ICON } from './icons';
import { Race } from './kart';
import type { KartEvent } from './kart';
import type { KartShow } from './kart-show';
import type { KartSound } from './kart-sound';
import { Link, START_AFTER } from './kart-link';
import type { Person } from './kart-link';
import { friendCode, roomOfCode } from './kart-net';
import { KartRoom, findRace } from './kart-room';
import type { Me } from './kart-room';
import { COURSES, GARAGE } from './kart-save';
import type { CourseId, KartSave } from './kart-save';
import { kartLink } from './links';
import type { Sfx } from './audio';
import { NAMES, nameAt } from './names';
import type { Native } from './native';
import { Line, NoLine, ONLINE } from './online';
import type { Store } from './store';
import { trail } from './trail';
import { fitWords } from './ui';

declare const __PRIVACY_URL__: string;

/** What the races over the net need of the screen of the races (mode-kart.ts). */
export interface OnlineHost {
  d: { store: Store; sfx: Sfx; native: Native; toast(text: string, ms?: number): void };
  /** The layer of buttons and texts. */
  ui(): HTMLElement | null;
  /** Shows the page of the online races over the garage. */
  enter(): void;
  /** Back to the garage. */
  garage(): void;
  /** The results stand on the page. */
  settled(): void;
  /** Makes the chooser of the class on the page work. */
  classes(ui: HTMLElement): void;
  /** Loads the circuit and starts (with `this` as long as `racing`). */
  race(course: CourseId): void;
  sound: KartSound;
  save(): KartSave;
  driver(): string;
  /** Who computers drive as. */
  rivals: readonly string[];
}

/** How long a waiting room of strangers waits before computers fill the free seats (s). */
const WAIT_S = 10;
/** A race starts at the latest so long after its round was set, ready or not (ms). */
const PATIENCE_MS = 15000;
/** Nothing has got through for so long: the line is given up (ms). */
const DEAD_MS = 8000;
/** A room of strangers that should have begun so long ago is given up (s). */
const STUCK_S = 15;
/** So long alone in the room of a code: the friend cannot come (ms). */
const ALONE_MS = 30000;
/** So long the results wait for those who are still driving (ms). */
const LAST_MS = 20000;

type Screen = 'off' | 'ask' | 'hub' | 'type' | 'seek' | 'wait' | 'load' | 'race' | 'end';

const ARROWS = ['↑', '→', '↓', '←'];
const ARROW = (d: number): string => `<svg class="kn-arrow" style="transform:rotate(${d * 90}deg)" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l9 10h-5v10H8V12H3z" fill="currentColor"/></svg>`;
const WAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 13V5.5a1.5 1.5 0 013 0V11h1V4a1.5 1.5 0 013 0v7h1V6a1.5 1.5 0 013 0v9c0 4-2.700 7-6.500 7-2.800 0-4.300-1.200-6-3.500l-3-4.200c-.9-1.300.8-2.700 2-1.6z"/></svg>';
const HORN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9h4l8-5v16l-8-5H3zm15-1c2 2 2 6 0 8l-1.400-1.400c1.200-1.300 1.200-3.900 0-5.200zm2.800-2.800c3.600 3.600 3.600 10 0 13.600l-1.400-1.4c2.8-2.8 2.800-8 0-10.8z"/></svg>';
/** Stands at every computer driver: a computer is never taken for a person. */
export const CHIP = '<svg class="kn-chip" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 2h2v3h2V2h2v3h2a2 2 0 012 2v2h3v2h-3v2h3v2h-3v2a2 2 0 01-2 2h-2v3h-2v-3h-2v3H9v-3H7a2 2 0 01-2-2v-2H2v-2h3v-2H2V9h3V7a2 2 0 012-2h2zm0 7v6h6V9z"/></svg>';

const arrows = (code: string): string => [...code].map((c) => ARROW(Number(c))).join('');

export class KartOnline {
  /** A race over the net is being loaded or driven. */
  racing = false;
  link: Link | null = null;
  room: KartRoom | null = null;
  screen: Screen = 'off';
  private line: Line | null = null;
  private turn = 0;
  private timer = 0;
  private round = 0;
  private course: CourseId = 'beach';
  private code = '';
  private typed = '';
  /** Points of a round of friends, by seat. */
  private totals: number[] = [];
  private counted = -1;
  private hidden = 0;
  /** Since when I have been alone in the room. */
  private aloneAt = 0;
  private lostSaid = false;
  private reported = false;
  private endAt = 0;
  private waitGo: ((ok: boolean) => void) | null = null;
  private race: Race | null = null;
  /** Gestures already seen, and those on the screen (by seat: which, until). */
  private readonly moods: number[] = [];
  private readonly bubbles: { k: number; until: number }[] = [];
  private lastGesture = 0;
  private tags: HTMLElement[] = [];

  constructor(private readonly h: OnlineHost) {}

  private get way(): Line {
    return (this.line ??= new Line());
  }

  private get net() {
    return this.h.d.store.data.duel.net;
  }

  private get me(): Me {
    const n = this.net;
    if (n.name < 0) {
      n.name = Math.floor(Math.random() * NAMES.length);
      this.h.d.store.save();
    }
    return { name: n.name, toy: Math.max(0, TOYS.indexOf(this.h.driver())), car: Math.max(0, GARAGE.indexOf(this.h.save().car)), rank: rankOf(n.stars).rank };
  }

  // ---- in and out ---------------------------------------------------------------------------------------------------------------

  /** From the garage (or from a friend's link, with its code). */
  open(code = ''): void {
    if (!ONLINE) return;
    const { store, sfx, toast } = this.h.d;
    if (!grown(store.data)) {
      // strangers only from 13 on; whoever nobody knows yet is asked for his year of birth, once
      void doorOpens(store.data, () => store.flush(), () => sfx.click()).then((ok) => {
        if (ok) return this.open(code);
        this.h.garage(); // without its door to the net
        if (small(store.data)) toast(t('age.here'), 3200);
      });
      return;
    }
    this.leave();
    trail('kart: online');
    this.h.enter();
    if (!this.net.ok) return this.ask(code);
    if (code) void this.join(code);
    else this.hub();
  }

  /** Out of everything: the room is left. */
  leave(): void {
    this.turn++;
    window.clearInterval(this.timer);
    this.timer = 0;
    this.room?.leave();
    this.room = null;
    this.link = null;
    this.race = null;
    this.racing = false;
    this.screen = 'off';
    this.tags = [];
    this.bubbles.length = 0;
    this.waitGo?.(false);
    this.waitGo = null;
  }

  /** The back button. */
  back(): void {
    this.h.d.sfx.click();
    if (this.screen === 'hub' || this.screen === 'ask') {
      this.leave();
      this.h.garage();
    } else {
      this.leave();
      this.h.enter();
      this.hub();
    }
  }

  /** A button of these pages. False: not one of mine. */
  click(el: HTMLElement): boolean {
    const what = el.dataset.net;
    if (!what) return false;
    if (what === 'open') {
      this.h.d.sfx.click();
      this.open();
      return true;
    }
    const { sfx } = this.h.d;
    sfx.unlock();
    if (what !== 'arrow') sfx.click();
    if (what === 'back') this.back();
    else if (what === 'yes') {
      this.net.ok = true;
      this.h.d.store.save();
      if (this.code) void this.join(this.code);
      else this.hub();
    } else if (what === 'privacy') this.h.d.native.openUrl(__PRIVACY_URL__);
    else if (what === 'anybody') void this.seek();
    else if (what === 'make') void this.make();
    else if (what === 'enter') this.type('');
    else if (what === 'arrow') {
      sfx.note(Number(el.dataset.n) * 2);
      this.type(this.typed + el.dataset.n);
    } else if (what === 'erase') this.type(this.typed.slice(0, -1));
    else if (what === 'share') this.h.d.native.share(`${t('kn.share.text', { code: [...this.code].map((c) => ARROWS[Number(c)]).join('') })}\n${kartLink(this.code)}`);
    else if (what === 'start') this.startRound(0);
    else if (what === 'next') {
      if ((this.room?.dead ?? 0) > DEAD_MS) this.offline();
      else this.startRound(this.round + 1);
    }
    else if (what === 'again') {
      this.leave();
      this.h.enter();
      void this.seek();
    } else if (what === 'home') {
      this.leave();
      this.h.garage();
    } else if (what === 'wave' || what === 'honk') this.gesture(what === 'honk' ? 1 : 0);
    return true;
  }

  // ---- the pages ------------------------------------------------------------------------------------------------------------------

  private show(screen: Screen, html: string): HTMLElement | null {
    const ui = this.h.ui();
    if (!ui) return null;
    this.screen = screen;
    ui.innerHTML = `<div class="kn-page kn-${screen}">${html}</div>`;
    fitWords(ui, '.kn-page h2, .kn-page .cta b, .kn-page .kt-second span, .kn-seats small');
    return ui.firstElementChild as HTMLElement;
  }

  private head(title: string): string {
    return `<header class="kt-head"><button type="button" class="kt-round" data-net="back" aria-label="${esc(t('common.back'))}">${ICON.back}</button><h2>${esc(title)}</h2><span class="kn-space"></span></header>`;
  }

  /** The first time: what the others see, and which way it goes. */
  private ask(code: string): void {
    this.code = code;
    this.show(
      'ask',
      `${this.head(t('kn.online'))}<div class="kt-sheet"><h2>${esc(t('net.ask'))}</h2><ul><li>${esc(t('net.ask.1'))}</li><li>${esc(t('kn.ask.2'))}</li><li>${esc(t('net.ask.3'))}</li></ul>
<button type="button" class="cta" data-net="yes">${ICON.check}<b>${esc(t('net.ask.go'))}</b></button>
<div class="kt-pair"><button type="button" class="kt-second" data-net="back"><span>${esc(t('net.ask.no'))}</span></button>${__PRIVACY_URL__ ? `<button type="button" class="kt-second" data-net="privacy"><span>${esc(t('settings.privacy'))}</span></button>` : ''}</div></div>`,
    );
  }

  private hub(): void {
    const S = this.h.save();
    const me = this.me;
    this.code = this.typed = '';
    const page = this.show(
      'hub',
      `${this.head(t('kn.online'))}<div class="kt-sheet"><p class="kn-me"><img src="assets/pics/t/${this.h.driver()}.webp" alt=""><b>${esc(nameAt(me.name))}</b>${rankBadge(me.rank)}</p>
<div class="kt-class">${chooserHtml(toStep(S.speed, 0), (s) => t('kart.class.' + s))}</div>
<button type="button" class="cta" data-net="anybody">${ICON.flag}<b>${esc(t('kn.anybody'))}</b></button>
<h2>${esc(t('kn.friend'))}<small>${esc(t('kn.people'))}</small></h2>
<button type="button" class="kt-second kn-make" data-net="make">${ICON.share}<span>${esc(t('kn.make'))}</span></button>
<button type="button" class="kt-second kn-enter" data-net="enter">${ARROW(0)}<span>${esc(t('kn.enter'))}</span></button></div>`,
    );
    if (page) this.h.classes(page);
  }

  private type(code: string): void {
    this.typed = code.slice(0, 10);
    this.show(
      'type',
      `${this.head(t('kn.enter'))}<div class="kt-sheet"><p>${esc(t('kn.type'))}</p><p class="kn-code">${arrows(this.typed)}${'<i></i>'.repeat(10 - this.typed.length)}</p>
<div class="kn-pad">${[0, 3, 2, 1].map((d) => `<button type="button" class="d${d}" data-net="arrow" data-n="${d}" aria-label="${ARROWS[d]}">${ARROW(d)}</button>`).join('')}</div>
<button type="button" class="kt-second" data-net="erase"><span>${esc(t('common.erase'))}</span></button></div>`,
    );
    if (this.typed.length === 10) void this.join(this.typed);
  }

  private busy(title: string): void {
    this.show('seek', `${this.head(title)}<div class="kt-sheet"><span class="kn-spin"></span><button type="button" class="kt-second" data-net="back"><span>${esc(t('net.stop'))}</span></button></div>`);
  }

  // ---- into a room --------------------------------------------------------------------------------------------------------------

  /** No way to the server, or it is full: a kind word and at once a race against computer drivers. */
  private offline(): void {
    this.leave();
    this.h.d.toast(t('kn.full'), 3600);
    this.h.garage();
    this.h.race(COURSES[Math.floor(Math.random() * 4)]);
  }

  private async seek(): Promise<void> {
    this.leave();
    const turn = this.turn;
    const on = (): boolean => turn === this.turn;
    this.busy(t('kn.wait'));
    try {
      const room = await findRace(this.way, this.me, this.h.save().speed, on);
      if (!on()) return room?.leave();
      if (room) await room.until(() => room.loaded, 6000);
      if (!on()) return room?.leave();
      if (!room?.loaded) {
        room?.leave();
        return this.offline();
      }
      this.enterRoom(room);
    } catch (e) {
      if (!(e instanceof NoLine)) throw e;
      if (on()) this.offline();
    }
  }

  private async make(): Promise<void> {
    this.leave();
    const turn = this.turn;
    this.busy(t('kn.friend'));
    try {
      await this.way.sign();
      let room: KartRoom | null = null;
      for (let i = 0; i < 5 && !room && turn === this.turn; i++) {
        const b = crypto.getRandomValues(new Uint16Array(2));
        const code = friendCode(b[0] % 1000, b[1]);
        room = await KartRoom.open(this.way, this.me, this.h.save().speed, { slot: roomOfCode(code), code });
        if (room) this.code = code;
      }
      if (room) await room.until(() => room.loaded, 6000);
      if (turn !== this.turn) return room?.leave();
      if (!room?.loaded) {
        room?.leave();
        return this.offline();
      }
      this.enterRoom(room);
    } catch (e) {
      if (!(e instanceof NoLine)) throw e;
      if (turn === this.turn) this.offline();
    }
  }

  async join(code: string): Promise<void> {
    this.leave();
    const turn = this.turn;
    this.busy(t('kn.friend'));
    try {
      await this.way.sign();
      const room = roomOfCode(code) < 0 ? null : await KartRoom.join(this.way, this.me, roomOfCode(code), code);
      if (room) await room.until(() => room.loaded, 6000);
      if (turn !== this.turn) return room?.leave();
      if (room && !room.loaded) {
        room.leave();
        return this.offline();
      }
      if (!room || !room.same) {
        room?.leave();
        this.hub();
        return this.h.d.toast(t('kn.notfound'), 3200);
      }
      this.code = code;
      this.enterRoom(room);
    } catch (e) {
      if (!(e instanceof NoLine)) throw e;
      if (turn === this.turn) this.offline();
    }
  }

  private enterRoom(room: KartRoom): void {
    this.room = room;
    this.round = 0;
    this.totals = [];
    this.counted = -1;
    this.moods.length = 0;
    this.lostSaid = false;
    this.aloneAt = performance.now();
    this.seatsShown = '';
    room.changed = () => this.onRoom();
    room.heard = (seat, line) => this.link?.hear(seat, line);
    this.screen = 'wait';
    this.waiting();
    this.timer = window.setInterval(() => this.tick(), 300);
    this.tick();
  }

  // ---- the waiting room ----------------------------------------------------------------------------------------------------------

  private get nobody(): boolean {
    return !!this.room?.friend && this.room.seats.length < 2 && performance.now() - this.aloneAt > ALONE_MS;
  }

  private waiting(): void {
    const { room } = this;
    if (!room) return;
    const seats = room.seats;
    const chips = Array.from({ length: 8 }, (_, s) => {
      const q = seats.includes(s) ? room.person(s) : null;
      if (!q) return `<li class="free${room.friend ? '' : ' cpu'}">${room.friend ? '' : CHIP}<small>${room.friend ? '' : esc(t('kn.cpu'))}</small></li>`;
      return `<li class="${s === room.seat ? 'me' : ''}" data-seat="${s}"><img src="assets/pics/t/${TOYS[q.y] ?? 'heart'}.webp" alt=""><small>${esc(nameAt(q.n))}</small></li>`;
    }).join('');
    const code = room.friend
      ? `<p>${esc(t('kn.code.tell'))}</p><p class="kn-code" dir="ltr">${arrows(this.code)}</p><button type="button" class="kt-second kn-share" data-net="share">${ICON.share}<span>${esc(t('kn.share'))}</span></button>`
      : '';
    const go = room.friend ? (room.host === room.seat ? `<button type="button" class="cta" data-net="start">${ICON.flag}<b>${esc(t('kn.start'))}</b></button>` : `<p class="kn-note">${esc(t('kn.waithost', { name: nameAt(room.person(room.host)?.n) }))}</p>`) : `<p class="kn-note" data-count></p>`;
    // the class is that of whoever opened the room
    this.show('wait', `${this.head(t('kn.wait'))}<div class="kt-sheet"><p class="kn-class">${stepBadge(toStep(room.cls, 0))}</p>${code}<ul class="kn-seats">${chips}</ul>${this.nobody ? `<p class="kn-note" data-nofriend>${esc(t('kn.nofriend'))}</p>` : ''}${this.gestures()}${go}</div>`);
    this.count();
    this.drawBubbles();
  }

  private gestures(): string {
    return `<div class="kn-gestures"><button type="button" class="kt-round" data-net="wave" aria-label="${esc(t('kn.wave'))}">${WAVE}</button><button type="button" class="kt-round" data-net="honk" aria-label="${esc(t('kn.honk'))}">${HORN}</button></div>`;
  }

  private count(): void {
    const el = this.h.ui()?.querySelector('[data-count]');
    const { room } = this;
    if (!el || !room) return;
    const left = Math.max(0, Math.ceil(WAIT_S - (this.way.time - room.born) / 1000));
    el.textContent = Number.isFinite(left) ? t('kn.soon', { n: left }) : ''; // (the hour of the room is not known in the first moment)
  }

  private seatsShown = '';

  private onRoom(): void {
    const { room } = this;
    if (!room) return;
    this.hear();
    if (this.screen === 'wait') {
      if (room.seats.length > 1) this.aloneAt = performance.now();
      // written again only when something is different: a button must not vanish under the finger
      const now = room.seats.map((s) => `${s}.${room.person(s)?.y}`).join() + room.host + this.nobody;
      if (now !== this.seatsShown) {
        this.seatsShown = now;
        this.waiting();
      }
    }
    if (this.link) for (let s = 0; s < 8; s++) if (s !== room.seat && room.person(s)?.x) this.link.left(s);
    this.go();
  }

  private tick(): void {
    const { room } = this;
    if (!room) return;
    if (room.closed) {
      // the room is gone under our feet: a race that runs goes on against computers
      if (this.screen === 'wait' || this.screen === 'load') return this.offline();
    }
    // the server has stopped answering or turns us away before the start: the race against computers instead
    if ((this.screen === 'wait' || this.screen === 'load') && room.dead > DEAD_MS) return this.offline();
    // ... and a phone that is ready and never hears « go » does not sit there either
    const set = this.screen === 'load' && this.waitGo ? room.round(this.round) : null;
    if (set && !set.go && this.way.time - set.at > PATIENCE_MS + (STUCK_S + 10) * 1000) return this.offline();
    const iDecide = room.host === room.seat;
    if (this.screen === 'wait') {
      this.onRoom();
      this.count();
      if (!room.friend && iDecide && !room.round(0) && (this.way.time - room.born > WAIT_S * 1000 || room.seats.length === 8)) this.startRound(0);
      // whoever leads a room of strangers and does not start it (a broken phone, a cheat) keeps nobody waiting for ever
      if (!room.friend && !iDecide && !room.round(0) && this.way.time - room.born > (WAIT_S + STUCK_S) * 1000) return this.offline();
    }
    if (this.screen === 'wait' || this.screen === 'end') this.follow();
    if (this.screen === 'load') {
      const r = room.round(this.round);
      if (r && !r.go && iDecide && this.way.time - r.at > 1200) {
        const all = room.seats.every((s) => (room.person(s)?.w ?? -1) === this.round);
        if (all || this.way.time - r.at > PATIENCE_MS) void room.go(this.round);
      }
      // ... nor whoever leads and never says « go »: then anybody does
      if (r && !r.go && !iDecide && this.way.time - r.at > PATIENCE_MS + STUCK_S * 1000) void room.go(this.round);
      this.go();
    }
    this.drawBubbles();
    if (this.screen === 'end') this.results();
  }

  /** A round has been set that I belong to: into it. (Who came after it began waits for the next.) */
  private follow(): void {
    const { room } = this;
    if (!room || this.screen === 'load' || this.screen === 'race') return;
    const n = this.screen === 'end' ? this.round + 1 : this.round;
    const r = room.round(n);
    if (!r) return;
    if ((room.person(room.seat)?.at ?? 0) > r.at) {
      this.round = n + 1;
      return;
    }
    this.round = n;
    this.load(r.m, r.d);
  }

  private startRound(n: number): void {
    const { room } = this;
    if (!room || n > 9) return;
    const b = crypto.getRandomValues(new Uint32Array(2));
    // friends go round the circuits in their order, strangers get any of them
    const first = room.round(0)?.m;
    const m = n && first !== undefined ? (first + n) % COURSES.length : b[0] % COURSES.length;
    void room.startRound(n, m, b[1]);
  }

  private load(m: number, seed: number): void {
    const { room } = this;
    if (!room) return;
    const r = room.round(this.round);
    const people: (Person | null)[] = Array.from({ length: 8 }, (_, s) => {
      const q = room.person(s);
      if (!q || (s !== room.seat && (q.x || q.at > (r?.at ?? 0)))) return null;
      return { toy: TOYS[q.y] ?? 'heart', car: GARAGE[q.z] ?? 'kart', name: q.n, rank: q.l };
    });
    this.course = COURSES[Math.abs(Math.floor(m) || 0) % COURSES.length];
    this.link = new Link({ course: this.course, speed: room.cls, seed, people, me: room.seat, toys: this.h.rivals, cars: GARAGE.filter((c) => c !== 'golden'), names: NAMES.length });
    this.racing = true;
    this.reported = false;
    this.endAt = 0;
    this.screen = 'load';
    this.h.race(this.course);
  }

  /** The speed class of the race. */
  get speed(): number {
    return this.room?.cls ?? 0;
  }

  // ---- the race ---------------------------------------------------------------------------------------------------------------

  /** The circuit is there. True when everybody may start; false: it was given up. */
  ready(race: Race): Promise<boolean> {
    const { room, link } = this;
    if (!room || !link) return Promise.resolve(false);
    this.race = race;
    race.t = -START_AFTER;
    link.begin(race);
    room.ready(this.round);
    const ui = this.h.ui()?.querySelector('.kt-loadcard em');
    if (ui) ui.textContent = t('kn.load');
    return new Promise((done) => {
      this.waitGo = done;
      this.go();
    });
  }

  private go(): void {
    const done = this.waitGo;
    if (!done || !this.room?.round(this.round)?.go) return;
    this.waitGo = null;
    this.screen = 'race';
    this.room.racing = true;
    this.tags = [];
    done(true);
  }

  /** The race clock as the server has it (s; below 0 before « Go! »). */
  time(): number {
    const go = this.room?.round(this.round)?.go;
    return go ? (this.way.time - go) / 1000 - START_AFTER : -START_AFTER;
  }

  before(): void {
    this.link?.before();
  }

  after(events: readonly KartEvent[]): void {
    this.link?.after(events);
  }

  /** Every picture: my line goes out, names stand over the cars. */
  frame(race: Race, cast: KartShow | null): void {
    const { room, link } = this;
    if (!room || !link) return;
    const line = link.line(performance.now());
    if (line) void room.send(line);
    const me = race.karts[link.self];
    if (me.done !== null && !this.reported) {
      this.reported = true;
      this.report(room, this.round, me.done * 1000);
    }
    if (room.dead > DEAD_MS && !this.lostSaid && link.people > 1) {
      this.lostSaid = true;
      this.h.d.toast(t('kn.lost'), 3600);
    }
    if (cast && this.screen === 'race') this.names(race, cast);
  }

  /** On a bad line my time may not arrive: then once more, as long as it is the same race. */
  private report(room: KartRoom, round: number, ms: number): void {
    void room.report(round, ms).then((ok) => {
      if (!ok && this.room === room && this.round === round) window.setTimeout(() => this.room === room && this.round === round && this.report(room, round, ms), 2000);
    });
  }

  private names(race: Race, cast: KartShow): void {
    const ui = this.h.ui();
    const { link } = this;
    if (!ui || !link) return;
    let box = ui.querySelector<HTMLElement>('.kn-tags');
    if (!box) {
      box = document.createElement('div');
      box.className = 'kn-tags';
      box.innerHTML = race.karts.map((k) => {
        const f = link.face(k.i);
        return `<span class="${f.computer ? 'cpu' : 'man'}">${f.computer ? CHIP : ''}<b>${esc(f.computer ? t('kn.cpu') : nameAt(f.name))}</b><u></u></span>`;
      }).join('');
      ui.prepend(box);
      ui.querySelectorAll('.kt-order img').forEach((img, i) => img.classList.toggle('cpu', link.face(i).computer));
      if (link.people > 1) ui.querySelector('.kt-hud')?.insertAdjacentHTML('beforeend', `<button type="button" class="kt-round kn-honk" data-net="honk" aria-label="${esc(t('kn.honk'))}">${HORN}</button>`);
      this.tags = [...box.children] as HTMLElement[];
    }
    const now = performance.now();
    cast.bodies.forEach((b, i) => {
      const tag = this.tags[i];
      if (!tag) return;
      const f = link.face(i);
      const bubble = this.bubbles[f.seat];
      const gesture = bubble && bubble.until > now ? bubble.k : -1;
      // names near by; computer drivers only very near, so that the picture stays clear
      const near = b.far < (f.computer ? 10 : 34) && !f.me && cast.mode !== 'fly' && b.car.on;
      let on = near || gesture >= 0;
      if (on) {
        const [x, y, z] = cast.onPage([b.p[0], b.p[1] + 1.25, b.p[2]]);
        on = z > 1;
        if (on) tag.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
      }
      tag.classList.toggle('on', on);
      tag.classList.toggle('away', f.away);
      const u = tag.lastElementChild as HTMLElement;
      if (u.dataset.k !== String(gesture)) {
        u.dataset.k = String(gesture);
        u.innerHTML = gesture === 0 ? WAVE : gesture === 1 ? HORN : '';
      }
    });
  }

  private gesture(k: number): void {
    const { room } = this;
    if (!room || performance.now() - this.lastGesture < 1500) return;
    this.lastGesture = performance.now();
    room.gesture(k);
    this.bubbles[room.seat] = { k, until: performance.now() + 2000 };
    if (k === 1) this.h.sound.honk();
    this.drawBubbles();
  }

  private hear(): void {
    const { room } = this;
    if (!room) return;
    for (let s = 0; s < 8; s++) {
      const e = room.person(s)?.e;
      if (s === room.seat || typeof e !== 'number' || e === this.moods[s]) continue;
      this.moods[s] = e;
      this.bubbles[s] = { k: e % 10, until: performance.now() + 2000 };
      if (e % 10 === 1) this.h.sound.honk(0.7);
      this.drawBubbles();
    }
  }

  private drawBubbles(): void {
    const now = performance.now();
    this.h.ui()?.querySelectorAll<HTMLElement>('.kn-seats li[data-seat], .kn-rows li[data-seat]').forEach((li) => {
      const b = this.bubbles[Number(li.dataset.seat)];
      const k = b && b.until > now ? b.k : -1;
      let e = li.querySelector('u');
      if (!e) li.append((e = document.createElement('u')));
      if (e.dataset.k !== String(k)) {
        e.dataset.k = String(k);
        e.innerHTML = k === 0 ? WAVE : k === 1 ? HORN : '';
      }
    });
  }

  /** The app goes to the background or comes back. */
  away(on: boolean): void {
    const { room, link, race } = this;
    if (!room || !link) return;
    if (on) {
      if (this.hidden) return;
      this.hidden = performance.now();
      const line = race && this.screen === 'race' ? link.line(performance.now(), true) : null;
      if (line) void room.send(line, true);
    } else if (this.hidden) {
      const secs = (performance.now() - this.hidden) / 1000;
      this.hidden = 0;
      room.wake();
      if (race && this.screen === 'race') {
        race.t = Math.max(race.t, this.time());
        link.returned(secs);
      }
    }
  }

  // ---- after the race -----------------------------------------------------------------------------------------------------------

  /** Everybody's place (once mine is through), the points of the round, and on. */
  results(): void {
    const { link, race, room } = this;
    const ui = this.h.ui();
    if (!link || !race || !room || !ui) return;
    if (!this.endAt) this.endAt = performance.now();
    this.screen = 'end';
    // the same list on every phone: what each one has driven is in the room
    for (let s = 0; s < 8; s++) {
      const ms = room.finish(this.round, s);
      if (ms !== null && s !== room.seat) link.finished(s, ms, this.time());
    }
    // everybody's time is counted in thousandths, mine too: the order is the same on every phone
    for (const k of race.karts) if (k.done !== null) k.done = Math.round(k.done * 1000) / 1000;
    const persons = race.karts.filter((k) => !link.face(k.i).computer);
    const open = persons.some((k) => k.done === null && !link.face(k.i).away);
    const over = !open || performance.now() - this.endAt > LAST_MS;
    // who is still on the way: by where he is
    const order = [...race.karts].sort((a, b) => (a.done ?? 1e9) - (b.done ?? 1e9) || b.way - a.way);
    if (over && this.counted !== this.round) {
      this.counted = this.round;
      order.forEach((k, i) => (this.totals[link.seatOf[k.i]] = (this.totals[link.seatOf[k.i]] ?? 0) + Race.points(i + 1)));
    }
    const friends = room.friend;
    const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor((s * 10) % 10)}`;
    const rows = order
      .map((k, i) => {
        const f = link.face(k.i);
        const name = f.computer ? t('kn.cpu') : nameAt(f.name);
        return `<li class="${f.me ? 'me' : ''}${f.computer ? ' cpu' : ''}"${f.computer ? '' : ` data-seat="${f.seat}"`}><i>${i + 1}</i><img src="assets/pics/t/${k.toy}.webp" alt=""><img class="car" src="assets/pics/k/car-${k.car}.webp" alt=""><span>${f.computer ? CHIP : ''}<em>${esc(name)}</em></span><b>${k.done === null ? '…' : clock(k.done)}</b>${friends ? `<strong>${this.totals[f.seat] ?? 0}</strong>` : ''}</li>`;
      })
      .join('');
    const place = order.findIndex((k) => k.i === link.self) + 1;
    const next = !over
      ? `<p class="kn-note">${esc(t('kn.load'))}</p>`
      : !friends
        ? `<button type="button" class="cta" data-net="again">${ICON.restart}<b>${esc(t('kn.again'))}</b></button>`
        : room.host === room.seat && this.round < 9
          ? `<button type="button" class="cta" data-net="next">${ICON.flag}<b>${esc(t('kn.next'))}</b></button>`
          : `<p class="kn-note">${this.round < 9 ? esc(t('kn.waithost', { name: nameAt(room.person(room.host)?.n) })) : ''}</p>`;
    const html = `<div class="kt-res kn-end"><h2 class="${place <= 3 ? 'p' + place : ''}">${esc(place <= 3 ? t('kart.place.' + place) : t('kart.place.n', { n: place }))}</h2>${friends ? `<p class="kn-head">${esc(t('kn.points'))}</p>` : ''}
<ol class="kt-rows kn-rows${friends ? ' pts' : ''}">${rows}</ol>${link.people > 1 ? this.gestures() : ''}
<div class="kt-go"><button type="button" class="kt-second" data-net="home" aria-label="${esc(t('kart.leave'))}">${ICON.home}</button>${next}</div></div>`;
    // written again only when something is different: a button must not vanish under the finger
    if (ui.dataset.res !== html || !ui.querySelector('.kn-rows')) {
      ui.innerHTML = html;
      ui.dataset.res = html;
      fitWords(ui, '.kt-res .cta b');
      this.drawBubbles();
      this.h.settled();
    }
  }
}
