// Draws the board on a canvas and turns touches into taps on arrows.
// The canvas is only redrawn while something moves, to spare the battery.

import { PLUMES, drawBrass, drawChips, drawCount, drawCrack, drawIce, drawRibbon, drawShards } from './kinds-draw';
import type { Pt } from './kinds-draw';
import { MATS, tileComing, tileOf } from './stuffs'; // 5.0
import type { Slab, Stuff } from './stuffs';
import type { Leave, SetLook } from './sets'; // 5.0: collections
import { drawBit, leaveBits } from './bits';
import { onLost2d, settling, whenBack } from './back'; // 3.0.1
import type { ClayArrows } from './gl'; // 2.1
import { Board } from './board';
import { DX, DY } from './types';
import type { Arrow, Dir, Level } from './types';
import { keepShare } from './chip'; // 5.0
import { dprUpTo, goLite, lite } from './lite'; // 2.1
import { calm } from './motion';
import { TINTS, drawBomb, drawHand, drawKey, drawNote, drawPadlock, drawQuestion, loadMarks } from './play-draw'; // 2.0 PLAY; 2.1: drawHand; 3.0: drawNote
import { NEAR_PX, UNSURE_PX, chooseTap } from './taps'; // 2.0.1 DYNAMIC: fair taps
import type { TapCandidate, TapChoice } from './taps'; // 2.0.1 DYNAMIC:
import { PicturePaint } from './picture-paint'; // 2.1
import { picture, vivid } from './pictures'; // 2.1; 3.0: vivid
import { paler, tones } from './relief'; // 2.1

export interface Theme {
  dirs: readonly [string, string, string, string];
  mono: string;
  /** 5.0: all other arrows on a board with an arrow of gold. */
  quiet?: string;
  dot: string;
  danger: string;
  hint: string;
  spark: readonly string[];
  /** 2.1: hidden pictures: colour of all the arrows, tiles not painted yet, shadow under the arrows. */
  ink: string;
  tile: string;
  edge: string;
  shadow: string;
  /** Strength of the light behind a finished picture. */
  halo: number;
  /** 5.0: the board is a solid slab: its face from top to bottom, the edge one sees below it, its bright rim, the shadow it throws; and the shadow of the arrows on it. */
  plate: readonly [string, string];
  lip: string;
  rim: string;
  seat: string;
  drop: string;
  /** 5.0: what the slab and the arrows are made of. */
  stuff?: Stuff;
  /** 5.0: a set of the collections is worn: its trim, what arrows leave behind. */
  set?: SetLook;
  /** ... and how strong its relief is here. */
  deep?: number;
}

export const THEMES: Record<'dark' | 'light', Theme> = {
  dark: {
    dirs: ['#58C4FF', '#FFD166', '#FF6B8B', '#5FE3A1'],
    mono: '#E6ECFF',
    quiet: '#8291CE',
    dot: 'rgba(176,192,255,0.22)',
    danger: '#FF4558',
    hint: '#FFFFFF',
    spark: ['#58C4FF', '#FFD166', '#FF6B8B', '#5FE3A1', '#FFFFFF'],
    ink: '#FFF4DC',
    tile: '#3D4468',
    edge: '#282E4B',
    shadow: 'rgba(12,15,36,0.5)',
    halo: 0.42,
    plate: ['#222B66', '#1A2152'],
    lip: '#0E1339',
    rim: 'rgba(196,208,255,0.36)',
    seat: 'rgba(4,6,28,0.5)',
    drop: 'rgba(5,8,32,0.55)',
  },
  light: {
    dirs: ['#1273C4', '#E8640A', '#D42F5C', '#0B8F62'],
    mono: '#232B45',
    quiet: '#8A97BE',
    dot: 'rgba(120,88,40,0.24)',
    danger: '#D81E34',
    hint: '#141A2E',
    spark: ['#1273C4', '#E8640A', '#D42F5C', '#0B8F62', '#232B45'],
    ink: '#232B45',
    tile: '#C3CBE0',
    edge: '#A3AECB',
    shadow: 'rgba(255,255,255,0.55)',
    halo: 0.25,
    plate: ['#FFFDF8', '#FFF6E6'],
    lip: '#E2C391',
    rim: 'rgba(255,255,255,1)',
    seat: 'rgba(110,70,16,0.3)',
    drop: 'rgba(96,66,24,0.20)',
  },
};

/** 5.0: the board of the plain style: charcoal, with a thin line of gold. */
export const PURE_BOARD: Theme = { ...THEMES.dark, quiet: '#77829B', dot: 'rgba(240,226,190,0.17)', plate: ['#1D2332', '#151A26'], lip: '#07090F', rim: 'rgba(236,214,158,0.34)', seat: 'rgba(0,0,0,0.6)', drop: 'rgba(0,0,0,0.55)' };

const down2 = (g: CanvasRenderingContext2D, a: string, b: string, h: number): CanvasGradient => {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, a);
  f.addColorStop(1, b);
  return f;
};

/** 5.0: a theme in the stuff of a world. `dark`, `light`: the themes with the colours of the player's arrows. */
export function dressed(stuff: Stuff | undefined, dark: Theme, light: Theme | null): Theme {
  if (!stuff) return light ?? dark;
  const day = light && stuff.light;
  return { ...(day ? light : dark), ...(day ? (stuff.light as Slab) : stuff.dark), stuff, deep: stuff.deep[day ? 1 : 0] };
}

interface ExitAnim {
  a: Arrow;
  t0: number;
  dur: number;
  steps: number;
  total: number;
  color: string;
  rippled: boolean;
  /** 3.0: the arrow played a note (`pair`: several): it rises where the arrow leaves the board. */
  note?: { color: string; pair: boolean };
  /** 5.0: it takes a little swing back before it goes (ms, and how far in cells). */
  wind: number;
  pull: number;
  /** The last arrow of the board: slower, and the board answers. */
  last: boolean;
}

/** 3.0: a small note beside the board: it starts at `x`, `y` (cells) on the side the arrow left by. */
interface FreeNote {
  x: number;
  y: number;
  dir: number;
  t0: number;
  color: string;
  pair: boolean;
}

interface BumpAnim {
  a: Arrow;
  t0: number;
  dur: number;
  reach: number;
  blocker: number;
}

interface Ripple {
  x: number;
  y: number;
  t0: number;
  color: string;
  /** 2.0.1 DYNAMIC: size factor and life of big rings (bursts, shock waves). */
  k?: number;
  life?: number;
  /** 2.0.1 DYNAMIC: x and y are screen pixels (they survive a change of board). */
  px?: boolean;
  /** 2.0.1 DYNAMIC: a soft filled glow instead of a ring. */
  fill?: boolean;
  /** 4.0.2: how much thicker than usual its line is. */
  w?: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  t0: number;
  life: number;
  color: string;
  size: number;
  /** 2.0.1 DYNAMIC: a round dot (exit puff) instead of an arrow-head shaped confetti. */
  dot?: boolean;
  /** 2.0.1 DYNAMIC: debris of a blast: slow motion for a moment, then full speed. */
  slow?: boolean;
  /** 5.0: what an arrow of a set leaves behind. */
  kind?: Leave;
}

/** 2.0.1 DYNAMIC: no more than this many particles at a time. */
const MAX_SPARKS = 40;
/** So long nothing has moved before the mark to a free arrow comes. */
const GUIDE_MS = 2200;
/** 2.0.1 DYNAMIC: Blitz, next board sliding in; screen shake of a blast; glow of a doubtful tap; glow of an opened padlock. */
const SLIDE_MS = 300;
/** 3.0: it listens a little earlier: by the time the finger is up again, the board is in its place. */
const SLIDE_OPEN_MS = 190;
const SHAKE_MS = 340;
const DOUBT_MS = 950;
const WHY_MS = 1200; // 3.18: how long a refused touch shows what is in the way
const GLOW_MS = 650;
/** 3.0: a second touch on the arrow of an unclear touch counts within this time. */
const ASK_MS = 4000;
/** 2.0.1 DYNAMIC: warm glow of the two arrows of a doubtful touch (readable on dark and light boards). */
const DOUBT_GLOW = '#FFC23D';
/** 3.0: life of a rising note, and its height in pixels. */
const NOTE_MS = 1050;
const NOTE_H = 21;
/** 2.1: a zoomed picture comes back to its full size in this time before it closes up. */
const UNZOOM_MS = 300;

/** 5.0: the slab under a board: how far it reaches beyond the outer cells and how thick it is (in cells); its distance to the edge of the screen (px). */
const RIM = 0.34;
const LIP = 0.17;
const PAD = 8;
/** Arrival wave: time for the wave to cross the board, and for one arrow to appear. */
const INTRO_SPREAD = 420;
const INTRO_MS = 320;

// 3.0: lift-off. A free arrow rises from the board towards the player (it looks RISE bigger, with a little too much at
// first), then flies out along its way, a little longer than it is, and still higher at the end. It takes no time of its
// own: the flight begins slowly anyway. The arrows around it give way for a moment.
const RISE = 0.1;
const RISE_MS = 95;
const FLY = 0.09;
const STRETCH = 0.45;
const DIP_MS = 90;
/** 3.0: a new board: the arrows fall onto it from this high. */
const DROP = 0.42;
/** 3.0: share of the time of a refused arrow until it knocks on what blocks it. */
const KNOCK_AT = 0.34;

/** Height of an arrow `age` ms after the touch; `u`: 0 to 1 on its way out. */
function heightOf(age: number, u: number): number {
  const v = Math.min(1, age / RISE_MS) - 1;
  return RISE * (1 + 2.7 * v * v * v + 1.7 * v * v) + FLY * u * u;
}

function reducedMotion(): boolean {
  return calm();
}
/** 5.0: half the width of the feathers at the tail of an arrow, in cells. */
const FEATHER = 0.285;
const MAX_CELL = 58;
const TINY_CELL = 72; // 4.0.2
const MAX_ZOOM = 3.5;
/** 5.0: the arrow of gold, and the light around it. */
const GOLD = '#FFB81F';
const GOLD_LIGHT = '#FFD861';
/** A finger held this long on an arrow shows its path instead of firing it. */
const PEEK_MS = 320;
// 2.0 PLAY: lengths of the special-arrow animations.
const JOLT_MS = 460;
const REVEAL_MS = 320;
const OPEN_MS = 720;
const BLAST_MS = 420;

// The later kinds (kinds-draw.ts): a weathercock's quarter turn, a crack, the burst, the bow coming undone.
const TURN_MS = 760;
const CRACK_MS = 620;
const BURST_MS = 1150;
const UNTIE_MS = 1500;
/** The cold glint on the ice: how often, how long. */
const GLINT_EVERY = 3800;
const GLINT_MS = 700;

interface Jolt {
  id: number;
  /** Key arrow that glows while this padlocked arrow shakes (-1: none). */
  key: number;
  /** A refused tap (red) rather than a harmless wobble. */
  bad: boolean;
  t0: number;
}

/** 5.0: single cells without an arrow in the middle of a board: the slab has no hole there. (A bigger hole belongs to the shape of the board.) */
function holes(dots: readonly number[], w: number, h: number): number[] {
  const full = new Uint8Array(w * h);
  for (const c of dots) full[c] = 1;
  const out: number[] = [];
  for (let c = 0; c < w * h; c++) {
    if (full[c]) continue;
    const x = c % w;
    const y = Math.floor(c / w);
    const near = [x > 0 ? full[c - 1] : 0, x < w - 1 ? full[c + 1] : 0, y > 0 ? full[c - w] : 0, y < h - 1 ? full[c + w] : 0];
    if (near.reduce((a, b) => a + b, 0) >= 3) out.push(c);
  }
  return out;
}

export class BoardView {
  /** 2.0.1 DYNAMIC: `alt` >= 0 when the touch could mean two blocked arrows (nothing should fire). */
  onTap: (id: number, alt: number) => void = () => {};
  /** Called when a held finger starts showing the path of an arrow. */
  onPeek: (id: number) => void = () => {};
  /** 5.0: on the hardest step holding an arrow does not show its way. */
  noPeek = false;
  onZoomChange: (zoomed: boolean) => void = () => {};
  /** 2.1: called when a touch cuts the wait before a board short. */
  onHurry: () => void = () => {};
  /** Called when the last flying arrow has left the screen. */
  onSettled: () => void = () => {};

  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private readonly canvasCtx: CanvasRenderingContext2D;
  private level: Level | null = null;
  private board: Board | null = null;
  private theme: Theme = THEMES.dark;
  private mono = false;

  private vw = 0;
  private vh = 0;
  private dpr = 1;
  private insetTop = 0;
  private insetBottom = 0;
  private insetSide = 0; // 2.0.1 DYNAMIC:
  private cell = 20;
  private zoom = 1;
  private panX = 0;
  private panY = 0;

  private dots: number[] = [];
  private boxes: [number, number, number, number][] = [];
  private window: [number, number, number, number] = [0, 0, 0, 0];
  /** 5.0: this arrow lies in the part of the board that is seen. */
  private inside(id: number): boolean {
    const b = this.boxes[id];
    const w = this.window;
    return !b || (b[0] < w[2] && b[2] > w[0] && b[1] < w[3] && b[3] > w[1]);
  }
  /** 5.0: cells without an arrow that the slab covers all the same. */
  private gaps: number[] = [];
  /** 5.0: waves of light under way. */
  private waves: { x: number; y: number; t0: number }[] = [];
  private exits: ExitAnim[] = [];
  private bumps: BumpAnim[] = [];
  private ripples: Ripple[] = [];
  private sparks: Spark[] = [];
  private notes: FreeNote[] = []; // 3.0
  private hintId = -1;
  // 2.0 PLAY: special-arrow animations and look.
  private jolts: Jolt[] = [];
  private reveals: { id: number; t0: number }[] = [];
  private opens: { id: number; fx: number; fy: number; t0: number; clicked?: boolean }[] = [];
  private turns: { id: number; t0: number; by: number }[] = [];
  private cracks: { id: number; t0: number }[] = [];
  private bursts: { cells: number[]; id: number; t0: number }[] = [];
  private unties: { a: number; b: number; t0: number }[] = [];
  private glinting = false;
  private glintT = 0;
  // 2.0.1 DYNAMIC: Blitz slide, blast shake, doubtful-tap glow, opened-padlock glow.
  private slideT0 = 0;
  /** 3.0: the plate of the board before, on its way out. */
  private leaving: { img: HTMLCanvasElement; x: number; y: number; w: number; h: number } | null = null;
  /** 3.0: onSettled comes when the last arrow has crossed the edge, not when it has faded away. */
  brisk = false;
  private shakeT0 = 0;
  private doubts: { ids: number[]; t0: number } | null = null;
  private whys: { id: number; blink: number[]; t0: number } | null = null;
  private glows: { id: number; t0: number }[] = [];
  /** 3.0: the arrows that lay beside one that has just risen. */
  private dips: { ids: number[]; t0: number }[] = [];
  /** 3.0: height, and extra length (cells), of the arrow being drawn. */
  private height = 0;
  private longer = 0;
  /** 3.0: the arrow of the last unclear touch. */
  private asked: { id: number; t: number } | null = null;
  private boom: { id: number; t0: number } | null = null;
  private tints = new Map<number, number>();
  private alphas: number[] = [];
  /** Start of the wave that brings the arrows in when a board appears. */
  private introT0 = 0;
  private introWait = 0; // 3.0
  /** 2.1: the hidden picture under the arrows (null on every other board). */
  paint: PicturePaint | null = null;
  private unzoom: { t0: number; z: number; x: number; y: number } | null = null;
  /** 2.1: first level of a new player: a hand taps the arrow of the hint. */
  pointer = false;
  private pointT0 = 0;
  // 2.1: what stands still (plate, dots, tiles, arrows at rest) has a canvas of its own under the board. It is
  // painted again only when it changes, so a frame of the game costs little more than the arrow that flies.
  private readonly under: CanvasRenderingContext2D | null;
  private stillSign = '';
  private stillBoard: Board | null = null;
  private lastPlace = '';
  private readonly resting = new Set<number>();
  /** Counts the changes of theme and colours. */
  private look = 0;
  private plateImg: HTMLCanvasElement | null = null;
  private plateCell = 0;
  private plateTheme: Theme | null = null;
  private platePad = 0;
  /** 5.0: pixels of the slab's picture for one of the page: more than the screen's on a board that is looked at from near. */
  private plateK = 1;
  private spare: { img: HTMLCanvasElement; k: number } | null = null;
  private raf = 0;
  private dirty = true;
  private interactive = true;
  /** 2.1: a new board does not listen at once: the second tap of a double tap on a button is not a move. */
  private deaf = 0;

  private readonly pointers = new Map<number, { x: number; y: number }>();
  private tapStart: { x: number; y: number; t: number; id: number } | null = null;
  private moved = false;
  private pinch: { dist: number; zoom: number } | null = null;
  private peekTimer = 0;
  private peeking = false;
  private peekId = -1;

  /** 2.1: the arrows in 3D, on a canvas between the two others. Null: flat arrows. */
  private readonly clay: ClayArrows | null;
  /** 5.0: a board for a duel: every touch counts at once (several fingers too), no zoom, no looking at paths. */
  quick = false;
  /** 5.0: this board is turned round for somebody who sits opposite: so are the touches on it. */
  turned = false;
  /** 5.0: free space around the board (the half of a phone has none to give away). */
  pad = PAD;
  private paceT = 0;
  private paceSum = 0;
  private paceN = 0;
  /** Shift and squeeze of the arrow being drawn (a jolt, a mystery arrow that turns over), around `x`. */
  private bend: { x: number; dx: number; k: number; dy: number } | null = null;

