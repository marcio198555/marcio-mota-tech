// 3.0: the voice of the clay toys. A finished toy sings the closing phrase of its tune: "la", "miau", "ou"...
//
// One tone with many harmonics goes through three resonances, as in a throat: where they lie makes the vowel, and how
// far apart they are makes the size of the singer (a small toy has a short throat: everything lies higher). Each note
// slides up to its pitch, and a long one trembles a little at its end. A whole song needs a handful of audio nodes and
// no memory, so the cheapest phone can do it.
//
// The same plan, without any sound, says how far the mouth is open and how broad it is: the picture reads it (musicbox.ts, `lips`).
//
// 5.0: rounder and warmer: a pure tone from the chest under the voice, a second singer close beside the first, nothing sharp on
// top; the lowest resonance follows high notes, as good singers do it. Every family has its own voice (KINDS): cats, dogs, bears,
// birds, what lives in the sea, what buzzes, machines, bells, wood, sweets, and the children, who are most of them. And they do not
// only sing: they laugh, yawn, greet, marvel (`utter`).

export interface Throat {
  /** What it sings on every note: letters of LETTERS; the last one is held. */
  word: string;
  /** 1: a grown-up; 1.4: a kitten; 0.8: a whale. */
  size: number;
  /** 0 to 1: how much the voice buzzes (bee, frog). */
  buzz?: number;
  /** How far below its pitch a note starts, in half tones. */
  scoop?: number;
  /** 5.0: its family. */
  kind?: Kind;
}

export type Kind = 'child' | 'cat' | 'dog' | 'bear' | 'bird' | 'sea' | 'bug' | 'frog' | 'machine' | 'bell' | 'wood' | 'sweet';

/** 5.0: what makes the voice of a family. */
interface Timbre {
  /** How much weaker each harmonic of the vocal cords is than the one before (more: rounder). */
  fall: number;
  /** The pure tone from the chest. */
  warm: number;
  /** Air in the voice. */
  air: number;
  /** Long notes tremble: times a second, hundredths of a half tone. */
  rate: number;
  shake: number;
  /** The second singer: how loud, how far beside the first (hundredths of a half tone). */
  twin: number;
  apart: number;
  /** A ring of metal or glass at the start of every note. */
  ring: number;
  /** Hardly anything above so many hertz. */
  top: number;
}

const KINDS: Readonly<Record<Kind, Timbre>> = {
  child: { fall: 1.38, warm: 0.4, air: 0.045, rate: 5.6, shake: 24, twin: 0.34, apart: 7, ring: 0, top: 5200 },
  cat: { fall: 1.27, warm: 0.32, air: 0.05, rate: 6.1, shake: 30, twin: 0.28, apart: 9, ring: 0, top: 5600 },
  dog: { fall: 1.28, warm: 0.45, air: 0.06, rate: 5.2, shake: 18, twin: 0.3, apart: 8, ring: 0, top: 4800 },
  bear: { fall: 1.52, warm: 0.62, air: 0.04, rate: 4.8, shake: 20, twin: 0.42, apart: 6, ring: 0, top: 3900 },
  bird: { fall: 1.85, warm: 0.72, air: 0.1, rate: 6.6, shake: 34, twin: 0.14, apart: 5, ring: 0, top: 5400 },
  sea: { fall: 1.55, warm: 0.56, air: 0.03, rate: 4.2, shake: 38, twin: 0.52, apart: 14, ring: 0, top: 4300 },
  bug: { fall: 1.2, warm: 0.3, air: 0.03, rate: 7.5, shake: 18, twin: 0.4, apart: 11, ring: 0, top: 5600 },
  frog: { fall: 1.3, warm: 0.5, air: 0.05, rate: 5, shake: 14, twin: 0.36, apart: -1200, ring: 0, top: 4400 },
  machine: { fall: 1.25, warm: 0.46, air: 0.02, rate: 5, shake: 5, twin: 0.3, apart: 1200, ring: 0.05, top: 4800 },
  bell: { fall: 1.5, warm: 0.55, air: 0.02, rate: 5.2, shake: 13, twin: 0.18, apart: 1200, ring: 0.2, top: 7000 },
  wood: { fall: 1.56, warm: 0.6, air: 0.05, rate: 4.8, shake: 15, twin: 0.4, apart: 7, ring: 0, top: 3700 },
  sweet: { fall: 1.36, warm: 0.5, air: 0.05, rate: 5.8, shake: 26, twin: 0.4, apart: 6, ring: 0.04, top: 5200 },
};

