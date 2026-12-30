// 2.0 PLAY: the little glyphs drawn on special arrows (padlock, key, bomb, "?"), and the same
// drawings as SVG for the tutorial cards. Plain canvas calls, no allocation beyond the path.

/** One tint per padlock/key pair, so a key and its padlock are easy to match. */
export const TINTS = ['#F2B441', '#3FC7BD', '#C58CF2'] as const;
const INK = '#1B1B24';

/**
 * 5.0: the marks are small clay pictures (tools/toys/marks.py: the signs of the game, a padlock and its key in one of the
 * three colours). Until they are loaded, or if one is missing, the drawings below stand in.
 */
const PICS = new Map<string, HTMLImageElement>();
const ROOMY = ['lock-0', 'lock-1', 'lock-2', 'unlock-0', 'unlock-1', 'unlock-2', 'key-0', 'key-1', 'key-2', 'bomb', 'bomb-hot', 'mystery'];
const waiting = new Set<() => void>();
/** Loads the marks once; `then` runs when they are there (the board draws itself again). */
export function loadMarks(then: () => void): void {
  if (typeof Image === 'undefined') return;
  if (PICS.size && !waiting.size) return; // they are there
  waiting.add(then);
  if (PICS.size) return;
  let left = ROOMY.length;
  for (const n of ROOMY) {
    const i = new Image();
    i.decoding = 'async';
    i.onload = i.onerror = () => {
      if (--left) return;
      for (const f of waiting) f();
      waiting.clear();
    };
    i.src = `assets/pics/i/m/${n}.webp`;
    PICS.set(n, i);
  }
}
/** Draws a mark `size` pixels wide with the point (ax, ay) of its picture (0 to 1) at the middle. False: not loaded. */
function mark(ctx: CanvasRenderingContext2D, name: string, size: number, ax = 0.5, ay = 0.5): boolean {
  const i = PICS.get(name);
  if (!i || !i.complete || !i.naturalWidth) return false;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(i, -ax * size, -ay * size, size, size);
  return true;
}
const nth = (tint: string): number => Math.max(0, (TINTS as readonly string[]).indexOf(tint));
/** The small ivory button under a padlock or a key, with a rim in the colour of the pair: it stands out on every arrow. */
function button(ctx: CanvasRenderingContext2D, r: number, tint: string): void {
  ctx.fillStyle = 'rgba(8, 10, 26, 0.45)';
  ctx.beginPath();
  ctx.arc(0, r * 0.16, r * 1.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.45, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(1, '#E4E0F2');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.02, 0, Math.PI * 2);
  ctx.fill();
}
/** A number on a mark: white, with a dark line around it. */
function count(ctx: CanvasRenderingContext2D, text: string, size: number, line: string): void {
  ctx.font = `900 ${Math.round(size)}px Nunito, system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.26;
  ctx.strokeStyle = line;
  ctx.strokeText(text, 0, size * 0.06);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(text, 0, size * 0.06);
}

/**
 * 4.0.2: the round badge under a padlock or a key: a white rim and a little shade around the disc of its tint, so
 * that it stands out on an arrow of the same colour (a gold padlock on a yellow arrow was hard to find on a dense board).
 */
function badge(ctx: CanvasRenderingContext2D, r: number, tint: string): void {
  ctx.fillStyle = 'rgba(8, 10, 26, 0.5)';
  ctx.beginPath();
  ctx.arc(0, r * 0.14, r * 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPadlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  tint: string,
  open: number,
  wiggle: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wiggle);
  const kind = (open < 0.5 ? 'lock-' : 'unlock-') + nth(tint);
  if (PICS.get(kind)?.naturalWidth) {
    button(ctx, r, tint);
    mark(ctx, kind, r * 1.85, 0.5, 0.52);
    ctx.restore();
    return;
  }
  badge(ctx, r, tint);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = Math.max(1.7, r * 0.18);
  ctx.lineCap = 'round';
  // shackle
  const lift = open * r * 0.22;
  ctx.beginPath();
  ctx.arc(0, -r * 0.1 - lift, r * 0.3, Math.PI, Math.PI * 2);
  ctx.moveTo(r * 0.3, -r * 0.1 - lift);
  ctx.lineTo(r * 0.3, r * 0.02);
  if (open < 0.5) {
    ctx.moveTo(-r * 0.3, -r * 0.1 - lift);
    ctx.lineTo(-r * 0.3, r * 0.02);
  }
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.rect(-r * 0.46, -r * 0.02, r * 0.92, r * 0.62);
  ctx.fill();
  ctx.restore();
}

/** 3.0: a note, `s` pixels high, its middle at x, y; `pair`: two notes under one beam. `edge`: a thin line around it. */
export function drawNote(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, edge: string, pair: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  const head = (hx: number, hy: number) => {
    ctx.moveTo(hx + 0.2, hy);
    ctx.ellipse(hx, hy, 0.2, 0.145, -0.35, 0, Math.PI * 2);
  };
  if (pair) {
    head(-0.33, 0.36);
    head(0.27, 0.26);
    ctx.moveTo(-0.24, 0.33);
    ctx.lineTo(-0.24, -0.36);
    ctx.lineTo(0.46, -0.48);
    ctx.lineTo(0.46, 0.23);
    ctx.lineTo(0.36, 0.23);
    ctx.lineTo(0.36, -0.25);
    ctx.lineTo(-0.14, -0.165);
    ctx.lineTo(-0.14, 0.33);
    ctx.closePath();
  } else {
    head(-0.1, 0.35);
    ctx.moveTo(-0.01, 0.32);
    ctx.lineTo(-0.01, -0.5);
    ctx.lineTo(0.08, -0.5);
    ctx.bezierCurveTo(0.11, -0.28, 0.42, -0.2, 0.31, 0.12);
    ctx.bezierCurveTo(0.31, -0.06, 0.2, -0.14, 0.09, -0.17);
    ctx.lineTo(0.09, 0.32);
    ctx.closePath();
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.14;
  ctx.strokeStyle = edge;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawKey(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tint: string): void {
  ctx.save();
  ctx.translate(x, y);
  if (PICS.get('key-' + nth(tint))?.naturalWidth) {
    button(ctx, r, tint);
    mark(ctx, 'key-' + nth(tint), r * 1.75);
    ctx.restore();
    return;
  }
  ctx.rotate(-0.6);
  badge(ctx, r, tint);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.7, r * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.3, 0, r * 0.22, 0, Math.PI * 2);
  ctx.moveTo(-r * 0.08, 0);
  ctx.lineTo(r * 0.52, 0);
  ctx.moveTo(r * 0.3, 0);
  ctx.lineTo(r * 0.3, r * 0.26);
  ctx.moveTo(r * 0.52, 0);
  ctx.lineTo(r * 0.52, r * 0.22);
  ctx.stroke();
  ctx.restore();
}

export function drawBomb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  count_: number,
  hot: boolean,
  danger: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  if (PICS.get('bomb')?.naturalWidth) {
    ctx.fillStyle = hot ? 'rgba(255, 70, 90, 0.42)' : 'rgba(8, 10, 26, 0.42)';
    ctx.beginPath();
    ctx.arc(0, r * (hot ? 0 : 0.1), r * (hot ? 1.42 : 1.14), 0, Math.PI * 2);
    ctx.fill();
    mark(ctx, hot ? 'bomb-hot' : 'bomb', r * 2.82, 0.415, 0.59); // its ball is around the point, as wide as the disc was
    count(ctx, String(count_), r * 1.16, hot ? '#8E1026' : '#23263C');
    ctx.restore();
    return;
  }
  ctx.fillStyle = hot ? danger : '#2A2A38';
  ctx.strokeStyle = hot ? '#FFFFFF' : '#9AA3C7';
  ctx.lineWidth = Math.max(1.5, r * 0.13);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // fuse
  ctx.strokeStyle = hot ? '#FFFFFF' : '#FFB347';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(r * 0.62, -r * 0.72);
  ctx.quadraticCurveTo(r * 0.95, -r * 0.95, r * 1.12, -r * 0.7);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(r * 1.15)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(count_), 0, r * 0.06);
  ctx.restore();
}

export function drawQuestion(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  if (mark(ctx, 'mystery', r * 2.5)) {
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#D5DAF0';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = `800 ${Math.round(r * 1.35)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, r * 0.06);
  ctx.restore();
}

