// 3.0: when the notes sound. The player leads: a tap always brings the next note at once. The other notes of its bite
// follow in the true rhythm of the tune, a little faster for somebody who plays faster than that. Nobody has to keep
// time: after a pause the tune simply goes on, and a very fast hand only hurries it. Only numbers here, no sound:
// musicbox.ts plays the plan and tune-ui.ts lights the notes up on it.

import type { Score } from './tunes';

/** Two notes are never closer than this (seconds), and a little less when many are waiting. */
export const GAP = 0.075;
const HURRY = 0.06;
const RUSH = 0.045;
/** A pause longer than this says nothing about the pace. */
const PAUSE = 2.4;

export class Pacer {
  /** When each note starts, on the clock of the taps (seconds). */
  readonly at: Float64Array;
  /** Notes before this one have their time. */
  private planned = 0;
  /** Seconds from one tap to the next, as this player goes. */
  pace: number;
  /** 5.0: a band plays under the tune: the nearest place in its rhythm. The first note of a tap never waits for it. */
  snap: ((t: number) => number) | null = null;
  private last = -Infinity;

  constructor(readonly score: Score) {
    this.at = new Float64Array(score.notes.length).fill(-Infinity);
    this.pace = (score.beats * score.beat) / (score.from.length - 1);
  }

  /** The first `k` arrows are gone already (a picture that goes on where it was left). */
  skip(k: number): void {
    this.planned = Math.max(this.planned, this.score.from[k]);
  }

  /** Notes that still wait at `now`. */
  waiting(now: number): number {
    let i = this.planned;
    while (i > 0 && this.at[i - 1] > now + 0.001) i--;
    return this.planned - i;
  }

  /**
   * Arrow `k` leaves at `now`. Its notes get their times; notes of the arrows before that still wait come first, close
   * together. Returns the notes whose time is new: from the first to before the second.
   */
  tap(k: number, now: number): [number, number] {
    const { notes, from, beat } = this.score;
    const at = this.at;
    const a = from[k];
    const b = from[k + 1];
    if (now - this.last < PAUSE) this.pace += (Math.max(0.1, now - this.last) - this.pace) * 0.5;
    this.last = now;
    // arrows that left without a tap; and (5.0) an arrow that leaves a second time after one step back: its notes are planned anew
    this.planned = a;
    const wait = this.waiting(now);
    const first = a - wait;
    // The notes that wait, then the first note of this arrow.
    const close = wait > 6 ? RUSH : wait > 3 ? HURRY : GAP;
    let t = first > 0 ? Math.max(now, at[first - 1] + close) : now;
    for (let i = first; i < a; i++, t += close) at[i] = t;
    at[a] = t;
    // Its other notes, in the rhythm of the tune: quicker only when the next touch would come before the last of them.
    if (b - a > 1) {
      let short = Infinity;
      for (let i = a + 1; i < b; i++) short = Math.min(short, notes[i].at - notes[i - 1].at);
      const sec = Math.min(beat, Math.max(GAP / short, (this.pace * 0.95 - GAP) / (notes[b - 1].at - notes[a].at)));
      for (let i = a + 1; i < b; i++) {
        at[i] = t + (notes[i].at - notes[a].at) * sec;
        if (this.snap) at[i] = Math.max(at[i - 1] + GAP, this.snap(at[i])); // 5.0
      }
    }
    this.planned = b;
    return [first, b];
  }
}
