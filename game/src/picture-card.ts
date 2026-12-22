// 2.1: the picture a player sends to a friend: the hidden picture painted halfway, the other half
// still under its arrows. What is it? The name of the game, the stars and the time, and one line
// of text in the player's language. Drawn on a canvas, always in the night colours.

import { clock } from './challenge';
import { BRAND } from './i18n';
import { shade, tilePath } from './picture-paint';
import { makePicture, picture } from './pictures';
import type { Picture } from './pictures';
import { DX, DY } from './types';
import type { Arrow } from './types';
import { THEMES } from './view';

export interface CardInfo {
  stars: number;
  /** 0 when unknown. */
  secs: number;
  /** Translated question under the picture. */
  line: string;
}

export const CARD_W = 1080;
export const CARD_H = 1350;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const STAR = 'm12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9L12 2.8Z';

/** Side of the picture that is painted: a slanted cut, always the same for a picture. */
function painted(p: Picture, x: number, y: number): boolean {
  const lean = p.id % 2 ? 1 : -1;
  return (y + 0.5) / p.h + (lean * ((x + 0.5) / p.w - 0.5)) * 0.8 > 0.5;
}

/** An arrow lying on its tiles, with the proportions of the board (see BoardView.snake). */
function drawArrow(ctx: CanvasRenderingContext2D, a: Arrow, w: number, x0: number, y0: number, cs: number, color: string): void {
  const X = (c: number) => x0 + ((c % w) + 0.5) * cs;
  const Y = (c: number) => y0 + (Math.floor(c / w) + 0.5) * cs;
  const head = a.cells[a.cells.length - 1];
  const dx = DX[a.dir];
  const dy = DY[a.dir];
  const lw = cs * 0.27;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(X(a.cells[0]), Y(a.cells[0]));
  for (const c of a.cells) ctx.lineTo(X(c), Y(c));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(X(a.cells[0]), Y(a.cells[0]), lw * 0.78, 0, Math.PI * 2);
  ctx.fill();
  const bx = X(head) - dx * cs * 0.1;
  const by = Y(head) - dy * cs * 0.1;
  const half = cs * 0.31;
  ctx.beginPath();
  ctx.moveTo(X(head) + dx * cs * 0.42, Y(head) + dy * cs * 0.42);
  ctx.lineTo(bx - dy * half, by + dx * half);
  ctx.lineTo(bx + dy * half, by - dx * half);
  ctx.closePath();
  ctx.lineWidth = cs * 0.07;
  ctx.fill();
  ctx.stroke();
}

