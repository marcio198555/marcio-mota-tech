// 2.0 PLAY: the little glyphs drawn on special arrows (padlock, key, bomb, "?"), and the same
// drawings as SVG for the tutorial cards. Plain canvas calls, no allocation beyond the path.

/** One tint per padlock/key pair, so a key and its padlock are easy to match. */
export const TINTS = ['#F2B441', '#3FC7BD', '#C58CF2'] as const;
const INK = '#1B1B24';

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
  count: number,
  hot: boolean,
  danger: string,
): void {
  ctx.save();
  ctx.translate(x, y);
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
  ctx.fillText(String(count), 0, r * 0.06);
  ctx.restore();
}

export function drawQuestion(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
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

// ---- drawings for the tutorial cards (SVG, 160 x 64) ------------------------------------------

const ARROW = (x: number, y: number, c: string, extra = ''): string =>
  `<path d="M${x} ${y}h30" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"${extra}/><path d="M${x + 28} ${y - 9}l13 9l-13 9z" fill="${c}"/>`;

export const TUTORIAL_ART: Record<'lock' | 'fog' | 'bomb', string> = {
  lock:
    `<svg viewBox="0 0 160 64" class="play-art" aria-hidden="true">${ARROW(14, 18, '#FFD166')}` +
    `<circle cx="29" cy="18" r="11" fill="${TINTS[0]}"/><rect x="23" y="17" width="12" height="9" fill="${INK}"/><path d="M25 17v-3a4 4 0 0 1 8 0v3" stroke="${INK}" stroke-width="2.5" fill="none"/>` +
    `${ARROW(100, 48, '#58C4FF')}<circle cx="115" cy="48" r="11" fill="${TINTS[0]}"/><circle cx="111" cy="48" r="3.5" stroke="${INK}" stroke-width="2.4" fill="none"/><path d="M114 48h9m-4 0v4m-4-4v3" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
    `<path d="M104 40C90 30 70 24 48 20" stroke="${TINTS[0]}" stroke-width="2.5" stroke-dasharray="4 4" fill="none"/></svg>`,
  fog:
    `<svg viewBox="0 0 160 64" class="play-art" aria-hidden="true"><path d="M16 32h38" stroke="#8C95B8" stroke-width="10" stroke-linecap="round"/>` +
    `<circle cx="35" cy="32" r="11" fill="#D5DAF0"/><text x="35" y="38" text-anchor="middle" font-size="16" font-weight="800" fill="#1B1B24" font-family="system-ui,sans-serif">?</text>` +
    `<path d="M70 32h14" stroke="#9AA3C7" stroke-width="3" stroke-dasharray="3 4"/><path d="M84 27l6 5l-6 5" stroke="#9AA3C7" stroke-width="3" fill="none"/>` +
    `<path d="M106 32h30" stroke="#5FE3A1" stroke-width="10" stroke-linecap="round"/><path d="M134 22l14 10l-14 10z" fill="#5FE3A1"/></svg>`,
  bomb:
    `<svg viewBox="0 0 160 64" class="play-art" aria-hidden="true"><circle cx="38" cy="34" r="20" fill="#FF4558" stroke="#fff" stroke-width="3"/>` +
    `<path d="M52 18q10-10 18 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<text x="38" y="42" text-anchor="middle" font-size="22" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">3</text>` +
    `<path d="M80 32h14" stroke="#9AA3C7" stroke-width="3" stroke-dasharray="3 4"/>${ARROW(104, 32, '#FFD166')}</svg>`,
};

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
