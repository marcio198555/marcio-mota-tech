// 3.0: tests of the way through the game: the touch rule, the first board, what comes after a board, consent and ads,
// one key for everything one hears. Run: tsx test/flow.test.ts

import { NEAR_PX, UNSURE_PX, chooseTap } from '../src/taps';
import type { TapCandidate } from '../src/taps';

declare const process: { exit(code: number): never };

let failures = 0;
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) {
    failures++;
    console.log('FAIL ' + msg);
  }
};

// ---- a finger is not a needle ------------------------------------------------------------------
{
  const cell = 22;
  /** An arrow whose body is `px` away from the finger. */
  const at = (id: number, px: number, free: boolean, harmless = false): TapCandidate => ({ id, body: px / cell, head: 9, free, harmless });
  const tap = (...c: TapCandidate[]) => chooseTap(c, NEAR_PX / cell, cell);
  const fires = (id: number, ...c: TapCandidate[]) => tap(...c).id === id && tap(...c).alt === -1;
  check(NEAR_PX === 22, 'the reach of a finger is 22 px');
  check(fires(2, at(1, 1, false), at(2, 21, true)), 'a free arrow within 22 px wins over a blocked one, even right under the finger');
  check(fires(3, at(1, 4, false), at(2, 20, true), at(3, 12, true)), 'of two free arrows the nearest wins');
  check(fires(1, at(1, 6, true), at(2, 5.9, true)) === false && fires(2, at(1, 6, true), at(2, 5.9, true)), 'also when both are close');
  check(tap(at(1, 23, false), at(2, 25, true)).id === -1, 'a touch far from everything does nothing');
  const unsure = tap(at(1, 1, false), at(2, UNSURE_PX - 1, true));
  check(unsure.id === 1 && unsure.alt === 2 && unsure.ask === true, 'a free arrow a little farther: unclear, nothing is lost, the game asks');
  check(fires(1, at(1, 1, false), at(2, UNSURE_PX + 2, true)), 'a free arrow far away: the blocked arrow was meant');
  const two = tap(at(1, 5, false), at(2, 9, false));
  check(two.alt === 2 && !two.ask, 'between two blocked arrows: unclear, always for free');
  check(fires(2, at(1, 2, false, true), at(2, 18, true)), 'a mystery arrow does not take the touch from a free one');
  check(fires(1, at(1, 2, false, true), at(2, 27, true)), 'else the mystery arrow wobbles');
  // On big cells there is no doubt about a touch right on an arrow.
  check(chooseTap([{ id: 1, body: 0.05, head: 9, free: false }, { id: 2, body: 0.5, head: 9, free: true }], 0.6, 56).id === 1, 'big cells: a touch right on a blocked arrow is that arrow');
}

console.log(`${checks - failures}/${checks} flow checks`);
if (failures) process.exit(1);
