// 5.0: « Grand Prix »: the garage with the player's car, the races, their results. The rules are in kart.ts, the picture in
// kart-show.ts; here are the finger that steers, the buttons, the numbers on the screen, the sounds, and what is kept.

import type { Sfx } from './audio';
import { DAY_CLASS, dayCourse, dayOf, settleDay } from './kart-day';
import { emit } from './events';
import { PHOTO, card, photoRival, snap } from './kart-photo';
import { crew, fit, grips, handy, measure, seatOf } from './car-crew';
import { carShown } from './cars3d';
import type { CarShown, Fleet } from './cars3d';
import { loadCourse } from './course-data';
import { Course3D } from './course3d';
import { esc } from './duel-ui';
import { t } from './i18n';
import { ICON } from './icons';
import { CARS, CLASSES, ITEMS, Race, SPEEDS, STEP, coinRows, helpOf, still } from './kart';
import { KartAlert } from './kart-alert';
import { ALL_STEPS, LOOK, bindChooser, chooserHtml, setStep, stepName, toStep } from './difficulty';
import type { Step } from './difficulty';
import type { Item, KartEvent, KartInput } from './kart';
import { MEDAL_PRIZE, champion, goal, medalOf, rivalFor } from './kart-champ';
import type { Medal } from './kart-champ';
import { Tape, ghostTime, keepGhost, loadGhost } from './kart-ghost';
import type { Ghost } from './kart-ghost';
import { CUPS, GARAGE, PRICES, cupOpen } from './kart-save';
import type { CourseId, KartDriver as Driver, KartSave, KartTour as Tour } from './kart-save';
import { CAR, KartShow, TOY } from './kart-show';
import { KartSound, roadKind } from './kart-sound';
import { KartOnline } from './mode-kart-online';
import { small } from './age';
import { ONLINE } from './online';
import { entered, left, roomy } from './kept';
import { lite } from './lite';
import { heroOf, ownToys } from './mode-duel';
import { calm } from './motion';
import type { Native } from './native';
import { Orbit } from './orbit';
import { Ride, SWAY } from './kart-ride';
import { GARAGE_LOOK, Showroom, TABLE_Y } from './showroom';
import { sign } from './signs';
import type { Store } from './store';
import { fitWords } from './ui';
import { TURNED } from './toy-moves';
import { ToyShow, fetchToyData, filmLevel, stageDrew, toyStage } from './toy-show';
import type { ShownToy } from './toy-show';
import type { V3 } from './toy3d';
import { trail } from './trail';

export interface KartDeps {
  host: HTMLElement;
  store: Store;
  sfx: Sfx;
  native: Native;
  /** The game behind it rests. */
  rest(on: boolean): void;
  home(): void;
  toast(text: string, ms?: number): void;
  /** Days since 1 January 2026, by the phone's calendar. */
  today(): number;
  /** Tests (?debug): the clock is moved by hand. */
  slow?: boolean;
}

const RAD = Math.PI / 180;
/** Who drives against the player: toys with a face that looks over a steering wheel. */
const RIVALS = ['panda', 'fox', 'lion', 'robot', 'penguin', 'rabbit', 'frog', 'koala', 'unicorn', 'owl', 'teddy', 'crab', 'octopus', 'dogface', 'catface', 'bee', 'pineapple', 'snowman', 'strawberry', 'ghost', 'cupcake', 'pumpkin', 'cactus', 'burger'];
/** Prize in golden arrows for the places. */
const PRIZE = [30, 22, 16, 12, 9, 7, 6, 5];
/** And for the places in a whole cup. */
const CUP_PRIZE = [80, 60, 45, 30, 24, 20, 16, 12];
/** Finger: so many pixels from the middle are all the way to the side. */
const REACH = 54;
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const clock = (secs: number): string => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}.${Math.floor((secs * 10) % 10)}`;

/** What this phone can show of a circuit, once it is known (Course3D.thin). */
let thin: 0 | 1 | 2 = 0;

type View = 'garage' | 'net' | 'pick' | 'load' | 'race' | 'end';

interface Plan {
  course: CourseId;
  /** Against the clock: alone, without surprises. */
  trial: boolean;
  /** One of the four races of a cup. */
  cup?: string;
  /** The race of the day: the day it was started on. */
  day?: number;
}

/** Every circuit has its own music. */
const raceMusic = (course: string): string => 'race-' + course;

export class KartMode {
  private page: HTMLElement | null = null;
  private show: ToyShow | null = null;
  private room: Showroom | null = null;
  private land: Course3D | null = null;
  private landId = '';
  private cast: KartShow | null = null;
  private race: Race | null = null;
  private view: View = 'garage';
  private turn = 0;
  private readonly cam = new Orbit();
  private readonly sound: KartSound;
  private readonly alert = new KartAlert();
  // the garage
  private at = 0;
  private car: CarShown | null = null;
  private toy: ShownToy | null = null;
  private toyAsked = '';
  private spin = 0;
  private swing = 0;
  private grab: { id: number; x: number; x0: number; t: number } | null = null;
  // the race
  private plan: Plan = { course: 'beach', trial: false };
  private tour: Tour | null = null;
  /** What the cup that has just ended was worth. */
  private prize: { place: number; won: number; opens: string } | null = null;
  private left = 0;
  private paused = false;
  /** Against the clock: this drive as it is written down, and the best one, which drives along. */
  private tape: Tape | null = null;
  private rival: Ghost | null = null;
  /** The perfect drive on this circuit, and the medal the rival stands for (0: it is the player's own best drive). */
  private champ: Ghost | null = null;
  private wants: Medal | 0 = 0;
  private gapAt = 0;
  private readonly input: KartInput = still();
  private readonly quiet: KartInput = still();
  private stick: { id: number; x0: number; x: number; y: number } | null = null;
  private wheel = 0;
  private lock = 0;
  private autoSlide = false;
  private holds = new Set<number>();
  private hop = false;
  private use = false;
  private back = false;
  private readonly keys = new Set<string>();
  private place = 0;
  private lapShown = 0;
  private coinsShown = -1;
  private itemShown = '';
  private rollAt = 0;
  private hint = '';
  private hintAt = 0;
  private endAt = 0;
  private map: { bg: HTMLCanvasElement; x: number; y: number; k: number; ctx: CanvasRenderingContext2D; size: number } | null = null;
  private skipAt = 0;
  private undo: (() => void)[] = [];

  constructor(private readonly d: KartDeps) {
    this.sound = new KartSound(d.sfx);
    this.online = new KartOnline({
      d, sound: this.sound, rivals: RIVALS, ui: () => this.$('.kt-ui'), save: () => this.save, driver: () => this.driver,
      enter: () => this.netPage(), garage: () => this.toGarage(), race: (course) => void this.begin({ course, trial: false }), settled: () => this.measure(), classes: (ui) => this.classes(ui, (s) => t('kart.class.' + s)),
    });
  }

  /** 5.0: the races over the net (their pages and the room; the race runs here). */
  readonly online: KartOnline;

  /** The page of the online races lies over the garage (whatever was there before). */
  private netPage(): void {
    if (this.view !== 'garage' && this.view !== 'net') {
      this.turn++;
      this.sound.stop();
      this.paused = this.leaving = false;
      this.cast?.free();
      this.cast = null;
      this.race = null;
    this.freeze = 0;
      this.d.sfx.music.tempo(1);
      this.show?.play();
      this.garage();
    }
    this.view = 'net';
    if (this.page) this.page.dataset.view = 'net';
  }

  get active(): boolean {
    return !!this.page;
  }

  private get save(): KartSave {
    return this.d.store.data.kart;
  }

  private get driver(): string {
    const own = this.drivers();
    return own.includes(this.save.toy) ? this.save.toy : heroOf(this.d.store.data);
  }

  /** The toys that may drive: those of the player. */
  private drivers(): string[] {
    const hero = heroOf(this.d.store.data);
    return [hero, ...ownToys(this.d.store.data).filter((k) => k !== hero)];
  }

  // ---- open and close -------------------------------------------------------------------------------------------------------

  /** `go`: the player pressed Grand Prix; who has never raced is in a race at once. */
  async open(go = false): Promise<boolean> {
    this.shut();
    entered('kart');
    const turn = ++this.turn;
    this.d.rest(true);
    trail('kart');
    const page = document.createElement('div');
    page.className = 'kt-page';
    // the door is closed: its sign and its name are there before its picture has come (a slow line showed a plain red page)
    page.innerHTML = `<div class="kt-view"></div><div class="kt-ui"></div><div class="kt-veil door on"><u class="kt-doorsign">${sign('arrow')}</u><img class="kt-doorpic" src="assets/ui/garage-door.webp" alt="" draggable="false"><p class="kt-doorword"><small>FLETCH</small><b>${esc(t('kart.title'))}</b></p><i></i></div>`;
    const door = page.querySelector('.kt-doorpic') as HTMLImageElement;
    const there = (): void => door.classList.add('on');
    if (door.complete && door.naturalWidth) there();
    else door.addEventListener('load', there, { once: true });
    this.d.host.append(page);
    this.page = page;
    page.classList.toggle('lefty', this.save.left);
    const stage = toyStage();
    if (!stage) return this.fail();
    try {
      stage.ready();
      const show = new ToyShow(page.querySelector('.kt-view') as HTMLElement, stage);
      show.open = false;
      this.show = show;
      if (!this.room || this.room.freed) {
        this.room = new Showroom(stage.gl);
      }
      const room = this.room;
      await room.load();
      if (turn !== this.turn || !this.page) return false;
      if (!room.ready) room.build();
      this.at = Math.max(0, GARAGE.indexOf(this.save.car));
      this.tour = this.save.tour; // a cup may wait for its next race
      const ok = await Promise.all([room.fleet.load(GARAGE[this.at]), room.fleet.load('kart'), room.fleet.load('formula')]);
      for (let i = 0; i < 200 && !stage.ready(); i++) {
        await new Promise((r) => window.setTimeout(r, 50));
        if (turn !== this.turn || !this.page) return false;
      }
      if (turn !== this.turn || !this.page) return false;
      if (!ok[0] || !room.ready) return this.fail();
      show.camera = () => this.shoot();
      show.onFrame = (dt) => this.frame(dt);
      show.restful = () => this.view !== 'race' && this.view !== 'end' && this.view !== 'load';
      show.onBack = () => this.renew();
      show.onSlow = () => {
        // fewer flowers first, then fewer pixels
        if (!this.land || this.view !== 'race' || this.land.thin >= 2) return false;
        thin = Math.min(2, this.land.thin + 1) as 1 | 2;
        this.land.thin = thin;
        return true;
      };
      this.listen();
      this.garage(true);
      show.play();
      stageDrew();
      // the very first time: no choosing, straight onto the road, on the easiest step (the garage comes after)
      const S = this.save;
      if (go && !S.races && !S.tour && !S.seen.includes('first') && !Object.keys(S.best).length) {
        S.seen.push('first');
        S.speed = 0;
        this.d.store.save();
        void this.begin({ course: 'beach', trial: false });
      }
      return true;
    } catch (e) {
      trail('kart ' + String(e).slice(0, 80));
      if (turn === this.turn) return this.fail();
      return false;
    }
  }

  private fail(): boolean {
    this.close();
    this.d.home();
    this.d.toast(t('kart.no3d'), 3600);
    return false;
  }

  /** The graphics chip has come back: everything goes there again. */
  private renew(): void {
    const { room } = this;
    if (!room) return;
    if (this.view !== 'load' && this.view !== 'race' && this.view !== 'end') room.build();
    void Promise.all(GARAGE.map((k) => (k === GARAGE[this.at] || this.race?.karts.some((q) => q.car === k) ? room.fleet.load(k) : null)));
    if (this.land && !this.land.freed) {
      this.land.build();
      this.cast?.renew();
    }
  }

  close(): void {
    if (!this.page) return;
    this.shut();
    this.d.rest(false);
    this.d.sfx.music.tempo(1);
  }

  private shut(): void {
    this.online.leave();
    this.turn++;
    this.leaving = false;
    this.sound.leave();
    for (const f of this.undo) f();
    this.undo = [];
    this.cast?.free();
    this.cast = null;
    this.race = null;
    this.freeze = 0;
    this.toy = null;
    this.toyAsked = '';
    if (this.show) {
      this.show.stage.land3 = null;
      this.show.stage.filmed = false;
      this.show.dispose();
      this.show = null;
    }
    this.page?.remove();
    this.page = null;
    this.stick = this.grab = null;
    this.holds.clear();
    this.keys.clear();
    this.view = 'garage';
    this.paused = false;
    // the memory of the circuit goes a little later: who comes right back finds it there
    if (this.land || this.room) left('kart', () => {
      if (this.page) return;
      this.dropLand();
      this.room?.fleet.free();
      this.room?.free();
      this.room = null;
    });
  }

  /** The back button of the phone. */
  goBack(): void {
    if (this.leaving) return;
    if (this.view === 'race') {
      if (this.paused || this.$('.kt-stop')) this.resume();
      else this.pause();
    } else if (this.view === 'net') this.online.back();
    else if (this.view === 'pick') this.unpick();
    else if (this.view === 'end') this.toGarage();
    else if (this.view === 'load') this.toGarage();
    else {
      this.close();
      this.d.home();
    }
  }

  /** The app goes to the background. */
  hide(): void {
    // over the net nothing waits: a computer drives on for the one who is away
    if (this.online.racing) this.online.away(true);
    else if (this.view === 'race' && !this.paused) this.pause();
    this.sound.stop();
  }

  private $(q: string): HTMLElement | null {
    return (this.page?.querySelector(q) as HTMLElement | null) ?? null;
  }

  /** The circuit leaves the graphics chip. */
  private dropLand(): void {
    this.land?.free();
    this.land = null;
    this.landId = '';
  }

  private veil(on: boolean): void {
    const v = this.$('.kt-veil');
    if (!v) return;
    if (on && v.classList.contains('door')) {
      // the door hangs above, out of sight; from now on there is a curtain
      v.style.transition = 'none';
      v.classList.remove('door');
      void v.offsetWidth;
      v.style.transition = '';
    }
    v.classList.toggle('on', on);
  }

  // ---- the garage -----------------------------------------------------------------------------------------------------------

  private garage(first = false): void {
    const { show, room } = this;
    if (!show || !room || !this.page) return;
    this.view = 'garage';
    this.page.dataset.view = 'garage';
    if (!room.ready) room.build(); // (it made room for the race)
    if (roomy() < 2) this.dropLand();
    show.stage.land3 = room;
    show.stage.setLook(GARAGE_LOOK);
    show.stage.alpha = 1;
    show.play();
    this.cam.focal = 1.25;
    this.cam.set({ x: 0, y: -0.5, z: 0, yaw: -36 * RAD, pitch: 13 * RAD, far: 6.6 });
    if (first) this.cam.set({ yaw: -68 * RAD, far: 5.6 });
    this.cam.rate = 2.2;
    this.spin = 0;
    this.swing = 0;
    this.sitDown();
    this.paint();
    this.sound.ready();
    this.d.sfx.music.solo('race-garage', 0.62);
    window.requestAnimationFrame(() => this.veil(false));
  }

  /** The own toy takes its place in the car on the table. */
  private sitDown(): void {
    const { show, room } = this;
    if (!show || !room) return;
    const key = GARAGE[this.at];
    const old = this.car;
    this.car = carShown(key, CAR, { y: TABLE_Y, level: lite() ? 1 : 0, steer: 0.3, yaw: old?.yaw ?? 0, load: new Float32Array(4).fill(0.035), ...crew(this.driver) });
    room.cars = [this.car];
    void room.fleet.load(key);
    for (const n of [1, -1]) void room.fleet.load(GARAGE[(this.at + n + GARAGE.length) % GARAGE.length]);
    const who = this.driver;
    if (this.toyAsked === who) return;
    this.toyAsked = who;
    const turn = this.turn;
    void fetchToyData(who).then((data) => {
      if (!data || turn !== this.turn || this.toyAsked !== who || (this.view !== 'garage' && this.view !== 'net') || !this.show) return;
      this.standUp();
      measure(data);
      const toy = this.show.add(data, { scale: TOY, bare: true });
      toy.life.drive = { steer: 0.3, push: 0, hands: [0, 0, 0, 0, 0, 0], rest: !handy(who) };
      toy.life.laugh();
      this.toy = toy;
      this.toyAsked = who;
    });
  }

  private standUp(): void {
    const { show, toy } = this;
    if (!show || !toy) return;
    const i = show.toys.indexOf(toy);
    if (i >= 0) show.toys.splice(i, 1);
    show.stage.free(toy.mesh);
    this.toy = null;
    this.toyAsked = '';
  }

  /** The four classes: what is chosen counts for every race from now on. */
  private classes(ui: HTMLElement, about?: (s: Step) => string, then?: () => void): void {
    bindChooser(ui, (s) => {
      this.save.speed = s;
      setStep(this.d.store.data, 'race', s);
      this.d.store.save();
      this.d.sfx.click();
      then?.();
    }, about);
  }

  private dayPlan(): Plan {
    const day = this.d.today();
    return { course: dayCourse(day), trial: true, day };
  }

  /** The tile of the race of the day: its circuit, its name, and what has been done on it today. */
  private dayTile(): string {
    const day = this.d.today();
    const course = dayCourse(day);
    const d = dayOf(this.save.day, day);
    return `<button type="button" class="kt-day" data-do="day"><img src="assets/pics/k/c-${course}.webp" alt="" draggable="false"><span><small>${esc(t('kart.day'))}</small><b>${esc(t('kart.course.' + course))}</b><em>${d.medal ? `<i class="kt-medal m${d.medal}">${d.medal}</i>` : ICON.watch}${d.best ? clock(d.best / 1000) : ''}</em></span></button>`;
  }

  private paint(): void {
    const ui = this.$('.kt-ui');
    if (!ui) return;
    const key = GARAGE[this.at];
    const S = this.save;
    const mine = S.cars.includes(key);
    const price = PRICES[key];
    const c = CARS[key];
    const bar = (n: 'speed' | 'pull' | 'turn' | 'slide', lo: number, hi: number) => `<div><span>${esc(t('kart.stat.' + n))}</span><i><u style="width:${Math.round(18 + 82 * clamp((c[n] - lo) / (hi - lo), 0, 1))}%"></u></i></div>`;
    const who = this.driver;
    ui.innerHTML = `
