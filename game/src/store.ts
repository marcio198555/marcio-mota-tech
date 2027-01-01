// Saved progress and settings. Everything stays on the device.

import { duelSave, freshDuel } from './duel'; // 5.0
import { freshIsle, isleSave } from './isle-code'; // 5.0
import { fanSave, freshFans } from './fans'; // 5.0
import type { FanSave } from './fans';
import type { IsleSave } from './isle-code';
import { freshKart, kartSave } from './kart-save'; // 5.0
import { freshTour, tourSave } from './goals'; // 5.0
import type { TourSave } from './goals';
import { freshLong, longSave } from './long'; // 5.0
import type { LongSave } from './long';
import type { KartSave } from './kart-save';
import type { DuelSave } from './duel';
import { fresh3, keepAt, kept3 } from './journey3';
import type { Save3 } from './journey3';

export interface Settings {
  sound: boolean;
  haptics: boolean;
  theme: 'dark' | 'light';
  colors: 'dir' | 'mono';
  /** Arrow colour set (see palettes.ts). */
  palette: string;
  /** 'auto' or a language code. */
  lang: string;
  /** Zen mode: a blocked arrow costs no heart (it still costs a star). */
  zen: boolean;
  /** 5.0: on big boards, a mark at the edge says where a way is free (not for experts). */
  guide?: boolean;
  /** Background music (separate from the sound effects). */
  music: boolean;
  /** 3.0: every arrow plays the next note of a tune. Off: the sounds of 2.1. */
  melodies: boolean;
  /** 3.0: day and night follow the clock of the phone (`theme` is then only what it is right now). Not set: a save from before 3.0. */
  clock?: boolean;
  /** 3.0: "8D sound", the music around the head. Not set: on in the app as soon as headphones are there, off in a browser. */
  space?: boolean;
  /** Special arrows (padlocks, mystery arrows, bombs). Off: every level is classic. */
  special: boolean;
  /** 4.0: the style the player chose: plain, for those who love the puzzle itself, or the family's with its lands and toys.
   *  Not set: he has not chosen yet (the choice is offered once; until then the game is as before 4.0). */
  style?: 'pure' | 'family';
  /** 4.0: flat boards, or eggs and balls to turn. Not set: flat, as before 4.0. */
  view?: '2d' | '3d';
  /** 4.0: how hard the player wants his levels: 0 easy, 1 medium, 2 hard, 3 expert. Not set: medium, the game as it always was. */
  hard?: number;
  /** Moving effects: particles, animated backgrounds, snow. Off = calm display. */
  effects: boolean;
  /** Short encouragements such as "Combo x5" (never drawn over the board). */
  praise: boolean;
}

/** One of the three missions of the day. */
export interface Mission {
  /** What to do, e.g. 'levels', 'perfect', 'combo', 'daily', 'unlock', 'defuse'. */
  kind: string;
  /** How many times. */
  goal: number;
  /** Progress so far. */
  have: number;
  /** Reward collected. */
  claimed: boolean;
}

/** Lifetime numbers shown on the statistics screen. */
export interface Stats {
  /** 5.0: the last two weeks in which something was played: [week, arrows, slips, boards, ms, longest combo]. */
  weeks?: number[][];
  /** 5.0: by difficulty step, from the day this was counted first: [boards, arrows, slips, longest combo]. */
  steps?: number[][];
  arrows: number;
  levels: number;
  perfect: number;
  bestCombo: number;
  /** Time spent on boards, in milliseconds. */
  playMs: number;
  unlocks: number;
  defuses: number;
  reveals: number;
  hints: number;
  dailies: number;
}

/** 2.1: a picture that is not finished: the arrows already gone (in order) and the state of the board. */
export interface PicRun {
  id: number;
  gone: number[];
  hearts: number;
  mistakes: number;
  secs: number;
  /** The free refill of the hearts was used. */
  helped: boolean;
}

/**
 * 3.0: a level or a daily challenge that is not finished, kept like a picture: the arrows that are gone, in order.
 * `key`: which board it is, `total`: its arrows, `bombs`: the moves left on its bombs.
 */
