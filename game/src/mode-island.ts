// 5.0: « My island »: every toy the player has freed lives there, in real 3D. One looks around with the fingers, touches a
// toy (it wakes up, looks and sings), carries it somewhere else, holds a party with all of them, takes a picture, and
// sends a link: whoever opens it walks about on this island. Day and night, summer and winter are as outside.
//
// island-life.ts: what the toys do. island3d.ts: how it is drawn. orbit.ts: the camera. isle-code.ts: what is kept and sent.

import { bindChooser, chooserHtml, setStep, stepOf } from './difficulty';
import type { Step } from './difficulty';
import type { Sfx } from './audio';
import { throatOf } from './clayvoice';
import { esc } from './duel-ui';
import { emit } from './events';
import { language, t } from './i18n';
import { ICON } from './icons';
import { Island3D, thing } from './island3d';
import { IslandPlay, clock } from './island-play';
import { DECK, RAFTS, Raft, raftLevel } from './raft';
import { LOG_COLORS, RAFT_AT, RaftShow } from './raft-show';
import type { GameKind } from './island-play';
import { IslandLife } from './island-life';
import type { Dweller } from './island-life';
import { encodeIsle } from './isle-code';
import type { Isle, IsleSave } from './isle-code';
import { isleLink } from './links';
import { entered, left as leave } from './kept';
import { lite } from './lite';
import { calm } from './motion';
import { heroOf, ownToys } from './mode-duel';
import type { Native } from './native';
import { Orbit } from './orbit';
import { sign } from './signs';
import type { Store } from './store';
import type { ToyData } from './toy-data';
import { ToyShow, fetchToyData, filmLevel, skinFor, stageDrew, toyStage } from './toy-show';
import type { ShownToy } from './toy-show';
import { lin } from './toy3d';
import type { Camera } from './toy3d';
import { trail } from './trail';
import { tuneOfPicture } from './tunes';

const isleAbout = (s: Step): string => t('long.about.isle.' + s);

export interface IslandDeps {
  /** The way to the races. */
  kart?(): void;
  /** A grown-up has opened the lock of the littlest ones. */
  freed?(): void;
  host: HTMLElement;
  store: Store;
  sfx: Sfx;
  native: Native;
  /** The game behind it rests. */
  rest(on: boolean): void;
  home(): void;
  toast(text: string, ms?: number): void;
}

const RAD = Math.PI / 180;
/** The whole island in the picture: turn, tilt, and how much of it must fit (halves of its width, of its height). */
const HOME = { yaw: 0.25, pitch: 25 * RAD, wide: 11.3, tall: 7.4 };
const NEAREST = 2.1;
/** How far out the place one looks at may be. */
const ROAM = 9.5;
const HOLD_MS = 420;
const TAP_PX = 11;
/** Beats a minute of the music of the party (soundtrack.ts: prairie-theme). */
const PARTY_BPM = 108;
const COLORS = ['#FF6B8B', '#FFD166', '#58C4FF', '#5FE3A1', '#B79CFF', '#FF9F5A'];

const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.8v2M12 19.200v2M2.800 12h2M19.200 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.300 14.600A8.600 8.600 0 0 1 9.400 3.700a8.600 8.600 0 1 0 10.900 10.900Z"/></svg>';
const CAMERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round" aria-hidden="true"><path d="M3.500 8.500A1.500 1.500 0 0 1 5 7h2.600l1.500-2.300h5.800L16.400 7H19a1.500 1.500 0 0 1 1.500 1.500V17a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 17Z"/><circle cx="12" cy="12.700" r="3.300"/></svg>';
const NOTE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 17.200V6.100c0-.6.400-1 1-1.200l8-1.900c.7-.2 1.300.3 1.300 1v11.200a2.900 2.900 0 1 1-2-2.700V8.200l-6.300 1.500v9.500a2.900 2.900 0 1 1-2-2Z"/></svg>';
/** Two fingers that swipe, and one that touches. */
const SWIPE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14.200-5M20 12a8 8 0 0 1-14.200 5"/><path d="M18.600 2.800v4.400h-4.400M5.400 21.200v-4.400h4.400"/></svg>';
const TOUCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.200 13.500V7.700a1.700 1.700 0 0 1 3.400 0v4.100l4.700 1a2.200 2.200 0 0 1 1.700 2.600l-.7 3.200a3.200 3.200 0 0 1-3.100 2.500h-2.700a3.400 3.400 0 0 1-2.700-1.300l-3.600-4.700a1.600 1.600 0 0 1 2.400-2.100Z"/><path d="M6.300 9.200a5 5 0 1 1 9.200 0"/></svg>';
const HAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3 9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/></svg>';

interface Finger {
  id: number;
  x: number;
  y: number;
  x0: number;
  y0: number;
  t0: number;
  /** When and where it was a moment ago (for the swing of a swipe). */
  at: number;
  vx: number;
}