/** Biggest font size (at most `max`) at which the text fits in `room`. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, max: number, room: number): number {
  let size = max;
  for (; size > 24; size -= 2) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    if (ctx.measureText(text).width <= room) break;
  }
  return size;
}

export function pictureCard(id: number, info: CardInfo): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const p = picture(id) as Picture;
  const look = THEMES.dark;

  // Night, with the light of the picture coming through, in big soft pixels (they also keep the file small).
  const cy = 640;
  const px = 30;
  const m = parseInt(p.main.slice(1), 16);
  const top = [27, 34, 80];
  const low = [9, 12, 27];
  for (let y = 0; y < CARD_H; y += px) {
    for (let x = 0; x < CARD_W; x += px) {
      const v = y / CARD_H;
      const d = Math.hypot(x + px / 2 - CARD_W / 2, (y + px / 2 - cy) * 0.94) / 610;
      const g = d < 1 ? 0.36 * (1 - d) * (1 - d) * (1 + 2 * d) : 0;
      const mix = (k: number, c: number) => Math.round((top[k] + (low[k] - top[k]) * v) * (1 - g) + c * g);
      ctx.fillStyle = `rgb(${mix(0, m >> 16)},${mix(1, (m >> 8) & 255)},${mix(2, m & 255)})`;
      ctx.fillRect(x, y, px, px);
    }
  }

  // The board: arrows of one side are gone and have left their colours behind.
  const level = makePicture(id);
  const cs = Math.min(940 / p.w, 830 / p.h, 74);
  const x0 = (CARD_W - p.w * cs) / 2;
  const y0 = cy - (p.h * cs) / 2;
  const color = new Uint8Array(p.cells.length);
  const stay: Arrow[] = [];
  for (const a of level.arrows) {
    let n = 0;
    for (const c of a.cells) if (painted(p, c % p.w, Math.floor(c / p.w))) n++;
    if (n * 2 > a.cells.length) for (const c of a.cells) color[c] = 1;
    else stay.push(a);
  }
  const gap = cs * 0.045;
  const size = cs - 2 * gap;
  for (let pass = 0; pass < 2; pass++) {
    for (let c = 0; c < p.cells.length; c++) {
      if (!p.cells[c]) continue;
      const own = p.colors[p.cells[c] - 1];
      ctx.fillStyle = color[c] ? (pass ? own : shade(own, 0.8)) : pass ? look.tile : look.edge;
      ctx.beginPath();
      tilePath(ctx, x0 + (c % p.w) * cs + gap, y0 + Math.floor(c / p.w) * cs + gap + (pass ? 0 : cs * 0.07), size, size, cs * 0.2);
      ctx.fill();
    }
  }
  for (const a of stay) drawArrow(ctx, a, p.w, x0, y0 + cs * 0.075, cs, look.shadow);
  for (const a of stay) drawArrow(ctx, a, p.w, x0, y0, cs, look.ink);

  // The name of the game.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = look.ink;
  const spaced = ctx as unknown as { letterSpacing?: string };
  if (spaced.letterSpacing !== undefined) spaced.letterSpacing = '14px';
  ctx.font = `900 92px ${FONT}`;
  ctx.fillText(BRAND.toUpperCase(), CARD_W / 2 + 7, 146);
  if (spaced.letterSpacing !== undefined) spaced.letterSpacing = '0px';

  // A question mark, like on the hidden pictures of the game.
  const qx = x0 + p.w * cs * (p.id % 2 ? 0.02 : 0.98);
  const qy = y0 + Math.min(40, p.h * cs * 0.1);
  ctx.save();
  ctx.translate(Math.max(110, Math.min(CARD_W - 110, qx)), Math.max(262, qy));
  ctx.rotate(p.id % 2 ? -0.16 : 0.16);
  ctx.shadowColor = 'rgba(4,6,18,0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  const gold = ctx.createLinearGradient(0, -74, 0, 74);
  gold.addColorStop(0, '#FFD973');
  gold.addColorStop(1, '#FFB23E');
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#231700';
  ctx.font = `900 104px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 8);
  ctx.restore();

  // Stars and time to beat.
  const rowY = 1140;
  const star = new Path2D(STAR);
  const withTime = info.secs > 0;
  const time = withTime ? clock(info.secs) : '';
  ctx.font = `800 58px ${FONT}`;
  const timeW = withTime ? ctx.measureText(time).width + 62 + 46 : 0;
  let x = CARD_W / 2 - (3 * 76 + timeW) / 2;
  for (let k = 1; k <= 3; k++) {
    ctx.save();
    ctx.translate(x, rowY - 36);
    ctx.scale(3, 3);
    ctx.fillStyle = k <= info.stars ? '#FFC24A' : 'rgba(255,255,255,0.16)';
    ctx.fill(star);
    ctx.restore();
    x += 76;
  }
  if (withTime) {
    x += 46;
    ctx.strokeStyle = '#AEB9DE';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x + 22, rowY + 1, 21, 0, Math.PI * 2);
    ctx.moveTo(x + 22, rowY - 11);
    ctx.lineTo(x + 22, rowY + 1);
    ctx.lineTo(x + 30, rowY + 7);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E8ECFA';
    ctx.fillText(time, x + 60, rowY + 3);
  }

  // The question.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  const big = fit(ctx, info.line, 850, 72, CARD_W - 120);
  ctx.font = `850 ${big}px ${FONT}`;
  ctx.fillText(info.line, CARD_W / 2, 1268);
  return canvas;
}
