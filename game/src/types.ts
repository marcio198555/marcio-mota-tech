// Shared types for the board logic.

/** 0 = up, 1 = right, 2 = down, 3 = left. */
export type Dir = 0 | 1 | 2 | 3;

export const DX: readonly number[] = [0, 1, 0, -1];
export const DY: readonly number[] = [-1, 0, 1, 0];

export interface Arrow {
  id: number;
  /** Cell indices (y * w + x) from the tail (first) to the head (last). */
  cells: number[];
  /** Direction the head points to. Always the direction of the last segment. */
  dir: Dir;
  // 2.0 PLAY: special arrows. All optional, so classic boards keep exactly their old shape.
  /** Padlock: id of the key arrow that must leave first. */
  lock?: number;
  /** Key: id of the arrow it opens. */
  key?: number;
  /** Mystery arrow: hidden (no head) until a neighbour cell is empty. */
  fog?: boolean;
  /** Bomb: number of exits of other arrows before it goes off. */
  bomb?: number;
  // The three later kinds (kinds.ts).
  /** Ice: cracks needed. Every arrow that leaves from right beside it makes one; then it is free. */
  ice?: number;
  /** Ribbon: id of the arrow this one is tied to. They leave together or not at all. */
  ribbon?: number;
  /** Weathercock: a single cell on a pivot; `dir` is where it points at the start, every exit turns it a quarter. */
  vane?: boolean;
}

export type SpecialKind = 'lock' | 'fog' | 'bomb' | 'ice' | 'ribbon' | 'vane';

export type ShapeName =
  | 'rect'
  | 'round'
  | 'diamond'
  | 'ellipse'
  | 'heart'
  | 'plus'
  | 'ring'
  | 'hexagon'
  | 'triangle'
  | 'hourglass'
  | 'star'
  | 'frame'
  | 'cross'
  | 'arrow'
  | 'blob'
  // 2.0.1 DYNAMIC: winter silhouettes for the daily challenge
  | 'tree'
  | 'snowflake'
  | 'gift';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';

export interface Level {
  /** Level number (1-based), or 0 for a daily challenge. */
  n: number;
  w: number;
  h: number;
  shape: ShapeName;
  difficulty: Difficulty;
  seed: number;
  arrows: Arrow[];
  /** Number of cells of the shape (filled or not). */
  cellCount: number;
  /** 2.0 PLAY: kinds of special arrow placed on this board (absent on classic boards). */
  special?: SpecialKind[];
  /** 2.1: hidden picture under the arrows (album number from 1, below 0 for the home demo). */
  pic?: number;
}

export interface LevelStats {
  arrows: number;
  free: number;
  freeRatio: number;
  depth: number;
  holes: number;
  avgLen: number;
  maxDeps: number;
}
