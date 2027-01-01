// A small event bus. Game play announces what happens (an arrow leaves, a
// level is won...) and the other features (missions, statistics, trophies,
// effects) listen, so they never need to reach into the game code itself.

import type { BoardKind } from './challenge';

export type GameEvent =
  /** An arrow left the board. `combo` counts quick successive exits (0 = first). */
  | { type: 'exit'; combo: number; kind: BoardKind; step?: number }
  /** The player tapped an arrow that could not leave. */
  | { type: 'mistake'; kind: BoardKind; step?: number }
  /** A board was cleared. `first` is true the first time this level or day is won. */
  | { type: 'win'; kind: BoardKind; n: number; day: number; stars: number; mistakes: number; ms: number; first: boolean; live: boolean; /** 2.1: the board came from a friend. */ friend?: boolean; step?: number }
  /** A board was lost: out of hearts, or a bomb went off. */
  | { type: 'fail'; kind: BoardKind; reason: 'hearts' | 'bomb' }
  /** A hint was used. */
  | { type: 'hint' }
  /** A padlock opened because its key arrow left. */
  | { type: 'unlock' }
  /** A bomb arrow left the board before its count reached zero. */
  | { type: 'defuse' }
  /** Mystery arrows showed their direction. */
  | { type: 'reveal'; count: number }
  /** A level or daily board started. */
  | { type: 'start'; kind: BoardKind; n: number; day: number }
  /** 2.0.1 DYNAMIC: a Blitz run ended. */
  | { type: 'rush'; score: number; boards: number; combo: number; record: boolean }
  /** 5.0: a duel ended (`pair`: two on one phone: somebody always wins). */
  | { type: 'duel'; won: boolean; foe: 'pair' | 'cup' | 'guest' | 'friend' | 'net' }
  /** The race of the day was driven to its end. */
  | { type: 'kartday' }
  /** 5.0: on the island: so many toys live there, a party was held, another island was visited. */
  | { type: 'isle'; toys?: number; party?: boolean; visit?: boolean; raft?: number; seek?: number; race?: number };

type Listener = (e: GameEvent) => void;

const listeners: Listener[] = [];

/** Calls `fn` for every event from now on. Returns a function that stops it. */
export function on(fn: Listener): () => void {
  listeners.push(fn);
  return () => {
    const i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  };
}

/** Announces an event. A listener that throws never stops the game. */
export function emit(e: GameEvent): void {
  for (const fn of listeners.slice()) {
    try {
      fn(e);
    } catch (err) {
      if (typeof console !== 'undefined') console.warn('event listener failed', e.type, err);
    }
  }
}
