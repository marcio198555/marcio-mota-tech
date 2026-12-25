// 3.0: every arrow that leaves a board plays the next note of a tune, so that solving a board plays a song.
// This file holds the tunes and shares their notes out among the arrows. No sound here (see musicbox.ts), no
// screen (see tune-ui.ts), and nothing random: the same board always plays the same notes.
//
// How a tune is written: a small part of ABC notation, so that any ABC reader can play it.
//   C D E F G A B c d e   the notes from middle C up; , one octave lower, ' one octave higher
//   ^ _ =                 sharp, flat, natural, for this note alone (the key signature always holds)
//   2  /2  3/2            length in units (`unit` = beats in one unit); no number: one unit
//   z                     rest
//   |                     bar line: the test checks that the bars add up
//   $                     end of a line, where a singer breathes (5 to 9 notes)
//   "C" "Am" "G7" "E5"    the chord from here on ("E5": root and fifth only)
// A tune is made of parts, and its forms say in which order they are played, from the shortest to the longest.
// Every form starts with the first note of the tune and ends on the tonic, so a board of 14 arrows can play the
// first verse of a song and a board of 50 the whole of it.
//
// One note for every arrow would be no song when somebody looks for the next arrow for two seconds. So each arrow
// plays a BITE: one to four notes in their true rhythm, the last of them less than 0.85 s after the touch. All the
// bites of a board together are the tune, once, and a bite never runs over the end of a line.
//
// Only music that is free for everybody: traditional, or printed before 1929 by someone who died more than 70 years
// ago. Notes and chords were written down here from memory, in plain settings of our own: no edition was copied.
// The source of each tune stands above it, with more in /home/claude/design/music/TUNES.md.

import type { Instrument } from './bank';

export interface Tune {
  /** Its title is the text `tune.<id>`. */
  id: string;
  composer: string;
  /** Year it was printed (or first heard, when that is what people know). */
  year: number;
  /** Key as written: major, or minor with an m. */
  key: string;
  /** Semitones added when it is played: the music box sounds best around the second C of a piano's right hand. */
  up: number;
  /** Beats in one unit of the notation. */
  unit: number;
  /** Beats in a bar; two numbers when bars of two lengths take turns. */
  meter: readonly number[];
  /** Beats per minute. */
  tempo: number;
  parts: Readonly<Record<string, string>>;
  /** Orders of the parts, from the shortest to the longest. */
  forms: readonly string[];
  /** The form that is the whole tune; longer ones play parts of it again. */
  full: string;
  /** The closing phrase: the form it ends, how many beats before the last note it starts, and its own tempo. */
  close: readonly [string, number, number];
  /** Who plays: the arrows, the bass, the second voice (see bank.ts; soft strings play the chords). */
  band: readonly [Instrument, Instrument, Instrument];
}

