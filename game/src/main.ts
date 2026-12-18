// Game controller: connects the board rules, the canvas, the screens, the
// sounds and the ad bridge.

import { Board } from './board';
import { dayIndex, makeDaily, makeLevel } from './levels';
import { BoardView, THEMES } from './view';
import { newlyUnlocked, totalStars, usablePalette } from './palettes';
import { TROPHIES, earned } from './trophies';
import type { Trophy } from './trophies';
import { Store } from './store';
import type { Settings } from './store';
import { Sfx } from './audio';
import { Native } from './native';
import { UI } from './ui';
import type { ModalAction } from './ui';
import { ICON } from './icons';
import { emit, on } from './events';
import { calm, setCalm } from './motion';
import { detectLanguage, language, setLanguage, t } from './i18n';
import './locales';
import type { Arrow, Level } from './types';
import { TUTORIAL_ART } from './play-draw'; // 2.0 PLAY
import type { RemoveResult } from './board'; // 2.0 PLAY
import { Fx } from './fx'; // 2.0: journey
import { DAILY_THEME, themeOf, worldOf } from './worlds'; // 2.0: journey
import { claim, ensureDay, track } from './missions'; // 2.0: journey
import { missionsPanelHtml } from './journey-ui'; // 2.0: journey
import { dailyShareText } from './share'; // 2.0: journey
import { winterEvent } from './season'; // 2.0: journey

declare const __PRIVACY_URL__: string;

/** Google Play page of the game (shared with friends, used by "Rate Fletch"). */
const STORE_URL = 'https://play.google.com/store/apps/details?id=com.motagames.arrows';
/** Where "Send feedback" writes to (the developer's public contact address). */
const FEEDBACK_EMAIL = 'marcio.m1985@gmail.com';

const HEARTS = 3;
const HINTS_PER_VIDEO = 2;
const MAX_STOCK = 9;
/** No ad break before this many levels are won, then at most one every two levels and 70 s. */
const ADS_AFTER_WINS = 3;
const ADS_EVERY = 2;
const ADS_GAP_MS = 70000;
/** Test hooks are active only with ?debug in the address. */
const DEBUG = new URLSearchParams(location.search).has('debug');

interface Play {
  kind: 'level' | 'daily';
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
  done: boolean;
  won: boolean;
  over: boolean;
  guide: boolean;
  /** Today's daily challenge (counts for the streak), not one from the archive. */
  live: boolean;
  /** 2.0 PLAY: the "padlock" tip was shown on this board. */
  lockTip?: boolean;
}

class Game {
  private readonly sfx = new Sfx();
  private readonly native = new Native();
  private readonly store = new Store(
    this.native.bridge ? { load: () => this.native.loadState(), save: (j) => this.native.saveState(j) } : null,
  );
  private readonly ui: UI;
  private readonly view: BoardView;
  private play: Play | null = null;
  private attract = 0;
  private attractBoard: Board | null = null;
  // 2.0: journey
  private backdropFx!: Fx;
  private snowFx!: Fx;
  private fxKey = '';
  /** Tests can force the winter event on or off (?debug only). */
  winterForce: boolean | null = null;

