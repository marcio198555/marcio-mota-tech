// Board rules at play time, plus the checks used to grade a generated level.
//
// The one rule of the game: an arrow may leave if every cell in front of its
// head, in a straight line up to the edge of the board, is empty.

import { DX, DY } from './types';
import type { Arrow, Dir, Level, LevelStats } from './types';

export interface Probe {
  /** True when the way out is clear. */
  free: boolean;
  /** Empty cells in front of the head before the obstacle (or before the edge). */
  steps: number;
  /** Id of the arrow in the way, or -1. */
  blocker: number;
}

/** What happened on the board when an arrow left (2.0 PLAY). */
export interface RemoveResult {
  /** Locked arrows whose padlock just opened. */
  unlocked: number[];
  /** The arrow that left was a bomb: defused. */
  defused: boolean;
  /** Mystery arrows that just showed their direction. */
  revealed: number[];
  /** A bomb that reached zero and is still on the board, or -1. */
  exploded: number;
  /** Bombs that reached zero in zen mode and went back to their starting count. */
  fizzled: number[];
  /** Number of bombs on the board that lost one point in this move. */
  ticked: number;
  /** Iced arrows that just got a crack (the ones that burst are in `thawed` too). */
  cracked: number[];
  thawed: number[];
  /** Weathercocks still on the board: each turned a quarter. */
  turned: number[];
}

export class Board {
  readonly w: number;
  readonly h: number;
  readonly owner: Int16Array;
  readonly arrows: (Arrow | null)[];
  remaining: number;
  /** Zen mode: a bomb at zero fizzles back to its starting count instead of exploding. */
  zen = false;
  // 2.0 PLAY: live state of the special arrows, by arrow id.
  /** Moves left before each bomb goes off (-1: not a bomb). */
  readonly bombLeft: Int16Array;
  readonly bombStart: Int16Array;
  /** 1 while a mystery arrow has not shown its direction yet. */
  readonly hidden: Uint8Array;
  /** Arrows at the start: how many have left tells where every weathercock points. */
  private readonly all: number;
  /** For every iced arrow, the arrows right beside it. */
  private readonly beside = new Map<number, number[]>();
  private readonly vanes: number[] = [];

  constructor(level: Level) {
    this.w = level.w;
    this.h = level.h;
    this.owner = new Int16Array(level.w * level.h).fill(-1);
    this.arrows = [];
    for (const a of level.arrows) {
      this.arrows[a.id] = a;
      for (const c of a.cells) this.owner[c] = a.id;
    }
    this.remaining = level.arrows.length;
    this.all = level.arrows.length;
    for (const a of level.arrows) {
      if (a.vane) this.vanes.push(a.id);
      if (a.ice) this.beside.set(a.id, neighbours(this.owner, this.w, this.h, a));
    }
    let top = 0;
    for (const a of level.arrows) top = Math.max(top, a.id + 1);
    this.bombLeft = new Int16Array(top).fill(-1);
    this.bombStart = new Int16Array(top).fill(-1);
    this.hidden = new Uint8Array(top);
    for (const a of level.arrows) {
      if (a.bomb !== undefined) this.bombLeft[a.id] = this.bombStart[a.id] = a.bomb;
      if (a.fog) this.hidden[a.id] = 1;
    }
    this.updateReveals([]);
  }

  /** The padlock of this arrow is still shut (its key is still on the board). */
  locked(id: number): boolean {
    const a = this.arrows[id];
    return !!a && a.lock !== undefined && !!this.arrows[a.lock];
  }

  /** Where the head points now: a weathercock turns with every arrow that leaves. */
  dirOf(id: number): Dir {
    const a = this.arrows[id];
    if (!a) return 0;
    return a.vane ? (((a.dir + this.all - this.remaining) & 3) as Dir) : a.dir;
  }

  /** Cracks still needed before this arrow is out of its ice (0: not iced). Follows from who has left. */
  iceLeft(id: number): number {
    const a = this.arrows[id];
    if (!a || !a.ice) return 0;
    let n = a.ice;
    for (const k of this.beside.get(id) ?? []) if (!this.arrows[k]) n--;
    return Math.max(0, n);
  }

  /** 3.18: the arrows beside a frozen one that can still crack it by leaving. */
  crackers(id: number): number[] {
    return (this.beside.get(id) ?? []).filter((k) => this.arrows[k]);
  }

  /** The arrow still tied to this one by a ribbon, or -1. */
  partner(id: number): number {
    const a = this.arrows[id];
    return a && a.ribbon !== undefined && this.arrows[a.ribbon] ? a.ribbon : -1;
  }