/** Is it winter where this phone is? December to February in the north, June to August south of the equator. */
export function winterNow(d = new Date(), zone = zoneOf()): boolean {
  const south = /^(Australia\/|Antarctica\/|Pacific\/(Auckland|Fiji|Tongatapu|Apia|Noumea)|Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Lusaka|Maseru|Mbabane|Luanda)|Indian\/(Antananarivo|Mauritius|Reunion)|America\/(Sao_Paulo|Argentina|Buenos_Aires|Santiago|Montevideo|Asuncion|Bahia|Porto_Alegre|Campo_Grande|Cuiaba|Punta_Arenas|Coyhaique|La_Paz|Lima))/.test(zone);
  const m = (d.getMonth() + (south ? 6 : 0)) % 12;
  return m === 11 || m < 2;
}
function zoneOf(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

/** How much it is night at this hour: 0 by day, 1 by night, dawn and dusk between. */
export function nightAt(d = new Date(), winter = winterNow(d)): number {
  const h = d.getHours() + d.getMinutes() / 60;
  const [up, down] = winter ? [7.6, 17.2] : [6.2, 20.8];
  const s = (a: number) => {
    const k = Math.max(0, Math.min(1, (h - a + 0.6) / 1.2));
    return k * k * (3 - 2 * k);
  };
  return Math.max(1 - s(up), s(down));
}

export class IslandMode {
  private page: HTMLElement | null = null;
  private show: ToyShow | null = null;
  private land: Island3D | null = null;
  private life: IslandLife | null = null;
  private readonly cam = new Orbit();
  /** The island of somebody else. */
  private guest: Isle | null = null;
  private turn = 0;
  private readonly fingers = new Map<number, Finger>();
  /** Two fingers: distance, direction and middle a moment ago. */
  private pinch: { d: number; a: number; x: number; y: number } | null = null;
  private holdTimer = 0;
  /** The toy in the finger, where it was before, and whether it can stand here. */
  private held: { d: Dweller; back: [number, number]; ok: boolean } | null = null;
  private moved = false;
  private lastTap = 0;
  /** The toy one looks at; its living self as soon as it is loaded. */
  private star: { d: Dweller; toy: ShownToy | null; data: ToyData | null; bare: number; side: number; off: number } | null = null;
  private singing = 0;
  private quiet = 0;
  /** 'clock', or as the player wants it. */
  private hour: 'clock' | 'day' | 'night' = 'clock';
  private dark = 0;
  private partyAt = -1;
  private bang = 0;
  private bits: number[] = [];
  private sparks: number[] = [];
  private coming: string[] = [];
  private nextIn = 0;
  private idle = 0;
  private winter = false;
  /** How far the island stands above the middle of the picture (a card lies below). */
  private up = 0;
  /** A game is on: the fingers, the camera and the clock belong to it. */
  private game: IslandPlay | null = null;
  /** The page was opened for one game only. */
  private straight: GameKind | null = null;
  private left: () => void = () => {};
  /** The raft as it waits in the sea, and the big arrow over it. */
  private raft: RaftShow | null = null;
  private readonly mark = thing('marker', 0.95);

  constructor(private readonly d: IslandDeps) {}

  get active(): boolean {
    return !!this.page;
  }

  private get save(): IsleSave {
    return this.d.store.data.isle;
  }

  // ---- open and close -------------------------------------------------------------------

  /**
   * Opens the island (`guest`: somebody else's; `straight`: one of its games at once, `left`: told when it is over: then
   * the page closes too). False: this phone cannot show it.
   */
  async open(guest: Isle | null = null, straight: GameKind | null = null, left: () => void = () => {}): Promise<boolean> {
    this.shut();
    entered('isle');
    const turn = ++this.turn;
    this.guest = guest;
    this.straight = straight;
    this.left = left;
    this.d.rest(true);
    this.draw();
    if (straight) this.page?.classList.add('straight', 'of-' + straight);
    trail('island');
    const stage = lite() ? null : toyStage();
    if (!stage || !this.page) return this.fail();
    this.winter = winterNow();
    try {
      stage.ready();
      if (!this.land || this.land.freed || this.land.chip !== stage.gl) this.land = new Island3D(stage.gl);
      const land = this.land;
      const box = this.page.querySelector('.is-view') as HTMLElement;
      const show = new ToyShow(box, stage);
      show.open = false;
      this.show = show;
      const [ok] = await Promise.all([land.open('island'), new Promise((r) => window.setTimeout(r, 350))]);
      if (turn !== this.turn || !this.page) return false;
      if (!ok || !land.info || !land.map) return this.fail();
      for (let i = 0; i < 160 && !stage.ready(); i++) {
        await new Promise((r) => window.setTimeout(r, 50));
        if (turn !== this.turn || !this.page) return false;
      }
      stage.land3 = land;
      this.begin(show, land);
      if (straight && !(await this.play(straight)) && turn === this.turn) return this.fail();
      return true;
    } catch (e) {
      trail('island ' + String(e).slice(0, 60));
      if (turn === this.turn) return this.fail();
      return false;
    }
  }

  private fail(): boolean {
    this.close();
    this.d.home();
    this.d.toast(t('isle.no3d'), 3600);
    return false;
  }

  private begin(show: ToyShow, land: Island3D): void {
    const { stage } = show;
    const own = this.guest ? this.guest.keys : ownToys(this.d.store.data);
    const at = this.guest ? this.guest.at : this.save.at;
    const old = own.filter((k) => land.has(k) && (this.guest || this.save.here.includes(k)));
    this.coming = own.filter((k) => land.has(k) && !old.includes(k));
    if (!land.info || !land.map) return;
    const life = new IslandLife(land.info, land.map);
    this.life = life;
    life.calm = calm();
    life.settle(old, at, this.guest ? 7 : 1 + Math.floor(Date.now() / 3600000) % 1000);
    for (let i = 0; i < 40; i++) life.step(0.1); // they are in the middle of their day
    life.onSound = (what, d) => this.hear(what, d);
    land.figures = life.all;
    this.dark = this.nightNow();
    this.lights(true);
    this.cam.w = show.width;
    this.cam.h = show.height;
    const far = this.homeFar();
    this.cam.set({ x: 0, y: 0.1, z: 0.4, yaw: HOME.yaw - 0.9, pitch: 58 * RAD, far: far * 1.55 });
    this.cam.rate = 1.5; // the flight in
    Object.assign(this.cam.goal, { yaw: HOME.yaw, pitch: HOME.pitch, far });
    window.setTimeout(() => (this.cam.rate = 7), calm() ? 0 : 2600);
    if (calm()) this.cam.set({ yaw: HOME.yaw, pitch: HOME.pitch, far });
    show.camera = () => this.shoot();
    show.onFrame = (dt) => this.frame(dt);
    show.restful = () => !this.game && !this.straight;
    show.onBack = () => {
      // the chip was taken away and has come back: the land loads itself again, the toys have to be asked for
      const s = this.star;
      if (s) s.toy = null;
      void land.open('island').then(() => {
        this.game?.renew();
        if (this.raft) void land.games().then(() => this.raft?.renew());
      });
    };
    this.nextIn = 1.5;
    stage.alpha = 1;
    if (this.straight) this.cam.set({ x: RAFT_AT.x, z: RAFT_AT.z, y: 0, yaw: RAFT_AT.yaw - 0.35, pitch: 50 * RAD, far: 17 }); // there already
    else void this.moor();
    show.play();
    this.page?.classList.add('on');
    this.listen(show);
    if (this.straight) return;
    this.d.sfx.world(this.winter ? 'winter' : 'lagoon');
    this.count();
    const bit = this.guest ? 2 : 1;
    if (!(this.save.told & bit)) {
      this.save.told |= bit;
      const turn = this.turn;
      window.setTimeout(() => this.turn === turn && this.explain(), calm() ? 500 : 2300);
    }
    if (this.guest) {
      this.save.visits++;
      emit({ type: 'isle', visit: true });
    }
    this.d.store.save();
  }

  /** Leaves the page; the island stays in the memory of the chip for a little while. */
  private shut(): void {
    this.turn++;
    window.clearTimeout(this.holdTimer);
    window.clearTimeout(this.hintTimer);
    this.d.sfx.box.hush();
    this.d.sfx.worldOff();
    if (this.partyAt >= 0) this.d.sfx.music.stop();
    this.partyAt = -1;
    this.game?.free();
    this.game = null;
    this.forced = null;
    this.unmoor();
    const stage = this.show?.stage;
    this.show?.dispose();
    if (stage) {
      stage.land3 = null;
      stage.filmed = false;
      stage.lens?.drop();
      stage.alpha = 1;
      stage.shift = [0, 0];
    }
    this.show = null;
    this.star = null;
    this.held = null;
    this.life = null;
    if (this.land) this.land.figures = [];
    this.fingers.clear();
    this.pinch = null;
    this.bits = [];
    this.sparks = [];
    this.up = this.cam.lift = 0;
    this.page?.remove();
    this.page = null;
    if (this.land) leave('isle', () => {
      if (this.page) return;
      this.land?.free();
      this.land = null;
    });
  }

  close(): void {
    const was = this.active;
    this.shut();
    if (!was) return;
    this.small(false);
    this.d.rest(false);
  }

  /** The littlest ones play here, behind the lock of the grown-ups. */
  get locked(): boolean {
    return this.active && this.save.little.on;
  }

  /** « Back »: first the toy, then the page. */
  back(): void {
    if (this.game) return this.game.back();
    if (this.straight) return; // (it is still on its way in)
    if (this.page?.querySelector('.is-games:not(.off)')) return this.gamesOff();
    if (this.page?.querySelector('.is-first:not(.off)')) return this.known();
    if (this.star) return this.release();
    if (this.partyAt >= 0) return this.party(false);
    this.leave();
  }

  leave(): void {
    this.close();
    this.d.home();
  }

  /** The app goes into the background. */
  hide(): void {
    if (this.partyAt >= 0) this.party(false);
    this.d.sfx.box.hush();
  }

  // ---- games ------------------------------------------------------------------------------

  /** The toy with which the player plays here. */
  private get hero(): string {
    const s = this.d.store.data;
    return this.save.hero && ownToys(s).includes(this.save.hero) ? this.save.hero : heroOf(s);
  }

  /** « I want to be this one! » */
  private be(): void {
    const s = this.star;
    if (!s || this.guest) return;
    this.save.hero = s.d.key;
    this.d.store.save();
    s.toy?.life.laugh();
    this.life?.jump(s.d, 0.4, Math.PI * 2);
    this.d.sfx.isle('giggle', s.d.size, s.d.key);
    this.burst(s.d.x, s.d.y + 0.3, s.d.z, 40, 0.5);
    this.hint(t('isle.be.done', { toy: t('pic.name.' + s.d.key) }));
    this.card();
  }

  /** The buttons of the card for the toy one looks at. */
  private card(): void {
    const card = this.page?.querySelector<HTMLElement>('.is-card');
    const s = this.star;
    if (!card || !s) return;
    (card.querySelector('b') as HTMLElement).textContent = t('pic.name.' + s.d.key);
    (card.querySelector('[data-do="carry"]') as HTMLElement).hidden = !!this.guest || !['walk', 'beach', 'stand', 'perch'].includes(s.d.part.role);
    const be = card.querySelector('[data-do="be"]') as HTMLElement;
    be.hidden = !!this.guest;
    be.classList.toggle('on', this.hero === s.d.key);
  }

  /** The raft lies ready in the sea (on one's own island). */
  private async moor(): Promise<void> {
    const { land, turn } = this;
    if (!land || this.guest || this.raft || this.game) return;
    const ok = await land.games().catch(() => false);
    if (!ok || turn !== this.turn || this.raft || this.game || land !== this.land || !land.info) return;
    const raft = new Raft(raftLevel(Math.min(RAFTS, this.save.raft.at)), LOG_COLORS, true);
    raft.calm = calm();
    this.raft = new RaftShow(raft, land, land.info.level ?? -1.42);
  }

  private unmoor(): void {
    this.raft?.free();
    this.raft = null;
    if (!this.land) return;
    this.land.things = [];
    this.land.shades = [];
    this.land.ripples = [];
  }

  /** The raft bobs, the arrow over it hops. */
  private bob(dt: number): void {
    const { raft, land, show, mark } = this;
    if (!raft || !land || !show) return;
    land.things.length = land.shades.length = land.ripples.length = 0;
    raft.raft.step(dt);
    raft.list();
    const t = show.clock;
    const hop = calm() ? 0 : Math.abs(Math.sin(t * 2.6));
    mark.x = RAFT_AT.x;
    mark.z = RAFT_AT.z;
    mark.y = (land.info?.level ?? -1.42) + DECK + 1.75 + 0.55 * hop;
    mark.squash = 1 - 0.1 * Math.max(0, 1 - hop * 5);
    mark.yaw = this.cam.yaw;
    land.things.push(mark);
  }

  /** All games of the island on one sheet, each with its picture. */
  private games(): void {
    const p = this.page;
    const old = p?.querySelector('.is-games');
    if (old) return this.gamesOff();
    if (!p || this.game) return;
    this.known();
    p.querySelector('.is-list')?.remove();
    if (this.star) this.release();
    const S = this.save;
    const sum = (a: number[]) => a.reduce((x, y) => x + (y || 0), 0);
    const card = (kind: GameKind, title: string, line: string, stars: string) =>
      `<button type="button" data-game="${kind}"><img src="assets/ui/game-${kind}.webp" alt="" draggable="false"><span><b>${esc(t(title))}</b><small>${esc(line)}${stars ? `<em>${sign('star')}${stars}</em>` : ''}</small></span><i aria-hidden="true">${ICON.play}</i></button>`;
    const s = document.createElement('section');
    s.className = 'is-games';
    s.innerHTML = `<header><h2>${esc(t('isle.play'))}</h2><button type="button" class="x" data-do="play" aria-label="${esc(t('common.close'))}">${ICON.close}</button></header>
${chooserHtml(stepOf(this.d.store.data, 'isle'), isleAbout)}
${this.d.kart ? `<button type="button" data-game="kart"><img src="assets/pics/k/home.webp" alt="" draggable="false"><span><b>${esc(t('kart.title'))}</b><small>${esc(t('kart.sub'))}</small></span><i aria-hidden="true">${ICON.play}</i></button>` : ''}
${card('raft', 'raft.title', t('raft.name', { n: Math.min(RAFTS, S.raft.at) }), `${sum(S.raft.stars)}/${RAFTS * 3}`)}
${card('seek', 'seek.name', S.seek.best ? t('raft.best', { t: clock(S.seek.best / 1000) }) : t('seek.short'), '')}
${card('little', 'little.title', t('little.short'), '')}`;
    bindChooser(s, (step) => {
      setStep(this.d.store.data, 'isle', step);
      this.d.store.save();
      this.d.sfx.click();
    }, isleAbout);
    p.append(s);
    p.classList.add('choose');
  }

  private gamesOff(): void {
    const s = this.page?.querySelector('.is-games:not(.off)');
    if (!s) return;
    this.page?.classList.remove('choose');
    s.classList.add('off');
    window.setTimeout(() => s.remove(), 240);
  }

  /** A game on the island; `n`: which board (0: the newest one). */
  async play(kind: GameKind, n = 0): Promise<boolean> {
    const { show, land, life, page } = this;
    if (!show || !land || !life || !page || this.game) return false;
    this.known();
    this.gamesOff();
    page.querySelector('.is-list')?.remove();
    if (this.partyAt >= 0) this.party(false);
    this.dropStar();
    if (this.held) this.letGo();
    this.fingers.clear();
    window.clearTimeout(this.holdTimer);
    this.cam.spin = 0;
    this.d.sfx.worldOff();
    this.unmoor();
    const game = new IslandPlay({ page, show, land, life, cam: this.cam, store: this.d.store, sfx: this.d.sfx, native: this.d.native, hero: this.hero, lift: (v) => (this.up = v), light: (v) => (this.forced = v), end: () => this.stopGame() });
    this.game = game;
    this.small(kind === 'little');
    if (await game.start(kind, n)) return true;
    if (this.game === game) this.stopGame();
    return false;
  }

  /** A small child plays: when the app is closed in the middle, it opens there again, still locked. */
  private small(on: boolean): void {
    const S = this.d.store.data.isle.little;
    if (S.on === on) return;
    S.on = on;
    this.d.store.save();
  }

  private stopGame(): void {
    this.game?.free();
    this.game = null;
    if (this.locked) this.d.freed?.();
    this.small(false);
    this.forced = null;
    this.up = 0;
    if (!this.page) return;
    if (this.straight) {
      this.left();
      return this.leave();
    }
    void this.moor();
    this.fingers.clear();
    this.idle = 0;
    this.d.sfx.world(this.winter ? 'winter' : 'lagoon');
    this.cam.turnTo(HOME.yaw);
    Object.assign(this.cam.goal, { x: 0, y: 0.1, z: 0.4, pitch: HOME.pitch, far: this.homeFar() });
    this.cam.rate = 2.4;
    window.setTimeout(() => (this.cam.rate = 7), 1400);
  }

  // ---- the page -------------------------------------------------------------------------

  private draw(): void {
    const p = document.createElement('main');
    p.className = 'is-page';
    const b = (what: string, icon: string, label: string, cls = '') => `<button type="button" class="is-b ${cls}" data-do="${what}" aria-label="${esc(label)}">${icon}</button>`;
    const title = this.guest ? (this.guest.from ? t('isle.of', { name: this.guest.from }) : t('isle.friend')) : t('isle.name');
    p.innerHTML = `
<div class="is-view"></div>
<div class="is-wait"><img src="assets/ui/isle${document.documentElement.dataset.theme !== 'light' ? '-night' : ''}.webp" alt=""><span class="z-load"><b>${esc(title)}</b><i class="z-tube"><i></i></i></span></div>
<header class="is-top">${b('home', ICON.back, t('common.back'))}<h1><button type="button" data-do="help" title="${esc(t('isle.help'))}"><span>${esc(title)}</span><i aria-hidden="true">?</i></button><small></small></h1><span class="is-right">${b('hour', SUN, t('isle.hour'))}${b('photo', CAMERA, t('isle.photo'))}</span></header>
<div class="is-hint" role="status"></div>
<footer class="is-bar">
  ${b('toys', ICON.grid, t('isle.toys'))}${this.guest ? '' : b('party', NOTE, t('isle.party'), 'party')}${this.guest ? `<button type="button" class="is-wide party" data-do="party">${NOTE}<span>${esc(t('isle.party'))}</span></button>` : `<button type="button" class="is-wide" data-do="play">${ICON.play}<span>${esc(t('isle.play'))}</span></button>`}${this.guest ? b('mine', ICON.home, t('isle.mine')) : b('send', ICON.share, t('isle.send'))}
</footer>
<section class="is-card" aria-live="polite"><b></b><div>
  <button type="button" data-do="sing">${NOTE}<span>${esc(t('isle.sing'))}</span></button>
  <button type="button" data-do="carry">${HAND}<span>${esc(t('isle.carry'))}</span></button>
  <button type="button" class="be" data-do="be">${ICON.play}<span>${esc(t('isle.be'))}</span></button>
  <button type="button" class="x" data-do="drop" aria-label="${esc(t('common.close'))}">${ICON.close}</button>
</div></section>`;
    p.addEventListener('click', (e) => {
      const x = (e.target as HTMLElement).closest<HTMLElement>('[data-do], [data-toy], [data-game]');
      if (!x) return;
      this.d.sfx.unlock();
      this.d.sfx.click();
      if (x.dataset.game === 'kart') {
        this.close();
        return this.d.kart?.();
      }
      if (x.dataset.game) return void this.play(x.dataset.game as GameKind);
      if (x.dataset.toy) return this.visit(x.dataset.toy);
      switch (x.dataset.do) {
        case 'home':
          return this.star ? this.release() : this.leave();
        case 'hour':
          return this.changeHour();
        case 'photo':
          return this.photo();
        case 'party':
          return this.party(this.partyAt < 0);
        case 'play':
          return this.games();
        case 'send':
          return this.send();
        case 'toys':
          return this.list();
        case 'mine':
          return void this.open();
        case 'sing':
          return this.sing();
        case 'be':
          return this.be();
        case 'carry':
          return this.hint(t('isle.carry.how'));
        case 'drop':
          return this.release();
        case 'help':
          return this.page?.querySelector('.is-first') ? this.known() : this.explain();
        case 'known':
          return this.known();
      }
    });
    this.d.host.append(p);
    this.page = p;
  }

  private count(): void {
    const s = this.page?.querySelector('.is-top small');
    if (s && this.life) s.textContent = this.guest ? '' : `${this.life.all.length}`;
  }

  private hintTimer = 0;
  private hint(text: string, ms = 4200): void {
    const h = this.page?.querySelector<HTMLElement>('.is-hint');
    if (!h) return;
    h.textContent = text;
    h.classList.add('on');
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => h.classList.remove('on'), ms);
  }

  /** What this island is and what one can do here: the first time, and whenever somebody touches the name above. */
  private explain(): void {
    const p = this.page;
    if (!p || this.game || p.querySelector('.is-first')) return;
    if (this.star) this.release();
    p.querySelector('.is-list')?.remove();
    const row = (icon: string, text: string) => `<li>${icon}<span>${esc(t(text))}</span></li>`;
    const s = document.createElement('section');
    s.className = 'is-first';
    s.innerHTML = `<h2>${esc(p.querySelector('.is-top h1 span')?.textContent ?? '')}</h2><p>${esc(t(this.guest ? 'isle.what.friend' : 'isle.what'))}</p>
<ul>${this.guest ? '' : row(ICON.play, 'isle.how.play')}${row(TOUCH, this.guest ? 'isle.how.touch' : 'isle.how.touch2')}${this.guest ? '' : row(HAND, 'isle.how.carry')}${row(SWIPE, 'isle.how.look')}${this.guest ? row(NOTE, 'isle.how.party') : ''}</ul>
<button type="button" data-do="known">${esc(t('mode.go'))}</button>`;
    p.append(s);
    p.classList.add('first');
    // the island moves up into the place that is left above the card
    const free = p.clientHeight - s.offsetHeight - 80;
    this.up = free > p.clientHeight * 0.24 ? 1 - (2 * (66 + free / 2)) / p.clientHeight : 0;
  }

  private known(): void {
    const s = this.page?.querySelector('.is-first');
    if (!s) return;
    this.page?.classList.remove('first');
    this.up = 0;
    s.classList.add('off');
    window.setTimeout(() => s.remove(), 260);
  }

  /** All toys of the island as little pictures: a touch flies there. */
  private list(): void {
    const old = this.page?.querySelector('.is-list');
    if (old) return old.remove();
    const life = this.life;
    if (!life || !this.page) return;
    const s = document.createElement('section');
    s.className = 'is-list';
    s.innerHTML = `<div>${life.all.map((d) => `<button type="button" data-toy="${d.key}" aria-label="${esc(t('pic.name.' + d.key))}"><img src="assets/pics/t/${d.key}.webp" alt="" draggable="false"></button>`).join('')}</div>`;
    this.page.append(s);
  }

  // ---- light ----------------------------------------------------------------------------

  /** A game wants day (0) or night (1). */
  private forced: number | null = null;

  private nightNow(): number {
    if (this.forced !== null) return this.forced;
    return this.hour === 'clock' ? nightAt(new Date(), this.winter) : this.hour === 'night' ? 1 : 0;
  }

  private changeHour(): void {
    const now = this.nightNow() > 0.5;
    const clock = nightAt(new Date(), this.winter) > 0.5;
    this.hour = now === clock ? (now ? 'day' : 'night') : 'clock';
  }

  private shownDark = -1;
  private lights(at = false): void {
    const show = this.show;
    const land = this.land;
    if (!show || !land) return;
    const k = Math.round(this.dark * 60) / 60;
    if (!at && k === this.shownDark) return;
    this.shownDark = k;
    show.stage.night = k;
    show.stage.setLook(land.look(k));
    if (this.life) this.life.night = k;
    const b = this.page?.querySelector('[data-do="hour"]');
    if (b) b.innerHTML = this.nightNow() > 0.5 ? SUN : MOON;
    this.page?.classList.toggle('night', k > 0.5);
  }

  // ---- every picture ----------------------------------------------------------------------

  private homeFar(): number {
    return this.cam.fit(HOME.wide, HOME.tall);
  }

  private readonly floor = (x: number, z: number): number => this.life?.floor(x, z) ?? -1;

  private frame(dt: number): void {
    const { life, land, show, cam } = this;
    if (!life || !land || !show) return;
    if (cam.w !== show.width || cam.h !== show.height) {
      const whole = cam.goal.far > this.homeFar() * 0.9;
      cam.w = show.width;
      cam.h = show.height;
      if (whole) cam.goal.far = this.homeFar();
    }
    const want = this.nightNow();
    this.dark += Math.max(-dt * 0.8, Math.min(dt * 0.8, want - this.dark));
    this.lights();
    // the music leads the dance
    if (this.partyAt >= 0) {
      const b = this.d.sfx.music.beats(PARTY_BPM);
      life.beat = b >= 0 ? b : ((show.clock - this.partyAt) * PARTY_BPM) / 60;
      this.partyLights(dt);
    }
    life.step(dt);
    if (this.game) this.game.frame(dt);
    else {
      this.arrivals(dt);
      this.bob(dt);
      // nobody stands before the toy one looks at
      const d = this.star?.d;
      land.sight = d ? [d.x, d.y, d.z, Math.min(1, land.sight[3] + dt * 2.5)] : [0, 0, 0, 0];
    }
    this.follow(dt);
    // nobody touches it: the island turns slowly by itself
    this.idle += dt;
    if (this.idle > 9 && !this.game && !this.star && !this.held && !this.fingers.size && !calm() && cam.rate > 2) cam.goal.yaw += dt * 0.055 * Math.min(1, (this.idle - 9) / 3);
    cam.step(dt);
    cam.lift += (this.up - cam.lift) * (1 - Math.exp(-dt * 5));
    this.keepOut();
    land.tall = show.stage.canvas.height;
    this.film(dt);
    land.beam += dt * 0.5;
    land.still = calm() ? 1 : 0;
    land.wind = calm() ? 0 : 1;
    if (show.clock > 0.5) stageDrew();
  }

  /** The lens: sharp is what one looks at. And the sun looks there too, for the shadows. */
  private film(dt: number): void {
    const { land, show, cam, game, star } = this;
    if (!land || !show) return;
    const { stage } = show;
    const level = filmLevel();
    stage.filmed = level > 0;
    land.shadowy = level > 0;
    if (!level) return;
    const lens = stage.glass();
    lens.level = level;
    const F = lens.focus;
    const near = star && !game;
    const f = game ? game.film : undefined;
    const want = near ? { zone: star.d.size * 1.3, blur: 1.9, wide: 14 } : f ?? { zone: 3 + 6 * Math.min(1, cam.far / this.homeFar()), blur: 1.35, wide: 9 };
    const k = 1 - Math.exp(-dt * 6);
    F.at += (cam.far - F.at) * Math.min(1, dt * 10);
    F.zone += ((want.zone ?? 3) - F.zone) * k;
    F.blur += ((want.blur ?? 1.2) - F.blur) * k;
    F.wide += ((want.wide ?? 10) - F.wide) * k;
    F.glow = want.glow ?? [0.22, 0.5];
    const reach = (f && 'reach' in f ? f.reach : undefined) ?? Math.max(4, Math.min(13.5, cam.far * 0.62));
    land.lookAt = [cam.x, cam.y, cam.z, reach];
  }

  /** The eye never goes into a hill or under the water. */
  private keepOut(): void {
    const c = this.cam;
    for (let i = 0; i < 10; i++) {
      const e = c.eye();
      if (e[1] > this.floor(e[0], e[2]) + 0.45) return;
      c.pitch += 0.03;
      c.goal.pitch = Math.max(c.goal.pitch, c.pitch);
    }
  }

  private shoot(): Camera {
    this.wear();
    const s = this.show?.stage;
    if (s) s.shift = [0, this.cam.lift];
    if (this.game) {
      this.game.dress();
      return this.game.look(this.cam.camera());
    }
    return this.cam.camera();
  }

  // ---- new toys ---------------------------------------------------------------------------

  /** Toys that have been freed since the last visit fall out of the sky, one after the other. */
  private arrivals(dt: number): void {
    const { life, land } = this;
    if (!life || !land || !this.coming.length) return;
    this.nextIn -= dt;
    if (this.nextIn > 0) return;
    const many = this.coming.length > 4;
    this.nextIn = many ? 0.13 : 0.9;
    const key = this.coming.shift() as string;
    const v = land.info?.village ?? [0, 0];
    const a = Math.random() * Math.PI * 2;
    const r = 1.2 + Math.random() * (many ? 4.6 : 0.8);
    let [x, z] = [v[0] + r * Math.sin(a), -v[1] + r * Math.cos(a)];
    for (let i = 0; i < 20 && life.kind(x, z) !== 1; i++) {
      const [b, q] = [Math.random() * Math.PI * 2, 1.2 + Math.random() * 5];
      [x, z] = [v[0] + q * Math.sin(b), -v[1] + q * Math.cos(b)];
    }
    const d = life.arrive(key, x, z);
    this.save.here.push(key);
    this.count();
    if (!this.coming.length) {
      this.d.store.save();
      emit({ type: 'isle', toys: this.save.here.length });
      if (!many) {
        window.setTimeout(() => {
          if (this.life !== life) return;
          this.hint(t('isle.new', { toy: t('pic.name.' + key) }));
          this.burst(d.x, d.y + 0.4, d.z, 46, 0.55);
          for (const o of life.all) if (o !== d && Math.hypot(o.x - d.x, o.z - d.z) < 3) life.jump(o, 0.25);
        }, 900);
      }
    }
  }

  private hear(what: 'land' | 'splash' | 'honk' | 'meet', d: Dweller): void {
    if (this.show && !this.d.sfx.box.performing && (d.px > 26 * (window.devicePixelRatio || 1) || this.star?.d === d || d.doing === 'fall')) this.d.sfx.isle(what, d.size);
  }

  // ---- the fingers ------------------------------------------------------------------------

  private listen(show: ToyShow): void {
    const c = show.stage.canvas;
    const at = (e: PointerEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      this.d.sfx.unlock();
      this.page?.querySelector('.is-list')?.remove();
      this.known();
      this.gamesOff();
      const [x, y] = at(e);
      const now = performance.now();
      if (this.game) {
        try {
          c.setPointerCapture(e.pointerId);
        } catch {
          /* the finger is gone already */
        }
        return this.game.down(e.pointerId, x, y);
      }
      this.fingers.set(e.pointerId, { id: e.pointerId, x, y, x0: x, y0: y, t0: now, at: now, vx: 0 });
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* the finger is gone already */
      }
      this.idle = 0;
      this.cam.spin = 0;
      this.cam.rate = Math.max(this.cam.rate, 7);
      if (this.fingers.size === 1) {
        this.moved = false;
        window.clearTimeout(this.holdTimer);
        const d = this.guest ? null : this.under(x, y);
        if (d && (d.part.role === 'walk' || d.part.role === 'beach' || d.part.role === 'stand' || d.part.role === 'perch')) this.holdTimer = window.setTimeout(() => this.take(d), HOLD_MS);
      } else {
        window.clearTimeout(this.holdTimer);
        this.moved = true;
        if (this.held) this.letGo();
        this.pinch = null;
      }
    };
    const move = (e: PointerEvent) => {
      if (this.game) return this.game.move(e.pointerId, ...at(e));
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      const [x, y] = at(e);
      const [dx, dy] = [x - f.x, y - f.y];
      const now = performance.now();
      if (!this.moved && Math.hypot(x - f.x0, y - f.y0) > TAP_PX) {
        this.moved = true;
        window.clearTimeout(this.holdTimer);
      }
      f.vx = f.vx * 0.6 + (dx / Math.max(4, now - f.at)) * 0.4;
      f.at = now;
      f.x = x;
      f.y = y;
      this.idle = 0;
      if (this.held) return this.carry(x, y);
      if (!this.moved) return;
      if (this.fingers.size === 1) this.drag(dx, dy, f);
      else this.two();
    };
    const up = (e: PointerEvent, ok: boolean) => {
      if (this.game) return this.game.up(e.pointerId, ...at(e), ok);
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      this.fingers.delete(e.pointerId);
      this.pinch = null;
      window.clearTimeout(this.holdTimer);
      if (this.held) return this.letGo();
      if (!this.fingers.size && this.moved && performance.now() - f.at < 60 && !this.near()) this.cam.spin = Math.max(-5, Math.min(5, -f.vx * 1000 * this.perPixel()));
      if (ok && !this.moved && performance.now() - f.t0 < HOLD_MS) this.tap(f.x, f.y);
    };
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', (e) => up(e, true));
    c.addEventListener('pointercancel', (e) => up(e, false));
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.game) return;
      this.idle = 0;
      this.zoom(Math.exp(e.deltaY * 0.0012));
    }, { passive: false });
    // the canvas belongs to the whole game: whoever leaves takes his hands off it
    const off = () => {
      c.removeEventListener('pointerdown', down);
      c.removeEventListener('pointermove', move);
    };
    const was = show.dispose.bind(show);
    show.dispose = () => {
      off();
      was();
    };
  }

  /** Near enough to walk about; from far away the finger turns the island. */
  private near(): boolean {
    return this.cam.goal.far < this.homeFar() * 0.55;
  }

  /** Radians for one pixel of a swipe. */
  private perPixel(): number {
    return 3.6 / Math.max(320, Math.min(this.cam.w, 700));
  }

  private drag(dx: number, dy: number, f: Finger): void {
    const g = this.cam.goal;
    if (this.near() && !this.star) {
      // the ground stays under the finger
      const a = this.cam.ground(f.x - dx, f.y - dy, this.floor);
      const b = this.cam.ground(f.x, f.y, this.floor);
      if (a && b) {
        const [mx, mz] = [a[0] - b[0], a[2] - b[2]];
        const l = Math.hypot(mx, mz);
        const k = l > 2.5 ? 2.5 / l : 1;
        this.walkTo(g.x + mx * k, g.z + mz * k);
        this.cam.x += mx * k;
        this.cam.z += mz * k;
        return;
      }
    }
    g.yaw -= dx * this.perPixel();
    g.pitch = Math.max(6 * RAD, Math.min(82 * RAD, g.pitch + dy * 0.0052));
    if (this.star) this.star.side = 9;
  }

  private walkTo(x: number, z: number): void {
    const g = this.cam.goal;
    const r = Math.hypot(x, z);
    const k = r > ROAM ? ROAM / r : 1;
    g.x = x * k;
    g.z = z * k;
    g.y = Math.max(-1, this.floor(g.x, g.z)) + 0.25;
  }

  private two(): void {
    const [a, b] = [...this.fingers.values()];
    if (!a || !b) return;
    const now = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const p = this.pinch;
    this.pinch = now;
    if (!p) return;
    this.zoom(p.d / Math.max(20, now.d));
    const g = this.cam.goal;
    let turn = now.a - p.a;
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    g.yaw += turn;
    g.pitch = Math.max(6 * RAD, Math.min(82 * RAD, g.pitch + (now.y - p.y) * 0.004));
    g.yaw -= (now.x - p.x) * this.perPixel() * 0.6;
  }

  private zoom(k: number): void {
    const g = this.cam.goal;
    const home = this.homeFar();
    const was = g.far;
    g.far = Math.max(NEAREST, Math.min(home * 1.25, g.far * k));
    if (this.star) {
      if (g.far > home * 0.6) this.release(false);
      return;
    }
    if (g.far > home * 0.8) {
      // out again: the island comes back to the middle
      const m = Math.min(1, (g.far - was) / (home * 0.2));
      if (m > 0) {
        g.x += (0 - g.x) * m;
        g.y += (0.1 - g.y) * m;
        g.z += (0.4 - g.z) * m;
      }
    }
  }

  /** The toy under a finger. */
  private under(x: number, y: number): Dweller | null {
    let best: Dweller | null = null;
    let near = 1;
    for (const d of this.life?.all ?? []) {
      if (!d.px) continue;
      const [sx, sy, w, px] = this.cam.spot(d.x, d.y, d.z);
      if (w < 0.3) continue;
      const r = Math.max(20, d.size * px * 0.95);
      const q = Math.hypot(sx - x, sy - y) / r + w * 0.004;
      if (q < near) {
        near = q;
        best = d;
      }
    }
    if (!best) return null;
    // a hill before it?
    const g = this.cam.ground(x, y, this.floor);
    const e = this.cam.eye();
    if (g && best.part.role !== 'air' && Math.hypot(g[0] - e[0], g[1] - e[1], g[2] - e[2]) < Math.hypot(best.x - e[0], best.y - e[1], best.z - e[2]) - 2.2) return null;
    return best;
  }

  private tap(x: number, y: number): void {
    const now = performance.now();
    const twice = now - this.lastTap < 320;
    this.lastTap = now;
    const d = this.under(x, y);
    const s = this.star;
    if (d) {
      this.d.native.haptic('tap');
      if (s && s.d === d) {
        // once more on the same toy: it giggles and hops
        if (s.toy) {
          const [sx, sy, , px] = this.cam.spot(d.x, d.y, d.z);
          s.toy.life.poke((x - sx) / (px * d.size), (sy - y) / (px * d.size));
        } else this.life?.jump(d, 0.3);
        this.d.sfx.isle('giggle', d.size, d.key);
        return;
      }
      return this.visit(d.key);
    }
    const g = this.cam.ground(x, y, this.floor);
    if (!g || !this.life) return;
    if (this.raft && !s && Math.hypot(g[0] - RAFT_AT.x, g[2] - RAFT_AT.z) < 3.6) {
      this.d.native.haptic('tap');
      this.d.sfx.click();
      return void this.play('raft');
    }
    if (twice && !this.near()) {
      this.walkTo(g[0], g[2]);
      this.cam.goal.far = Math.min(this.cam.goal.far, 11);
      return;
    }
    if (s) return this.release();
    // the walkers near by come and see
    if (this.near()) {
      const n = this.life.call(g[0], g[2]);
      if (n) this.d.sfx.isle('meet', 0.4);
    }
  }

  // ---- one toy ------------------------------------------------------------------------------

  /** Flies to a toy; it wakes up and looks at the player. */
  visit(key: string): void {
    const d = this.life?.of(key);
    const show = this.show;
    if (!d || !show) return;
    this.page?.querySelector('.is-list')?.remove();
    this.dropStar();
    if (this.partyAt >= 0) this.party(false);
    const star = { d, toy: null as ShownToy | null, data: null as ToyData | null, bare: 0, side: 0, off: 0.62 };
    this.star = star;
    this.life?.wake(d);
    const e = this.cam.eye();
    if (d.part.role === 'walk' || d.part.role === 'beach' || d.part.role === 'stand' || d.part.role === 'perch') this.life?.attend(d, e[0], e[2]);
    this.cam.goal.far = Math.max(NEAREST, d.size * (d.part.role === 'sea' ? 8.5 : d.size > 0.9 ? 7 : 6.2));
    this.cam.goal.pitch = (d.part.role === 'air' ? 4 : 13) * RAD;
    if (d.part.role === 'road' || d.part.role === 'rails') {
      this.cam.goal.far = d.size * 8;
      this.cam.goal.pitch = 24 * RAD;
    }
    this.cam.turnTo(this.sight(d, this.cam.goal.far));
    this.cam.rate = 4.2;
    window.setTimeout(() => this.star === star && (this.cam.rate = 7), 1200);
    this.card();
    this.page?.classList.add('star');
    this.d.sfx.isle('meet', d.size, d.key);
    if (d.up < 0.05) this.life?.jump(d, 0.22);
    void fetchToyData(key).then((data) => {
      if (this.star !== star || !data || !this.show) return;
      star.data = data;
    });
  }

  /** The side from which one sees a toy best: nothing stands between, and the way there is short. */
  private sight(d: Dweller, far: number): number {
    const now = this.cam.yaw;
    let best = now;
    let least = 1e9;
    for (let i = 0; i < 24; i++) {
      const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 15 * RAD;
      const bad = Math.abs(k) * 0.55 + this.between(d, now + k, far, 13 * RAD);
      if (bad < least) [least, best] = [bad, now + k];
    }
    return best;
  }

  /** The same for a toy on its way: from which of its sides (radians from its nose). */
  private beside(d: Dweller, far: number, now: number): number {
    let best = now;
    let least = 1e9;
    for (const o of [0.62, -0.62, 0.95, -0.95, 0.35, -0.35, 1.3, -1.3]) {
      const bad = Math.abs(o - now) * 0.7 + Math.abs(Math.abs(o) - 0.62) * 0.4 + this.between(d, d.yaw + o, far, this.cam.goal.pitch) * 0.8;
      if (bad < least) [least, best] = [bad, o];
    }
    return best;
  }

  /** How much stands between a toy and an eye in this direction. */
  private between(d: Dweller, yaw: number, far: number, pitch: number): number {
    const life = this.life;
    if (!life) return 0;
    {
      const [sx, sz] = [Math.sin(yaw), Math.cos(yaw)];
      let bad = 0;
      for (const o of life.all) {
        if (o === d || o.up > 1.4) continue;
        const [x, z] = [o.x - d.x, o.z - d.z];
        const ahead = x * sx + z * sz;
        const side = Math.abs(x * sz - z * sx);
        if (ahead > -0.1 && ahead < far + 0.4 && side < o.size * 0.9 + d.size * 0.75) bad += 1.6 * (1 - side / (o.size * 0.9 + d.size * 0.75)) + 0.5;
      }
      for (let s = d.size * 1.1; s < far + 0.5; s += 0.14) {
        const [x, z] = [d.x + sx * s, d.z + sz * s];
        if (life.kind(x, z) === 5) bad += 0.55;
        const line = d.y + Math.tan(pitch) * s;
        if (life.floor(x, z) > line - d.size * 0.6) bad += 0.7;
      }
      return bad;
    }
  }

  /** The living toy takes the place of its light copy, once the camera is near. */
  private wear(): void {
    const s = this.star;
    const show = this.show;
    if (!s || !show) return;
    const d = s.d;
    if (!s.toy && s.data && d.px > 60) {
      s.toy = show.add(s.data, { x: d.x, z: d.z, y: d.y - d.size, scale: d.size, bare: true, most: skinFor(true) });
      s.toy.life.step(0.02);
      d.on = 0;
    }
    const y = s.toy;
    if (!y) return;
    y.x = d.x;
    y.z = d.z;
    y.y = d.y - d.size;
    y.scale = d.size;
    const p = y.pose; // written afresh by its own life before every picture
    p.yaw += d.yaw;
    p.squash *= d.squash;
    p.lean += d.roll;
  }

  private follow(dt: number): void {
    const s = this.star;
    if (!s) return;
    const { d } = s;
    const g = this.cam.goal;
    const high = d.y + d.size * 0.02;
    g.x = d.x;
    g.y = high;
    g.z = d.z;
    if (d.part.role === 'walk' || d.part.role === 'beach' || d.part.role === 'stand' || d.part.role === 'perch') {
      const e = this.cam.eye();
      this.life?.attend(d, e[0], e[2]);
    } else {
      // it goes on its way: the camera comes along, a little to its side
      const k = 1 - Math.exp(-dt * 9);
      this.cam.x += (d.x - this.cam.x) * k;
      this.cam.y += (high - this.cam.y) * k;
      this.cam.z += (d.z - this.cam.z) * k;
      s.side -= dt;
      if (s.side <= 0) {
        s.side = 0.6;
        s.off = this.beside(d, g.far, s.off);
      }
      if (s.side < 1) this.cam.turnTo(d.yaw + s.off);
    }
    const y = s.toy;
    if (y) {
      const e = this.cam.eye();
      const turned = Math.atan2(e[0] - d.x, e[2] - d.z) - d.yaw;
      y.life.look(Math.sin(turned) * 0.7, 0.15, 0.4);
      y.life.sing(this.singing > 0 || !this.d.sfx.box.performing ? this.d.sfx.box.mouth() : 0, this.d.sfx.box.lips()[1]);
    }
    if (this.singing > 0) {
      this.singing -= dt;
      if (!this.d.sfx.box.performing && this.singing < this.quiet) this.singing = 0;
    }
  }

  private sing(): void {
    const s = this.star;
    if (!s || !this.life) return;
    const tune = tuneOfPicture(s.d.key);
    this.d.sfx.box.perform(tune, throatOf(s.d.key));
    this.singing = 40;
    this.quiet = 38;
    // whoever is near listens and hops along
    const beat = 60 / tune.tempo;
    const near = this.life.all.filter((o) => o !== s.d && Math.hypot(o.x - s.d.x, o.z - s.d.z) < 3.4 && (o.part.role === 'walk' || o.part.role === 'beach'));
    near.forEach((o, i) => {
      this.life?.lookAt(o, s.d.x, s.d.z, 12);
      for (let k = 0; k < 6; k++) window.setTimeout(() => this.star === s && this.life?.jump(o, 0.12), (0.4 + (k * 2 + (i % 2)) * beat) * 1000);
    });
  }

  private dropStar(): void {
    const s = this.star;
    this.star = null;
    this.singing = 0;
    this.d.sfx.box.hush();
    if (!s) return;
    s.d.on = 1;
    s.d.left = 1.5;
    if (s.toy && this.show) {
      const i = this.show.toys.indexOf(s.toy);
      if (i >= 0) this.show.toys.splice(i, 1);
      this.show.stage.free(s.toy.mesh);
    }
    this.page?.classList.remove('star');
  }

  /** Away from the toy again. */
  private release(out = true): void {
    const s = this.star;
    this.dropStar();
    if (!s || !out) return;
    const g = this.cam.goal;
    if (Math.hypot(s.d.x, s.d.z) > ROAM || s.d.part.role === 'air') {
      Object.assign(g, { x: 0, y: 0.1, z: 0.4, far: this.homeFar(), pitch: HOME.pitch });
    } else {
      this.walkTo(s.d.x, s.d.z);
      g.far = Math.min(13, this.homeFar());
      g.pitch = 30 * RAD;
    }
    this.cam.rate = 3.4;
    window.setTimeout(() => (this.cam.rate = 7), 1100);
  }

  // ---- carry a toy somewhere else -----------------------------------------------------------

  private take(d: Dweller): void {
    if (!this.life || !this.fingers.size) return;
    this.dropStar();
    this.held = { d, back: [d.x, d.z], ok: true };
    this.d.native.haptic('bump');
    this.d.sfx.isle('take', d.size);
    this.life.hold(d, d.x, d.z);
    this.page?.classList.add('carry');
    const f = [...this.fingers.values()][0];
    if (f) this.carry(f.x, f.y);
  }

  private carry(x: number, y: number): void {
    const h = this.held;
    if (!h || !this.life) return;
    // the toy is seen above the finger
    const g = this.cam.ground(x, y - 46, this.floor);
    if (!g) return;
    this.life.hold(h.d, g[0], g[2]);
    h.ok = this.life.fits(h.d, g[0], g[2]);
    h.d.mark = h.ok ? 1 : 2;
    // at the edge of the picture the camera comes along
    const edge = 46;
    const g2 = this.cam.goal;
    if (x < edge) g2.yaw -= 0.03;
    if (x > this.cam.w - edge) g2.yaw += 0.03;
  }

  private letGo(): void {
    const h = this.held;
    this.held = null;
    this.page?.classList.remove('carry');
    if (!h || !this.life) return;
    h.d.mark = 0;
    if (this.life.put(h.d, h.back)) {
      this.save.at[h.d.key] = [Math.round(h.d.x * 5) / 5, Math.round(h.d.z * 5) / 5];
      this.d.store.save();
    } else this.hint(t('isle.nohere'), 2200);
  }

  // ---- party --------------------------------------------------------------------------------

  private party(on: boolean): void {
    const { life, show } = this;
    if (!life || !show || on === this.partyAt >= 0) return;
    this.dropStar();
    this.page?.classList.toggle('dance', on);
    const label = this.page?.querySelector('.party span');
    if (label) label.textContent = t(on ? 'isle.enough' : 'isle.party');
    if (!on) {
      this.partyAt = -1;
      life.dance(false);
      this.d.sfx.music.stop(1.2);
      this.d.sfx.world(this.winter ? 'winter' : 'lagoon');
      Object.assign(this.cam.goal, { far: this.homeFar(), x: 0, y: 0.1, z: 0.4, pitch: HOME.pitch });
      return;
    }
    this.partyAt = show.clock;
    if (!this.guest) {
      this.save.parties++;
      this.d.store.save();
    }
    emit({ type: 'isle', party: true });
    this.d.sfx.worldOff();
    this.d.sfx.music.play({ 'prairie-theme': 0.95 }, 0.3);
    life.beat = 0;
    life.dance(true);
    const v = this.land?.info?.village ?? [0, 0];
    Object.assign(this.cam.goal, { x: v[0], y: -0.7, z: -v[1], far: Math.max(11.5, this.cam.fit(5.6, 4.6)), pitch: 27 * RAD });
    this.cam.rate = 2.2;
    window.setTimeout(() => (this.cam.rate = 7), 1800);
    this.bang = 1.2;
  }

  /** Confetti by day, fireworks by night, always on a beat; the camera goes round. */
  private partyLights(dt: number): void {
    const life = this.life;
    if (!life) return;
    if (!this.fingers.size && !calm()) this.cam.goal.yaw += dt * 0.13;
    this.bang -= dt;
    if (this.bang > 0 || calm()) return;
    const v = this.land?.info?.village ?? [0, 0];
    const night = this.dark > 0.5;
    this.bang = (60 / PARTY_BPM) * (night ? 3 : 4);
    const a = Math.random() * Math.PI * 2;
    if (night) {
      const r = 1.5 + Math.random() * 4;
      this.burst(v[0] + r * Math.sin(a), 3.4 + Math.random() * 1.6, -v[1] + r * Math.cos(a), 110, 1, COLORS[Math.floor(Math.random() * COLORS.length)]);
      this.d.sfx.isle('bang', 0.4 + Math.random() * 0.4);
    } else this.burst(v[0] + 2 * Math.sin(a), -0.3, -v[1] + 2 * Math.cos(a), 60, 0.75);
  }

  /** Pieces that fly apart: `one` colour: a firework (a ball); without: confetti (upwards). */
  private burst(x: number, y: number, z: number, n: number, power: number, one = ''): void {
    const show = this.show;
    if (!show || calm()) return;
    const c0 = one ? lin(one) : null;
    const list = one ? this.sparks : this.bits;
    for (let i = 0; i < n; i++) {
      const u = 1 - (2 * (i + 0.5)) / n; // even on a ball
      const a = i * 2.39996 + Math.random() * 0.3;
      const s = Math.sqrt(1 - u * u);
      const v = (one ? 3.4 + 0.35 * Math.random() : 2.2 + 2.4 * Math.random()) * power;
      const dir = one ? [s * Math.cos(a), u, s * Math.sin(a)] : [s * Math.cos(a) * 0.6, 0.75 + 0.5 * Math.abs(u), s * Math.sin(a) * 0.6];
      const c = c0 ?? lin(COLORS[i % COLORS.length]);
      list.push(x, y, z, show.clock, dir[0] * v, dir[1] * v, dir[2] * v, one ? 0.17 : 0.05, c[0], c[1], c[2], Math.random());
    }
    const most = 12 * 720;
    if (list.length > most) list.splice(0, list.length - most);
    if (one) this.land?.throwSparks(new Float32Array(list));
    else show.stage.throwBits(new Float32Array(list));
  }

  // ---- picture and link -----------------------------------------------------------------------

  /** A postcard of what one sees right now. */
  private photo(): void {
    const { show, page } = this;
    if (!show || !page) return;
    page.classList.remove('flash');
    void page.offsetWidth;
    page.classList.add('flash');
    this.d.sfx.isle('photo', 1);
    // the canvas keeps no picture: it is drawn once more and read in the same breath
    show.step(0);
    const from = show.stage.canvas;
    const W = 1080;
    const H = 1350;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    if (!g) return;
    g.fillStyle = '#FFFBF1';
    g.fillRect(0, 0, W, H);
    const m = 46;
    const [w, h] = [W - 2 * m, H - 2 * m - 104];
    const k = Math.max(w / from.width, h / from.height);
    g.save();
    g.beginPath();
    if (g.roundRect) g.roundRect(m, m, w, h, 34);
    else g.rect(m, m, w, h);
    g.clip();
    g.drawImage(from, m + (w - from.width * k) / 2, m + (h - from.height * k) * 0.56, from.width * k, from.height * k);
    g.restore();
    g.fillStyle = '#3A3260';
    g.textBaseline = 'middle';
    g.font = '800 46px Baloo2, "Baloo 2", system-ui, sans-serif';
    g.fillText(this.guest?.from ? t('isle.of', { name: this.guest.from }) : t('isle.name'), m + 12, H - m - 44, W * 0.62);
    g.textAlign = 'right';
    g.font = '800 40px Baloo2, "Baloo 2", system-ui, sans-serif';
    g.fillStyle = '#6A57E6';
    g.fillText('Fletch', W - m - 12, H - m - 44);
    window.setTimeout(() => this.d.native.shareImage(c.toDataURL('image/jpeg', 0.92), t('isle.photo.text')), 260);
  }

  /** The link to this island. */
  private send(): void {
    const life = this.life;
    if (!life) return;
    const code = encodeIsle({ keys: life.all.map((d) => d.key), at: this.save.at, from: this.d.store.data.duel.name ?? '' });
    this.d.native.share(`${t('isle.text', { n: life.all.length })} ${isleLink(code, language())}`);
  }
}
