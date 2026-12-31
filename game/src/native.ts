// Bridge to the Android shell. In the Android app, ads and vibration are
// handled by native code. In a web browser there are no ads: a short notice
// shows where they would appear (demo), or nothing at all (?ads=off).
// 2.1: the web version online (mode 'web') has neither ads nor notices: what a
// video gives in the app is free there, once per board (see FreeHelp in web.ts).

import { about, trail, trailTo, watch } from './trail'; // 3.0.2
import { FreeHelp, SITE, sharePicture } from './web'; // 2.1
import { BRIDGE, kitBreak, kitVideo, kitVideoReady } from './portal';

declare const __VERSION__: string;

interface AndroidBridge {
  showInterstitial(): void;
  showRewarded(tag: string): void;
  rewardedReady(): boolean;
  haptic(kind: string): void;
  openUrl(url: string): void;
  exitApp(): void;
  appVersion(): string;
  /** Copy of the saved game kept by Android, so it survives a reinstall. */
  saveState(json: string): void;
  loadState(): string;
  /** Google's in-app rating sheet. */
  review(): void;
  /** True where the law asks for a way to change ad consent (Europe, Switzerland...). */
  adChoicesRequired(): boolean;
  showAdChoices(): void;
  setTheme(dark: boolean): void;
  /** Game sound on or off, so that ads start muted when the game is muted. */
  setSound(on: boolean): void;
  /** Android share sheet (added in 1.1.0; older shells do not have it). */
  share?(text: string): void;
  /** 2.1: wakes the ads up. 3.0: in silence: Google's consent question is loaded where the law asks for it, but not shown. */
  startAds?(): void;
  /** 5.0: the same for a player of 13 to 15: only advertisements that are fit for the young and know nothing about him. */
  startAdsYoung?(): void;
  /** 3.0.1: an ad for the break between two boards is loaded. */
  breakReady?(): boolean;
  /** 3.0.1: the small picture that covers the game, e.g. 'winter-day': Android keeps the same one in front until the game is painted again. */
  curtain?(name: string): void;
  /** 3.0.1: the page has lost its canvases for good. */
  broken?(): void;
  /** 3.0.2: a line for the trail the phone keeps (trail.ts). */
  trail?(line: string): void;
  /** 3.0.2: share sheet with the report: the phone, `page`, the newest lines of the trail. */
  sendReport?(page: string): void;
  /** 3.0.2: the timers of the page stand still: the shell starts them again. */
  wake?(): void;
  /** 3.0: a calm moment: shows that question if it waits. Always answers with consentDone(shown). */
  askConsent?(): void;
  /** 2.1: share sheet with a PNG picture (base64, no data: prefix) and a text. */
  shareImage?(base64Png: string, text: string): void;
  /** 5.0: share sheet with a short film (base64; `mime`: video/mp4 or video/webm) and a text. */
  shareVideo?(base64: string, mime: string, text: string): void;
  /** 2.1: code of the play link that opened the app before the page was ready, or ''. Given once. */
  takeLink?(): string;
  /** E-mail app with a message ready to write (added in 1.1.0). */
  mail?(to: string, subject: string, body: string): void;
  // 2.0.1 NATIVE: added in 2.0.1; older shells do not have them.
  /** Screen asked by an app shortcut or the reminder before the page was ready, or ''. */
  takeOpen?(): string;
  /** JSON {on, allowed, offered, hour, minute} of the daily reminder. */
  reminderInfo?(): string;
  /** Turns the reminder on (asks Android 13+ for the permission) or off. Answer: event('reminder', ...). */
  reminderSet?(on: boolean): void;
  /** The one-time reminder offer was shown. */
  reminderOffered?(): void;
  /** Game language and whether today's daily challenge is done (no reminder then). */
  reminderSync?(lang: string, doneToday: boolean): void;
  openNotificationSettings?(): void;
  /** Google Play's download dialog for a newer version (after event('update', 'available')). */
  updateStart?(): void;
  /** Installs the downloaded version (after event('update', 'ready')); the app restarts. */
  updateRestart?(): void;
  /** App shortcuts wanted on the icon, e.g. 'daily,blitz,continue'. */
  shortcuts?(ids: string): void;
}

// 2.0.1 NATIVE
export interface ReminderInfo {
  on: boolean;
  /** Android lets the app show notifications. */
  allowed: boolean;
  offered: boolean;
  hour: number;
  minute: number;
}