<header class="kt-head"><button type="button" class="kt-round" data-do="close" aria-label="${esc(t('common.back'))}">${ICON.back}</button>
<h1 class="kt-logo"><small>FLETCH</small><b>${esc(t('kart.title'))}</b></h1>
<span class="kt-purse"><img src="assets/pics/k/coin.webp" alt="">${S.coins}</span></header>
${this.dayTile()}
<button type="button" class="kt-arrow prev" data-do="prev" aria-label="-">${ICON.back}</button><button type="button" class="kt-arrow next" data-do="next" aria-label="+">${ICON.back}</button>
<section class="kt-dock">
<div class="kt-name"><b>${esc(t('kart.car.' + key))}</b><span class="kt-dots">${GARAGE.map((k, i) => `<i class="${i === this.at ? 'on' : S.cars.includes(k) ? 'ok' : ''}"></i>`).join('')}</span></div>
<div class="kt-stats">${bar('speed', 0.97, 1.035)}${bar('pull', 0.86, 1.12)}${bar('turn', 0.93, 1.05)}${bar('slide', 0.92, 1.06)}</div>
<div class="kt-toys" role="listbox" aria-label="${esc(t('kart.driver'))}">${this.drivers().map((k) => `<button type="button" role="option" class="${k === who ? 'on' : ''}" data-toy="${k}"><img src="assets/pics/t/${k}.webp" alt="" loading="lazy" draggable="false"></button>`).join('')}</div>
<div class="kt-class">${chooserHtml(toStep(S.speed, 0))}</div>
${
  mine
    ? `<div class="kt-go"><button type="button" class="cta" data-do="race">${ICON.flag}<b>${esc(t('kart.go'))}</b></button><button type="button" class="kt-second" data-do="trial" aria-label="${esc(t('kart.trial'))}">${ICON.watch}<span>${esc(t('kart.trial'))}</span></button>${ONLINE && !small(this.d.store.data) ? `<button type="button" class="kt-second kn-open" data-net="open" aria-label="${esc(t('kn.online'))}">${ICON.share}<span>${esc(t('kn.online'))}</span></button>` : ''}</div>`
    : `<div class="kt-go"><button type="button" class="cta${S.coins >= price ? '' : ' off'}" data-do="buy"><img src="assets/pics/k/coin.webp" alt=""><b>${esc(S.coins >= price ? t('kart.open', { n: price }) : t('kart.need', { n: price - S.coins }))}</b></button></div>`
}
</section>`;
    this.classes(ui);
    fitWords(ui, '.kt-day small, .kt-day b, .kt-stats span, .kt-name > b, .kt-second span, .kt-go .cta b');
    const dock = ui.querySelector('.kt-dock') as HTMLElement | null;
    this.page?.style.setProperty('--dock', `${dock?.offsetHeight ?? 0}px`);
    this.side = clamp(((dock?.offsetWidth ?? 0) * this.grow()) / Math.max(1, this.page?.clientWidth ?? 1), 0.3, 0.6);
    const on = ui.querySelector('.kt-toys .on') as HTMLElement | null;
    const row = ui.querySelector('.kt-toys') as HTMLElement | null;
    if (on && row) row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.clientWidth / 2;
  }

  /** The next car on the table (or the one before). */
  private step(n: number): void {
    this.at = (this.at + n + GARAGE.length) % GARAGE.length;
    const key = GARAGE[this.at];
    if (this.save.cars.includes(key)) {
      this.save.car = key;
      this.d.store.save();
    }
    this.spin += n * 5;
    this.d.sfx.click();
    this.sitDown();
    const row = this.$('.kt-toys')?.scrollLeft ?? 0;
    this.paint();
    const now = this.$('.kt-toys');
    if (now) now.scrollLeft = row;
  }

  private buy(): void {
    const key = GARAGE[this.at];
    const S = this.save;
    if (S.cars.includes(key)) return;
    if (S.coins < PRICES[key]) {
      this.d.sfx.knock();
      this.$('.kt-purse')?.classList.add('no');
      window.setTimeout(() => this.$('.kt-purse')?.classList.remove('no'), 500);
      return;
    }
    S.coins -= PRICES[key];
    S.cars.push(key);
    S.car = key;
    this.d.store.save();
    this.sound.golden();
    this.d.native.haptic('win');
    this.spin += 14;
    this.toy?.life.laugh();
    this.ride?.blip();
    this.show?.confetti(['#FF6B8B', '#FFD166', '#58C4FF', '#5FE3A1', '#B79CFF'], 0, 0.4, 90, 1);
    this.d.toast(t('kart.opened'), 1800);
    this.paint();
  }

  // ---- fingers and buttons --------------------------------------------------------------------------------------------------

  private listen(): void {
    const { page } = this;
    if (!page) return;
    const on = (el: EventTarget, name: string, f: (e: never) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(name, f as EventListener, o);
      this.undo.push(() => el.removeEventListener(name, f as EventListener, o));
    };
    on(page, 'click', (e: MouseEvent) => this.click(e));
    on(page, 'pointerdown', (e: PointerEvent) => this.down(e));
    on(page, 'pointermove', (e: PointerEvent) => this.move(e));
    on(page, 'pointerup', (e: PointerEvent) => this.up(e));
    on(page, 'pointercancel', (e: PointerEvent) => this.up(e));
    on(page, 'contextmenu', (e: Event) => e.preventDefault());
    on(window, 'keydown', (e: KeyboardEvent) => this.key(e, true));
    on(window, 'keyup', (e: KeyboardEvent) => this.key(e, false));
    on(document, 'visibilitychange', () => (document.hidden ? this.hide() : this.online.away(false)));
    on(window, 'resize', () => this.view === 'race' && this.drawMap());
    // the graphics chip is gone for a moment (another app took it): a race alone waits instead of driving on blind
    const chip = this.show?.stage.gl.canvas as HTMLCanvasElement | undefined;
    if (chip) on(chip, 'webglcontextlost', () => !this.online.racing && this.view === 'race' && this.pause());
  }

  private click(e: MouseEvent): void {
    const el = (e.target as HTMLElement).closest('[data-do],[data-net],[data-toy],[data-course]') as HTMLElement | null;
    if (!el || this.online.click(el)) return;
    if (el.dataset.toy) {
      this.save.toy = el.dataset.toy;
      this.d.store.save();
      this.d.sfx.click();
      this.page?.querySelectorAll('.kt-toys button').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.toy === this.save.toy));
      this.sitDown();
      return;
    }
    if (el.dataset.course) {
      this.d.sfx.click();
      void this.begin({ course: el.dataset.course as CourseId, trial: this.picking === 'trial' });
      return;
    }
    const what = el.dataset.do;
    if (what === 'prev' || what === 'next') return this.step(what === 'next' ? 1 : -1);
    if (what === 'buy') return this.buy();
    if (what === 'pause') return this.pause();
    if (what === 'item' || what === 'slide') return; // pressed, not clicked
    this.d.sfx.click();
    if (what === 'close') this.goBack();
    else if (what === 'race' || what === 'trial') this.pick(what);
    else if (what === 'cup') this.startCup(el.dataset.cup as string);
    else if (what === 'table') this.standings();
    else if (what === 'round') this.nextRound();
    else if (what === 'goon') this.resume();
    else if (what === 'restart' || what === 'again') void this.begin(this.plan.day !== undefined && this.plan.day !== this.d.today() ? this.dayPlan() : this.plan);
    else if (what === 'day') void this.begin(this.dayPlan());
    else if (what === 'photo') void this.d.native.shareImage(this.photo, t('kart.photo'));
    else if (what === 'leave' || what === 'garage') this.toGarage();
    else if (what === 'see') {
      this.at = Math.max(0, GARAGE.indexOf(el.dataset.car as string));
      this.toGarage();
    }
    else if (what === 'auto' || what === 'help' || what === 'left') {
      this.save[what] = !this.save[what];
      this.d.store.save();
      el.classList.toggle('on', this.save[what]);
      this.page?.classList.toggle('lefty', this.save.left);
    }
  }

  private down(e: PointerEvent): void {
    const el = e.target as HTMLElement;
    if (this.view === 'garage') {
      if (el.closest('.kt-dock,.kt-head,.kt-arrow')) return;
      this.grab = { id: e.pointerId, x: e.clientX, x0: e.clientX, t: performance.now() };
      return;
    }
    if (this.view === 'end' || el.closest('.kt-stop')) return;
    if (this.view !== 'race' || this.paused) return;
    if (this.left > 4.4 && !this.online.racing) this.skipAt = 1; // the flight over the circuit is cut short
    const b = el.closest('[data-do],[data-net]') as HTMLElement | null;
    if (b?.dataset.do === 'slide') {
      e.preventDefault();
      this.press(e.pointerId, b);
      return;
    }
    if (b?.dataset.do === 'item') {
      e.preventDefault();
      this.use = true;
      return;
    }
    if (b) return;
    e.preventDefault();
    this.hold(e.pointerId);
    if (!this.stick) this.stick = { id: e.pointerId, x0: e.clientX, x: e.clientX, y: e.clientY };
    else this.press(e.pointerId, null); // a second finger anywhere slides too
    this.ring();
  }

  /** Everything this finger does now arrives here, whatever becomes of the thing it has touched first. */
  private hold(id: number): void {
    try {
      this.page?.setPointerCapture(id);
    } catch {
      /* the finger is gone already */
    }
  }

  private press(id: number, b: HTMLElement | null): void {
    this.hold(id);
    this.holds.add(id);
    this.hop = true;
    this.autoSlide = false;
    (b ?? this.$('.kt-slide'))?.classList.add('on');
    this.d.native.haptic('tap');
  }

  private move(e: PointerEvent): void {
    const g = this.grab;
    if (g && g.id === e.pointerId) {
      this.swing += (e.clientX - g.x) * 0.011;
      g.x = e.clientX;
      return;
    }
    const s = this.stick;
    if (!s || s.id !== e.pointerId) return;
    s.x = e.clientX;
    s.y = e.clientY;
    // its middle follows a finger that goes further
    if (s.x - s.x0 > REACH) s.x0 = s.x - REACH;
    else if (s.x0 - s.x > REACH) s.x0 = s.x + REACH;
    if (this.hint === 'steer' && Math.abs(s.x - s.x0) > 20) this.learned('steer');
    this.ring();
  }

  private up(e: PointerEvent): void {
    if (this.grab?.id === e.pointerId) {
      const d = e.clientX - this.grab.x0;
      // a quick swipe: the next car
      if (performance.now() - this.grab.t < 350 && Math.abs(d) > 46) this.step(d < 0 ? 1 : -1);
      this.grab = null;
    }
    if (this.stick?.id === e.pointerId) {
      this.stick = null;
      this.ring();
    }
    if (this.holds.delete(e.pointerId) && !this.holds.size) {
      this.$('.kt-slide')?.classList.remove('on');
      if (this.hint === 'slide') this.learned('slide');
    }
  }

  private key(e: KeyboardEvent, on: boolean): void {
    if (!this.page) return;
    const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
    if (this.view === 'garage') {
      if (on && (k === 'arrowleft' || k === 'arrowright')) this.step(k === 'arrowright' ? 1 : -1);
      if (on && k === 'enter') this.pick('race');
      return;
    }
    if (!/^(arrow(up|down|left|right)|[wasde]|space|shift|enter)$/.test(k)) return;
    e.preventDefault();
    if (on) {
      if (k === 'space' && !e.repeat) this.hop = true;
      if ((k === 'e' || k === 'enter' || k === 'shift') && !e.repeat) {
        this.use = true;
        this.back = this.keys.has('arrowdown') || this.keys.has('s');
      }
      this.keys.add(k);
    } else this.keys.delete(k);
  }

  /** The ring under the finger. */
  private ring(): void {
    const el = this.$('.kt-ring');
    if (!el) return;
    const s = this.stick;
    el.classList.toggle('on', !!s);
    if (!s) return;
    const r = (this.page as HTMLElement).getBoundingClientRect();
    const k = this.grown;
    el.style.transform = `translate(${((s.x0 - r.left) / k).toFixed(0)}px, ${((s.y - r.top) / k).toFixed(0)}px)`;
    (el.firstElementChild as HTMLElement).style.transform = `translateX(${((s.x - s.x0) / k).toFixed(0)}px)`;
  }

  /** On a large screen all signs of the races are larger, by one factor (css/zz9.css, --kt-k): what is counted in pixels has to know it. */
  private grown = 1;
  private grow(): number {
    const ui = this.$('.kt-ui');
    return (this.grown = (ui && parseFloat(getComputedStyle(ui).getPropertyValue('--kt-k'))) || 1);
  }

  // ---- a race begins --------------------------------------------------------------------------------------------------------

  private async begin(plan: Plan): Promise<void> {
    const { show, room, page } = this;
    if (!show || !room || !page) return;
    show.play();
    const turn = ++this.turn;
    this.plan = plan;
    this.sound.stop();
    this.paused = this.leaving = false;
    this.veil(true);
    this.view = 'load';
    await new Promise((r) => window.setTimeout(r, this.d.slow ? 0 : 260));
    if (turn !== this.turn || !this.page) return;
    page.dataset.view = 'load';
    this.loading(plan.course);
      this.sound.ride(this.save.car, plan.course);
      this.d.sfx.music.ready(raceMusic(plan.course));
    this.veil(false);
    try {
      this.standUp();
      this.cast?.free();
      this.cast = null;
      this.judged = false;
      this.freeze = 0;
      this.photo = '';
      this.$('.kt-photo')?.remove();
      this.race = null; // (the race that is over must not meet the new cast, which has no karts yet)
      show.stop(); // (the picture of the circuit covers everything: the phone only loads)
      room.rest();
      const { gl } = show.stage;
      if (!this.land || this.land.freed || this.land.gl !== gl || this.landId !== plan.course) {
        this.land?.free();
        this.land = new Course3D(gl, await loadCourse(plan.course));
        this.landId = plan.course;
        this.land.thin = lite() ? 2 : thin;
        if (turn !== this.turn || !this.page) return;
        if (!this.land.build()) throw new Error('chip');
      }
      const { land } = this;
      this.tell(0.35);
      const { info, road } = land;
      const S = this.save;
      const net = this.online.racing ? this.online.link : null;
      const speed = net ? this.online.speed : plan.day !== undefined ? DAY_CLASS : S.speed;
      const seed = net ? net.o.seed : Math.floor(Math.random() * 1e6);
      const tour = plan.cup && this.tour?.cup === plan.cup ? this.tour : null;
      const grid = net ? net.grid : tour ? tour.grid : this.lineUp(plan.trial);
      const race = new Race({
        road, start: info.start, laps: info.laps, items: info.items, pads: info.pads, coins: [], speed,
        skill: CLASSES[speed].skill, help: helpOf(speed, S.help), drivers: grid, seed, plain: plan.trial,
      });
      if (!plan.trial) race.coins.push(...coinRows(road, race.line, info.start, info.items, seed + 1).map(([s, u]) => ({ s, u, gone: 0 })));
      land.line = race.line;
      const cast = new KartShow(show, land, room.fleet as Fleet);
      cast.self = net ? net.self : -1;
      this.cast = cast;
      await cast.load(race, (k) => this.tell(0.35 + 0.65 * k));
      if (turn !== this.turn || !this.page) {
        cast.free();
        return;
      }
      this.tape = plan.trial ? new Tape() : null;
      this.champ = plan.trial ? champion(info, road, speed) : null;
      const key = plan.day !== undefined ? 'day' : `${plan.course}.${speed}`;
      // the champion of the next medal; whoever has gold drives against the own best time
      // the race of the day: the own drive of today goes along; before the first one, the champion of bronze
      const today = plan.day !== undefined ? dayOf(S.day, plan.day) : null;
      const own = today?.best ? loadGhost(key, info.laps * road.L) : null;
      const have = (today ? today.medal : S.medal[key]) || 4;
      this.wants = !own && this.champ && have > 1 ? ((have - 1) as Medal) : 0;
      this.rival = !plan.trial ? null : own ?? (this.champ && this.wants ? rivalFor(this.champ, this.wants) : today ? null : loadGhost(key, info.laps * road.L));
      if (this.rival) await cast.haunt(this.rival);
      if (turn !== this.turn || !this.page) {
        cast.free();
        return;
      }
      this.race = race;
      // the programs of the circuit compile while nobody sees it
      show.stage.setLook(land.look);
      show.stage.land3 = land;
      cast.look('fly');
      cast.step(0.016, race, 1);
      show.step(0);
      await new Promise((r) => window.setTimeout(r, this.d.slow ? 0 : 120));
      if (turn !== this.turn || !this.page) return;
      // over the net: wait until everybody has the circuit
      if (net && (!(await this.online.ready(race)) || turn !== this.turn || !this.page)) return;
      this.veil(true);
      await new Promise((r) => window.setTimeout(r, this.d.slow ? 0 : 240));
      if (turn !== this.turn || !this.page) return;
      this.start();
    } catch (e) {
      trail('kart ' + String(e).slice(0, 80));
      if (turn !== this.turn) return;
      this.toGarage();
      this.d.toast(t('kart.no3d'), 3000);
    }
  }

  /** Who drives, and from which place: the player starts from the sixth. */
  private lineUp(alone: boolean): Driver[] {
    const S = this.save;
    const me = this.driver;
    const mixed = <T>(a: readonly T[]): T[] => a.map((v) => [Math.random(), v] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    const foes = alone ? [] : mixed(RIVALS.filter((k) => k !== me)).slice(0, 7);
    const cars = mixed(GARAGE.filter((c) => c !== S.car && c !== 'golden'));
    const grid: Driver[] = foes.map((toy, i) => ({ toy, car: cars[i % cars.length], person: false }));
    grid.splice(Math.min(5, grid.length), 0, { toy: me, car: S.car, person: true });
    return grid;
  }

  // ---- which circuit, which cup -----------------------------------------------------------------------------------------------

  private picking: 'race' | 'trial' = 'race';

  private pick(what: 'race' | 'trial'): void {
    const ui = this.$('.kt-ui');
    if (!ui || !this.page) return;
    this.picking = what;
    this.view = 'pick';
    this.page.dataset.view = 'pick';
    const S = this.save;
    const trial = what === 'trial';
    const medal = (n: number | undefined) => (n && n <= 3 ? `<i class="kt-medal m${n}">${n}</i>` : n ? `<i class="kt-medal">${n}</i>` : '');
    const about = (s: Step): string => t('kart.class.' + s);
    // the cups won in each class
    const won = (id: string): string =>
      `<span class="kt-won4">${ALL_STEPS.map((n) => {
        const place = S.cups[`${id}.${n}`];
        return `<i class="df-${n}${place && place <= 3 ? ' on m' + place : ''}">${sign(LOOK[n].sign)}</i>`;
      }).join('')}</span>`;
    const cups = CUPS.map((c) => {
      const open = cupOpen(S, c.id);
      const on = this.tour && this.tour.cup === c.id && this.tour.speed === S.speed && this.tour.at > 0 && this.tour.at < c.courses.length ? this.tour : null;
      const cards = c.courses.map((id, i) => {
        const k = `${id}.${S.speed}`;
        const best = trial ? `${S.medal[k] ? medal(S.medal[k]) : ''}${S.best[k] ? `<em>${clock(S.best[k] / 1000)}</em>` : ''}` : medal(S.place[k]);
        return `<button type="button" class="kt-course" data-course="${id}"${open ? '' : ' disabled'}><img src="assets/pics/k/c-${id}.webp" alt="" draggable="false"><u>${i + 1}</u><b>${esc(t('kart.course.' + id))}</b>${best}</button>`;
      });
      return `<section class="kt-cup${open ? '' : ' locked'}"><h3>${sign(open ? 'trophy' : 'lock')}<b>${esc(t('kart.cup.' + c.id))}</b>${trial ? '' : won(c.id)}</h3><div class="kt-courses">${cards.join('')}</div>${
        !open ? `<p class="kt-lock">${esc(t('kart.cup.locked'))}</p>` : trial ? '' : `<button type="button" class="cta" data-do="cup" data-cup="${c.id}">${ICON.flag}<b>${esc(on ? t('kart.cup.goon', { n: on.at + 1, of: c.courses.length }) : t('kart.cup.start'))}</b></button>`
      }</section>`;
    });
    ui.innerHTML = `<div class="kt-pick"><header class="kt-head"><button type="button" class="kt-round" data-do="close" aria-label="${esc(t('common.back'))}">${ICON.back}</button><h2>${esc(trial ? t('kart.trial') : t('kart.pick'))}</h2><span class="kt-purse"><img src="assets/pics/k/coin.webp" alt="">${S.coins}</span></header><div class="kt-cups"><div class="kt-class">${chooserHtml(toStep(S.speed, 0), about)}</div>${cups.join('')}</div></div>`;
    // another class: other medals, other times
    this.classes(ui, about, () => this.pick(what));
    fitWords(ui, '.kt-course b, .kt-cup h3 b');
    window.setTimeout(() => this.view === 'pick' && this.show?.stop(), 260);
  }

  private unpick(): void {
    this.view = 'garage';
    if (this.page) this.page.dataset.view = 'garage';
    this.paint();
    this.show?.play();
  }

  private startCup(id: string): void {
    const cup = CUPS.find((c) => c.id === id);
    if (!cup || !cupOpen(this.save, id)) return;
    const T = this.tour;
    if (!T || T.cup !== id || T.speed !== this.save.speed || T.at < 1 || T.at >= cup.courses.length)
      this.tour = { cup: id, at: 0, speed: this.save.speed, grid: this.lineUp(false), points: {}, won: {} };
    else this.changeSeat(T);
    void this.begin({ course: cup.courses[(this.tour as Tour).at], trial: false, cup: id });
  }

  /** Between two races of a cup the player may take another car or another toy; the points stay with the player. */
  private changeSeat(T: Tour): void {
    const mine = T.grid.find((g) => g.person);
    if (!mine) return;
    mine.car = this.save.car;
    const [old, now] = [mine.toy, this.driver];
    if (old === now) return;
    const foe = T.grid.find((g) => g.toy === now);
    for (const list of [T.points, T.won]) {
      const a = list[old] ?? 0;
      if (foe) list[old] = list[now] ?? 0;
      else delete list[old];
      list[now] = a;
    }
    if (foe) foe.toy = old; // whoever sat with this toy takes the one that is free now
    mine.toy = now;
  }

  /** The last race of a cup is over: its place and its prize count from now on, also when nobody looks at the podium. */
  private settle(T: Tour): void {
    const S = this.save;
    const order = this.ranking(T);
    const place = order.findIndex((g) => g.person) + 1;
    const key = `${T.cup}.${T.speed}`;
    const next = CUPS[CUPS.findIndex((c) => c.id === T.cup) + 1];
    const shut = !!next && !cupOpen(S, next.id);
    S.cups[key] = S.cups[key] ? Math.min(S.cups[key], place) : place;
    const won = CUP_PRIZE[place - 1] ?? 10;
    S.coins += won;
    S.all += won;
    this.prize = { place, won, opens: shut ? next.id : '' };
  }

  private ranking(T: Tour): Driver[] {
    return [...T.grid].sort((a, b) => (T.points[b.toy] ?? 0) - (T.points[a.toy] ?? 0) || (T.won[b.toy] ?? 0) - (T.won[a.toy] ?? 0));
  }

  /** The points after a race of the cup: first as they were, then with what was won. */
  private standings(): void {
    const { tour } = this;
    const ui = this.$('.kt-ui');
    const cup = CUPS.find((c) => c.id === tour?.cup);
    if (!tour || !cup || !ui) return;
    const all = tour.grid.map((g) => ({ g, now: tour.points[g.toy] ?? 0, won: tour.won[g.toy] ?? 0 })).sort((a, b) => b.now - a.now || b.won - a.won);
    const most = Math.max(1, all[0].now);
    const last = tour.at >= cup.courses.length;
    ui.innerHTML = `<div class="kt-res kt-table"><h2>${esc(t('kart.cup.' + cup.id))}</h2><p class="kt-round-n">${cup.courses.map((_, i) => `<i class="${i < tour.at ? 'on' : ''}"></i>`).join('')}</p>