export const TUNES: readonly Tune[] = [
  // "Ah ! vous dirai-je, maman", French tune printed in Paris in 1761; the English words came in 1806.
  {
    id: 'twinkle', composer: 'Traditional (France)', year: 1761, key: 'C', up: 12, unit: 1, meter: [4], tempo: 116,
    parts: {
      a: '"C"CCGG|"F"AA"C"G2|$"F"FF"C"EE|"G7"DD"C"C2|$',
      b: '"C"GG"F"FF|"C"EE"G"D2|$"C"GG"F"FF|"C"EE"G"D2|$',
    },
    forms: ['a', 'aba', 'ababa', 'abaaba'], full: 'aba', close: ['a', 6, 150],
    band: ['box', 'harp', 'box'],
  },
  // Ludwig van Beethoven (1770-1827), Symphony No. 9, last movement, 1824.
  {
    id: 'joy', composer: 'Ludwig van Beethoven', year: 1824, key: 'D', up: 12, unit: 1, meter: [4], tempo: 120,
    parts: {
      a: '"D"FFGA|"A7"AGFE|$"D"DDEF|F3/2"A7"E/2E2|$',
      b: '"D"FFGA|"A7"AGFE|$"D"DDEF|"A7"E3/2D/2"D"D2|$',
      c: '"A7"EE"D"FD|"A7"EF/2G/2"D"FD|$"A7"EF/2G/2"F#7"FE|"Bm"D"E7"E"A7"A,2|$',
    },
    forms: ['b', 'ab', 'abcb', 'abcbcb'], full: 'abcb', close: ['b', 6, 150],
    band: ['harp', 'pizz', 'flute'],
  },
  // Ludwig van Beethoven (1770-1827), Bagatelle in A minor WoO 59, written in 1810, printed in 1867.
  // The middle part goes back to the beginning by a shorter way than on the piano.
  {
    id: 'elise', composer: 'Ludwig van Beethoven', year: 1867, key: 'Am', up: 7, unit: 0.5, meter: [3], tempo: 138,
    parts: {
      a: 'e^d|e^deB=dc|"Am"A2$zCEA|"E"B2zE^GB|"Am"c2$zEe^d|e^deB=dc|"Am"A2$zCEA|"E"B2zEcB|',
      b: '"Am"A2$zBcd|"C"e3Gfe|$"G"d3Fed|"Am"c3Edc|"E"B2$zE',
      r: '"Am"A2z2$',
      z: '"Am"A4',
      p: 'e^d|e^de', // levels 1 and 2
      q: '"E"B=dc"Am"A3',
    },
    forms: ['az', 'abaz', 'arabaz'], full: 'abaz', close: ['az', 9, 214],
    band: ['piano', 'piano', 'piano'],
  },
  // Johannes Brahms (1833-1897), Wiegenlied op. 49 no. 4, 1868.
  {
    id: 'lullaby', composer: 'Johannes Brahms', year: 1868, key: 'C', up: 7, unit: 1, meter: [3], tempo: 96,
    parts: {
      a: 'E/2E/2|"C"G3/2E/2E|G2$E/2G/2|cB3/2A/2|AG$D/2E/2|"G7"F3/2D/2D/2E/2|F2$D/2F/2|B/2A/2GB|"C"c2$',
      b: 'C/2C/2|"F"c2A/2F/2|"C"G2$E/2C/2|"G7"FGA|"C"G2$C/2C/2|"F"c2A/2F/2|"C"G2$E/2C/2|"G7"FED|"C"C2$',
    },
    forms: ['a', 'ab', 'abb', 'abab'], full: 'ab', close: ['ab', 6, 132],
    band: ['box', 'harp', 'flute'],
  },
  // Traditional French round, in manuscripts since about 1780, printed in 1811.
  {
    id: 'jacques', composer: 'Traditional (France)', year: 1811, key: 'F', up: 7, unit: 1, meter: [4], tempo: 126,
    parts: {
      s: '"F"FGAF|"F"AB"C7"c2|$',
      t: '"F"c/2d/2c/2B/2AF|"F"F"C7"C"F"F2|$',
      a: '"F"FGAF|FGAF|$',
      b: '"F"AB"C7"c2|"F"AB"C7"c2|$',
      c: '"F"c/2d/2c/2B/2AF|c/2d/2c/2B/2AF|$',
      d: '"F"F"C7"C"F"F2|F"C7"C"F"F2|$',
    },
    forms: ['st', 'abcd', 'abcdst', 'abcdabcd'], full: 'abcd', close: ['st', 6, 152],
    band: ['box', 'pizz', 'flute'],
  },
  // James Lord Pierpont (1822-1893), "One Horse Open Sleigh", Boston 1857: the refrain in the simpler form sung today.
  {
    id: 'bells', composer: 'James Lord Pierpont', year: 1857, key: 'C', up: 12, unit: 1, meter: [4], tempo: 184,
    parts: {
      a: '"C"EEE2|EEE2|$EGC3/2D/2|E4|$"F"FFF3/2F/2|"C"FEEE/2E/2|$"D7"EDDE|"G7"D2G2|$',
      b: '"C"EEE2|EEE2|$EGC3/2D/2|E4|$"F"FFF3/2F/2|"C"FEEE/2E/2|$"G7"GGFD|"C"C4|$',
    },
    forms: ['b', 'ab', 'abb', 'abab'], full: 'ab', close: ['b', 8, 208],
    band: ['box', 'pizz', 'harp'],
  },
  // Antonio Vivaldi (1678-1741), "La primavera" RV 269, first movement, printed in Amsterdam in 1725: the opening
  // theme; the last note of its phrase is held where the violins run down the chord. (Written in C, played in E.)
  {
    id: 'spring', composer: 'Antonio Vivaldi', year: 1725, key: 'C', up: 4, unit: 0.5, meter: [4], tempo: 100,
    parts: {
      a: 'c|"C"eeed/2c/2g3$g/2f/2|"C"eeed/2c/2g3$g/2f/2|"C"ef/2g/2"G7"f"C"e',
      y: '"G"d3$',
      z: '"G7"d4|"C"c7',
    },
    forms: ['az', 'ayaz', 'ayayaz'], full: 'ayaz', close: ['az', 4.5, 120],
    band: ['harp', 'pizz', 'flute'],
  },
  // Wolfgang Amadeus Mozart (1756-1791), Serenade K. 525, first movement, 1787: the opening call, up to the G that follows it.
  {
    id: 'nacht', composer: 'Wolfgang Amadeus Mozart', year: 1787, key: 'G', up: 5, unit: 0.5, meter: [4], tempo: 126,
    parts: {
      a: '"G"G2zDG2zD|GDGBd2z2|$"D7"c2zAc2zA|cAFAD2z2|$',
      z: '"G"G8|',
    },
    forms: ['az', 'aaz', 'aaaz', 'aaaaz'], full: 'aaz', close: ['az', 6, 148],
    band: ['harp', 'pizz', 'harp'],
  },
  // Jacques Offenbach (1819-1880), "Galop infernal" of Orphée aux enfers, Paris 1858.
  {
    id: 'cancan', composer: 'Jacques Offenbach', year: 1858, key: 'C', up: 12, unit: 0.5, meter: [2], tempo: 144,
    parts: {
      a: '"C"C4|"G7"DFED|"C"G2G2|$"C"GAEF|"G7"D2D2|$"G7"DFED|"C"CcBA|$"G7"GFED|',
      z: '"C"C4|',
    },
    forms: ['az', 'aaz', 'aaaz'], full: 'aaz', close: ['az', 6, 156],
    band: ['box', 'pizz', 'harp'],
  },
  // Edvard Grieg (1843-1907), Peer Gynt op. 23, 1875 (suite op. 46, 1888). The theme itself never rests on its tonic:
  // the way out of it is ours (its second and third bars once more, then the low A).
  {
    id: 'king', composer: 'Edvard Grieg', year: 1875, key: 'Am', up: 0, unit: 0.5, meter: [4], tempo: 120,
    parts: {
      a: '"A5"ABcdece2|^dB^d2=d_B=d2|$"A5"ABcdecea|"C"gecegzzz|$',
      b: '"E5"e^f^gab^gb2|c\'^gc\'2b^gb2|$"E5"e^f^gab^gb2|c\'^gc\'2b4|$',
      x: '"A5"ABcdecea|"Am"A8|',
      z: '"A5"^dB^d2=d_B=d2|$"A5"ABcdecea|"Am"A8|',
    },
    forms: ['x', 'az', 'abz', 'abaz', 'ababaz'], full: 'abaz', close: ['az', 8, 184],
    band: ['harp', 'pizz', 'harp'],
  },
  // Johann Strauss (son, 1825-1899), "An der schönen blauen Donau" op. 314, 1867: the first waltz.
  {
    id: 'danube', composer: 'Johann Strauss', year: 1867, key: 'D', up: 3, unit: 1, meter: [3], tempo: 162,
    parts: {
      a: 'D|"D"DFA|Aaa|zff|zz$D|DFA|Aaa|"A7"zgg|zz$C|CEB|Bbb|zgg|zz$C|CEB|Bbb|"D"zff|zz$',
      c: 'D|"D"DFA|dd\'d\'|zaa|zz$D|DFA|dd\'d\'|"G"zbb|zz$E|"Em"EGB|B3|"E7"z^GA|"D"f3|z$DF|"Em"F2E|"A7"B2A|"D"D2$',
    },
    forms: ['c', 'ac', 'acc'], full: 'ac', close: ['c', 8, 196],
    band: ['harp', 'pizz', 'harp'],
  },
  // Modest Mussorgsky (1839-1881), Pictures at an Exhibition, 1874, printed in 1886: the walk from picture to picture.
  // Its two bars never rest on the tonic either: the last note is ours.
  {
    id: 'promenade', composer: 'Modest Mussorgsky', year: 1874, key: 'Bb', up: 5, unit: 1, meter: [5, 6], tempo: 104,
    parts: {
      a: '"Gm"G"F"F"Bb"B"F"c/2f/2"Bb"d|$"F"c/2f/2"Bb"d"Gm"B"F"c"Eb"G"F"F|$',
      z: '"Bb"B5|',
    },
    forms: ['az', 'aaz', 'aaaz', 'aaaaz'], full: 'aaz', close: ['az', 6, 148],
    band: ['piano', 'piano', 'piano'],
  },

  // ---- the carols of the winter boards (daily challenge from 18 December to 6 January) -------------------------------
  // "O Tannenbaum", German folk tune, printed in 1799.
  {
    id: 'tannenbaum', composer: 'Traditional (Germany)', year: 1799, key: 'F', up: 9, unit: 0.5, meter: [3], tempo: 104,
    parts: {
      a: 'C|"F"F3/2F/2F3G|"F"A3/2A/2A3$A|"Gm"GA"C7"B2E2|"C7"G2"F"F2z$',
      b: 'c|"F"c3/2A/2"Bb"d3"F"c|"C7"c3/2B/2B3$B|"C7"B3/2G/2c3B|"F"B3/2A/2A3$',
    },
    forms: ['a', 'aba', 'aaba', 'aababa'], full: 'aaba', close: ['a', 4.5, 124],
    band: ['box', 'harp', 'flute'],
  },
  // "Deck the Halls": "Nos Galan", Welsh tune, printed in 1794.
  {
    id: 'halls', composer: 'Traditional (Wales)', year: 1794, key: 'F', up: 7, unit: 1, meter: [4], tempo: 144,
    parts: {
      a: '"F"c3/2B/2AG|"F"FGAF|$"C7"G/2A/2B/2G/2"F"A3/2G/2|"F"F"C7"E"F"F2|$',
      b: '"C7"G3/2A/2BG|"F"A3/2B/2cG|$"F"A/2=B/2"C"cd/2e/2f|"C"e"G7"d"C"c2|$',
      c: '"F"c3/2B/2AG|"F"FGAF|$"Bb"d/2d/2d/2d/2"F"c3/2B/2|"F"A"C7"G"F"F2|$',
    },
    forms: ['a', 'abc', 'aabc', 'aabcabc'], full: 'aabc', close: ['abc', 6, 156],
    band: ['harp', 'pizz', 'box'],
  },
];

