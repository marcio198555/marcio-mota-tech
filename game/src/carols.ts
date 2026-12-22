// 2.1: on winter boards every arrow that leaves plays the next note of a carol.
// The three tunes are old traditional ones, long in the public domain:
//   tree      -> O Tannenbaum (German folk tune, printed in 1799)
//   snowflake -> Jingle Bells (J. L. Pierpont, 1857)
//   gift      -> Deck the Halls (Nos Galan, Welsh tune of the 18th century)
// Notes are semitones above the first note of the scale.

const TREE_A = [-5, 0, 0, 0, 2, 4, 4, 4, 4, 2, 4, 5, -1, 2, 0];
const TREE_B = [7, 7, 4, 9, 7, 7, 5, 5, 5, 5, 2, 7, 5, 5, 4, 4];

const BELLS_1 = [4, 4, 4, 4, 4, 4, 4, 7, 0, 2, 4, 5, 5, 5, 5, 5, 4, 4, 4, 4, 2, 2, 4, 2, 7];
const BELLS_2 = [4, 4, 4, 4, 4, 4, 4, 7, 0, 2, 4, 5, 5, 5, 5, 5, 4, 4, 4, 4, 7, 7, 5, 2, 0];

const HALLS_A = [7, 5, 4, 2, 0, 2, 4, 0, 2, 4, 5, 2, 4, 2, 0, -1, 0];
const HALLS_B = [2, 4, 5, 2, 4, 5, 7, 2, 4, 6, 7, 9, 11, 12, 11, 9, 7];
const HALLS_C = [7, 5, 4, 2, 0, 2, 4, 0, 9, 9, 9, 9, 7, 5, 4, 2, 0];

const CAROLS: Record<string, readonly number[]> = {
  tree: [...TREE_A, ...TREE_A, ...TREE_B, ...TREE_A],
  snowflake: [...BELLS_1, ...BELLS_2],
  gift: [...HALLS_A, ...HALLS_A, ...HALLS_B, ...HALLS_C],
};

/** Note number `i` of the carol of a winter board, or null for any other shape. */
export function carolNote(shape: string | undefined, i: number): number | null {
  const c = shape ? CAROLS[shape] : undefined;
  return c ? c[((i % c.length) + c.length) % c.length] : null;
}