/** One sung note: seconds from the start of the song (the consonant of the first one is a moment before it). */
export interface Sung {
  at: number;
  len: number;
  midi: number;
  vel: number;
  /** 5.0: its own syllable. */
  word?: string;
  /** 5.0: the pitch glides there until its end. */
  to?: number;
}

/** The three resonances of each letter (Hz), how loud it is, and how far the mouth opens. */
const LETTERS: Readonly<Record<string, readonly [number, number, number, number, number]>> = {
  m: [250, 1100, 2400, 0.3, 0],
  n: [280, 1500, 2500, 0.3, 0.12],
  w: [300, 700, 2200, 0.5, 0.15],
  l: [360, 1300, 2700, 0.45, 0.35],
  a: [820, 1250, 2750, 1, 1],
  e: [480, 1900, 2650, 0.9, 0.62],
  i: [310, 2350, 3100, 0.8, 0.36],
  o: [480, 860, 2600, 0.9, 0.7],
  u: [330, 760, 2300, 0.75, 0.38],
  h: [560, 1400, 2600, 0.12, 0.45], // 5.0: mostly air
  y: [300, 2200, 3000, 0.6, 0.3],
};
/** 5.0: how broad the lips are for a letter: -1 round and pushed forward, 1 broad. (The « a » is as open as it is broad.) */
const BROAD: Readonly<Record<string, number>> = { m: 0, n: 0.2, w: -0.9, l: 0.2, a: 0.1, e: 0.55, i: 0.9, o: -0.6, u: -0.9, h: 0.15, y: 0.8 };
/** Width (Hz) and strength of the resonances. */
const WIDTH = [120, 160, 230, 320].map((b) => b * 1.665);
const STRENGTH = [1, 0.6, 0.26, 0.1];
/** The fourth resonance is the same for every letter: the size of the head. */
const FOURTH = 3500;
/** A consonant comes a little before the beat, so that the vowel is on it. */
const EARLY = 0.04;
const RISE = 0.014;

/** 5.0: the family of a toy (who is not here is a child). */
const FAMILY: Readonly<Record<string, Kind>> = Object.fromEntries(
  (
    [
      ['cat', 'catface'],
      ['dog', 'fox dogface soccer'],
      ['bear', 'panda koala teddy snowman santa lion sock'],
      ['bird', 'owl penguin'],
      ['sea', 'whale fish dolphin octopus crab turtle shell ghost'],
      ['bug', 'bee ladybug'],
      ['frog', 'frog'],
      ['machine', 'rocket car ufo train plane bus camera tractor ship robot'],
      ['bell', 'crown trophy bell gem unicorn teapot'],
      ['wood', 'house castle tree cactus palm sailboat mushroom pumpkin'],
      ['sweet', 'donut burger icecream cupcake cake gift mug watermelon'],
    ] as const
  ).flatMap(([kind, keys]) => keys.split(' ').map((k): [string, Kind] => [k, kind])),
);