export function tune(id: string): Tune {
  return TUNES.find((t) => t.id === id) ?? TUNES[0];
}

// ---- reading the notation --------------------------------------------------------------------------------------------

const LETTERS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Sharps (above 0) or flats (below 0) of a major key. */
const SIGNS: Readonly<Record<string, number>> = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1, Bb: -2, Eb: -3, Ab: -4 };
const SHARPS = 'FCGDAEB';

function letter(name: string): number {
  return (LETTERS[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? 11 : 0)) % 12;
}

/** Tonic of a key (0 = C). */
export function tonicOf(key: string): number {
  return letter(key.replace('m', ''));
}

/** The seven notes of a key, as semitones from C. */
export function scaleOf(key: string): number[] {
  const minor = key.endsWith('m');
  return (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((s) => (s + tonicOf(key)) % 12);
}

const KINDS: Readonly<Record<string, readonly number[]>> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], 5: [0, 7] };

/** Root and tones of a chord, as semitones from C. */
export function chordOf(name: string): { root: number; tones: number[] } {
  const root = letter(name);
  const kind = name.slice(name[1] === '#' || name[1] === 'b' ? 2 : 1);
  return { root, tones: KINDS[kind].map((s) => (root + s) % 12) };
}

export interface Note {
  /** Pitch as it is played (60 = middle C). */
  midi: number;
  /** Beats from the start, and until the note ends. */
  at: number;
  len: number;
  /** Place in its bar, in beats. */
  pos: number;
  /** The chord it stands on ('' before the first one), transposed like the notes: root and tones from C. */
  chord: { root: number; tones: readonly number[] } | null;
  /** 2: a new chord starts here; 1: a new bar on the same chord; 0: neither. */
  turn: 0 | 1 | 2;
  /** How often this part of the tune was played before (0: the first time). */
  again: number;
  /** A sign (^ _ =) stands before it. */
  odd: boolean;
  /** Number of its line, from 0. */
  line: number;
}

