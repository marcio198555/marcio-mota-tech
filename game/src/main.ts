import { decode, shopInUrl, sound } from './workshop';
// Game controller: connects the board rules, the canvas, the screens, the
// sounds and the ad bridge.

import { PURE_DIRS, PURE_WORLD } from './pure-look';
import { worldOfEgg } from './egg-way';
import { FROM_ALL } from './home-ui';
import { tourTick } from './goals';
import { PURE_TUNE } from './pure-tune';
import { flatten } from './deep';
import { Mode3 } from './mode3';
import { DUEL_FROM, DuelMode, heroOf, ownToys } from './mode-duel'; // 5.0
import { raceInUrl } from './duel'; // 5.0
import { decodeIsle, isleInUrl } from './isle-code'; // 5.0
import { IslandMode } from './mode-island'; // 5.0
import { KartMode } from './mode-kart'; // 5.0
import { FanMode } from './mode-fans'; // 5.0
import { RULES, aboutRules, aboutSized, askStep, setStep, stepOf, toStep } from './difficulty'; // 5.0
import type { Step } from './difficulty';
import { LongMode } from './mode-long';
import type { LongRun } from './mode-long';
import { paintMini } from './mini'; // 5.0
import type { FanPage, FanRun } from './mode-fans';
import { chooseStyle } from './style-ui';
import { dropAfter, keepAfter, readAfter } from './after'; // 3.0.2
import type { After } from './after';
import { trail } from './trail'; // 3.0.2
import { Curtain, allWell, broken, health } from './back'; // 3.0.1
import { Board } from './board';
import { dayIndex } from './levels';
import { FIRST_MONTH, MONTH_GIFT, claimMonths, monthFull, monthKey, monthOf, wonDay } from './year';
import { dailyLevel, journeyLevel, weekOfDay } from './long';
import { spread } from './kinds';
import { BoardView, PURE_BOARD, THEMES, dressed } from './view';
import type { Theme } from './view'; // 5.0
import { newlyUnlocked, totalStars, usablePalette } from './palettes';
import { sign, signStyle } from './signs'; // 5.0
import { COURSES, GARAGE } from './kart-save'; // 5.0: what's new counts them
import { ITEMS } from './kart';
import { dressAll } from './dress'; // 5.0
import { HomeToy } from './home-toy'; // 5.0
import { toyDemo } from './toy-demo'; // 3.0
import { islandDemo } from './island-demo'; // 5.0
import { carDemo } from './car-demo'; // 5.0
import { courseDemo } from './course-demo'; // 5.0
import { shotDemo } from './shot-demo'; // 5.0
import { landDemo } from './land-demo'; // 4.0
import { SITE } from './web';
import { BRIDGE, kitBefore, kitStart } from './portal';
import { allowAnyChip, noToys } from './toy-show'; // 3.0
import { TROPHIES, earned, worth } from './trophies';
import type { Trophy } from './trophies';
import { Store, mergeSave } from './store';
import type { BoardRun, Save, Settings } from './store';
import { Sfx } from './audio';
import { Native } from './native';
import { STUFFS } from './stuffs'; // 5.0
import { news as newSet, setTheme, worn as wornSet, SETS } from './sets';
import { closeShow, openShow } from './show';
import { clearing } from './fans';
import type { SetLook } from './sets'; // 5.0: collections
import { ARRIVE_MS, UI, fitWords } from './ui';
import { ClayArrows } from './gl'; // 2.1
import type { ModalAction } from './ui';
import { ICON } from './icons';
import { emit, on } from './events';
import { lowMemory } from './kept';
import { lite, onLite } from './lite'; // 2.1; 5.0: lite
import { calm, setCalm } from './motion';
import { detectLanguage, language, setLanguage, stop, t } from './i18n';
import './locales';
import type { Arrow, Level } from './types';
import { howToHtml, specialArt } from './howto-ui'; // 5.0
import { trophiesHtml } from './trophies-ui'; // 5.0
import type { RemoveResult } from './board'; // 2.0 PLAY
import { restDeep } from './deep'; // 3.0.1
import { Fx } from './fx';
import { FILM_S, hasFilm, playFilm, readyFilm, type Showing } from './film'; // 3.0
import { watchStart } from './chip';
import { calmScenery, landed, sceneryFace, sceneryUrl, showScenery } from './scenery'; // 2.1 // 2.0: journey
import { lightMenus } from './land-look'; // 5.0
import { DAILY_THEME, PARTY_THEME, WINTER_THEME, firstLevel, themeOf, worldById, worldOf } from './worlds'; // 2.0: journey
import { claim, ensureDay, track } from './missions'; // 2.0: journey
import { worldName, missionsPanelHtml } from './journey-ui'; // 2.0: journey
import { dailyShareText, fanShareText } from './share'; // 2.0: journey
import { winterEvent } from './season'; // 2.0: journey
// 2.0.1 PROGRESS
import { Progress } from './progress';
import type { BoardKind, FriendCode } from './challenge';
import { FIRST_TRANSFER, LAST_TRANSFER, STORE_URL, kartInUrl } from './links'; // 2.1
import { MAX_PICTURE_ID, parseCode } from './challenge'; // 2.1
import { rushShareText } from './share'; // 2.1
import { Web, addressCode, cleanAddress, keepLanguage } from './web'; // 2.1
import { PictureMode } from './picture-mode'; // 2.1
import { CardMode } from './cards-ui'; // 3.0
import { cardInUrl } from './cards'; // 3.0
import { PICTURE_THEME, makePicture, picture } from './pictures'; // 2.1
import { streakInfo } from './streak';
import { partyDay, winterDay, winterWins } from './season';
import { arrange, joinIn, scoreOfLevel, tuneOfDay, tuneOfPicture, tuneOfWorld } from './tunes'; // 3.0: every board plays a tune
import type { Score, Tune } from './tunes'; // 3.0
import { tuneLine, tuneTitle } from './tune-ui'; // 3.0
import { ageAsks, ageGroup, ageOpen, askAge, askGrown, closeAge, groupOf, small } from './age'; // 5.0
import { forget } from './online';
import { interrupted, mayInterrupt, HEART, STARS_MS, STRIP_MS, adDue, adsMayWake, brandNew, comesNext, mayAsk, pointsAt, wonAll } from './flow'; // 3.0: from one board to the next
import { Strip, WinStars } from './flow-ui'; // 3.0
import type { StripAction } from './flow-ui'; // 3.0
import { painted } from './album'; // 3.0
import { ICON_PICTURE } from './picture-mode'; // 3.0
import { setWinterOpen } from './palettes';
import { mendGaps } from './old-web'; // 3.0
import { Music, moodOf } from './music'; // 2.0.1 DYNAMIC:
import { WorldMusic } from './worldmusic'; // 5.0
import { newRush, rushCleared, rushExit, rushLevel, rushMistake, rushMult, rushTick, RUSH_CHAIN_MS, RUSH_LOW_MS, RUSH_UNLOCK } from './rush'; // 2.0.1 DYNAMIC:
import type { RushState } from './rush'; // 2.0.1 DYNAMIC:
import { RUSH_THEME, rushBonus, rushCount, rushHit, rushHud, rushHudOff, rushResultHtml } from './rush-ui'; // 2.0.1 DYNAMIC:

declare const __PRIVACY_URL__: string;

/** Where "Send feedback" writes to (the developer's public contact address). */
const FEEDBACK_EMAIL = 'marcio.m1985@gmail.com';

const HEARTS = 3; // (Blitz; every other board takes its hearts from its difficulty, difficulty.ts)
/** 4.0.1 (last round): the result card of a board that is won comes within this time, or the buttons work as ever. */
const CARD_MS = 12000;
/** 4.0.1: kept so that the pictures of the style page stay in memory until the page shows them. */
const STYLE_PICS: HTMLImageElement[] = [];
const HINTS_PER_VIDEO = 2;
/** 5.0: the pages of the challenges, by number (for the note that brings the player back after an ad). */
const FAN_PAGES: readonly FanPage[] = ['hub', 'free', 'gold', 'clean', 'tower', 'sets', 'shop', 'wind', 'thread'];
/** Portals: the button of a video says that it is an ad; from this many wins on, the site may show one between two boards. */
const AD = BRIDGE ? 'AD · ' : '';
const KIT_AFTER_WINS = 3;
const MAX_STOCK = 9;
/** 2.1: moves shown to a newcomer on the very first board (3.0: the heart; a friend's board; it may be any). */
const COACHED = 3;
/** 3.0: a picture that comes by itself shows its grey shape for this long before the arrows drop onto it. */
const SHAPE_MS = 260;
/** 2.1: messages about how the game was opened stay longer: the player is still discovering the screen. */
const TOAST_START_MS = 3600;
/** Test hooks are active only with ?debug in the address. */
const DEBUG = new URLSearchParams(location.search).has('debug');
/** The tests see the same light at any time of the day, unless they ask for the clock. */
const CLOCK = new URLSearchParams(location.search).has('clock');
/** 4.0: the tests start without the page of the choice (style and view), unless they ask for it. */
const CHOOSE = new URLSearchParams(location.search).has('choose');
/** 5.0: « what's new » is shown in a test too (&news). */
const NEWS = new URLSearchParams(location.search).has('news');
/** 4.0.1: the 3D is shown to a new player once he has won this level (three levels: about a minute and a half of play). */
const OFFER_3D_AFTER = 5; // 4.0.2: (was 3) the style is chosen after the heart, between levels 2 and 3: three more levels in it first
// 3.0: films and tests draw the toys without a graphics chip; toys=off: the finale of 2.1, as on a phone without WebGL 2
if (DEBUG && location.search.includes('toys=off')) noToys();
else if (DEBUG && !location.search.includes('live')) allowAnyChip(location.search.includes('nolite'));

interface Play {
  /** 2.1: the free refill of the hearts of this picture was used. */
  helped?: boolean;
  /** Portals: an ad has already given the hearts (or the moves) back: once for each try. */
  saved?: boolean;
  kind: BoardKind;
  n: number;
  day: number;
  level: Level;
  board: Board;
  hearts: number;
  mistakes: number;
  combo: number;
  lastOk: number;
  start: number;
  freeHint: boolean;
  total: number;
  /** 3.0: the arrows that are gone, in order, and the name of this board among those that are kept ('': it is not kept). */
  gone: number[];
  key: string;
  done: boolean;
  won: boolean;
  over: boolean;
  guide: boolean;
  /** Today's daily challenge (counts for the streak), not one from the archive. */
  live: boolean;
  /** 2.0 PLAY: the "padlock" tip was shown on this board. */
  lockTip?: boolean;
  /** 4.0: how hard this board is (0 to 3; 1 is the usual board, the same for everyone). */
  hard?: number;
  /** 2.0.1 PROGRESS: friend challenge on this board; `trial`: a level not reached yet, nothing is saved. */
  friend?: FriendCode | null;
  trial?: boolean;
  /** 2.1: first board of someone who came through a friend's link; the next `coach` moves are shown. */
  newcomer?: boolean;
  coach?: number;
  /** 4.0.1 (second round): the very first board of a new player (the heart): it has the name of the game and stands in the meadow. */
  firstEver?: boolean;
  /** 4.0.1 (last round): this board is won and its result card is on its way, since this moment (0: no; see winning()). */
  card?: number;
  /** 2.0.1: a Blitz run (the board changes after each clear, the clock replaces the hearts). */
  rush?: RushState;
  /** 5.0: how hard it is played, and the hearts it has when full. */
  step?: Step;
  most?: number;
  /** 5.0: a board of the master journey, of the week or of the endless road (mode-long.ts). */
  long?: LongRun;
  /** 5.0: free play, the arrow of gold, one heart, the tower (mode-fans.ts). */
  fan?: FanRun;
  /** 3.17: one step back a board on Easy and Medium: how often it was used here, and what the last move took away. */
  backs?: number;
  out?: { ids: number[]; bombs: Int16Array };
  /** 3.0: the tune its arrows play, note after note (null: Melodies are off; none in Blitz). */
  tune?: Score | null;
  /** 3.0: the pause button was pressed at this moment: its clock stands still. */
  held?: number;
}

/** 3.0: the level that was just finished: its result waits in the top bar of the next board. */
interface Result {
  /** 4.0: the board was the usual one (medium), the same for everyone: only then a friend can be challenged on it. */
  usual?: boolean;
  n: number;
  stars: number;
  secs: number;
  /** A small prize, and things to look at: a picture that is open, new colours. */
  gain: string;
  picture: number;
  palette: string;
  /** 5.0: enough to show how it was solved (film). */
  solved: Solved;
}

/** 5.0: a board that was solved, and how. */
interface Solved {
  level: Level;
  order: readonly number[];
  theme: Theme;
  mono: boolean;
}

class Game {
  private readonly sfx = new Sfx();
  private readonly music = new WorldMusic(this.sfx); // 2.0.1 DYNAMIC: (5.0: a piece for every world)
  /** 4.0: the game in 3D, and the page where the player chooses his style and view. */
  private mode3!: Mode3;
  private duel!: DuelMode; // 5.0
  private homeToy!: HomeToy; // 5.0
  private isle!: IslandMode; // 5.0
  private kart!: KartMode; // 5.0
  private fans!: FanMode; // 5.0
  private long!: LongMode; // 5.0: master journey, week, endless road
  /** 5.0: the colours of the arrows, as the board has them. */
  private inks: { theme: Theme; mono: boolean } = { theme: THEMES.dark, mono: false };
  private chooser: { close(): void } | null = null;
  /** 4.0.1: the start is over. */
  private started = false;
  /** 4.0.1 (second round): the egg or ball on the screen is a try-out (the invitation after the third level). */
  private trial3d = false;
  private nudge3d = false;
  /** 4.0.1: the page of the choice was opened from the home screen (with the difficulty, and « back » closes it). */
  private panel = false;
  // 2.0.1 DYNAMIC: Blitz clock
  private rushTimer = 0;
  private rushCountTimer = 0;
  private rushRunning = false;
  private rushLast = 0;
  private rushSec = 0;
  private readonly appRoot: HTMLElement;
  private readonly native = new Native();
  private readonly store = new Store(
    this.native.bridge ? { load: () => this.native.loadState(), save: (j) => this.native.saveState(j) } : null,
  );
  private readonly ui: UI;
  private readonly view: BoardView;
  private readonly curtain: Curtain; // 3.0.1
  private play: Play | null = null;
  /** 3.0: headphones are plugged in or connected (the app tells). */
  private phones = false;
  /** 3.0: the film of a new world that is running. */
  private film: Showing | null = null;
  // 2.0: journey
  private backdropFx!: Fx;
  private focusT = 0; // 4.0.2
  private snowFx!: Fx;
  private fxKey = '';
  /** 2.1: a picture was just finished: the next change of board comes without an ad. */
  private afterPicture = false;
  /** Tests can force the winter event on or off (?debug only). */
  winterForce: boolean | null = null;
  // 2.0.1 PROGRESS
  private readonly progress: Progress;
  /** Friend challenge waiting for its board (kept while that board is restarted). */
  private friend: FriendCode | null = null;
  /** 2.1: hidden pictures: win, album, home demo. */
  private readonly pics: PictureMode;
  /** 3.0: musical cards: the friend's side and the sender's. */
  private readonly cards: CardMode;
  /** 3.0: the notes of the tune under the progress bar. */
  /** 3.0: the result of the last level in the top bar, and its stars before that. */
  private readonly strip: Strip;
  private readonly winStars: WinStars;
  private last: Result | null = null;
  /** 3.0: the tune whose title was shown last. */
  private toldTune = '';