<ol class="kt-rows">${all.map((o, i) => `<li class="${o.g.person ? 'me' : ''}" style="animation-delay:${i * 55}ms"><i>${i + 1}</i><img src="assets/pics/t/${o.g.toy}.webp" alt=""><span class="kt-points"><u style="--from:${Math.round((100 * (o.now - o.won)) / most)}%;--to:${Math.round((100 * o.now) / most)}%"></u></span><em>+${o.won}</em><b>${o.now}</b></li>`).join('')}</ol>
<div class="kt-go"><button type="button" class="kt-second" data-do="garage" aria-label="${esc(t('kart.leave'))}">${ICON.home}</button><button type="button" class="cta" data-do="round">${last ? sign('trophy') : ICON.flag}<b>${esc(last ? t('kart.podium') : t('kart.next.race', { n: tour.at + 1, of: cup.courses.length }))}</b></button></div></div>`;
    this.measure();
    this.d.sfx.combo(2);
  }

  private nextRound(): void {
    const { tour } = this;
    const cup = CUPS.find((c) => c.id === tour?.cup);
    if (!tour || !cup) return this.toGarage();
    if (tour.at >= cup.courses.length) return void this.finale();
    // the next race starts in the order of the points
    tour.grid = [...tour.grid].sort((a, b) => (tour.points[b.toy] ?? 0) - (tour.points[a.toy] ?? 0));
    void this.begin({ course: cup.courses[tour.at], trial: false, cup: cup.id });
  }

  /** The end of a cup: the podium, what was won. */
  private async finale(): Promise<void> {
    const { tour, cast, race, page } = this;
    const ui = this.$('.kt-ui');
    if (!tour || !cast || !race || !page || !ui) return this.toGarage();
    const turn = this.turn;
    this.veil(true);
    await new Promise((r) => window.setTimeout(r, this.d.slow ? 0 : 280));
    const order = this.ranking(tour);
    if (!this.prize) this.settle(tour); // (tests come here without a last race)
    await cast.podium(order.map((g) => race.karts.find((k) => k.toy === g.toy)?.i ?? -1));
    if (turn !== this.turn || !this.page || !this.prize) return;
    const S = this.save;
    const { place, won, opens } = this.prize;
    this.prize = null;
    this.tour = null;
    ui.innerHTML = `<div class="kt-final"><small>${esc(t('kart.cup.' + tour.cup))}</small><h2 class="${place <= 3 ? 'p' + place : ''}">${esc(place <= 3 ? t('kart.place.' + place) : t('kart.place.n', { n: place }))}</h2></div>
