// 4.0, plain look: what the arrows play there. Our own bright tune on five notes (C D E G A): whatever music plays
// under it in C major, every note fits.

import type { Tune } from './tunes';

export const PURE_TUNE: Tune = {
  id: 'pure', composer: 'Fletch', year: 2026, key: 'C', up: 12, unit: 1, meter: [4], tempo: 88,
  parts: {
    a: '"C"E2GA|"F"c2A2|$"Am"G2EG|"G"D4|$',
    b: '"C"c2ed|"F"c2AG|$"Am"A2GE|"G"D4|$',
    c: '"F"A2cd|"G"e2dc|$"C"G2E2|"C"C4|$',
  },
  forms: ['a', 'ac', 'abc', 'abcabc'], full: 'abc', close: ['c', 6, 70],
  band: ['piano', 'harp', 'harp'],
};