/** Word, size, buzz and scoop of every toy, by the key of its picture. */
const FOR_TOY: Readonly<Record<string, readonly [string, number, number?, number?]>> = {
  heart: ['la', 1.2], fox: ['la', 1.26], watermelon: ['lo', 1.15], bee: ['ni', 1.42, 0.45], whale: ['ou', 0.76, 0, 1.6], rocket: ['wi', 1.2],
  crown: ['la', 1.08], catface: ['miau', 1.42, 0, 1.2], strawberry: ['li', 1.4], tulip: ['lu', 1.34], fish: ['lo', 1.3], car: ['wa', 1.05],
  trophy: ['la', 0.95], panda: ['mo', 0.92], donut: ['lo', 1.1], mushroom: ['lu', 1.3], turtle: ['mo', 0.86], ufo: ['wi', 1.46, 0.2],
  snowman: ['lo', 1], frog: ['wa', 1.1, 0.35, 1.2], cherries: ['li', 1.4], ladybug: ['ni', 1.46], crab: ['na', 1.24], house: ['la', 0.94],
  gift: ['la', 1.2], koala: ['mo', 1.1], burger: ['mio', 0.95], cactus: ['la', 1.1], octopus: ['lu', 1.1], train: ['ou', 0.9],
  teddy: ['mo', 1], rabbit: ['ni', 1.35], icecream: ['mia', 1.3], sunflower: ['la', 1.15], penguin: ['wa', 1.3], plane: ['wi', 1],
  bell: ['lo', 1.24], dogface: ['wa', 1.04, 0, 1.2], cupcake: ['li', 1.34], rose: ['la', 1.3], sailboat: ['lo', 1.05], bus: ['wa', 0.86],
  santa: ['wo', 0.82], unicorn: ['li', 1.44], avocado: ['lao', 1.1], palm: ['la', 1], dolphin: ['ie', 1.4, 0, 2], camera: ['ni', 1.2],
  tree: ['lo', 0.95], lion: ['wa', 0.82], leaf: ['lu', 1.26], shell: ['ou', 1.15], tractor: ['wo', 0.84], cake: ['la', 1.2],
  owl: ['ou', 1.02, 0, 1.2], pineapple: ['la', 1.25], clover: ['li', 1.3], ship: ['ou', 0.8], castle: ['la', 0.9], gem: ['li', 1.46],
  apple: ['la', 1.22], robot: ['ni', 1.08, 0.2], mug: ['lo', 1.02], ghost: ['ou', 1.24, 0, 1.8], teapot: ['lu', 1.12], soccer: ['wa', 1.16], sock: ['mo', 1.06], pumpkin: ['lo', 0.88],
};

export function throatOf(key: string): Throat {
  const [word, size, buzz, scoop] = FOR_TOY[key] ?? ['la', 1.2];
  return { word, size, buzz: buzz ?? 0, scoop: scoop ?? 0.6, kind: FAMILY[key] ?? 'child' };
}

/** The octave in which this throat sings: small toys high, big ones low. */
export function register(midis: readonly number[], size: number): number {
  const mean = midis.reduce((s, m) => s + m, 0) / Math.max(1, midis.length);
  const aim = size >= 1.3 ? 74 : size >= 0.9 ? 65 : 54;
  return Math.round((aim - mean) / 12) * 12;
}

/** When each letter of the word is reached, in seconds from the start of a note that lasts `len`. */
export function letters(word: string, len: number): number[] {
  const at = [0];
  for (let i = 0; i < word.length - 1; i++) at.push(('mnlwhy'.indexOf(word[i]) >= 0 ? 0.05 * (i + 1) : 0.05 * i + 0.09 * (i + 1)) + 0.035);
  const last = at[at.length - 1];
  const fit = last > len * 0.7 ? (len * 0.7) / last : 1;
  return at.map((x) => x * fit);
}

/** A very short note has no time for a consonant: only the vowel moves on. */
const wordOf = (throat: Throat, n: Sung): string => n.word ?? (n.len < 0.14 ? throat.word[throat.word.length - 1] : throat.word);

/** The notes as they are sung: a consonant starts a little early, and there is a breath before the next note. */
export function phrase(throat: Throat, notes: readonly Sung[]): Sung[] {
  const early = 'mnlw'.indexOf(throat.word[0]) >= 0 ? EARLY : 0;
  return notes.map((n, i) => {
    const at = n.at - early;
    const next = i + 1 < notes.length ? notes[i + 1].at - early - 0.012 : Infinity;
    return { ...n, at, len: Math.max(0.05, Math.min(n.at + n.len * 0.94, next) - at) };
  });
}

/** How far the mouth is open at `t`, 0 to 1. `sung`: from `phrase`, in the order of time. */
export function mouthAt(throat: Throat, sung: readonly Sung[], t: number): number {
  return lipsAt(throat, sung, t)[0];
}

