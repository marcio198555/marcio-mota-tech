// Made by the kitchen of the music (pieces.py): do not edit here. The pieces of the worlds, assets/sound/music/w-<id>.mp3.

import type { Instrument } from './bank';

export interface Piece {
  bpm: number;
  /** Beats in a bar. */
  beats: number;
  /** The smallest steps come in pairs of so many beats (0.5: two sixteenths, 1: two eighths) ... */
  pair: number;
  /** ... and the second one stands here: 0.5 straight, 0.667 triplets. */
  swing: number;
  /** Tonic of the major scale it is written in, and the note it comes home to (half tones above C). */
  key: number;
  home: number;
  /** What the arrows are played on. */
  voice: Instrument;
  /** How much the beat pushes the soft parts out of its way. */
  pump: number;
  /** The loops: second of the first bar in the file, number of bars. */
  bed: readonly [number, number];
  beat: readonly [number, number];
  lift: readonly [number, number];
  lead: readonly [number, number];
  /** Played once: where, and how many seconds. */
  win: readonly [number, number];
  rise: readonly [number, number];
  /** Every bar of the harmony: one or more chords, as half tones above C. */
  chords: readonly (readonly (readonly number[])[])[];
}

export const PIECES: Readonly<Record<string, Piece>> = {
  meadow: { bpm: 104, beats: 4, pair: 0.5, swing: 0.55, key: 7, home: 7, voice: 'kalimba', pump: 0.12, bed: [0.550000, 8], beat: [19.561519, 8], lift: [38.573039, 8], lead: [57.584558, 16], win: [94.907619, 5.208], rise: [100.165306, 3.708],
    chords: [[[7, 11, 2]], [[2, 6, 9]], [[4, 7, 11, 2]], [[0, 4, 7, 2]], [[7, 11, 2]], [[0, 4, 7, 2]], [[4, 7, 11, 2]], [[2, 7, 9], [2, 6, 9]]] },
  lagoon: { bpm: 100, beats: 4, pair: 0.5, swing: 0.5, key: 5, home: 5, voice: 'marimba', pump: 0.35, bed: [0.550000, 8], beat: [20.299977, 8], lift: [40.049955, 8], lead: [59.799932, 16], win: [98.599909, 5.300], rise: [103.949909, 3.800],
    chords: [[[5, 9, 0, 4, 7]], [[2, 5, 9, 0, 4]], [[10, 2, 5, 9, 0]], [[0, 5, 7, 10, 2]], [[5, 9, 0, 4, 7]], [[9, 0, 4, 7]], [[10, 2, 5, 9, 0]], [[0, 5, 7, 10, 2]]] },
  desert: { bpm: 106, beats: 4, pair: 0.5, swing: 0.54, key: 2, home: 9, voice: 'guitar', pump: 0.15, bed: [0.550000, 8], beat: [19.213175, 8], lift: [37.876349, 8], lead: [56.539524, 16], win: [93.165918, 5.164], rise: [98.380068, 3.664],
    chords: [[[9, 1, 4]], [[9, 2, 4, 7]], [[7, 11, 2, 9]], [[2, 6, 9]], [[9, 1, 4]], [[9, 2, 4, 7]], [[7, 11, 2, 9], [2, 6, 9]], [[4, 9, 11]]] },
  forest: { bpm: 92, beats: 4, pair: 0.5, swing: 0.6, key: 10, home: 10, voice: 'vpizz', pump: 0.1, bed: [0.550000, 8], beat: [21.969546, 8], lift: [43.389093, 8], lead: [64.808639, 16], win: [106.947755, 5.509], rise: [112.506440, 4.009],
    chords: [[[10, 2, 5, 0]], [[7, 10, 2, 5]], [[0, 3, 7, 10]], [[5, 10, 0, 3]], [[10, 2, 5, 0]], [[7, 10, 2, 5]], [[3, 7, 10, 2]], [[5, 10, 0, 3]]] },
  glacier: { bpm: 88, beats: 4, pair: 0.5, swing: 0.5, key: 4, home: 4, voice: 'glass', pump: 0.3, bed: [0.550000, 8], beat: [22.918163, 8], lift: [45.286327, 8], lead: [67.654490, 16], win: [111.690839, 5.627], rise: [117.368118, 4.127],
    chords: [[[4, 8, 11, 6]], [[1, 4, 8, 11]], [[9, 1, 4, 8, 11]], [[11, 4, 6]], [[4, 8, 11, 6]], [[8, 11, 3, 6]], [[9, 1, 4, 8, 11]], [[11, 4, 6]]] },
  volcano: { bpm: 102, beats: 4, pair: 0.5, swing: 0.5, key: 0, home: 0, voice: 'marimba', pump: 0.2, bed: [0.550000, 8], beat: [19.923515, 8], lift: [39.297029, 8], lead: [58.670544, 16], win: [96.717574, 5.253], rise: [102.020522, 3.753],
    chords: [[[9, 0, 4, 7]], [[5, 9, 0, 7]], [[0, 4, 7]], [[7, 0, 2]], [[9, 0, 4, 7]], [[5, 9, 0, 7]], [[0, 4, 7]], [[5, 9, 0, 7], [7, 11, 2]]] },
};
