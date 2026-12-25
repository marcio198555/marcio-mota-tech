// The music of the 3.0 trailer: Ode to Joy (Beethoven, 1824), played by the arrows and the band of the game, sung by its clay toys.
// Used twice: for the sound (music.ts) and for the mouths of the singing toys (the film).
import { phrase, register, throatOf } from '../../game/src/clayvoice';
import type { Sung, Throat } from '../../game/src/clayvoice';
import { bassOf, middleOf, read, tune, under } from '../../game/src/tunes';
import type { Note } from '../../game/src/tunes';

export const BPM = 138;
export const B = 60 / BPM;
/** Beats: question (heart), answer (fox), worlds, choir, last line with the logo. */
export const PART = { a: 0, b: 16, worlds: 32, choir: 48, coda: 64, end: 72 };
export const JOY: readonly Note[] = read(tune('joy'), 'abcb').notes;
/** When the finger touches an arrow (beats): the heart has 14 arrows, the fox 24, the name on the card is finished with the last 8. */
export const TAPS = {
  heart: [0, 1, 2, 3, 4, 5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10],
  fox: [...Array.from({ length: 8 }, (_, i) => 16 + i / 2), ...Array.from({ length: 16 }, (_, i) => 20 + i / 4)],
  card: [56, 56.5, 57, 57.5, 58, 58.25, 58.5, 58.75],
};
/** The last line once more. */
export const LAST: readonly Note[] = JOY.filter((n) => n.at >= 56 - 1e-6).map((n) => ({ ...n, at: n.at + 8 }));
export const ALL: readonly Note[] = [...JOY, ...LAST];
export const at = (from: number, to: number): Note[] => ALL.filter((n) => n.at >= from - 1e-6 && n.at < to - 1e-6);

export interface Singer {
  key: string;
  throat: Throat;
  /** Seconds of the film. */
  sung: Sung[];
  loud: number;
  pan: number;
}

/** A small, always equal disorder: nobody sings exactly together. */
const loose = (k: number, i: number): number => (((Math.sin(k * 12.9898 + i * 78.233) * 43758.5453) % 1) + 1) % 1;

function singer(key: string, notes: { at: number; len: number; midi: number; vel: number }[], loud: number, pan: number, k: number): Singer {
  const throat = throatOf(key);
  const list = notes.map((n, i) => ({ ...n, at: n.at + (loose(k, i) - 0.4) * 0.018 }));
  return { key, throat, sung: phrase(throat, list), loud, pan };
}

const tuneFor = (key: string, notes: readonly Note[], low = 0): { at: number; len: number; midi: number; vel: number }[] => {
  const up = register(notes.map((n) => n.midi), throatOf(key).size) + low;
  return notes.map((n) => ({ at: n.at * B, len: n.len * B, midi: n.midi + up, vel: n.pos < 0.01 ? 1 : 0.9 }));
};
/** The voice a third below the tune. */
const second = (key: string, notes: readonly Note[]): { at: number; len: number; midi: number; vel: number }[] => tuneFor(key, notes.map((n) => ({ ...n, midi: under(n) })));
/** The lowest voice: the roots, two to a bar. */
const low = (from: number, to: number, long = 1.6): { at: number; len: number; midi: number; vel: number }[] => {
  const out = [];
  for (let b = from; b < to - 1e-6; b += 2) {
    const n = [...ALL].reverse().find((x) => x.at <= b + 1e-6) as Note;
    if (n.chord) out.push({ at: b * B, len: long * B, midi: bassOf(n.chord), vel: b % 4 ? 0.88 : 1 });
  }
  return out;
};

/** Everybody who sings, and what. */
export function singers(): Singer[] {
  const out: Singer[] = [];
  let k = 0;
  const add = (key: string, notes: { at: number; len: number; midi: number; vel: number }[], loud: number, pan: number) => out.push(singer(key, notes, loud, pan, ++k));
  // The heart asks: its last note is the last one of the first line.
  const ask = at(14, 16);
  add('heart', tuneFor('heart', ask), 0.62, 0);
  // The fox answers: it ends the tune.
  add('fox', tuneFor('fox', at(28, 32)), 0.66, 0);
  // The worlds: short calls after the beat, a chord of three.
  const calls = (which: number) => {
    const list = [];
    for (let b = PART.worlds; b < PART.choir; b++) {
      const n = [...ALL].reverse().find((x) => x.at <= b + 1e-6) as Note;
      if (n.chord && b % 2 === 1) list.push({ at: b * B, len: 0.42 * B, midi: middleOf(n.chord)[which] + 12, vel: 0.9 });
    }
    return list;
  };
  add('frog', calls(0), 0.16, -0.5);
  add('teddy', calls(1), 0.15, 0.45);
  add('rabbit', calls(2), 0.13, 0.1);
  // The choir: the tune in three octaves, the voice below it, the roots.
  const song = at(PART.choir, PART.end);
  add('unicorn', tuneFor('unicorn', song), 0.2, 0.3);
  add('catface', tuneFor('catface', song), 0.15, -0.35);
  add('heart', tuneFor('heart', song), 0.26, -0.1);
  add('fox', tuneFor('fox', song), 0.27, 0.05);
  add('penguin', tuneFor('penguin', song), 0.17, 0.5);
  add('bee', second('bee', song), 0.12, 0.6);
  add('panda', second('panda', song), 0.24, -0.45);
  add('frog', second('frog', song), 0.16, 0.42);
  add('lion', [...low(PART.choir, 62), ...low(PART.coda, 70), { at: 70 * B, len: 1.9 * B, midi: 50, vel: 1 }], 0.25, -0.25);
  add('whale', [...low(PART.choir, 62, 1.8), ...low(PART.coda, 70, 1.8), { at: 70 * B, len: 1.9 * B, midi: 45, vel: 1 }], 0.22, 0.25);
  return out;
}