interface FletchCallbacks {
  interstitialDone(): void;
  rewardedDone(earned: boolean): void;
  /** 3.0: answer to askConsent(): true when the question was on screen. */
  consentDone(shown: boolean): void;
  /** Returns true if the game handled the back button. */
  back(): boolean;
  pause(): void;
  resume(): void;
  /** 3.0.1: after an ad: everything is painted again. */
  awake?(): boolean;
  /** 3.0.2: JSON {ok, ready, shut, lost, timers, hidden}: asked by the shell before it shows the game after an ad. */
  health?(): string;
  /** 3.0.2 */
  keep?(): void;
  settled?(): void;
  /**
   * 2.0.1 NATIVE: news from Android: ('reminder', 'on'|'off'|'denied'|'blocked'), ('update', 'available'|'ready').
   * 2.1: ('level', '12'): first launch after an install from the web version, where the player reached level 12.
   */
  event?(kind: string, value: string): void;
}

declare global {
  interface Window {
    FletchNative?: AndroidBridge;
    __fletch?: FletchCallbacks;
    /** 2.0.1 NATIVE: opens a screen by name ('daily', 'continue', ...): app shortcuts, the reminder. */
    fletchOpen?: (screen: string) => void;
    /** 2.1: opens the board of a play link by its code (L37-3-83) while the game runs. */
    fletchLink?: (code: string) => void;
  }
}

export type AdsMode = 'app' | 'demo' | 'off' | 'web' | 'portal'; // 2.1: web; portal: a game site with ads of its own (portal.ts)

/** How long the phone hums for an arrow of each collection (ms; in the app the shell picks one of its own taps). */
const FEELS: Record<string, number> = { leather: 16, wood: 11, glass: 5, stone: 20, chalk: 6, metal: 14, thread: 7, ink: 9, neon: 6, stars: 10 };

export class Native {
  private adsOn = false;
  /** 5.0: a child plays (age.ts): no advertisement at all, and the help that others get for a video costs nothing. */
  child = false;
  private young = false;
  readonly bridge: AndroidBridge | null;
  readonly mode: AdsMode;
  hapticsOn = true;
  /** Shows the demo notice; set by the UI. Resolves when the notice closes. */
  demoNotice: (kind: 'reward' | 'break') => Promise<void> = () => Promise.resolve();
  onBack: () => boolean = () => false;
  /** 3.0.1: see FletchCallbacks.awake. */
  onAwake: () => boolean = () => true;
  /** 3.0.2: see FletchCallbacks.health. */
  onHealth: () => string = () => '{"ok":true}';
  /** 3.0.2: the shell is about to make the page new: write down where the game goes on. */
  onKeep: () => void = () => {};
  /** 3.0.2: the shell has seen that the page made new is well. */
  onSettled: () => void = () => {};
  onPause: () => void = () => {};
  onResume: () => void = () => {};
  /** 2.0.1 NATIVE: see FletchCallbacks.event. */
  onEvent: (kind: string, value: string) => void = () => {};
  /** 2.1: a text was copied because this browser has no share sheet; the UI says so. */
  onCopied: () => void = () => {};
  /** 2.1: help given for free on the web, where the app offers a video. */
  readonly help = new FreeHelp();

  private interDone: (() => void) | null = null;
  private rewardDone: ((earned: boolean) => void) | null = null;
  private askDone: ((shown: boolean) => void) | null = null; // 3.0

  constructor() {
    this.bridge = window.FletchNative ?? null;
    const q = new URLSearchParams(location.search);
    if (BRIDGE) this.mode = 'portal';
    else if (this.bridge) this.mode = 'app';
    else if (SITE) this.mode = 'web'; // 2.1
    else this.mode = q.get('ads') === 'off' ? 'off' : 'demo';
    if (this.bridge && typeof this.bridge.trail === 'function') { // 3.0.2
      const b = this.bridge;
      trailTo((line) => b.trail?.(line), () => b.wake?.());
      watch();
    }
    window.__fletch = {
      interstitialDone: () => {
        trail('ad break done' + (this.interDone ? '' : ' (nobody waits)'));
        const f = this.interDone;
        this.interDone = null;
        if (f) f();
      },
      rewardedDone: (earned: boolean) => {
        trail('video done, earned ' + !!earned);
        const f = this.rewardDone;
        this.rewardDone = null;
        if (f) f(!!earned);
      },
      consentDone: (shown: boolean) => { // 3.0
        const f = this.askDone;
        this.askDone = null;
        if (f) f(!!shown);
      },
      back: () => this.onBack(),
      pause: () => this.onPause(),
      resume: () => this.onResume(),
      awake: () => this.onAwake(), // 3.0.1
      health: () => this.onHealth(), // 3.0.2
      keep: () => this.onKeep(),
      settled: () => this.onSettled(),
      event: (kind: string, value: string) => this.onEvent(String(kind), String(value)), // 2.0.1 NATIVE
    };
  }