export interface Lead {
  notes: Note[];
  beats: number;
  /** Length of each bar, in beats (the first may be a pick-up). */
  bars: number[];
  /** First note of each line. */
  lines: number[];
}

/** Reads one form of a tune. */
export function read(t: Tune, form: string): Lead {
  const major = t.key.endsWith('m') ? Object.keys(SIGNS).find((k) => letter(k) === (tonicOf(t.key) + 3) % 12) ?? 'C' : t.key;
  const signs = SIGNS[major];
  const sign = (c: string): number => {
    const i = SHARPS.indexOf(c);
    return signs > 0 ? (i < signs ? 1 : 0) : 6 - i < -signs ? -1 : 0;
  };
  const notes: Note[] = [];
  const bars: number[] = [];
  const heard: Record<string, number> = {};
  let at = 0;
  let bar = 0;
  let name = '';
  let chord: Note['chord'] = null;
  let turn: 0 | 1 | 2 = 0;
  let lines = [0];
  for (const part of form) {
    const again = heard[part] ?? 0;
    heard[part] = again + 1;
    const re = /"([^"]+)"|([|$])|([\^_=]?)([A-Ga-gz])([,']*)(\d*)(\/?)(\d*)/g;
    for (let m = re.exec(t.parts[part]); m; m = re.exec(t.parts[part])) {
      if (m[1]) {
        if (m[1] === name) continue;
        name = m[1];
        const c = chordOf(name);
        chord = { root: (c.root + t.up) % 12, tones: c.tones.map((s) => (s + t.up) % 12) };
        turn = 2;
        continue;
      }
      if (m[2] === '$') {
        lines.push(notes.length);
        continue;
      }
      if (m[2]) {
        bars.push(at - bar);
        bar = at;
        if (!turn) turn = 1;
        continue;
      }
      const len = ((Number(m[6]) || 1) / (m[7] ? Number(m[8]) || 2 : 1)) * t.unit;
      if (m[4] !== 'z') {
        const up = m[4].toUpperCase();
        const shift = m[3] ? { '^': 1, _: -1, '=': 0 }[m[3] as '^'] : sign(up);
        let midi = 60 + LETTERS[up] + shift + (m[4] === up ? 0 : 12) + t.up;
        for (const o of m[5]) midi += o === ',' ? -12 : 12;
        notes.push({ midi, at, len, pos: at - bar, chord, turn: chord ? turn : 0, again, odd: !!m[3], line: 0 });
        turn = 0;
      }
      at += len;
    }
  }
  if (at > bar) bars.push(at - bar);
  // The notes of a pick-up stand at the end of their bar.
  for (const n of notes) if (n.at < bars[0]) n.pos += Math.max(0, t.meter[0] - bars[0]);
  // A line of one or two notes (the last chord) belongs to the one before.
  lines = lines.filter((a, i) => (lines[i + 1] ?? notes.length) - a > 2);
  lines.forEach((a, l) => {
    for (let i = a; i < notes.length; i++) notes[i].line = l;
  });
  return { notes, beats: at, bars, lines };
}