  constructor(canvas: HTMLCanvasElement, under?: HTMLCanvasElement, clay: ClayArrows | null = null) {
    this.canvas = canvas;
    this.ctx = this.canvasCtx = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.under = under ? under.getContext('2d') : null;
    this.clay = clay;
    if (clay) {
      clay.onBack = () => {
        this.fitClay();
        this.stillSign = '';
        this.invalidate();
      };
      clay.onSlow = () => this.lighter(true);
      whenBack(() => {
        clay.again();
        this.stillSign = '';
        this.invalidate();
      });
    }
    // 3.0.1: the phone had taken the memory of a canvas away: all of it again, the kept plate too
    const empty = () => {
      this.plateImg = null;
      this.spare = null;
      this.stillSign = '';
      this.clay?.again();
      this.invalidate();
    };
    onLost2d(canvas, empty);
    if (under) onLost2d(under, empty);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', (e) => this.cancel(e));
    canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
  }

  // ---- set-up -------------------------------------------------------------

  /** 5.0: the set the board wears. */
  get worn(): SetLook | null {
    return this.theme.set ?? null;
  }

  setTheme(theme: Theme, mono: boolean): void {
    if (this.clay) this.clay.stuff = theme.stuff ? [MATS[theme.stuff.arrows], 1, theme.stuff.glow ?? 0, theme.set?.pale || theme.lip === theme.stuff.light?.lip ? 1 : 0] : [0, 1, 0]; // 5.0
    this.theme = theme;
    this.mono = mono;
    this.look++;
    this.invalidate();
  }

  setInsets(top: number, bottom: number, side = 0): void {
    this.insetTop = top;
    this.insetBottom = bottom;
    this.insetSide = side; // 2.0.1 DYNAMIC: landscape, buttons on the side
    this.layout();
  }

  /** 1 = normal, lower = faded (used behind the home screen). */
  setDim(alpha: number): void {
    this.canvas.style.opacity = String(alpha);
    if (this.under) this.under.canvas.style.opacity = String(alpha);
    if (this.clay) this.clay.canvas.style.opacity = String(alpha);
  }

  /** 2.1: a class on the board (and on the canvas under it). */
  mark(cls: string, on: boolean): void {
    this.canvas.classList.toggle(cls, on);
    if (this.under) this.under.canvas.classList.toggle(cls, on);
    if (this.clay) this.clay.canvas.classList.toggle(cls, on);
  }

  setInteractive(on: boolean): void {
    this.interactive = on;
    if (!on) this.endPeek();
  }

  /**
   * Shows a new board. 2.0.1 DYNAMIC: `keep` keeps the zoom and pan (the same board again);
   * `slide` makes the board slide in (Blitz, 3.0: the next level) and keeps the bursts that are still flying.
   * 3.0: `flow`: no button was pressed: the board listens as soon as it is there.
   */
  load(level: Level, board: Board, opt: { keep?: boolean; slide?: boolean; wait?: number; flow?: boolean; still?: boolean } = {}): void {
    const keep = !!opt.keep && !!this.level && this.level.w === level.w && this.level.h === level.h;
    // 3.0: the plate of the last board leaves on one side while the next one comes in from the other.
    const old = this.plateImg;
    this.leaving = null;
    if (opt.slide && !calm() && old && this.level && !this.paint) {
      const z = this.zoom;
      this.leaving = { img: old, x: this.sx(0) - this.platePad * z, y: this.sy(0) - this.platePad * z, w: (old.width / this.plateK) * z, h: (old.height / this.plateK) * z };
      this.plateImg = null;
    }
    this.level = level;
    this.board = board;
    // 5.0: padlocks, keys, bombs and hidden arrows wear small clay pictures
    if (board.arrows.some((a) => a && (a.key !== undefined || board.bombLeft[a.id] >= 0 || board.isHidden(a.id)))) loadMarks(() => this.invalidate());
    this.exits = [];
    this.bumps = [];
    this.ripples = opt.slide ? this.ripples.filter((r) => r.px) : [];
    if (!opt.slide) this.sparks = [];
    this.notes = [];
    this.doubts = null;
    this.whys = null;
    this.asked = null; // 3.0
    this.dips = [];
    this.glows = [];
    this.shakeT0 = 0;
    this.slideT0 = opt.slide && !calm() ? performance.now() : 0;
    this.hintId = -1;
    this.jolts = [];
    this.reveals = [];
    this.opens = [];
    this.turns = [];
    this.cracks = [];
    this.bursts = [];
    this.unties = [];
    this.glinting = false;
    this.boom = null;
    this.tints.clear();
    let pair = 0;
    for (const a of level.arrows) {
      if (a.key !== undefined) {
        this.tints.set(a.id, pair % TINTS.length);
        this.tints.set(a.key, pair % TINTS.length);
        pair++;
      }
    }
    this.endPeek();
    if (!keep) {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
    }
    this.dots = [];
    for (const a of level.arrows) for (const c of a.cells) this.dots.push(c);
    this.gaps = holes(this.dots, level.w, level.h); // 5.0
    this.boxes = []; // 5.0: what lies outside of the picture is not drawn (a big board, seen from near)
    for (const a of level.arrows) {
      let [x0, y0, x1, y1] = [1e9, 1e9, -1, -1];
      for (const c of a.cells) {
        const x = c % level.w;
        const y = Math.floor(c / level.w);
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
      this.boxes[a.id] = [x0 - 1, y0 - 1, x1 + 2, y1 + 2];
    }
    this.golden = -1;
    this.way = null;
    this.plateCell = 0; // 2.1: another outline
    this.waves = [];
    this.introT0 = reducedMotion() || opt.slide || opt.still ? 0 : performance.now() + (opt.wait ?? 0); // 2.1: `wait`: the board comes in later
    this.introWait = opt.wait ?? 0; // 3.0
    const pic = level.pic ? picture(level.pic) : null; // 2.1
    this.paint = pic ? new PicturePaint(pic, performance.now()) : null;
    this.unzoom = null;
    this.pointer = false;
    this.deaf = opt.slide ? 0 : performance.now() + (opt.flow ? 120 : 330) + (reducedMotion() ? 0 : (opt.wait ?? 0));
    this.onZoomChange(this.zoomed);
    this.layout();
  }

  /** 3.0.1: during an ad the board keeps no pictures in memory. `false`: all of them again. */
  rest(on: boolean): void {
    this.asleep = on;
    if (!on) {
      this.resize();
      this.clay?.again();
      return;
    }
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.plateImg = null;
    this.stillSign = '';
    for (const c of [this.canvas, this.under?.canvas, this.clay?.canvas]) if (c) c.width = c.height = 1;
  }
  private asleep = false;

  resize(): void {
    if (this.asleep) return; // 3.0.1
    const r = this.canvas.getBoundingClientRect();
    this.vw = Math.max(1, r.width);
    this.vh = Math.max(1, r.height);
    this.dpr = dprUpTo(4); // 2.1: as sharp as the screen, up to 4K
    const w = Math.round(this.vw * this.dpr);
    const h = Math.round(this.vh * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const u = this.under?.canvas;
    if (u && (u.width !== w || u.height !== h)) {
      u.width = w;
      u.height = h;
      this.stillSign = '';
    }
    this.fitClay();
    this.layout();
  }

  private layout(): void {
    if (!this.level) return;
    // 5.0: the whole slab with its border and its lower edge has its place on the screen, never cut at the side
    const slab = 2 * RIM;
    const pad = this.pad;
    const availW = this.vw - 2 * pad - 2 * this.insetSide; // 2.0.1 DYNAMIC: side inset
    const availH = this.vh - this.insetTop - this.insetBottom - 2 * pad;
    // 4.0.2: a tiny board (the first two levels: 4 x 4) may be drawn bigger: it looked lost in the middle of the screen
    const cap = Math.max(this.level.w, this.level.h) <= 4 ? TINY_CELL : MAX_CELL;
    this.cell = Math.max(4, Math.min(availW / (this.level.w + slab), availH / (this.level.h + slab + LIP), cap));
    this.clampPan();
    this.invalidate();
  }

  // ---- coordinates --------------------------------------------------------

  private get cx(): number {
    return this.vw / 2;
  }

  private get cy(): number {
    return this.insetTop + (this.vh - this.insetTop - this.insetBottom) / 2;
  }

  /** Screen x of a position given in cells (cell centres are at .5). */
  private sx(bx: number): number {
    const bw = this.cell * (this.level as Level).w;
    return this.cx + this.panX + (bx * this.cell - bw / 2) * this.zoom;
  }

  private sy(by: number): number {
    const bh = this.cell * (this.level as Level).h;
    return this.cy + this.panY + (by * this.cell - bh / 2) * this.zoom;
  }

  private bx(px: number): number {
    const bw = this.cell * (this.level as Level).w;
    return ((px - this.cx - this.panX) / this.zoom + bw / 2) / this.cell;
  }

  private by(py: number): number {
    const bh = this.cell * (this.level as Level).h;
    return ((py - this.cy - this.panY) / this.zoom + bh / 2) / this.cell;
  }

  /** 5.0: a thrown board (pixels a millisecond), or one that springs back from beyond its edge. */
  private fling: { vx: number; vy: number; t: number } | null = null;
  private trail: { x: number; y: number; t: number }[] = [];
  private lastBlank = { x: 0, y: 0, t: -1e9 };

  /** How far the view can be moved from the middle, to each side. */
  private bounds(): [number, number] {
    const lvl = this.level as Level;
    const availW = this.vw - 2 * this.pad - 2 * this.insetSide;
    const availH = this.vh - this.insetTop - this.insetBottom - 2 * this.pad;
    return [Math.max(0, (this.cell * lvl.w * this.zoom - availW) / 2 + 24), Math.max(0, (this.cell * lvl.h * this.zoom - availH) / 2 + 24)];
  }

  /** One frame of a thrown board. */
  private stepFling(now: number): void {
    const f = this.fling as { vx: number; vy: number; t: number };
    const dt = Math.min(48, Math.max(0, now - f.t));
    f.t = now;
    const [mx, my] = this.bounds();
    const one = (pan: number, v: number, m: number): [number, number] => {
      const over = pan > m ? pan - m : pan < -m ? pan + m : 0;
      // beyond the edge it is slowed hard and pulled back, without bouncing off
      v *= Math.exp(-dt / (over ? 45 : 300));
      pan += v * dt;
      if (over) pan -= over * (1 - Math.exp(-dt / 90));
      return [pan, v];
    };
    [this.panX, f.vx] = one(this.panX, f.vx, mx);
    [this.panY, f.vy] = one(this.panY, f.vy, my);
    if (Math.abs(f.vx) < 0.015 && Math.abs(f.vy) < 0.015 && Math.abs(this.panX) <= mx + 0.6 && Math.abs(this.panY) <= my + 0.6) {
      this.fling = null;
      this.clampPan();
      this.stillSign = ''; // (the slab is painted sharp again)
    }
  }

  private clampPan(): void {
    if (!this.level) return;
    if (this.zoom <= 1.001) {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      return;
    }
    const [maxX, maxY] = this.bounds();
    this.panX = Math.max(-maxX, Math.min(maxX, this.panX));
    this.panY = Math.max(-maxY, Math.min(maxY, this.panY));
  }

  get zoomed(): boolean {
    return this.zoom > 1.001;
  }

  /** 5.0: as near as one may come: on a very big board a cell can still become as big as on a small one. */
  private most(): number {
    return Math.max(MAX_ZOOM, 46 / this.cell);
  }

  /** 5.0: size of a cell on the page, in pixels, when the whole board is seen. */
  get fitCell(): number {
    return this.cell;
  }

  /** 5.0: the part of the board that is seen, in cells (left, top, right, bottom). */
  seen(): [number, number, number, number] {
    return [this.bx(this.insetSide), this.by(this.insetTop), this.bx(this.vw - this.insetSide), this.by(this.vh - this.insetBottom)];
  }

  /** 5.0: glides to a place of the board (cells), so near that a cell has `size` pixels (0: as near as now). */
  glide(x: number, y: number, size = 0, ms = 520): void {
    const lvl = this.level;
    if (!lvl) return;
    const z = size ? Math.max(1, Math.min(this.most(), size / this.cell)) : this.zoom;
    const at = { z: this.zoom, x: this.panX, y: this.panY };
    this.fling = null;
    const before = this.zoomed;
    this.zoom = z;
    this.panX = -(x * this.cell - (this.cell * lvl.w) / 2) * z;
    this.panY = -(y * this.cell - (this.cell * lvl.h) / 2) * z;
    this.clampPan();
    const to = { z: this.zoom, x: this.panX, y: this.panY };
    if (ms && !calm()) {
      this.way = { t0: performance.now(), ms, from: at, to };
      Object.assign(this, { zoom: at.z, panX: at.x, panY: at.y });
    } else this.way = null;
    if (before !== to.z > 1.001) this.onZoomChange(to.z > 1.001);
    this.invalidate();
  }
  private way: { t0: number; ms: number; from: { z: number; x: number; y: number }; to: { z: number; x: number; y: number } } | null = null;

  /** 5.0: on a big board seen from near, a soft mark at the edge says where an arrow can still go. */
  guide = false;
  private guideAt = { sign: '', t: 0, id: -1 };

  /** Returns true while the mark is coming. */
  private freeMark(ctx: CanvasRenderingContext2D, board: Board, now: number): boolean {
    if (!this.guide || !this.zoomed || !this.interactive || this.quick) return false;
    const sign = `${board.remaining},${Math.round(this.panX / 8)},${Math.round(this.panY / 8)},${Math.round(this.zoom * 20)}`;
    const g = this.guideAt;
    if (g.sign !== sign) {
      g.sign = sign;
      g.t = now;
      g.id = -1;
      window.clearTimeout(this.guideTimer);
      this.guideTimer = window.setTimeout(() => this.invalidate(), GUIDE_MS);
    }
    const age = now - g.t - GUIDE_MS;
    if (age < -20 || this.pointers.size || this.fling || this.way) return false;
    const [x0, y0, x1, y1] = this.seen();
    if (g.id < 0) {
      // the nearest free arrow that is out of sight; none while one can be seen
      let best = Infinity;
      for (const id of board.freeArrows()) {
        const a = board.get(id);
        if (!a) continue;
        const x = this.midX(a);
        const y = this.midY(a);
        if (x > x0 && x < x1 && y > y0 && y < y1) {
          g.id = -2;
          return false;
        }
        const d = Math.hypot(x - (x0 + x1) / 2, y - (y0 + y1) / 2);
        if (d < best) {
          best = d;
          g.id = id;
        }
      }
    }
    const a = g.id >= 0 ? board.get(g.id) : null;
    if (!a) return false;
    const mx = this.cx;
    const my = this.cy;
    const dx = this.sx(this.midX(a)) - mx;
    const dy = this.sy(this.midY(a)) - my;
    const hw = this.vw / 2 - this.insetSide - 26;
    const hh = (this.vh - this.insetTop - this.insetBottom) / 2 - 26;
    const k = Math.min(1, hw / Math.max(1, Math.abs(dx)), hh / Math.max(1, Math.abs(dy)));
    const u = Math.max(0, Math.min(1, age / 450));
    const beat = calm() || age > 3600 ? 0 : Math.sin(age / 260) * 4;
    ctx.save();
    ctx.translate(mx + dx * k, my + dy * k);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.translate(beat, 0);
    ctx.globalAlpha = 0.92 * u;
    ctx.fillStyle = 'rgba(12,16,48,0.62)';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFDD7A';
    ctx.lineWidth = 4.5;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(-4, 8);
    ctx.stroke();
    ctx.restore();
    return !calm() && age < 3600;
  }
  private guideTimer = 0;

  /** 5.0: another part of the board is seen. */
  onSeen: () => void = () => {};

  /** 5.0: this arrow can be seen: if it is outside of the picture, the view goes there. */
  bring(id: number): void {
    const a = this.board?.get(id);
    if (!a || !this.zoomed) return;
    const [x0, y0, x1, y1] = this.seen();
    const [x, y] = [this.midX(a), this.midY(a)];
    if (x < x0 + 1 || x > x1 - 1 || y < y0 + 1 || y > y1 - 1) this.glide(x, y);
  }

  /** 5.0: the arrow that has to get out (-1: there is none). The others are quiet then. */
  setGold(id: number): void {
    this.golden = id;
    this.look++;
    this.stillSign = '';
    this.invalidate();
  }
  private golden = -1;

  resetZoom(): void {
    this.way = null;
    this.fling = null;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.onZoomChange(false);
    this.invalidate();
  }

  private zoomAt(px: number, py: number, z: number): void {
    const before = this.zoomed;
    const fx = this.bx(px);
    const fy = this.by(py);
    this.zoom = Math.max(1, Math.min(this.most(), z));
    const lvl = this.level as Level;
    this.panX = px - this.cx - (fx * this.cell - (this.cell * lvl.w) / 2) * this.zoom;
    this.panY = py - this.cy - (fy * this.cell - (this.cell * lvl.h) / 2) * this.zoom;
    this.clampPan();
    if (before !== this.zoomed) this.onZoomChange(this.zoomed);
    this.invalidate();
  }

  // ---- input --------------------------------------------------------------

  private pos(e: PointerEvent | WheelEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    if (this.turned) return { x: r.right - e.clientX, y: r.bottom - e.clientY }; // 5.0
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /** 3.0: a board that waits for the name (or the film) of its world comes in now. */
  hurry(): void {
    const now = performance.now();
    if (this.introT0 <= now + 60) return;
    this.introT0 = now;
    this.deaf = now + 330;
    this.invalidate();
  }

  private down(e: PointerEvent): void {
    const now = performance.now();
    if (this.introT0 > now + 60) {
      // 2.1: the name of a new world is up: a touch brings the board in at once.
      this.hurry();
      this.onHurry();
      return;
    }
    if (now < this.deaf) return;
    if (!this.interactive || !this.level) return;
    if (this.slideT0 && performance.now() - this.slideT0 < SLIDE_OPEN_MS) return; // 2.0.1 DYNAMIC: the board is still coming in
    if (this.quick) {
      // 5.0: a race: the arrow leaves when the finger comes down, and two thumbs may play at the same time
      const q = this.pos(e);
      const ch = this.pickTap(q.x, q.y);
      if (ch.id >= 0) this.onTap(ch.id, ch.alt);
      return;
    }
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* not supported: fine */
    }
    const p = this.pos(e);
    this.way = null; // 5.0
    this.fling = null;
    this.trail = [{ x: p.x, y: p.y, t: now }];
    this.pointers.set(e.pointerId, p);
    if (this.pointers.size === 1) {
      this.tapStart = { x: p.x, y: p.y, t: performance.now(), id: e.pointerId };
      this.moved = false;
      this.pinch = null;
      this.endPeek();
      if (!this.noPeek) this.peekTimer = window.setTimeout(() => this.startPeek(), PEEK_MS);
    } else if (this.pointers.size === 2) {
      this.endPeek();
      this.tapStart = null;
      const [a, b] = Array.from(this.pointers.values());
      this.pinch = { dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), zoom: this.zoom };
    }
  }

  private move(e: PointerEvent): void {
    const prev = this.pointers.get(e.pointerId);
    if (!prev || !this.level) return;
    const p = this.pos(e);
    this.pointers.set(e.pointerId, p);
    if (this.pointers.size === 1) {
      if (this.peeking) {
        // Looking mode: the finger slides from arrow to arrow, nothing fires.
        this.setPeek(this.pick(p.x, p.y));
        return;
      }
      if (this.tapStart && Math.hypot(p.x - this.tapStart.x, p.y - this.tapStart.y) > 10) {
        this.moved = true;
        window.clearTimeout(this.peekTimer);
      }
      if (this.moved && this.zoomed) {
        // it follows the finger; beyond the edge only a third of the way, like something on a spring
        const [mx, my] = this.bounds();
        const give = calm() ? 0 : 0.33;
        const dx = p.x - prev.x;
        const dy = p.y - prev.y;
        this.panX += Math.abs(this.panX + dx) > mx && dx * this.panX > 0 ? dx * give : dx;
        this.panY += Math.abs(this.panY + dy) > my && dy * this.panY > 0 ? dy * give : dy;
        if (!give) this.clampPan();
        this.trail.push({ x: p.x, y: p.y, t: performance.now() });
        if (this.trail.length > 6) this.trail.shift();
        this.invalidate();
      }
    } else if (this.pointers.size === 2 && this.pinch) {
      const [a, b] = Array.from(this.pointers.values());
      const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (this.pinch.zoom * dist) / this.pinch.dist);
    }
  }