  /** May go now: way clear, no padlock, no ice, and the arrow on the same ribbon may go too. */
  canLeave(id: number): boolean {
    if (this.locked(id) || this.iceLeft(id) > 0 || !this.isFree(id)) return false;
    const t = this.partner(id);
    return t < 0 || this.isFree(t);
  }

  isHidden(id: number): boolean {
    return id < this.hidden.length && this.hidden[id] === 1;
  }

  /** Mystery arrows with an empty (or off-board) cell beside any of their cells show their direction for good. */
  private updateReveals(out: number[]): void {
    for (const a of this.arrows) {
      if (!a || !this.hidden[a.id]) continue;
      let open = false;
      for (const c of a.cells) {
        const x = c % this.w;
        const y = (c - x) / this.w;
        for (let d = 0; d < 4 && !open; d++) {
          const nx = x + DX[d];
          const ny = y + DY[d];
          if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h || this.owner[ny * this.w + nx] < 0) open = true;
        }
        if (open) break;
      }
      if (open) {
        this.hidden[a.id] = 0;
        out.push(a.id);
      }
    }
  }

  /** Every arrow that has to leave before this one can (blockers, padlock keys, and theirs in turn). */
  mustLeaveFirst(id: number): number[] {
    const seen = new Set<number>();
    const stack = [id];
    while (stack.length) {
      const x = stack.pop() as number;
      const a = this.arrows[x];
      if (!a) continue;
      const next = this.blockersOf(x);
      if (a.lock !== undefined && this.arrows[a.lock]) next.push(a.lock);
      const t = this.partner(x);
      if (t >= 0) next.push(t);
      for (const k of next) {
        if (k !== id && !seen.has(k)) {
          seen.add(k);
          stack.push(k);
        }
      }
    }
    return Array.from(seen);
  }

  get(id: number): Arrow | null {
    return this.arrows[id] ?? null;
  }

  /** Looks along the head's line of travel. */
  probe(id: number, way?: Dir): Probe {
    const a = this.arrows[id];
    if (!a) return { free: false, steps: 0, blocker: -1 };
    const head = a.cells[a.cells.length - 1];
    let x = head % this.w;
    let y = (head - x) / this.w;
    const dir = way ?? this.dirOf(id);
    const dx = DX[dir];
    const dy = DY[dir];
    let steps = 0;
    for (;;) {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return { free: true, steps, blocker: -1 };
      const o = this.owner[y * this.w + x];
      if (o >= 0) return { free: false, steps, blocker: o };
      steps++;
    }
  }

  isFree(id: number): boolean {
    return this.probe(id).free;
  }

  remove(id: number): RemoveResult {
    const res: RemoveResult = { unlocked: [], defused: false, revealed: [], exploded: -1, fizzled: [], ticked: 0, cracked: [], thawed: [], turned: [] };
    const a = this.arrows[id];
    if (!a) return res;
    for (const c of a.cells) this.owner[c] = -1;
    this.arrows[id] = null;
    this.remaining--;
    for (const [ice, near] of this.beside) {
      const b = this.arrows[ice];
      if (!b || near.indexOf(id) < 0) continue;
      let gone = 0;
      for (const k of near) if (!this.arrows[k]) gone++;
      if (gone <= (b.ice as number)) res.cracked.push(ice);
      if (gone === b.ice) res.thawed.push(ice);
    }
    for (const v of this.vanes) if (this.arrows[v]) res.turned.push(v);
    // 2.0 PLAY: padlocks, bombs and mystery arrows react to the exit.
    if (a.key !== undefined) {
      const l = this.arrows[a.key];
      if (l && l.lock === id) res.unlocked.push(l.id);
    }
    if (this.bombLeft[id] >= 0) res.defused = true;
    for (const b of this.arrows) {
      if (!b || this.bombLeft[b.id] < 0) continue;
      res.ticked++;
      if (--this.bombLeft[b.id] <= 0) {
        if (this.zen) {
          this.bombLeft[b.id] = this.bombStart[b.id];
          res.fizzled.push(b.id);
        } else if (res.exploded < 0) {
          this.bombLeft[b.id] = 0;
          res.exploded = b.id;
        }
      }
    }
    this.updateReveals(res.revealed);
    return res;
  }

  /** 5.0: the last arrow that left comes back (taken back in reverse order, its way in is always clear). */
  restore(a: Arrow): void {
    if (this.arrows[a.id]) return;
    for (const c of a.cells) this.owner[c] = a.id;
    this.arrows[a.id] = a;
    this.remaining++;
  }

  /** Ids of the arrows that can leave right now (way clear and no padlock). */
  freeArrows(): number[] {
    const out: number[] = [];
    for (const a of this.arrows) if (a && this.canLeave(a.id)) out.push(a.id);
    return out;
  }

  /** Every arrow standing in the way of this one, not only the first. */
  blockersOf(id: number): number[] {
    const a = this.arrows[id];
    if (!a) return [];
    const head = a.cells[a.cells.length - 1];
    let x = head % this.w;
    let y = (head - x) / this.w;
    const dir = this.dirOf(id);
    const dx = DX[dir];
    const dy = DY[dir];
    const out: number[] = [];
    for (;;) {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) break;
      const o = this.owner[y * this.w + x];
      if (o >= 0 && o !== id && out.indexOf(o) < 0) out.push(o);
    }
    return out;
  }

  /**
   * The free arrow whose departure helps the most: the one that stands in the
   * way of the largest number of others. Used by the hint button.
   */
  bestHint(): number {
    let free = this.freeArrows();
    if (!free.length) return -1;
    // 2.0 PLAY: with a bomb on the board, first the arrows that must leave before the most urgent bomb, then the bomb.
    let target = -1;
    let targetSlack = Infinity;
    let targetSet: number[] = [];
    for (const a of this.arrows) {
      if (!a || this.bombLeft[a.id] < 0) continue;
      const set = this.mustLeaveFirst(a.id);
      const slack = this.bombLeft[a.id] - (set.length + 1);
      if (slack < targetSlack) {
        targetSlack = slack;
        target = a.id;
        targetSet = set;
      }
    }
    if (target >= 0) {
      const urgent = free.filter((id) => id === target || targetSet.indexOf(id) >= 0);
      if (urgent.length) free = urgent;
    }
    // A weathercock that may go now is taken at once: in a moment it looks somewhere else.
    const cock = free.find((id) => (this.arrows[id] as Arrow).vane);
    if (cock !== undefined) return cock;
    const blocks = new Map<number, number>();
    for (const a of this.arrows) {
      if (!a) continue;
      for (const b of this.blockersOf(a.id)) blocks.set(b, (blocks.get(b) ?? 0) + 1);
      // Who cracks ice helps too.
      if (this.iceLeft(a.id) > 0) for (const b of this.beside.get(a.id) ?? []) blocks.set(b, (blocks.get(b) ?? 0) + 1);
    }
    let best = free[0];
    let bestScore = -1;
    for (const id of free) {
      const s = blocks.get(id) ?? 0;
      if (s > bestScore) {
        bestScore = s;
        best = id;
      }
    }
    return best;
  }
}