// ---- sharing the notes out among the arrows --------------------------------------------------------------------------

export interface Score {
  tune: Tune;
  form: string;
  notes: Note[];
  /** First note of each arrow, and at the end the number of notes: arrow k plays the notes from[k] to from[k + 1] - 1. */
  from: number[];
  /** First note of each line, and at the end the number of notes. */
  lines: number[];
  /** Seconds of one beat. */
  beat: number;
  beats: number;
}

/** The last note of a bite starts at most this long after the touch (seconds), and it has at most so many notes. */
export const BITE = 0.85;
export const MOUTHFUL = 4;

/** How weak a moment of the bar is: 0 on the first beat, 1 between two half beats. */
function weak(pos: number, bar: number): number {
  if (pos < 0.01) return 0;
  if (bar % 2 === 0 && Math.abs(pos * 2 - bar) < 0.01) return 0.15;
  if (Math.abs(pos - Math.round(pos)) < 0.01) return 0.35;
  return Math.abs(pos * 2 - Math.round(pos * 2)) < 0.01 ? 0.8 : 1;
}

/**
 * Shares the notes out among `arrows`. Every arrow gets about the same time of music, so that someone who taps
 * evenly hears the tune flow; bites start on strong beats when they can, and never run over the end of a line. The
 * first arrow starts with the first note and the last arrow ends with the last one, for any number of arrows.
 * `fits`: no bite is too long.
 */