  private up(e: PointerEvent): void {
    const had = this.pointers.has(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (!had || !this.level) return;
    const ts = this.tapStart;
    const looked = this.peeking;
    this.endPeek();
    if (
      ts &&
      ts.id === e.pointerId &&
      !looked &&
      !this.moved &&
      this.pointers.size === 0 &&
      performance.now() - ts.t < 700
    ) {
      const p = this.pos(e);
      const ch = this.pickTap(p.x, p.y); // 2.0.1 DYNAMIC: fair taps
      // 3.0: asked once: the same arrow touched again is the one that is meant.
      const sure = !!ch.ask && !!this.asked && this.asked.id === ch.id && performance.now() - this.asked.t < ASK_MS;
      this.asked = ch.ask && !sure ? { id: ch.id, t: performance.now() } : null;
      if (ch.id >= 0) this.onTap(ch.id, sure ? -1 : ch.alt);
      else this.blankTap(p.x, p.y);
    }
    if (this.moved && this.zoomed && !this.pointers.size) this.release();
    else if (!this.pointers.size) {
      this.stillSign = ''; // (the slab may be painted sharper now)
      this.invalidate();
    }
    if (this.pointers.size < 2) this.pinch = null;
    if (this.pointers.size === 0) this.tapStart = null;
  }

  /** The finger leaves a board that it was moving: it goes on with the speed of the hand. */
  private release(): void {
    const last = this.trail[this.trail.length - 1];
    const now = performance.now();
    const from = this.trail.find((q) => now - q.t < 110);
    let vx = 0;
    let vy = 0;
    if (!calm() && last && from && last !== from && now - last.t < 70) {
      const dt = Math.max(16, last.t - from.t);
      vx = Math.max(-4, Math.min(4, (last.x - from.x) / dt));
      vy = Math.max(-4, Math.min(4, (last.y - from.y) / dt));
    }
    this.fling = { vx, vy, t: now };
    this.invalidate();
  }

  /** Twice on an empty place of a big board: near to it, and twice again: the whole board. */
  private blankTap(x: number, y: number): void {
    const now = performance.now();
    const twice = now - this.lastBlank.t < 320 && Math.hypot(x - this.lastBlank.x, y - this.lastBlank.y) < 40;
    this.lastBlank = { x, y, t: twice ? -1e9 : now };
    if (!twice || this.cell >= 24) return;
    const lvl = this.level as Level;
    if (this.cell * this.zoom < 22) this.glide(this.bx(x), this.by(y), 30, 420);
    else this.glide(lvl.w / 2, lvl.h / 2, this.cell, 420);
  }

  private cancel(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    this.pinch = null;
    this.tapStart = null;
    this.endPeek();
  }

  /** The finger has stayed still on the board: show the path instead of firing. */
  private startPeek(): void {
    const ts = this.tapStart;
    if (!ts || this.moved || this.pointers.size !== 1 || !this.interactive) return;
    const p = this.pointers.get(ts.id);
    if (!p) return;
    this.peeking = true;
    const id = this.pick(p.x, p.y);
    this.setPeek(this.board && this.board.isHidden(id) ? -1 : id); // 2.0 PLAY: a mystery arrow keeps its secret
  }

  private setPeek(id: number): void {
    if (id === this.peekId) return;
    this.peekId = id;
    if (id >= 0) this.onPeek(id);
    this.invalidate();
  }

  private endPeek(): void {
    window.clearTimeout(this.peekTimer);
    this.peeking = false;
    if (this.peekId >= 0) {
      this.peekId = -1;
      this.invalidate();
    }
  }

  /** The arrow whose path is being shown, or -1. */
  get peek(): number {
    return this.peekId;
  }

  private wheel(e: WheelEvent): void {
    if (!this.interactive || !this.level || this.quick) return;
    e.preventDefault();
    const p = this.pos(e);
    this.zoomAt(p.x, p.y, this.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  }

  /** Distance, in cells, from a point to the drawn shape of an arrow. */
  private distTo(a: Arrow, px: number, py: number): number {
    a = this.real(a);
    const w = (this.level as Level).w;
    let best = Infinity;
    const seg = (x1: number, y1: number, x2: number, y2: number) => {
      const vx = x2 - x1;
      const vy = y2 - y1;
      const len2 = vx * vx + vy * vy;
      let u = len2 ? ((px - x1) * vx + (py - y1) * vy) / len2 : 0;
      u = Math.max(0, Math.min(1, u));
      const d = Math.hypot(px - (x1 + u * vx), py - (y1 + u * vy));
      if (d < best) best = d;
    };
    let lx = (a.cells[0] % w) + 0.5;
    let ly = Math.floor(a.cells[0] / w) + 0.5;
    for (let i = 1; i < a.cells.length; i++) {
      const x = (a.cells[i] % w) + 0.5;
      const y = Math.floor(a.cells[i] / w) + 0.5;
      seg(lx, ly, x, y);
      lx = x;
      ly = y;
    }
    seg(lx, ly, lx + DX[a.dir] * 0.42, ly + DY[a.dir] * 0.42);
    return best;
  }

  /** 2.0.1 DYNAMIC: distance, in cells, from a point to the head of an arrow (its point and the base of it). */
  private headDist(a: Arrow, px: number, py: number): number {
    a = this.real(a);
    const w = (this.level as Level).w;
    const hc = a.cells[a.cells.length - 1];
    const x1 = (hc % w) + 0.5;
    const y1 = Math.floor(hc / w) + 0.5;
    const x2 = x1 + DX[a.dir] * 0.42;
    const y2 = y1 + DY[a.dir] * 0.42;
    const vx = x2 - x1;
    const vy = y2 - y1;
    const u = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(px - (x1 + u * vx), py - (y1 + u * vy));
  }

  /** Which arrow a touch means (see taps.ts); `alt` names a second one when it is unclear: nothing should fire. */
  pickTap(px: number, py: number, look = false): TapChoice {
    const lvl = this.level;
    const board = this.board;
    if (!lvl || !board) return { id: -1, alt: -1 };
    const fx = this.bx(px);
    const fy = this.by(py);
    const cx = Math.floor(fx);
    const cy = Math.floor(fy);
    const cs = this.cell * this.zoom;
    const reach = Math.ceil(Math.max(0.6, UNSURE_PX / cs)) + 1;
    const seen: number[] = [];
    for (let y = cy - reach; y <= cy + reach; y++) {
      for (let x = cx - reach; x <= cx + reach; x++) {
        if (x < 0 || y < 0 || x >= lvl.w || y >= lvl.h) continue;
        const o = board.owner[y * lvl.w + x];
        if (o >= 0 && seen.indexOf(o) < 0) seen.push(o);
      }
    }
    const cands: TapCandidate[] = [];
    for (const id of seen) {
      const a = board.get(id);
      if (!a) continue;
      // 2.0 PLAY: a padlocked arrow is not 'the one that can leave'; a mystery arrow's tap is harmless.
      const harmless = board.isHidden(id) || board.iceLeft(id) > 0;
      // 3.0: while the player only looks at paths, the nearest arrow counts, whatever it can do.
      cands.push({ id, body: this.distTo(a, fx, fy), head: this.headDist(a, fx, fy), free: look || (!harmless && board.canLeave(id)), harmless });
    }
    return chooseTap(cands, Math.max(0.6, NEAR_PX / cs), cs);
  }

  /** The arrow under a finger that only looks: the nearest one. */
  pick(px: number, py: number): number {
    return this.pickTap(px, py, true).id;
  }

  /** 2.0.1 DYNAMIC: a doubtful touch: the two arrows it could mean glow for a moment. */
  doubt(ids: number[]): void {
    this.doubts = { ids, t0: performance.now() };
    this.invalidate();
  }

  // ---- animations ---------------------------------------------------------

  /** A weathercock still on the board points where the board says now, not where it started. */
  private real(a: Arrow): Arrow {
    const b = this.board;
    return a.vane && b && b.get(a.id) === a ? { ...a, dir: b.dirOf(a.id) } : a;
  }

  /** How far a turning weathercock is still behind its new direction (radians; a little beyond it at the end). */
  private swing(id: number, now: number): number {
    let s = 0;
    for (const t of this.turns) {
      const u = (now - t.t0) / TURN_MS;
      if (t.id !== id || u >= 1) continue;
      // it swings past its place and back, smaller each time
      const rest = Math.exp(-4.2 * u) * Math.cos(7.4 * u) * (1 - u * u);
      s -= rest * (Math.PI / 2) * t.by;
    }
    return s;
  }

  private colorOf(a: Arrow): string {
    a = this.real(a);
    if (this.paint) return this.theme.ink; // 2.1: one colour, so that the painting is the show
    if (this.golden >= 0) return a.id === this.golden ? GOLD : this.theme.quiet ?? this.theme.mono; // 5.0
    return this.mono ? this.theme.mono : this.theme.dirs[a.dir];
  }

  /** The arrow is already gone from the board: play its flight out. 3.0: `note`: what it played rises beside the board. */
  /** 5.0: an arrow that had left is on the board again (taken back). */
  restore(id: number): void {
    this.exits = this.exits.filter((e) => e.a.id !== id);
    this.turns = [];
    this.cracks = [];
    this.bursts = [];
    this.unties = [];
    this.reveals.push({ id, t0: performance.now() });
    this.hintId = -1;
    this.stillSign = '';
    this.invalidate();
  }

  exit(a: Arrow, steps: number, note?: { color: string; pair: boolean }, last = false): void {
    const total = steps + a.cells.length + 2.5;
    const still = calm();
    const wind = still || this.brisk ? 0 : last ? 190 : 55;
    const dur = wind + Math.min(620, 230 + total * 17) * (last && !still ? 1.7 : 1);
    const t0 = performance.now();
    if (this.paint) this.paint.leave(a.cells, t0, dur, total); // 2.1: its tiles take their colour behind it
    this.exits.push({
      a,
      t0,
      dur,
      steps,
      total,
      color: this.colorOf(a),
      rippled: false,
      note,
      wind,
      pull: last ? 0.24 : 0.12,
      last: last && !still,
    });
    const set = this.theme.set;
    if (set && !still) {
      // a few crumbs where it lay
      const w = (this.level as Level).w;
      const c = a.cells[a.cells.length - 1];
      leaveBits(this.sparks, set.leave, this.sx((c % w) + 0.5), this.sy(Math.floor(c / w) + 0.5), a.dir, this.colorOf(a), this.cell * this.zoom, performance.now(), 3, MAX_SPARKS);
    }
    if (this.hintId === a.id) this.hintId = -1;
    // 3.0: the arrows beside it give way (only in 3D: flat arrows at rest are painted once and for all).
    if (this.clay?.ready && !calm()) {
      const w = (this.level as Level).w;
      const owner = (this.board as Board).owner;
      const ids: number[] = [];
      for (const c of a.cells) {
        for (const n of [c - w, c + w, c % w ? c - 1 : -1, (c + 1) % w ? c + 1 : -1]) {
          const id = n >= 0 && n < owner.length ? owner[n] : -1;
          if (id >= 0 && id !== a.id && ids.indexOf(id) < 0) ids.push(id);
        }
      }
      this.dips.push({ ids, t0 });
    }
    this.invalidate();
  }

  /**
   * 3.0: colour of what an arrow plays: its own, or on a picture, where every arrow is ivory, the brightest colour it
   * uncovers.
   */
  noteColor(a: Arrow): string {
    const p = this.paint?.pic;
    if (!p) return this.colorOf(a);
    const dark = this.theme.ink === THEMES.dark.ink;
    let best = this.theme.ink;
    let most = 0.3;
    for (const c of a.cells) {
      const hex = p.colors[p.cells[c] - 1];
      const n = parseInt(hex.slice(1), 16);
      const light = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
      const seen = dark ? light : 1 - light; // it must stand out from the background
      const v = seen < 0.22 ? 0 : vivid(hex) * 0.7 + seen * 0.3;
      if (v > most + 0.001) {
        most = v;
        best = hex;
      }
    }
    return best;
  }

  /**
   * 2.1: the last arrow of a picture board is out: the tiles close up into one image.
   * Returns when things happen (ms from now), so that sounds and the dialog can follow.
   */
  finishPicture(plain = false): { close: number; crisp: number; end: number } {
    const now = performance.now();
    if (!this.paint) return { close: 0, crisp: 0, end: 0 };
    if (this.zoomed) {
      if (calm()) this.resetZoom();
      else this.unzoom = { t0: now, z: this.zoom, x: this.panX, y: this.panY };
      this.onZoomChange(false);
    }
    this.hintId = -1;
    const times = this.paint.finish(now, plain); // 3.0: `plain`: a clay toy takes over from the closed tiles
    this.invalidate();
    return times;
  }

  /** 3.0: upper edge of the board (with its plate) on the page when it is not enlarged. */
  top(): number {
    return this.level ? this.cy - (this.cell * (this.level.h + 0.9)) / 2 : this.vh;
  }

  /** 3.0: where the whole picture lies on the page once the board is not enlarged. */
  pictureRect(): { x: number; y: number; w: number; h: number } {
    const l = this.level as Level;
    const w = this.cell * l.w;
    const h = this.cell * l.h;
    return { x: this.cx - w / 2, y: this.cy - h / 2, w, h };
  }

  /** 2.1: straight to the finished picture (the player taps to go on). */
  skipFinale(): void {
    if (this.paint) this.paint.skip(performance.now());
    this.invalidate();
  }

  /** The arrow hits what blocks it and springs back. */
  bump(a: Arrow, steps: number, blocker: number): void {
    this.bumps = this.bumps.filter((b) => b.a.id !== a.id);
    const t0 = performance.now();
    this.bumps.push({ a, t0, dur: 430, reach: steps + 0.22, blocker });
    if (!calm()) {
      // 3.0: a small ring where it knocks.
      const n = a.cells.length;
      const w = (this.level as Level).w;
      const at = steps + 0.62;
      // 4.0.2: (a reviewer: « the thin red circle is barely visible on the dark plate ») a white flash, a thick red
      // ring, a white one inside it, and a few sparks
      const x = (a.cells[n - 1] % w) + 0.5 + DX[a.dir] * at;
      const y = Math.floor(a.cells[n - 1] / w) + 0.5 + DY[a.dir] * at;
      const hit = t0 + 430 * KNOCK_AT;
      this.ripples.push({ x, y, t0: hit, color: '#FFFFFF', k: 0.8, life: 220, fill: true });
      this.ripples.push({ x, y, t0: hit, color: this.theme.danger, k: 1.0, life: 400, w: 2 });
      this.ripples.push({ x, y, t0: hit + 50, color: '#FFFFFF', k: 0.6, life: 300 });
      const X = this.sx(x);
      const Y = this.sy(y);
      for (let i = 0; i < 6 && this.sparks.length < MAX_SPARKS; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.5;
        const sp = 70 + Math.random() * 50;
        this.sparks.push({ x: X, y: Y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30, rot: 0, vr: 0, t0: hit, life: 380, color: i % 2 ? '#FFFFFF' : this.theme.danger, size: 4, dot: true });
      }
    }
    this.invalidate();
  }

  // ---- 2.0 PLAY: special arrows ----------------------------------------------

  private tintOf(id: number): string {
    return TINTS[this.tints.get(id) ?? 0];
  }

  private midX(a: Arrow): number {
    return (a.cells[(a.cells.length - 1) >> 1] % (this.level as Level).w) + 0.5;
  }

  private midY(a: Arrow): number {
    return Math.floor(a.cells[(a.cells.length - 1) >> 1] / (this.level as Level).w) + 0.5;
  }

  /**
   * 3.18 « why is it blocked »: for a moment the arrow `id` shows the line to what is in its way (a weathercock: its
   * four ways), and the arrows in `blink` flash: those that can crack its ice, or the partner on its ribbon.
   */
  why(id: number, blink: number[] = []): void {
    this.whys = { id, blink, t0: performance.now() };
    this.invalidate();
  }

  /** A tap on a padlocked arrow: it shakes in place and its key glows. */
  lockBump(a: Arrow): void {
    this.jolts = this.jolts.filter((j) => j.id !== a.id);
    this.jolts.push({ id: a.id, key: a.lock ?? -1, bad: true, t0: performance.now() });
    this.invalidate();
  }

  /** A tap on a mystery arrow: a harmless little wobble. */
  wobble(a: Arrow): void {
    if (calm()) return;
    this.jolts = this.jolts.filter((j) => j.id !== a.id);
    this.jolts.push({ id: a.id, key: -1, bad: false, t0: performance.now() });
    this.invalidate();
  }

  /** The key arrow `key` has just left: its key flies to the padlock of `locked`, which opens. */
  unlock(locked: number, key: Arrow): void {
    if (calm() || !this.board) return;
    this.opens.push({ id: locked, fx: this.midX(key), fy: this.midY(key), t0: performance.now() });
    this.invalidate();
  }

  /** Mystery arrows that just showed their direction: a quick flip. */
  reveal(ids: number[]): void {
    if (calm()) return;
    const now = performance.now();
    for (const id of ids) this.reveals.push({ id, t0: now });
    this.invalidate();
  }

  /** The bomb left the board in time. */
  defuse(a: Arrow): void {
    if (calm()) return;
    const now = performance.now();
    const x = this.midX(a);
    const y = this.midY(a);
    this.ripples.push({ x, y, t0: now, color: '#5FE3A1' });
    this.ripples.push({ x, y, t0: now + 90, color: '#FFFFFF' });
    this.invalidate();
  }

  /**
   * A bomb went off: flash, a shock wave, a short shake of the picture and debris that hangs in
   * slow motion for a moment (2.0.1 DYNAMIC). Calm: none of it; the bomb just turns red.
   */
  explode(id: number): void {
    const now = performance.now();
    this.boom = { id, t0: now };
    const a = this.board ? this.board.get(id) : null;
    if (a && !calm()) {
      this.shakeT0 = now;
      const colors = ['#FF4558', '#FFB347', '#FFFFFF', '#FFD166'];
      const x = this.sx(this.midX(a));
      const y = this.sy(this.midY(a));
      this.ripples.push({ x, y, t0: now, color: '#FFB347', k: 3.2, life: 380, px: true, fill: true });
      this.ripples.push({ x, y, t0: now, color: '#FF4558', k: 6, life: 520, px: true });
      this.ripples.push({ x, y, t0: now + 70, color: '#FFFFFF', k: 9, life: 620, px: true });
      const n = Math.min(36, MAX_SPARKS - this.sparks.length + 6);
      this.sparks.splice(0, Math.max(0, this.sparks.length + n - MAX_SPARKS));
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 140 + Math.random() * 420;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 90,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 10,
          t0: now,
          life: 800 + Math.random() * 500,
          color: colors[i % colors.length],
          size: 6 + Math.random() * 7,
          dot: i % 3 === 0,
          slow: true,
        });
      }
    }
    this.invalidate();
  }

  /** 2.0.1 DYNAMIC: the key reached the padlock of `a`: a click of its colour, a glow on the arrow, a few sparks. */
  private opened(a: Arrow, now: number): void {
    const tint = this.tintOf(a.id);
    const x = this.midX(a);
    const y = this.midY(a);
    this.ripples.push({ x, y, t0: now, color: tint, k: 1.3, life: 360, fill: true });
    this.ripples.push({ x, y, t0: now, color: tint, k: 2.2, life: 520 });
    this.ripples.push({ x, y, t0: now + 90, color: '#FFFFFF', k: 1.4, life: 420 });
    this.glows.push({ id: a.id, t0: now });
    const n = Math.min(8, MAX_SPARKS - this.sparks.length);
    const X = this.sx(x);
    const Y = this.sy(y);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + 0.3;
      const sp = 90 + Math.random() * 60;
      this.sparks.push({ x: X, y: Y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 40, rot: 0, vr: 0, t0: now, life: 420, color: i % 2 ? '#FFFFFF' : tint, size: 5, dot: true });
    }
  }

  /** After a rewarded video the bomb is back in play: its blast look goes away. */
  endBlast(): void {
    this.boom = null;
    this.invalidate();
  }

  // ---- ice, ribbon, weathercock ---------------------------------------------

  /** A touch on a block of ice: it rings (a shiver, nothing else). */
  iceRing(a: Arrow): void {
    this.wobble(a);
  }

  crack(ids: number[], thawed: number[]): void {
    const t0 = performance.now();
    for (const id of ids) {
      const a = this.level?.arrows.find((q) => q.id === id);
      if (!a || calm()) continue;
      if (thawed.indexOf(id) >= 0) {
        this.bursts.push({ cells: a.cells, id, t0 });
        this.wobble(a); // free: it shakes the cold off
        this.glows.push({ id, t0 });
      } else this.cracks.push({ id, t0 });
    }
    this.invalidate();
  }

  turn(ids: number[]): void {
    if (!calm()) {
      for (const id of ids) {
        const t = this.turns.find((q) => q.id === id && performance.now() - q.t0 < 60);
        if (t) t.by++; // two arrows left in one move (a ribbon): one swing of two quarters
        else this.turns.push({ id, t0: performance.now(), by: 1 });
      }
    }
    this.invalidate();
  }

  untie(a: Arrow, b: Arrow): void {
    if (!calm()) this.unties.push({ a: a.id, b: b.id, t0: performance.now() });
    this.invalidate();
  }

  /** One timer until the next glint: the board does not redraw for the ice in between. */
  private glintLater(ms: number): void {
    if (this.glintT) return;
    this.glintT = window.setTimeout(() => {
      this.glintT = 0;
      if (this.board && !this.asleep) this.invalidate();
    }, ms);
  }

  private cellAt(c: number): Pt {
    const w = (this.level as Level).w;
    return [this.sx((c % w) + 0.5), this.sy(Math.floor(c / w) + 0.5)];
  }

  /** The two cells side by side where a ribbon goes round both arrows: the pair nearest their middles. */
  private knot(a: Arrow, b: Arrow): [Pt, Pt] | null {
    const w = (this.level as Level).w;
    let best: [number, number] | null = null;
    let score = Infinity;
    for (let i = 0; i < a.cells.length; i++) {
      for (let j = 0; j < b.cells.length; j++) {
        const p = a.cells[i];
        const q = b.cells[j];
        if (Math.abs((p % w) - (q % w)) + Math.abs(Math.floor(p / w) - Math.floor(q / w)) !== 1) continue;
        // not at a head, where it would hide which way the arrow goes
        const s = Math.abs(i - (a.cells.length - 1) / 2) + Math.abs(j - (b.cells.length - 1) / 2) + (i === a.cells.length - 1 ? 3 : 0) + (j === b.cells.length - 1 ? 3 : 0);
        if (s < score) {
          score = s;
          best = [p, q];
        }
      }
    }
    return best ? [this.cellAt(best[0]), this.cellAt(best[1])] : null;
  }

  private later(now: number): void {
    const board = this.board as Board;
    const lvl = this.level as Level;
    const ctx = this.ctx;
    const cs = this.cell * this.zoom;
    this.glinting = false;
    const plain = document.documentElement.dataset.style === 'pure';
    for (const a of board.arrows) {
      if (!a || !this.inside(a.id)) continue;
      const alpha = this.alphas[a.id] ?? 1;
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      const ice = board.iceLeft(a.id);
      if (ice > 0) this.block(a, ice, alpha, now, plain);
      if (a.vane) {
        const [x, y] = this.cellAt(a.cells[0]);
        const sw = this.swing(a.id, now);
        const t = this.turns.find((q) => q.id === a.id);
        drawBrass(ctx, x + this.joltDx(a.id, now), y, cs * this.vaneK(), (board.dirOf(a.id) - 1) * (Math.PI / 2) + sw, plain, t ? Math.min(1, (now - t.t0) / TURN_MS) : 0);
      }
      if (a.ribbon !== undefined && a.id < a.ribbon) {
        const b = board.get(a.ribbon);
        const k = b && this.knot(a, b);
        if (k) drawRibbon(ctx, k[0], k[1], cs, plain, 0, this.tug(a.id, a.ribbon, now));
      }
    }
    ctx.globalAlpha = 1;
    this.turns = this.turns.filter((t) => now - t.t0 < TURN_MS);
    this.cracks = this.cracks.filter((c) => now - c.t0 < CRACK_MS);
    for (const c of this.cracks) {
      const a = lvl.arrows.find((q) => q.id === c.id);
      if (!a || !board.get(c.id)) continue;
      const [x, y] = this.cellAt(a.cells[a.cells.length >> 1]);
      drawChips(ctx, x, y, cs, (now - c.t0) / CRACK_MS, c.id);
    }
    this.bursts = this.bursts.filter((b) => now - b.t0 < BURST_MS);
    for (const b of this.bursts) drawShards(ctx, b.cells.map((c) => this.cellAt(c)), cs, (now - b.t0) / BURST_MS, b.id, this.sy(lvl.h));
    this.unties = this.unties.filter((u) => now - u.t0 < UNTIE_MS);
    for (const u of this.unties) {
      const a = lvl.arrows.find((q) => q.id === u.a);
      const b = lvl.arrows.find((q) => q.id === u.b);
      const k = a && b && this.knot(a, b);
      if (k) drawRibbon(ctx, k[0], k[1], cs, plain, (now - u.t0) / UNTIE_MS);
    }
  }

  /** 0..1 while the ribbon of these two is being pulled at (one of them was touched and cannot go). */
  private tug(a: number, b: number, now: number): number {
    for (const j of this.jolts) {
      const u = (now - j.t0) / JOLT_MS;
      if (u < 1 && (j.id === a || j.id === b)) return Math.max(0.001, u);
    }
    for (const q of this.bumps) if (q.a.id === a || q.a.id === b) return Math.min(0.999, Math.max(0.001, (now - q.t0) / q.dur));
    return 0;
  }

  /** The block of ice round one arrow, with its cracks and the number of hits it still needs. */
  private block(a: Arrow, left: number, alpha: number, now: number, plain: boolean): void {
    const lvl = this.level as Level;
    const ctx = this.ctx;
    const cs = this.cell * this.zoom;
    const dx = this.joltDx(a.id, now);
    let pop = 0;
    let grow = 1;
    for (const c of this.cracks) {
      if (c.id !== a.id || now - c.t0 >= CRACK_MS) continue;
      const u = (now - c.t0) / CRACK_MS;
      pop = Math.sin(Math.min(1, u * 2) * Math.PI);
      grow = 1 - (1 - Math.min(1, u * 2.2)) ** 3;
    }
    const pts = a.cells.map((c): Pt => {
      const p = this.cellAt(c);
      return [p[0] + dx, p[1]];
    });
    // the block reaches over the tip of the head and the feathers
    const n = pts.length;
    const d = (a.cells[n - 1] - (n > 1 ? a.cells[n - 2] : a.cells[n - 1])) as number;
    const hx = n > 1 ? (Math.abs(d) === 1 ? d : 0) : DX[a.dir];
    const hy = n > 1 ? (Math.abs(d) === 1 ? 0 : Math.sign(d)) : DY[a.dir];
    pts[n - 1] = [pts[n - 1][0] + hx * cs * 0.1, pts[n - 1][1] + hy * cs * 0.1];
    const thick = (a.ice as number) > 1 && left > 1 ? 0.455 : 0.4;
    const r = cs * (thick + 0.025 * pop);
    const done = (a.ice as number) - left;
    // where it has been struck: on its middle, then near the other end
    const spot = (k: number): Pt => {
      const i = k ? Math.floor((n - 1) * 0.2) : Math.floor(n / 2);
      const seed = a.id * 7 + k * 13 + (lvl.seed % 97);
      return [pts[i][0] + Math.sin(seed) * cs * 0.16, pts[i][1] + Math.cos(seed * 1.7) * cs * 0.16];
    };
    const marks: [Pt, number][] = [];
    for (let k = 0; k < Math.min(2, done); k++) marks.push([spot(k), cs * (0.66 + 0.16 * done) * (k === done - 1 ? grow : 1)]);
    const since = (now + a.id * 530) % GLINT_EVERY;
    if (!calm() && since >= GLINT_MS) this.glintLater(GLINT_EVERY - since);
    else if (!calm()) this.glinting = true;
    const glint = calm() || since >= GLINT_MS ? -1 : since / GLINT_MS;
    const clay = this.clay?.ready ? this.clay : null;
    if (clay) {
      const k = this.clayDpr();
      clay.plain = plain ? 1 : 0;
      const flat: number[] = [];
      for (const [[x, y], long] of marks) flat.push(x * k, y * k, long * k);
      let where = -99999;
      if (glint >= 0) {
        const on = pts.map(([x, y]) => (x * 0.83 + y * 0.56) * k);
        const lo = Math.min(...on) - cs * k;
        where = lo + (Math.max(...on) + cs * k - lo) * glint;
      }
      // one piece per straight run
      let from = 0;
      for (let i = 1; i < n; i++) {
        if (i < n - 1 && (pts[i][0] - pts[i - 1][0]) * (pts[i + 1][1] - pts[i][1]) - (pts[i][1] - pts[i - 1][1]) * (pts[i + 1][0] - pts[i][0]) === 0) continue;
        clay.ice(pts[from][0] * k, pts[from][1] * k, pts[i][0] * k, pts[i][1] * k, r * k, alpha, flat, where);
        from = i;
      }
      if (n === 1) clay.ice(pts[0][0] * k, pts[0][1] * k, pts[0][0] * k, pts[0][1] * k, r * k, alpha, flat, where);
    } else {
      drawIce(ctx, pts, cs, r, plain, glint);
      marks.forEach(([[x, y], long], i) => drawCrack(ctx, x, y, long, cs, a.id * 11 + i));
    }
    const [tx, ty] = pts[0];
    drawCount(ctx, tx + cs * 0.24, ty + cs * 0.24, cs, left, plain, pop);
  }

  /** Offset of an arrow that is shaking (a refused tap or a wobble). */
  private joltDx(id: number, now: number): number {
    if (calm()) return 0;
    for (const j of this.jolts) {
      const age = now - j.t0;
      if (j.id === id && age < JOLT_MS) return Math.sin(age / 22) * this.cell * this.zoom * 0.09 * (1 - age / JOLT_MS);
    }
    return 0;
  }

  /** Draws one arrow of the board, with the effects of the special kinds. */
  private playArrow(a: Arrow, color: string, alpha: number, glow: number, glowColor: string | undefined, now: number, looked: Arrow | null): void {
    const board = this.board as Board;
    let c = color;
    let g = glow;
    let gc = glowColor;
    let bare = board.isHidden(a.id);
    let scaleX = 1;
    if (looked && looked.lock === a.id) {
      // Peek on a padlocked arrow: its key glows.
      g = Math.max(g, 0.85);
      gc = this.tintOf(a.id);
    }
    for (const j of this.jolts) {
      const u = (now - j.t0) / JOLT_MS;
      if (u >= 1) continue;
      if (j.id === a.id && j.bad) c = this.theme.danger;
      if (j.key === a.id) {
        g = Math.max(g, 1.0 - 0.6 * u);
        gc = this.tintOf(a.id);
      }
    }
    for (const r of this.reveals) {
      const u = (now - r.t0) / REVEAL_MS;
      if (r.id !== a.id || u >= 1) continue;
      bare = u < 0.5;
      scaleX = Math.max(0.05, Math.abs(Math.cos(u * Math.PI)));
    }
    if (this.boom && this.boom.id === a.id) c = this.theme.danger;
    if (bare) {
      c = this.theme.mono;
      g = 0;
    }
    let dx = this.joltDx(a.id, now);
    let dy = 0;
    // 3.0: beside an arrow that rises: a little lower for a moment. Knocked on: a short push.
    for (const d of this.dips) if (now - d.t0 < DIP_MS && d.ids.indexOf(a.id) >= 0) dy += Math.sin(((now - d.t0) / DIP_MS) * Math.PI) * Math.max(1, this.cell * this.zoom * 0.035);
    if (!calm()) {
      for (const b of this.bumps) {
        const age = now - b.t0 - b.dur * KNOCK_AT;
        if (b.blocker !== a.id || age < 0 || age > 150) continue;
        const push = Math.sin((age / 150) * Math.PI) * this.cell * this.zoom * 0.09;
        dx += DX[b.a.dir] * push;
        dy += DY[b.a.dir] * push;
      }
    }
    if (dx === 0 && dy === 0 && scaleX === 1) {
      this.snake(a, 0, c, bare ? alpha * 0.75 : alpha, g, gc, bare);
      return;
    }
    const ctx = this.ctx;
    const X = this.sx(this.midX(a));
    const Y = this.sy(this.midY(a));
    if (this.clay?.ready) {
      this.bend = { x: X, dx, k: scaleX, dy };
      this.snake(a, 0, c, bare ? alpha * 0.75 : alpha, g, gc, bare);
      this.bend = null;
      return;
    }
    ctx.save();
    ctx.translate(X + dx, Y + dy);
    ctx.scale(scaleX, 1);
    ctx.translate(-X, -Y);
    this.snake(a, 0, c, bare ? alpha * 0.75 : alpha, g, gc, bare);
    ctx.restore();
  }

  /** 2.1: radius of an arrow in 3D, in pixels of its canvas. */
  private tube(): number {
    // 4.0.2: on a dense board (small cells) the tubes are a little slimmer, so that the plate shows between them
    // (a reviewer: « dense boards look thick »): 0.18 of a cell from 34 px on, down to 0.155 at 24 px and below.
    // (By the cell of the board as it lies, not by the zoom: a pinch does not change how thick they are drawn.)
    const slim = Math.min(1, Math.max(0, (34 - this.cell) / 10));
    return Math.max(1.6, this.cell * this.zoom * (0.18 - 0.025 * slim) * this.clayDpr());
  }

  /** Pixels of the 3D canvas for one pixel of the page. */
  private clayDpr(): number {
    return this.dpr * (this.clay ? this.clay.scale : 1);
  }

  private fitClay(): void {
    if (!this.clay || this.asleep) return;
    const c = this.clay.canvas;
    const on = this.clay.ready;
    const w = on ? Math.round(this.canvas.width * this.clay.scale) : 1; // no 3D view: no memory for it
    const h = on ? Math.round(this.canvas.height * this.clay.scale) : 1;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
  }

  /** 2.1: a phone that cannot follow gets fewer pixels in 3D, then flat arrows, then the light way of drawing. */
  private pace(now: number, moving: boolean): void {
    const clay = this.clay;
    if (!clay || clay.keep) return;
    const dt = now - this.paceT;
    this.paceT = moving ? now : 0;
    if (!moving || dt <= 0 || dt > 1500 || settling()) return; // 3.0.1: a phone that puts an ad away is not a slow one
    this.paceSum += Math.min(dt, 400);
    if (++this.paceN < (this.paceSum > 1600 ? 10 : 50)) return;
    const mean = this.paceSum / this.paceN;
    this.paceSum = this.paceN = 0;
    if (mean < 26) return;
    if (clay.ready) {
      if (clay.scale > 0.5 || mean > 45) this.lighter(mean > 90);
    } else if (mean > 45) goLite();
  }

  /** Fewer pixels for the 3D view; `much`: half of them at once. Already at the smallest: flat arrows. */
  private lighter(much: boolean): void {
    const clay = this.clay;
    if (!clay || clay.keep || !clay.ready) return;
    if (clay.scale > 0.5) {
      clay.scale = Math.max(0.5, clay.scale * (much ? 0.5 : 0.72));
      keepShare(clay.scale); // 5.0
      this.fitClay();
    } else {
      clay.off();
      keepShare(0); // 5.0
      this.stillSign = '';
    }
    this.invalidate();
  }

  /** Padlock, key, bomb and "?" badges on top of an arrow. */
  private marks(a: Arrow, now: number): void {
    const board = this.board as Board;
    const ctx = this.ctx;
    const cs = this.cell * this.zoom;
    // 4.0.1: (was 6 and 0.3) a padlock or a key must be readable on a dense board without zooming; 4.0.2: a little
    // bigger again, with a white rim (play-draw.ts badge)
    const r = Math.max(11.5, cs * 0.38);
    const alpha = this.alphas[a.id] ?? 1;
    if (alpha <= 0) return;
    const X = this.sx(this.midX(a)) + this.joltDx(a.id, now);
    const Y = this.sy(this.midY(a));
    ctx.globalAlpha = alpha;
    let flip = false;
    for (const f of this.reveals) if (f.id === a.id && now - f.t0 < REVEAL_MS * 0.5) flip = true;
    if (board.isHidden(a.id) || flip) drawQuestion(ctx, X, Y, r, '#1B1B24');
    // Padlock (shut, or opening while the key flies to it).
    let open = -1;
    let flyX = 0;
    let flyY = 0;
    let flying = false;
    for (const o of this.opens) {
      const u = (now - o.t0) / OPEN_MS;
      if (o.id !== a.id || u >= 1) continue;
      if (u >= 0.55 && !o.clicked) {
        // 2.0.1 DYNAMIC: the key reaches the padlock: a click, a ring of its colour and a glow.
        o.clicked = true;
        this.opened(a, now);
      }
      open = Math.min(1, Math.max(0, (u - 0.55) / 0.35));
      if (u < 0.55) {
        const k = 1 - (1 - u / 0.55) * (1 - u / 0.55);
        flyX = this.sx(o.fx + (this.midX(a) - o.fx) * k);
        flyY = this.sy(o.fy + (this.midY(a) - o.fy) * k);
        flying = true;
      }
      if (u > 0.9) ctx.globalAlpha = alpha * (1 - (u - 0.9) / 0.1);
    }
    if (board.locked(a.id) || open >= 0) {
      let wig = 0;
      for (const j of this.jolts) if (j.id === a.id && now - j.t0 < JOLT_MS && !calm()) wig = Math.sin((now - j.t0) / 30) * 0.5 * (1 - (now - j.t0) / JOLT_MS);
      drawPadlock(ctx, X, Y, r, this.tintOf(a.id), Math.max(0, open), wig);
    }
    ctx.globalAlpha = alpha;
    if (flying) drawKey(ctx, flyX, flyY, r * 0.9, this.tintOf(a.id));
    if (a.key !== undefined && board.get(a.key)) drawKey(ctx, X, Y, r, this.tintOf(a.id));
    const left = board.bombLeft[a.id];
    if (left >= 0) {
      const hot = left <= 3;
      const pulse = hot && !calm() ? 1 + 0.1 * Math.sin(now / 110) : 1;
      drawBomb(ctx, X, Y, r * 1.3 * pulse, left, hot, this.theme.danger);
    }
    ctx.globalAlpha = 1;
  }

  setHint(id: number): void {
    this.hintId = id;
    this.pointT0 = performance.now(); // 2.1
    this.invalidate();
  }

  get hint(): number {
    return this.hintId;
  }

  get flying(): boolean {
    return this.exits.length > 0;
  }

  /** 2.0.1 DYNAMIC: a few coloured dots fly out where an arrow leaves the board. */
  private puff(x: number, y: number, dir: number, color: string, now: number): void {
    if (calm()) return;
    const n = Math.min(5, MAX_SPARKS - this.sparks.length);
    const cs = this.cell * this.zoom;
    const px = this.sx(x);
    const py = this.sy(y);
    const base = Math.atan2(DY[dir], DX[dir]);
    for (let i = 0; i < n; i++) {
      const ang = base + (Math.random() - 0.5) * 2.2;
      const sp = 60 + Math.random() * 130;
      this.sparks.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 20,
        rot: 0,
        vr: 0,
        t0: now,
        life: 340 + Math.random() * 180,
        color,
        size: Math.max(4, cs * 0.16) * (0.7 + Math.random() * 0.6),
        dot: true,
      });
    }
  }

  /** 2.0.1 DYNAMIC: rings and a fan of dots from the middle of the board area (screen pixels, so it survives the next board). */
  private burst(now: number, rings: number, dots: number, speed: number): void {
    const colors = this.theme.spark;
    const x = this.cx;
    const y = this.cy;
    const cs = this.cell * this.zoom || 20;
    const big = Math.min(this.vw, this.vh) / cs;
    this.ripples.push({ x, y, t0: now, color: colors[0], k: big * 0.35, life: 420, px: true, fill: true });
    for (let i = 0; i < rings; i++) {
      this.ripples.push({ x, y, t0: now + i * 110, color: colors[(i + 1) % colors.length] ?? '#fff', k: big * (0.45 + 0.2 * i), life: 620 + 80 * i, px: true });
    }
    const n = Math.min(dots, MAX_SPARKS - this.sparks.length);
    for (let i = 0; i < n; i++) {
      const ang = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.25;
      const sp = speed * (0.6 + Math.random() * 0.6);
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 60,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9,
        t0: now + Math.random() * 60,
        life: 600 + Math.random() * 300,
        color: colors[i % colors.length],
        size: 6 + Math.random() * 6,
        dot: i % 2 === 0,
      });
    }
    this.invalidate();
  }

  /** 2.0.1 DYNAMIC: Blitz, a board was cleared (call before loading the next one). */
  clearBurst(): void {
    if (calm()) return;
    this.burst(performance.now(), 1, 18, 340);
  }

  /** A level is won: shock rings and confetti from the middle (none when calm: the dialog is enough). */
  celebrate(): void {
    if (calm()) return;
    const now = performance.now();
    this.burst(now, 2, 14, 420);
    const colors = this.theme.spark;
    const n = Math.min(26, MAX_SPARKS - this.sparks.length);
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 140 + Math.random() * 360;
      this.sparks.push({
        x: this.cx,
        y: this.cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 160,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9,
        t0: now + Math.random() * 120,
        life: 900 + Math.random() * 500,
        color: colors[i % colors.length],
        size: 7 + Math.random() * 8,
      });
    }
    this.invalidate();
  }

  /** 5.0: a wave of light runs over the arrows that are left, from a place (in cells; without one: the middle). */
  wave(x?: number, y?: number): void {
    if (calm() || !this.level || !this.clay?.ready || this.paint) return;
    this.waves.push({ x: x ?? this.level.w / 2, y: y ?? this.level.h / 2, t0: performance.now() });
    this.invalidate();
  }

  /** 5.0: draws at once (pictures and films that are not on the screen). */
  paintNow(): void {
    this.draw(performance.now());
  }

  /** 5.0: the whole board answers when its last arrow leaves. */
  private finale(x: number, y: number, color: string, now: number): void {
    const cs = this.cell * this.zoom;
    const big = Math.max((this.level as Level).w, (this.level as Level).h);
    this.ripples.push({ x, y, t0: now, color: '#FFFFFF', k: 1.6, life: 380, fill: true });
    for (let i = 0; i < 3; i++) this.ripples.push({ x, y, t0: now + i * 120, color: i === 1 ? '#FFFFFF' : color, k: big * (0.45 + 0.22 * i), life: 700 + i * 90, w: 0.6 });
    const set = this.theme.set;
    for (let i = 0; i < 4; i++) leaveBits(this.sparks, set ? set.leave : 'star', this.sx(x), this.sy(y), i, color, cs, now, 5, MAX_SPARKS);
    this.wave(x, y);
  }

  /** 5.0: the light an arrow draws behind itself, along the way it has just taken. */
  private wake(e: ExitAnim, s: number, fade: number): void {
    const ctx = this.ctx;
    const w = (this.level as Level).w;
    const a = e.a;
    const n = a.cells.length;
    const at = (t: number): [number, number] => {
      const i = Math.floor(t);
      const f = t - i;
      const node = (j: number): [number, number] => (j < n ? [(a.cells[j] % w) + 0.5, Math.floor(a.cells[j] / w) + 0.5] : [(a.cells[n - 1] % w) + 0.5 + (j - n + 1) * DX[a.dir], Math.floor(a.cells[n - 1] / w) + 0.5 + (j - n + 1) * DY[a.dir]]);
      const p = node(i);
      const q = node(i + 1);
      return [this.sx(p[0] + (q[0] - p[0]) * f), this.sy(p[1] + (q[1] - p[1]) * f)];
    };
    const from = Math.max(0, s - 3.2);
    if (s - from < 0.05) return;
    const cs = this.cell * this.zoom;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = e.color;
    if (!this.theme.set?.pale) ctx.globalCompositeOperation = 'lighter';
    // three strokes, each shorter and brighter: it fades towards its end
    for (let k = 0; k < 3; k++) {
      const t0 = from + ((s - from) * k) / 3.4;
      ctx.globalAlpha = 0.13 * fade * (e.last ? 1.5 : 1);
      ctx.lineWidth = cs * (0.62 - 0.14 * k);
      ctx.beginPath();
      ctx.moveTo(...at(t0));
      for (let t = Math.ceil(t0); t < s; t++) ctx.lineTo(...at(t));
      ctx.lineTo(...at(s));
      ctx.stroke();
    }
    ctx.restore();
  }

  invalidate(): void {
    this.dirty = true;
    if (this.asleep) return; // 3.0.1
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private frame(now: number): void {
    this.raf = 0;
    // 2.0.1 PROGRESS: a tap handled after the frame started has a later t0 than the frame time;
    // a negative age gave a negative arc radius, which threw and stopped the board for good.
    const active = this.draw(Math.max(now, performance.now()));
    this.pace(now, active);
    // 2.1: only one loop at a time (what happens at the end of a board may already have asked for a frame).
    if ((active || this.dirty) && !this.raf) this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  // ---- drawing ------------------------------------------------------------

  /** Under a weathercock: its brass plate, and the coloured plumes of a cock behind its feathers. */
  /** 2.4: on small cells (a big board on a narrow phone) a weathercock is drawn up to a quarter larger. */
  private vaneK(): number {
    return Math.min(1.25, Math.max(1, 24 / (this.cell * this.zoom)));
  }

  private cockTail(tx: number, ty: number, dx: number, dy: number, hx: number, hy: number, alpha: number): void {
    const big = this.vaneK();
    const cs = this.cell * this.zoom * big;
    const plain = document.documentElement.dataset.style === 'pure';
    const clay = this.clay?.ready ? this.clay : null;
    const k = clay ? this.clayDpr() : 1;
    const bend = clay ? this.bend : null;
    const px = (x: number) => (bend ? bend.x + bend.dx + (this.sx(x) - bend.x) * bend.k : this.sx(x)) * k;
    const py = (y: number) => (this.sy(y) + (bend ? bend.dy : 0)) * k;
    const ctx = this.ctx;
    const X = px(hx);
    const Y = py(hy);
    if (clay) clay.cushion(X, Y, cs * 0.45 * k, cs * 0.45 * k, plain ? '#56617A' : '#744818', 0, alpha); // a dark plate: the arrow's colour stands out on it
    else {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(X, Y, cs * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = plain ? '#5C6780' : '#8C5A24';
      ctx.fill();
    }
    for (const [turn, tone, quiet] of PLUMES) {
      const ux = -(dx * Math.cos(turn) - dy * Math.sin(turn));
      const uy = -(dx * Math.sin(turn) + dy * Math.cos(turn));
      const from = [tx - dx * 0.02, ty - dy * 0.02];
      const long = (Math.abs(turn) > 0.4 ? 0.33 : 0.4) * big;
      const color = plain ? quiet : tone;
      if (clay) clay.piece(px(from[0]), py(from[1]), px(from[0] + ux * long), py(from[1] + uy * long), cs * 0.088 * k, false, color, alpha, 0, color);
      else {
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = cs * 0.14;
        ctx.beginPath();
        ctx.moveTo(px(from[0]), py(from[1]));
        ctx.lineTo(px(from[0] + ux * long), py(from[1] + uy * long));
        ctx.stroke();
      }
    }
    if (!clay) ctx.globalAlpha = 1;
  }

  /** Draws one arrow whose tail has travelled `offset` cells along its track. */
  private snake(a: Arrow, offset: number, color: string, alpha: number, glow: number, glowColor?: string, bare = false): void {
    const ctx = this.ctx;
    const w = (this.level as Level).w;
    const n = a.cells.length;
    const cs = this.cell * this.zoom;
    let dx = DX[a.dir];
    let dy = DY[a.dir];
    if (a.vane) {
      const r = this.real(a);
      const ang = (r.dir - 1) * (Math.PI / 2) + this.swing(a.id, performance.now());
      dx = Math.cos(ang);
      dy = Math.sin(ang);
    }
    const hx = (a.cells[n - 1] % w) + 0.5;
    const hy = Math.floor(a.cells[n - 1] / w) + 0.5;
    const back = a.vane ? 0.34 : 0; // a weathercock: its tail this far behind the middle of its cell
    const nodeX = (i: number) => (i < n && !a.vane ? (a.cells[i] % w) + 0.5 : hx + (i - (n - 1) - back) * dx);
    const nodeY = (i: number) => (i < n && !a.vane ? Math.floor(a.cells[i] / w) + 0.5 : hy + (i - (n - 1) - back) * dy);

    const s0 = offset;
    const s1 = offset + n - 1 + this.longer + (a.vane ? 0.5 : 0); // 3.0: a weathercock ends 0.14 past the middle: a clear shaft and head
    const i0 = Math.floor(s0);
    const f0 = s0 - i0;
    const i1 = Math.floor(s1);
    const f1 = s1 - i1;
    const tailX = nodeX(i0) + (nodeX(i0 + 1) - nodeX(i0)) * f0;
    const tailY = nodeY(i0) + (nodeY(i0 + 1) - nodeY(i0)) * f0;
    const endX = nodeX(i1) + (nodeX(i1 + 1) - nodeX(i1)) * f1;
    const endY = nodeY(i1) + (nodeY(i1 + 1) - nodeY(i1)) * f1;
    // 5.0: which way the feathers at its tail point; in a corner they swing round
    let ux = nodeX(i0 + 1) - nodeX(i0);
    let uy = nodeY(i0 + 1) - nodeY(i0);
    const swing = f0 > 0.6 ? 1 : f0 < 0.4 && i0 > 0 ? -1 : 0;
    if (swing) {
      const vx = nodeX(i0 + 1 + swing) - nodeX(i0 + swing);
      const vy = nodeY(i0 + 1 + swing) - nodeY(i0 + swing);
      if (vx !== ux || vy !== uy) {
        const k = swing > 0 ? (f0 - 0.6) / 0.8 : 0.5 - f0 / 0.8;
        ux = ux * (1 - k) + vx * k;
        uy = uy * (1 - k) + vy * k;
        const l = Math.hypot(ux, uy) || 1;
        ux /= l;
        uy /= l;
      }
    }
    // the shaft begins a little inside them, so that their notch can be seen
    const quill = n > 1 ? 0.15 : 0;
    const footX = tailX + ux * quill;
    const footY = tailY + uy * quill;

    if (this.clay?.ready) {
      const k = this.clayDpr();
      const bend = this.bend;
      const px = (x: number) => (bend ? bend.x + bend.dx + (this.sx(x) - bend.x) * bend.k : this.sx(x)) * k;
      const py = (y: number) => (this.sy(y) + (bend ? bend.dy : 0)) * k;
      const r = this.tube() * (1 - 0.16 * this.longer); // 3.0: longer, so a little thinner
      const gc = glowColor ?? this.theme.hint;
      const g = glow > 0 ? 0.35 + 0.6 * glow : 0;
      const add = (ax: number, ay: number, bx: number, by: number, rr: number, head: boolean) => (this.clay as ClayArrows).piece(px(ax), py(ay), px(bx), py(by), rr, head, color, alpha, g, gc);
      let ax = footX;
      let ay = footY;
      let bx = footX;
      let by = footY;
      if (a.vane && offset === 0 && !bare) this.cockTail(tailX, tailY, dx, dy, hx, hy, alpha);
      (this.clay as ClayArrows).feathers(px(tailX), py(tailY), ux, uy, cs * FEATHER * k, color, alpha, g, gc);
      // One piece per straight run.
      const to = (x: number, y: number) => {
        if (x === bx && y === by) return;
        const turn = (bx - ax) * (y - by) - (by - ay) * (x - bx);
        if (Math.abs(turn) > 1e-6) {
          add(ax, ay, bx, by, r, false);
          ax = bx;
          ay = by;
        }
        bx = x;
        by = y;
      };
      const from = f0 > 1 - quill ? i0 + 2 : i0 + 1; // (its foot is already round the corner)
      for (let i = from; i <= i1; i++) to(nodeX(i), nodeY(i));
      to(endX, endY);
      add(ax, ay, bx, by, r, false);
      if (bare) return;
      if (a.vane) add(endX - dx * 0.08, endY - dy * 0.08, endX + dx * 0.46 * this.vaneK(), endY + dy * 0.46 * this.vaneK(), cs * 0.31 * this.vaneK() * k, true);
      else add(endX - dx * 0.19, endY - dy * 0.19, endX + dx * 0.48, endY + dy * 0.48, cs * 0.37 * k, true);
      return;
    }

    if (a.vane && offset === 0 && !bare) this.cockTail(tailX, tailY, dx, dy, hx, hy, alpha);
    const lw = Math.max(2, cs * 0.27);
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 2.1: one path for the body and one for the head, drawn several times: shadow, shade, colour, shine.
    const body = new Path2D();
    const TX = this.sx(tailX);
    const TY = this.sy(tailY);
    body.moveTo(this.sx(footX), this.sy(footY));
    for (let i = f0 > 1 - quill ? i0 + 2 : i0 + 1; i <= i1; i++) body.lineTo(this.sx(nodeX(i)), this.sy(nodeY(i)));
    // 5.0: the feathers
    const vane = new Path2D();
    const fw = cs * FEATHER * 0.86;
    [[0, 1.02], [1, 0.1], [1, -1.22], [0, -0.3], [-1, -1.22], [-1, 0.1]].forEach(([a, b], i) => {
      const x = TX + (-uy * a + ux * b) * fw;
      const y = TY + (ux * a + uy * b) * fw;
      if (i) vane.lineTo(x, y);
      else vane.moveTo(x, y);
    });
    vane.closePath();
    body.lineTo(this.sx(endX), this.sy(endY));
    const head = (grow: number) => {
      const tipX = this.sx(endX + dx * (a.vane ? 0.43 * this.vaneK() : 0.42));
      const tipY = this.sy(endY + dy * (a.vane ? 0.43 * this.vaneK() : 0.42));
      const baseX = this.sx(endX - dx * 0.1);
      const baseY = this.sy(endY - dy * 0.1);
      const half = cs * (a.vane ? 0.27 * this.vaneK() : 0.31) + grow;
      const h = new Path2D();
      h.moveTo(tipX + dx * grow, tipY + dy * grow);
      h.lineTo(baseX - dy * half, baseY + dx * half);
      h.lineTo(baseX + dy * half, baseY - dx * half);
      h.closePath();
      return h;
    };
    const tip = bare ? null : head(0);
    const round = Math.max(1, cs * 0.1);
    /** The whole arrow in one colour, moved by (ox, oy), a little thinner or not. */
    const coat = (tone: string, ox: number, oy: number, thin: number, pale?: string) => {
      ctx.translate(ox, oy);
      ctx.strokeStyle = ctx.fillStyle = pale ?? tone;
      ctx.lineWidth = Math.max(0.5, fw * 0.3 - lw * (1 - thin));
      ctx.fill(vane);
      ctx.stroke(vane);
      ctx.strokeStyle = tone;
      ctx.fillStyle = tone;
      ctx.lineWidth = lw * thin;
      ctx.stroke(body);
      if (tip) {
        ctx.lineWidth = Math.max(0.5, round - lw * (1 - thin));
        ctx.fill(tip);
        ctx.stroke(tip);
      }
      ctx.translate(-ox, -oy);
    };

    if (!bare) coat(this.paint ? this.theme.shadow : this.theme.drop, cs * 1.8 * this.height, Math.max(1, cs * (0.085 + 3.2 * this.height)), 1); // 3.0: higher: its shadow is farther away

    if (glow > 0) {
      ctx.globalAlpha = alpha * (0.28 + 0.3 * glow);
      ctx.strokeStyle = glowColor ?? this.theme.hint;
      ctx.fillStyle = glowColor ?? this.theme.hint;
      ctx.lineWidth = lw + cs * (0.2 + 0.16 * glow);
      ctx.stroke(body);
      if (!bare) ctx.fill(head(cs * (0.1 + 0.08 * glow)));
      ctx.globalAlpha = alpha;
    }

    if (bare || lw < 3) {
      coat(color, 0, 0, 1, paler(color));
      ctx.globalAlpha = 1;
      return;
    }
    const tone = tones(color);
    coat(tone.deep, 0, lw * 0.05, 1);
    coat(color, 0, -lw * 0.05, 0.84, paler(color));
    // The shine, on the side of the lamp (top left): a wide soft light, then a thin bright one.
    ctx.strokeStyle = tone.shine;
    ctx.globalAlpha = alpha * 0.26;
    ctx.lineWidth = lw * 0.5;
    ctx.translate(-lw * 0.07, -lw * 0.14);
    ctx.stroke(body);
    ctx.translate(lw * 0.07, lw * 0.14);
    ctx.globalAlpha = alpha * 0.72;
    ctx.lineWidth = lw * 0.15;
    ctx.translate(-lw * 0.13, -lw * 0.24);
    ctx.stroke(body);
    ctx.translate(lw * 0.13, lw * 0.24);
    if (tip) {
      const side = dx !== 0 ? -1 : 1; // the edge of the head that faces the lamp
      const sx = dx !== 0 ? 0 : -1;
      const half = cs * 0.31;
      const bx = this.sx(endX - dx * 0.02) + sx * half * 0.62;
      const by = this.sy(endY - dy * 0.02) + (dx !== 0 ? side * half * 0.62 : 0);
      const ex = this.sx(endX + dx * 0.27) + sx * half * 0.16;
      const ey = this.sy(endY + dy * 0.27) + (dx !== 0 ? side * half * 0.16 : 0);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** 2.1: nothing happens to this arrow now: no light, no shake, no colour of its own. */
  private atRest(a: Arrow, struck: Set<number>, looked: Arrow | null, now: number): boolean {
    const id = a.id;
    if (struck.has(id) || id === this.hintId || (looked && (looked.id === id || looked.lock === id))) return false;
    if (this.doubts && now - this.doubts.t0 < DOUBT_MS && this.doubts.ids.indexOf(id) >= 0) return false;
    if (this.whys && now - this.whys.t0 < WHY_MS && this.whys.blink.indexOf(id) >= 0) return false;
    if (this.boom && this.boom.id === id) return false;
    for (const g of this.glows) if (g.id === id && now - g.t0 < GLOW_MS) return false;
    for (const j of this.jolts) if (j.id === id || j.key === id) return false;
    if (a.vane && this.turns.some((t) => t.id === id)) return false;
    for (const r of this.reveals) if (r.id === id) return false;
    return this.joltDx(id, now) === 0;
  }

  /**
   * 2.1: brings the canvas under the board up to date: the plate, the dots or the tiles, and every arrow nothing happens to.
   * All of it again when an arrow leaves or joins the ones at rest; only the new tiles when that is all that changed.
   */
  private drawStill(g: CanvasRenderingContext2D, board: Board, bumping: Map<number, BumpAnim>, struck: Set<number>, looked: Arrow | null, now: number): void {
    const rest: Arrow[] = [];
    this.resting.clear();
    let sign = '';
    const solid = !!this.clay?.ready; // 2.1: the arrows have a canvas of their own
    for (const a of board.arrows) {
      if (solid) break;
      if (!a || bumping.has(a.id) || !this.inside(a.id) || !this.atRest(a, struck, looked, now)) continue;
      rest.push(a);
      this.resting.add(a.id);
      sign += (board.isHidden(a.id) ? 'h' : a.vane ? String(board.dirOf(a.id)) : '.') + a.id;
    }
    sign += `|${this.lastPlace}|${this.mono}|${this.look}|${solid}`;
    const cs = this.cell * this.zoom;
    const same = sign === this.stillSign && this.stillBoard === board;
    const fresh = this.paint ? this.paint.takeFresh() : null;
    if (same && !(fresh && fresh.length)) return;
    const screen = this.ctx;
    this.ctx = g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (same && this.paint && fresh) {
      this.paint.painted(g, this.sx(0), this.sy(0), cs, fresh);
    } else {
      this.stillSign = sign;
      this.stillBoard = board;
      g.clearRect(0, 0, this.vw, this.vh);
      this.plate();
      if (this.paint) this.paint.still(g, this.sx(0), this.sy(0), cs, this.theme, now);
      else this.drawDots();
      for (const a of rest) this.playArrow(a, this.colorOf(a), 1, a.id === this.golden ? 0.5 : 0, a.id === this.golden ? GOLD_LIGHT : undefined, now, null);
    }
    this.ctx = screen;
  }

  /** 2.1: everything is drawn on the board itself for now (it appears, moves or closes up): nothing under it. */
  private clearStill(): void {
    this.resting.clear();
    if (!this.under || !this.stillSign) return;
    this.stillSign = '';
    this.under.setTransform(1, 0, 0, 1, 0, 0);
    this.under.clearRect(0, 0, this.under.canvas.width, this.under.canvas.height);
  }

  /** Faint dots mark the cells, so the outline of the board stays visible. */
  private drawDots(): void {
    const ctx = this.ctx;
    const w = (this.level as Level).w;
    ctx.fillStyle = this.theme.dot;
    const r = Math.max(1, this.cell * this.zoom * 0.05);
    ctx.beginPath();
    const [x0, y0, x1, y1] = this.window;
    const plain = r < 1.6; // 5.0: (thousands of dots on a big board: small squares are quicker, and look the same)
    for (const c of this.dots) {
      const cx = (c % w) + 0.5;
      const cy = Math.floor(c / w) + 0.5;
      if (cx < x0 || cx > x1 || cy < y0 || cy > y1) continue;
      const x = this.sx(cx);
      const y = this.sy(cy);
      if (plain) ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
      else {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  /** 5.0: the pictures of a slab that have come since it was painted. */
  private readonly tileCame = (): void => {
    this.plateCell = 0;
    this.stillSign = '';
    this.invalidate();
  };

  /** 2.1: the board lies on a slab that follows its outline, so the arrows read well on every scenery. 5.0: with a frame, made of the stuff of its world. */
  /** Two paintings of the slab: the whole board at a glance, and a finer one for when one is near. Painting it
   *  costs a hitch, so it is done only when the hand rests, and both are kept. */
  private sharpness(lvl: Level): number {
    if (this.zoom <= 1.4 || lite()) return this.dpr;
    const w = (lvl.w + 2.3) * this.cell;
    const h = (lvl.h + 2.3) * this.cell;
    return Math.max(this.dpr, Math.min(this.dpr * 1.75, 4096 / w, 4096 / h, Math.sqrt(2.5e6 / (w * h))));
  }

  private plate(): void {
    const lvl = this.level as Level;
    const ctx = this.ctx;
    const near = this.sharpness(lvl);
    // (it is painted anew only when the hand lets go: during a pinch the old picture is stretched)
    const resting = !this.pointers.size && !this.way && !this.fling;
    const same = this.plateCell === this.cell && this.plateTheme === this.theme && this.plateImg !== null;
    let paint = !same;
    if (same && resting && Math.abs(near - this.plateK) > 0.01) {
      const s = this.spare;
      if (s && Math.abs(s.k - near) <= 0.01) {
        this.spare = { img: this.plateImg as HTMLCanvasElement, k: this.plateK };
        this.plateImg = s.img;
        this.plateK = s.k;
        this.stillSign = '';
      } else paint = true;
    }
    if (paint) {
      this.plateCell = this.cell;
      this.plateTheme = this.theme;
      const k = near;
      this.stillSign = '';
      // (the other painting stays; after a change of size or colour there is none worth keeping)
      const reuse = same ? this.spare?.img : this.plateImg;
      this.spare = same ? { img: this.plateImg as HTMLCanvasElement, k: this.plateK } : null;
      this.plateK = near;
      const img = reuse ?? document.createElement('canvas');
      const pad = this.cell * 1.15;
      img.width = Math.ceil((lvl.w * this.cell + 2 * pad) * k);
      img.height = Math.ceil((lvl.h * this.cell + 2 * pad) * k);
      const g = img.getContext('2d');
      if (!g) return;
      if (!reuse) onLost2d(img, () => { // 3.0.1
        if (this.spare?.img === img) this.spare = null;
        if (this.plateImg !== img) return;
        this.plateImg = null;
        this.stillSign = '';
        this.invalidate();
      });
      const p = new Path2D();
      for (const c of [...this.dots, ...this.gaps]) p.rect(pad + (c % lvl.w) * this.cell, pad + Math.floor(c / lvl.w) * this.cell, this.cell, this.cell);
      const out = this.cell * RIM;
      const thick = Math.max(4, this.cell * LIP);
      const line = Math.max(1.2, this.cell * 0.045);
      const W = img.width / k;
      const H = img.height / k;
      const T = this.theme;
      // The sheets it is painted on are used again and again, and given back at the end: thirteen of them, each as large as the board,
      // held eighty megabytes until the browser cleared them away.
      const sheets: HTMLCanvasElement[] = [];
      const free: HTMLCanvasElement[] = [];
      const sheet = (): HTMLCanvasElement => {
        const old = free.pop();
        const c = old ?? document.createElement('canvas');
        if (!old) sheets.push(c);
        c.width = img.width; // (this also wipes it)
        c.height = img.height;
        return c;
      };
      /** The outline of the slab, `grow` beyond its cells and `dy` lower, in one colour (or in a gradient over its height). */
      const slab = (grow: number, dy: number, tone: string | CanvasGradient, shade = 0): HTMLCanvasElement | null => {
        const c = sheet();
        const q = c.getContext('2d');
        if (!q) return null;
        q.setTransform(k, 0, 0, k, 0, dy * k);
        q.lineJoin = 'round';
        q.lineWidth = grow * 2;
        q.fillStyle = q.strokeStyle = '#000';
        if (shade) {
          q.shadowColor = '#000';
          q.shadowBlur = shade * k;
          q.shadowOffsetY = shade * 0.45 * k;
        }
        q.fill(p);
        q.stroke(p);
        q.shadowColor = 'transparent';
        q.setTransform(k, 0, 0, k, 0, 0);
        q.globalCompositeOperation = 'source-in';
        q.fillStyle = tone;
        q.fillRect(0, 0, W, H);
        return c;
      };
      const down = (a: string, b: string): CanvasGradient => {
        const f = g.createLinearGradient(0, pad - out, 0, H - pad + out);
        f.addColorStop(0, a);
        f.addColorStop(1, b);
        return f;
      };
      const stuff = T.stuff;
      const tile = stuff ? tileOf(stuff.tile, this.tileCame) : null;
      const lit = stuff?.shine ? tileOf(stuff.tile + '-l', this.tileCame) : null;
      /** The relief of its stuff over a slab, and what shines in it. */
      const dress = (c: HTMLCanvasElement | null, deep: number, shine = 0): HTMLCanvasElement | null => {
        const q = c?.getContext('2d');
        if (!c || !q || !stuff || !tile) return c;
        const own = sheet();
        own.getContext('2d')?.drawImage(c, 0, 0);
        const lay = (img: HTMLImageElement, how: GlobalCompositeOperation, alpha: number) => {
          const p2 = q.createPattern(img, 'repeat');
          if (!p2) return;
          const px = (Math.max(stuff.cells * this.cell, 96) * k) / img.width;
          q.setTransform(px, 0, 0, px, pad * k, pad * k);
          q.globalCompositeOperation = how;
          q.globalAlpha = alpha;
          q.fillStyle = p2;
          q.fillRect((-pad * k) / px, (-pad * k) / px, c.width / px, c.height / px);
        };
        lay(tile, 'hard-light', deep);
        if (lit && shine && stuff.shine) {
          // the white of the picture becomes light of its colour
          const l = document.createElement('canvas');
          l.width = l.height = lit.width;
          const m = l.getContext('2d');
          if (m) {
            m.drawImage(lit, 0, 0);
            m.globalCompositeOperation = 'multiply';
            m.fillStyle = stuff.shine[0];
            m.fillRect(0, 0, l.width, l.height);
            lay(l as unknown as HTMLImageElement, 'screen', shine * stuff.shine[1]);
            l.width = l.height = 0;
          }
        }
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.globalAlpha = 1;
        q.globalCompositeOperation = 'destination-in';
        q.drawImage(own, 0, 0);
        free.push(own);
        q.globalCompositeOperation = 'source-atop';
        return c;
      };
      g.setTransform(1, 0, 0, 1, 0, 0);
      const put = (c: HTMLCanvasElement | null): void => {
        if (!c) return;
        g.drawImage(c, 0, 0);
        free.push(c);
      };
      const deep = T.deep ?? 0;
      put(slab(out, thick, T.seat, this.cell * 0.5));
      put(dress(slab(out, thick, T.lip), deep * 0.7));
      put(slab(out, 0, T.plate[1]));
      put(slab(out, 0, down(T.rim, 'rgba(255,255,255,0.06)')));
      // (until the picture of its stuff is there it is a plain slab: everything is painted once more in a moment)
      if (!stuff || (!tile && tileComing(stuff.tile))) put(slab(out - line, 0, down(T.plate[0], T.plate[1])));
      else {
        // a raised frame, a groove, and the face a little lower
        const band = Math.max(3, this.cell * 0.15);
        const fc = T.set?.frame;
        const frame = slab(out - line, 0, fc ? down(fc[0], fc[1]) : down(T.plate[0], T.plate[1]));
        const f = dress(frame, deep * 0.8)?.getContext('2d');
        if (f && frame) {
          f.setTransform(1, 0, 0, 1, 0, 0);
          f.globalCompositeOperation = 'source-atop';
          f.fillStyle = down2(f, 'rgba(255,255,255,0.17)', 'rgba(255,255,255,0.05)', H * k);
          f.fillRect(0, 0, frame.width, frame.height);
        }
        put(frame);
        put(slab(out - band, 0, 'rgba(0,0,0,0.42)'));
        const face = slab(out - band - line * 0.55, 0, down(T.plate[0], T.plate[1]));
        const q = dress(face, deep, 1)?.getContext('2d');
        if (q && face) {
          // light falls on it from the upper left; the frame throws a little shadow on it
          q.setTransform(1, 0, 0, 1, 0, 0);
          q.globalCompositeOperation = 'source-atop';
          const glow = q.createRadialGradient(face.width * 0.30, face.height * 0.16, 0, face.width * 0.30, face.height * 0.16, Math.max(face.width, face.height) * 0.95);
          glow.addColorStop(0, 'rgba(255,255,255,0.13)');
          glow.addColorStop(0.45, 'rgba(255,255,255,0.03)');
          glow.addColorStop(1, T.lip === stuff.light?.lip ? 'rgba(120,70,10,0.10)' : 'rgba(0,0,0,0.20)');
          q.fillStyle = glow;
          q.fillRect(0, 0, face.width, face.height);
        }
        put(face);
        const edge = slab(out - band - line * 0.55, 0, T.stuff && T.lip === T.stuff.light?.lip ? 'rgba(60,30,0,0.30)' : 'rgba(0,0,0,0.62)');
        const e = edge?.getContext('2d');
        if (e && edge) {
          // (only its upper edge stays: the same outline, a little lower, is taken away from it, softly)
          const cut = slab(out - band - line * 0.55, 0, '#000');
          if (cut) {
            e.setTransform(1, 0, 0, 1, 0, 0);
            e.globalCompositeOperation = 'destination-out';
            for (const [dy, a] of [[0.04, 0.45], [0.09, 0.45], [0.15, 0.5], [0.22, 1]] as const) {
              e.globalAlpha = a;
              e.drawImage(cut, this.cell * dy * 0.6 * k, this.cell * dy * k);
            }
            free.push(cut);
          }
          put(edge);
        }
        const trim = T.set?.trim;
        if (trim) {
          // 5.0: a band along the groove: gold, brass, a row of stitches
          const mid = out - band - line * 0.3;
          const half = Math.max(0.6, this.cell * trim.w * 0.5);
          const along = g.createLinearGradient(0, 0, W, H);
          for (let i = 0; i <= 4; i++) along.addColorStop(i / 4, i % 2 ? trim.b : trim.a);
          const ring = slab(mid + half, 0, along);
          const hole = slab(Math.max(0.1, mid - half), 0, '#000');
          const q2 = ring?.getContext('2d');
          if (ring && hole && q2) {
            q2.setTransform(1, 0, 0, 1, 0, 0);
            q2.globalCompositeOperation = 'destination-out';
            q2.drawImage(hole, 0, 0);
            free.push(hole);
            if (trim.dash) {
              // cut into stitches by slanted gaps: they read on the sides and on the ends alike
              const step = Math.max(6, this.cell * 0.34) * k;
              q2.lineWidth = step * 0.36;
              q2.strokeStyle = '#000';
              q2.beginPath();
              for (let x = -ring.height; x < ring.width; x += step) {
                q2.moveTo(x, 0);
                q2.lineTo(x + ring.height, ring.height);
              }
              q2.stroke();
            }
            g.save();
            g.shadowColor = 'rgba(0,0,0,0.45)';
            g.shadowOffsetY = Math.max(1, this.cell * 0.03) * k;
            g.shadowBlur = 2 * k;
            put(ring);
            g.restore();
          }
        }
      }
      for (const c of sheets) c.width = c.height = 0;
      this.plateImg = img;
      this.platePad = pad;
    }
    const z = this.zoom;
    if (this.plateImg) ctx.drawImage(this.plateImg, this.sx(0) - this.platePad * z, this.sy(0) - this.platePad * z, (this.plateImg.width / this.plateK) * z, (this.plateImg.height / this.plateK) * z);
  }

  /** Returns true while something is still moving. */
  private draw(now: number): boolean {
    this.dirty = false;
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.vw, this.vh);
    const lvl = this.level;
    const board = this.board;
    const clay = this.clay?.ready ? this.clay : null; // 2.1
    clay?.begin();
    if (!lvl || !board) {
      clay?.flush(1, 1, this.theme.drop, 0, 0);
      return false;
    }
    const cs = this.cell * this.zoom;
    const w = lvl.w;
    // 2.0.1 DYNAMIC: a blast shakes the whole picture for a moment; a new Blitz board slides in.
    let shX = 0;
    let shY = 0;
    const shAge = this.shakeT0 ? now - this.shakeT0 : SHAKE_MS;
    if (shAge < SHAKE_MS) {
      const k = (1 - shAge / SHAKE_MS) * (1 - shAge / SHAKE_MS) * Math.min(9, cs * 0.35);
      shX = Math.sin(shAge / 17) * k;
      shY = Math.cos(shAge / 23) * k * 0.7;
    }
    const slAge = this.slideT0 ? now - this.slideT0 : SLIDE_MS;
    const slU = Math.min(1, slAge / SLIDE_MS);
    const slSide = document.documentElement.dir === 'rtl' ? -1 : 1; // 3.0: the next board comes from where a next page comes
    const slOff = slU < 1 ? (1 - slU) * (1 - slU) * (1 - slU) * this.vw * 0.7 * slSide : 0;
    if (slU >= 1) this.leaving = null;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, this.dpr * (shX + slOff), this.dpr * shY);

    // Arrival wave: arrows fade in from the centre of the board outwards.
    const introAge = this.introT0 ? now - this.introT0 : Infinity;
    const introOn = introAge < INTRO_SPREAD + INTRO_MS;
    let painting = false;
    if (this.unzoom) this.stepUnzoom(now);
    if (this.fling) this.stepFling(now);
    if (this.way) {
      const g = this.way;
      const u = Math.min(1, (now - g.t0) / g.ms);
      const k = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
      // (the size changes evenly for the eye, and the place that is looked at moves evenly too)
      this.zoom = g.from.z * (g.to.z / g.from.z) ** k;
      const e = Math.abs(g.to.z - g.from.z) < 1e-6 ? k : (this.zoom - g.from.z) / (g.to.z - g.from.z);
      this.panX = g.from.x + (g.to.x - g.from.x) * e;
      this.panY = g.from.y + (g.to.y - g.from.y) * e;
      if (u >= 1) {
        this.way = null;
        this.stillSign = '';
      }
    }
    // 2.1: once the board has arrived and stays in place, only what moves is drawn here (see drawStill).
    const place = `${this.vw},${this.vh},${this.cell},${this.zoom},${this.panX},${this.panY}`;
    this.window = this.zoomed ? [this.bx(0), this.by(0), this.bx(this.vw), this.by(this.vh)] : [-9, -9, lvl.w + 9, lvl.h + 9]; // 5.0
    const layered = !!this.under && !introOn && place === this.lastPlace && shAge >= SHAKE_MS && slU >= 1 && !(this.paint && this.paint.busy(now));
    if (place !== this.lastPlace) this.onSeen();
    this.lastPlace = place;
    if (this.paint && !clay) this.paint.cushion = null;
    else if (this.paint && clay && !this.paint.cushion) this.paint.cushion = () => {};
    if (layered) {
      if (this.paint) painting = this.paint.move(ctx, this.sx(0), this.sy(0), cs, now);
    } else {
      this.clearStill();
      let ctx = this.ctx;
      if (clay && this.under) {
        // 2.1: the arrows in 3D stand on another canvas: whatever lies under them must be painted below it.
        const u = this.under;
        u.setTransform(1, 0, 0, 1, 0, 0);
        u.clearRect(0, 0, u.canvas.width, u.canvas.height);
        u.setTransform(this.dpr, 0, 0, this.dpr, this.dpr * (shX + slOff), this.dpr * shY);
        ctx = this.ctx = u;
      }
      if (this.leaving) {
        const g = this.leaving;
        ctx.globalAlpha = 1 - slU;
        ctx.drawImage(g.img, g.x - this.vw * 0.7 * slSide, g.y, g.w, g.h);
        ctx.globalAlpha = 1;
      }
      if (this.paint) {
        // 2.1: the tiles of the hidden picture take the place of the dots; the plate fades away when they close up.
        // 3.0: before the arrows drop in, the grey picture lies there on its plate.
        const plate = Math.min(this.paint.plateAlpha(now), Math.max(0, (introAge + this.introWait) / 220));
        if (plate > 0) {
          ctx.globalAlpha = plate;
          this.plate();
          ctx.globalAlpha = 1;
        }
        painting = this.paint.draw(ctx, this.sx(0), this.sy(0), this.cell * this.zoom, this.theme, now, this.dpr) || !!this.unzoom;
      } else {
        ctx.globalAlpha = Math.max(0, Math.min(1, introAge / 220)); // 2.1: the plate comes in with the first arrows
        if (ctx.globalAlpha > 0 && introAge > 0) {
          this.plate();
          this.drawDots();
        }
        ctx.globalAlpha = 1;
      }
      this.ctx = this.canvasCtx;
    }

    const bumping = new Map<number, BumpAnim>();
    const struck = new Set<number>();
    this.bumps = this.bumps.filter((b) => now - b.t0 < b.dur && board.get(b.a.id));
    for (const b of this.bumps) {
      bumping.set(b.a.id, b);
      struck.add(b.blocker);
    }

    // Path preview: the arrow under a held finger, and what stands in its way.
    let looked: Arrow | null = this.peekId >= 0 ? (board.get(this.peekId) ?? null) : null;
    if (looked && (bumping.has(looked.id) || board.isHidden(looked.id))) looked = null;
    const probe = looked ? board.probe(looked.id) : null;
    if (probe && !probe.free) struck.add(probe.blocker);

    const why = this.whys && now - this.whys.t0 < WHY_MS && board.get(this.whys.id) ? this.whys : null;
    const told = why ? board.probe(why.id) : null;
    if (told && !told.free && board.iceLeft((why as { id: number }).id) === 0) struck.add(told.blocker);

    const pulse = this.hintId >= 0 ? 0.5 + 0.5 * Math.sin(now / 190) : 0;
    const cx = lvl.w / 2;
    const cy = lvl.h / 2;
    const maxD = Math.hypot(cx, cy) || 1;
    if (layered && this.under) this.drawStill(this.under, board, bumping, struck, looked, now); // 2.1
    const still0 = calm();
    this.waves = this.waves.filter((v) => now - v.t0 < 2400);
    for (const a of board.arrows) {
      if (!a || bumping.has(a.id) || !this.inside(a.id)) continue;
      if (layered && this.resting.has(a.id)) {
        this.alphas[a.id] = 1;
        continue;
      }
      let alpha = 1;
      let drop = 0;
      if (introOn) {
        const hc = a.cells[a.cells.length - 1];
        const d = Math.hypot((hc % w) + 0.5 - cx, Math.floor(hc / w) + 0.5 - cy) / maxD;
        const k = Math.min(1, Math.max(0, (introAge - d * INTRO_SPREAD) / INTRO_MS));
        alpha = k * k * (3 - 2 * k);
        if (clay) {
          // 3.0: it falls onto the board: quickly visible, and faster and faster.
          drop = DROP * (1 - k * k);
          alpha = Math.min(1, k * 2.4);
        }
        if (alpha <= 0) {
          this.alphas[a.id] = 0;
          continue;
        }
      }
      const color = struck.has(a.id) ? this.theme.danger : this.colorOf(a);
      let glow = a.id === this.hintId ? 0.4 + 0.6 * pulse : 0;
      let glowColor: string | undefined = this.paint ? DOUBT_GLOW : undefined; // 2.1: gold shows better on the tiles
      if (a.id === this.golden) {
        glow = Math.max(glow, 0.5);
        glowColor = GOLD_LIGHT;
      }
      if (looked && a.id === looked.id) glow = Math.max(glow, 0.75);
      // 2.0.1 DYNAMIC: a doubtful touch (both arrows glow) and a padlock that just opened.
      if (this.doubts && this.doubts.ids.indexOf(a.id) >= 0 && now - this.doubts.t0 < DOUBT_MS) {
        const u = (now - this.doubts.t0) / DOUBT_MS;
        glow = Math.max(glow, (0.8 + 0.2 * Math.cos(u * Math.PI * 4)) * (1 - u * u * u));
        glowColor = DOUBT_GLOW;
      }
      for (const gl of this.glows) {
        if (gl.id === a.id && now - gl.t0 < GLOW_MS) {
          glow = Math.max(glow, 1 - (now - gl.t0) / GLOW_MS);
          glowColor = this.tintOf(a.id);
        }
      }
      if (why && why.blink.indexOf(a.id) >= 0) {
        glow = calm() ? 0.9 : 0.35 + 0.65 * Math.abs(Math.sin(((now - why.t0) / WHY_MS) * Math.PI * 3));
        glowColor = DOUBT_GLOW;
      }
      if (probe && !probe.free && a.id === probe.blocker) {
        // What stands in the way glows red.
        glow = 0.55 + 0.35 * Math.sin(now / 170);
        glowColor = this.theme.danger;
      }
      // 5.0: the last one breathes; a wave of light passes over those that are left
      if (clay && !this.paint && board.remaining === 1 && !still0 && !this.brisk) glow = Math.max(glow, 0.22 + 0.34 * Math.pow(0.5 + 0.5 * Math.sin(now / 260), 3));
      for (const wv of this.waves) {
        const hc = a.cells[a.cells.length - 1];
        const q = (now - wv.t0 - Math.hypot((hc % w) + 0.5 - wv.x, Math.floor(hc / w) + 0.5 - wv.y) * 42) / 300;
        if (q > 0 && q < 1) {
          const light = Math.sin(q * Math.PI);
          if (light > glow) {
            glow = light * 0.9;
            glowColor = color;
          }
        }
      }
      this.alphas[a.id] = alpha;
      if (introOn && clay) clay.lift = drop; // 3.0
      this.playArrow(a, color, alpha, glow, glowColor, now, looked); // 2.0 PLAY
      if (clay) clay.lift = 0;
    }
    if (lvl.special) for (const a of board.arrows) if (a && !bumping.has(a.id) && this.inside(a.id)) this.marks(a, now); // 2.0 PLAY
    if (lvl.special) this.later(now);
    if (looked && probe) this.path(looked, probe.free, probe.steps, now);
    else if (why) this.tellWhy(why.id, now);
    if (this.pointer && !introOn) this.point(now); // 2.1

    for (const b of this.bumps) {
      const u = (now - b.t0) / b.dur;
      let s: number;
      let shake = 0;
      if (u < KNOCK_AT) {
        const k = u / KNOCK_AT;
        s = b.reach * (1 - (1 - k) * (1 - k));
      } else {
        const k = (u - KNOCK_AT) / (1 - KNOCK_AT);
        s = b.reach * (1 - k) * (1 - k) * (1 + 0.5 * Math.sin(k * Math.PI * 3) * (1 - k));
        // 3.0: it shakes its head: no.
        if (!calm()) shake = Math.sin(k * Math.PI * 5) * (1 - k) * (1 - k) * cs * 0.11;
      }
      const sx = DY[b.a.dir] ? shake : 0;
      const sy = DX[b.a.dir] ? shake : 0;
      if (clay) {
        this.bend = shake ? { x: 0, dx: sx, k: 1, dy: sy } : null;
        this.snake(b.a, Math.max(0, s), this.theme.danger, 1, 0);
        this.bend = null;
      } else {
        ctx.translate(sx, sy);
        this.snake(b.a, Math.max(0, s), this.theme.danger, 1, 0);
        ctx.translate(-sx, -sy);
      }
    }

    if (this.paint) {
      // 2.1: the painted tiles are cushions of clay.
      const k = this.clayDpr();
      this.paint.cushion = clay ? (x, y, half, round, color, white, alpha) => clay.cushion(x * k, y * k, half * k, round * k, color, white, alpha) : null;
      this.paint.cushions(now);
    }
    const exits: ExitAnim[] = [];
    clay?.raise(); // 3.0
    const still = calm();
    for (const e of this.exits) {
      const age = now - e.t0;
      if (age >= e.dur) continue;
      exits.push(e);
      // 5.0: a small swing back, then away: a soft start that gets faster and faster
      const u = Math.max(0, (age - e.wind) / (e.dur - e.wind));
      const s = e.total * (0.16 * u + 0.84 * u * u * (0.35 + 0.65 * u));
      const out = e.steps + 0.6;
      const alpha = s <= out ? 1 : Math.max(0, 1 - (s - out) / (e.total - out));
      let back = 0;
      if (e.wind && age < e.wind + 80) {
        const q = Math.min(1, age / e.wind);
        back = e.pull * (age < e.wind ? q * q * (3 - 2 * q) : 1 - (age - e.wind) / 80) * cs;
      }
      const bx = -DX[e.a.dir] * back;
      const by = -DY[e.a.dir] * back;
      const up = still ? 0 : heightOf(age, u); // 3.0: lift-off
      if (!still && s > 0.3 && !this.paint && !this.brisk) this.wake(e, s, Math.min(1, alpha * 1.4));
      if (back) {
        if (clay) this.bend = { x: 0, dx: bx, k: 1, dy: by };
        else ctx.translate(bx, by);
      }
      if (clay) clay.lift = up;
      else if (up) {
        ctx.save();
        ctx.translate(-this.cx * up, -this.cy * up);
        ctx.scale(1 + up, 1 + up);
      }
      if (!still && s > 0.5 && !this.paint) {
        if (clay) clay.lift = up * 0.7; // its trail stays a little lower: never over the arrow itself
        this.snake(e.a, Math.max(0, s - 1.1), e.color, alpha * 0.22, 0, undefined, true);
        if (clay) clay.lift = up;
      }
      this.height = up;
      this.longer = still ? 0 : STRETCH * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5);
      this.snake(e.a, s, e.color, alpha, 0);
      this.height = this.longer = 0;
      if (clay) clay.lift = 0;
      else if (up) ctx.restore();
      if (back) {
        if (clay) this.bend = null;
        else ctx.translate(-bx, -by);
      }
      if (!e.rippled && s >= out) {
        e.rippled = true;
        const n = e.a.cells.length;
        const hx = (e.a.cells[n - 1] % w) + 0.5 + DX[e.a.dir] * (e.steps + 0.5);
        const hy = Math.floor(e.a.cells[n - 1] / w) + 0.5 + DY[e.a.dir] * (e.steps + 0.5);
        this.ripples.push({ x: hx, y: hy, t0: now, color: e.color });
        if (e.note && !calm()) this.notes.push({ x: hx, y: hy, dir: e.a.dir, t0: now, color: e.note.color, pair: e.note.pair }); // 3.0
        const set = this.theme.set;
        if (set && !calm()) leaveBits(this.sparks, set.leave, this.sx(hx), this.sy(hy), e.a.dir, e.color, cs, now, 7, MAX_SPARKS);
        else if (!this.paint) this.puff(hx, hy, e.a.dir, e.color, now); // 2.0.1 DYNAMIC: (2.1: on a picture the paint splashes instead)
        if (e.last) this.finale(Math.max(0, Math.min(w, hx)), Math.max(0, Math.min((this.level as Level).h, hy)), e.color, now);
      }
    }
    const wasFlying = this.exits.length > 0;
    this.exits = exits;
    clay?.flush(cs * this.clayDpr(), this.tube(), this.theme.drop, (shX + slOff) * this.clayDpr(), shY * this.clayDpr(), this.cx * this.clayDpr(), this.cy * this.clayDpr()); // 2.1
    ctx.setTransform(this.dpr, 0, 0, this.dpr, this.dpr * shX, this.dpr * shY); // 2.0.1 DYNAMIC: effects do not slide
    // 2.0 PLAY: drop finished special animations, flash of a blast.
    this.jolts = this.jolts.filter((j) => now - j.t0 < JOLT_MS);
    this.dips = this.dips.filter((d) => now - d.t0 < DIP_MS); // 3.0
    this.reveals = this.reveals.filter((r) => now - r.t0 < REVEAL_MS);
    this.opens = this.opens.filter((o) => now - o.t0 < OPEN_MS);
    if (this.boom && !calm() && now - this.boom.t0 < BLAST_MS) {
      ctx.globalAlpha = 0.55 * (1 - (now - this.boom.t0) / BLAST_MS);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, this.vw, this.vh);
      ctx.globalAlpha = 1;
    }
    let hotBomb = false;
    if (!calm()) for (const a of board.arrows) if (a && board.bombLeft[a.id] >= 0 && board.bombLeft[a.id] <= 3) hotBomb = true;

    this.ripples = this.ripples.filter((p) => now - p.t0 < (p.life ?? 420));
    for (const p of this.ripples) {
      const u = (now - p.t0) / (p.life ?? 420);
      if (u < 0) continue; // 2.0.1 DYNAMIC: a ring that starts a little later
      const X = p.px ? p.x : this.sx(p.x);
      const Y = p.px ? p.y : this.sy(p.y);
      const R = Math.max(1, cs * (0.2 + 0.75 * (1 - (1 - u) * (1 - u))) * (p.k ?? 1));
      ctx.beginPath();
      ctx.arc(X, Y, R, 0, Math.PI * 2);
      if (p.fill) {
        ctx.globalAlpha = (1 - u) * 0.32;
        ctx.fillStyle = p.color;
        ctx.fill();
        continue;
      }
      ctx.globalAlpha = (1 - u) * 0.7;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.5, cs * 0.09 * (1 - u) * Math.sqrt(p.k ?? 1)) * (p.w ?? 1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    this.sparks = this.sparks.filter((p) => now - p.t0 < p.life);
    for (const p of this.sparks) {
      const raw = now - p.t0;
      if (raw < 0) continue;
      // 2.0.1 DYNAMIC: blast debris hangs in slow motion for a moment.
      const age = (p.slow ? (raw < 240 ? raw * 0.28 : 67 + (raw - 240)) : raw) / 1000;
      const u = (now - p.t0) / p.life;
      const x = p.x + p.vx * age;
      const y = p.y + p.vy * age + (p.kind === 'dust' || p.kind === 'star' || p.kind === 'streak' ? 60 : p.kind === 'petal' || p.kind === 'thread' ? 170 : 420) * age * age;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.rot + p.vr * age);
      ctx.globalAlpha = Math.max(0, 1 - u * u);
      ctx.fillStyle = p.color;
      if (p.kind) {
        drawBit(ctx, p.kind, p.size, p.color, u);
        ctx.restore();
        continue;
      }
      ctx.beginPath();
      if (p.dot) {
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }
      ctx.moveTo(p.size, 0);
      ctx.lineTo(-p.size * 0.6, p.size * 0.62);
      ctx.lineTo(-p.size * 0.25, 0);
      ctx.lineTo(-p.size * 0.6, -p.size * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (this.paint && this.paint.over(ctx, now)) painting = true; // 2.1
    if (this.notes.length) this.freeNotes(ctx, now); // 3.0
    const pointing = this.freeMark(ctx, board, now); // 5.0

    if (wasFlying && (!this.exits.length || (this.brisk && !board.remaining && this.exits.every((e) => e.rippled)))) this.onSettled();
    return (
      painting || // 2.1
      this.way !== null || // 5.0
      this.fling !== null ||
      pointing ||
      this.exits.length > 0 ||
      this.bumps.length > 0 ||
      this.ripples.length > 0 ||
      this.sparks.length > 0 ||
      this.notes.length > 0 || // 3.0
      this.hintId >= 0 ||
      this.peekId >= 0 ||
      introOn ||
      this.jolts.length > 0 ||
      this.dips.length > 0 || // 3.0
      this.reveals.length > 0 ||
      this.opens.length > 0 ||
      this.turns.length + this.cracks.length + this.bursts.length + this.unties.length > 0 || this.glinting ||
      hotBomb ||
      (this.boom !== null && now - this.boom.t0 < BLAST_MS) ||
      shAge < SHAKE_MS || // 2.0.1 DYNAMIC:
      slU < 1 ||
      (this.doubts !== null && now - this.doubts.t0 < DOUBT_MS) ||
      (this.whys !== null && now - this.whys.t0 < WHY_MS + 40) ||
      this.glows.some((g) => now - g.t0 < GLOW_MS) ||
      this.waves.length > 0 ||
      (board.remaining === 1 && !!clay && !this.paint && !this.brisk && !calm())
    );
  }

  /** 3.0: the notes rise beside the board, never over it: along its sides, above it, or a little below it. */
  private freeNotes(ctx: CanvasRenderingContext2D, now: number): void {
    this.notes = this.notes.filter((n) => now - n.t0 < NOTE_MS);
    const lvl = this.level as Level;
    for (const n of this.notes) {
      const u = Math.max(0, (now - n.t0) / NOTE_MS);
      const rise = 1 - (1 - u) * (1 - u);
      const sway = Math.sin(u * 6 + n.t0) * 2.5;
      let x = this.sx(n.x);
      let y = this.sy(n.y);
      let size = NOTE_H;
      if (DX[n.dir]) {
        const edge = this.sx(DX[n.dir] < 0 ? 0 : lvl.w);
        const free = DX[n.dir] < 0 ? edge : this.vw - edge; // from the board to the side of the screen
        if (free < 9) continue; // zoomed in: that side is out of sight
        size = Math.min(NOTE_H, free * (n.pair ? 1.1 : 1.5));
        x = edge + DX[n.dir] * Math.min(free / 2, 15);
        y -= rise * 36;
      } else if (DY[n.dir] < 0) {
        y = this.sy(0) - 14 - rise * 30;
        x += sway;
      } else {
        y = this.sy(lvl.h) + 32 - rise * 17;
        x += sway;
      }
      if (y < 0 || y > this.vh) continue;
      const pop = u < 0.16 ? 0.5 + 0.5 * Math.sin((u / 0.16) * Math.PI * 0.62) / Math.sin(Math.PI * 0.62) : 1;
      ctx.globalAlpha = Math.min(1, u / 0.06) * (u < 0.55 ? 1 : (1 - u) / 0.45);
      drawNote(ctx, Math.max(size * 0.45, Math.min(this.vw - size * 0.45, x)), y, size * pop, n.color, this.theme.shadow, n.pair);
    }
    ctx.globalAlpha = 1;
  }

  /** 2.1: the hand comes to the arrow of the hint, taps it, and again, until the player does. */
  private point(now: number): void {
    const a = this.board && this.hintId >= 0 ? this.board.get(this.hintId) : null;
    if (!a) return;
    const ctx = this.ctx;
    const cs = this.cell * this.zoom;
    const x = this.sx(this.midX(a));
    const y = this.sy(this.midY(a));
    const size = Math.max(40, Math.min(58, cs * 0.95));
    if (calm()) {
      drawHand(ctx, x, y, size);
      return;
    }
    const age = now - this.pointT0 - 250;
    if (age < 0) return;
    const u = (age % 1500) / 1500;
    // away, down on the arrow, up again
    const near = u < 0.3 ? 1 - (1 - u / 0.3) * (1 - u / 0.3) : u < 0.52 ? 1 : Math.max(0, 1 - (u - 0.52) / 0.3);
    if (u > 0.32 && u < 0.72) {
      const r = (u - 0.32) / 0.4;
      ctx.globalAlpha = (1 - r) * 0.85;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5 * (1 - r) + 1;
      ctx.beginPath();
      ctx.arc(x, y, size * (0.2 + 0.62 * r), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, age / 220);
    drawHand(ctx, x + (1 - near) * size * 0.3, y + (1 - near) * size * 0.42, size * (u > 0.3 && u < 0.46 ? 0.93 : 1));
    ctx.globalAlpha = 1;
  }

  /** 2.1: a zoomed board eases back to its full size. */
  private stepUnzoom(now: number): void {
    const z = this.unzoom;
    if (!z) return;
    const u = Math.min(1, (now - z.t0) / UNZOOM_MS);
    const k = (1 - u) * (1 - u) * (1 - u);
    this.zoom = 1 + (z.z - 1) * k;
    this.panX = z.x * k;
    this.panY = z.y * k;
    if (u >= 1) this.unzoom = null;
  }

  /** The line of a refused touch. A weathercock: where it looks now, and fainter the three ways it can still turn to. */
  private tellWhy(id: number, now: number): void {
    const board = this.board as Board;
    const a = board.get(id);
    if (!a || board.iceLeft(id) > 0) return;
    const looks = board.dirOf(id);
    for (let q = a.vane ? 3 : 0; q >= 0; q--) {
      const way = ((looks + q) % 4) as Dir;
      const p = board.probe(id, way);
      if (q === 0 && p.free && !a.vane) return; // its way is clear: the ribbon holds it, the partner flashes
      // the next quarter turn a little brighter than the two after it
      this.path(a, p.free, p.steps, now, way, q === 0 ? 1 : q === 1 ? 0.62 : 0.36);
    }
  }

  /** Dashes running from the head of an arrow to the edge, or to what blocks it. */
  private path(a: Arrow, free: boolean, steps: number, now: number, way?: Dir, fade = 1): void {
    a = way === undefined ? this.real(a) : { ...a, dir: way };
    const ctx = this.ctx;
    const w = (this.level as Level).w;
    const cs = this.cell * this.zoom;
    const n = a.cells.length;
    const hx = (a.cells[n - 1] % w) + 0.5;
    const hy = Math.floor(a.cells[n - 1] / w) + 0.5;
    const dx = DX[a.dir];
    const dy = DY[a.dir];
    const from = 0.66;
    // Free: the dashes run past the edge of the board. Blocked: they stop at the obstacle.
    const to = free ? steps + 1.15 : Math.max(steps + 0.5, way === undefined ? 0 : 0.76); // (round a weathercock the bar stays outside its brass)
    const color = free ? this.theme.hint : this.theme.danger;
    const dash = Math.max(3, cs * 0.17);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, cs * 0.085);
    if (to > from + 0.05) {
      ctx.globalAlpha = 0.9 * fade;
      ctx.setLineDash([dash, dash * 1.25]);
      ctx.lineDashOffset = -((now / 26) % (dash * 2.25));
      ctx.beginPath();
      ctx.moveTo(this.sx(hx + dx * from), this.sy(hy + dy * from));
      ctx.lineTo(this.sx(hx + dx * to), this.sy(hy + dy * to));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = fade;
    const ex = this.sx(hx + dx * to);
    const ey = this.sy(hy + dy * to);
    if (free) {
      // A small open chevron: the way out.
      const k = cs * 0.2;
      ctx.beginPath();
      ctx.moveTo(ex - dx * k + dy * k, ey - dy * k + dx * k);
      ctx.lineTo(ex + dx * k * 0.35, ey + dy * k * 0.35);
      ctx.lineTo(ex - dx * k - dy * k, ey - dy * k - dx * k);
      ctx.stroke();
    } else {
      // A bar across the way: the obstacle.
      const k = cs * 0.3;
      ctx.lineWidth = Math.max(2.5, cs * 0.12);
      ctx.beginPath();
      ctx.moveTo(ex + dy * k, ey + dx * k);
      ctx.lineTo(ex - dy * k, ey - dx * k);
      ctx.stroke();
    }
    ctx.restore();
  }
}