<div class="kt-res kt-prize">${opens ? `<p class="kt-opened">${sign('trophy')}<span><b>${esc(t('kart.cup.opened'))}</b>${esc(t('kart.cup.' + opens))}</span></p>` : ''}<div class="kt-won"><img src="assets/pics/k/coin.webp" alt=""><b>+${won}</b><span>${S.coins}</span></div><div class="kt-go"><button type="button" class="cta" data-do="garage">${ICON.home}<b>${esc(t('kart.done'))}</b></button></div></div>`;
    cast.apart = true;
    this.measure();
    this.ended = true;
    this.d.sfx.music.solo('race-podium', 0.85, 0.3, true);
    this.d.native.haptic('win');
    this.sound.golden();
    this.veil(false);
  }

  private loading(course: string): void {
    const ui = this.$('.kt-ui');
    if (ui) ui.innerHTML = `<div class="kt-load"><img class="kt-shot" src="assets/race/${course}.webp" alt=""><div class="kt-loadcard"><small>${esc(t('kart.title'))}</small><b>${esc(t('kart.course.' + course))}</b><span class="kt-bar"><i></i></span><em>${esc(t('kart.load'))}</em></div></div>`;
  }

  private tell(k: number): void {
    const b = this.$('.kt-bar i');
    if (b) b.style.width = Math.round(k * 100) + '%';
  }

  private start(): void {
    const { cast, race, page, show, land } = this;
    if (!cast || !race || !page || !show || !land) return;
    this.view = 'race';
    show.play();
    page.dataset.view = 'race';
    this.left = calm() ? 4.3 : 10.2; // seconds until « Go! »: the flight, the look round the kart, three lamps
    if (this.online.racing) this.left = Math.max(0.01, -this.online.time()); // the same clock for everybody
    this.skipAt = 0;
    this.place = this.lapShown = 0;
    this.coinsShown = -1;
    this.itemShown = '?';
    this.wheel = this.lock = 0;
    this.autoSlide = this.hop = this.use = this.back = false;
    this.stick = null;
    this.holds.clear();
    this.hint = '';
    this.endAt = 0;
    race.t = -4.2;
    cast.look(calm() ? 'grid' : 'fly');
    this.hud();
    this.d.sfx.music.tempo(1);
    this.sound.ride(cast.me.kart.car, this.plan.course);
    this.d.sfx.music.solo(this.song, 0.5, 1.4, true); // softly over the circuit; at « Go! » from its first bar
    this.say(`${t('kart.course.' + this.plan.course)} · ${stepName(toStep(race.o.speed, 0))}`, 2600, 'title');
    window.requestAnimationFrame(() => this.veil(false));
  }

  // ---- the numbers on the screen --------------------------------------------------------------------------------------------

  private hud(): void {
    const ui = this.$('.kt-ui');
    const { race } = this;
    if (!ui || !race) return;
    const solo = race.karts.length < 2;
    ui.innerHTML = `