  get version(): string {
    try {
      return this.bridge ? this.bridge.appVersion() : __VERSION__; // 2.1: the version of this build
    } catch {
      return __VERSION__;
    }
  }

  /** 3.0.1: a break would really show an ad now (true too when this shell cannot say). */
  breakReady(): boolean {
    if (this.mode !== 'app' || !this.adsOn) return false;
    try {
      return typeof this.bridge?.breakReady === 'function' ? !!this.bridge.breakReady() : true;
    } catch {
      return true;
    }
  }

  /** 3.0.1 */
  curtain(name: string): void {
    this.call(() => this.bridge?.curtain?.(name));
  }

  /** 3.0.2: true where the player can send a report of what the app did (hold the version line in the settings). */
  get canReport(): boolean {
    return typeof this.bridge?.sendReport === 'function';
  }

  /** 3.0.2 */
  report(more: string): void {
    this.call(() => this.bridge?.sendReport?.(`${about()}\n${more}`));
  }

  /** 3.0.1: the page cannot paint any more: Android starts the game again. */
  broken(): void {
    trail('the page says: broken');
    this.call(() => this.bridge?.broken?.());
  }

  /** Full-screen ad between two levels. Always resolves, ad or no ad. */
  interstitial(): Promise<void> {
    if (this.mode === 'off' || this.gives) return Promise.resolve();
    if (this.mode === 'portal') return kitBreak();
    if (this.mode === 'demo') return this.demoNotice('break');
    if (!this.adsOn) return Promise.resolve(); // 3.0: nobody was asked yet
    return new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        this.interDone = null;
        resolve();
      };
      this.interDone = finish;
      try {
        (this.bridge as AndroidBridge).showInterstitial();
      } catch {
        finish();
      }
      // Last resort if the shell never answers (it has its own, much faster, safety nets).
      window.setTimeout(finish, 300000);
    });
  }

  /** Help is given at once, once per board: on the web, and to a child. */
  get gives(): boolean {
    return this.mode === 'web' || this.child;
  }

  /** The help `tag` can be offered now (the tag only matters on the web). */
  rewardedReady(tag = ''): boolean {
    if (this.mode === 'off') return false;
    if (this.gives) return this.help.ready(tag); // 2.1
    if (this.mode === 'portal') return kitVideoReady();
    if (this.mode === 'demo') return true;
    try {
      return (this.bridge as AndroidBridge).rewardedReady();
    } catch {
      return false;
    }
  }

  /** Video the player chose to watch. Resolves true if the reward is earned. */
  rewarded(tag: string): Promise<boolean> {
    if (this.mode === 'off') return Promise.resolve(false);
    if (this.gives) return Promise.resolve(this.help.take(tag)); // 2.1: at once, no video
    if (this.mode === 'portal') return kitVideo(tag);
    if (this.mode === 'demo') return this.demoNotice('reward').then(() => true);
    return new Promise<boolean>((resolve) => {
      let done = false;
      const finish = (earned: boolean) => {
        if (done) return;
        done = true;
        this.rewardDone = null;
        resolve(earned);
      };
      this.rewardDone = finish;
      try {
        (this.bridge as AndroidBridge).showRewarded(tag);
      } catch {
        finish(false);
      }
      window.setTimeout(() => finish(false), 300000);
    });
  }

  /** `feel` (5.0): the collection under the finger; each has its own tap. */
  haptic(kind: 'tap' | 'bump' | 'win', feel = ''): void {
    if (!this.hapticsOn) return;
    try {
      if (this.bridge) {
        this.bridge.haptic(feel && kind === 'tap' ? 'feel:' + feel : kind);
      } else if (navigator.vibrate) {
        navigator.vibrate(kind === 'tap' ? (FEELS[feel] ?? 8) : kind === 'bump' ? [18, 40, 28] : [14, 50, 14, 50, 30]);
      }
    } catch {
      /* no vibration: fine */
    }
  }

  /** 3.0: the phone taps along with the notes of an arrow: `at` in milliseconds from now, the first one stronger. */
  beat(at: readonly number[]): void {
    if (!this.hapticsOn || !at.length) return;
    const list = at.slice(0, 8).map((x) => Math.max(0, Math.min(1500, Math.round(x))));
    try {
      if (this.bridge) this.bridge.haptic(`beat:${list.join(',')}`);
      else if (navigator.vibrate) navigator.vibrate(list.flatMap((x, i) => (i ? [Math.max(0, x - list[i - 1] - 6), 6] : [9])));
    } catch {
      /* no vibration: fine */
    }
  }

  openUrl(url: string): void {
    try {
      if (this.bridge) this.bridge.openUrl(url);
      else window.open(url, '_blank', 'noopener');
    } catch {
      /* ignore */
    }
  }

  exitApp(): void {
    try {
      this.bridge?.exitApp();
    } catch {
      /* ignore */
    }
  }

  saveState(json: string): void {
    try {
      this.bridge?.saveState(json);
    } catch {
      /* ignore */
    }
  }

  loadState(): string {
    try {
      return this.bridge ? this.bridge.loadState() || '' : '';
    } catch {
      return '';
    }
  }

  review(): void {
    try {
      this.bridge?.review();
    } catch {
      /* ignore */
    }
  }

  adChoicesRequired(): boolean {
    try {
      return this.bridge ? !!this.bridge.adChoicesRequired() : false;
    } catch {
      return false;
    }
  }

  showAdChoices(): void {
    try {
      this.bridge?.showAdChoices();
    } catch {
      /* ignore */
    }
  }

  setTheme(dark: boolean): void {
    try {
      this.bridge?.setTheme(dark);
    } catch {
      /* ignore */
    }
  }

  setSound(on: boolean): void {
    try {
      this.bridge?.setSound(on);
    } catch {
      /* ignore */
    }
  }

  /** Opens the share sheet with a ready-made message. */
  share(text: string): void {
    if (typeof text !== 'string' || !text) return; // 2.0.1 PROGRESS: never hand an empty text to the share sheet
    try {
      if (this.bridge && typeof this.bridge.share === 'function') {
        this.bridge.share(text);
        return;
      }
      const nav = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
      if (nav.share) {
        nav.share({ text }).catch((e: { name?: string }) => {
          if (!e || e.name !== 'AbortError') this.copy(text); // refused (inside another site): copied instead
        });
        return;
      }
      this.copy(text);
    } catch {
      /* nothing to share with: fine */
    }
  }

  /** 2.1: copies a text and says so; the old way where the clipboard is closed (a page inside another site). */
  private copy(text: string): void {
    const old = () => {
      const a = document.createElement('textarea');
      a.value = text;
      a.setAttribute('readonly', '');
      a.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(a);
      a.select();
      a.setSelectionRange(0, text.length);
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      a.remove();
      if (ok) this.onCopied();
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => this.onCopied()).catch(old);
    else old();
  }

  /**
   * 3.0: between two levels: Google's consent question, if one waits (see Ads.java). True when it was on screen. Until it
   * is answered no ad is asked for.
   */
  askConsent(): Promise<boolean> {
    const b = this.bridge;
    if (!b || !this.adsOn || typeof b.askConsent !== 'function') return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      this.askDone = resolve;
      try {
        (b as Required<AndroidBridge>).askConsent();
      } catch {
        this.askDone = null;
        resolve(false);
      }
      // Last resort if the shell never answers.
      window.setTimeout(() => resolve(false), 300000);
    });
  }

  /** 2.1: the ads wake up late (see flow.ts). Nothing is shown. */
  startAds(young = false): void {
    if (this.adsOn && young && !this.young) this.child = true; // corrected in the settings: none any more until the next start
    if (this.adsOn || this.child) return;
    this.young = young;
    const b = this.bridge;
    if (young && b && typeof b.startAdsYoung !== 'function') return; // an older shell: rather none
    this.adsOn = true;
    try {
      if (young) b?.startAdsYoung?.();
      else b?.startAds?.();
    } catch {
      /* no ads: fine */
    }
  }

  /** 2.1: shares a picture (PNG data URL) with a text; falls back to the text alone. */
  shareVideo(film: Blob, text: string): void {
    const bridge = this.bridge;
    const name = film.type === 'video/mp4' ? 'fletch.mp4' : 'fletch.webm';
    try {
      if (bridge && typeof bridge.shareVideo === 'function') {
        const read = new FileReader();
        read.onload = () => {
          const b64 = String(read.result).split(',').pop() ?? '';
          bridge.shareVideo?.(b64, film.type, text);
        };
        read.readAsDataURL(film);
        return;
      }
      const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean; share?: (d: unknown) => Promise<void> };
      const data = { files: [new File([film], name, { type: film.type })], text };
      if (!bridge && nav.share && nav.canShare?.(data)) {
        nav.share(data).catch(() => undefined);
        return;
      }
      if (!bridge) {
        // a browser without a share sheet for films: it is saved
        const a = document.createElement('a');
        a.href = URL.createObjectURL(film);
        a.download = name;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        return;
      }
      this.share(text);
    } catch {
      this.share(text);
    }
  }

  shareImage(dataUrl: string, text: string): void {
    try {
      const b64 = dataUrl.startsWith('data:image/png;base64,') ? dataUrl.slice(22) : '';
      if (this.bridge && b64 && typeof this.bridge.shareImage === 'function') {
        this.bridge.shareImage(b64, text);
        return;
      }
      if (!this.bridge && b64 && sharePicture(b64, text)) return;
    } catch {
      /* no picture: the text alone */
    }
    this.share(text);
  }

  /** Opens the e-mail app with the address and subject filled in. */
  mail(to: string, subject: string, body: string): void {
    try {
      if (this.bridge && typeof this.bridge.mail === 'function') {
        this.bridge.mail(to, subject, body);
        return;
      }
      if (!this.bridge) {
        location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
    } catch {
      /* no e-mail app: fine */
    }
  }

  // ---- 2.0.1 NATIVE: reminder, screens from outside, Play updates ----------

  /** The daily reminder, or null where there is none (web, older Android shells). */
  reminder(): ReminderInfo | null {
    try {
      if (!this.bridge || typeof this.bridge.reminderInfo !== 'function') return null;
      const r = JSON.parse(this.bridge.reminderInfo()) as Partial<ReminderInfo>;
      return {
        on: !!r.on,
        allowed: !!r.allowed,
        offered: !!r.offered,
        hour: typeof r.hour === 'number' ? r.hour : 18,
        minute: typeof r.minute === 'number' ? r.minute : 0,
      };
    } catch {
      return null;
    }
  }

  setReminder(on: boolean): void {
    this.call(() => this.bridge?.reminderSet?.(on));
  }

  reminderOffered(): void {
    this.call(() => this.bridge?.reminderOffered?.());
  }

  syncReminder(lang: string, doneToday: boolean): void {
    this.call(() => this.bridge?.reminderSync?.(lang, doneToday));
  }

  openNotificationSettings(): void {
    this.call(() => this.bridge?.openNotificationSettings?.());
  }

  /** Screen asked by a shortcut or the reminder while the game was starting, or ''. */
  takeOpen(): string {
    try {
      const s = this.bridge && typeof this.bridge.takeOpen === 'function' ? this.bridge.takeOpen() : '';
      return typeof s === 'string' ? s : '';
    } catch {
      return '';
    }
  }

  /** 2.1: code of the play link that started the app, or null when there is none. Android gives it only once. */
  takeLink(): string | null {
    try {
      const s = this.bridge && typeof this.bridge.takeLink === 'function' ? this.bridge.takeLink() : '';
      return typeof s === 'string' && s ? s : null;
    } catch {
      return null;
    }
  }

  updateStart(): void {
    this.call(() => this.bridge?.updateStart?.());
  }

  updateRestart(): void {
    this.call(() => this.bridge?.updateRestart?.());
  }

  /** Shortcuts shown on a long press on the app icon (Android knows 'daily', 'blitz', 'continue'). */
  setShortcuts(ids: string[]): void {
    this.call(() => this.bridge?.shortcuts?.(ids.join(',')));
  }

  private call(run: () => void): void {
    try {
      run();
    } catch {
      /* older shell or bridge error: nothing to do */
    }
  }
}