export function shareOut(lead: Lead, arrows: number, meter: readonly number[], beat: number): { from: number[]; fits: boolean } {
  const { notes, beats } = lead;
  const m = notes.length;
  const n = Math.min(arrows, m);
  const each = beats / n;
  const size = Math.min(m, Math.ceil(m / n) * 3 + 3);
  const cost = (i: number, j: number): number => {
    const last = notes[j - 1];
    if (last.line !== notes[i].line) return n < lead.lines.length ? 1000 : Infinity;
    const count = j - i;
    // A long last note is breath, not music that is still to come: only a beat of it counts.
    const rest = Math.min(1, (j < m ? notes[j].at : beats) - last.at);
    const span = (last.at - notes[i].at + rest) / each - 1;
    const late = (last.at - notes[i].at) * beat - BITE;
    return (
      span * span +
      (i ? 0.5 * weak(notes[i].pos, meter[0]) : 0) +
      (late > 0.001 ? 100 + 100 * late : 0) +
      (count > MOUTHFUL ? 100 * (count - MOUTHFUL) : 0) +
      (j === m && m < 2.5 * n ? 0.3 * (count - 1) : 0) // the last arrow lands on the last note, alone if it can
    );
  };
  // least[k][i]: the best way to share the notes from i on among k arrows; next: where the second of them starts.
  const least: Float64Array[] = [];
  const next: Int16Array[] = [];
  for (let k = 0; k <= n; k++) {
    least.push(new Float64Array(m + 1).fill(Infinity));
    next.push(new Int16Array(m + 1));
  }
  for (let i = 0; i < m; i++) if (n === 1 || m - i <= size) least[1][i] = cost(i, m);
  for (let k = 2; k <= n; k++) {
    for (let i = m - k; i >= 0; i--) {
      for (let j = i + 1; j <= Math.min(m - k + 1, i + size); j++) {
        const c = cost(i, j) + least[k - 1][j];
        if (c < least[k][i] - 1e-9) {
          least[k][i] = c;
          next[k][i] = j;
        }
      }
    }
  }
  const from = [0];
  for (let k = n, i = 0; k > 1; k--) {
    i = next[k][i];
    from.push(i);
  }
  from.push(m);
  return { from, fits: least[n][0] < 100 };
}

/**
 * The music of a board of `arrows`: the longest form whose bites all stay short, so that as much of the song as
 * possible is heard. A form is never cut, and there is never an arrow without a note.
 */
export function arrange(t: Tune, arrows: number): Score & { fits: boolean } {
  const n = Math.max(1, Math.floor(arrows));
  const beat = 60 / t.tempo;
  const whole = t.forms.indexOf(t.full);
  let form = '';
  for (let i = 0; i < t.forms.length; i++) {
    const lead = read(t, t.forms[i]);
    if (lead.notes.length < n) continue;
    // Once the whole tune fits, its verses are not played again without need.
    if (form && (i > whole || !shareOut(lead, n, t.meter, beat).fits)) break;
    form = t.forms[i];
  }
  // More arrows than notes in the longest form: the whole tune again and again.
  const last = t.forms[t.forms.length - 1];
  if (!form) form = last.repeat(Math.ceil(n / read(t, last).notes.length));
  const lead = read(t, form);
  return { tune: t, form, notes: lead.notes, lines: [...lead.lines, lead.notes.length], beat, beats: lead.beats, ...shareOut(lead, n, t.meter, beat) };
}

// ---- harmony ---------------------------------------------------------------------------------------------------------

/** The second voice: the nearest tone of the chord a third to a sixth below the melody. */
export function under(n: Note): number {
  if (n.chord) for (const d of [3, 4, 5, 7, 8, 9]) if (n.chord.tones.indexOf((n.midi - d + 120) % 12) >= 0) return n.midi - d;
  return n.midi - 12;
}

/** `pc` (semitones from C) in the octave that starts at `low`. */
export function above(low: number, pc: number): number {
  return low + ((((pc - low) % 12) + 12) % 12);
}

/** Low note of a chord. */
export const bassOf = (c: { root: number }): number => above(45, c.root);

/** The tones of a chord in the middle register: always the same octave, so that chords move by small steps. */
export const middleOf = (c: { tones: readonly number[] }): number[] => c.tones.map((s) => above(55, s)).sort((a, b) => a - b);

