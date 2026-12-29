// Portals: the version for Playgama and the game sites it passes games on to (bash build.sh playgama).
// Their kit, the "Bridge", stands between the game and the site: the language, what the player has saved, the sound,
// the pauses, the ads. bridge.boot.js starts it and reads the saved game before this program runs.
// Nothing of this is in the app nor on the web site: BRIDGE is false there and the bundler drops it.

import { on } from './events';
import { SIGNS } from './icons';

declare const __BRIDGE__: boolean;

/** True in the version for Playgama. */
export const BRIDGE: boolean = typeof __BRIDGE__ !== 'undefined' && __BRIDGE__;

/** Under the logo: a game site wants to read in the game the title it shows itself (« Fletch: Arrow Puzzle 3D »). */
export const KIT_TITLE = 'Arrow Puzzle 3D';

/** Hymns stay out of this version (Playgama's rule 4.1.3): other tunes take their place. */
export const KIT_TUNES: Readonly<Record<string, string>> = BRIDGE ? { grace: 'greensleeves', saints: 'entertainer', halls: 'bells' } : {};

interface Hub {
  on(event: string, fn: (value: never) => void): unknown;
  off?(event: string, fn: (value: never) => void): unknown;
}
interface Kit {
  EVENT_NAME: Record<string, string>;
  platform: Hub & { language?: string; isAudioEnabled?: boolean; sendMessage(name: string, more?: Record<string, string>): Promise<unknown> | undefined };
  advertisement: Hub & {
    isInterstitialSupported?: boolean;
    isRewardedSupported?: boolean;
    showInterstitial(place?: string): unknown;
    showRewarded(place?: string): unknown;
  };
  setGameLoadingProgress?(percent: number): void;
}

const kit: Kit | null = BRIDGE ? ((window as unknown as { bridge?: Kit }).bridge ?? null) : null;

/** What the kit answers, or `none` when it cannot (a site that knows only half of it). */
function ask<T>(fn: (k: Kit) => T, none: T): T {
  if (!kit) return none;
  try {
    return fn(kit) ?? none;
  } catch {
    return none;
  }
}

/** The language of the player on that site ('' = unknown). */
export const kitLanguage = (): string => ask((k) => String(k.platform.language ?? ''), '');

// ---- sound -------------------------------------------------------------------------------------

/** The site has switched the sound off (for good, or as long as an ad is on): nothing may be heard, whatever the game plays. */
let silent = false;
const taps: { gain: GainNode; ctx: AudioContext }[] = [];

/**
 * Every sound of the game ends at `destination`. Here a volume of our own stands in front of it, so that "no sound" holds
 * for everything at once, also for a sound that starts later. Must run before the first sound (the first touch).
 */
function soundGate(): void {
  const Real = window.AudioContext;
  if (!Real) return;
  class Gated extends Real {
    private readonly gate: GainNode;
    constructor(o?: AudioContextOptions) {
      super(o);
      this.gate = super.createGain();
      this.gate.gain.value = silent ? 0 : 1;
      this.gate.connect(super.destination);
      taps.push({ gain: this.gate, ctx: this });
    }
    get destination(): AudioDestinationNode {
      return (this.gate ?? super.destination) as unknown as AudioDestinationNode;
    }
  }
  window.AudioContext = Gated;
}

function hush(on: boolean): void {
  silent = on;
  for (const t of taps) t.gain.gain.setTargetAtTime(on ? 0 : 1, t.ctx.currentTime, 0.02);
}

// ---- ads ---------------------------------------------------------------------------------------

/** Longest wait for an ad that never says anything: the game goes on. */
const NO_ANSWER_MS = 7000;

function show(kind: 'INTERSTITIAL' | 'REWARDED', place: string): Promise<boolean> {
  if (!kit) return Promise.resolve(false);
  const { advertisement: ads, EVENT_NAME } = kit;
  const event = EVENT_NAME[`${kind}_STATE_CHANGED`];
  return new Promise((resolve) => {
    let earned = false;
    let over = false;
    let wait = 0;
    const end = () => {
      if (over) return;
      over = true;
      window.clearTimeout(wait);
      ads.off?.(event, hear);
      resolve(earned);
    };
    const hear = (state: string) => {
      if (state === 'opened') window.clearTimeout(wait); // it is on: it says itself when it is over
      else if (state === 'rewarded') earned = true;
      else if (state === 'closed' || state === 'failed') end();
    };
    wait = window.setTimeout(end, NO_ANSWER_MS);
    try {
      ads.on(event, hear);
      if (kind === 'REWARDED') ads.showRewarded(place);
      else ads.showInterstitial(place);
    } catch {
      end();
    }
  });
}

/** The break between two boards. The kit decides whether an ad is due; always resolves. */
export async function kitBreak(): Promise<void> {
  if (ask((k) => !!k.advertisement.isInterstitialSupported, false)) await show('INTERSTITIAL', 'level_completed');
}