export interface BoardRun {
  key: string;
  total: number;
  gone: number[];
  hearts: number;
  mistakes: number;
  secs: number;
  bombs: [number, number][];
  /** 3.17: the step back of this board is used. */
  back?: number;
}

export interface Save {
  v: 1;
  /** Next level to play: the highest one unlocked. */
  level: number;
  /** Best stars per finished level. */
  stars: Record<string, number>;
  /** Extra hints earned (the free hint of each level is not counted here). */
  hints: number;
  /** Levels finished for the first time. */
  wins: number;
  settings: Settings;
  /** 5.0: the workshop. */
  shop?: { draft: string; mask: string; boards: string[] };
  daily: {
    /** Day index -> stars. */
    done: Record<string, number>;
    streak: number;
    best: number;
    last: number;
    // 2.0.1 PROGRESS: streak shield, repair, scores of the days
    /** Week (see streak.ts weekOf) whose shield was used, -1 = never. */
    shield: number;
    /** Missed days saved by the shield. */
    kept: number[];
    /** Days whose board was won the next day (repaired). */
    fixed: number[];
    /** Streak broken by today's win, still repairable today: [streak, last day]; empty = none. */
    lost: number[];
    /** Where the row stood, [streak, last day], before a win with the clock set back (streak.ts). */
    was?: number[];
    /** Day index -> [hearts left, seconds] of the best win, for the share card. */
    score: Record<string, number[]>;
    /** 5.0: months (year.ts) whose seal was given. */
    months?: number[];
  };
  seen: {
    blocked: boolean;
    zoom: boolean;
    review: number;
    /** 5.0: levels won when the game last stopped the player with a question of its own (flow.ts mayInterrupt). */
    askedAt?: number;
    peek: boolean;
    /** Tutorials of the new arrow kinds already shown. */
    lock: boolean;
    bomb: boolean;
    fog: boolean;
    ice?: boolean;
    ribbon?: boolean;
    vane?: boolean;
    /** 3.4: the first touch on ice, and on a weathercock that looks at a wall, brought its card back (no heart lost). */
    iceTap?: boolean;
    vaneTap?: boolean;
    /** 2.0.1 DYNAMIC: the "two arrows here, tap again" tip was shown. */
    tap?: boolean;
    /** 2.1: the card that explains the hidden pictures was shown. */
    pic?: boolean;
    /** 2.1: the player already heard that a hidden picture is waiting. */
    picAsk?: boolean;
    /** 5.0: « what's new » for somebody who comes from 4.0: false while it waits for him (main.ts news). */
    news5?: boolean;
    /** 4.0.2: the player has put the heart off himself (« later »): it does not come by itself again. */
    picLater?: boolean;
    /** 3.0: told once that the sound goes around the head with headphones. */
    space?: boolean;
    /** 4.0.1: how often the tip « hold an arrow to see its way » was shown (three times at most). */
    peekTold?: number;
    /** 4.0.1: the 3D was shown to this player (the whole page of the choice, the invitation after the third level, or his own switch). */
    offer3d?: boolean;
    /** 5.0: the page of the duel was open. */
    duel?: boolean;
    /** 4.0.1 (second round): how often the line about the flames beside the name of a level was shown (twice at most). */
    flames?: number;
  };
  ads: { lastAt: number; since: number };
  /** 5.0: how old the player is, as a group (age.ts: 1 under 13, 2 = 13 to 15, 3 = 16 and over; 0 = closed without an answer), and when he said so. */
  age: { g: 0 | 1 | 2 | 3; at: number; n?: number } | null;
  stats: Stats;
  /** Missions of the day `day` (day index, see levels.ts dayIndex). */
  missions: { day: number; list: Mission[]; bonus: boolean };
  /** World chests already opened, by world number (1-based). */
  chests: Record<string, boolean>;
  /** 2.0.1 DYNAMIC: Blitz mode: best score and number of runs finished. */
  rush: { best: number; runs: number };
  // 2.1: hidden pictures
  /** Album number -> best stars. */
  pics: Record<string, number>;
  /** Album number -> seconds of the best win (score to beat when it is shared). */
  picBest: Record<string, number>;
  /** Pictures open at the last visit of the album (later ones wear a "new" badge). */
  picSeen: number;
  /** Pages of the album (from 0) whose reward was given. */
  picPages: Record<string, boolean>;
  /** A picture left before its end: it goes on from there. */
  picRun: PicRun | null;
  /** 3.0: the last boards that were left before their end, the newest first. */
  runs: BoardRun[];
  /** Version that created this save (21 = 2.1, 30 = 3.0), 0 before 2.1: those players keep the whole home screen. */
  born: number;
  /** 4.0: the journey in 3D, one for each style (journey3.ts). */
  d3: { pure: Save3; family: Save3 };
  /** 5.0: the duels. */
  duel: DuelSave;
  /** 5.0: the island of the toys. */
  isle: IsleSave;
  /** 5.0: free play, the arrow of gold, one heart, the tower. */
  fan: FanSave;
  /** 5.0: the kart races. */
  kart: KartSave;
  /** 5.0: the difficulty chosen for each game that has its own (difficulty.ts). */
  steps: Record<string, number>;
  /** 5.0: the master journey, the weeks and the endless road (long.ts). */
  long: LongSave;
  /** 5.0: the grand tour through all games (goals.ts). */
  tour: TourSave;
  /** First journey level with the boards of 5.0. */
  newFrom: number;
}