/** 5.0: how far the mouth is open (0 to 1) and how broad the lips are (-1 round to 1 broad) at `t`. */
export function lipsAt(throat: Throat, sung: readonly Sung[], t: number): [number, number] {
  let lo = 0;
  let hi = sung.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (sung[m].at <= t) lo = m;
    else hi = m - 1;
  }
  const n = sung[lo];
  if (!n || t < n.at || t >= n.at + n.len) return [0, 0];
  const x = t - n.at;
  const word = wordOf(throat, n);
  const at = letters(word, n.len);
  let i = at.length - 1;
  while (i > 0 && at[i] > x) i--;
  const open = (k: number): number => LETTERS[word[k]][4];
  const far = i + 1 < at.length ? (x - at[i]) / (at[i + 1] - at[i]) : 0;
  const o = far ? open(i) + (open(i + 1) - open(i)) * far : open(i);
  const wide = far ? BROAD[word[i]] + (BROAD[word[i + 1]] - BROAD[word[i]]) * far : BROAD[word[i]];
  // It opens and closes in a moment, and gets a little smaller while a long note is held.
  return [o * (0.8 + 0.2 * Math.exp(-x / 0.5)) * Math.min(1, x / 0.05) * Math.min(1, (n.at + n.len - x - n.at) / 0.08) * (0.75 + 0.25 * n.vel), wide];
}

/** How many harmonics the vocal cords make. */
const HARMONICS = 40;

/** 5.0: where a resonance lies: the size of the singer moves it; the lowest one never stays below a high note (the voice would become thin). */
const place = (letter: string, k: number, size: number, hz: number): number => {
  const f = (k === 3 ? FOURTH : LETTERS[letter][k]) * size;
  return k === 0 ? Math.max(f, hz * 1.06) : f;
};

/** 5.0: the loudspeaker of a telephone plays next to nothing below 350 Hz: big singers keep more of their upper tones and less of the chest. */
const fallOf = (v: Timbre, size: number): number => v.fall - 0.42 * Math.max(0, Math.min(1, (1.02 - size) / 0.2));
const chestOf = (v: Timbre, hz: number): number => v.warm * Math.max(0.12, Math.min(1, (hz - 130) / 260));

/**
 * How loud a held letter is to the ear at `f` Hz. It depends on where the harmonics fall between the resonances: the
 * notes of a tune would jump, and a lion would be a third as loud as a bear.
 */
function loudness(letter: string, size: number, f: number, v: Timbre): number {
  let sum = 0;
  for (let h = 1; h <= HARMONICS && h * f < 12000; h++) {
    const q = h * f;
    let a = 0;
    for (let k = 0; k < 4; k++) {
      const at = place(letter, k, size, f);
      const x = (q / at - at / q) * (at / size / WIDTH[k]);
      a += STRENGTH[k] / Math.sqrt(1 + x * x);
    }
    // The ear hears the high ones better.
    const u = q / 1500;
    a = (a * Math.pow(h, -fallOf(v, size)) * Math.sqrt(1 + v.twin * v.twin) + (h === 1 ? chestOf(v, f) : 0)) * (1 + (0.58 * u) / Math.sqrt(1 + u * u));
    a /= Math.sqrt(1 + (q / v.top) ** 4);
    sum += (a * a) / 2;
  }
  return Math.sqrt(sum) * LETTERS[letter][3];
}

/** The sound of the vocal cords: many harmonics, not all in step. */
function cords(ctx: BaseAudioContext, fall: number): PeriodicWave {
  const re = new Float32Array(HARMONICS + 1);
  const im = new Float32Array(HARMONICS + 1);
  for (let h = 1; h <= HARMONICS; h++) {
    const a = Math.pow(h, -fall);
    re[h] = a * Math.sin(h * h * 0.13);
    im[h] = a * Math.cos(h * h * 0.13);
  }
  return ctx.createPeriodicWave(re, im, { disableNormalization: true });
}

/** 5.0: what a toy says without a song. */
export type Mood = 'laugh' | 'yawn' | 'hello' | 'wow' | 'ouch';

/** 5.0: the middle of the voice of this throat. */
const middle = (size: number): number => (size >= 1.3 ? 76 : size >= 1.15 ? 72 : size >= 0.9 ? 66 : 57);