<div class="kt-ring"><i></i></div>
<div class="kt-hud off">
<button type="button" class="kt-round kt-pause" data-do="pause" aria-label="${esc(t('kart.pause'))}">${ICON.pause}</button>
<div class="kt-top"><span class="kt-lap">${ICON.flag}<b></b></span><span class="kt-clock"></span>${solo ? (this.rival ? `<span class="kt-gap" dir="ltr">${this.wants ? `<i class="kt-medal m${this.wants}">${this.wants}</i>` : ''}<b></b></span>` : '') : '<span class="kt-coins"><img src="assets/pics/k/coin.webp" alt=""><b>0</b></span>'}</div>
<canvas class="kt-map" width="10" height="10"></canvas>
${solo ? '' : '<div class="kt-place"><b></b><i></i></div>'}
<div class="kt-order"></div>
${solo ? '' : '<button type="button" class="kt-item" data-do="item" aria-label="item"><span></span><em></em></button>'}
<button type="button" class="kt-slide" data-do="slide" aria-label="${esc(t('kart.stat.slide'))}"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 53c0-14 1-22 11-27 6-3 10-2 13-2" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M40 11l17 13-17 13z" fill="currentColor"/><path d="M9 54c0-6 0-10 2-15" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".55"/></svg><u></u></button>
</div>
<div class="kt-say"></div><div class="kt-hint"></div>`;
    this.alert.mount(ui);
    if (!solo) (ui.querySelector('.kt-order') as HTMLElement).innerHTML = race.karts.map((k) => `<img src="assets/pics/t/${k.toy}.webp" alt="" class="${k === this.cast?.me.kart ? 'me' : ''}">`).join('');
    this.drawMap();
  }

  /** The circuit from above, small. */
  private drawMap(): void {
    const c = this.$('.kt-map') as HTMLCanvasElement | null;
    const { land } = this;
    if (!c || !land) return;
    const { road } = land;
    const css = (c.clientWidth || 104) * this.grow();
    const size = Math.round(css * Math.min(2, window.devicePixelRatio || 1));
    c.width = c.height = size;
    let [x0, z0, x1, z1] = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < road.n; i++) {
      const [x, z] = [road.F[i * 12], road.F[i * 12 + 2]];
      [x0, z0, x1, z1] = [Math.min(x0, x), Math.min(z0, z), Math.max(x1, x), Math.max(z1, z)];
    }
    const pad = size * 0.09;
    const k = (size - 2 * pad) / Math.max(x1 - x0, z1 - z0);
    const x = pad - x0 * k + (size - 2 * pad - (x1 - x0) * k) / 2;
    const y = pad - z0 * k + (size - 2 * pad - (z1 - z0) * k) / 2;
    const bg = document.createElement('canvas');
    bg.width = bg.height = size;
    const g = bg.getContext('2d') as CanvasRenderingContext2D;
    g.lineJoin = g.lineCap = 'round';
    const line = (w: number, color: string) => {
      g.beginPath();
      for (let i = 0; i <= road.n; i += 3) {
        const o = (i % road.n) * 12;
        g[i ? 'lineTo' : 'moveTo'](x + road.F[o] * k, y + road.F[o + 2] * k);
      }
      g.closePath();
      g.lineWidth = w;
      g.strokeStyle = color;
      g.stroke();
    };
    line(size * 0.088, 'rgba(10,16,50,0.75)');
    line(size * 0.052, '#fff');
    const s = Math.floor(land.info.start / road.ds) * 12;
    g.save();
    g.translate(x + road.F[s] * k, y + road.F[s + 2] * k);
    g.rotate(Math.atan2(road.F[s + 5], road.F[s + 3]));
    g.fillStyle = '#EE3E42';
    g.fillRect(-size * 0.05, -size * 0.014, size * 0.1, size * 0.028);
    g.restore();
    this.map = { bg, x, y, k, ctx: c.getContext('2d') as CanvasRenderingContext2D, size };
  }

  private dots(): void {
    const { map, cast } = this;
    if (!map || !cast) return;
    const { ctx: g, size } = map;
    g.clearRect(0, 0, size, size);
    g.drawImage(map.bg, 0, 0);
    const dot = (p: V3, r: number, c: string, edge: string) => {
      g.beginPath();
      g.arc(map.x + p[0] * map.k, map.y + p[2] * map.k, r, 0, 6.3);
      g.fillStyle = c;
      g.fill();
      g.lineWidth = size * 0.014;
      g.strokeStyle = edge;
      g.stroke();
    };
    for (const b of cast.bodies) if (b !== cast.me) dot(b.p, size * 0.034, '#5B7BFF', '#0b1238');
    const soul = cast.spirit;
    if (soul) dot(soul, size * 0.034, '#9FE3FF', '#0b1238');
    // the own one: an arrow that shows where it goes
    const m = cast.me;
    g.save();
    g.translate(map.x + m.p[0] * map.k, map.y + m.p[2] * map.k);
    g.rotate(Math.atan2(m.w.T[0], -m.w.T[2]));
    g.beginPath();
    const r = size * 0.068;
    g.moveTo(0, -r * 1.15);
    g.lineTo(r * 0.85, r * 0.8);
    g.lineTo(0, r * 0.38);
    g.lineTo(-r * 0.85, r * 0.8);
    g.closePath();
    g.fillStyle = '#FFC531';
    g.strokeStyle = '#0b1238';
    g.lineWidth = size * 0.022;
    g.lineJoin = 'round';
    g.stroke();
    g.fill();
    g.restore();
  }

  /** Big words in the middle. */
  private say(text: string, ms: number, cls = ''): void {
    const el = this.$('.kt-say');
    if (!el) return;
    const w = document.createElement('b');
    w.className = cls;
    w.textContent = text;
    w.style.animationDuration = ms + 'ms';
    el.replaceChildren(w);
    window.setTimeout(() => w.remove(), ms);
  }

  private showHint(key: 'steer' | 'slide' | 'item' | 'start'): void {
    if (this.hint === key || this.save.seen.includes(key)) return;
    this.hint = key;
    this.hintAt = 7;
    const el = this.$('.kt-hint');
    if (!el) return;
    el.className = 'kt-hint on for-' + key;
    el.textContent = t('kart.how.' + key);
    this.$('.kt-hud')?.classList.toggle('point-slide', key === 'slide' || key === 'start');
    this.$('.kt-hud')?.classList.toggle('point-item', key === 'item');
  }

  private learned(key: string): void {
    if (!this.save.seen.includes(key)) {
      this.save.seen.push(key);
      this.d.store.save();
    }
    if (this.hint === key) this.dropHint();
  }

  private dropHint(): void {
    this.hint = '';
    this.$('.kt-hint')?.classList.remove('on');
    this.$('.kt-hud')?.classList.remove('point-slide', 'point-item');
  }

  // ---- every picture --------------------------------------------------------------------------------------------------------

  private shoot() {
    const { show, cast } = this;
    const stage = (show as ToyShow).stage;
    if (this.view === 'race' || this.view === 'end') {
      const up = cast?.pulled ?? 0;
      stage.shift = show && show.height > show.width ? [0, (this.sheet - 0.02) * up] : [-0.42 * up, 0];
      cast?.dress();
      return (cast as KartShow).cam;
    }
    // the car stands over the dock
    const tall = this.cam.h > this.cam.w;
    stage.shift = tall ? [0, 0.30] : [-this.side, -0.03];
    const { toy, car, room } = this;
    if (toy && car && room) {
      const m = room.fleet.models.get(car.key);
      const seat = m ? seatOf(toy.key, m) : [0.25, 0];
      const [s, c, sr, cr, sn, cn] = [Math.sin(car.yaw), Math.cos(car.yaw), Math.sin(car.roll), Math.cos(car.roll), Math.sin(car.nod), Math.cos(car.nod)];
      const [px, pz] = [-sr * seat[0], cr * sn * seat[0] + cn * seat[1]];
      toy.x = (c * px + s * pz) * CAR;
      toy.z = (c * pz - s * px) * CAR;
      toy.y = car.y + (cr * cn * seat[0] - sn * seat[1]) * CAR;
      toy.pose.yaw += car.yaw - (TURNED[toy.key] ?? 0) * RAD;
    }
    const cam = this.cam.camera();
    if (room) [room.camera, room.shift] = [cam, stage.shift];
    return cam;
  }

  private frame(dt: number): void {
    const { show, view } = this;
    if (!show) return;
    const stage = show.stage;
    stage.filmed = filmLevel() > 0;
    show.quiet = view === 'load' || view === 'net';
    if (this.freeze > 0) {
      this.freeze -= dt;
      if (this.freeze > 0) return;
      this.$('.kt-photo')?.remove();
    }
    if (view === 'garage' || view === 'net' || view === 'load' || view === 'pick') {
      this.cam.w = show.width;
      this.cam.h = show.height;
      const { room, car } = this;
      if (!room || !car) return;
      room.tall = stage.canvas.height;
      room.rich = lite() ? 0 : filmLevel();
      room.fleet.fine = filmLevel() > 0;
      this.spin *= Math.exp(-dt * 2.6);
      car.yaw += (this.spin + (this.grab ? 0 : calm() ? 0 : 0.22)) * dt + this.swing;
      this.swing = 0;
      room.turn = car.yaw;
      const g = this.cam.goal;
      const tall = this.cam.h > this.cam.w;
      Object.assign(g, tall ? { yaw: -34 * RAD, pitch: 13 * RAD, y: -0.48, far: Math.max(4.6, this.cam.fit(1.02, 0.8)) } : { yaw: 36 * RAD, pitch: 17 * RAD, y: -0.36, far: 3.75 });
      this.cam.step(dt);
      this.rest(dt, room, car);
      if (stage.filmed) {
        Object.assign(stage.glass().focus, { at: this.cam.far, zone: 1.8, blur: 0.9, wide: 9, glow: [0.34, 0.6] });
        stage.glass().rush = [0, 0.5, 0.5];
      }
      return;
    }
    if (this.paused || this.leaving) return;
    this.run(dt);
    const { cast } = this;
    if (stage.filmed && cast) {
      const near = cast.mode === 'grid' || cast.mode === 'end';
      Object.assign(stage.glass().focus, near ? { at: 3.4, zone: 2.6, blur: 0.8, wide: 8, glow: [0.34, 0.6] } : { at: 6, zone: 80, blur: 0.5, wide: 4, glow: [0.34, 0.6] });
      stage.glass().rush = [cast.rush, 0.5, 0.52];
    }
  }

  private ride: Ride | null = null;
  private onSprings: CarShown | null = null;

  /** The car on the table stands on its springs: it comes down on them when it is new, its engine shakes it a little, it leans while the table turns fast. */
  private rest(dt: number, room: Showroom, car: CarShown): void {
    const m = room.fleet.models.get(car.key);
    if (!m) return;
    if (this.onSprings !== car || !this.ride) {
      this.onSprings = car;
      this.ride = new Ride();
      if (!calm()) this.ride.kick(-1.15, 0.12, 0.35);
    }
    const { ride } = this;
    ride.step(dt, CAR, { wheels: m.wheels, ground: () => 0, air: false, right: clamp(this.spin * 1.5, -8, 8), ahead: 0, idle: 0.4, time: this.show?.clock ?? 0, much: calm() ? 0.2 : 1, steer: car.steer, sway: SWAY[car.key] });
    [car.y, car.roll, car.nod, car.helm, car.drop, car.load] = [TABLE_Y + ride.shown[0], ride.shown[1], ride.shown[2], clamp(ride.helm, -0.8, 0.8), ride.drop, ride.load];
    car.reach = fit(this.driver, m);
    const hands = this.toy?.life.drive?.hands;
    if (hands) grips(this.driver, m, car, hands);
  }

  /** The race goes on by `dt` seconds. */
  private run(dt: number): void {
    const { race, cast } = this;
    if (!race || !cast) return;
    const me = cast.me.kart;
    const net = this.online.racing ? this.online.link : null;
    // before the start: the flight over the circuit, a look round the kart, then the lamps
    if (this.left > 0) {
      this.left = net ? -this.online.time() : this.left - dt;
      if (this.skipAt && this.left > 4.35) this.left = 4.35;
      if (this.left <= 4.35 && cast.mode === 'fly') {
        cast.look('grid');
        this.$('.kt-hud')?.classList.remove('off');
      }
      if (this.left < 4.2) this.$('.kt-hud')?.classList.remove('off');
      if (cast.mode === 'grid' && this.left < 2.0) cast.look('race');
      if (this.left > 3.2) {
        cast.step(dt, race, 1);
        this.sound.drive({ v: 0, slide: 0, push: false, air: false, ready: 0.02, near: 0, side: 0, rough: false });
        this.sound.crowd(0.7);
        this.dots();
        if (net) this.online.frame(race, cast);
        return;
      }
      race.t = Math.min(-STEP / 2, -this.left);
    }
    this.steer(dt);
    const input = (i: number): KartInput => (i === me.i ? this.input : this.quiet);
    if (race.t < 0) {
      // the clock of the lamps is this one: whole steps would run ahead of it. The step that ends the wait goes over zero
      // inside the rules: they say « Go! »
      race.t = this.left > 0 ? -this.left - STEP : -STEP / 2;
      cast.before();
      net?.before();
      race.step(input);
      this.after();
      cast.step(dt, race, 1);
      this.acc = 0;
    } else if (net) {
      // the server's clock: a phone that has slept or stuttered jumps to it instead of running behind for good
      const now = this.online.time();
      if (now - race.t > 1.5) race.t = now - STEP;
      if (this.view === 'race' && cast.mode !== 'race') {
        cast.look('race');
        this.$('.kt-hud')?.classList.remove('off');
      }
      for (let n = 0; race.t + STEP <= now && n < 90; n++) {
        cast.before();
        net.before();
        race.step(input);
        this.after();
      }
      cast.step(dt, race, clamp((now - race.t) / STEP, 0, 1));
    } else {
      this.acc += Math.min(dt, 0.1) * this.alert.speed(dt);
      let n = 0;
      while (this.acc >= STEP && n++ < 7) {
        cast.before();
        race.step(input);
        if (this.view === 'race') this.tape?.add(race.t, me.way, me.u, me.h, me.psi + me.skew);
        this.acc -= STEP;
        this.after();
      }
      if (this.acc >= STEP) this.acc = 0;
      cast.step(dt, race, clamp(this.acc / STEP, 0, 1));
    }
    if (this.view === 'end' && !this.ended) this.photoFinish();
    this.lamps();
    this.tellAll(dt);
    if (net) this.online.frame(race, cast);
  }

  private acc = 0;
  /** Photo finish: looked for once, the seconds the picture stands, the picture. */
  private judged = false;
  private freeze = 0;
  private photo = '';

  /**
   * Two karts within a fifth of a second: both are put on the line as they came in, one picture is taken from there, and
   * everything goes back. The race stands still while the picture is shown.
   */
  private photoFinish(): void {
    const { cast, race, page } = this;
    const show = this.show as ToyShow | null;
    if (!cast || !race || !page || !show) return;
    const me = cast.me.kart;
    if (this.judged || this.plan.trial || this.online.racing || me.done === null || race.t < me.done + PHOTO + 0.02) return;
    this.judged = true;
    const other = photoRival(race.karts, me);
    if (!other) return;
    const two = [me, other].sort((a, b) => (a.done as number) - (b.done as number) || a.place - b.place);
    const road = race.road;
    const line = (this.land as Course3D).info.start;
    const held = race.karts.map((k) => ({ ...k }));
    const pace = Math.max(9, two[0].v);
    const first = two[0].done as number;
    // room between the two, and nobody else in the picture
    let [a, b] = [two[0].u, two[1].u];
    if (Math.abs(a - b) < 1.5) {
      const mid = (a + b) / 2;
      const side = a >= b ? 0.75 : -0.75;
      [a, b] = [mid + side, mid - side];
    }
    race.karts.forEach((k) => {
      if (!two.includes(k)) k.s = road.wrap(line - 45);
    });
    two.forEach((k, i) => {
      k.s = road.wrap(line + 0.5 - ((k.done as number) - first) * pace);
      k.u = i ? b : a;
      k.h = k.vh = k.psi = k.skew = k.steer = k.slide = k.spin = k.flat = k.splash = 0;
      k.air = false;
      k.ds = k.du = 0;
    });
    const was = cast.mode;
    this.freeze = 2;
    cast.photoU = (a + b) / 2;
    cast.before();
    cast.mode = 'photo';
    cast.step(0.001, race, 1);
    show.step(0);
    const shot = snap(show.stage.canvas);
    race.karts.forEach((k, i) => Object.assign(k, held[i]));
    cast.before();
    cast.mode = was;
    cast.step(0.001, race, 1);
    this.sound.lap(true);
    this.d.native.haptic('win');
    const box = document.createElement('div');
    box.className = calm() ? 'kt-photo' : 'kt-photo flash';
    box.setAttribute('role', 'status');
    page.append(box);
    const turn = this.turn;
    void card(shot, t('kart.photo'), two.map((k) => ({ toy: k.toy, time: k.done as number, me: k === me })), document.documentElement.dir === 'rtl').then((url) => {
      if (turn !== this.turn || !url) return;
      this.photo = url;
      box.innerHTML = `<img src="${url}" alt="${esc(t('kart.photo'))}">`;
      // the results may be there already
      this.keepsake();
    });
  }

  /** The picture stays with the results, with a button to share it. */
  private keepsake(): void {
    const res = this.$('.kt-res');
    if (!res || !this.photo || res.querySelector('.kt-keep')) return;
    res.querySelector('.kt-won')?.insertAdjacentHTML('beforebegin', `<button type="button" class="kt-keep" data-do="photo"><img src="${this.photo}" alt="${esc(t('kart.photo'))}"><span>${ICON.share}<b>${esc(t('kart.photo.share'))}</b></span></button>`);
    this.measure();
  }

  /** What the last step of the rules has told; pressed keys count once. */
  private after(): void {
    const { race, cast } = this;
    if (!race || !cast) return;
    this.input.hop = this.input.item = this.input.back = false;
    if (this.online.racing) this.online.after(race.events);
    if (race.events.length) {
      const list = race.events.splice(0);
      for (const e of list) {
        cast.happened(e, race);
        this.alert.happened(e, cast.me.kart.i);
        this.hear(e);
      }
    }
  }

  private lamps(): void {
    const { race, cast } = this;
    if (!race || !cast) return;
    const L = race.t;
    cast.lamps = L < 0 ? (L < -3 ? 0 : L < -2 ? 2 : L < -1 ? 4 : 5) : L < 1.6 ? 6 : 0;
  }

  /** The finger, the keys, and help for both. */
  private steer(dt: number): void {
    const { cast, input, stick, keys, land } = this;
    if (!cast || !land) return;
    const k = cast.me.kart;
    let want = 0;
    if (stick) {
      const x = clamp((stick.x - stick.x0) / REACH, -1, 1);
      want = Math.sign(x) * Math.abs(x) ** 1.25;
      this.wheel = want;
    } else {
      want = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
      this.wheel += (want - this.wheel) * (1 - Math.exp(-dt * (want ? 9 : 16)));
    }
    input.steer = this.wheel;
    input.brake = keys.has('arrowdown') && !keys.has('arrowup') ? 0.8 : 0;
    const held = this.holds.size > 0 || keys.has('space');
    // all the way to the side in a real bend: it slides by itself
    const bend = land.road.bend(k.s + 3);
    this.lock = Math.abs(this.wheel) > 0.9 && bend * this.wheel > 0.03 && k.v > 7 && !k.rough ? this.lock + dt : 0;
    if (this.save.auto && !held) {
      if (!this.autoSlide && this.lock > 0.2) this.autoSlide = true;
      if (this.autoSlide && (this.wheel * (k.slide || Math.sign(this.wheel)) < 0.3 || Math.abs(bend) < 0.012)) this.autoSlide = false;
    } else this.autoSlide = false;
    input.drift = held || this.autoSlide;
    if (this.hop) {
      input.hop = true;
      this.hop = false;
      if (this.hint === 'start') this.learned('start');
    }
    if (this.use) {
      input.item = true;
      input.back = this.back;
      this.use = this.back = false;
      if (k.item && this.hint === 'item') this.learned('item');
    }
  }

  private tellAll(dt: number): void {
    const { race, cast, page } = this;
    if (!race || !cast || !page || !this.show) return;
    const me = cast.me.kart;
    const $ = (q: string) => page.querySelector(q) as HTMLElement | null;
    const solo = race.karts.length < 2;
    // place
    if (!solo && me.place !== this.place) {
      const better = this.place && me.place < this.place;
      this.place = me.place;
      const p = $('.kt-place');
      if (p) {
        (p.firstElementChild as HTMLElement).textContent = String(me.place);
        (p.lastElementChild as HTMLElement).textContent = '/' + race.karts.length;
        p.dataset.n = String(me.place);
        p.classList.remove('up', 'down');
        void p.offsetWidth;
        if (race.t > 0) p.classList.add(better ? 'up' : 'down');
      }
      const row = $('.kt-order');
      race.karts.forEach((k, i) => {
        const e = row?.children[i] as HTMLElement | undefined;
        if (e) e.style.transform = `translateY(${(k.place - 1) * 100}%)`;
      });
    } else if (!solo && race.t > 0) {
      const row = $('.kt-order');
      race.karts.forEach((k, i) => {
        const e = row?.children[i] as HTMLElement | undefined;
        const s = `translateY(${(k.place - 1) * 100}%)`;
        if (e && e.style.transform !== s) e.style.transform = s;
      });
    }
    const lap = clamp(me.lap, 1, race.o.laps);
    if (lap !== this.lapShown) {
      this.lapShown = lap;
      const e = $('.kt-lap b');
      if (e) e.textContent = `${lap}/${race.o.laps}`;
    }
    const c = $('.kt-clock');
    const time = clock(Math.max(0, me.done ?? race.t));
    if (c && c.textContent !== time) c.textContent = time;
    this.gapAt -= dt;
    if (this.rival && this.gapAt <= 0 && me.done === null) {
      this.gapAt = 0.2;
      const e = $('.kt-gap');
      const gap = race.t > 0.6 ? race.t - ghostTime(this.rival, me.way) : 0;
      const even = Math.abs(gap) < 0.05;
      const text = race.t > 0.6 ? `${even ? '±' : gap < 0 ? '−' : '+'}${Math.min(99, Math.abs(gap)).toFixed(1)}` : clock(this.rival.ms / 1000);
      const b = e?.lastElementChild;
      if (e && b && b.textContent !== text) {
        b.textContent = text;
        e.className = 'kt-gap' + (race.t > 0.6 && !even ? (gap < 0 ? ' ahead' : ' behind') : '');
      }
    }
    if (me.gold !== this.coinsShown) {
      const e = $('.kt-coins');
      this.coinsShown = me.gold;
      if (e) {
        (e.lastElementChild as HTMLElement).textContent = String(me.gold);
        e.classList.remove('up');
        void e.offsetWidth;
        if (me.gold) e.classList.add('up');
      }
    }
    // what it holds
    const slot = $('.kt-item');
    if (slot) {
      let show_: string = me.item ?? '';
      if (me.roll > 0) {
        this.rollAt -= dt;
        if (this.rollAt <= 0) {
          this.rollAt = 0.05 + 0.10 * (1 - me.roll / 1.15);
          this.rolling = ITEM_ROW[Math.floor(Math.random() * ITEM_ROW.length)];
          this.sound.tick(1 - me.roll / 1.15);
        }
        show_ = '~' + this.rolling;
      }
      const key = show_ + (me.item ? me.uses : '');
      if (key !== this.itemShown) {
        this.itemShown = key;
        const name = show_.replace('~', '');
        slot.classList.toggle('full', !!me.item);
        slot.classList.toggle('roll', me.roll > 0);
        const box = slot.firstElementChild as HTMLElement;
        const pic = name === 'turbo3' && me.uses < 3 && me.item ? 'turbo' : name === 'arrow3' ? (me.uses < 3 && me.item ? 'arrow3' : 'arrow3') : name;
        box.innerHTML = name ? `<img src="assets/pics/k/${pic}.webp" alt="" draggable="false">` : '';
        const n = slot.lastElementChild as HTMLElement;
        n.textContent = me.item && me.uses > 1 ? '×' + me.uses : '';
      }
    }
    // the button shows how far the slide has charged
    const b = $('.kt-slide');
    if (b) {
      const l = String(me.slide ? me.level : -1);
      if (b.dataset.n !== l) b.dataset.n = l;
    }
    this.dots();
    this.alert.tell(dt, race, me, (k) => this.sound.warn(k));
    // sound
    const top = SPEEDS[race.o.speed] * 1.05;
    let near = 0;
    let side = 0;
    let who = '';
    for (const o of race.karts) {
      if (o === me) continue;
      const d = Math.hypot(race.road.gap(me.s, o.s), o.u - me.u);
      const n = clamp(1 - d / 7, 0, 1);
      if (n > near) [near, side, who] = [n, clamp((o.u - me.u) / 2, -1, 1), o.car];
    }
    this.sound.drive({ v: me.v / top, slide: me.slide && !me.air ? 0.55 + 0.45 * Math.abs(me.steer) : me.spin > 0 ? 0.8 : 0, push: me.push > 0 || me.ride > 0, air: me.air, ready: race.t < 0 ? (this.holds.size || keysDown(this.keys) ? 0.9 : 0.10) : 0, near: race.t > 0 ? near : 0.3, side, rough: me.rough, who, kind: roadKind(race.road, me.s) });
    this.sound.crowd(cast.stands * (race.t < 0 ? 0.8 : 1), -0.4);
    // hints for the first races
    if (this.hint) {
      this.hintAt -= dt;
      if (this.hintAt < 0) this.dropHint();
    } else if (race.t < -0.4) this.save.races > 0 && this.showHint('start');
    else if (race.t > 0.6 && race.t < 40 && !this.save.seen.includes('steer')) this.showHint('steer');
    else if (me.item && !this.save.seen.includes('item')) this.showHint('item');
    else if (race.t > 9 && !this.save.auto && Math.abs(race.road.bend(me.s + 8)) > 0.06) this.showHint('slide');
    if (this.endAt > 0) {
      this.endAt -= dt;
      if (this.endAt <= 0) this.results();
    }
  }

  private rolling: Item = 'turbo';
  /** The cup is over: the podium has its own music. */
  private ended = false;

  private get song(): string {
    return raceMusic(this.plan.course);
  }

  // ---- what happens ---------------------------------------------------------------------------------------------------------

  private hear(e: KartEvent): void {
    const { race, cast, sound } = this;
    if (!race || !cast) return;
    const { sfx, native } = this.d;
    const me = cast.me.kart.i;
    if (e.k === 'count') {
      this.say(String(e.n), 820, 'count n' + e.n);
      sound.light(false);
      if (e.n === 3) sfx.music.solo(this.song, 0.16, 0.8);
      native.haptic('tap');
      return;
    }
    if (e.k === 'go') {
      this.say(t('kart.start'), 900, 'go');
      sound.light(true);
      sfx.music.solo(this.song, 0.88, 0.06, true);
      native.haptic('bump');
      if (this.hint === 'start') this.dropHint();
      return;
    }
    if (e.k === 'shotdead') return;
    const own = e.i === me;
    const near = !own && cast.bodies[e.i].far < 13;
    if (e.k === 'hit') {
      if (own) {
        if (e.how === 'paint') sound.splat();
        else sound.hit(e.how === 'honey');
        native.haptic('bump');
      } else if (e.by === me) {
        sound.burst();
        native.haptic('tap');
      } else if (near) sound.burst();
      if (e.how === 'cloud' && own) sound.thunder();
      return;
    }
    if (e.k === 'pop' && (own || near)) sound.pop();
    if (e.k === 'use' && !own) {
      if (e.item === 'cloud') sound.thunder();
      else if (near && (e.item === 'arrow' || e.item === 'arrow3' || e.item === 'boomer')) sound.fire();
      else if (near && e.item === 'whirl') sound.whirl();
      return;
    }
    if (e.k === 'push' && near && e.from === 'item') sound.push(1);
    if (!own) return;
    if (e.k === 'coin') {
      sound.coin();
      native.haptic('tap');
    } else if (e.k === 'push') {
      if (e.from !== 'tow') sound.push(e.n);
      native.haptic(e.n > 1 ? 'bump' : 'tap');
      if (e.from === 'start') this.say(t('kart.rocket'), 1100, 'small');
      if (e.from === 'slide') this.learned('slide');
    } else if (e.k === 'level') {
      sound.level(e.n);
      native.haptic('tap');
    } else if (e.k === 'hop') sound.hop();
    else if (e.k === 'jump') sound.jump();
    else if (e.k === 'trick') {
      sound.trick();
      native.haptic('tap');
    } else if (e.k === 'land') sound.land(clamp(e.hard / 9, 0.2, 1));
    else if (e.k === 'wall') {
      sound.wall(clamp(e.hard / 9, 0.3, 1));
      native.haptic('bump');
    } else if (e.k === 'bump') {
      sound.bump();
      native.haptic('tap');
    } else if (e.k === 'got') sound.got();
    else if (e.k === 'catch') sound.got();
    else if (e.k === 'saved') sound.burst();
    else if (e.k === 'use') {
      if (e.item === 'arrow' || e.item === 'arrow3') sound.fire();
      else if (e.item === 'honey') sound.splat();
      else if (e.item === 'boomer') sound.boomer();
      else if (e.item === 'paint') sound.lob();
      else if (e.item === 'whirl') sound.whirl();
      else if (e.item === 'snow') sound.roll();
      else if (e.item === 'bubble') sound.bubble();
      else if (e.item === 'magnet') sound.magnet();
      else if (e.item === 'cloud') sound.thunder();
      else if (e.item === 'gold') sound.golden();
    } else if (e.k === 'lap') {
      const last = e.n === race.o.laps;
      sound.lap(last);
      this.say(last ? t('kart.last') : t('kart.lap', { n: e.n }), last ? 1600 : 1100, last ? 'last' : 'small');
      if (last) window.setTimeout(() => this.race === race && this.view === 'race' && sfx.music.tempo(1.1), 1550); // after the roll of the drum
    } else if (e.k === 'done') this.finish(e.place);
  }

  private finish(place: number): void {
    const { cast, race } = this;
    if (!cast || !race) return;
    const { sfx, native } = this.d;
    sfx.music.stop(0.4);
    sfx.music.once(place <= 3 || this.plan.trial ? 'race-win' : 'race-lose', 0.95);
    if (place <= 3) this.sound.cheer();
    const turn = this.turn;
    window.setTimeout(() => turn === this.turn && this.view === 'end' && !this.ended && sfx.music.solo('race-garage', 0.5, 2), 3300);
    this.ended = false;
    native.haptic('win');
    this.say(t('kart.finish'), 1700, 'go');
    this.$('.kt-hud')?.classList.add('off');
    this.dropHint();
    this.view = 'end';
    if (this.page) this.page.dataset.view = 'end';
    cast.look('end');
    this.stick = null;
    this.ring();
    this.endAt = 2.3;
  }

  /** Everybody's place and time, what was won. */
  private results(): void {
    const { cast, race, page } = this;
    const ui = this.$('.kt-ui');
    if (!cast || !race || !page || !ui) return;
    cast.apart = true;
    this.freeze = 0;
    this.$('.kt-photo')?.remove();
    const S = this.save;
    const me = cast.me.kart;
    const id = `${this.plan.course}.${race.o.speed}`;
    const ms = Math.round((me.done ?? race.t) * 1000);
    const lap = Math.round(Math.min(...me.laps) * 1000);
    const day = this.plan.day;
    const was = day !== undefined ? dayOf(S.day, day).best : this.plan.trial ? S.best[id] ?? 0 : 0;
    let record = false;
    let medal: Medal | 0 = 0;
    let medalPrize = 0;
    if (day !== undefined) {
      medal = this.champ ? medalOf(this.champ, ms) : 0;
      const r = settleDay(S.day, day, ms, medal);
      S.day = r.keep;
      record = r.record;
      for (const m of r.fresh) medalPrize += MEDAL_PRIZE[m] ?? 0;
      if (record) {
        const g = this.tape?.ghost(ms, me.car, me.toy, race.o.laps * race.road.L);
        if (g && g.n > 20) keepGhost('day', g);
      }
      emit({ type: 'kartday' });
    } else if (this.plan.trial) {
      // a better medal than before: its arrows, and those of the ones that were jumped over
      medal = this.champ ? medalOf(this.champ, ms) : 0;
      const had = S.medal[id] ?? 4;
      if (medal && medal < had) {
        for (let m = medal; m < had; m++) medalPrize += MEDAL_PRIZE[m as Medal] ?? 0;
        S.medal[id] = medal;
      }
      record = !was || ms < was;
      if (record) {
        S.best[id] = ms;
        const g = this.tape?.ghost(ms, me.car, me.toy, race.o.laps * race.road.L);
        if (g && g.n > 20) keepGhost(id, g);
      }
    } else {
      S.races++;
      if (me.place === 1) S.wins++;
      S.place[id] = S.place[id] ? Math.min(S.place[id], me.place) : me.place;
    }
    if (!S.lap[id] || lap < S.lap[id]) S.lap[id] = lap;
    const medals = day !== undefined ? dayOf(S.day, day).medal || 4 : S.medal[id] ?? 4;
    const prize = this.plan.trial ? (record ? 10 : 4) + medalPrize : PRIZE[me.place - 1] ?? 5;
    const won = me.gold + prize;
    S.coins += won;
    S.all += won;
    this.d.store.save();
    // over the net everybody's time comes from their own phone
    if (this.online.racing) return this.online.results();
    // who is still on the way: a good guess
    const times = race.karts.map((k) => k.done ?? race.t + Math.max(0.2, (race.o.laps * race.road.L - k.way) / Math.max(7, SPEEDS[race.o.speed] * 0.93)));
    const order = race.karts.map((k, i) => ({ k, time: times[i] })).sort((a, b) => a.time - b.time);
    order.forEach((o, i) => (o.k.place = i + 1));
    const cup = this.plan.cup && this.tour ? this.tour : null;
    if (cup) {
      cup.at++;
      order.forEach((o, i) => {
        cup.won[o.k.toy] = Race.points(i + 1);
        cup.points[o.k.toy] = (cup.points[o.k.toy] ?? 0) + Race.points(i + 1);
      });
    }
    const title = this.plan.trial ? clock((me.done ?? 0)) : me.place <= 3 ? t('kart.place.' + me.place) : t('kart.place.n', { n: me.place });
    const rows = this.plan.trial
      ? `<ul class="kt-laps">${me.laps.slice(0, race.o.laps).map((l, i) => `<li class="${Math.round(l * 1000) === lap ? 'top' : ''}"><span>${esc(t('kart.lap', { n: i + 1 }))}</span><b>${clock(l)}</b></li>`).join('')}</ul><p class="kt-best">${record ? `<em>${esc(t('kart.record'))}</em>` : `${esc(t('kart.best'))} <b>${clock(was / 1000)}</b>`}</p>${
          this.champ ? `<p class="kt-goals" dir="ltr">${([3, 2, 1] as const).map((m) => `<span class="${medals <= m ? 'on' : ''}${medalPrize && m === medal ? ' new' : ''}"><i class="kt-medal m${m}">${m}</i>${clock(goal(this.champ as Ghost, m) / 1000)}</span>`).join('')}</p>` : ''
        }`
      : `<ol class="kt-rows">${order.map((o, i) => `<li class="${o.k === me ? 'me' : ''}" style="animation-delay:${i * 55}ms"><i>${i + 1}</i><img src="assets/pics/t/${o.k.toy}.webp" alt=""><img class="car" src="assets/pics/k/car-${o.k.car}.webp" alt=""><span>${clock(o.time)}</span><b>+${Race.points(i + 1)}</b></li>`).join('')}</ol>`;
    ui.innerHTML = `<div class="kt-res"><h2 class="${!this.plan.trial && me.place <= 3 ? 'p' + me.place : ''}">${esc(title)}</h2>${rows}
