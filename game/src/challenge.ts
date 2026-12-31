// 2.0.1 PROGRESS: friend challenge codes.
//
// A code names a board and, optionally, the score to beat:
//   L37        level 37           D352       daily challenge #352 (day index 351)
//   L37-3-83   level 37, 3 stars in 83 seconds
//   P12-3-72   hidden picture 12 (2.1)
//   L250-3-83-N  level 250 as built since the boards grew (journey); without the N: the board of the released game
// Codes are found anywhere in a pasted text ("Fletch L37", "l-37", a whole share
// message...), in upper or lower case.

/** 2.1: the three kinds of board a player can open by number. */
export type BoardKind = 'level' | 'daily' | 'picture' | 'fan'; // 5.0: fan: free play, the arrow of gold, one heart, the tower (no code opens these)

export interface FriendCode {
  kind: BoardKind;
  /** Level number, day index for a daily challenge, or picture number. */
  n: number;
  /** Friend's stars (1-3), 0 when the code carries no score. */
  stars: number;
  /** Friend's time in seconds, 0 when unknown. */
  secs: number;
  /** Level codes only: the friend played the new board of this number (absent: the released one). */
  grown?: boolean;
}

/** Highest level a code may name (the generator goes on forever; this keeps codes sane). */
export const MAX_LEVEL = 9999;
/** 2.1: highest picture number a code may name (the game checks that the picture exists). */
export const MAX_PICTURE = 999;
/** 2.1: number of hidden pictures there are; a play link to a higher one opens the game instead. */
export const MAX_PICTURE_ID = 60;

const RE = /(?:^|[^a-z0-9])([ldp])[\s#:-]*(\d{1,5})(?:\s*-\s*([1-3])(?:\s*-\s*(\d{1,5}))?)?(-n(?![a-z0-9]))?(?![0-9])/i;

/** Reads a friend code. Returns null when there is none (or it names no real board). */
export function parseCode(text: string): FriendCode | null {
  if (typeof text !== 'string') return null;
  const m = RE.exec(text.normalize ? text.normalize('NFKC') : text);
  if (!m) return null;
  const num = Number(m[2]);
  const stars = m[3] ? Number(m[3]) : 0;
  const secs = m[4] ? Number(m[4]) : 0;
  if (m[1].toLowerCase() === 'l') {
    if (num < 1 || num > MAX_LEVEL) return null;
    const code: FriendCode = { kind: 'level', n: num, stars, secs: stars ? secs : 0 };
    if (m[5]) code.grown = true;
    return code;
  }
  if (num < 1) return null;
  if (m[1].toLowerCase() === 'p') {
    if (num > MAX_PICTURE) return null;
    return { kind: 'picture', n: num, stars, secs: stars ? secs : 0 };
  }
  return { kind: 'daily', n: num - 1, stars, secs: stars ? secs : 0 };
}

/** The code of a board with a score, e.g. "L37-3-83" or "D352-2-140" ("D352-2" when the time is unknown). */
export function makeCode(kind: BoardKind, n: number, stars: number, secs: number, grown = false): string {
  const s = Math.max(1, Math.min(3, Math.round(stars)));
  const base = `${kind === 'level' ? 'L' : kind === 'picture' ? 'P' : 'D'}${kind === 'daily' ? n + 1 : n}-${s}`;
  const code = secs > 0 ? `${base}-${Math.max(1, Math.min(99999, Math.round(secs)))}` : base;
  return grown && kind === 'level' ? `${code}-N` : code;
}

/** 1: the player beat the friend, 0: a tie, -1: the friend is still ahead. Without a friend's score: 1. */
export function compare(f: FriendCode, stars: number, secs: number): -1 | 0 | 1 {
  if (!f.stars) return 1;
  if (stars !== f.stars) return stars > f.stars ? 1 : -1;
  if (!f.secs) return 0;
  if (secs === f.secs) return 0;
  return secs < f.secs ? 1 : -1;
}

/** "1:23" */
export function clock(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
