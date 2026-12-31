// 5.0: a board drawn small: as the picture of a board that waits to be played, and as the little map of a very big one.

import { DX, DY } from './types';
import type { Arrow, Level } from './types';

export interface MiniInk {
  /** By the way they point: up, right, down, left. */
  dirs: readonly string[];
  /** The slab they lie on, and its edge. */
  plate: string;
  edge: string;
  /** The arrow of gold, and all others beside it. */
  gold?: number;
  quiet?: string;
}

/** Draws the arrows (`gone` ones are left out) into a box of `w`×`h` points, `k` pixels each. */
export function drawMini(g: CanvasRenderingContext2D, level: Level, w: number, h: number, k: number, ink: MiniInk, gone?: ReadonlySet<number>): void {
  const pad = 0.55;
  const cell = Math.min(w / (level.w + 2 * pad), h / (level.h + 2 * pad));
  const ox = (w - cell * level.w) / 2;
  const oy = (h - cell * level.h) / 2;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, w, h);
  // the slab follows the outline of the board
  const cells = new Set<number>();
  for (const a of level.arrows) for (const c of a.cells) cells.add(c);
  const slab = new Path2D();
  cells.forEach((c) => slab.rect(ox + (c % level.w) * cell, oy + Math.floor(c / level.w) * cell, cell, cell));
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.fillStyle = g.strokeStyle = ink.edge;
  g.lineWidth = cell * 0.9;
  g.stroke(slab);
  g.fillStyle = g.strokeStyle = ink.plate;
  g.lineWidth = cell * 0.62;
  g.stroke(slab);
  g.fill(slab);
  const line = (a: Arrow, tone: string, wide: number): void => {
    const n = a.cells.length;
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const x = ox + ((a.cells[i] % level.w) + 0.5) * cell;
      const y = oy + (Math.floor(a.cells[i] / level.w) + 0.5) * cell;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    // a weathercock points where the board would say (every arrow gone has turned it), with a short tail
    const d = a.vane ? (((a.dir + (gone?.size ?? 0)) & 3) as Arrow['dir']) : a.dir;
    if (a.vane) g.lineTo(ox + ((a.cells[0] % level.w) + 0.5 - DX[d] * 0.34) * cell, oy + (Math.floor(a.cells[0] / level.w) + 0.5 - DY[d] * 0.34) * cell);
    g.strokeStyle = g.fillStyle = tone;
    g.lineWidth = Math.max(0.7, cell * wide);
    g.stroke();
    if (cell < 2.4) return;
    const c = a.cells[n - 1];
    const x = ox + ((c % level.w) + 0.5) * cell;
    const y = oy + (Math.floor(c / level.w) + 0.5) * cell;
    const [dx, dy] = [DX[d], DY[d]];
    g.beginPath();
    g.moveTo(x + dx * cell * 0.46, y + dy * cell * 0.46);
    g.lineTo(x - dx * cell * 0.08 - dy * cell * 0.34, y - dy * cell * 0.08 + dx * cell * 0.34);
    g.lineTo(x - dx * cell * 0.08 + dy * cell * 0.34, y - dy * cell * 0.08 - dx * cell * 0.34);
    g.closePath();
    g.fill();
  };
  let gold: Arrow | null = null;
  for (const a of level.arrows) {
    if (gone?.has(a.id)) continue;
    if (a.id === ink.gold) {
      gold = a;
      continue;
    }
    line(a, ink.gold !== undefined && ink.gold >= 0 ? ink.quiet ?? '#8291CE' : ink.dirs[a.dir], 0.3);
  }
  if (gold) {
    g.globalAlpha = 0.35;
    line(gold, '#FFD861', 0.7);
    g.globalAlpha = 1;
    line(gold, '#FFB81F', 0.36);
  }
}

/** A canvas that shows a board; its size comes from the style sheet. */
export function paintMini(c: HTMLCanvasElement, level: Level, ink: MiniInk, gone?: ReadonlySet<number>): void {
  const k = Math.min(3, window.devicePixelRatio || 1);
  const [w, h] = [c.clientWidth || 160, c.clientHeight || 220];
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d');
  if (g) drawMini(g, level, w, h, k, ink, gone);
}