/** 2.1: written in new saves (3.0: 30). */
const BORN = 50; // 5.0

const KEY = 'fletch.save.v1';

function defaults(): Save {
  return {
    v: 1,
    level: 1,
    stars: {},
    hints: 2,
    wins: 0,
    age: null,
    settings: { sound: true, haptics: true, theme: 'dark', clock: true, colors: 'dir', palette: 'classic', lang: 'auto', zen: false, music: true, melodies: true, special: true, effects: true, praise: true },
    daily: { done: {}, streak: 0, best: 0, last: -1, shield: -1, kept: [], fixed: [], lost: [], score: {} }, // 2.0.1 PROGRESS: new daily fields
    seen: { blocked: false, zoom: false, review: 0, peek: false, lock: false, bomb: false, fog: false, ice: false, ribbon: false, vane: false },
    ads: { lastAt: 0, since: 0 },
    stats: { arrows: 0, levels: 0, perfect: 0, bestCombo: 0, playMs: 0, unlocks: 0, defuses: 0, reveals: 0, hints: 0, dailies: 0 },
    missions: { day: -1, list: [], bonus: false },
    chests: {},
    rush: { best: 0, runs: 0 }, // 2.0.1 DYNAMIC:
    pics: {}, // 2.1
    picBest: {},
    picSeen: 0,
    picPages: {},
    picRun: null,
    runs: [],
    born: BORN,
    d3: { pure: fresh3(), family: fresh3() },
    duel: freshDuel(), // 5.0
    isle: freshIsle(), // 5.0
    fan: freshFans(),
    kart: freshKart(),
    steps: {},
    long: freshLong(),
    tour: freshTour(),
    newFrom: 1,
  };
}

// 2.0.1 PROGRESS: one merge for a stored save and an imported backup: defaults for every missing field.
/** 4.0: a 3D journey as it was saved, or a new one. */
function way3(w: Partial<Save3> | undefined): Save3 {
  const out = fresh3();
  if (!w || typeof w !== 'object') return out;
  if (Number(w.level) >= 1) out.level = Math.floor(Number(w.level));
  if (w.stars && typeof w.stars === 'object') out.stars = { ...w.stars };
  // 4.0.1: the boards left half done (the newest one last, so that it ends up as `at`)
  const kept = [...(Array.isArray(w.more) ? w.more.slice(0, 4) : []), w.at].map(kept3).filter((k): k is NonNullable<typeof k> => !!k);
  for (const k of kept) keepAt(out, k);
  return out;
}

/** 5.0: the difficulties of the games as they were saved: only the four steps. */
function stepsSave(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, s] of Object.entries(v)) if (s === 0 || s === 1 || s === 2 || s === 3) out[k] = s;
  return out;
}

/**
 * The first journey level that gets the boards of 5.0 (long.ts: journeyLevel). A save from before keeps every board it
 * has seen: those below its level, and its level too when that one is begun.
 */