<div class="kt-won"><img src="assets/pics/k/coin.webp" alt=""><b>+${won}</b><span>${S.coins}</span></div>
${this.nextCar()}
<div class="kt-go">${
      cup
        ? `<button type="button" class="cta" data-do="table">${ICON.play}<b>${esc(t('kart.next'))}</b></button>`
        : `<button type="button" class="kt-second" data-do="garage" aria-label="${esc(t('kart.leave'))}">${ICON.home}</button><button type="button" class="cta" data-do="again">${ICON.restart}<b>${esc(t('kart.again'))}</b></button>`
    }</div></div>`;
    this.keepsake();
    if (medalPrize) this.sound.golden();
    if (this.plan.trial ? record : me.place <= 3) this.d.sfx.combo(3);
    this.measure();
    if (cup) {
      const over = cup.at >= (CUPS.find((c) => c.id === cup.cup)?.courses.length ?? 4);
      if (over) this.settle(cup);
      S.tour = over ? null : cup;
      this.d.store.save();
    }
  }

  /** The cheapest car that is not open yet and how far it is: a reason for one more race. A tap shows it on the table. */
  private nextCar(): string {
    const S = this.save;
    const key = GARAGE.filter((c) => !S.cars.includes(c)).sort((a, b) => PRICES[a] - PRICES[b])[0];
    if (!key || this.plan.cup) return '';
    const price = PRICES[key];
    const ready = S.coins >= price;
    return `<button type="button" class="kt-next${ready ? ' ready' : ''}" data-do="see" data-car="${key}"><img src="assets/pics/k/car-${key}.webp" alt=""><span><b>${esc(t('kart.car.' + key))}</b><em>${esc(ready ? t('kart.open', { n: price }) : t('kart.need', { n: price - S.coins }))}</em><i><u style="width:${Math.round(clamp(S.coins / price, 0.03, 1) * 100)}%"></u></i></span></button>`;
  }

  /** How much of the page the sheet at the bottom covers. */
  private measure(): void {
    const [r, page] = [this.$('.kt-res'), this.page];
    if (!r || !page) return;
    // everything on one page, also on a low one: closer together, and closer again
    r.classList.remove('tight', 'tighter');
    const high = page.clientHeight / this.grow();
    for (const c of ['tight', 'tighter']) if (r.scrollHeight > Math.min(r.clientHeight, high - 16) + 1) r.classList.add(c);
    this.sheet = clamp((r.offsetHeight + 22) / Math.max(1, high), 0.1, 0.8);
  }

  private sheet = 0.6;
  /** Lying: the part of the screen the card of the garage takes. */
  private side = 0.46;

  // ---- pause, back ------------------------------------------------------------------------------------------------------------

  private pause(): void {
    if (this.view !== 'race' || this.paused || this.leaving || !this.page || this.$('.kt-stop')) return;
    const net = this.online.racing; // the others drive on: nothing stands still
    if (!net) {
      this.paused = true;
      this.sound.stop();
      this.d.sfx.music.solo(this.song, 0.24, 0.4);
    }
    this.d.sfx.click();
    this.stick = null;
    this.ring();
    const S = this.save;
    const box = document.createElement('div');
    box.className = 'kt-stop';
    box.innerHTML = `<div class="kt-sheet"><h2>${esc(t('kart.pause'))}</h2>