/** Can the player choose an ad for a reward? (No button otherwise.) */
export const kitVideoReady = (): boolean => ask((k) => !!k.advertisement.isRewardedSupported, false);

/** An ad the player chose. True only when the site says that the reward is earned. */
export const kitVideo = (tag: string): Promise<boolean> => (kitVideoReady() ? show('REWARDED', tag) : Promise.resolve(false));

// ---- signs instead of emoji ----------------------------------------------------------------------

const WHO: Record<string, string> = {
  '🏆': 'cup', '🎨': 'palette', '🖼': 'frame', '🎁': 'gift', '🔒': 'padlock', '❄': 'snow', '🩹': 'plaster', '🛡': 'shield', '🎯': 'target',
  '❤': 'heart', '🖤': 'lost', '⏱': 'watch', '🏁': 'flag', '⭐': 'star', '✨': 'sparkles', '🏹': 'arrows', '⚡': 'bolt', '💡': 'bulb',
  '🗺': 'map', '📚': 'books', '🔁': 'again', '📅': 'calendar', '🔥': 'flame', '🏅': 'medal', '🔓': 'open', '❔': 'ask', '💣': 'bomb',
  '🤝': 'friends', '🎉': 'party', '⏰': 'alarm', '👉': 'on',
};
const ANY = new RegExp(`(?:${Object.keys(WHO).join('|')})\\uFE0F?`, 'gu');

/** Puts our own drawings where a text has an emoji: they look different on every device, and some sites do not want them. */
function dress(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.nodeValue ?? '';
    ANY.lastIndex = 0;
    if (!text || !ANY.test(text)) return;
    const parent = node.parentElement;
    if (!parent || /^(TEXTAREA|SCRIPT|STYLE|TITLE)$/.test(parent.tagName) || parent.closest('svg')) return;
    const box = document.createElement('template');
    let from = 0;
    ANY.lastIndex = 0;
    for (let m = ANY.exec(text); m; m = ANY.exec(text)) {
      if (m.index > from) box.content.append(text.slice(from, m.index));
      const pic = document.createElement('span');
      pic.className = 'sg';
      pic.innerHTML = SIGNS[WHO[m[0].replace('\uFE0F', '')]] ?? '';
      box.content.append(pic);
      from = m.index + m[0].length;
    }
    if (from < text.length) box.content.append(text.slice(from));
    parent.replaceChild(box.content, node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const found: Node[] = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    ANY.lastIndex = 0;
    if (ANY.test(n.nodeValue ?? '')) found.push(n);
  }
  found.forEach(dress);
}

// ---- the start -----------------------------------------------------------------------------------

export interface Game {
  /** The site wants quiet (an ad is on, the player looks at another tab), or lets the game go on. */
  fromSite(paused: boolean): void;
}

let told = false;

/** The first screen can be played: the site takes its own loading picture away. */
function ready(): void {
  if (told) return;
  told = true;
  ask((k) => k.setGameLoadingProgress?.(100), undefined);
  say('game_ready');
}

function say(name: string, more?: Record<string, string>): void {
  try {
    void Promise.resolve(kit?.platform.sendMessage(name, more)).catch(() => undefined);
  } catch {
    /* a site that does not know this word */
  }
}

/** Before the game is made: the sound gate, the signs. */
export function kitBefore(): void {
  if (!BRIDGE) return;
  document.documentElement.dataset.kit = '1';
  silent = !ask((k) => k.platform.isAudioEnabled !== false, true);
  soundGate();
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') dress(m.target);
      else m.addedNodes.forEach(dress);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
  ask((k) => k.setGameLoadingProgress?.(70), undefined);
}

/** The game exists: it follows the site from here on. */
export function kitStart(game: Game): void {
  if (!BRIDGE) return;
  dress(document.body);
  ask((k) => {
    k.platform.on(k.EVENT_NAME.AUDIO_STATE_CHANGED, ((enabled: boolean) => hush(!enabled)) as (v: never) => void);
    k.platform.on(k.EVENT_NAME.PAUSE_STATE_CHANGED, ((paused: boolean) => game.fromSite(paused)) as (v: never) => void);
    return true;
  }, false);
  on((e) => {
    if (e.type === 'start') say('level_started', { world: e.kind, level: String(e.n || e.day || 1) });
    else if (e.type === 'win') say('level_completed', { world: e.kind, level: String(e.n || e.day || 1) });
    else if (e.type === 'fail') say('level_failed', { world: e.kind });
  });
  // The landscape of the first screen is there (scenery.ts landed() marks it, at the latest after 1.5 s) and has been painted.
  const look = () => {
    if (document.documentElement.dataset.ready !== '1') return void window.setTimeout(look, 60);
    requestAnimationFrame(() => requestAnimationFrame(ready));
  };
  look();
  window.setTimeout(ready, 6000); // whatever happens: the site must not wait for ever
}