/** The arrows with a cell right beside one of this arrow's cells. */
export function neighbours(owner: Int16Array, w: number, h: number, a: Arrow): number[] {
  const out: number[] = [];
  for (const c of a.cells) {
    const x = c % w;
    const y = (c - x) / w;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const o = owner[ny * w + nx];
      if (o >= 0 && o !== a.id && out.indexOf(o) < 0) out.push(o);
    }
  }
  return out;
}

/**
 * No dead end with weathercocks, whatever the order of play: what can never leave while every weathercock stays (that is,
 * what waits for one) stands in none of their four directions, and two of them never share a row or a column. Then, when
 * nothing else can go, every weathercock is free, wherever it points.
 */
export function vanesSafe(level: Level): boolean {
  const vanes = level.arrows.filter((a) => a.vane);
  if (!vanes.length) return true;
  const b = new Board(level);
  let progress = true;
  while (progress) {
    progress = false;
    for (const a of level.arrows) {
      if (!a.vane && b.get(a.id) && b.canLeave(a.id)) {
        b.remove(a.id);
        progress = true;
      }
    }
  }
  const stuck = level.arrows.filter((a) => !a.vane && b.get(a.id));
  for (const v of vanes) {
    const x = v.cells[0] % level.w;
    const y = Math.floor(v.cells[0] / level.w);
    if (vanes.some((o) => o !== v && (o.cells[0] % level.w === x || Math.floor(o.cells[0] / level.w) === y))) return false;
    for (const a of stuck) if (a.cells.some((c) => c % level.w === x || Math.floor(c / level.w) === y)) return false;
  }
  return true;
}

/** Plays the level by brute force: true if every arrow can leave. */
export function isSolvable(level: Level): boolean {
  const b = new Board(level);
  let progress = true;
  while (b.remaining > 0 && progress) {
    progress = false;
    for (const a of level.arrows) {
      if (b.get(a.id) && b.canLeave(a.id)) {
        b.remove(a.id);
        progress = true;
      }
    }
  }
  return b.remaining === 0;
}