function newFrom(s: Partial<Save>): number {
  if (Number(s.newFrom) >= 1) return Math.floor(Number(s.newFrom));
  const level = Number(s.level) >= 1 ? Math.floor(Number(s.level)) : 1;
  const begun = Array.isArray(s.runs) && s.runs.some((r) => String(r?.key).startsWith(`level ${level} `));
  return begun ? level + 1 : level;
}

const whole = (v: unknown, most: number, or = 0): number => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(0, Math.min(most, n)) : or;
};

/** A damaged save (or one written by hand): every number is a whole number in reason, every switch of its kind, what is broken goes. */
function numbers(out: Save, d: Save): void {
  const set = out.settings as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(d.settings)) if (typeof set[k] !== typeof v) set[k] = v;
  // a word the game does not know would stop it at its start (« theme » picks a set of colours by its name)
  for (const [k, known] of [['theme', ['dark', 'light']], ['colors', ['dir', 'mono']]] as const) if (!(known as readonly unknown[]).includes(set[k])) set[k] = d.settings[k];
  if (set.style !== undefined && set.style !== 'pure' && set.style !== 'family') delete set.style;
  out.level = Math.max(1, whole(out.level, 1e7, 1));
  out.hints = whole(out.hints, 1e6);
  out.wins = whole(out.wins, 1e7);
  const stats = out.stats as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(d.stats)) if (typeof v === 'number') stats[k] = whole(stats[k], 1e12);
  out.ads = { lastAt: whole(out.ads.lastAt, 1e15), since: whole(out.ads.since, 1e6) };
  out.daily.streak = whole(out.daily.streak, 1e5);
  out.daily.best = whole(out.daily.best, 1e5);
  if (typeof out.daily.last !== 'number' || !Number.isFinite(out.daily.last)) out.daily.last = -1;
  const was: unknown = out.daily.was;
  if (was !== undefined && !(Array.isArray(was) && was.length === 2 && was.every((n) => Number.isFinite(n)))) delete out.daily.was;
  const list = out.missions.list;
  if (!Array.isArray(list) || !list.every((m) => m && typeof m.kind === 'string' && m.goal > 0)) out.missions = d.missions;
  const shop = out.shop as unknown as { draft?: unknown; mask?: unknown; boards?: unknown } | undefined;
  if (shop !== undefined) {
    if (!shop || typeof shop !== 'object') delete out.shop;
    else
      out.shop = {
        draft: typeof shop.draft === 'string' ? shop.draft : '',
        mask: typeof shop.mask === 'string' ? shop.mask : '',
        boards: Array.isArray(shop.boards) ? shop.boards.filter((b): b is string => typeof b === 'string') : [],
      };
  }
}