/** 2.1: a small pointing hand, the tip of its finger at (x, y): the very first level shows where to tap. */
export function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const k = size / 24;
  const shape = () => {
    ctx.beginPath();
    // finger, three folded fingers, thumb, palm
    for (const [px, py, w, h, r] of [
      [-2.4, 0, 4.8, 15, 2.4],
      [1.6, 8.2, 4.4, 9, 2.2],
      [5.4, 9.4, 4.2, 9, 2.1],
      [8.8, 11, 3.8, 8, 1.9],
      [-2.4, 11, 15, 12.6, 5.2],
      [-7.2, 11.6, 7.6, 5, 2.5],
    ] as const) {
      const a = px * k;
      const b = py * k;
      if (typeof ctx.roundRect === 'function') ctx.roundRect(a, b, w * k, h * k, r * k);
      else ctx.rect(a, b, w * k, h * k);
    }
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.lineJoin = 'round';
  shape();
  ctx.strokeStyle = '#1B2140';
  ctx.lineWidth = 3.4 * k;
  ctx.stroke();
  shape();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  // the folds between the fingers
  ctx.strokeStyle = 'rgba(27,33,64,0.28)';
  ctx.lineWidth = 1.1 * k;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const fx of [2, 5.7, 9.1]) {
    ctx.moveTo(fx * k, 12.4 * k);
    ctx.lineTo(fx * k, 15.6 * k);
  }
  ctx.stroke();
  ctx.restore();
}