  constructor(root: HTMLElement) {
    this.ui = new UI(root, {
      play: () => this.click(() => this.begin('level', this.store.data.level, 0)),
      openDaily: () => this.click(() => this.openDaily()),
      openLevels: () => this.click(() => this.openLevels()),
      openTrophies: () => this.click(() => this.openTrophies()),
      openSettings: () => this.click(() => this.openSettings()),
      openMissions: () => this.click(() => this.openMissions()), // 2.0: journey
      home: () => this.click(() => this.showHome()),
      restart: () => this.click(() => this.restart()),
      hint: () => this.hint(),
      fit: () => this.view.resetZoom(),
      pickLevel: (n) => this.click(() => this.begin('level', n, 0)),
      playDaily: () => this.click(() => this.begin('daily', 0, this.today())),
      playPastDay: (d) => this.click(() => this.begin('daily', 0, d)),
      change: (patch) => this.change(patch),
      howTo: () => this.howTo(),
      privacy: (e) => {
        // In the app the shell opens the page; on the web the link works by itself.
        if (this.native.bridge) {
          e.preventDefault();
          this.native.openUrl(__PRIVACY_URL__);
        }
      },
      reset: () => this.askReset(),
      adChoices: () => this.native.showAdChoices(),
      feedback: () => this.feedback(),
      rate: () => this.native.openUrl(STORE_URL),
    });
    this.backdropFx = new Fx(this.ui.backdropEl.querySelector('canvas') as HTMLCanvasElement, 24, 0.35); // 2.0: journey
    this.snowFx = new Fx(this.ui.snowEl, 40, 0.85);
    this.view = new BoardView(this.ui.canvas);
    this.view.onTap = (id) => this.tap(id);
    this.view.onPeek = () => {
      this.native.haptic('tap');
      const seen = this.store.data.seen;
      if (!seen.peek) {
        seen.peek = true;
        this.store.save();
      }
    };
    this.view.onZoomChange = (z) => this.ui.setFit(z);
    this.view.onSettled = () => this.settled();

    this.native.demoNotice = (kind) =>
      this.ui.veil(t(kind === 'reward' ? 'ad.demo.reward' : 'ad.demo.break'), kind === 'reward' ? 2200 : 1500);
    this.native.onBack = () => this.back();
    this.native.onPause = () => {
      this.sfx.suspend();
      this.store.flush();
    };
    this.native.onResume = () => this.view.invalidate();
    // 2.0.1 NATIVE: news from Android; Android hears about the day and the language on resume.
    this.native.onEvent = (kind, value) => this.nativeEvent(kind, value);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.syncNative();
    });

    window.addEventListener('resize', () => this.layout());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.back();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.sfx.suspend();
        this.store.flush();
      } else if (this.newMissionDay()) this.refreshHome(); // 2.0: journey
    });
    // 2.0: journey: missions follow the game events
    on((e) => {
      this.newMissionDay();
      if (track(this.store.data, e).length) {
        this.store.save();
        if (this.ui.current === 'game') this.ui.note(t('journey.missions.toast'), 2300, 'mission');
      }
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());

    this.applySettings();
    this.showHome();
    // 2.0.1 NATIVE: app shortcuts and the reminder open a screen by name.
    window.fletchOpen = (screen: string) => this.openFromOutside(screen);
    const asked = this.native.takeOpen();
    if (asked) this.openFromOutside(asked);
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

  /** World backdrop behind the board, snow on home and map: the right layers for the screen shown. */
  private screenFx(): void {
    const scr = this.ui.current;
    const mode = this.store.data.settings.theme;
    const bd = this.ui.backdropEl;
    const snow = this.ui.snowEl;
    const p = this.play;
    let key = '';
    if (scr === 'game' && p) {
      const th = p.kind === 'level' ? themeOf(worldOf(p.n)) : DAILY_THEME;
      key = `bd:${th.id}:${mode}`;
      bd.style.background = `linear-gradient(180deg, ${th[mode][0]}, ${th[mode][1]})`;
      bd.classList.remove('hidden');
      if (key !== this.fxKey) this.backdropFx.setMotif(th.motif, th.tint[mode], 18);
      this.backdropFx.want(true);
    } else {
      bd.classList.add('hidden');
      this.backdropFx.want(false);
    }
    const flakes = (scr === 'home' || scr === 'levels') && this.winterNow();
    snow.classList.toggle('hidden', !flakes);
    if (flakes) {
      key += `|snow:${mode}`;
      if (key !== this.fxKey) this.snowFx.setMotif('snow', [mode === 'dark' ? '#ffffff' : '#7FA9D6'], 32);
    }
    this.snowFx.want(flakes);
    this.fxKey = key;
  }

  private homeInfo() {
    return {
      level: this.store.data.level,
      dailyDone: (this.store.data.daily.done[String(this.today())] ?? 0) > 0,
      streak: this.streak(),
      trophies: earned(this.store.data).size,
      trophiesTotal: TROPHIES.length,
      save: this.store.data,
      winter: this.winterNow(),
      missions: true,
    };
  }

  /** Draws the home cards again (new day, missions claimed) without restarting the demo board. */
  private refreshHome(): void {
    if (this.ui.current !== 'home') return;
    this.newMissionDay();
    this.ui.renderHome(this.homeInfo());
  }

  private openMissions(): void {
    this.newMissionDay();
    const s = this.store.data;
    this.ui.modal({
      title: t('journey.missions'),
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

  /** Screens that app shortcuts and the reminder can open by name (window.fletchOpen). */
  private readonly opens: Record<string, () => void> = {
    home: () => this.showHome(),
    daily: () => this.openDaily(),
    continue: () => {
      const p = this.play;
      if (this.ui.current === 'game' && p && !p.done) return; // already playing: keep the board
      this.begin('level', this.store.data.level, 0);
    },
  };

  private openFromOutside(screen: string): void {
    const run = Object.prototype.hasOwnProperty.call(this.opens, screen) ? this.opens[screen] : null;
    if (!run) return;
    this.trace('open from outside: ' + screen);
    this.ui.closeModal(false);
    run();
  }

  /** Tells Android the game language and whether today's daily challenge is done. */
  private syncNative(): void {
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

  private nativeEvent(kind: string, value: string): void {
    this.trace('native: ' + kind + ' ' + value);
    if (kind === 'reminder') {
      if (value === 'on') this.ui.toast(t('native.reminder.on', { time: this.reminderTime() }));
      else if (value === 'denied') this.ui.toast(t('native.reminder.denied'));
      else if (value === 'blocked' && this.ui.current !== 'game') {
        this.ui.modal({
          title: t('native.reminder.blocked.title'),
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
    }
  }

  /** Offers that wait for a calm moment: never during a board, never over another dialog. */
  private nativeCalm(): void {
    if (this.ui.current === 'game' || this.ui.modalOpen) return;
    if (this.updateState === 'available') {
      this.updateState = '';
      this.native.updateStart(); // Google Play's own small dialog; the download goes on while playing
      return;
    }
    if (this.updateState === 'ready' && !this.updateAsked) {
      this.updateAsked = true; // once per session; Play keeps the update for the next start
      this.ui.modal({
        title: t('native.update.title'),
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
      this.native.reminderOffered();
      this.ui.modal({
        title: t('native.reminder.title'),
        body: t('native.reminder.body', { time: this.reminderTime() }),
        actions: [
          { label: t('native.reminder.yes'), kind: 'primary', run: () => this.native.setReminder(true) },
          { label: t('native.reminder.no'), run: () => undefined },
        ],
        onDismiss: () => undefined,
      });
    }
  }

  // ---- helpers ------------------------------------------------------------

  /** Test builds write what happens to the console (read from the device log). */
  private trace(msg: string): void {
    if (DEBUG) console.log('[fletch] ' + msg);
  }

  private click(run: () => void): void {
    this.sfx.unlock();
    this.sfx.click();
    run();
  }

  private today(): number {
    const d = new Date();
    return dayIndex(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  private streak(): number {
    const d = this.store.data.daily;
    const today = this.today();
    return d.last === today || d.last === today - 1 ? d.streak : 0;
  }

  private stars(): number {
    return totalStars(this.store.data.stars, this.store.data.daily.done);
  }

  private applySettings(): void {
    const s = this.store.data.settings;
    setLanguage(s.lang === 'auto' ? detectLanguage() : s.lang);
    document.documentElement.dataset.theme = s.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', s.theme === 'dark' ? '#0C1022' : '#F4F1EA');
    const base = THEMES[s.theme];
    const pal = usablePalette(s.palette, this.stars())[s.theme];
    this.view.setTheme({ ...base, dirs: pal, spark: [...pal, base.hint] }, s.colors === 'mono');
    this.sfx.enabled = s.sound;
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
    const i = this.ui.insets();
    const banner = document.getElementById('banner');
    const extra = banner && !banner.classList.contains('hidden') ? banner.offsetHeight + 10 : 0;
    this.view.setInsets(i.top + extra, i.bottom);
    this.view.resize();
    this.backdropFx.resize(); // 2.0: journey
    this.snowFx.resize();
  }

  private banner(text: string | null): void {
    this.ui.banner(text);
    this.layout();
  }

  // ---- screens ------------------------------------------------------------

  private showHome(): void {
    this.play = null;
    this.ui.closeModal(false);
    this.ui.show('home');
    this.newMissionDay(); // 2.0: journey
    this.ui.renderHome(this.homeInfo());
    this.screenFx();
    this.view.setInteractive(false);
    this.layout();
    this.view.setDim(this.ui.insets().roomy ? 0.62 : 0.22);
    this.startAttract();
    window.setTimeout(() => this.nativeCalm(), 700); // 2.0.1 NATIVE
  }

  /** Behind the home screen, a board quietly solves itself. */
  private startAttract(): void {
    this.stopAttract();
    const lvl = makeLevel(16 + Math.floor(Math.random() * 30), false); // 2.0 PLAY: classic boards behind the home screen
    const board = new Board(lvl);
    this.attractBoard = board;
    this.view.load(lvl, board);
    this.attract = window.setInterval(() => {
      if (document.hidden || this.attractBoard !== board) return;
      const id = board.bestHint();
      const a = id >= 0 ? board.get(id) : null;
      if (!a) {
        this.startAttract();
        return;
      }
      const pr = board.probe(id);
      board.remove(id);
      this.view.exit(a, pr.steps);
    }, 900);
  }

  private stopAttract(): void {
    if (this.attract) window.clearInterval(this.attract);
    this.attract = 0;
    this.attractBoard = null;
  }

  private openLevels(): void {
    this.stopAttract();
    this.ui.show('levels');
    this.ui.renderLevels(this.store.data, null); // 2.0: journey: world map
    this.screenFx();
  }

  private trophyName(tr: Trophy): string {
    return t('trophy.' + tr.kind, { n: tr.goal });
  }

  private openTrophies(): void {
    const s = this.store.data;
    const got = earned(s);
    this.ui.modal({
      title: t('trophies.title') + ` · ${got.size}/${TROPHIES.length}`,
      lines: TROPHIES.map((tr) =>
        got.has(tr.id)
          ? `🏆 ${this.trophyName(tr)}`
          : `🔒 ${this.trophyName(tr)} (${Math.min(tr.value(s), tr.goal)}/${tr.goal})`,
      ),
      actions: [{ label: t('common.ok'), kind: 'primary', run: () => {} }],
      onDismiss: () => {},
    });
  }

  private openSettings(): void {
    this.stopAttract();
    this.ui.show('settings');
    this.screenFx(); // 2.0: journey
    this.ui.renderSettings(this.store.data.settings, this.native.version, __PRIVACY_URL__, this.native.adChoicesRequired(), this.stars());
    this.reminderRow(); // 2.0.1 NATIVE
  }

  private openDaily(): void {
    this.stopAttract();
    const now = new Date();
    const today = this.today();
    const d = this.store.data.daily;
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const firstIdx = dayIndex(now.getFullYear(), now.getMonth() + 1, 1);
    const doneDays: number[] = [];
    for (let k = 1; k <= days; k++) if ((d.done[String(firstIdx + k - 1)] ?? 0) > 0) doneDays.push(k);
    const loc = language();
    let dateLabel: string;
    let monthLabel: string;
    try {
      dateLabel = now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
      monthLabel = now.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
    } catch {
      dateLabel = now.toDateString();
      monthLabel = String(now.getFullYear());
    }
    this.ui.show('daily');
    this.screenFx(); // 2.0: journey
    this.ui.renderDaily({
      dateLabel,
      done: (d.done[String(today)] ?? 0) > 0,
      streak: this.streak(),
      best: d.best,
      total: Object.keys(d.done).length,
      month: {
        label: monthLabel,
        firstWeekday: (first.getDay() + 6) % 7,
        days,
        doneDays,
        today: now.getDate(),
        firstIdx,
      },
    });
  }

  private change(patch: Partial<Settings>): void {
    Object.assign(this.store.data.settings, patch);
    this.store.save();
    this.applySettings();
    this.sfx.unlock();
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
      lines: [t('howto.1'), t('howto.2'), t('howto.3'), t('howto.peek'), t('howto.4'), t('howto.5')],
      actions: [{ label: t('common.ok'), kind: 'primary', run: () => {} }],
      onDismiss: () => {},
    });
  }

  private askReset(): void {
    this.ui.modal({
      title: t('settings.reset'),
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
    if (this.ui.modalOpen) {
      this.ui.closeModal(true);
      return true;
    }
    if (this.ui.levelsBack(this.store.data)) return true; // 2.0: journey: world levels -> map
    if (this.ui.current !== 'home') {
      this.showHome();
      return true;
    }
    return false;
  }

  // ---- playing ------------------------------------------------------------

  private begin(kind: 'level' | 'daily', n: number, day: number): void {
    this.stopAttract();
    this.ui.closeModal(false);
    const special = this.store.data.settings.special !== false; // 2.0 PLAY
    const level = kind === 'level' ? makeLevel(n, special) : makeDaily(day, special);
    const board = new Board(level);
    board.zen = this.store.data.settings.zen; // 2.0 PLAY
    const seen = this.store.data.seen;
    this.play = {
      kind,
      n,
      day,
      level,
      board,
      hearts: HEARTS,
      mistakes: 0,
      combo: 0,
      lastOk: 0,
      start: Date.now(),
      live: kind === 'daily' && day === this.today(),
      freeHint: true,
      total: level.arrows.length,
      done: false,
      won: false,
      over: false,
      guide: kind === 'level' && n === 1,
    };
    this.trace(`begin ${kind} ${kind === 'level' ? n : day}: ${level.w}x${level.h}, ${level.arrows.length} arrows`);
    this.ui.show('game');
    this.ui.note(null); // 2.0: journey
    this.screenFx();
    this.ui.setHud(kind === 'level' ? t('home.level', { n }) : t('home.daily'), kind === 'level' ? level.difficulty : null);
    this.ui.setHearts(HEARTS);
    this.ui.setProgress(0);
    this.refreshHints();
    this.view.setDim(1);
    this.view.setInteractive(true);
    let tip: string | null = null;
    if (this.play.guide) tip = t('tut.1');
    else if (kind === 'level' && n === 2 && !seen.blocked) tip = t('tut.2');
    else if (level.w >= 12 && !seen.zoom) {
      tip = t('tut.3');
      seen.zoom = true;
      this.store.save();
    } else if (kind === 'level' && !seen.peek && (n === 3 || (n > 3 && n % 4 === 0))) {
      // Shown now and then until the player has tried it once.
      tip = t('tut.4');
    }
    this.ui.banner(tip);
    this.layout();
    this.view.load(level, board);
    if (this.play.guide) this.view.setHint(board.bestHint());
    emit({ type: 'start', kind, n, day });
    this.specialCard(this.play); // 2.0 PLAY
  }

  /** 2.0 PLAY: the first time a kind of special arrow shows up, a short card explains it. */
  private specialCard(p: Play): void {
    const seen = this.store.data.seen;
    const kinds = p.level.special;
    const kind = kinds ? (['lock', 'fog', 'bomb'] as const).find((k) => kinds.indexOf(k) >= 0 && !seen[k]) : undefined;
    if (!kind) return;
    seen[kind] = true;
    this.store.save();
    const go = () => {
      p.start = Date.now();
    };
    this.ui.modal({
      title: t(`play.tut.${kind}.title`),
      body: t(`play.tut.${kind}.body`),
      art: TUTORIAL_ART[kind],
      actions: [{ label: t('play.tut.ok'), kind: 'primary', run: go }],
      onDismiss: go,
    });
  }

  /** 2.0 PLAY: padlocks that opened, mystery arrows that showed up, bombs that ticked, defused or went off. */
  private afterExit(p: Play, a: Arrow, res: RemoveResult): void {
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

  private restart(): void {
    const p = this.play;
    if (p) this.begin(p.kind, p.n, p.day);
  }

  private refreshHints(): void {
    const p = this.play;
    this.ui.setHintCount((p && p.freeHint ? 1 : 0) + this.store.data.hints);
  }

  private tap(id: number): void {
    const p = this.play;
    if (!p || p.done || p.over) return;
    this.sfx.unlock();
    const a = p.board.get(id);
    if (!a) return;
    p.board.zen = this.store.data.settings.zen; // 2.0 PLAY
    if (p.board.isHidden(id)) {
      // 2.0 PLAY: an unrevealed mystery arrow is never a mistake.
      this.view.wobble(a);
      this.sfx.click();
      return;
    }
    const pr = p.board.probe(id);
    if (pr.free && !p.board.locked(id)) {
      const res = p.board.remove(id);
      this.view.exit(a, pr.steps);
      const now = performance.now();
      p.combo = now - p.lastOk < 2600 ? p.combo + 1 : 0;
      p.lastOk = now;
      this.sfx.note(p.combo);
      this.native.haptic('tap');
      if (p.combo >= 2 && this.store.data.settings.praise !== false) this.ui.note(t('journey.combo', { n: p.combo + 1 }), 1500, 'combo'); // 2.0: journey
      emit({ type: 'exit', combo: p.combo, kind: p.kind });
      this.afterExit(p, a, res); // 2.0 PLAY
      this.ui.setProgress(1 - p.board.remaining / p.total);
      if (p.board.remaining === 0) {
        p.done = true;
        this.ui.banner(null);
      } else if (p.guide) {
        this.view.setHint(p.board.bestHint());
      }
      return;
    }
    p.mistakes++;
    if (!this.store.data.settings.zen) p.hearts--;
    p.combo = 0;
    if (pr.free) {
      // 2.0 PLAY: the way is clear but the padlock is shut: shake in place, the key glows.
      this.view.lockBump(a);
      this.sfx.lock();
    } else {
      this.view.bump(a, pr.steps, pr.blocker);
      this.sfx.bump();
    }
    this.native.haptic('bump');
    emit({ type: 'mistake', kind: p.kind });
    this.ui.note(null); // 2.0: journey
    this.ui.setHearts(p.hearts, true);
    const seen = this.store.data.seen;
    if (pr.free && !p.lockTip) {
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

  /** All flying arrows have left the screen. */
  private settled(): void {
    const p = this.play;
    if (p && p.done && !p.won) {
      p.won = true;
      this.won(p);
    }
  }

  private won(p: Play): void {
    const s = this.store.data;
    const stars = Math.max(1, 3 - p.mistakes);
    this.trace(`won ${p.kind} ${p.kind === 'level' ? p.n : p.day} stars=${stars}`);
    const secs = Math.max(1, Math.round((Date.now() - p.start) / 1000));
    const starsBefore = this.stars();
    const trophiesBefore = earned(s);
    let bonus = false;
    let firstWin = false;
    if (p.kind === 'level') {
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
    } else {
      const key = String(p.day);
      const first = !((s.daily.done[key] ?? 0) > 0);
      firstWin = first;
      s.daily.done[key] = Math.max(s.daily.done[key] ?? 0, stars);
      if (first && p.live) {
        s.daily.streak = s.daily.last === p.day - 1 ? s.daily.streak + 1 : 1;
        s.daily.last = p.day;
        s.daily.best = Math.max(s.daily.best, s.daily.streak);
      }
    }
    s.ads.since++;
    if (p.kind === 'daily') this.afterDailyWin(); // 2.0.1 NATIVE
    // Ask for a rating at two happy moments, never more than twice.
    if (p.kind === 'level' && stars === 3 && ((p.n === 8 && s.seen.review < 1) || (p.n === 25 && s.seen.review < 2))) {
      s.seen.review++;
      window.setTimeout(() => this.native.review(), 2600);
    }
    this.store.save();
    emit({
      type: 'win',
      kind: p.kind,
      n: p.n,
      day: p.day,
      stars,
      mistakes: p.mistakes,
      ms: Date.now() - p.start,
      first: firstWin,
      live: p.live,
    });
    this.view.celebrate();
    this.sfx.win();
    this.native.haptic('win');
    const streakNow = this.streak(); // 2.0: journey
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    const lines = [
      p.mistakes ? t('win.mistakes', { n: p.mistakes }) : t('win.perfect'),
      t('win.time', { t: `${mm}:${ss}` }),
    ];
    if (bonus) lines.push(t('win.bonus'));
    const unlocked = newlyUnlocked(starsBefore, this.stars());
    for (const u of unlocked) lines.push(t('win.unlock', { name: t('palette.' + u.id) }));
    const got = earned(s);
    for (const tr of TROPHIES) if (got.has(tr.id) && !trophiesBefore.has(tr.id)) lines.push(t('win.trophy', { name: this.trophyName(tr) }));
    const newest = unlocked.length ? unlocked[unlocked.length - 1] : null;
    const tryIt: ModalAction[] = newest
      ? [{ label: t('win.try'), keepOpen: true, run: () => this.change({ palette: newest.id }) }]
      : [];
    window.setTimeout(() => {
      if (this.play !== p) return;
      if (p.kind === 'level') {
        this.ui.modal({
          title: t('win.title'),
          stars,
          lines,
          actions: [
            { label: t('win.next'), kind: 'primary', run: () => void this.next(p.n + 1) },
            ...tryIt,
            {
              label: t('win.share'),
              icon: ICON.share,
              keepOpen: true,
              run: () => this.native.share(t('share.level', { n: p.n, t: `${mm}:${ss}`, s: stars, url: STORE_URL })),
            },
            { label: t('win.home'), run: () => this.showHome() },
          ],
          onDismiss: () => this.showHome(),
        });
      } else {
        this.ui.modal({
          title: t('win.daily'),
          stars,
          lines,
          actions: [
            { label: t('win.home'), kind: 'primary', run: () => this.showHome() },
            ...tryIt,
            {
              label: t('win.share'),
              icon: ICON.share,
              keepOpen: true,
              run: () => this.native.share(dailyShareText({ day: p.day, stars, hearts: p.hearts, secs, streak: p.live ? streakNow : 0, url: STORE_URL })), // 2.0: journey
            },
            { label: t('win.replay'), run: () => this.restart() },
          ],
          onDismiss: () => this.showHome(),
        });
      }
    }, 750);
  }

  private async next(n: number): Promise<void> {
    const s = this.store.data;
    if (s.wins >= ADS_AFTER_WINS && s.ads.since >= ADS_EVERY && Date.now() - s.ads.lastAt > ADS_GAP_MS) {
      s.ads.since = 0;
      s.ads.lastAt = Date.now();
      this.store.save();
      this.trace('ad break: start');
      await this.native.interstitial();
      this.trace('ad break: done');
    }
    this.begin('level', n, 0);
  }

  private failed(p: Play, reason: 'hearts' | 'bomb' = 'hearts'): void {
    if (this.play !== p) return;
    emit({ type: 'fail', kind: p.kind, reason });
    if (reason === 'hearts') this.sfx.fail();
    const actions = [];
    if (this.native.rewardedReady()) {
      actions.push({
        label: reason === 'bomb' ? t('play.bomb.continue') : t('fail.continue'),
        kind: 'primary' as const,
        run: () => {
          void this.native.rewarded('heart').then((ok) => {
            if (this.play !== p) return;
            this.trace('video for ' + (reason === 'bomb' ? 'bomb moves' : 'hearts') + ': ' + (ok ? 'earned' : 'not earned'));
            if (ok) {
              if (reason === 'bomb') {
                // 2.0 PLAY: five more moves for every bomb still on the board.
                for (const b of p.board.arrows) if (b && p.board.bombLeft[b.id] >= 0) p.board.bombLeft[b.id] += 5;
                this.view.endBlast();
              } else {
                // One video gives all the hearts back, not a single one.
                p.hearts = HEARTS;
                this.ui.setHearts(HEARTS);
              }
              p.over = false;
            } else {
              this.ui.toast(t('ad.unavailable'));
              this.failed(p, reason);
            }
          });
        },
      });
    }
    actions.push({ label: t('fail.retry'), kind: actions.length ? ('ghost' as const) : ('primary' as const), run: () => this.restart() });
    this.ui.modal({
      title: reason === 'bomb' ? t('play.bomb.title') : t('fail.title'),
      body: reason === 'bomb' ? t('play.bomb.body') : t('fail.body'),
      actions,
      onDismiss: () => this.restart(),
    });
  }

  private hint(): void {
    const p = this.play;
    if (!p || p.done || p.over) return;
    this.sfx.unlock();
    const cur = this.view.hint;
    if (cur >= 0 && p.board.get(cur) && p.board.canLeave(cur)) {
      this.sfx.hint();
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
    this.view.setHint(p.board.bestHint());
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
      void this.native.rewarded('test').then((ok) => this.trace('test video: ' + (ok ? 'earned' : 'not earned')));
    };
    window.setTimeout(attempt, delaySeconds * 1000);
  }

  /** Test mode: the game plays itself (used to check the Android build on an emulator). */
  autoplay(delaySeconds: number): void {
    window.setTimeout(() => {
      this.trace('autoplay: start at level ' + this.store.data.level);
      this.begin('level', this.store.data.level, 0);
      window.setInterval(() => {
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

  private offerHints(p: Play): void {
    const ready = this.native.rewardedReady();
    this.ui.modal({
      title: t('hint.title'),
      body: ready ? t('hint.body') : t('hint.body') + ' ' + t('ad.unavailable') + '.',
      actions: ready
        ? [
            {
              label: t('hint.watch', { n: HINTS_PER_VIDEO }),
              kind: 'primary',
              run: () => {
                void this.native.rewarded('hint').then((ok) => {
                  this.trace('video for hints: ' + (ok ? 'earned' : 'not earned'));
                  if (!ok) {
                    this.ui.toast(t('ad.unavailable'));
                    return;
                  }
                  this.store.data.hints = Math.min(MAX_STOCK, this.store.data.hints + HINTS_PER_VIDEO);
                  this.store.save();
                  this.ui.toast(t('hint.added', { n: HINTS_PER_VIDEO }));
                  this.refreshHints();
                  if (this.play === p) this.hint();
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

const root = document.getElementById('app');
if (root) {
  const game = new Game(root);
  // Test hooks, only with ?debug in the address: automated tests drive the game,
  // and ?debug&autoplay=5 makes it play by itself after 5 seconds.
  if (DEBUG) {
    (window as unknown as { __g: Game }).__g = game;
    const q = new URLSearchParams(location.search);
    const auto = q.get('autoplay');
    if (auto !== null) game.autoplay(Number(auto) || 0);
    const video = q.get('video');
    if (video !== null) game.testVideo(Number(video) || 0);
  }
}
