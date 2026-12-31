// 5.0: a board that is not the one being played: drawn by the same view as the game (so it looks exactly alike), off the
// screen, and copied from there into a picture, a page or a film. There is one, made when first needed.

import { Board } from './board';
import { ClayArrows } from './gl';
import { dprUpTo, lite } from './lite';
import { tileOf } from './stuffs';
import type { Level } from './types';
import { BoardView } from './view';
import type { Theme } from './view';

interface Stage {
  box: HTMLElement;
  under: HTMLCanvasElement;
  clay: HTMLCanvasElement;
  top: HTMLCanvasElement;
  view: BoardView;
}

let made: Stage | null = null;

function stage(): Stage {
  if (made) return made;
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;left:-20000px;top:0;pointer-events:none';
  const canvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
    box.append(c);
    return c;
  };
  const [under, clay, top] = [canvas(), canvas(), canvas()];
  document.body.append(box);
  const view = new BoardView(top, under, lite() ? null : new ClayArrows(clay, true, true));
  view.setInteractive(false);
  made = { box, under, clay, top, view };
  return made;
}

/** Waits until the relief of a slab is there (at most a moment: without it the slab is plain). */
export function ready(theme: Theme): Promise<void> {
  const s = theme.stuff;
  if (!s) return Promise.resolve();
  const names = [s.tile, ...(s.shine ? [s.tile + '-l'] : [])];
  return Promise.race([
    Promise.all(names.map((n) => new Promise<void>((go) => tileOf(n, go) && go()))).then(() => undefined),
    new Promise<void>((go) => window.setTimeout(go, 1500)),
  ]);
}

export interface Scene {
  view: BoardView;
  board: Board;
  level: Level;
  /** Lays the board as it is now over `g`, into the box of `w` x `h` whose corner is (x, y). */
  into(g: CanvasRenderingContext2D, x: number, y: number): void;
}

/** A board of `w` x `h` real pixels in the colours of `theme`. */
export function scene(level: Level, theme: Theme, mono: boolean, w: number, h: number): Scene {
  const s = stage();
  const dpr = dprUpTo(4);
  s.box.style.width = `${w / dpr}px`;
  s.box.style.height = `${h / dpr}px`;
  const board = new Board(level);
  s.view.rest(false);
  s.view.setTheme(theme, mono);
  s.view.load(level, board, { still: true });
  s.view.resize();
  s.view.paintNow();
  return {
    view: s.view,
    board,
    level,
    into(g, x, y) {
      for (const c of [s.under, s.clay, s.top]) if (c.width > 1) g.drawImage(c, x, y, w, h);
    },
  };
}

/** Gives the memory of its canvases back. */
export function strike(): void {
  made?.view.rest(true);
}
