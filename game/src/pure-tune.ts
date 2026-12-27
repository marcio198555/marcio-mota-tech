// 4.0, plain look: what the arrows play there. Our own calm tune on five notes (A C D E G): whatever music plays
// under it in A minor, every note fits.

import type { Tune } from './tunes';

export const PURE_TUNE: Tune = {
  id: 'pure', composer: 'Fletch', year: 2026, key: 'Am', up: 12, unit: 1, meter: [4], tempo: 76,
  parts: {
    a: '"Am"A2cd|"F"e2c2|$"C"G2ce|"G"d4|$',
    b: '"Am"e2ag|"F"e2dc|$"C"d2cA|"Em"G4|$',
    c: '"F"A2cd|"G"e2dc|$"Am"A2G2|"Am"A4|$',
  },
  forms: ['a', 'ac', 'abc', 'abcabc'], full: 'abc', close: ['c', 6, 60],
  band: ['piano', 'harp', 'harp'],
};