<button type="button" class="kt-switch${S.auto ? ' on' : ''}" data-do="auto"><span>${esc(t('kart.auto'))}</span><i></i></button>
<button type="button" class="kt-switch${S.help ? ' on' : ''}" data-do="help"><span>${esc(t('kart.help'))}</span><i></i></button>
<button type="button" class="kt-switch${S.left ? ' on' : ''}" data-do="left"><span>${esc(t('kart.lefty'))}</span><i></i></button>
<button type="button" class="cta" data-do="goon">${ICON.play}<b>${esc(t('kart.goon'))}</b></button>
<div class="kt-pair">${net ? '' : `<button type="button" class="kt-second" data-do="restart">${ICON.restart}<span>${esc(t('kart.restart'))}</span></button>`}<button type="button" class="kt-second" data-do="leave">${ICON.home}<span>${esc(t('kart.leave'))}</span></button></div></div>`;
    this.$('.kt-ui')?.append(box);
    if (!net) this.show?.stop();
  }

  private resume(): void {
    this.$('.kt-stop')?.remove();
    if (!this.paused) {
      if (this.online.racing && this.race) this.race.o.help = helpOf(this.race.o.speed, this.save.help);
      return;
    }
    this.paused = false;
    if (this.race) {
      this.race.o.help = helpOf(this.race.o.speed, this.save.help);
      this.d.sfx.music.solo(this.song, this.race.t > 0 ? 0.88 : 0.3, 0.5);
    }
    this.show?.play();
  }

  private leaving = false;

  private toGarage(): void {
    this.online.leave();
    const turn = ++this.turn;
    this.sound.stop();
    this.paused = false;
    this.leaving = true; // (nothing to pause any more, whatever is pressed while the curtain falls)
    this.veil(true);
    window.setTimeout(() => {
      if (turn !== this.turn || !this.page) return;
      this.leaving = false;
      this.cast?.free();
      this.cast = null;
      this.race = null;
    this.freeze = 0;
      this.d.sfx.music.tempo(1);
      this.show?.play();
      this.garage();
    }, this.d.slow ? 0 : 260);
  }

  // ---- for tests --------------------------------------------------------------------------------------------------------------

  /** So many seconds of the race in one go; `auto`: the kart of the player drives by itself. */
  ff(secs: number, auto = false): string {
    const { race, cast, show } = this;
    if (!race || !cast?.me || !show) return this.view;
    const k = cast.me.kart;
    for (let i = 0; i < Math.round(secs / STEP); i++) {
      if (auto && race.t > 0 && this.view === 'race') {
        const look = 4 + k.v * 0.36;
        const want = Math.atan2(race.best(k.s + look) - k.u, look * 0.8);
        const w = clamp((want - k.psi) * 2.4 + (race.road.bend(k.s + 1.5) * k.v * 0.45) / 1.95, -1, 1);
        this.stick = { id: -9, x0: 0, x: Math.sign(w) * Math.abs(w) ** 0.8 * REACH, y: 0 };
        if (k.item && i % 50 === 0) this.use = true;
      }
      this.run(STEP);
      for (const b of cast.bodies) b.toy?.life.step(STEP);
      show.clock += STEP;
      if (this.view as View === 'garage') break;
    }
    if (auto) this.stick = null;
    show.step(0);
    return `${this.view} t=${race.t.toFixed(2)} place=${k.place} lap=${k.lap} v=${k.v.toFixed(1)} u=${k.u.toFixed(2)} item=${k.item} gold=${k.gold}`;
  }
}

const keysDown = (k: Set<string>): boolean => k.has('arrowup') || k.has('w');
const ITEM_ROW: readonly Item[] = ITEMS;