/** Tonic of a tune as it is played (semitones from C). */
export const homeOf = (t: Tune): number => (tonicOf(t.key) + t.up) % 12;

export type Role = 'lead' | 'second' | 'bass' | 'chord' | 'fan';

/** One sound of a passage: seconds from its start; `vel` 0 to 1; `len`: how long the note lasts in the score. */
export interface Sound {
  role: Role;
  midi: number;
  at: number;
  vel: number;
  len: number;
}

/**
 * How rich the music of a line is. The harmony grows with the paint: the first line stands alone, the second one
 * has a bass, then come the chords, and the last line has everything.
 */
export function richness(line: number, lines: number): 0 | 1 | 2 | 3 {
  if (line >= lines - 1) return 3;
  return line > 1 ? 2 : (line as 0 | 1);
}

/** What sounds together with a note of the tune. `opening`: the first one of a line, where the harmony comes in. */
export function around(n: Note, rich: number, opening: boolean, sec: number, at = 0): Sound[] {
  const c = n.chord;
  if (!c) return [];
  const out: Sound[] = [];
  const len = n.len * sec;
  const onBeat = Math.abs(n.pos - Math.round(n.pos)) < 0.01;
  if (rich > 0 && (n.turn || opening)) out.push({ role: 'bass', midi: bassOf(c), at, vel: 0.9, len });
  if (rich > 1 && (n.turn === 2 || opening)) for (const m of middleOf(c)) out.push({ role: 'chord', midi: m, at, vel: 1, len });
  if (rich > 2 && (onBeat || n.len >= 1)) out.push({ role: 'second', midi: under(n), at: at + 0.008, vel: 0.9, len });
  return out;
}

/** Notes `from` to before `to` in tempo, with their harmony. */
export function passage(notes: readonly Note[], from: number, to: number, rich: number, sec: number): Sound[] {
  const out: Sound[] = [];
  for (let i = from; i < to; i++) {
    const n = notes[i];
    const at = (n.at - notes[from].at) * sec;
    out.push({ role: 'lead', midi: n.midi, at, vel: n.pos < 0.01 || i === to - 1 ? 1 : 0.88, len: n.len * sec }, ...around(n, rich, i === from, sec, at));
  }
  return out;
}

/** The last chord opens like a fan. */
function fan(last: Note, at: number): Sound[] {
  const c = last.chord;
  if (!c) return [];
  const up = c.tones.map((s) => above(last.midi + 1, s)).sort((a, b) => a - b);
  return [
    ...middleOf(c).map((midi): Sound => ({ role: 'chord', midi, at, vel: 1, len: 2 })),
    { role: 'bass', midi: bassOf(c), at, vel: 1, len: 2 },
    ...[last.midi - 12, ...up, up[0] + 12].map((midi, k): Sound => ({ role: 'fan', midi, at: at + 0.05 + k * 0.07, vel: 0.95 - k * 0.09, len: 2 })),
  ];
}

/**
 * The closing phrase in its own tempo, with all its harmony. `final`: when the last note sounds; `end`: when it has
 * rung out.
 */
export function closing(t: Tune): { sounds: Sound[]; final: number; end: number } {
  const [form, beats, tempo] = t.close;
  const { notes } = read(t, form);
  const last = notes[notes.length - 1];
  const first = notes.findIndex((n) => n.at >= last.at - beats - 1e-6);
  const sec = 60 / tempo;
  const final = (last.at - notes[first].at) * sec;
  const sounds = passage(notes, first, notes.length, 3, sec).filter((x) => x.at < final - 0.001 || x.role === 'lead' || x.role === 'second');
  return { sounds: [...sounds, ...fan(last, final)], final, end: final + 1.7 };
}

/** A verse of a tune, as a toy of the album sings it: a quarter of a minute or less, richer line by line. */
export function whole(t: Tune): { sounds: Sound[]; end: number } {
  const sec = 60 / t.tempo;
  const { notes, lines } = read(t, t.forms.find((f) => read(t, f).beats * sec > 6.5) ?? t.full);
  const ends = [...lines.slice(1), notes.length];
  const last = notes[notes.length - 1];
  const sounds = lines.flatMap((from, l) =>
    passage(notes, from, ends[l], richness(l + 1, lines.length + 1), sec).map((x) => ({ ...x, at: x.at + notes[from].at * sec })),
  );
  return { sounds: [...sounds, ...fan(last, last.at * sec)], end: last.at * sec + 1.7 };
}