/** Numbers used to grade how hard a level is. */
export function levelStats(level: Level): LevelStats {
  const b = new Board(level);
  const deps: number[][] = [];
  let free = 0;
  let maxDeps = 0;
  let cells = 0;
  for (const a of level.arrows) {
    const d = b.blockersOf(a.id);
    deps[a.id] = d;
    if (!d.length) free++;
    if (d.length > maxDeps) maxDeps = d.length;
    cells += a.cells.length;
  }
  // Longest chain of "must leave before" links.
  const memo = new Map<number, number>();
  const visiting = new Set<number>();
  const depthOf = (id: number): number => {
    const m = memo.get(id);
    if (m !== undefined) return m;
    if (visiting.has(id)) return 0; // a loop would mean an unsolvable level
    visiting.add(id);
    let d = 1;
    for (const k of deps[id]) d = Math.max(d, 1 + depthOf(k));
    visiting.delete(id);
    memo.set(id, d);
    return d;
  };
  let depth = 0;
  for (const a of level.arrows) depth = Math.max(depth, depthOf(a.id));
  const n = level.arrows.length;
  return {
    arrows: n,
    free,
    freeRatio: n ? free / n : 0,
    depth,
    holes: level.cellCount - cells,
    avgLen: n ? cells / n : 0,
    maxDeps,
  };
}

/** Checks the invariants every level must respect. Returns a list of problems. */
export function validateLevel(level: Level): string[] {
  const problems: string[] = [];
  const seen = new Int16Array(level.w * level.h).fill(-1);
  for (const a of level.arrows) {
    if (a.vane ? a.cells.length !== 1 : a.cells.length < 2) problems.push(`arrow ${a.id}: ${a.vane ? 'a weathercock is one cell' : 'shorter than 2 cells'}`);
    for (let i = 0; i < a.cells.length; i++) {
      const c = a.cells[i];
      if (c < 0 || c >= level.w * level.h) problems.push(`arrow ${a.id}: cell off the board`);
      else if (seen[c] >= 0) problems.push(`arrow ${a.id}: cell shared with arrow ${seen[c]}`);
      else seen[c] = a.id;
      if (i > 0) {
        const p = a.cells[i - 1];
        const dx = (c % level.w) - (p % level.w);
        const dy = Math.floor(c / level.w) - Math.floor(p / level.w);
        if (Math.abs(dx) + Math.abs(dy) !== 1) problems.push(`arrow ${a.id}: cells not side by side`);
        if (i === a.cells.length - 1 && (dx !== DX[a.dir] || dy !== DY[a.dir])) {
          problems.push(`arrow ${a.id}: head does not point along its last segment`);
        }
      }
    }
  }
  // 2.0 PLAY: padlock pairs must be consistent.
  const byId = new Map<number, Arrow>();
  for (const a of level.arrows) byId.set(a.id, a);
  for (const a of level.arrows) {
    if (a.lock !== undefined) {
      const k = byId.get(a.lock);
      if (!k || k.key !== a.id) problems.push(`arrow ${a.id}: padlock without its key`);
      else if (k.lock !== undefined) problems.push(`arrow ${a.id}: key is locked itself`);
    }
    if (a.key !== undefined) {
      const l = byId.get(a.key);
      if (!l || l.lock !== a.id) problems.push(`arrow ${a.id}: key without its padlock`);
    }
    if (a.bomb !== undefined && a.fog) problems.push(`arrow ${a.id}: bomb and mystery at once`);
  }
  // The later kinds: one trouble per arrow; a ribbon ties two arrows that are not in each other's way.
  const geo = new Board(level);
  for (const a of level.arrows) {
    const later = [a.ice !== undefined, a.ribbon !== undefined, !!a.vane].filter(Boolean).length;
    if (later > 1 || (later && (a.lock !== undefined || a.key !== undefined || a.fog || a.bomb !== undefined))) problems.push(`arrow ${a.id}: two troubles at once`);
    if (a.ice !== undefined && (a.ice < 1 || a.ice > 2 || neighbours(geo.owner, level.w, level.h, a).length < a.ice)) problems.push(`arrow ${a.id}: ice that nobody can break`);
    if (a.ribbon !== undefined) {
      const t = byId.get(a.ribbon);
      if (!t || t.ribbon !== a.id || t === a) problems.push(`arrow ${a.id}: ribbon without its other end`);
      else if (!a.vane && geo.blockersOf(a.id).indexOf(t.id) >= 0) problems.push(`arrow ${a.id}: tied to an arrow in its own way`);
    }
  }
  if (level.arrows.some((a) => a.vane) && level.arrows.some((a) => a.bomb !== undefined)) problems.push('weathercock and bomb on one board');
  if (!problems.length && !vanesSafe(level)) problems.push('a weathercock can get stuck');
  if (!problems.length && !isSolvable(level)) problems.push('level cannot be solved');
  return problems;
}