export function mergeSave(parsed: Partial<Save>): Save {
  const d = defaults();
  const out: Save = {
    ...d,
    ...parsed,
    settings: { ...d.settings, ...(parsed.settings ?? {}) },
    daily: { ...d.daily, ...(parsed.daily ?? {}) },
    seen: { ...d.seen, ...(parsed.seen ?? {}) },
    ads: { ...d.ads, ...(parsed.ads ?? {}) },
    stars: { ...(parsed.stars ?? {}) },
    stats: { ...d.stats, ...(parsed.stats ?? {}) },
    missions: { ...d.missions, ...(parsed.missions ?? {}) },
    chests: { ...(parsed.chests ?? {}) },
    rush: { ...d.rush, ...(parsed.rush ?? {}) }, // 2.0.1 DYNAMIC:
    pics: { ...(parsed.pics ?? {}) }, // 2.1
    picBest: { ...(parsed.picBest ?? {}) },
    picPages: { ...(parsed.picPages ?? {}) },
    picSeen: Number(parsed.picSeen) || 0,
    picRun: parsed.picRun && parsed.picRun.id > 0 && Array.isArray(parsed.picRun.gone) ? parsed.picRun : null,
    runs: (Array.isArray(parsed.runs) ? parsed.runs : []).filter((r) => r && typeof r.key === 'string' && Array.isArray(r.gone) && Array.isArray(r.bombs)),
    born: Number(parsed.born) || 0, // a save made before 2.1 does not have it
    d3: { pure: way3(parsed.d3?.pure), family: way3(parsed.d3?.family) }, // 4.0
    duel: duelSave(parsed.duel), // 5.0
    isle: isleSave(parsed.isle), // 5.0
    fan: fanSave(parsed.fan),
    kart: kartSave(parsed.kart),
    steps: stepsSave(parsed.steps),
    long: longSave(parsed.long),
    tour: tourSave(parsed.tour),
    newFrom: newFrom(parsed),
    age: parsed.age && [0, 1, 2, 3].includes(parsed.age.g) && Number(parsed.age.at) > 0 ? { g: parsed.age.g, at: Number(parsed.age.at), ...(parsed.age.n ? { n: whole(parsed.age.n, 9) } : {}) } : null,
  };
  // 5.0: a save written by 4.0 (it has the 3D ways and nothing of 5.0 yet) with levels won: « what's new » waits for its player, once
  if (parsed.newFrom === undefined && parsed.d3 && Number(parsed.wins) > 0 && parsed.seen?.news5 === undefined) out.seen.news5 = false;
  numbers(out, d);
  const dl = out.daily;
  for (const k of ['kept', 'fixed', 'lost'] as const) if (!Array.isArray(dl[k])) dl[k] = [];
  if (!dl.score || typeof dl.score !== 'object') dl.score = {};
  if (typeof dl.shield !== 'number') dl.shield = -1;
  if (!out.stars || typeof out.stars !== 'object') out.stars = {};
  if (!dl.done || typeof dl.done !== 'object') dl.done = {};
  // 3.0: a save from before 3.0: whoever had chosen the day keeps it, everybody else sees day and night by the clock.
  if (parsed.settings && parsed.settings.clock === undefined) out.settings.clock = parsed.settings.theme !== 'light';
  return out;
}

export interface Mirror {
  load(): string;
  save(json: string): void;
}

export class Store {
  data: Save;
  /** 2.1: no save was found: a brand-new player. */
  readonly fresh: boolean = true;
  private timer = 0;
  /** 5.0: how often it was written: tells which copy is the newer one. */
  private wrote = 0;
  private readonly mirror: Mirror | null;

  /** `mirror` is a second copy kept by the Android app (it is part of the phone backup). */
  constructor(mirror: Mirror | null = null) {
    this.mirror = mirror;
    this.data = defaults();
    // 2.1: the copy of the page, or, when it is missing or damaged, the one kept by Android.
    // 5.0: the newer one of the two: a page that Android kills right after a win has often not written its own copy yet.
    const copies: (Partial<Save> & { wrote?: unknown })[] = [];
    for (const read of [() => localStorage.getItem(KEY), () => (mirror ? mirror.load() : null)]) {
      try {
        const q = JSON.parse(read() || 'null') as Partial<Save> | null;
        if (q && typeof q === 'object') copies.push(q);
      } catch {
        // unreadable or blocked storage: the other copy
      }
    }
    const age = (q: { wrote?: unknown }): number => (typeof q.wrote === 'number' && q.wrote > 0 ? q.wrote : 0);
    copies.sort((a, b) => age(b) - age(a));
    for (const q of copies) {
      try {
        this.data = mergeSave(q); // 2.0.1 PROGRESS: shared with the backup import
        this.wrote = Math.max(...copies.map(age));
        this.fresh = false; // 2.1
        break;
      } catch {
        // Damaged: the next copy, or a fresh start.
        this.data = defaults();
      }
    }
  }

  /** Writes soon, grouping quick successive changes into one write. */
  save(): void {
    if (this.timer) return;
    this.timer = window.setTimeout(() => {
      this.timer = 0;
      this.flush();
    }, 250);
  }

  flush(): void {
    const json = JSON.stringify({ ...this.data, wrote: ++this.wrote });
    try {
      localStorage.setItem(KEY, json);
    } catch {
      // Storage full or blocked: progress simply is not kept here.
    }
    if (this.mirror) this.mirror.save(json);
  }

  /** 2.0.1 PROGRESS: replaces the whole save (backup import), written at once. */
  replace(data: Save): void {
    this.data = data;
    this.flush();
  }

  reset(): void {
    const { settings, age } = this.data;
    this.data = defaults();
    this.data.settings = settings;
    this.data.age = age; // 5.0: no second try by erasing everything
    this.flush();
  }
}