  constructor(root: HTMLElement) {
    this.appRoot = root; // 2.0.1 DYNAMIC:
    this.ui = new UI(root, {
      sound: (what, stars = 0) => {
        // 5.0: a dialog in glass, its buttons, its stars
        if (what === 'tap') this.sfx.click();
        else this.sfx.sheet(what === 'open');
        for (let i = 0; i < stars && !calm(); i++) window.setTimeout(() => this.ui.modalOpen && this.sfx.star(i), 230 + 110 * i);
      },
      play: () => this.click(() => this.startJourney()), // 4.0: or the next egg
      openLong: () => this.click(() => this.long.open()),
      pickStep: (game, step) => this.pickStep(game, step),
      askStep: (game) => this.click(() => this.chooseStep(game)),
      openDaily: () => this.click(() => this.openDaily()),
      showMonth: (key) => this.click(() => {
        const at = document.querySelector('#scr-daily .scroll')?.scrollTop ?? 0;
        this.openDaily(key);
        const box = document.querySelector('#scr-daily .scroll');
        if (box) box.scrollTop = at;
      }),
      openLevels: () => this.click(() => this.openLevels()),
      openTrophies: () => this.click(() => this.openTrophies()),
      openSettings: () => this.click(() => this.openSettings()),
      tune: () => this.click(() => this.askStyle(undefined, true)), // 4.0.1
      mode: (patch) =>
        this.click(() => {
          // 4.0: the view or the style, changed on the home screen
          Object.assign(this.store.data.settings, patch);
          if (patch.view === '3d') this.store.data.seen.offer3d = true; // 4.0.1: he found the 3D himself
          this.store.save();
          this.applySettings();
          this.showHome();
        }),
      openMissions: () => this.click(() => this.openMissions()), // 2.0: journey
      openStats: () => this.click(() => this.openStats()), // 2.0.1 PROGRESS
      openRush: () => this.click(() => this.openRush()), // 2.0.1 DYNAMIC:
      openDuel: () => this.click(() => this.openDuel()), // 5.0
      openIsle: () => this.click(() => this.openIsle()),
      openKart: () => this.click(() => this.openKart()),
      openLittle: () => this.click(() => this.openLittle()),
      uncover: () => this.uncover(),
      openFans: (page) => this.click(() => this.fans.open(page as FanPage)),
      hero: () => this.homeToy.touch(),
      openAlbum: () => this.click(() => this.pics.album()), // 2.1
      openCards: () => this.click(() => this.cards.make()), // 3.0
      home: () => this.click(() => this.leave()), // 2.0.1 DYNAMIC: Blitz asks first
      pause: () => this.click(() => this.pause()), // 3.0
      skip: () =>
        this.click(() => {
          // 4.0.2: « later » on the heart is the player's own word: it waits in the album and does not come again by itself
          if (this.play?.kind === 'picture' && this.play.n === HEART) {
            this.store.data.seen.picLater = true;
            this.store.save();
          }
          this.begin('level', this.store.data.level, 0, true); // 3.0
        }),
      restart: () => this.click(() => this.askRestart()),
      hint: () => this.hint(),
      fit: () => this.view.resetZoom(),
      pickLevel: (n) => this.click(() => this.begin('level', n, 0)),
      playDaily: () => this.click(() => this.begin('daily', 0, this.today())),
      playPastDay: (d) => this.click(() => this.progress.dayTapped(d)), // 2.0.1 PROGRESS: share or replay a finished day
      change: (patch) => this.change(patch),
      space: () => this.space(),
      howTo: () => this.howTo(),
      age: () => {
        const s = this.store.data;
        const tap = (): void => this.sfx.click();
        void askGrown(tap).then(async (ok) => {
          if (ok && (await askAge(s, () => this.store.flush(), tap, { fix: true }))) this.known();
        });
      },
      privacy: (e) => {
        // In the app the shell opens the page; on the web the link works by itself.
        if (this.native.bridge) {
          e.preventDefault();
          this.native.openUrl(__PRIVACY_URL__);
        }
      },
      reset: () => this.askReset(),
      forget: () => this.askForget(),
      adChoices: () => this.native.showAdChoices(),
      feedback: () => this.feedback(),
      rate: () => this.native.openUrl(STORE_URL),
      report: () => this.report(), // 3.0.2
    });
    this.backdropFx = new Fx(this.ui.backdropEl.querySelector('canvas') as HTMLCanvasElement, 24, 0.8); // 2.0: journey
    this.snowFx = new Fx(this.ui.snowEl, 40, 0.95);
    this.curtain = new Curtain(document.getElementById('app') as HTMLElement, (on) => { // 3.0.1
      const duel = !!this.duel?.active || !!this.isle?.active || !!this.kart?.active; // 5.0: it has boards of its own; the game behind it goes on resting
      if (this.duel?.active) this.duel.rest(on);
      this.view.rest(on || duel);
      this.backdropFx.rest(on || duel);
      this.snowFx.rest(on || duel);
      restDeep(on || !!this.mode3?.active || duel); // 4.0: under the 3D page it stays at rest
    });
    this.view = new BoardView(this.ui.canvas, document.getElementById('under') as HTMLCanvasElement, new ClayArrows(document.getElementById('clay') as HTMLCanvasElement, DEBUG && !location.search.includes('live'))); // 2.1: what stands still, the arrows in 3D, what moves
    this.view.onHurry = () => {
      this.ui.arrived();
      this.film?.stop(); // 3.0
    };
    this.strip = new Strip(document.querySelector('.hud-row') as HTMLElement);
    this.winStars = new WinStars(document.getElementById('wstars') as HTMLElement);
    onLite(() => {
      this.layout();
      this.backdropFx.sync();
      this.snowFx.sync();
      this.screenFx();
    });
    // 2.0.1 PROGRESS: streak shield and repair, friend codes, statistics, chests, backup
    this.progress = new Progress({
      store: this.store,
      ui: this.ui,
      native: this.native,
      sfx: this.sfx,
      today: () => this.today(),
      playFriend: (f) => this.playFriend(f), // 2.1: shared with the play links
      playDay: (d) => this.begin('daily', 0, d),
      restart: () => this.restart(),
      home: () => this.showHome(),
      play: () => this.goOn(), // 2.1
      reload: () => {
        this.applySettings();
        this.showHome();
      },
      map: () => {
        if (this.ui.current === 'levels') this.ui.renderLevels(this.store.data, null);
      },
    });
    // 2.1: hidden pictures
    this.pics = new PictureMode({
      store: this.store,
      ui: this.ui,
      native: this.native,
      sfx: this.sfx,
      view: this.view,
      progress: this.progress,
      begin: (id) => this.begin('picture', id, 0),
      nextLevel: () => (this.choiceDue() ? this.askStyle(() => void this.next(this.store.data.level)) : void this.next(this.store.data.level)), // 4.0.1
      lean: () => this.choiceDue(), // 4.0.1 (4.0.2: at whatever level: the heart comes after level 2 now)
      home: () => this.showHome(),
      showAlbum: () => {
        this.rushStop();
        this.play = null;
        this.stopAttract();
        this.ui.closeModal(false);
        this.ui.show('album');
        this.screenFx();
      },
      current: () => this.play,
      stars: () => this.stars(),
      trophyName: (tr) => this.trophyName(tr),
      change: (patch) => this.change(patch),
      trace: (msg) => this.trace(msg),
      quiet: (on) => this.music.stepBack(on), // 3.0
      sendToy: (key) => this.cards.make(undefined, key), // 3.0
    });
    // 3.0: musical cards
    this.cards = new CardMode({
      store: this.store,
      ui: this.ui,
      native: this.native,
      sfx: this.sfx,
      view: this.view,
      show: () => {
        this.rushStop();
        this.play = null;
        this.stopAttract();
        this.ui.closeModal(false);
        this.ui.show('card');
      },
      layout: () => {
        this.screenFx();
        this.layout();
      },
      play: () => (brandNew(this.store.data, true) ? this.goOn() : this.showHome()),
      home: () => this.showHome(),
    });
    // 4.0: the journey in 3D
    this.mode3 = new Mode3({
      host: root,
      store: this.store,
      sfx: this.sfx,
      native: this.native,
      land: () => {
        const l = this.land();
        return { picture: `assets/worlds/${l.id}${l.mode === 'light' ? '-day' : ''}.webp`, night: l.mode === 'dark' };
      },
      adBreak: (n) => this.adBreak({ kind: 'egg', n, day: 0 }),
      known: () => this.known(),
      quiet: (on) => {
        this.music.stepBack(on);
        // 4.0: under the 3D page the landscape of the home screen draws nothing (it would follow every move of the hand)
        if (on) restDeep(true);
      },
      home: () => {
        // (second round) back from a try-out: the flat game is still the player's view, and the home screen shows
        // him where the 3D lives (its button glows three times)
        const tried = this.trial3d;
        this.trial3d = false;
        this.nudge3d = tried && !this.in3d();
        this.showHome();
        this.nudge3d = false;
        restDeep(false);
      },
      trial: () => this.trial3d, // 4.0.2
      onward: () => {
        if (!this.trial3d) return;
        this.trial3d = false; // he wants more of it: the 3D is his view now
        this.store.data.settings.view = '3d';
        this.store.save();
      },
      flat: () => {
        // this phone cannot show 3D: the player goes on with the flat boards
        this.trial3d = false;
        this.store.data.settings.view = '2d';
        this.store.save();
        this.applySettings();
        this.showHome();
        restDeep(false);
        this.ui.toast(t('mode.no3d'), 3600);
      },
    });
    // 5.0: the duel
    this.homeToy = new HomeToy(this.sfx, () => this.native.haptic('tap')); // 5.0
    this.duel = new DuelMode({
      host: root,
      store: this.store,
      sfx: this.sfx,
      native: this.native,
      look: () => ({ ...this.inks, wear: (land: string) => this.wear(land), clay: !lite(), keep: DEBUG && !location.search.includes('live'), pure: this.pure(), night: this.pure() || this.store.data.settings.theme === 'dark' }),
      rest: (on) => this.behind(on),
      adBreak: (n) => this.adBreak({ kind: 'duel', n, day: 0 }),
      home: () => this.showHome(),
      toast: (text, ms) => this.ui.toast(text, ms),
    });
    // 5.0: free play, the arrow of gold, one heart, the tower
    on((e) => {
      if (e.type === 'duel' && e.won && e.foe !== 'pair') this.store.data.tour.duels++;
    });
    this.long = new LongMode({
      store: this.store,
      ui: this.ui,
      view: this.view,
      sfx: this.sfx,
      native: this.native,
      begin: (run, level) => this.beginLong(run, level),
      current: () => this.play,
      page: () => this.underPage(),
      home: () => this.showHome(),
      pause: () => this.adBreak({ kind: 'home', n: 0, day: 0 }),
      click: (run) => this.click(run),
      today: () => this.today(),
    });
    this.fans = new FanMode({
      root,
      store: this.store,
      ui: this.ui,
      view: this.view,
      sfx: this.sfx,
      native: this.native,
      web: () => this.native.gives,
      pure: () => this.pure(),
      inks: () => this.inks,
      tint: (one) => this.view.setTheme(this.inks.theme, this.inks.mono || one),
      begin: (run) => this.beginFan(run),
      current: () => this.play,
      page: () => this.underPage(),
      home: () => this.showHome(),
      stepBack: () => this.stepBack(),
      keep: () => {
        if (this.play) this.keep(this.play);
      },
      pause: () => this.adBreak({ kind: 'fan', n: FAN_PAGES.indexOf(this.play?.fan?.kind ?? 'hub'), day: 0 }),
      video: () => (this.native.rewardedReady('heart') ? () => this.ad(() => this.native.rewarded('heart')) : null),
      hero: () => heroOf(this.store.data),
      film: (p, title, secs, stars) => this.victoryFilm({ level: p.level, order: p.gone.slice(), ...this.inks }, title, secs, stars, fanShareText(title, secs)),
      sets: {
        themeOf: (set) => ({ theme: this.wear(this.pure() ? 'pure' : themeOf(worldOf(this.store.data.level)).id, set), mono: this.inks.mono }),
        wear: (id) => {
          this.store.data.fan.worn = id;
          this.store.save();
          this.dress(this.ground);
        },
      },
      click: (run) => this.click(run),
      blitz: { open: () => this.store.data.level >= RUSH_UNLOCK, go: () => this.beginRush() },
      forget: (key) => {
        this.store.data.runs = this.store.data.runs.filter((r) => r.key !== key);
        this.store.save();
      },
      daily: { done: () => (this.store.data.daily.done[String(this.today())] ?? 0) > 0, streak: () => this.streak(), go: () => this.openDaily() },
    });
    // 5.0: the island of the toys
    this.isle = new IslandMode({
      host: root,
      store: this.store,
      sfx: this.sfx,
      native: this.native,
      rest: (on) => this.behind(on),
      home: () => this.showHome(),
      toast: (text, ms) => this.ui.toast(text, ms),
      kart: () => this.openKart(),
      freed: () => {
        const w = this.waiting;
        this.waiting = '';
        if (w) window.setTimeout(() => this.openFromOutside(w), 60);
      },
    });
    // 5.0: the races
    this.kart = new KartMode({
      host: root,
      store: this.store,
      sfx: this.sfx,
      native: this.native,
      rest: (on) => this.behind(on),
      home: () => this.showHome(),
      toast: (text, ms) => this.ui.toast(text, ms),
      today: () => this.today(),
      slow: DEBUG,
    });
    this.view.onTap = (id, alt) => (this.cards.active ? this.cards.tap(id, alt) : alt >= 0 ? this.doubtTap(id, alt) : this.tap(id)); // 2.0.1 DYNAMIC: fair taps
    this.view.onPeek = () => {
      this.native.haptic('tap');
      const seen = this.store.data.seen;
      if (!seen.peek) {
        seen.peek = true;
        this.store.save();
      }
    };
    this.view.onZoomChange = (z) => this.ui.setFit(z);
    this.view.onSettled = () => (this.cards.active ? this.cards.settled() : this.settled()); // 3.0: a card

    this.native.demoNotice = (kind) =>
      this.ui.veil(t(kind === 'reward' ? 'ad.demo.reward' : 'ad.demo.break'), kind === 'reward' ? 2200 : 1500);
    this.native.onBack = () => (this.curtain.shut ? true : this.back());
    this.native.onAwake = () => !this.curtain.shut && allWell() && !(DEBUG && location.search.includes('stuck')); // 3.0.1
    this.native.onHealth = () => // 3.0.2
      DEBUG && location.search.includes('stuck') ? '{"ok":false,"ready":true,"shut":false,"lost":["test"],"timers":true,"hidden":false}' : health(this.curtain.shut);
    this.native.onKeep = () => this.keepPlace();
    broken.run = () => {
      this.keepPlace(); // 3.0.2: the shell answers with a fresh page, which goes on here
      this.native.broken();
    };
    this.native.onCopied = () => this.ui.toast(t('links.copied')); // 2.1
    this.native.onPause = () => {
      this.duel.hide(); // 5.0
      this.isle.hide();
      this.kart.hide();
      this.sfx.suspend();
      this.music.setHidden(true); // 2.0.1 DYNAMIC:
      this.rushPause();
      this.store.flush();
    };
    this.native.onResume = () => {
      this.view.invalidate();
      this.music.setHidden(document.hidden); // 2.0.1 DYNAMIC:
      if (!document.hidden) this.rushResume();
    };
    // 2.0.1 NATIVE: news from Android; Android hears about the day and the language on resume.
    this.native.onEvent = (kind, value) => this.nativeEvent(kind, value);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.syncNative();
    });

    window.addEventListener('resize', () => {
      this.ui.placeLand(); // 3.0
      this.ui.fitName(); // 5.0
      this.layout();
      if (this.ui.current === 'home') this.homeDemo(); // 2.1: more or less room for the demo picture
    });
    // 5.0: the letters of a language come a moment after the page: only then is it known how wide the words are
    document.fonts?.addEventListener?.('loadingdone', () => {
      this.ui.placeLand();
      this.ui.fitName();
    });
    // 2.1: at a cold start Android gives the size of its bars late, and without an event: the board follows the title.
    const safe = document.createElement('div');
    safe.id = 'safe';
    document.body.appendChild(safe);
    if ('ResizeObserver' in window) {
      let bars = safe.offsetHeight;
      new ResizeObserver(() => {
        if (safe.offsetHeight === bars) return;
        bars = safe.offsetHeight;
        this.layout();
        if (this.ui.current === 'home') this.homeDemo();
      }).observe(safe, { box: 'border-box' });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !BRIDGE) this.back(); // on a game site this key belongs to the browser (it ends the full screen)
    });
    document.addEventListener('visibilitychange', () => {
      this.music.setHidden(document.hidden); // 2.0.1 DYNAMIC:
      if (document.hidden) {
        this.duel.hide(); // 5.0
        this.isle.hide();
        this.kart.hide();
        this.sfx.suspend();
        this.rushPause(); // 2.0.1 DYNAMIC:
        this.store.flush();
      } else {
        this.rushResume(); // 2.0.1 DYNAMIC:
        const { clock, theme } = this.store.data.settings; // 3.0: it got dark (or light) meanwhile
        if (clock && (!DEBUG || CLOCK) && theme !== this.byClock()) this.change({ clock: true });
        if (this.newMissionDay()) this.refreshHome(); // 2.0: journey
      }
    });
    // 2.0: journey: missions follow the game events
    on((e) => {
      this.newMissionDay();
      if (track(this.store.data, e).length) {
        this.store.save();
        // (4.0.2: not before the missions are on his home screen: « Mission accomplie ! » on level 1 meant nothing to a new player)
        const s = this.store.data;
        if (this.ui.current === 'game' && (!s.born || s.level >= FROM_ALL)) this.ui.note(t('journey.missions.toast'), 2300, 'mission');
      }
    });
    // 5.0: a trophy that was won in a duel, on the island or in a challenge is told right there
    const won = earned(this.store.data);
    on((e) => {
      const late = e.type === 'duel' || e.type === 'isle' || (e.type === 'win' && e.kind === 'fan');
      window.setTimeout(() => {
        for (const tr of TROPHIES) {
          if (won.has(tr.id) || worth(tr, this.store.data) < tr.goal) continue;
          won.add(tr.id);
          if (late) this.ui.toast(t('win.trophy', { name: this.trophyName(tr) }), 3200); // (a level tells it in its own way)
        }
      }, late ? 1200 : 0);
    });
    window.addEventListener('pagehide', () => this.music.setHidden(true)); // 2.0.1 DYNAMIC:
    document.addEventListener('contextmenu', (e) => e.preventDefault());

    keepLanguage(this.store); // 2.1: from a translated page of the site
    this.applySettings();
    this.known();
    new Web({ store: this.store, startAt: (n) => this.startAt(n), refit: () => this.ui.placeLand() }).start(); // 2.1
    window.fletchLink = (c: string) => void this.openLink(String(c)); // 2.1
    // 2.0.1 NATIVE: app shortcuts and the reminder open a screen by name.
    window.fletchOpen = (screen: string) => this.openFromOutside(screen);
    const asked = this.native.takeOpen();
    const after = this.native.bridge ? readAfter() : null; // 3.0.2: a fresh page after an ad
    if (after) {
      // thrown away when the shell has seen that this page is well, or after a quiet while
      this.native.onSettled = () => dropAfter();
      window.setTimeout(dropAfter, 20000);
    }
    // 2.1: a play link (the address on the web, an App Link on Android) opens its board at once, before any screen;
    // 3.0: a brand-new player who came for nothing in particular starts right on the heart.
    const code = this.native.bridge ? this.native.takeLink() : addressCode();
    const card = this.native.bridge ? null : cardInUrl(location.search); // 3.0: a musical card
    const race = this.native.bridge ? null : raceInUrl(location.search); // 5.0: a friend's race
    const isle = this.native.bridge ? null : isleInUrl(location.search); // 5.0: a friend's island
    const kart = this.native.bridge ? null : kartInUrl(location.href); // 5.0: a friend's kart race (behind the #)
    const shop = this.native.bridge ? null : shopInUrl(location.hash); // 5.0: a board somebody made
    if (card !== null) this.cards.open(card);
    else if (race !== null) this.meet(race);
    else if (isle !== null) this.sail(isle);
    else if (kart !== null) this.joinRace(kart);
    else if (shop !== null) {
      this.visit(shop);
      cleanAddress();
    } else if (after && code === null) this.goAfter(after);
    else if (code === null || !this.openLink(code)) {
      // 4.0.1: a brand-new player plays first (the heart, with the hand that shows the way) and chooses his style and
      // view right after that first win: a choice between things he has never seen was a wall in front of the game.
      // Someone who comes from 3.x knows the game: he gets the page at once, over his home screen (showHome).
      // 4.0.2: his first board is level 1 (five arrows, the hand shows the first one); the heart comes after level 2
      if (!asked && code === null && !this.in3d() && brandNew(this.store.data, this.store.fresh)) this.begin('level', 1, 0); // 4.0: (someone who plays in 3D starts on the home screen, not on the first flat board)
      else this.showHome();
    }
    // 4.0.1 (last round): the two pictures of the page « choose your style » are loaded ahead: on a slow phone the
    // page came with two empty frames (seen in the release build on the emulator)
    if (!this.store.data.settings.style) {
      window.setTimeout(() => {
        for (const name of ['family', 'pure']) {
          const im = new Image();
          im.src = `assets/ui/style-${name}.webp`;
          STYLE_PICS.push(im);
        }
      }, 900);
    }
    if (code !== null && !this.native.bridge) cleanAddress();
    if (race !== null) cleanAddress(); // 5.0
    if (asked && !(after && asked === 'continue')) this.openFromOutside(asked);
    // 4.0.1: from now on the home screen brings the page of the choice by itself, as long as nothing is chosen. At the
    // start: only when the home screen is what the player sees (not over a board or a screen he asked for).
    this.started = true;
    if (!asked && code === null && card === null && race === null && isle === null && !after && this.ui.current === 'home' && this.choiceDue()) this.askStyle();
    // 5.0: a small child was playing when the app was left: back to its game (only the lock of the grown-ups ends that)
    else if (this.store.data.isle.little.on && !asked && code === null && card === null && race === null && isle === null && this.ui.current === 'home' && !lite() && !BRIDGE) this.openLittle();
  }

  // ---- 2.0: journey -------------------------------------------------------

  /** Starts today's missions when the day changed. True when the list was replaced. */
  private newMissionDay(): boolean {
    const changed = ensureDay(this.store.data, this.today());
    if (changed) this.store.save();
    return changed;
  }

  private winterNow(): boolean {
    return this.winterForce !== null ? this.winterForce : winterEvent();
  }

  /**
   * 4.0.2: the land behind a board goes out of focus while the board is played (a moment after it has come in), and is
   * sharp again when it is won: the win gives the world back. See scenery.ts calmScenery.
   */
  private focus(on: boolean): void {
    window.clearTimeout(this.focusT);
    const bd = this.ui.backdropEl;
    if (!on) {
      bd.classList.remove('dof');
      return;
    }
    const p = this.play;
    this.focusT = window.setTimeout(() => {
      if (p && this.play === p && !p.done && this.ui.current === 'game') bd.classList.add('dof');
    }, 520);
  }

  /** 5.0: the world whose stuff the board is made of (stuffs.ts); what it wears now. */
  private ground = 'daily';
  private wears = '';

  /** 5.0: the board and its arrows in the stuff of a world. */
  private dress(id: string): void {
    this.ground = id;
    const own = this.store.data.settings;
    const sign = [own.style, id, this.cards.atNight, own.theme, own.palette, own.colors, this.store.data.fan.worn].join();
    if (sign === this.wears) return;
    this.wears = sign;
    this.inks = { ...this.inks, theme: this.wear(id) };
    this.view.setTheme(this.inks.theme, this.inks.mono);
  }

  private solved(p: Play): Solved {
    return { level: p.level, order: p.gone.slice(), ...this.inks };
  }

  /** 5.0: the board that was just solved, solving itself once more, with its time: to be sent (show.ts). */
  private victoryFilm(v: Solved, title: string, secs: number, stars: number, text: string): void {
    const b = new Board(v.level);
    for (const id of v.order) b.remove(id);
    // the board under the card waits meanwhile
    const under = this.play;
    const from = Date.now();
    openShow({
      closed: () => {
        if (under && this.play === under && !under.done) under.start += Date.now() - from;
      },
      root: document.getElementById('app') as HTMLElement,
      sfx: this.sfx,
      native: this.native,
      level: v.level,
      theme: v.theme,
      mono: v.mono,
      order: [...v.order, ...clearing(b)],
      title,
      foot: `${clock(secs)}  ${'★'.repeat(stars)}`,
      film: { text },
      buttons: [{ label: t('film.challenge'), icon: ICON.share, run: () => this.native.share(text) }],
    });
  }

  /** A set of the collections that has just opened is said once. */
  private tellSet(): void {
    const set = newSet(this.store.data);
    if (!set) return;
    this.store.save();
    this.ui.note(t('set.new', { name: t('set.name.' + set.id) }), 3400, 'mission');
  }

  /** 5.0: the colours of a board in the stuff of a world. */
  private wear(id: string, chosen?: SetLook | null): Theme {
    const own = this.store.data.settings;
    const pure = own.style === 'pure';
    const night = pure || this.cards.atNight || own.theme === 'dark';
    const name = pure ? 'pure' : id in STUFFS ? id : 'daily';
    const pals = pure ? null : usablePalette(own.palette, this.stars());
    const look = (mode: 'dark' | 'light'): Theme => {
      const base = pure ? PURE_BOARD : THEMES[mode];
      const dirs = pals ? pals[mode] : PURE_DIRS;
      return { ...base, dirs, spark: [...dirs, base.hint] };
    };
    // 5.0: a set of the collections over it (not on a picture, whose tiles are the point)
    const set = chosen !== undefined ? chosen : id === 'picture' ? null : wornSet(this.store.data);
    if (set) return setTheme(look(set.pale ? 'light' : 'dark'), set);
    return dressed(STUFFS[name], look('dark'), night ? null : look('light'));
  }

  /** World backdrop behind the board, snow on home and map: the right layers for the screen shown. */
  private screenFx(): void {
    const scr = this.ui.current;
    if (scr !== 'home') this.homeToy.leave(); // 5.0
    const pure = this.pure();
    const mode = this.cards.atNight || pure ? 'dark' : this.store.data.settings.theme; // 3.0: a New Year card
    if (document.documentElement.dataset.theme !== mode) this.applySettings();
    const bd = this.ui.backdropEl;
    bd.classList.toggle('plain', pure && scr !== 'card');
    // 4.0: the music of the plain style plays on under the flat game too; the family's 3D music belongs to its eggs
    if (!this.mode3.active && !this.duel.active && !this.isle.active && !this.kart.active) {
      if (pure && scr !== 'card' && !this.music.has('pure')) this.sfx.music.play({ 'pur-theme': 0.55 });
      else this.sfx.music.stop();
    }

    const snow = this.ui.snowEl;
    const p = this.play;
    let key = '';
    if (pure && scr !== 'card') {
      // 4.0: no land: a dark quiet room behind everything
      key = 'pure';
      bd.style.background = `linear-gradient(180deg, ${PURE_WORLD.dark[0]}, ${PURE_WORLD.dark[1]})`;
      bd.classList.remove('hidden', 'at-home');
      flatten();
      this.backdropFx.want(false);
      if (scr === 'home') this.ui.placeLand();
      this.dress('pure');
      lightMenus('', 'dark', true);
    } else if (scr === 'game' && p) {
      // (second round) the very first board of a new player stands in the meadow of the first world, like the levels
      // that follow it (the painter's room with its rainbow and its pots looked crowded and made for small children)
      // (5.0: a board of the masters stands in its own land too: it fell through to the land of « day 0 », the New Year's village, all year)
      const th = p.fan ? themeOf(p.fan.land) : p.long ? themeOf(p.long.land) : p.rush ? RUSH_THEME : p.kind === 'picture' && !p.firstEver ? PICTURE_THEME : p.kind === 'level' || p.kind === 'picture' ? themeOf(worldOf(p.kind === 'level' ? p.n : 1)) : dailyTheme(p.day); // 2.0.1 DYNAMIC: 2.1: pictures, winter boards
      key = `bd:${th.id}:${mode}`;
      this.dress(th.id); // 5.0
      lightMenus(th.id, mode, false);
      bd.style.background = `linear-gradient(180deg, ${th[mode][0]}, ${th[mode][1]})`;
      bd.classList.remove('hidden');
      showScenery(bd, th.id, mode, 'game'); // 2.1
      calmScenery(bd, th.id, mode); // 4.0.2
      if (key !== this.fxKey) this.backdropFx.setMotif(th.motif, th.tint.dark, 18); // 3.0: bright by day too: the lands are painted with light
      this.backdropFx.want(true);
    } else if (scr === 'home') {
      // 2.1: the home screen stands in the world the player is in.
      // 5.0: in 3D the one of the next egg
      const s = this.store.data;
      const th = (s.settings.view === '3d' && worldById(worldOfEgg(s.d3.family.level))) || themeOf(worldOf(s.level));
      bd.style.background = `linear-gradient(180deg, ${th[mode][0]}, ${th[mode][1]})`;
      bd.classList.remove('hidden');
      showScenery(bd, th.id, mode, 'home');
      lightMenus(th.id, mode, false); // 5.0
      this.ui.placeLand();
      this.backdropFx.want(false);
    } else if (scr === 'card') {
      // 3.0: a musical card stands in the landscape of its occasion.
      const th = this.cards.world;
      key = `card:${this.cards.scene}:${mode}`;
      bd.style.background = `linear-gradient(180deg, ${th[mode][0]}, ${th[mode][1]})`;
      bd.classList.remove('hidden');
      bd.classList.toggle('at-card', this.cards.onGround);
      showScenery(bd, this.cards.scene, mode, 'game');
      lightMenus(this.cards.scene, mode, false); // 5.0
      if (key !== this.fxKey) this.backdropFx.setMotif(th.motif, th.tint.dark, 18); // 3.0: bright by day too: the lands are painted with light
      this.backdropFx.want(true);
    } else {
      // 3.0: map, album, daily challenge, settings, statistics: over the landscape, out of focus.
      const th = scr === 'daily' ? dailyTheme(this.today()) : scr === 'album' ? PICTURE_THEME : themeOf(worldOf(this.store.data.level));
      lightMenus(th.id, mode, false); // 5.0: (the pages lie on it: css/zz9.css)
      bd.classList.add('hidden');
      this.backdropFx.want(false);
    }
    if (scr !== 'game') this.focus(false); // 4.0.2
    if (scr !== 'card') bd.classList.remove('at-card'); // 3.0
    if (scr !== 'game') { // 3.0: the way from board to board ends here
      this.strip.hide();
      this.winStars.clear();
      this.last = null;
    }
    const calmStart = !!this.store.data.born && this.store.data.level < 4; // 2.1: nothing extra in the first minutes
    const flakes = (scr === 'home' || scr === 'levels' || scr === 'daily') && this.winterNow() && !calmStart; // 2.0.1 PROGRESS: daily too
    snow.classList.toggle('hidden', !flakes);
    snow.classList.toggle('behind', scr === 'home'); // 2.1: on home it falls behind the picture and the cards
    if (flakes) {
      key += `|snow:${mode}`;
      if (key !== this.fxKey) this.snowFx.setMotif('snow', ['#ffffff'], 32);
    }
    this.snowFx.want(flakes);
    this.fxKey = key;
    // 3.0: a board that plays its tune needs silence around it; away from the board, the tune fades out.
    const tuned = scr === 'card' || (scr === 'game' && !!p && !!p.tune); // a card too
    if (!tuned) this.sfx.box.hush();
    this.music.stepBack(scr === 'card' || this.mode3.active || this.duel.active || this.isle.active || this.kart.active); // 5.0: under a board the band of its world plays, the arrows play along
    const mood = scr === 'game' && p ? (p.fan ? 'w' + p.fan.land : p.long ? 'w' + p.long.land : p.rush ? 'rush' : p.kind === 'daily' ? (winterDay(p.day) ? 'winter' : 'daily') : p.kind === 'picture' ? 'home' : 'w' + worldOf(p.n)) : 'home';
    this.music.place(this.pieceOf(), mood, scr === 'game' && p ? (!p.tune ? '' : p.tune.tune.id.startsWith('w-') ? 'own' : 'song') : null); // 5.0
    const m = moodOf(mood);
    const home = this.music.home; // 5.0
    if (home !== null) this.sfx.setKey(261.63 * 2 ** (home / 12), false);
    else this.sfx.setKey(m.root, m.minor); // 3.0: one key for the music and for every other sound
    if (pure && home === null) this.sfx.setKey(261.63, false); // 4.0: the music of the plain style is in C
  }

  /** 5.0: the piece of music that belongs to the screen: that of the land one sees. */
  private pieceOf(kind?: BoardKind | 'rush', n = 0, day = 0, land = 0): string {
    const scr = this.ui.current;
    const p = kind ? null : scr === 'game' ? this.play : null;
    if (this.pure()) return 'pure';
    const l = land || p?.fan?.land || p?.long?.land;
    if (l) return themeOf(l).id;
    const what = kind ?? (p ? (p.rush ? 'rush' : p.kind) : '');
    if (what === 'rush') return RUSH_THEME.id;
    if (what === 'daily' || (!what && scr === 'daily')) return dailyTheme(p ? p.day : kind ? day : this.today()).id;
    if (what === 'picture' || (!what && scr === 'album')) return p?.firstEver ? themeOf(1).id : PICTURE_THEME.id;
    if (what === 'level') return themeOf(worldOf(p ? p.n : n)).id;
    const s = this.store.data;
    return ((s.settings.view === '3d' && scr === 'home' && worldById(worldOfEgg(s.d3.family.level))) || themeOf(worldOf(s.level))).id;
  }

  private homeInfo() {
    // (the records of the grand tour, and a new week of it, before anything is played)
    if (tourTick(this.store.data, weekOfDay(this.today()))) this.store.save();
    return {
      nudge3d: this.nudge3d,
      level: this.store.data.level,
      dailyDone: (this.store.data.daily.done[String(this.today())] ?? 0) > 0,
      streak: this.streak(),
      shield: streakInfo(this.store.data.daily, this.today()).shieldFree,
      trophies: earned(this.store.data).size,
      trophiesTotal: TROPHIES.length,
      save: this.store.data,
      winter: this.winterNow(),
      missions: true,
      rush: { open: this.store.data.level >= RUSH_UNLOCK, best: this.store.data.rush.best }, // 2.0.1 DYNAMIC:
      duel: !this.store.data.born || this.store.data.level >= DUEL_FROM, // 5.0
      isle: (!this.store.data.born || this.store.data.level >= DUEL_FROM) && !lite() ? ownToys(this.store.data).length : 0, // 5.0
      little: !lite() && !BRIDGE,
      kart: !BRIDGE,
      long: !this.store.data.born || this.store.data.level >= FROM_ALL,
    };
  }

  /** Draws the home cards again (new day, missions claimed) without restarting the demo board. */
  private refreshHome(): void {
    if (this.ui.current !== 'home') return;
    this.newMissionDay();
    this.ui.renderHome(this.homeInfo());
    this.homeDemo(); // 5.0
  }

  private openMissions(): void {
    this.newMissionDay();
    const s = this.store.data;
    this.ui.modal({
      title: t('journey.missions'), sign: 'missions',
      html: missionsPanelHtml(s),
      actions: [{ label: t('common.close'), kind: 'primary', run: () => this.refreshHome() }],
      onDismiss: () => this.refreshHome(),
    });
    document.querySelectorAll('#sheet [data-claim]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = claim(s, Number((b as HTMLElement).dataset.claim));
        if (!r.hints) return;
        this.store.save();
        this.sfx.win();
        this.ui.toast(t('journey.missions.got', { n: r.hints }));
        this.openMissions();
      }),
    );
  }

  // ---- 2.0.1 NATIVE: daily reminder, app shortcuts, Play updates ----------

  /** Offer of the daily reminder, waiting for the home screen after a daily win. */
  private reminderOffer = false;
  /** Google Play: a newer version to offer, or a downloaded one to install. */
  private updateState: '' | 'available' | 'ready' = '';
  private updateAsked = false;

  /** 2.1: one of the screens below, by name. */
  openScreen(name: string): void {
    this.opens[name]?.();
  }

  /** Screens that app shortcuts and the reminder can open by name (window.fletchOpen). */
  private readonly opens: Record<string, () => void> = {
    home: () => this.showHome(),
    daily: () => this.openDaily(),
    continue: () => {
      const p = this.play;
      if (this.mode3.active || (this.ui.current === 'game' && p && !p.done)) return; // already playing: keep the board (5.0: or the egg)
      if (this.in3d()) this.showHome(); // 5.0: it lies under the egg
      this.goOn();
    },
    duel: () => this.openDuel(), // 5.0
    isle: () => this.openIsle(),
    kart: () => this.openKart(false), // (by name: the garage, never straight into a race)
    little: () => this.openLittle(),
    fans: () => this.fans.open('hub'),
    free: () => this.fans.open('free'),
    gold: () => this.fans.open('gold'),
    clean: () => this.fans.open('clean'),
    tower: () => this.fans.open('tower'),
    sets: () => this.fans.open('sets'),
    shop: () => this.fans.open('shop'),
    wind: () => this.fans.open('wind'),
    thread: () => this.fans.open('thread'),
    blitz: () => {
      if (this.store.data.level < RUSH_UNLOCK) return this.showHome(); // not unlocked yet
      const p = this.play;
      if (this.ui.current === 'game' && p && p.rush && !p.rush.ended) return; // a run is on: keep it
      this.beginRush();
    },
  };

  /** 5.0: what was asked for while the littlest ones played. */
  private waiting = '';

  private openFromOutside(screen: string): void {
    const run = Object.prototype.hasOwnProperty.call(this.opens, screen) ? this.opens[screen] : null;
    if (!run) return;
    this.trace('open from outside: ' + screen);
    if (this.isle.locked) {
      this.waiting = screen; // 5.0: it opens when a grown-up has opened the lock
      return;
    }
    this.ui.closeModal(false);
    closeShow(); // 5.0: a film or a set card does not stay over the screen that comes
    if (screen !== 'continue' && screen !== 'blitz') this.rushStop(); // leaving a Blitz run stops its clock
    run();
  }

  // ---- 2.1: play links ------------------------------------------------------

  /** Starts the board of a friend's challenge (a code typed in the daily screen, or a play link). */
  private playFriend(f: FriendCode): void {
    this.friend = f;
    if (f.kind === 'picture') this.beginPicture(f.n);
    else this.begin(f.kind, f.kind === 'level' ? f.n : 0, f.kind === 'daily' ? f.n : 0);
  }

  /**
   * A friend challenge goes with its board (and its restarts), nothing else. Call it from everything that
   * starts a board, once `play` is set: score to beat, practice run (a level or a day not reached yet: nothing
   * is saved), and the first moves shown to someone who has never played.
   */
  private joinFriend(p: Play): void {
    this.native.help.begin(`${p.kind} ${p.n} ${p.day}`); // on the web: one free help per board
    const f = this.friend;
    if (!f || f.kind !== p.kind || f.n !== (p.kind === 'daily' ? p.day : p.n)) {
      this.friend = null;
      return;
    }
    const s = this.store.data;
    p.friend = f;
    p.trial = p.kind === 'level' ? p.n > s.level : p.kind === 'daily' && p.day > this.today();
    p.newcomer = s.level === 1 && !(s.stats.levels + s.stats.dailies) && !painted(s);
    if (p.newcomer) p.coach = COACHED;
  }

  /**
   * A play link asks for the board named by `code`. False when there is no such board: a toast says so
   * and whatever is on screen stays. A day that has begun further east (tomorrow here) can be played.
   */
  private openLink(code: string): boolean {
    closeShow(); // 5.0: nor over the board of a link
    const card = cardInUrl('?' + code); // 3.0: Android hands over "card=..." like the address of the browser
    if (card !== null) {
      this.cards.open(card);
      return true;
    }
    const race = raceInUrl('?' + code); // 5.0: "duel=..."
    if (race !== null) return this.meet(race);
    const isle = isleInUrl('?' + code); // 5.0: "isle=..."
    if (isle !== null) return this.sail(isle);
    const race5 = kartInUrl('?' + code); // 5.0: "kart=..."
    if (race5 !== null) return this.joinRace(race5);
    const shop = shopInUrl('?' + code); // 5.0: "w=..."
    if (shop !== null) return this.visit(shop);
    const f = parseCode(code);
    const known = f && !(f.kind === 'picture' && f.n > MAX_PICTURE_ID);
    if (!f || !known || (f.kind === 'daily' && f.n > this.today() + 1)) {
      this.trace('link: no board');
      this.ui.toast(t(f && known ? 'social.friend.future' : 'links.bad'), TOAST_START_MS);
      return false;
    }
    this.trace(`link: ${f.kind} ${f.n}`);
    this.ui.closeModal(false);
    this.playFriend(f);
    return true;
  }

  /** 5.0: a friend's race: the page with his toy and one button. A damaged link says so. */
  private meet(code: string): boolean {
    this.showHome();
    if (this.duel.invite(code)) return true;
    this.trace('link: no race');
    this.ui.toast(t('links.bad'), TOAST_START_MS);
    return false;
  }

  /** 5.0: a friend's kart race over the net: the garage, then their waiting room. */
  private joinRace(code: string): boolean {
    this.showHome();
    this.under();
    void this.kart.open().then((ok) => {
      if (ok) this.kart.online.open(code);
    });
    return true;
  }

  /** 5.0: a board somebody made: played at once, if it is whole and can be cleared. */
  private visit(code: string): boolean {
    this.showHome();
    const made = decode(code);
    if (!made || !sound(made)) {
      this.trace('link: no board of the workshop');
      this.ui.toast(t('links.bad'), TOAST_START_MS);
      return false;
    }
    this.ui.closeModal(false);
    this.fans.playShop(made);
    return true;
  }

  /** 5.0: the island of a friend. A damaged link says so. */
  private sail(code: string): boolean {
    const isle = decodeIsle(code);
    this.showHome();
    if (!isle) {
      this.trace('link: no island');
      this.ui.toast(t('links.bad'), TOAST_START_MS);
      return false;
    }
    void this.isle.open(isle);
    return true;
  }

  /** This player already did the first levels in the browser: an app or a home-screen icon without progress starts there. */
  private startAt(n: number): void {
    const s = this.store.data;
    if (!(n >= FIRST_TRANSFER && n <= LAST_TRANSFER) || s.level !== 1 || s.wins > 0 || Object.keys(s.daily.done).length) return;
    s.level = n;
    this.store.save();
    this.trace('from the browser: level ' + n);
    this.ui.toast(t('links.welcome', { n }), TOAST_START_MS);
    const p = this.play;
    // A first launch already shows the heart (Android answers a moment after the start): untouched, it makes way.
    if (this.ui.current === 'game' && p && p.kind === 'picture' && p.n === HEART && !p.friend && p.board.remaining === p.total) this.begin('level', n, 0);
    else this.refreshHome();
  }

  /** Tells Android the game language and whether today's daily challenge is done. */
  private syncNative(): void {
    this.native.setShortcuts(this.store.data.level >= RUSH_UNLOCK ? ['daily', 'blitz', 'continue'] : ['daily', 'continue']);
    this.native.syncReminder(language(), (this.store.data.daily.done[String(this.today())] ?? 0) > 0);
  }

  private afterDailyWin(): void {
    this.syncNative();
    const r = this.native.reminder();
    if (r && !r.offered && !(r.on && r.allowed)) this.reminderOffer = true;
  }

  private reminderTime(): string {
    const r = this.native.reminder();
    const d = new Date(2000, 0, 1, r ? r.hour : 18, r ? r.minute : 0);
    try {
      return d.toLocaleTimeString(language(), { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '18:00';
    }
  }

  /** The "Daily reminder" switch in Settings (Android only). */
  private reminderRow(): void {
    const r = this.native.reminder();
    if (!r || this.ui.current !== 'settings') return;
    const hint = t('native.reminder.hint', { time: this.reminderTime() });
    this.ui.reminderRow(t('native.reminder.setting'), hint, r.on && r.allowed, (on) => {
      this.sfx.click();
      this.native.setReminder(on);
    });
  }

  /** 3.0: "8D sound" is wanted: by itself in the app (it waits for headphones there), by choice in a browser. */
  private space(): boolean {
    const wish = this.store.data.settings.space;
    return this.native.bridge ? wish !== false : wish === true;
  }

  private nativeEvent(kind: string, value: string): void {
    this.trace('native: ' + kind + ' ' + value);
    if (kind === 'memory') return lowMemory(); // 5.0: Android needs memory
    if (kind === 'phones') {
      this.phones = value === '1';
      this.sfx.box.setPhones(this.space() && this.phones);
      const { settings, seen } = this.store.data;
      if (this.phones && this.space() && settings.sound && !seen.space && this.ui.current !== 'game') {
        seen.space = true;
        this.store.save();
        this.ui.toast(t('space.on'));
      }
      return;
    }
    if (kind === 'reminder') {
      if (value === 'on') this.ui.toast(t('native.reminder.on', { time: this.reminderTime() }));
      else if (value === 'denied') this.ui.toast(t('native.reminder.denied'));
      else if (value === 'blocked' && this.ui.current !== 'game') {
        this.ui.modal({
          title: t('native.reminder.blocked.title'), sign: 'clock',
          body: t('native.reminder.blocked.body'),
          actions: [
            { label: t('native.reminder.blocked.open'), kind: 'primary', run: () => this.native.openNotificationSettings() },
            { label: t('common.cancel'), run: () => undefined },
          ],
          onDismiss: () => undefined,
        });
      }
      this.reminderRow();
    } else if (kind === 'update' && (value === 'available' || value === 'ready')) {
      if (value === 'ready' || this.updateState !== 'ready') this.updateState = value;
      this.nativeCalm();
    } else if (kind === 'level') this.startAt(Number(value)); // 2.1: installed from the web version
  }

  /** Offers that wait for a calm moment: never during a board, never over another dialog. */
  private nativeCalm(): void {
    if (this.ui.current === 'home') this.syncNative(); // e.g. Blitz just unlocked: its shortcut appears
    if (this.ui.current === 'game' || this.ui.modalOpen) return;
    if (this.updateState === 'available') {
      this.updateState = '';
      this.native.updateStart(); // Google Play's own small dialog; the download goes on while playing
      return;
    }
    if (this.updateState === 'ready' && !this.updateAsked) {
      this.updateAsked = true; // once per session; Play keeps the update for the next start
      this.ui.modal({
        title: t('native.update.title'), sign: 'gift',
        body: t('native.update.body'),
        actions: [
          {
            label: t('native.update.restart'),
            kind: 'primary',
            run: () => {
              this.store.flush();
              this.native.updateRestart();
            },
          },
          { label: t('native.update.later'), run: () => undefined },
        ],
        onDismiss: () => undefined,
      });
      return;
    }
    if (this.reminderOffer && this.ui.current === 'home') {
      this.reminderOffer = false;
      // Counted as made once answered (yes, no, or closed): a dialog that replaced it does not count.
      this.ui.modal({
        title: t('native.reminder.title'), sign: 'clock',
        body: t('native.reminder.body', { time: this.reminderTime() }),
        actions: [
          { label: t('native.reminder.yes'), kind: 'primary', run: () => this.native.setReminder(true) },
          { label: t('native.reminder.no'), run: () => this.native.reminderOffered() },
        ],
        onDismiss: () => this.native.reminderOffered(),
      });
    }
  }

  // ---- helpers ------------------------------------------------------------

  /** 3.0.2: the page was loaded afresh after an ad (or after lost graphics): on with what was to come. */
  private goAfter(a: After): void {
    trail(`goes on: ${a.kind} ${a.n}`);
    this.unlock(); // the player was in the middle of the game: sound and music at once, without waiting for a touch
    try {
      const s = this.store.data;
      if (a.kind === 'duel') {
        this.showHome(); // 5.0
        this.duel.resume(a.n);
      } else if (a.kind === 'egg') {
        this.showHome(); // 4.0: the home screen lies under the egg
        this.mode3.start();
      } else if (a.kind === 'rush' && s.level >= RUSH_UNLOCK) this.beginRush();
      else if (a.kind === 'fan') this.fans.open(FAN_PAGES[a.n] ?? 'hub'); // 5.0
      else if (a.kind === 'level') this.begin('level', Math.max(1, Math.min(a.n, s.level)), 0, true);
      else if (a.kind === 'picture' && a.n > 0) this.begin('picture', a.n, 0, true);
      else if (a.kind === 'daily' && a.day === this.today()) this.begin('daily', a.n, a.day);
      else this.showHome();
    } catch {
      this.showHome();
    }
  }

  /** 3.0.2: writes down where the player is, for a page that has to start afresh in the middle of something. */
  private keepPlace(): void {
    const p = this.ui.current === 'game' ? this.play : null;
    if (this.mode3.active) keepAfter({ kind: 'egg', n: this.store.data.d3[this.pure() ? 'pure' : 'family'].level, day: 0 }); // 4.0: in the middle of the 3D journey
    else if (!p) keepAfter({ kind: 'home', n: 0, day: 0 });
    else if (p.rush) keepAfter({ kind: 'rush', n: 0, day: 0 });
    else if (p.fan) keepAfter({ kind: 'fan', n: FAN_PAGES.indexOf(p.fan.kind), day: 0 }); // 5.0
    else if (p.long) keepAfter({ kind: 'home', n: 0, day: 0 });
    else keepAfter({ kind: p.kind, n: p.n, day: p.day });
    this.store.flush();
  }

  /** 3.0.2: what the player sends when asked for it: the phone, the page, and what the app did lately. Nothing personal. */
  private report(): void {
    if (!this.native.canReport) return;
    this.native.haptic('win');
    const d = this.store.data;
    this.native.report(`level ${d.level}, sparing ${document.documentElement.dataset.lite ?? 'no'}, theme ${document.documentElement.dataset.theme ?? ''}`);
  }

  /** Test builds write what happens to the console (read from the device log). */
  private trace(msg: string): void {
    if (DEBUG) console.log('[fletch] ' + msg);
  }

  /** 2.0.1: first touch starts the sound effects and the music. */
  private unlock(): void {
    this.sfx.unlock();
    this.music.unlock();
  }

  /** Portals: the site pauses the game (an ad, another tab) and lets it go on. */
  fromSite(paused: boolean): void {
    if (paused) this.native.onPause();
    else this.native.onResume();
  }

  /** 2.0.1: an ad (or a rewarded video) is on screen: the music waits. */
  private async ad<T>(run: () => Promise<T>, real = this.native.mode === 'app'): Promise<T> {
    this.music.hold(true);
    this.sfx.box.rest(); // 3.0
    // 3.0.1: behind a curtain the game gives its graphics memory back; it opens when everything is painted again.
    if (real) {
      const { id, mode } = this.land();
      const plain = this.pure(); // 4.0: the plain style keeps its dark quiet room, also around an ad
      const name = plain ? 'pure' : `${id}${mode === 'light' ? '-day' : ''}`;
      this.native.curtain(name);
      await this.curtain.close(`assets/worlds/c/${name}.webp`, plain ? '' : sceneryFace(id, mode) ?? '');
    }
    try {
      return await run();
    } finally {
      if (real) await this.curtain.open();
      this.music.hold(false);
    }
  }

  /** 3.0.1: the world whose landscape is on the screen now. */
  private land(): { id: string; mode: 'dark' | 'light' } {
    const p = this.ui.current === 'game' ? this.play : null;
    const th = p?.fan ? themeOf(p.fan.land) : p?.long ? themeOf(p.long.land) : !p || p.kind === 'level' ? themeOf(worldOf(p && !p.rush ? p.n : this.store.data.level)) : p.kind === 'picture' ? (p.firstEver ? themeOf(worldOf(1)) : PICTURE_THEME) : dailyTheme(p.day);
    return { id: (p?.rush ? RUSH_THEME : th).id, mode: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark' };
  }

  private click(run: () => void): void {
    this.unlock();
    this.sfx.click();
    run();
  }

  private today(): number {
    const d = new Date();
    return dayIndex(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  private streak(): number {
    return streakInfo(this.store.data.daily, this.today()).value; // 2.0.1 PROGRESS: shield and repair keep it alive
  }

  private stars(): number {
    return totalStars(this.store.data.stars, this.store.data.daily.done, this.store.data.pics); // 2.1: pictures too
  }

  /** 3.0: is it day outside? The worlds of the game follow the clock of the phone, unless the player has chosen. */
  private byClock(): 'dark' | 'light' {
    const h = new Date().getHours();
    return h >= 7 && h < 19 ? 'light' : 'dark';
  }

  private applySettings(): void {
    const own = this.store.data.settings;
    if (own.clock && (!DEBUG || CLOCK)) own.theme = this.byClock();
    const pure = own.style === 'pure';
    const s = this.cards.atNight || pure ? { ...own, theme: 'dark' as const } : own; // 3.0: fireworks need the night; 4.0: the plain style is always dark
    setLanguage(s.lang === 'auto' ? detectLanguage() : s.lang);
    document.documentElement.dataset.theme = s.theme;
    document.documentElement.dataset.style = s.style ?? 'family'; // 4.0
    signStyle(s.style === 'pure'); // 5.0
    this.sfx.music.enabled = s.sound && s.music !== false;
    if (!this.sfx.music.enabled) this.sfx.music.stop();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', s.theme === 'dark' ? '#0C1022' : '#F4F1EA');
    const base = pure ? PURE_BOARD : THEMES[s.theme]; // 5.0
    setWinterOpen(this.winterNow() || winterWins(this.store.data.daily.done) > 0); // 2.0.1 PROGRESS: Frost palette
    const pal = pure ? PURE_DIRS : usablePalette(s.palette, this.stars())[s.theme];
    this.inks = { theme: { ...base, dirs: pal, spark: [...pal, base.hint] }, mono: s.colors === 'mono' }; // 5.0
    this.wears = '';
    this.dress(this.ground);
    this.sfx.enabled = s.sound;
    this.sfx.box.enabled = s.sound; // 3.0
    this.sfx.box.company = this.sfx.band = this.music; // 5.0
    this.sfx.box.strings = s.music !== false;
    this.sfx.box.setPhones(this.space() && (this.phones || !this.native.bridge));
    this.music.setWanted(s.sound && s.music !== false && (!pure || this.music.has('pure'))); // 2.0.1 DYNAMIC: (4.0: the plain style has its own music; 5.0: a band, too)
    setCalm(!s.effects);
    this.native.hapticsOn = s.haptics;
    this.native.setTheme(s.theme === 'dark');
    this.native.setSound(s.sound);
    this.ui.labels();
    this.backdropFx?.sync(); // 2.0: journey: calm() may have changed
    this.snowFx?.sync();
    this.syncNative(); // 2.0.1 NATIVE: the language may have changed
  }

  private layout(): void {
    this.view.resize();
    this.makeRoom();
    this.backdropFx.resize(); // 2.0: journey
    this.snowFx.resize();
  }

  /**
   * 3.0: a board does not jump under the finger. It makes room for the bubble above it only when the two would touch, at
   * once for a text of two lines, and it keeps this place when the bubble has gone.
   */
  private makeRoom(): void {
    const i = this.ui.insets();
    const side = i.side ?? 0; // 2.0.1 DYNAMIC: side inset in landscape
    this.view.setInsets(i.top, i.bottom, side);
    const banner = document.getElementById('banner');
    if (banner && !banner.classList.contains('hidden')) {
      const tall = Math.max(banner.offsetHeight, 66);
      if (this.view.top() < banner.offsetTop + tall + 6) this.bubble = Math.max(this.bubble, tall + 10);
    }
    if (this.bubble) this.view.setInsets(i.top + this.bubble, i.bottom, side);
  }

  /** 3.0: height that the bubble has taken from this board. */
  private bubble = 0;

  private banner(text: string | null): void {
    this.ui.banner(text);
    this.layout();
  }

  /** 3.0: the tune of a board, shared out among its arrows. Null when Melodies are off. */
  private tuneOf(kind: BoardKind, n: number, day: number, level: Level, land = 0): Score | null {
    if (this.store.data.settings.melodies === false) return null;
    const arrows = level.arrows.length;
    const band = this.music.pieceFor(this.pieceOf(kind, n, day, land)); // 5.0: in its key and its tempo
    const join = (t: Tune): Tune => (band ? joinIn(t, band.key, band.bpm, band.voice) : t);
    if (this.pure()) return arrange(band ? join(tuneOfWorld('pure')) : PURE_TUNE, arrows); // 4.0: five bright notes that fit the music under them (5.0: the tune of its band)
    if (kind === 'level') return scoreOfLevel(n, themeOf(worldOf(n)).id, arrows, language(), join);
    return arrange(join(kind === 'picture' ? tuneOfPicture(picture(n)?.key ?? '') : tuneOfDay(day, level.shape)), arrows);
  }

  // ---- screens ------------------------------------------------------------

  private showHome(): void {
    this.uncover(); // 5.0
    // 4.0.1: the last arrow is still in the air: the board is won all the same
    const last = this.play;
    if (last && last.done && !last.won && !last.over && !last.rush && last.kind !== 'picture' && !this.cards.active) {
      last.won = true;
      this.won(last, true);
    }
    this.rushStop(); // 2.0.1 DYNAMIC:
    this.fans.leave(); // 5.0
    this.play = null;
    this.aside = null; // 3.0
    this.ui.closeModal(false);
    this.ui.show('home');
    this.newMissionDay(); // 2.0: journey
    this.ui.renderHome(this.homeInfo());
    this.screenFx();
    this.view.setInteractive(false);
    this.layout();
    this.homeDemo();
    window.setTimeout(() => this.nativeCalm(), 700); // 2.0.1 NATIVE
    if (this.started && this.choiceDue()) this.askStyle(); // 4.0.1
    else if (this.started && this.newsDue()) this.news(); // 5.0
  }

  /** 5.0: somebody who comes from 4.0 (store.ts news5) and has nothing else to answer just now. */
  private newsDue(): boolean {
    return this.store.data.seen.news5 === false && (!DEBUG || NEWS) && !this.chooser && !this.ui.modalOpen;
  }

  /** 5.0: « what's new », once: three pictures and one way in. Whatever he does with it, it does not come again. */
  private news(): void {
    this.store.data.seen.news5 = true;
    this.store.save();
    const safe = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
    const row = (pic: string, name: string, line: string): string => `<li>${pic}<span><b>${safe(name)}</b><small>${safe(line)}</small></span></li>`;
    const img = (name: string): string => `<img src="assets/pics/k/${name}.webp" alt="" draggable="false">`;
    this.ui.modal({
      cls: 'news',
      title: t('news.title'),
      html: `<button type="button" class="nw-x" aria-label="${safe(t('common.close'))}">${ICON.close}</button><ul class="nw">${
        row(`<span class="nw-pic">${img('home')}</span>`, t('kart.title'), t('news.kart', { c: COURSES.length, v: GARAGE.length, s: ITEMS.length })) +
        row(`<span class="nw-pic two">${img('car-kart')}${img('car-duck')}</span>`, t('kn.online'), t('news.net')) +
        row(`<span class="nw-pic three">${sign('ice')}${sign('ribbon')}${sign('vane')}</span>`, t('long.name'), t('news.long'))
      }</ul>`,
      actions: [{ label: t('news.go'), kind: 'primary', run: () => this.openKart() }],
      onDismiss: () => undefined,
    });
    document.querySelector('#sheet .nw-x')?.addEventListener('click', () => this.ui.closeModal(true));
  }

  /** 3.0: the land of the world stands above the cards (ui.ts placeLand). 5.0: and the player's toy in it (home-toy.ts). */
  private homeDemo(): void {
    this.view.setDim(0);
    this.pics.demo.stop();
    const c = this.pure() ? this.ui.dayBoard : null;
    if (c) {
      // 5.0: the plain style shows the board of the day as it is
      const day = this.today();
      const how = stepOf(this.store.data, 'daily');
      if (this.dayLevel?.day !== day || this.dayLevel.step !== how) this.dayLevel = { day, step: how, level: dailyLevel(day, false, how) };
      const { theme } = this.inks;
      paintMini(c, this.dayLevel.level, { dirs: theme.dirs, plate: theme.plate[0], edge: theme.rim });
      const n = c.parentElement?.querySelector('[data-arrows]');
      if (n) n.textContent = t('fan.arrows', { n: this.dayLevel.level.arrows.length });
    }
    this.homeToy.come(this.ui.homeEl, heroOf(this.store.data), themeOf(worldOf(this.store.data.level)).id, this.store.data.settings.theme !== 'light');
  }

  private stopAttract(): void {
    this.pics.demo.stop();
  }

  // ---- 5.0: the difficulty ----------------------------------------------------

  /** « Play » on the home screen: once, after the first boards, the player is asked how hard he wants it. */
  private startJourney(): void {
    const s = this.store.data;
    const go = (): void => (this.in3d() ? this.mode3.start() : this.begin('level', s.level, 0)); // (or the next egg)
    if (s.level < 4 || s.steps.asked !== undefined || !mayInterrupt(s)) return go();
    s.steps.asked = 1;
    interrupted(s);
    this.store.save();
    askStep(this.ui, { title: t('hard.pick'), step: stepOf(s, 'journey'), about: aboutSized, onPick: (step) => this.pickStep('journey', step), onGo: go });
  }

  private pickStep(game: string, step: Step): void {
    setStep(this.store.data, game, step);
    this.store.save();
    this.sfx.click();
  }

  /** The dialog of the difficulty on a page (the map): no board starts. */
  private chooseStep(game: string): void {
    askStep(this.ui, {
      title: t('hard.pick'),
      step: stepOf(this.store.data, game),
      about: game === 'journey' ? aboutSized : aboutRules,
      go: t('common.ok'),
      onPick: (step) => this.pickStep(game, step),
      onGo: () => {
        if (this.ui.current === 'levels') this.ui.renderLevels(this.store.data, null);
      },
      onDismiss: () => {
        if (this.ui.current === 'levels') this.ui.renderLevels(this.store.data, null);
      },
    });
  }

  private openLevels(): void {
    this.stopAttract();
    this.ui.show('levels');
    this.ui.renderLevels(this.store.data, null); // 2.0: journey: world map
    this.screenFx();
  }

  private trophyName(tr: Trophy): string {
    return t(tr.key ?? 'trophy.' + tr.kind, { n: tr.goal }); // 2.0.1 PROGRESS: key
  }

  private openTrophies(): void {
    this.stopAttract();
    this.ui.show('stats');
    this.screenFx();
    this.ui.renderPage('stats', t('trophies.title'), trophiesHtml(this.store.data, (tr) => this.trophyName(tr))); // 5.0: a page of its own
  }

  // 2.0.1 PROGRESS: statistics screen
  private openStats(): void {
    this.stopAttract();
    this.ui.show('stats');
    this.screenFx();
    fitWords(this.ui.renderPage('stats', t('social.stats.title'), this.progress.statsHtml(this.streak())), '.st-tile b');
  }

  private openSettings(): void {
    this.stopAttract();
    this.ui.show('settings');
    this.screenFx(); // 2.0: journey
    this.ui.renderSettings(this.store.data.settings, this.native.version, __PRIVACY_URL__, this.native.adChoicesRequired(), this.stars());
    this.reminderRow(); // 2.0.1 NATIVE
  }

  /** `shown`: the month of the calendar (year.ts), else this one. */
  private openDaily(shown?: number): void {
    this.play = null; // 2.1: a reminder or a shortcut may come during a finale or an ad: that board is over
    this.stopAttract();
    const now = new Date();
    const today = this.today();
    const d = this.store.data.daily;
    const here = monthKey(now.getFullYear(), now.getMonth());
    const key = Math.max(FIRST_MONTH, Math.min(here, shown ?? here));
    const M = monthOf(key);
    const doneDays: number[] = [];
    for (let k = 1; k <= M.days; k++) if (wonDay(d, M.first + k - 1)) doneDays.push(k);
    const fresh = claimMonths(d, here);
    if (fresh.length) {
      const save = this.store.data;
      save.hints = Math.max(save.hints, Math.min(MAX_STOCK, save.hints + MONTH_GIFT * fresh.length));
      this.store.save();
    }
    const loc = language();
    let dateLabel: string;
    let monthLabel: string;
    try {
      dateLabel = now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
      monthLabel = new Date(M.year, M.month, 1).toLocaleDateString(loc, { month: 'long', year: 'numeric' });
    } catch {
      dateLabel = now.toDateString();
      monthLabel = `${M.month + 1}/${M.year}`;
    }
    this.ui.show('daily');
    this.screenFx(); // 2.0: journey
    this.ui.renderDaily({
      dateLabel,
      done: (d.done[String(today)] ?? 0) > 0,
      streak: this.streak(),
      best: d.best,
      total: Object.keys(d.done).length,
      step: stepOf(this.store.data, 'daily'),
      month: {
        key,
        here,
        label: monthLabel,
        firstWeekday: (new Date(M.year, M.month, 1).getDay() + 6) % 7,
        days: M.days,
        doneDays,
        today: key === here ? now.getDate() : 0,
        firstIdx: M.first,
      },
      year: Array.from({ length: 12 }, (_, i) => {
        const k = monthKey(M.year, i);
        const m = monthOf(k);
        let name = String(i + 1);
        try {
          name = new Date(M.year, i, 1).toLocaleDateString(loc, { month: 'short' });
        } catch {
          /* the number does */
        }
        return { key: k, name, full: monthFull(d, k), open: k >= FIRST_MONTH && k <= here, days: Array.from({ length: m.days }, (_, j) => (wonDay(d, m.first + j) ? 1 : d.kept.includes(m.first + j) ? 2 : 0)) };
      }),
      seals: d.months?.length ?? 0,
    });
    if (fresh.length) {
      this.sfx.win();
      this.ui.toast(t('cal.full', { n: MONTH_GIFT * fresh.length }), 3600);
    }
  }

  private change(patch: Partial<Settings>): void {
    if (patch.guide !== undefined) this.view.guide = patch.guide; // 5.0
    Object.assign(this.store.data.settings, patch);
    this.store.save();
    this.applySettings();
    if ('theme' in patch || 'clock' in patch) this.screenFx(); // 4.0.2: day or night changed: the land behind follows at once
    this.unlock();
    this.sfx.click();
    this.ui.renderSettings(this.store.data.settings, this.native.version, __PRIVACY_URL__, this.native.adChoicesRequired(), this.stars());
    this.reminderRow(); // 2.0.1 NATIVE
  }

  /** Opens the e-mail app so that a player (or a tester) can send a remark or a bug. */
  private feedback(): void {
    const d = this.store.data;
    const info = `Fletch ${this.native.version} · ${t('feedback.level', { n: d.level })} · ${navigator.language || ''}`;
    this.native.mail(FEEDBACK_EMAIL, t('feedback.subject'), `${t('feedback.body')}\n\n\n---\n${info}`);
  }

  private howTo(): void {
    this.ui.modal({
      title: t('howto.title'),
      html: howToHtml(this.inks.theme.dirs, this.store.data.level), // 5.0: as moving pictures
      cls: 'long',
      actions: [{ label: t('common.ok'), kind: 'primary', run: () => {} }],
      onDismiss: () => {},
    });
  }

  /** The number for the games over the net: asked once, erased at the server and here; the « yes » for those games goes with it. */
  private askForget(): void {
    this.ui.modal({
      title: t('kn.forget'),
      body: t('kn.forget.ask'),
      actions: [
        {
          label: t('common.erase'),
          kind: 'danger',
          run: () => void forget().then((ok) => {
            if (!ok) return this.ui.toast(t('kn.forget.fail'), 3400);
            const net = this.store.data.duel.net;
            net.ok = false;
            net.kept = [];
            net.met = [];
            this.store.flush();
            if (this.ui.current === 'settings') this.openSettings();
            this.ui.toast(t('kn.forget.done'), 2600);
          }),
        },
        { label: t('common.cancel'), run: () => {} },
      ],
      onDismiss: () => {},
    });
  }

  private askReset(): void {
    this.ui.modal({
      title: t('settings.reset'), sign: 'again',
      body: t('settings.reset.ask'),
      actions: [
        {
          label: t('common.erase'),
          kind: 'danger',
          run: () => {
            this.store.reset();
            this.applySettings();
            this.showHome();
          },
        },
        { label: t('common.cancel'), run: () => {} },
      ],
      onDismiss: () => {},
    });
  }

  /** Back button. Returns false when the app itself should close. */
  private back(): boolean {
    if (closeShow()) return true; // 5.0: a film or a set over the page
    if (closeAge()) return true; // 5.0
    if (this.ui.modalOpen) {
      this.ui.closeModal(true);
      return true;
    }
    if (this.play && this.play.rush && !this.play.rush.ended && this.ui.current === 'game') {
      this.leave(); // 2.0.1 DYNAMIC: Blitz asks before leaving
      return true;
    }
    if (this.chooser) {
      // 4.0: the choice is made with its button. 4.0.1: opened from the home screen, « back » closes it and changes nothing.
      if (this.panel) {
        this.chooser.close();
        this.chooser = null;
      }
      return true;
    }
    if (this.mode3.active) {
      this.mode3.leave(); // 4.0
      return true;
    }
    if (this.duel.active) {
      this.duel.back(); // 5.0
      return true;
    }
    if (this.ui.current === 'fans') {
      if (document.getElementById('scr-fans')?.dataset.page === 'long') this.long.back();
      else this.fans.back(); // 5.0
      return true;
    }
    if (this.kart.active) {
      this.kart.goBack(); // 5.0
      return true;
    }
    if (this.isle.active) {
      this.isle.back(); // 5.0
      return true;
    }
    if (this.ui.levelsBack(this.store.data)) return true; // 2.0: journey: world levels -> map
    if (this.cards.active) {
      this.cards.back(); // 3.0
      return true;
    }
    if (this.comeBack()) return true; // 3.0
    if (this.ui.current !== 'home') {
      this.showHome();
      return true;
    }
    return false;
  }

  // ---- playing ------------------------------------------------------------

  /** 2.1: starts a hidden picture board; a number that names no picture (a friend's code) changes nothing. */
  private beginPicture(id: number): void {
    if (!this.pics.open(id)) {
      this.friend = null;
      this.ui.toast(t('social.friend.bad'));
    }
  }

  /** 3.0: somebody new goes on: to the heart when nothing is finished yet, else to the next level. */
  /** 4.0: how hard the player wants his levels (0 to 3; 1 when he has not chosen). */
  private hard(): number {
    const h = this.store.data.settings.hard;
    return h === 0 || h === 2 || h === 3 ? h : 1;
  }

  /** 4.0: the player has chosen the plain style. */
  private pure(): boolean {
    return this.store.data.settings.style === 'pure';
  }

  /** 4.0: the player has chosen the view in 3D. */
  private in3d(): boolean {
    return this.store.data.settings.view === '3d';
  }

  /**
   * 4.0: the page where the player chooses his style and his view. 4.0.1: `then`: where the flat game goes on after
   * the choice (the next level, after the first win); without it the home screen. In 3D the first egg or ball comes.
   */
  private askStyle(then?: () => void, panel = false): void {
    const s = this.store.data.settings;
    this.chooser?.close();
    this.panel = panel;
    // 4.0.1: a new player is asked his style only (one tap, two pictures); the 3D is shown to him a little later
    // (offer3d). Who comes from an older version sees style and view on one page: the views are what is new for him.
    const lone = !panel && this.store.data.level <= OFFER_3D_AFTER && !this.played3d();
    if (!panel) interrupted(this.store.data);
    this.chooser = chooseStyle(
      this.appRoot,
      { style: s.style ?? 'family', view: s.view ?? '2d', hard: panel ? this.hard() : undefined, lone, little: !lite() && !BRIDGE },
      () => {
        this.unlock();
        this.sfx.click();
      },
      (style, view, hard, little) => {
        this.chooser = null;
        Object.assign(s, { style, view });
        if (hard !== undefined) s.hard = hard;
        if ((!lone && !panel) || view === '3d') this.store.data.seen.offer3d = true; // 4.0.1: he has seen the two views side by side
        this.store.save();
        this.applySettings();
        if (panel) return this.showHome(); // 4.0.1: from the home screen: back to it, nothing starts by itself
        if (little) return this.openLittle(); // 5.0
        if (view === '3d') this.mode3.start();
        else if (then) then();
        else this.showHome();
      },
    );
  }

  /** 4.0.1: the player has not chosen his style and view yet (and this is not a test that runs without that page). */
  private choiceDue(): boolean {
    return !this.store.data.settings.style && (!DEBUG || CHOOSE) && !this.chooser && mayInterrupt(this.store.data);
  }

  /** 4.0.1: an egg or a ball was opened or begun on this phone. */
  private played3d(): boolean {
    const d = this.store.data.d3;
    return d.family.level > 1 || d.pure.level > 1 || !!d.family.at || !!d.pure.at;
  }

  /**
   * 4.0.1: the 3D is shown once to a player who has not seen it: after his third level, when he knows the game (a new
   * player starts flat: that runs on every phone, and one question at a time is enough).
   */
  private offer3dDue(won: number): boolean {
    const s = this.store.data;
    return won >= OFFER_3D_AFTER && mayInterrupt(s) && !s.seen.offer3d && !!s.settings.style && !this.in3d() && (!DEBUG || CHOOSE) && !this.played3d();
  }

  /** ... a picture of what waits there, and two buttons. Tells whether the player went there. */
  private offer3d(): Promise<boolean> {
    const s = this.store.data;
    s.seen.offer3d = true; // asked once, whatever the answer
    interrupted(s);
    this.store.save();
    const pure = this.pure();
    return new Promise((done) => {
      this.ui.modal({
        cls: 'offer3d',
        art: `<span class="offer3d-art ${pure ? 'pure' : 'family'}"><i>${t('pic.new')} · ${t('mode.3d')}</i></span>`,
        title: t(pure ? 'pure.who' : 'egg.who'),
        body: t(pure ? 'pure.turn' : 'egg.turn'),
        actions: [
          {
            label: t(pure ? 'offer3d.try.ball' : 'offer3d.try.egg'), // 4.0.2: (was « Try it ») one egg: it is a try-out, and it says so
            kind: 'primary',
            run: () => {
              // (second round) a try-out: his view stays the flat one unless he goes on to a second egg. (With the
              // view changed at once, « back » landed on a home screen in 3D: where had the flat levels gone?)
              this.trial3d = true;
              this.mode3.start();
              done(true);
            },
          },
          { label: t('pic.later'), kind: 'ghost', run: () => done(false) },
        ],
        onDismiss: () => done(false),
      });
    });
  }

  private goOn(): void {
    if (this.in3d()) return this.mode3.start(); // 4.0
    this.begin('level', this.store.data.level, 0); // (4.0.2: a brand-new player too: level 1)
  }

  /**
   * Starts a board. `n`: level or picture number (2.1), `day`: day of a daily challenge.
   * 3.0: `flow`: it comes by itself after another one: a level slides in, the arrows of a picture drop onto its shape.
   */
  private begin(kind: BoardKind, n: number, day: number, flow = false): void {
    const prev = this.play; // 2.0.1 DYNAMIC: the same board again keeps its zoom
    const same = !!prev && !prev.rush && prev.kind === kind && prev.n === n && prev.day === day;
    this.rushStop(); // 2.0.1 DYNAMIC:
    this.fans.leave(); // 5.0
    this.stopAttract();
    this.ui.closeModal(false);
    this.winStars.off(); // (second round) whatever starts this board: the stars of the last win never stay over it
    const special = this.store.data.settings.special !== false; // 2.0 PLAY
    // 4.0: the player's own choice of how hard; a friend's board is the friend's, always the usual one
    const fr = this.friend;
    const friendly = !!fr && fr.kind === kind && fr.n === n;
    const hard = kind === 'level' && !friendly ? this.hard() : 1;
    const level = kind === 'picture' ? makePicture(n) : kind === 'level' ? journeyLevel(n, special, toStep(hard), friendly ? (fr.grown ? 1 : Infinity) : this.store.data.newFrom) : dailyLevel(day, special, friendly ? 1 : stepOf(this.store.data, 'daily'));
    const board = new Board(level);
    // 5.0: what the difficulty changes on the board itself; a friend's board is played as he played it
    const step: Step = friendly ? 1 : kind === 'level' ? toStep(hard) : stepOf(this.store.data, kind === 'daily' ? 'daily' : 'pictures');
    const rules = RULES[step];
    board.zen = this.store.data.settings.zen; // 2.0 PLAY
    const seen = this.store.data.seen;
    this.play = {
      kind,
      n,
      day,
      level,
      board,
      hearts: rules.hearts,
      step,
      most: rules.hearts,
      mistakes: 0,
      combo: 0,
      lastOk: 0,
      start: Date.now(),
      live: kind === 'daily' && day === this.today(),
      freeHint: rules.freeHint,
      total: level.arrows.length,
      gone: [],
      key: kind === 'picture' ? '' : `${kind} ${kind === 'level' ? n : day} ${special ? 1 : 0}${hard === 1 ? '' : ' h' + hard}${kind === 'daily' && step !== 1 ? ' s' + step : ''}`, // 3.0; 4.0: a board of another hardness is another board
      hard,
      done: false,
      won: false,
      over: false,
      guide: kind === 'level' && n === 1 && !painted(this.store.data), // 3.0: the heart has taught the rule
      tune: this.tuneOf(kind, n, day, level), // 3.0
    };
    if (kind === 'picture' && n === HEART && brandNew(this.store.data, true) && !this.store.data.picRun) this.play.coach = COACHED; // 3.0 (4.0.2: only when he opens the heart himself before any level)
    // (second round) the very first board of a new player: the name of the game, the meadow of the first world (set
    // here, before the screen is shown: the land is chosen at that moment)
    // (also when he left it and comes back to it, or when it comes back by itself after his first level: it is still
    // his first board, in the same place under the same name, until it is painted or he is past his first levels:
    // it comes back by itself after levels 1 to 3, see comesNext)
    // (4.0.2, third round: `level <= 6`, it was 4) the heart comes again after the levels 3 to 5 while it is not painted
    // (flow.ts): it is the same mystery picture in the same meadow then, not « Picture 1 » in the room of the pictures
    const firstEver = kind === 'picture' && n === HEART && !(this.store.data.pics[String(HEART)] > 0) && this.store.data.level <= 6;
    this.play.firstEver = firstEver;
    this.joinFriend(this.play); // 2.0.1 PROGRESS, 2.1: its own method, for pictures too
    if (this.play.friend || this.play.trial) this.play.key = ''; // 3.0: a friend's challenge starts from the beginning
    const kept = this.runOf(this.play);
    this.pics.begun(kind === 'picture' ? n : 0); // 3.0: clay toys
    if (kind === 'picture') this.comingWorld();
    this.trace(`begin ${kind} ${kind === 'daily' ? day : n}: ${level.w}x${level.h}, ${level.arrows.length} arrows`);
    this.ui.show('game');
    this.ui.note(null); // 2.0: journey
    this.screenFx();
    this.focus(true); // 4.0.2
    // (second round) the very first board of a new player has the name of the game, not « Picture 1 » (« Level 1 » came after it: odd)
    this.ui.setHud(kind === 'picture' ? (firstEver ? t('pic.hud.first') : t('pic.hud', { n })) : kind === 'level' ? t('home.level', { n }) : t('home.daily'), kind === 'level' ? level.difficulty : kind === 'daily' && level.arrows.length >= 30 ? 'hard' : null, kind === 'level' && n === 1 && !flow && brandNew(this.store.data, true)); // 2.1: the daily board says so too
    this.ui.endless = board.zen; // 3.0: no hearts are lost
    this.view.guide = this.store.data.settings.guide !== false && this.store.data.settings.hard !== 3; // 5.0
    // (second round) the first two times a level has flames beside its name, a line says what they mean
    const told = this.store.data.seen;
    if (kind === 'level' && (level.difficulty === 'hard' || level.difficulty === 'expert') && (told.flames ?? 0) < 2 && !friendly) {
      told.flames = (told.flames ?? 0) + 1;
      this.store.save();
      this.ui.note(t('flame.tip'), 3600, 'mission');
    }
    this.ui.setHearts(rules.hearts, false, rules.hearts);
    this.view.noPeek = !rules.peek;
    this.ui.setProgress(0);
    this.ui.setFresh(true); // 3.0
    this.refreshHints();
    this.view.setDim(1);
    this.view.setInteractive(true);
    // 3.0: no strip on a board the player chose; the button that leaves a picture for later only when it came by itself.
    this.strip.hide();
    if (!same) this.last = null;
    this.ui.setSkip(flow && kind === 'picture');
    let tip: string | null = null;
    if (this.play.guide || this.play.coach) tip = t('tut.1');
    else if (kind === 'level' && n === 2 && !seen.blocked) tip = t('tut.2');
    else if (level.w >= 12 && !seen.zoom && kind !== 'picture') {
      tip = t('tut.3');
      seen.zoom = true;
      this.store.save();
    } else if (kind === 'level' && rules.peek && !seen.peek && (n === 3 || (n > 3 && n % 4 === 0)) && (seen.peekTold ?? 0) < 3) {
      // Shown now and then until the player has tried it once. 4.0.1: three times at most: after that it only was in the way.
      tip = t('tut.4');
      if (!same) {
        seen.peekTold = (seen.peekTold ?? 0) + 1;
        this.store.save();
      }
    }
    if (this.play.friend) tip = this.progress.friendBanner(this.play.friend, !!this.play.trial, this.play.newcomer); // 2.0.1 PROGRESS
    this.ui.banner(tip);
    this.bubble = 0;
    this.layout();
    // 2.1: the first board of a new world: its name over its landscape for a moment, then the board comes in.
    const w = worldOf(n);
    // 3.0: level 1 too, when its world has a film: it comes right after the heart, the first board of all.
    // 4.0.2: not for the very first board of a brand-new player: he plays at once (the film of the meadow came after
    // the heart before; now level 1 is the first thing he sees)
    const arrival = kind === 'level' && (n > 1 || hasFilm(themeOf(w).id, this.store.data.settings.theme)) && n === firstLevel(w) && !same && n === this.store.data.level && !this.play.friend && !this.play.trial && !kept && !(n === 1 && brandNew(this.store.data, true));
    this.ui.arrived();
    this.film?.stop();
    // 3.0: a world in 3D opens with a film that ends on the picture behind the board.
    const mode = this.store.data.settings.theme;
    const flight = arrival && hasFilm(themeOf(w).id, mode);
    const wait = !arrival ? (flow && kind === 'picture' ? SHAPE_MS : 0) : flight ? FILM_S * 1000 : ARRIVE_MS - 250;
    this.view.brisk = kind !== 'picture'; // 3.0
    this.view.load(level, board, { keep: same, wait, slide: flow && !arrival && kind === 'level', flow }); // 2.0.1 DYNAMIC:
    this.makeRoom(); // 3.0: for this board, no longer for the last one
    if (arrival) {
      this.ui.arrive(t('journey.world.num', { n: w }), worldName(w), (BRIDGE && sceneryFace(themeOf(w).id, mode)) || themeOf(w).emoji, flight ? FILM_S * 1000 - 250 : 0);
      this.play.start = Date.now() + (calm() ? 0 : wait);
      const here = this.play;
      const card = () => void (this.play === here && !here.coach && !here.done && this.specialCard(here)); // 3.0: the explanation waits until the land has been seen
      if (flight) this.openWorld(themeOf(w).id, mode, card);
      else window.setTimeout(card, calm() ? 0 : wait);
      window.setTimeout(() => this.sfx.unlock(), 120);
    } else if (kind === 'level' && worldOf(n + 1) !== w && hasFilm(themeOf(worldOf(n + 1)).id, mode)) void readyFilm(themeOf(worldOf(n + 1)).id, mode);
    this.resumePicture(this.play); // 2.1
    if (kept) this.resumeBoard(this.play, kept); // 3.0
    this.backButton(this.play); // 3.17
    // 3.0: the music of the board; a picture left halfway goes on with the next note.
    const gone = this.play.total - board.remaining;
    this.sfx.box.start(this.play.tune ?? null, gone, flow);
    this.music.board(flow); // 5.0
    if (gone) this.ui.setFresh(false);
    if (this.play.guide || this.play.coach) {
      this.view.pointer = !!this.play.coach || !(this.store.data.stars['1'] > 0); // 2.1: a new player sees where to tap
      this.view.setHint(board.bestHint());
    }
    emit({ type: 'start', kind, n, day });
    if (!this.play.coach && !arrival) this.specialCard(this.play); // 2.0 PLAY; 2.1: a newcomer first learns the one rule of the game
  }

  /** 5.0: a board of free play, of the arrow of gold, of the run with one heart, a floor of the tower (what it is: mode-fans.ts). */
  private beginFan(run: FanRun): void {
    const prev = this.play;
    const same = !!prev?.fan && !!run.key && prev.fan.key === run.key;
    this.rushStop();
    this.fans.stop();
    this.stopAttract();
    this.ui.closeModal(false);
    this.winStars.off();
    this.friend = null;
    const { level } = run;
    const board = new Board(level);
    const p: Play = {
      kind: 'fan',
      n: run.n,
      day: 0,
      level,
      board,
      hearts: run.hearts,
      most: run.most,
      mistakes: 0,
      combo: 0,
      lastOk: 0,
      start: Date.now(),
      live: false,
      freeHint: this.fans.hints(run),
      total: level.arrows.length,
      gone: [],
      key: run.key,
      done: false,
      won: false,
      over: false,
      guide: false,
      fan: run,
      tune: this.tuneOf('fan', run.n, run.n, level, run.land),
    };
    this.play = p;
    const kept = this.runOf(p);
    this.pics.begun(0);
    this.trace(`begin ${run.key || run.kind}: ${level.w}x${level.h}, ${level.arrows.length} arrows${kept ? ', goes on' : ''}`);
    this.ui.show('game');
    this.ui.note(null);
    this.screenFx();
    this.focus(true);
    this.ui.setHud(run.title, null);
    this.ui.endless = this.store.data.settings.zen && run.kind !== 'tower' && run.kind !== 'clean';
    this.view.guide = this.store.data.settings.guide !== false && stepOf(this.store.data, run.kind) < 3;
    this.ui.setProgress(0);
    this.ui.setFresh(!kept);
    this.refreshHints();
    this.view.setDim(1);
    this.view.setInteractive(true);
    this.strip.hide();
    this.last = null;
    this.ui.setSkip(false);
    this.ui.banner(null);
    this.bubble = 0;
    this.layout();
    this.ui.arrived();
    this.film?.stop();
    this.view.brisk = true;
    this.view.noPeek = false;
    const look = run.look ? (SETS.find((x) => x.id === run.look) ?? null) : null;
    this.view.setTheme(look ? this.wear(this.pure() ? 'pure' : themeOf(run.land).id, look) : this.inks.theme, this.inks.mono || run.mono);
    this.view.load(level, board, { keep: same, slide: run.slide && !kept, flow: run.slide });
    this.makeRoom();
    if (kept) this.resumeBoard(p, kept);
    this.sfx.box.start(p.tune ?? null, p.total - board.remaining, run.slide);
    this.music.board(run.slide); // 5.0
    this.fans.begun(p);
    emit({ type: 'start', kind: 'fan', n: run.n, day: 0 });
    this.specialCard(p);
  }

  /** 5.0: a page of challenges is on the screen: the land behind it, no board. */
  private underPage(): void {
    this.rushStop();
    this.fans.leave();
    this.play = null;
    this.aside = null;
    this.stopAttract();
    this.view.setInteractive(false);
    this.screenFx();
  }

  /** 5.0: a board of the master journey, of the week or of the endless road (mode-long.ts). */
  private beginLong(run: LongRun, level: Level): void {
    const prev = this.play;
    const same = prev?.long?.key === run.key;
    this.rushStop();
    this.fans.leave();
    this.stopAttract();
    this.ui.closeModal(false);
    this.winStars.off();
    this.friend = null;
    const rules = RULES[run.step];
    const board = new Board(level);
    board.zen = this.store.data.settings.zen;
    const p: Play = {
      kind: 'fan', n: run.i + 1, day: 0, level, board, hearts: rules.hearts, most: rules.hearts, step: run.step,
      mistakes: 0, combo: 0, lastOk: 0, start: Date.now(), live: false, freeHint: rules.freeHint,
      total: level.arrows.length, gone: [], key: run.key, done: false, won: false, over: false, guide: false,
      long: run, tune: this.tuneOf('fan', run.i + 1, run.at, level, run.land),
    };
    this.play = p;
    const kept = this.runOf(p);
    this.pics.begun(0);
    this.trace(`begin ${run.key}: ${level.w}x${level.h}, ${level.arrows.length} arrows${kept ? ', goes on' : ''}`);
    this.ui.show('game');
    this.ui.note(null);
    this.screenFx();
    this.focus(true);
    this.ui.setHud(run.title, null);
    this.ui.endless = board.zen;
    this.ui.setHearts(rules.hearts, false, rules.hearts);
    this.ui.setProgress(0);
    this.ui.setFresh(!kept);
    this.refreshHints();
    this.view.setDim(1);
    this.view.setInteractive(true);
    this.view.noPeek = !rules.peek;
    this.strip.hide();
    this.last = null;
    this.ui.setSkip(false);
    this.backButton(p); // 3.17
    this.ui.banner(null);
    this.bubble = 0;
    this.layout();
    this.ui.arrived();
    this.film?.stop();
    this.view.brisk = true;
    this.view.load(level, board, { keep: same });
    this.makeRoom();
    if (kept) this.resumeBoard(p, kept);
    this.sfx.box.start(p.tune ?? null, p.total - board.remaining, false);
    this.music.board(false); // 5.0
    emit({ type: 'start', kind: 'fan', n: p.n, day: 0 });
    this.specialCard(p);
  }

  /** 5.0: an arrow of such a board has left: it is written down first, then it counts. */
  /** 5.0: the difficulty step a board is played at (for the statistics). */
  private stepNow(p: Play): number {
    return p.fan ? stepOf(this.store.data, p.fan.kind) : p.long ? p.long.step : (p.step ?? p.hard ?? 1);
  }

  private fanExit(p: Play, id: number): void {
    p.gone.push(id);
    this.fans.exit(p, id);
    if (p.done) return;
    if (p.hearts <= 0) {
      p.over = true;
      window.setTimeout(() => this.failed(p), 640);
    }
    this.keepBoard(p);
  }

  private fanWon(p: Play, quiet: boolean): void {
    this.strip.hide();
    this.forget(p);
    this.focus(false);
    this.store.data.ads.since++;
    const stars = Math.max(1, 3 - p.mistakes);
    this.trace(`won ${p.key}`);
    emit({ type: 'win', kind: 'fan', n: p.n, day: 0, stars, mistakes: p.mistakes, ms: Date.now() - p.start, first: false, live: false, step: this.stepNow(p) });
    this.fans.won(p, quiet);
  }

  /** 3.0: a picture stands before the first level of a world: its landscape and its film are fetched now, so that nothing is empty for a moment. */
  private comingWorld(): void {
    const n = this.store.data.level;
    const w = worldOf(n);
    if (n !== firstLevel(w)) return;
    const mode = this.store.data.settings.theme;
    new Image().src = sceneryUrl(themeOf(w).id, mode);
    if (hasFilm(themeOf(w).id, mode)) window.setTimeout(() => void readyFilm(themeOf(w).id, mode), 1500);
  }

  /** 3.0: the film of a new world, behind its name. The board comes in when the camera stands still, or at once when it cannot be shown. */
  private openWorld(id: string, mode: 'dark' | 'light', then: () => void): void {
    const asked = Date.now();
    let from = 0;
    this.film = playFilm(this.ui.backdropEl, id, mode, {
      begun: () => {
        from = Date.now();
        this.trace(`film ${id}: runs after ${Date.now() - asked} ms`);
        this.sfx.world(id);
        this.music.film(FILM_S - 0.1); // 5.0: where it lands, its band comes in
      },
      still: () => {
        this.trace(`film ${id}: still after ${Date.now() - asked} ms`);
        this.film = null;
        if (from && Date.now() - from < FILM_S * 1000 - 120) {
          // 5.0: tapped away: its sound goes with it, the band begins now (else its last chord rings on under the first bar)
          this.sfx.worldOff();
          this.music.film(0.12);
        }
        this.ui.arrived();
        this.view.hurry();
        window.setTimeout(then, 450);
      },
      failed: () => {
        this.trace(`film ${id}: not shown`);
        this.film = null;
        window.setTimeout(() => this.view.hurry(), 500);
        window.setTimeout(then, 1300);
      },
    });
  }

  /** 2.0 PLAY: the first time a kind of special arrow shows up, a short card explains it. */
  private specialCard(p: Play): void {
    const seen = this.store.data.seen;
    const kinds = p.level.special;
    const kind = kinds ? (['lock', 'fog', 'bomb', 'ice', 'ribbon', 'vane'] as const).find((k) => kinds.indexOf(k) >= 0 && !seen[k]) : undefined;
    if (!kind) return;
    seen[kind] = true;
    this.store.save();
    this.card(p, kind);
  }

  /** 3.4: the card of ice or of the weathercock once more, a moment after the first touch that went wrong on it. */
  private again(p: Play, kind: 'ice' | 'vane', wait: number): void {
    this.store.data.seen[kind === 'ice' ? 'iceTap' : 'vaneTap'] = true;
    this.store.save();
    window.setTimeout(() => {
      // (not over a win, a lost board, a pause or another page)
      if (this.play === p && !p.done && !p.over && !p.held && this.ui.current === 'game') this.card(p, kind);
    }, wait);
  }

  private card(p: Play, kind: 'lock' | 'fog' | 'bomb' | 'ice' | 'ribbon' | 'vane'): void {
    const played = Date.now() - p.start; // 2.1: reading the card does not count, what was played before does
    const go = () => {
      p.start = Date.now() - played;
    };
    this.ui.modal({
      title: t(`play.tut.${kind}.title`),
      body: t(`play.tut.${kind}.body`),
      art: specialArt(kind, this.inks.theme.dirs), // 5.0
      actions: [{ label: t('play.tut.ok'), kind: 'primary', run: go }],
      onDismiss: go,
    });
  }

  /** 2.0 PLAY: padlocks that opened, mystery arrows that showed up, bombs that ticked, defused or went off. */
  private afterExit(p: Play, a: Arrow, res: RemoveResult): void {
    if (res.cracked.length) {
      this.view.crack(res.cracked, res.thawed);
      if (res.thawed.length) this.sfx.iceBurst();
      else this.sfx.iceCrack();
    }
    if (res.turned.length) {
      this.view.turn(res.turned);
      this.sfx.vaneTurn();
    }
    if (res.unlocked.length && p.lockTip) this.banner(null); // 2.0.1 DYNAMIC: the padlock tip no longer applies
    for (const l of res.unlocked) {
      this.view.unlock(l, a);
      emit({ type: 'unlock' });
      window.setTimeout(() => this.sfx.opened(), calm() ? 0 : 400);
    }
    if (res.revealed.length) {
      this.view.reveal(res.revealed);
      emit({ type: 'reveal', count: res.revealed.length });
      window.setTimeout(() => this.sfx.reveal(), 90);
    }
    if (res.defused) {
      this.view.defuse(a);
      emit({ type: 'defuse' });
      window.setTimeout(() => this.sfx.defuse(), 120);
    } else if (res.ticked > 0 && res.exploded < 0) {
      let low = 99;
      for (const b of p.board.arrows) if (b && p.board.bombLeft[b.id] >= 0) low = Math.min(low, p.board.bombLeft[b.id]);
      if (low <= 3) window.setTimeout(() => this.sfx.tick(low), 110);
    }
    if (res.exploded >= 0 && !p.done) {
      p.over = true;
      this.view.explode(res.exploded);
      this.sfx.boom();
      this.native.haptic('bump');
      window.setTimeout(() => this.failed(p, 'bomb'), calm() ? 500 : 950);
    }
  }

  /** The button under the board. On a picture that is well under way it asks first. */
  /**
   * 4.0.1 (second round): the board is won at this very moment: its last arrow is still flying, or its stars are on the
   * screen. The buttons « restart » and « pause » do nothing then (a quick finger on « restart » threw the win away,
   * or left the stars standing over a board that had begun again).
   */
  private winning(p: Play | null): boolean {
    // (last round) ... or its result card is on its way: a tap on one of the two buttons right after the last arrow
    // took the card away for good (the daily board, a picture, a level with a chest or a trophy)
    // (never longer than CARD_MS: a card that did not come must not leave the two buttons dead)
    return !!p && p.done && !p.over && !p.rush && (!p.won || this.winStars.up || (!!p.card && Date.now() - p.card < CARD_MS));
  }

  /** In the moment of a win a tap on « restart » or « pause » only brings the result card of a picture sooner. */
  private inWin(p: Play | null): boolean {
    if (!this.winning(p)) return false;
    if (p && p.card && p.kind === 'picture') this.pics.hasten();
    return true;
  }

  private askRestart(): void {
    const p = this.play;
    const share = this.view.paint ? this.view.paint.share : 0;
    // 4.0.1: any board that is under way asks first (the button sits right beside the hint: a slip of the finger
    // must not cost a long board). A Blitz board, a lost one and a fresh one start again at once.
    const picture = !!p && p.kind === 'picture';
    // (second round) in the second of a win the next board is on its way: the button does nothing (the level began
    // again under the stars, and they stayed there)
    if (this.inWin(p)) return;
    const under = !!p && !p.done && !p.over && !p.rush && (picture ? share >= 0.2 : p.gone.length >= 3);
    if (!p || !under) {
      this.restart();
      return;
    }
    if (this.ui.modalOpen) return;
    this.ui.modal({
      title: t('pic.again.title'), sign: 'again',
      body: picture ? t('pic.again.body', { n: Math.round(share * 100) }) : undefined,
      actions: [
        { label: t('rush.quit.stay'), kind: 'primary', run: () => undefined },
        { label: t('game.restart'), kind: 'ghost', run: () => this.restart() },
      ],
      onDismiss: () => undefined,
    });
  }

  /** 2.1: keeps the picture in play as it is now, so that leaving (or a phone call) loses nothing. */
  private keep(p: Play, gone = -1): void {
    if (gone >= 0) p.gone.push(gone);
    if (p.kind !== 'picture') return this.keepBoard(p); // 3.0
    if (p.friend) return;
    const s = this.store.data;
    const run = s.picRun && s.picRun.id === p.n ? s.picRun : { id: p.n, gone: [], hearts: 0, mistakes: 0, secs: 0, helped: false };
    if (gone >= 0) run.gone.push(gone);
    run.hearts = p.hearts;
    run.mistakes = p.mistakes;
    run.secs = Math.round((Date.now() - p.start) / 1000);
    run.helped = !!p.helped;
    s.picRun = run.gone.length ? run : null;
    this.store.save();
  }

  /** 3.0: the same for a level and a daily challenge. A lost board is not kept, nor one where nothing has happened. */
  private keepBoard(p: Play): void {
    if (!p.key) return;
    const s = this.store.data;
    const rest = s.runs.filter((r) => r.key !== p.key);
    const bombs: [number, number][] = [];
    for (const a of p.board.arrows) if (a && p.board.bombLeft[a.id] >= 0) bombs.push([a.id, p.board.bombLeft[a.id]]);
    const run = { key: p.key, total: p.total, gone: p.gone.slice(), hearts: p.hearts, mistakes: p.mistakes, secs: Math.round((Date.now() - p.start) / 1000), bombs, back: p.backs };
    s.runs = p.gone.length && !p.over && p.hearts > 0 && p.board.remaining ? [run, ...rest].slice(0, 5) : rest;
    this.store.save();
  }

  /** 3.0: the board that was left halfway, if it is still the same one. */
  private runOf(p: Play): BoardRun | undefined {
    return p.key ? this.store.data.runs.find((r) => r.key === p.key && r.total === p.total) : undefined;
  }

  /** 3.0: a level left halfway goes on where it was: its arrows leave again in the same order, without a sound. */
  private resumeBoard(p: Play, run: BoardRun): void {
    for (const id of run.gone) {
      if (!p.board.get(id) || !p.board.canLeave(id) || p.board.remaining <= 1) break;
      p.board.remove(id);
      p.gone.push(id);
    }
    for (const [id, left] of run.bombs) if (p.board.get(id) && left > 0) p.board.bombLeft[id] = left;
    p.hearts = Math.max(1, Math.min(p.most ?? HEARTS, run.hearts));
    p.mistakes = run.mistakes;
    p.backs = run.back; // 3.17: not a second one by leaving and coming back
    p.start = Date.now() - run.secs * 1000;
    this.ui.setHearts(p.hearts, false, p.most);
    this.ui.setProgress(1 - p.board.remaining / p.total);
    this.backButton(p);
    this.trace(`${p.key} goes on at ${p.total - p.board.remaining}/${p.total}`);
  }

  /** 2.1: a picture left halfway goes on where it was. */
  private resumePicture(p: Play): void {
    const run = this.store.data.picRun;
    if (p.kind !== 'picture' || !run || run.id !== p.n) return;
    if (p.friend) return; // a friend's challenge starts from the beginning
    for (const id of run.gone) {
      const a = p.board.get(id);
      if (!a || !p.board.probe(id).free || p.board.remaining <= 1) break;
      p.board.remove(id);
      p.gone.push(id); // 3.0
      this.view.paint?.fill(a.cells);
    }
    p.hearts = Math.max(1, Math.min(p.most ?? HEARTS, run.hearts));
    p.mistakes = run.mistakes;
    p.helped = run.helped;
    p.start = Date.now() - run.secs * 1000;
    this.ui.setHearts(p.hearts, false, p.most);
    this.ui.setProgress(1 - p.board.remaining / p.total);
    this.trace(`picture ${p.n} goes on at ${p.total - p.board.remaining}/${p.total}`);
  }

  /** 3.0: this board starts from the beginning the next time. */
  private forget(p: Play): void {
    this.store.data.runs = this.store.data.runs.filter((r) => r.key !== p.key);
  }

  private restart(): void {
    const p = this.play;
    if (p && p.kind === 'picture') this.store.data.picRun = null; // 2.1: from the beginning
    else if (p) this.forget(p); // 3.0
    if (p && p.fan) this.fans.again(p); // 5.0
    else if (p && p.long) this.long.again(p);
    else if (p && p.rush) this.beginRush(); // 2.0.1 DYNAMIC:
    else if (p) this.begin(p.kind, p.n, p.day);
  }

  private callT = 0;
  /** 5.0: the hint button is quiet; when the player has not found an arrow for a while it lights up. */
  private rouse(): void {
    window.clearTimeout(this.callT);
    this.ui.callHint(false);
    const p = this.play;
    this.callT = window.setTimeout(() => {
      if (!p || this.play !== p || p.done || p.over || p.rush || this.ui.current !== 'game') return;
      // 5.0: on « easy » the game shows an arrow that can go: nobody stays stuck, and one sees why it is that one
      if (p.step !== undefined && RULES[p.step].teach && !p.held) this.view.setHint(p.board.bestHint());
      else if (p.freeHint || this.store.data.hints > 0) this.ui.callHint(true);
    }, 9000);
  }

  private refreshHints(): void {
    this.rouse(); // 5.0
    const p = this.play;
    this.ui.setHintCount((p && p.freeHint ? 1 : 0) + this.store.data.hints);
  }

  private tap(id: number): void {
    const p = this.play;
    if (!p || p.done || p.over) return;
    if (p.rush && !this.rushRunning) return; // 5.0: 3, 2, 1: the board is not there yet
    this.unlock();
    this.rouse(); // 5.0
    if (p.held) return this.goAhead(p); // 3.0: on a paused board the first touch only goes on, no arrow leaves
    const a = p.board.get(id);
    if (!a) return;
    p.board.zen = this.store.data.settings.zen && !p.fan; // 2.0 PLAY
    if (p.board.isHidden(id)) {
      // 2.0 PLAY: an unrevealed mystery arrow is never a mistake.
      this.view.wobble(a);
      this.sfx.click();
      return;
    }
    if (p.board.iceLeft(id) > 0) {
      // Ice only rings: a touch on it is never a mistake.
      this.view.iceRing(a);
      this.view.why(id, p.board.crackers(id)); // 3.18: these crack it
      this.sfx.iceRing();
      // 3.4: the first time, the card comes once more, after the ones that crack it have flashed
      if (!this.store.data.seen.iceTap) this.again(p, 'ice', 1250);
      return;
    }
    const pr = p.board.probe(id);
    const dir = p.board.dirOf(id);
    const flying = a.vane ? { ...a, dir } : a; // a weathercock flies where it points now
    const tied = p.board.partner(id);
    if (p.board.canLeave(id)) {
      if (p.fan && !this.fans.allow(p, id)) return; // 5.0: wind and thread
      p.out = p.fan || p.rush ? undefined : { ids: tied >= 0 ? [id, tied] : [id], bombs: p.board.bombLeft.slice() }; // 3.17
      const res = p.board.remove(id);
      // 3.0: the tune first: nothing may come between the touch and the sound.
      const nth = p.total - p.board.remaining - 1;
      this.sfx.box.spot([0, 1, 0, -1][dir], [1, 0, -1, 0][dir]); // 3.0: heard from where it flies out
      if (tied >= 0) {
        // The ribbon: both leave in the same moment.
        const b = p.board.get(tied) as Arrow;
        const steps = p.board.probe(tied).steps;
        const more = p.board.remove(tied);
        for (const k of ['unlocked', 'revealed', 'cracked', 'thawed', 'turned'] as const) res[k] = [...res[k], ...more[k]];
        this.view.untie(a, b);
        this.view.exit(b, steps);
        this.sfx.ribbon();
      }
      const last = p.board.remaining === 0 && !p.rush; // 5.0
      const plan = p.tune ? this.sfx.box.tap(nth) : null;
      if (p.tune && plan) {
        const own = p.tune.from[nth];
        const color = this.view.noteColor(a);
        this.view.exit(flying, pr.steps, { color, pair: p.tune.from[nth + 1] - own > 1 }, last);
      } else this.view.exit(flying, pr.steps, undefined, last);
      const set = this.view.worn; // 5.0: its sound
      if (!this.view.paint) this.sfx.touch(set ? set.voice : '');
      if (last && !this.view.paint) this.sfx.finale();
      const now = performance.now();
      p.combo = now - p.lastOk < (p.rush ? RUSH_CHAIN_MS : 2600) ? p.combo + 1 : 0; // 2.0.1 DYNAMIC:
      p.lastOk = now;
      this.music.good(p.combo, 1 - p.board.remaining / p.total); // 5.0
      const paint = this.view.paint; // 2.1: on a picture the melody climbs with the painted share
      if (plan) {
        if (paint) this.sfx.brush(); // 3.0: the note is already on its way
      } else if (paint) this.sfx.paint(paint.share, p.total - p.board.remaining);
      else this.sfx.note(p.combo);
      if (plan) this.native.beat(plan.wait.map((x) => x * 1000)); // 3.0: the phone taps along with the song
      else if (last) this.native.beat([0, 90, 210]);
      else if (p.combo > 0 && (p.combo + 1) % 5 === 0) this.native.beat([0, 70]);
      else this.native.haptic('tap', set ? set.voice : '');
      // 2.0.1 DYNAMIC: the combo note escalates at ×5, ×10, ×15 (colour, size and a brighter sound).
      const chain = p.combo + 1;
      const tier = Math.min(4, Math.floor(chain / 5) + 1);
      if (chain >= 5 && chain % 5 === 0 && !paint && !plan) this.sfx.combo(tier - 1); // 2.1: not over a melody
      if (p.combo >= 2 && this.store.data.settings.praise !== false) {
        const step = chain % 5 === 0 && chain >= 5;
        this.ui.note(t('journey.combo', { n: chain }), step ? 1900 : 1500, `combo c${tier}${step ? ' big' : ''}`); // 2.0: journey
      }
      if (chain >= 5 && chain % 5 === 0 && !last) this.view.wave(a.cells[0] % p.level.w, Math.floor(a.cells[0] / p.level.w)); // 5.0
      if (p.rush) this.rushScore(p); // 2.0.1 DYNAMIC:
      if (p.fan) this.fanExit(p, id); // 5.0
      emit({ type: 'exit', combo: p.combo, kind: p.kind, step: this.stepNow(p) });
      this.afterExit(p, a, res); // 2.0 PLAY
      if (!p.fan) this.ui.setProgress(1 - p.board.remaining / p.total);
      this.ui.setSkip(false); // 3.0
      this.ui.setFresh(false); // 3.0
      if (p.fan) {
        if (p.over || p.done) return;
      } else if (p.board.remaining) {
        if (tied >= 0) p.gone.push(id);
        this.keep(p, tied >= 0 ? tied : id); // 2.1
      }
      this.backButton(p); // 3.17
      // 3.0: who plays on wants to see this level and its hearts. 4.0.2: from his first arrow on (it was the second:
      // a reviewer who played: « the old result still sits on the board I am playing »)
      if (p.gone.length >= 1) this.strip.hide();
      if (p.board.remaining === 0) {
        p.done = true;
        this.ui.banner(null);
      } else if (p.guide || (p.coach && --p.coach > 0)) {
        if (p.total - p.board.remaining >= 2) this.view.pointer = false; // 2.1: the hand shows the first two taps
        this.view.setHint(p.board.bestHint());
      } else if (p.coach === 0) {
        p.coach = undefined; // 2.1: the newcomer goes on alone, with the score to beat still in view
        this.view.pointer = false;
        this.banner(p.friend ? this.progress.friendBanner(p.friend, false) : null);
        this.specialCard(p);
      }
      return;
    }
    // 3.4: the first touch on a weathercock that looks at a wall costs nothing: see where it can turn, read the card again
    if (a.vane && !pr.free && !p.rush && !this.store.data.seen.vaneTap) {
      this.view.bump(flying, pr.steps, pr.blocker);
      this.view.why(id);
      this.sfx.bump();
      this.native.haptic('bump');
      this.again(p, 'vane', 1250);
      return;
    }
    p.mistakes++;
    this.music.slip(); // 5.0
    if ((!this.store.data.settings.zen || (p.fan && (p.fan.kind === 'tower' || p.fan.kind === 'clean'))) && !p.rush) p.hearts--; // 2.0.1 DYNAMIC: (5.0: a tower without hearts would be none)
    p.combo = 0;
    this.ui.setFresh(false); // 3.0
    this.keep(p); // 2.1
    const locked = pr.free && p.board.locked(id);
    if (locked) {
      // 2.0 PLAY: the way is clear but the padlock is shut: shake in place, the key glows.
      this.view.lockBump(a);
      this.sfx.lock();
    } else {
      if (pr.free) {
        // Its own way is clear: the arrow on the same ribbon is what is held. Show that one and what stands before it.
        const other = p.board.probe(tied);
        this.view.bump(p.board.get(tied) as Arrow, other.steps, other.blocker);
        this.view.doubt([id]);
        this.view.why(tied, [tied, ...(p.board.iceLeft(tied) > 0 ? p.board.crackers(tied) : [])]); // 3.18
      } else {
        this.view.bump(flying, pr.steps, pr.blocker);
        this.view.why(id, tied >= 0 ? [tied] : []); // 3.18: the line to what is in the way
      }
      if (p.tune) {
        this.sfx.box.dull(); // 3.0: a dull pluck; the tune waits
        this.sfx.knock();
      } else this.sfx.bump();
    }
    this.native.haptic('bump');
    emit({ type: 'mistake', kind: p.kind, step: this.stepNow(p) });
    this.ui.note(null); // 2.0: journey
    if (p.rush) {
      this.rushMistake(p); // 2.0.1 DYNAMIC: −3 s, no hearts, no tips
      return;
    }
    this.strip.hide(); // 3.0: the hearts are what counts now
    if (p.fan) this.fans.slip(p); // 5.0
    else this.ui.setHearts(p.hearts, true, p.most);
    const seen = this.store.data.seen;
    if (locked && !p.lockTip) {
      p.lockTip = true;
      this.banner(t('play.lock.tip')); // 2.0 PLAY
    } else if (!seen.blocked) {
      seen.blocked = true;
      this.store.save();
      this.banner(t('tut.2'));
    }
    if (p.hearts <= 0) {
      p.over = true;
      window.setTimeout(() => this.failed(p), 640);
    }
  }

  /**
   * 2.0.1 DYNAMIC: a touch that could mean two blocked arrows: nothing fires, nothing is lost.
   * Both arrows glow; the first time, a banner asks to tap the wanted one again.
   */
  private doubtTap(a: number, b: number): void {
    const p = this.play;
    if (!p || p.done || p.over) return;
    this.unlock();
    if (p.held) return this.goAhead(p); // 3.0
    this.view.doubt([a, b]);
    this.sfx.click();
    const seen = this.store.data.seen;
    if (!seen.tap) {
      seen.tap = true;
      this.store.save();
      this.banner(t('tap.again'));
      window.setTimeout(() => {
        if (this.play === p) this.banner(null);
      }, 3200);
    }
  }

  /** 3.17: the button that takes the last arrow back: levels, boards of the day and the long journeys, Easy and Medium. */
  private backButton(p: Play): void {
    if (p.fan) return; // the gold riddles have their own, the wind its own button (mode-fans.ts)
    const step = p.long ? p.long.step : (p.step ?? p.hard ?? 1);
    const has = !p.rush && p.kind !== 'picture' && step <= 1 && !p.guide && !p.coach;
    this.ui.setUndo(has ? (p.backs ? 0 : 1) : null, !!p.out && !p.done && !p.over);
  }

  /** 3.17: the last move comes back (both arrows of a ribbon), its bombs get their tick back; the third star is gone. */
  private stepBack(): void {
    const p = this.play;
    if (!p || p.fan || !p.out || p.backs || p.done || p.over || this.ui.current !== 'game') return;
    if (p.held) this.goAhead(p);
    const { ids, bombs } = p.out;
    p.out = undefined;
    p.backs = 1;
    p.combo = 0;
    for (const id of ids) {
      const a = p.level.arrows.find((x) => x.id === id);
      if (!a) continue;
      p.board.restore(a);
      this.view.restore(id);
    }
    p.gone = p.gone.filter((id) => ids.indexOf(id) < 0);
    p.board.bombLeft.set(bombs);
    this.sfx.click();
    this.ui.note(t('fan.undone'), 2600);
    this.ui.setProgress(1 - p.board.remaining / p.total);
    this.keep(p);
    this.backButton(p);
  }

  /** All flying arrows have left the screen. */
  private settled(): void {
    const p = this.play;
    if (p && p.done && !p.won) {
      p.won = true;
      if (!p.rush) this.focus(false); // 4.0.2: the land is sharp again for the win
      if (p.rush) this.rushCleared(p); // 2.0.1 DYNAMIC:
      else this.won(p);
    }
  }

  /** `quiet` (4.0.1): the player is leaving while the last arrow still flies: the win is counted, nothing is shown. */
  private won(p: Play, quiet = false): void {
    this.afterPicture = p.kind === 'picture'; // 2.1: see adBreak
    if (!quiet && p.kind !== 'picture') this.music.win(); // 5.0: the band turns round (a picture sings its tune first)
    if (p.fan) return this.fanWon(p, quiet); // 5.0
    if (p.long) {
      this.strip.hide();
      this.forget(p);
      this.focus(false);
      this.store.data.ads.since++;
      this.trace(`won ${p.key}`);
      emit({ type: 'win', kind: 'fan', n: p.n, day: 0, stars: Math.max(1, Math.min(p.backs ? 2 : 3, 3 - p.mistakes)), mistakes: p.mistakes || (p.backs ? 1 : 0), ms: Date.now() - p.start, first: false, live: false, step: this.stepNow(p) });
      return this.long.won(p, quiet);
    }
    if (p.kind === 'picture') return this.pics.won(p); // 2.1
    this.strip.hide(); // 3.0
    this.forget(p); // 3.0
    const s = this.store.data;
    const levelBefore = s.level; // 2.1
    const stars = Math.max(1, Math.min(p.backs ? 2 : 3, 3 - p.mistakes)); // 3.17: a step back costs the third star
    this.trace(`won ${p.kind} ${p.kind === 'level' ? p.n : p.day} stars=${stars}`);
    const secs = Math.max(1, Math.round((Date.now() - p.start) / 1000));
    const starsBefore = this.stars();
    const trophiesBefore = earned(s);
    let bonus = false;
    let firstWin = false;
    let progressLines: string[] = []; // 2.0.1 PROGRESS
    if (p.kind === 'level' && !p.trial) { // 2.0.1 PROGRESS: a friend's level not reached yet saves nothing
      const key = String(p.n);
      const first = !((s.stars[key] ?? 0) > 0);
      firstWin = first;
      s.stars[key] = Math.max(s.stars[key] ?? 0, stars);
      if (p.n >= s.level) s.level = p.n + 1;
      if (first) {
        s.wins++;
        if (s.wins % 4 === 0 && s.hints < MAX_STOCK) {
          s.hints++;
          bonus = true;
        }
      }
    } else if (p.kind === 'daily' && !p.trial) {
      const key = String(p.day);
      const first = !((s.daily.done[key] ?? 0) > 0);
      firstWin = first;
      const prevStars = s.daily.done[key] ?? 0; // 2.0.1 PROGRESS
      s.daily.done[key] = Math.max(s.daily.done[key] ?? 0, stars);
      // 2.0.1 PROGRESS: streak with shield and repair (today's board, or yesterday's), score for the share card
      progressLines = this.progress.dailyWon(p.day, stars, prevStars, p.hearts, secs, first, p.live);
    }
    const chest = p.kind === 'level' && !p.trial ? this.progress.chestAfterWin(p.n) : null; // 2.0.1 PROGRESS
    s.ads.since++;
    if (p.kind === 'daily' && !p.trial) this.afterDailyWin(); // 2.0.1 NATIVE
    this.known();
    emit({
      type: 'win',
      kind: p.kind,
      n: p.n,
      day: p.day,
      stars,
      mistakes: p.mistakes || (p.backs ? 1 : 0), // 3.17: not a flawless board
      ms: Date.now() - p.start,
      first: firstWin,
      live: p.live,
      friend: !!p.friend, // 2.1
      step: this.stepNow(p),
    });
    if (!quiet) {
      this.view.celebrate();
      if (p.tune) this.sfx.box.cheer(0.04); // 3.0: in the key of the tune
      else if (!this.music.live) this.sfx.win();
      this.native.haptic('win');
    }
    const streakNow = this.streak(); // 2.0: journey
    const unlocked = newlyUnlocked(starsBefore, this.stars());
    const newest = unlocked.length ? unlocked[unlocked.length - 1] : null;
    const got = earned(s);
    const trophies = TROPHIES.filter((tr) => got.has(tr.id) && !trophiesBefore.has(tr.id));
    // 3.0: a picture that comes next by itself, or one that is only pointed at.
    const own = p.kind === 'level' && !p.trial;
    let coming = own ? comesNext(s, levelBefore, s.level) : 0;
    if (coming === HEART) {
      if (mayInterrupt(s)) interrupted(s);
      else coming = 0;
    }
    const open = own ? pointsAt(s, levelBefore, s.level) : 0;
    if (coming || open) s.seen.picAsk = true;
    this.store.save();
    if (quiet) return; // 4.0.1
    // 3.0: an ordinary level: no dialog. (The trophy of the very first level only goes on its shelf.)
    if (p.kind === 'level' && !p.friend && !chest && !trophies.some((tr) => tr.id !== 'first')) {
      this.flowOn(p, { n: p.n, stars, secs, gain: bonus ? '💡+1' : '', picture: open, palette: newest ? newest.id : '', usual: (p.hard ?? 1) === 1, solved: this.solved(p) }, coming);
      return;
    }
    // 3.0: next to a chest only what is new: the dialog must fit a small phone.
    const lines = chest && !p.friend ? [] : [
      p.mistakes ? t('win.mistakes', { n: p.mistakes }) : p.backs ? t('fan.undone') : t('win.perfect'),
      t('win.time', { t: clock(secs) }),
    ];
    if (bonus) lines.push(t('win.bonus'));
    lines.push(...progressLines); // 2.0.1 PROGRESS
    for (const u of unlocked) lines.push(t('win.unlock', { name: t('palette.' + u.id) }));
    for (const tr of trophies) lines.push(t('win.trophy', { name: this.trophyName(tr) }));
    const tryIt: ModalAction[] = newest
      ? [{ label: t('win.try'), keepOpen: true, run: () => this.change({ palette: newest.id }) }]
      : [];
    const offer = coming || open ? this.pics.offer(coming || open) : null; // 2.1: a hidden picture opened
    if (offer) lines.push(offer.line);
    const title = tuneLine(p.tune); // 3.0: what they have just played
    p.card = Date.now(); // 4.0.1 (last round)
    window.setTimeout(() => {
      if (this.play !== p) return;
      p.card = 0;
      // 2.0.1 PROGRESS: friend challenge result
      if (p.friend) {
        const o = this.progress.withChest(this.progress.friendModal(p, stars, secs, lines.slice(2)), chest);
        o.html = title; // 3.0
        this.ui.modal(o);
        return;
      }
      if (p.kind === 'level') {
        this.pics.show(this.progress.withChest({
          title: t('win.title'),
          stars,
          html: title, // 3.0
          art: offer ? offer.art : undefined, // 2.1: a new picture is the best thing to play next
          cls: offer ? 'has-pic' : undefined,
          lines,
          actions: [
            ...(offer ? [offer.action] : []),
            { label: t('win.next'), kind: offer ? undefined : 'primary', run: () => void this.next(p.n + 1) },
            ...tryIt,
            {
              label: t('win.share'),
              icon: ICON.share,
              keepOpen: true,
              run: () => this.victoryFilm(this.solved(p), t('home.level', { n: p.n }), secs, stars, this.progress.levelShare(p.n, stars, secs, (p.hard ?? 1) === 1)), // 2.0.1 PROGRESS: with a friend code
            },
            { label: t('win.home'), run: () => this.showHome() },
          ],
          onDismiss: () => this.showHome(),
        }, chest));
      } else {
        this.ui.modal({
          title: t('win.daily'),
          stars,
          html: title, // 3.0
          lines,
          actions: [
            { label: t('win.home'), kind: 'primary', run: () => this.showHome() },
            ...tryIt,
            {
              label: t('win.share'),
              icon: ICON.share,
              keepOpen: true,
              run: () => this.victoryFilm(this.solved(p), t('home.daily'), secs, stars, dailyShareText({ day: p.day, stars, hearts: p.hearts, secs, streak: p.live ? streakNow : 0 })), // 2.0: journey
            },
            { label: t('win.replay'), run: () => this.restart() },
          ],
          onDismiss: () => this.showHome(),
        });
      }
    }, 750);
  }

  // ---- 3.0: from one board to the next --------------------------------------

  /** An ordinary level is won: its stars for a moment, then the next board comes by itself, its result in the top bar. */
  private flowOn(p: Play, r: Result, coming: number): void {
    this.winStars.show(r.stars, p.mistakes || r.stars < 3 ? t('win.title') : t('win.perfect'), this.pure() ? '' : heroOf(this.store.data)); // 4.0.1: with a word; 5.0: with his toy
    for (let i = 0; i < r.stars && !calm(); i++) window.setTimeout(() => this.play === p && this.sfx.star(i), 390 + 130 * i); // 5.0: as they fall into place (css: z9-fall)
    window.setTimeout(() => {
      if (this.play === p) void this.comeNext(p, r, coming);
    }, calm() ? 700 : STARS_MS);
  }

  private async comeNext(p: Play, r: Result, coming: number): Promise<void> {
    this.winStars.off();
    if (!coming && this.offer3dDue(r.n) && (await this.offer3d())) return; // 4.0.1: he went to see the 3D
    // 4.0.2: who has left the heart for later has not been asked his style yet (the question comes after it): now
    if (!coming && r.n >= 3 && this.choiceDue()) await new Promise<void>((go) => this.askStyle(go));
    if (!coming) await this.adBreak({ kind: 'level', n: r.n + 1, day: 0 }); // never before a picture
    if (this.play !== p) return; // the player left, or a play link opened its board during the ad
    if (coming) this.begin('picture', coming, 0, true);
    else this.begin('level', r.n + 1, 0, true);
    this.last = r;
    this.showLast(STRIP_MS);
    // What is new is said in the little line under the bar; the title of the tune only when it changes.
    const tune = p.tune && document.querySelector('#banner.hidden') ? p.tune.tune.id : ''; // not behind a tip
    if (r.picture) this.ui.note(t('pic.win.opened'), 3200, 'mission');
    else if (r.palette) this.ui.note(t('win.unlock', { name: t('palette.' + r.palette) }), 3200, 'mission');
    else if (tune && tune !== this.toldTune && tuneTitle(tune)) this.ui.note('♪ ' + tuneTitle(tune), 2600); // (4.0.2: a tune without a title says nothing)
    this.toldTune = tune;
    if (!coming && !r.picture && !r.palette) window.setTimeout(() => this.play && this.tellSet(), 3300);
  }

  /** The result of the last level in the top bar. `ms` 0: the pause button asked for the bar: it speaks of this board, and stays. */
  private showLast(ms: number): void {
    const p = this.play;
    const r = ms ? this.last : null;
    if (!p) return;
    const actions: StripAction[] = [];
    if (r) {
      if (r.picture) actions.push({ id: 'picture', icon: ICON_PICTURE, label: t('pic.reveal'), told: true, run: () => this.click(() => this.pics.open(r.picture)) });
      else if (r.palette) actions.push({ id: 'colors', icon: ICON.colors, label: t('win.try'), told: true, run: () => this.change({ palette: r.palette }) });
      actions.push({ id: 'replay', icon: ICON.restart, label: t('win.replay'), run: () => this.click(() => this.begin('level', r.n, 0)) });
      actions.push({ id: 'share', icon: ICON.share, label: t('win.share'), run: () => this.click(() => this.victoryFilm(r.solved, t('home.level', { n: r.n }), r.secs, r.stars, this.progress.levelShare(r.n, r.stars, r.secs, r.usual !== false))) });
    } else if (p.kind === 'picture' && !p.friend) {
      actions.push({ id: 'next', icon: ICON.skip, label: t('home.level', { n: this.store.data.level }), run: () => this.click(() => this.begin('level', this.store.data.level, 0)) });
    }
    const { fan } = p; // 5.0
    const own = p.long;
    if (!ms && own) actions.push({ id: 'page', icon: ICON.grid, label: t('long.name'), run: () => this.click(() => this.long.pageOf(own)) });
    if (!ms && fan) actions.push({ id: 'page', icon: ICON.grid, label: t(fan.kind === 'shop' ? 'shop.title' : fan.kind === 'wind' || fan.kind === 'thread' ? fan.kind + '.name' : 'fan.' + fan.kind), run: () => this.click(() => this.fans.open(fan.kind)) });
    if (!ms && !p.friend && !p.trial) actions.push({ id: 'settings', icon: ICON.gear, label: t('settings.title'), run: () => this.click(() => this.stepAside(p)) });
    actions.push({ id: 'home', icon: ICON.home, label: t('win.home'), run: () => this.click(() => this.leave()) });
    const name = r ? t('home.level', { n: r.n }) : (document.getElementById('h-name') as HTMLElement).textContent;
    this.strip.show({
      stars: r ? r.stars : -1,
      gain: r ? r.gain : '',
      name: name ?? '',
      time: clock(r ? r.secs : Math.max(0, Math.round((Date.now() - p.start) / 1000))),
      actions,
      resume: ms ? undefined : { id: 'resume', icon: ICON.play, label: t('rush.quit.stay'), run: () => this.click(() => this.goAhead(p, true)) },
    }, ms);
  }

  /** The button at the top left: the clock stands still and the strip comes back, until the player goes on. */
  private pause(): void {
    const p = this.play;
    if (this.inWin(p)) return; // (second round) in the second of a win: nothing (it threw the player to the home screen)
    if (!p || p.rush || p.done || p.over) return this.leave();
    p.held = Date.now();
    this.showLast(0);
  }

  /** 3.0: the settings, from a pause. The board waits behind them (it is kept) and comes back with the back button. */
  private stepAside(p: Play): void {
    this.homeDemo();
    this.view.setInteractive(false);
    this.play = null;
    this.openSettings();
    this.aside = p;
  }

  private aside: Play | null = null;
  private dayLevel: { day: number; step: Step; level: Level } | null = null; // 5.0

  /** Back from the settings to the board, in its new language and colours. True: there was one. */
  private comeBack(): boolean {
    const p = this.aside;
    this.aside = null;
    if (!p || this.ui.current !== 'settings') return false;
    this.play = p; // the same board: no film of a new world, and its zoom stays
    if (p.fan) this.fans.again(p); // 5.0
    else if (p.long) this.long.again(p);
    else this.begin(p.kind, p.n, p.day);
    return true;
  }

  /** The player goes on after a pause: with the button, or with a touch on the board. */
  private goAhead(p: Play, button = false): void {
    if (!p.held && !button) return;
    if (p.held) p.start += Date.now() - p.held;
    p.held = 0;
    this.strip.hide();
  }

  private async next(n: number): Promise<void> {
    const p = this.play;
    await this.adBreak({ kind: 'level', n, day: 0 });
    if (this.play !== p) return; // 2.1: a play link opened its board during the ad
    this.begin('level', n, 0);
  }

  /** 5.0: what the age of the player means for advertisements (age.ts): none for a child, none as long as nobody knows; they wake up in silence for the others. */
  known(): void {
    const s = this.store.data;
    this.native.child = small(s);
    if (adsMayWake(s)) this.native.startAds(ageGroup(s) === 2);
  }

  /**
   * The break between two levels (or two Blitz runs). 3.0: first Google's question about ads, once, where the law asks for
   * it, and no ad right after it; else the ad when one is due.
   */
  private async adBreak(to: Omit<After, 'at'>): Promise<void> {
    const s = this.store.data;
    // 2.1: never right after a hidden picture: that moment belongs to the picture and to sharing it.
    if (this.afterPicture) {
      this.afterPicture = false;
      return;
    }
    if (BRIDGE) {
      // The site knows how often an ad may come; the game only knows where: between two boards, once the first ones are behind.
      if (wonAll(s) >= KIT_AFTER_WINS) await this.ad(() => this.native.interstitial(), false);
      return;
    }
    // 5.0: the year of birth, once, before anything of an advertisement wakes up; and no advertisement right after it
    if (this.native.mode === 'app' && ageAsks(s, wonAll(s)) && mayInterrupt(s)) {
      interrupted(s);
      const g = await askAge(s, () => this.store.flush(), () => this.sfx.click(), { must: true });
      this.trace('age: ' + (g ? 'answered' : 'closed'));
      this.known();
      return;
    }
    if (mayAsk(s) && mayInterrupt(s) && (await this.native.askConsent())) {
      interrupted(s);
      this.store.save();
      this.trace('consent: answered');
      return;
    }
    if (adDue(s, Date.now()) && mayInterrupt(s)) {
      s.ads.since = 0;
      s.ads.lastAt = Date.now();
      this.store.save();
      this.trace('ad break: start');
      // 3.0.2: after a real ad the shell loads the page afresh, and that page goes on with `to`. Where no ad came, or
      // an older shell keeps the page, the game goes on right here and the note is thrown away.
      keepAfter(to);
      this.store.flush();
      await this.ad(() => this.native.interstitial(), this.native.breakReady()); // 2.0.1 DYNAMIC:
      dropAfter();
      this.trace('ad break: done');
    }
  }

  private failed(p: Play, reason: 'hearts' | 'bomb' = 'hearts'): void {
    if (this.play !== p) return;
    emit({ type: 'fail', kind: p.kind, reason });
    this.sfx.box.rest(); // 3.0: the tune waits
    if (p.fan) return this.fans.failed(p, reason); // 5.0
    if (p.long) return this.long.failed(p, reason, () => this.restart()); // (no video here: no more ads than before)
    if (reason === 'hearts') this.sfx.fail();
    const actions = [];
    const web = this.native.gives; // 2.1: the same help, free, once per board
    // 2.1: a picture is never lost at the first try: its hearts come back once, for nothing.
    const gift = p.kind === 'picture' && reason === 'hearts' && !p.helped;
    const refill = () => {
      if (this.play !== p) return;
      p.helped = true;
      p.hearts = p.most ?? HEARTS;
      p.over = false;
      this.ui.setHearts(p.hearts, false, p.most);
      this.keep(p);
    };
    if (gift) actions.push({ label: t('links.free.hearts'), kind: 'primary' as const, run: refill });
    else if (!(BRIDGE && p.saved) && this.native.rewardedReady('heart')) {
      actions.push({
        label: AD + (reason === 'bomb' ? t(web ? 'links.free.moves' : 'play.bomb.continue') : t(web ? 'links.free.hearts' : 'fail.continue')),
        kind: 'primary' as const,
        run: () => {
          void this.ad(() => this.native.rewarded('heart')).then((ok) => {
            if (this.play !== p) return;
            this.trace('video for ' + (reason === 'bomb' ? 'bomb moves' : 'hearts') + ': ' + (ok ? 'earned' : 'not earned'));
            if (ok) {
              if (reason === 'bomb') {
                // 2.0 PLAY: five more moves for every bomb still on the board.
                for (const b of p.board.arrows) if (b && p.board.bombLeft[b.id] >= 0) p.board.bombLeft[b.id] += 5;
                p.out = undefined; // 3.17: not back to the counts of before
                this.view.endBlast();
              } else {
                // One video gives all the hearts back, not a single one.
                p.hearts = p.most ?? HEARTS;
                this.ui.setHearts(p.hearts, false, p.most);
              }
              p.saved = true;
              p.over = false;
              this.keep(p); // 3.0
            } else {
              this.ui.toast(t('ad.unavailable'));
              if (this.ui.current === 'game') this.failed(p, reason);
            }
          });
        },
      });
    }
    actions.push({ label: t('fail.retry'), kind: actions.length ? ('ghost' as const) : ('primary' as const), run: () => this.restart() });
    this.ui.modal({
      title: reason === 'bomb' ? t('play.bomb.title') : t('fail.title'), sign: reason === 'bomb' ? 'bomb' : 'heart',
      body: reason === 'bomb' ? t('play.bomb.body') : t('fail.body'),
      actions,
      onDismiss: gift ? refill : () => this.restart(),
    });
  }

  // ---- 2.0.1 DYNAMIC: Blitz ⚡ ----------------------------------------------
  // Rules in rush.ts, what is shown in rush-ui.ts. One run: a 3-2-1 start, then small boards one
  // after another on a 60 s clock that stops while the app is hidden or a dialog is open.

  /** 5.0: the page of the duel. */
  private openDuel(): void {
    this.under();
    this.duel.open();
  }

  /** 5.0: closes what lies over the screens (an egg, a duel, the island, a race). */
  private uncover(): void {
    if (!this.mode3?.active && !this.duel?.active && !this.isle?.active && !this.kart?.active) return;
    this.ui.closeModal(false);
    this.mode3.close(true); // 4.0
    this.duel.close();
    this.isle.close();
    this.kart.close();
  }

  /** 5.0: a duel, the island or the races come or go: the game behind them rests meanwhile. */
  private behind(on: boolean): void {
    if (on) {
      // (not when they go: the board that comes instead may have begun already)
      this.rushStop();
      this.play = null;
      this.stopAttract();
      this.ui.closeModal(false);
    }
    this.music.stepBack(on);
    this.view.rest(on);
    this.backdropFx.rest(on);
    this.snowFx.rest(on);
    restDeep(on);
  }

  /** 5.0: a page of its own comes: the home screen lies under it, and no other page. */
  private under(): void {
    if (this.ui.current !== 'home' || this.mode3.active || this.duel.active || this.isle.active || this.kart.active) this.showHome();
  }

  /** 5.0: the island of the toys. */
  private openIsle(): void {
    this.under();
    void this.isle.open();
  }

  /** 5.0: the races. */
  private openKart(go = true): void {
    this.under();
    void this.kart.open(go);
  }

  /** 5.0: the game for the littlest ones: straight there. The app comes back to it until a grown-up opens the lock. */
  private openLittle(): void {
    const S = this.store.data.isle.little;
    const on = (v: boolean) => {
      if (S.on === v) return;
      S.on = v;
      this.store.save();
    };
    this.under();
    on(true);
    void this.isle.open(null, 'little', () => on(false)).then((ok) => ok || on(false));
  }

  private openRush(): void {
    if (this.store.data.level < RUSH_UNLOCK) {
      this.ui.toast(t('rush.locked.toast'));
      return;
    }
    this.beginRush();
  }

  /** Home button of the game bars: a Blitz run asks first, everything else goes home. */
  private leave(): void {
    if (this.comeBack()) return; // 3.0
    const p = this.play;
    if (p && p.rush && !p.rush.ended && this.rushRunning && this.ui.current === 'game') {
      if (this.ui.modalOpen) return;
      this.ui.modal({
        title: t('rush.quit.title'), sign: 'blitz',
        body: t('rush.quit.body'),
        actions: [
          { label: t('rush.quit.stay'), kind: 'primary', run: () => this.rushResume() },
          { label: t('rush.quit.go'), kind: 'ghost', run: () => this.showHome() },
        ],
        onDismiss: () => this.rushResume(),
      });
      return;
    }
    this.showHome();
  }

  private beginRush(): void {
    this.rushStop();
    this.fans.leave(); // 5.0
    this.stopAttract();
    this.ui.closeModal(false);
    const s = this.store.data;
    const seed = (Math.random() * 0x7fffffff) | 0;
    const run = newRush(seed, s.settings.special !== false && s.seen.lock);
    const level = rushLevel(0, seed, run.locks);
    const board = new Board(level);
    const p: Play = {
      kind: 'level',
      n: 0,
      day: 0,
      level,
      board,
      hearts: HEARTS,
      mistakes: 0,
      combo: 0,
      lastOk: 0,
      start: Date.now(),
      live: false,
      freeHint: false,
      total: level.arrows.length,
      gone: [],
      key: '', // 3.0: a run in Blitz is not kept
      done: false,
      won: false,
      over: false,
      guide: false,
      rush: run,
    };
    this.play = p;
    this.strip.hide(); // 3.0
    this.ui.setSkip(false);
    this.ui.setUndo(null); // 3.17: none in Blitz
    this.view.brisk = false;
    this.friend = null; // 2.0.1 PROGRESS: a Blitz run ends any friend challenge
    this.trace(`begin rush: seed ${seed}`);
    this.ui.show('game');
    this.ui.note(null);
    this.ui.banner(null);
    this.screenFx();
    this.music.board(true); // 5.0
    this.ui.setHud('', null);
    this.ui.setProgress(0);
    rushHud(this.appRoot, run.left, 0, 1);
    this.view.setInteractive(false);
    this.view.setDim(0);
    this.layout();
    // 3, 2, 1, go: the board comes in on "go".
    const steps = ['3', '2', '1', t('rush.go')];
    let i = 0;
    const step = () => {
      if (this.play !== p) return;
      if (i < steps.length) {
        rushCount(this.appRoot, steps[i]);
        this.sfx.count(i === steps.length - 1);
        this.native.haptic('tap');
        i++;
        this.rushCountTimer = window.setTimeout(step, i === steps.length ? 420 : 620);
        return;
      }
      rushCount(this.appRoot, null);
      this.view.setDim(1);
      this.view.setInteractive(true);
      this.view.load(level, board);
      p.start = Date.now();
      this.rushRunning = true;
      this.rushLast = performance.now() + 350; // the arrows arrive first
      this.rushResume();
    };
    this.rushCountTimer = window.setTimeout(step, 250);
  }

  /** Top bar: clock, score and multiplier of the chain going on. */
  private rushHudNow(p: Play): void {
    const r = p.rush as RushState;
    const chainAlive = performance.now() - p.lastOk < RUSH_CHAIN_MS;
    rushHud(this.appRoot, r.left, r.score, rushMult(chainAlive ? p.combo + 2 : 1));
  }

  /** An arrow left: points for the chain it is part of. */
  private rushScore(p: Play): void {
    rushExit(p.rush as RushState, p.combo + 1);
    this.rushHudNow(p);
  }

  /** A refused tap: −3 s, the chain is lost. */
  private rushMistake(p: Play): void {
    const r = p.rush as RushState;
    const out = rushMistake(r);
    rushHit(this.appRoot);
    this.ui.note(t('rush.penalty'), 900, 'penalty');
    this.rushHudNow(p);
    if (out) this.rushEnd(p);
  }

  /** The board is clear and its arrows have left: time back, a burst, the next board slides in. */
  private rushCleared(p: Play): void {
    const r = p.rush as RushState;
    if (r.ended) return;
    rushCleared(r);
    this.view.clearBurst();
    this.sfx.cleared();
    this.native.haptic('win');
    this.ui.note(t('rush.clear'), 1100, 'bonus');
    rushBonus(this.appRoot);
    const level = rushLevel(r.index, r.seed, r.locks);
    p.level = level;
    p.board = new Board(level);
    p.total = level.arrows.length;
    p.done = false;
    p.won = false;
    this.ui.setProgress(0);
    this.view.load(level, p.board, { slide: true });
    this.rushLast = performance.now() + (calm() ? 0 : 300);
    this.rushHudNow(p);
  }

  private rushTick(): void {
    const p = this.play;
    const r = p ? p.rush : undefined;
    if (!p || !r || r.ended || !this.rushRunning) return;
    const now = performance.now();
    const dt = Math.min(250, now - this.rushLast);
    if (dt <= 0) return; // a new board is still coming in
    this.rushLast = now;
    if (document.hidden || this.ui.modalOpen || p.done) return;
    if (rushTick(r, dt)) {
      this.rushHudNow(p);
      this.rushEnd(p);
      return;
    }
    this.rushHudNow(p);
    const sec = Math.ceil(r.left / 1000);
    if (r.left <= RUSH_LOW_MS && sec !== this.rushSec) {
      this.rushSec = sec;
      this.music.tempo(1.07); // 5.0: the last ten seconds run
      this.sfx.clockTick(sec <= 3);
    } else if (r.left > RUSH_LOW_MS) this.music.tempo(1); // 5.0
  }

  /** Starts (or restarts) the clock loop; it stops whenever the app is hidden. */
  private rushResume(): void {
    const p = this.play;
    if (!p || !p.rush || p.rush.ended || !this.rushRunning || document.hidden || this.rushTimer) return;
    this.rushLast = Math.max(this.rushLast, performance.now());
    this.rushTimer = window.setInterval(() => this.rushTick(), 100);
  }

  private rushPause(): void {
    if (this.rushTimer) window.clearInterval(this.rushTimer);
    this.rushTimer = 0;
  }

  /** Leaves Blitz mode (home, another board, a new run): stops the clock and puts the hearts back. */
  private rushStop(): void {
    this.rushPause();
    window.clearTimeout(this.rushCountTimer);
    this.rushRunning = false;
    this.rushSec = 0;
    this.music.tempo(1); // 5.0
    rushHudOff(this.appRoot);
  }

  private rushEnd(p: Play): void {
    const r = p.rush as RushState;
    if (r.ended) return;
    r.ended = true;
    p.over = true;
    this.rushPause();
    this.view.setInteractive(false);
    const s = this.store.data;
    const before = s.rush.best;
    const trophiesBefore = earned(s);
    const record = r.score > before && r.score > 0;
    if (record) s.rush.best = r.score;
    s.rush.runs++;
    s.ads.since++; // a finished run counts like one win for the ad rule (ads only between runs)
    this.store.save();
    emit({ type: 'rush', score: r.score, boards: r.boards, combo: r.bestCombo, record });
    this.trace(`rush end: score ${r.score}, boards ${r.boards}, combo ${r.bestCombo}${record ? ', record' : ''}`);
    this.native.haptic('win');
    if (record) {
      this.sfx.win();
      this.view.celebrate();
    } else this.sfx.timeUp();
    const lines: string[] = [];
    const got = earned(s);
    for (const tr of TROPHIES) if (got.has(tr.id) && !trophiesBefore.has(tr.id)) lines.push(t('win.trophy', { name: this.trophyName(tr) }));
    window.setTimeout(() => {
      if (this.play !== p) return;
      this.ui.modal({
        title: t('rush.title'),
        html: rushResultHtml({ score: r.score, boards: r.boards, combo: r.bestCombo, best: s.rush.best, record, before }),
        lines,
        actions: [
          { label: t('rush.again'), kind: 'primary', icon: ICON.restart, run: () => void this.rushAgain() },
          {
            label: t('win.share'),
            icon: ICON.share,
            keepOpen: true,
            run: () => this.native.share(rushShareText(r.score)), // 2.1
          },
          { label: t('win.home'), run: () => this.showHome() },
        ],
        onDismiss: () => this.showHome(),
      });
    }, record && !calm() ? 900 : 500);
  }

  private async rushAgain(): Promise<void> {
    const p = this.play;
    await this.adBreak({ kind: 'rush', n: 0, day: 0 });
    if (this.play !== p) return; // 2.1
    this.beginRush();
  }

  private hint(): void {
    const p = this.play;
    if (!p || p.done || p.over || p.rush || (p.fan && !this.fans.hints(p.fan))) return; // 2.0.1 DYNAMIC: no hints in Blitz
    this.unlock();
    this.goAhead(p); // 3.0
    const cur = this.view.hint;
    if (cur >= 0 && p.board.get(cur) && p.board.canLeave(cur)) {
      this.sfx.hint();
      return;
    }
    if (p.fan && this.fans.stuck(p)) {
      this.sfx.click(); // 5.0: (the wind has to turn first: said, and no hint taken for it)
      return;
    }
    const s = this.store.data;
    if (p.freeHint) p.freeHint = false;
    else if (s.hints > 0) {
      s.hints--;
      this.store.save();
    } else {
      this.offerHints(p);
      return;
    }
    const best = p.fan ? this.fans.hintFor(p) : p.board.bestHint(); // 5.0
    this.view.setHint(best);
    this.view.bring(best); // 5.0: (it may lie outside of the picture)
    this.sfx.hint();
    emit({ type: 'hint' });
    this.refreshHints();
  }

  /** Test mode: asks for a rewarded video after a delay and reports the outcome. */
  testVideo(delaySeconds: number): void {
    let tries = 0;
    const attempt = () => {
      tries++;
      const ready = this.native.rewardedReady();
      this.trace(`test video: ready=${ready} try=${tries}`);
      if (!ready && tries < 20) {
        window.setTimeout(attempt, 3000);
        return;
      }
      void this.ad(() => this.native.rewarded('test')).then((ok) => this.trace('test video: ' + (ok ? 'earned' : 'not earned')));
    };
    window.setTimeout(attempt, delaySeconds * 1000);
  }

  /** 3.0.2: test mode: an ad break after a delay, as between two levels; the game goes on with the level of the player. */
  testBreak(delaySeconds: number): void {
    let tries = 0;
    this.native.startAds();
    const attempt = () => {
      tries++;
      const ready = this.native.breakReady();
      this.trace(`test break: ready=${ready} try=${tries}`);
      if (!ready && tries < 20) {
        window.setTimeout(attempt, 3000);
        return;
      }
      // 4.0: in the middle of the 3D journey the fresh page goes on with the egg
      keepAfter(this.mode3.active ? { kind: 'egg', n: this.store.data.d3[this.pure() ? 'pure' : 'family'].level, day: 0 } : { kind: 'level', n: this.store.data.level, day: 0 });
      this.store.flush();
      void this.ad(() => this.native.interstitial(), true).then(() => {
        dropAfter();
        this.trace('test break: the page was kept');
      });
    };
    window.setTimeout(attempt, delaySeconds * 1000);
  }

  /** 2.1: test mode: shares a picture after a delay, as a win dialog does (used on the emulator). */
  testShare(delaySeconds: number): void {
    window.setTimeout(() => {
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 1350;
      const g = c.getContext('2d') as CanvasRenderingContext2D;
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `hsl(${i * 37} 80% 60%)`;
        g.fillRect((i % 9) * 120, Math.floor(i / 9) * 135, 112, 127);
      }
      this.trace('test share: picture');
      this.native.shareImage(c.toDataURL('image/png'), t('home.tagline'));
    }, delaySeconds * 1000);
  }

  /** Test mode: the game plays itself (used to check the Android build on an emulator). */
  /** 5.0 test mode: what is open to this player after so many seconds: advertisements, the door to strangers on the page of the duel. */
  testDoors(delaySeconds: number): void {
    window.setTimeout(() => {
      this.openScreen('duel');
      window.setTimeout(() => {
        const s = this.store.data;
        const all = document.querySelectorAll('.du-card').length;
        this.trace(`test doors: group ${ageGroup(s)}, advertisements ${adsMayWake(s) ? 'awake' : 'asleep'}, doors to strangers ${all ? document.querySelectorAll('.du-card[data-do="net"]').length : '?'} of ${all}`);
      }, 4000);
    }, delaySeconds * 1000);
  }

  /** 5.0 test mode: the age is known from the start. */
  testAge(born: number): void {
    const g = groupOf(born);
    if (!g) return;
    this.store.data.age = { g, at: Date.now() };
    this.store.flush();
    this.known();
    this.trace('test age: group ' + g);
  }

  autoplay(delaySeconds: number, born = 0): void {
    window.setTimeout(() => {
      this.trace('autoplay: start at level ' + this.store.data.level);
      if (!this.play || this.play.done) this.begin('level', this.store.data.level, 0); // 3.0: a new player's heart is there already
      window.setInterval(() => {
        if (ageOpen()) {
          // it answers on the keys, like a player: one key at a time
          const typed = document.querySelector('.age-year')?.textContent?.length ?? 0;
          const k = born ? (typed < 4 ? String(born)[typed] : 'ok') : '';
          if (k) document.querySelector<HTMLElement>(`.age-veil [data-k="${k}"]`)?.click();
          return;
        }
        if (this.ui.modalOpen) {
          const b = document.querySelector('#sheet .mbtn.primary') as HTMLElement | null;
          if (b) b.click();
          return;
        }
        const p = this.play;
        if (p && !p.done && !p.over) this.tap(p.board.bestHint());
      }, 420);
    }, delaySeconds * 1000);
  }

  /** 4.0 test mode: the 3D journey of `style` (pure or family), playing by itself. */
  testEgg(style: string): void {
    window.setTimeout(() => {
      const s = this.store.data.settings;
      if (style === 'off') {
        // back to the flat game of the family style, as a player who took what the first page offers
        s.style = 'family';
        s.view = '2d';
        this.store.flush();
        this.applySettings();
        this.showHome();
        this.trace('test egg: off, the flat game');
        return;
      }
      s.style = style === 'family' ? 'family' : 'pure';
      s.view = '3d';
      this.store.save();
      this.applySettings();
      this.trace(`test egg: ${s.style}, level ${this.store.data.d3[s.style].level}, ${this.mode3.active ? 'already open' : 'opens'}`);
      if (!this.mode3.active) {
        this.showHome();
        this.mode3.start();
      }
      window.setInterval(() => {
        if (this.mode3.active) this.mode3.auto();
      }, 450);
    }, 1500);
  }

  /** 3.0 test mode: the first board of world `w`, with its film. */
  testWorld(w: number): void {
    window.setTimeout(() => {
      this.store.data.level = firstLevel(w);
      this.comingWorld();
      window.setTimeout(() => this.begin('level', this.store.data.level, 0), 2500);
    }, 1500);
  }

  /** 2.1: hooks of the tests, the screenshots and the trailer (window.__g, only with ?debug). */
  hooks(): Record<string, unknown> {
    const tap = (id: number) => this.tap(id);
    return {
      /** Starts picture `id` (no first card). */
      picture: (id: number) => {
        this.store.data.seen.pic = true;
        this.beginPicture(id);
      },
      /** Plays free arrows at once until that share of the picture is painted; 1 ends with the real finale. */
      solve: (fraction = 1) => this.pics.solve(fraction, tap),
      /** Plays one arrow every `ms` like a good player. */
      solveSlow: (ms = 450) => this.pics.solveSlow(ms, tap),
      album: () => this.pics.album(),
      /** Hands out ice, ribbon and weathercock on the journey (they are not yet spread). */
      kinds: (on = true) => (spread.on = on),
      /** Changes the save (settings and seen are merged) and goes home. */
      setSave: (patch: Partial<Save>) => {
        const d = this.store.data;
        const settings = { ...d.settings, ...(patch.settings ?? {}) };
        const seen = { ...d.seen, ...(patch.seen ?? {}) };
        this.store.replace(mergeSave({ ...d, ...patch, settings, seen }));
        this.applySettings();
        this.showHome();
      },
      /** The share card as a PNG data URL. */
      cardUrl: (id: number, stars = 3, secs = 72) => this.pics.cardUrl(id, stars, secs),
    };
  }

  private offerHints(p: Play): void {
    const ready = this.native.rewardedReady('hint');
    const web = this.native.gives; // 2.1: the same help, free, once per board
    this.ui.modal({
      title: t('hint.title'), sign: 'hint',
      body: ready || web ? t('hint.body') : t('hint.body') + ' ' + t('ad.unavailable') + stop(),
      actions: ready
        ? [
            {
              label: AD + t(web ? 'hint.added' : 'hint.watch', { n: HINTS_PER_VIDEO }),
              kind: 'primary',
              run: () => {
                void this.ad(() => this.native.rewarded('hint')).then((ok) => {
                  this.trace('video for hints: ' + (ok ? 'earned' : 'not earned'));
                  if (!ok) {
                    this.ui.toast(t('ad.unavailable'));
                    return;
                  }
                  this.store.data.hints = Math.min(MAX_STOCK, this.store.data.hints + HINTS_PER_VIDEO);
                  this.store.save();
                  this.ui.toast(t('hint.added', { n: HINTS_PER_VIDEO }));
                  this.refreshHints();
                  // only on the board still shown: a link, a notification or a shortcut may have opened another page during the video
                  if (this.play === p && this.ui.current === 'game' && !this.ui.modalOpen) this.hint();
                });
              },
            },
            { label: t('common.close'), run: () => {} },
          ]
        : [{ label: t('common.close'), kind: 'primary', run: () => {} }],
      onDismiss: () => {},
    });
  }
}

/** 3.0: the land behind the board of a day. */
const dailyTheme = (day: number) => (partyDay(day) ? PARTY_THEME : winterDay(day) ? WINTER_THEME : DAILY_THEME);

/** Seconds as 1:05. */
function clock(secs: number): string {
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

const root = document.getElementById('app');
if (root) {
  kitBefore(); // portals
  dressAll(); // 5.0: signs of clay instead of emoji
  const game = new Game(root);
  kitStart(game);
  mendGaps(DEBUG && location.search.includes('nogap')); // 3.0: very old web views
  window.setTimeout(() => {
    landed(); // 3.0: at the latest
    // 5.0: from now on the pictures tell whether this phone can follow (tests on machines without a chip keep everything)
    if (!DEBUG || location.search.includes('live')) watchStart();
  }, 1500);
  // 2.1: play/?daily opens today's challenge: puzzle lists link straight to it.
  if (new URLSearchParams(location.search).has('daily')) game.openScreen('daily');
  // 3.0: a page to check the clay toys (never in the app, nor on the web site)
  if (!SITE && !DEBUG && new URLSearchParams(location.search).has('toys') && !new URLSearchParams(location.search).has('course')) void toyDemo(document.getElementById('app') as HTMLElement);
  if (!SITE && !DEBUG && new URLSearchParams(location.search).has('land')) void landDemo(document.getElementById('app') as HTMLElement); // 4.0
  else if (!SITE && !DEBUG && new URLSearchParams(location.search).has('island')) void islandDemo(document.getElementById('app') as HTMLElement); // 5.0
  else if (!SITE && !DEBUG && new URLSearchParams(location.search).has('cars') && !new URLSearchParams(location.search).has('course')) void carDemo(document.getElementById('app') as HTMLElement); // 5.0
  else if (!SITE && !DEBUG && new URLSearchParams(location.search).has('shot')) void shotDemo(document.getElementById('app') as HTMLElement); // 5.0
  else if (!SITE && !DEBUG && new URLSearchParams(location.search).has('course')) void courseDemo(document.getElementById('app') as HTMLElement); // 5.0
  // Test hooks, only with ?debug in the address: automated tests drive the game,
  // and ?debug&autoplay=5 makes it play by itself after 5 seconds.
  if (DEBUG) {
    (window as unknown as { __g: Game }).__g = Object.assign(game, game.hooks()); // 2.1: hooks
    (window as unknown as { __Music: typeof Music }).__Music = Music; // 2.0.1 DYNAMIC: offline music check
    const q = new URLSearchParams(location.search);
    const auto = q.get('autoplay');
    const born = Number(q.get('born')) || 0; // 5.0: the year of birth a test answers with (the shell hands this address over in its test build only)
    if (born && auto === null) game.testAge(born);
    const doors = q.get('doors');
    if (doors !== null) game.testDoors(Number(doors) || 0);
    if (auto !== null) game.autoplay(Number(auto) || 0, born);
    const video = q.get('video');
    if (video !== null) game.testVideo(Number(video) || 0);
    const egg = q.get('egg'); // 4.0
    if (egg !== null) game.testEgg(egg);
    const brk = q.get('break'); // 3.0.2
    if (brk !== null) game.testBreak(Number(brk) || 0);
    const share = q.get('share'); // 2.1
    if (share !== null) game.testShare(Number(share) || 0);
    const world = q.get('world'); // 3.0
    if (world !== null) game.testWorld(Number(world) || 1);
  }
}