/** 5.0: a laugh (ha, ha, ha, as fast as the body shakes: toy-moves.ts), a yawn, a greeting, a wow, an ouch: the notes of it. `turn`: any number, so that it is never twice the same. */
export function utter(mood: Mood, throat: Throat, turn = 0): Sung[] {
  const b = middle(throat.size);
  const k = Math.abs(Math.round(turn)) % 4;
  if (mood === 'laugh') {
    const line = [[7, 9, 7, 4, 2], [5, 8, 6, 5, 3], [9, 7, 9, 6, 4], [4, 7, 9, 7, 5]][k];
    const word = throat.kind === 'bird' ? 'hu' : throat.kind === 'bear' || throat.kind === 'wood' ? 'ho' : throat.size > 1.3 ? 'hi' : 'ha';
    return line.map((up, i) => ({ at: 0.035 + i * 0.244, len: 0.15 - 0.008 * i, midi: b + up, to: b + up - 2.5, vel: 0.95 * Math.exp(-0.26 * i), word }));
  }
  if (mood === 'yawn') {
    return [
      { at: 0, len: 0.55, midi: b - 1, to: b + 6, vel: 0.35, word: 'ha' },
      { at: 0.55, len: 1.15, midi: b + 6, to: b - 7, vel: 0.5, word: 'ao' },
    ];
  }
  if (mood === 'hello') {
    const [x, y] = [[0, 5], [0, 7], [4, 7], [2, 7]][k];
    return [
      { at: 0, len: 0.15, midi: b + x, vel: 0.8, word: throat.word.length > 1 ? undefined : 'la' },
      { at: 0.17, len: 0.34, midi: b + y, to: b + y - 0.6, vel: 0.95 },
    ];
  }
  if (mood === 'wow') return [{ at: 0, len: 0.62, midi: b + 1, to: b + 9, vel: 0.95, word: 'wao' }];
  return [{ at: 0, len: 0.26, midi: b + 10, to: b + 2, vel: 0.95, word: 'au' }];
}

/**
 * Sings these notes (from `phrase`) into `out`, from the time `t0` of the audio clock on. Everything is written ahead.
 * Returns what makes it stop at once.
 */
