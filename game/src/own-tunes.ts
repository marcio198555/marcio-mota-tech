// Made by the kitchen of the music (tunes.py): do not edit here. The tunes of the worlds, our own (Fletch, 2026): what the band of a
// world plays (assets/sound/music/w-<id>.mp3), in the notation of tunes.ts, so that the arrows can play it, too.

import type { Tune } from './tunes';

export const OWN_TUNES: readonly Tune[] = [
  {
    id: 'w-meadow', composer: 'Fletch', year: 2026, key: 'G', up: 0, unit: 1, meter: [4], tempo: 104,
    parts: {
      x: '"G"d/2g/2a/2d\'b3/2|"D"a/2b/2ag/2e/2d|$',
      y: '"Em"e/2g/2a/2bg3/2|"C"a/2b/2gez|$',
      b: '"G"d/2g/2a/2d\'b3/2|"C"e\'/2d\'/2b/2ga/2g|$"Em"b/2a/2g/2bd\'3/2|"D5"a5/2"D"z/2d\'/2e\'/2|$',
      c: '"G"g\'3/4g\'/4e\'/2d\'/2z/2b/2d\'|"D"e\'/2d\'b/2a2|$"Em"g\'3/4g\'/4e\'/2d\'/2z/2b/2g|"C"a/2bg/2ez|$',
      d: '"G"d/2g/2a/2d\'b3/2|"C"e\'d\'/2b/2a/2g/2e|$"Em"g/2a/2b/2d\'b/2g|"D5"ag/2a3/2"D"z|$',
      z: '"G"g4|',
    },
    forms: ['xz', 'xyz', 'xybz', 'xybcdz', 'xybcdxybcdz'], full: 'xybcdz', close: ['yz', 4, 104],
    band: ['kalimba', 'pizz', 'harp'],
  },
  {
    id: 'w-lagoon', composer: 'Fletch', year: 2026, key: 'F', up: 0, unit: 1, meter: [4], tempo: 100,
    parts: {
      x: '"F"a3/4c\'3/4a/2g3/4f3/4a/2|"Dm"f3/4g3/4az/2d/2f/2|$',
      y: '"Bb"d\'3/4c\'3/4a/2g3/4a3/4f/2|"C5"g3/2a/2gz|$',
      b: '"F"a3/4c\'3/4a/2g3/4f3/4a/2|"Am"c\'3/4d\'3/4c\'/2ag|$"Bb"d\'3/4f\'3/4d\'/2c\'3/4a3/4c\'/2|"C5"c\'3/2g/2a/2g/2z|$',
      c: '"F"c\'/2c\'/2z/2c\'/2d\'/2c\'/2a|"Dm"f/2a/2z/2c\'/2d\'c\'|$"Bb"d\'/2d\'/2z/2d\'/2f\'/2d\'/2c\'|"C5"g/2a/2c\'d\'z|$',
      d: '"F"a3/4c\'3/4a/2g3/4f3/4a/2|"Am"c\'3/4d\'3/4c\'/2ag|$"Bb"f3/4g3/4a/2c\'3/4d\'3/4f\'/2|"C5"g\'f\'/2d\'/2c\'z|$',
      z: '"F"f\'4|',
    },
    forms: ['xz', 'xyz', 'xybz', 'xybcdz', 'xybcdxybcdz'], full: 'xybcdz', close: ['yz', 4, 104],
    band: ['marimba', 'pizz', 'harp'],
  },
  {
    id: 'w-desert', composer: 'Fletch', year: 2026, key: 'D', up: 0, unit: 1, meter: [4], tempo: 106,
    parts: {
      x: '"A"e/2a/2b/2c\'/2b/2ae/2|"A5"f/2a/2b/2az3/2|$',
      y: '"G"e/2g/2a/2b/2d\'/2ba/2|"D"fa/2f/2ez|$',
      b: '"A"e/2a/2b/2c\'/2b/2ae/2|$"A5"e\'/2d\'/2b/2az/2a/2b/2|$"G"d\'/2b/2a/2g/2"D"f/2af/2|"E5"e2ze/2f/2|$',
      c: '"A"c\'/2c\'/2e\'c\'/2b/2a|"A5"b/2d\'/2e\'/2d\'/2ba|$"G"b/2b/2d\'b/2a/2g|"D"a/2b/2a/2f/2dz|$',
      d: '"A"e/2a/2b/2c\'/2e\'c\'|"A5"f\'/2e\'/2d\'/2b/2ab|$"G"d\'/2b/2g/2b/2"D"a/2f/2a|"E5"b3/2a/2bz|$',
      z: '"D"d\'4|',
    },
    forms: ['xz', 'xyz', 'xybz', 'xybcdz', 'xybcdxybcdz'], full: 'xybcdz', close: ['yz', 4, 106],
    band: ['guitar', 'pizz', 'harp'],
  },
  {
    id: 'w-forest', composer: 'Fletch', year: 2026, key: 'Bb', up: 0, unit: 1, meter: [4], tempo: 92,
    parts: {
      x: '"Bb"d/2f/2z/2g/2f/2d/2B|"Gm"d/2f/2z/2b/2gz|$',
      y: '"Cm"c/2d/2z/2g/2f/2d/2c|"F5"fg/2f3/2z|$',
      b: '"Bb"d/2f/2z/2g/2b/2g/2f|"Gm"d\'/2c\'/2b/2gz/2f/2g/2|$"Eb"b/2g/2z/2g/2b/2c\'/2d\'|"F5"c\'3/2b/2c\'/2z3/2|$',
      c: '"Bb"f/4g/4b/2d\'c\'/2b/2g|"Gm"b/2c\'/2b/2gz/2f|$"Cm"g/4b/4c\'/2e\'d\'/2c\'/2b|"F5"c\'/2d\'/2c\'/2bz/2g|$',
      d: '"Bb"d/2f/2z/2g/2b/2g/2f|"Gm"d\'/2c\'/2b/2gz/2b|$"Eb"g/2b/2c\'/2d\'c\'/2b|"F5"c\'b/2g/2fz|$',
      z: '"Bb"b4|',
    },
    forms: ['xz', 'xyz', 'xybz', 'xybcdz', 'xybcdxybcdz'], full: 'xybcdz', close: ['yz', 4, 104],
    band: ['vpizz', 'pizz', 'harp'],
  },
  {
    id: 'w-glacier', composer: 'Fletch', year: 2026, key: 'E', up: 0, unit: 1, meter: [4], tempo: 88,
    parts: {
      x: '"E"B3/4e3/4f/2gf/2e/2|"C#m"c3/2B/2ez|$',
      y: '"A"c3/4e3/4f/2gf/2e/2|"B5"f2ze/2f/2|$',
      b: '"E"g3/4f3/4e/2Bc/2e/2|"G#m"f3/2e/2Bz|$"A"c3/4e3/4c/2BG/2B/2|"B5"f3/2e/2fz|$',
      c: '"E"g/2g/2bg/2f/2e|"C#m"g/2f/2ec/2e3/2|$"A"c/2c/2ef/2g/2e|"B5"f3/2g/2fz|$',
      d: '"E"B3/4e3/4f/2gb|"G#m"f3/4e3/4f/2Bz|$"A"e3/4c3/4B/2ce|"B5"fe/2f3/2z|$',
      z: '"E"e4|',
    },
    forms: ['xz', 'xyz', 'xybz', 'xybcdz', 'xybcdxybcdz'], full: 'xybcdz', close: ['yz', 4, 104],
    band: ['glass', 'pizz', 'harp'],
  },
  {
    id: 'w-volcano', composer: 'Fletch', year: 2026, key: 'C', up: 0, unit: 1, meter: [4], tempo: 102,
    parts: {
      x: '"Am"a3/4c\'3/4a/2g/2e/2g|"F"z/2a/2c\'/2d\'c\'/2a|$',
      y: '"C"g3/4c\'3/4g/2e/2g/2c\'|"G5"d\'3/2c\'/2d\'z|$',
      b: '"Am"a3/4c\'3/4a/2g/2e/2g|"F"z/2a/2c\'/2d\'e\'/2d\'|$"C"e\'3/4d\'3/4c\'/2a/2g/2e|"F"a/2c\'/2d\'"G"d\'z|$',
      c: '"Am"e\'/2e\'/2z/2e\'/2d\'/2c\'/2a|"F"c\'/2c\'/2z/2c\'/2d\'/2c\'/2a|$"C"g/2c\'/2e\'3/2d\'/2c\'|"G5"d\'/2e\'/2d\'z2|$',
      d: '"Am"e\'/2e\'/2z/2e\'/2g\'/2e\'/2d\'|"F"c\'/2d\'/2e\'d\'/2c\'/2a|$"C"g/2a/2c\'/2d\'c\'/2e\'|"F"c\'/2a/2c\'"G"d\'z|$',
      z: '"C"c\'4|',
    },
    forms: ['xz', 'xyz', 'xybz', 'xybcdz', 'xybcdxybcdz'], full: 'xybcdz', close: ['yz', 4, 104],
    band: ['marimba', 'pizz', 'harp'],
  },
];