/** The end of a level: the chord of the tune, quickly from the bottom up. */
export function flourish(t: Tune): Sound[] {
  const { notes } = read(t, t.forms[0]);
  const last = notes[notes.length - 1];
  return fan({ ...last, midi: last.midi > 76 ? last.midi - 12 : last.midi }, 0);
}

// ---- which board plays what ------------------------------------------------------------------------------------------

/** A tune for each picture, by its key: one that suits it, and whose notes its arrows can share. */
const FOR_PICTURE: Readonly<Record<string, string>> = {
  heart: 'twinkle', fox: 'twinkle', watermelon: 'cancan', bee: 'spring', whale: 'danube', rocket: 'king',
  crown: 'nacht', catface: 'elise', strawberry: 'joy', tulip: 'spring', fish: 'danube', car: 'cancan',
  trophy: 'joy', panda: 'lullaby', donut: 'cancan', mushroom: 'king', turtle: 'cancan', ufo: 'twinkle',
  snowman: 'bells', frog: 'danube', cherries: 'jacques', ladybug: 'spring', crab: 'danube', house: 'lullaby',
  gift: 'bells', koala: 'lullaby', burger: 'joy', cactus: 'nacht', octopus: 'king', train: 'cancan',
  teddy: 'lullaby', rabbit: 'spring', icecream: 'jacques', sunflower: 'joy', penguin: 'bells', plane: 'promenade',
  bell: 'bells', dogface: 'elise', cupcake: 'twinkle', rose: 'elise', sailboat: 'danube', bus: 'cancan',
  santa: 'bells', unicorn: 'elise', avocado: 'nacht', palm: 'joy', dolphin: 'danube', camera: 'promenade',
  tree: 'tannenbaum', lion: 'king', leaf: 'nacht', shell: 'danube', tractor: 'spring', cake: 'joy',
  owl: 'lullaby', pineapple: 'cancan', clover: 'spring', ship: 'danube', castle: 'king', gem: 'twinkle',
};

/** A tune for each world of the map, by its id. */
const FOR_WORLD: Readonly<Record<string, string>> = {
  meadow: 'jacques', lagoon: 'elise', desert: 'cancan', forest: 'spring', glacier: 'bells', volcano: 'king', ocean: 'danube',
  neon: 'cancan', zen: 'lullaby', space: 'twinkle', autumn: 'elise', aurora: 'lullaby', reef: 'danube', peaks: 'joy',
  jungle: 'king', blossom: 'spring', storm: 'elise', candy: 'cancan', crystal: 'twinkle', rainbow: 'joy',
};

/** Winter boards of the daily challenge play a carol; the other days take turns (tunes long enough for big boards). */
const FOR_SHAPE: Readonly<Record<string, string>> = { tree: 'tannenbaum', snowflake: 'bells', gift: 'halls' };
const FOR_DAYS = ['joy', 'elise', 'lullaby', 'cancan', 'king', 'danube', 'spring', 'twinkle'];

export function tuneOfPicture(key: string): Tune {
  return tune(FOR_PICTURE[key] ?? 'twinkle');
}

export function tuneOfWorld(id: string): Tune {
  return tune(FOR_WORLD[id] ?? 'twinkle');
}

/** The daily challenge: a carol on a winter board, else another tune every day. */
export function tuneOfDay(day: number, shape: string): Tune {
  return tune(FOR_SHAPE[shape] ?? FOR_DAYS[((day % FOR_DAYS.length) + FOR_DAYS.length) % FOR_DAYS.length]);
}

/**
 * The music of a level. The first two share the call of Für Elise: five arrows ask, four arrows answer; then the
 * world has its tune.
 */
export function scoreOfLevel(n: number, world: string, arrows: number): Score {
  const call = n === 1 && arrows === 5 ? 'p' : n === 2 && arrows === 4 ? 'q' : '';
  if (!call) return arrange(tuneOfWorld(world), arrows);
  const t = tune('elise');
  const lead = read(t, call);
  return { tune: t, form: call, notes: lead.notes, lines: [0, lead.notes.length], from: lead.notes.map((_, i) => i).concat(arrows), beat: 60 / t.tempo, beats: lead.beats };
}