export function sing(ctx: BaseAudioContext, out: AudioNode, throat: Throat, sung: readonly Sung[], t0: number, loud: number): (now: number) => void {
  const v = KINDS[throat.kind ?? 'child'];
  const gain = (x: number): GainNode => {
    const g = ctx.createGain();
    g.gain.value = x;
    return g;
  };
  const end = t0 + sung[sung.length - 1].at + sung[sung.length - 1].len + 0.05;
  const wave = cords(ctx, fallOf(v, throat.size));
  // Two singers and the chest go through the same notes.
  const tone = ctx.createOscillator();
  tone.setPeriodicWave(wave);
  const twin = ctx.createOscillator();
  twin.setPeriodicWave(wave);
  const chest = ctx.createOscillator();
  const both = gain(1);
  const beside = gain(v.twin);
  const under = gain(v.warm);
  tone.connect(both);
  twin.connect(beside);
  beside.connect(both);
  chest.connect(under);
  const singers: [OscillatorNode, number][] = [[tone, 0], [twin, v.apart], [chest, 0]];
  // The trembling of long notes.
  const shake = ctx.createOscillator();
  shake.frequency.value = v.rate;
  const depth = gain(0);
  shake.connect(depth);
  for (const [o] of singers) depth.connect(o.detune);
  // The mouth: the resonances side by side, and a breath of air through the same ones.
  const mouth = gain(0);
  under.connect(mouth);
  const air = ctx.createBufferSource();
  const noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.7), ctx.sampleRate);
  const d = noise.getChannelData(0);
  let seed = 11;
  for (let i = 0; i < d.length; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    d[i] = seed / 0x3fffffff - 1;
  }
  air.buffer = noise;
  air.loop = true;
  const breath = gain(v.air);
  air.connect(breath);
  const rooms = STRENGTH.map((x) => {
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    const g = gain(x);
    both.connect(f);
    breath.connect(f);
    f.connect(g);
    g.connect(mouth);
    return f;
  });
  // The lips open and close for every note.
  const lips = gain(0);
  const b = throat.buzz ?? 0;
  const wings = gain(1 - b / 2);
  const buzz = b ? ctx.createOscillator() : null;
  if (buzz) {
    buzz.type = 'square';
    buzz.frequency.value = 27;
    const g = gain(b / 2);
    buzz.connect(g);
    g.connect(wings.gain);
  }
  const vol = gain(loud);
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = v.top;
  soft.Q.value = 0.5;
  mouth.connect(wings);
  wings.connect(lips);
  lips.connect(soft);
  soft.connect(vol);
  vol.connect(out);
  // Metal and glass ring with it.
  const rings: [OscillatorNode, GainNode, number][] = [];
  if (v.ring) {
    for (const [times, x] of [[2.76, 1], [5.4, 0.45]] as const) {
      const o = ctx.createOscillator();
      const g = gain(0);
      o.connect(g);
      g.connect(vol);
      rings.push([o, g, x * v.ring]);
      singers.push([o, 1200 * Math.log2(times)]);
    }
  }

  let turn = 5;
  for (const n of sung) {
    const t = t0 + n.at;
    const word = wordOf(throat, n);
    const held = word[word.length - 1];
    const at = letters(word, n.len);
    const hz = 440 * Math.pow(2, (n.midi - 69) / 12);
    const vel = n.vel * Math.pow(0.48 / loudness(held, throat.size, hz, v), 0.85);
    turn = (turn * 73 + 29) % 101;
    const off = (turn / 101 - 0.5) * 9; // nobody hits every note in the same way
    for (const [o, beside_] of singers) {
      o.frequency.setValueAtTime(hz, t);
      if (n.to !== undefined) o.frequency.exponentialRampToValueAtTime(440 * Math.pow(2, (n.to - 69) / 12), t + n.len);
      o.detune.setValueAtTime(beside_ + off - 100 * (n.to === undefined ? (throat.scoop ?? 0.6) : 0), t);
      o.detune.setTargetAtTime(beside_ + off * 0.3, t, 0.04);
    }
    under.gain.setValueAtTime(chestOf(v, hz), t);
    depth.gain.setValueAtTime(0, t);
    if (n.len > 0.3 && n.to === undefined) {
      depth.gain.setValueAtTime(0, t + 0.16);
      depth.gain.linearRampToValueAtTime(v.shake * Math.min(1, (n.len - 0.16) / 0.2), Math.min(t + 0.4, t + n.len));
    }
    // An « h » is air before the voice.
    breath.gain.setValueAtTime(v.air * (word[0] === 'h' ? 14 : 1), t);
    if (word[0] === 'h') breath.gain.setTargetAtTime(v.air * 1.6, t + 0.03, 0.02);
    for (const [, g, x] of rings) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(x * n.vel, t + 0.004);
      g.gain.setTargetAtTime(0, t + 0.01, 0.16);
    }
    for (let i = 0; i < at.length; i++) {
      const l = LETTERS[word[i]];
      rooms.forEach((f, k) => {
        const to = place(word[i], k, throat.size, hz);
        const q = to / throat.size / WIDTH[k];
        if (i) {
          f.frequency.linearRampToValueAtTime(to, t + at[i]);
          f.Q.linearRampToValueAtTime(q, t + at[i]);
        } else {
          f.frequency.setValueAtTime(to, t);
          f.Q.setValueAtTime(q, t);
        }
      });
      if (i) mouth.gain.linearRampToValueAtTime(l[3] * vel, t + at[i]);
      else mouth.gain.setValueAtTime(l[3] * vel, t);
    }
    mouth.gain.setTargetAtTime(LETTERS[held][3] * vel * 0.72, t + at[at.length - 1], 0.5);
    const close = Math.min(0.09, n.len * 0.3);
    lips.gain.setValueAtTime(0, t);
    lips.gain.linearRampToValueAtTime(1, t + RISE);
    lips.gain.setValueAtTime(1, t + n.len - close);
    lips.gain.linearRampToValueAtTime(0, t + n.len);
  }
  const all: AudioScheduledSourceNode[] = [...singers.map(([o]) => o), shake, air];
  if (buzz) all.push(buzz);
  for (const x of all) {
    x.start(Math.max(ctx.currentTime, t0 + sung[0].at));
    x.stop(end);
  }
  return (now) => {
    vol.gain.setTargetAtTime(0, now, 0.03);
    for (const x of all) x.stop(Math.max(now, t0) + 0.2);
  };
}
