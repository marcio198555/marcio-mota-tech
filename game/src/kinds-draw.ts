// How the three later kinds of arrow look on the flat board and on the cards: a block of clear ice, a satin ribbon with
// a bow, a brass pivot with the arc that shows the next turn. Every one has a shape of its own, not only a colour.

export type Pt = readonly [number, number];

/** The same small numbers for the same arrow, every frame. */
const rnd = (seed: number): number => {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const trace = (g: CanvasRenderingContext2D, pts: readonly Pt[]): void => {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  if (pts.length === 1) g.lineTo(pts[0][0] + 0.01, pts[0][1]);
};

/**
 * A block of ice along the cells of an arrow: the arrow shows through it. `left` cracks are still needed (that many
 * diamonds sit on it, and a block that needs two has a double rim); `done` cracks are already in it.
 */
export function drawIce(g: CanvasRenderingContext2D, pts: readonly Pt[], cs: number, left: number, done: number, seed: number, pop = 0): void {
  g.save();
  g.lineCap = 'square';
  g.lineJoin = 'round';
  const wide = cs * (0.94 + 0.08 * pop);
  const coat = (width: number, style: string, ox = 0, oy = 0) => {
    g.translate(ox, oy);
    g.lineWidth = width;
    g.strokeStyle = style;
    trace(g, pts);
    g.stroke();
    g.translate(-ox, -oy);
  };
  // its shadow, the deep blue rim, the clear body, and light from the upper left
  coat(wide, 'rgba(4,18,48,0.34)', cs * 0.05, cs * 0.14);
  coat(wide, 'rgba(46,128,214,0.55)', 0, cs * 0.075); // its thickness: the side one sees below the face
  coat(wide, 'rgba(198,236,255,0.62)');
  coat(wide - cs * 0.11, 'rgba(120,196,255,0.20)');
  coat(wide * 0.56, 'rgba(236,250,255,0.14)', -cs * 0.05, -cs * 0.07);
  if (left > 1) coat(wide - cs * 0.2, 'rgba(96,170,240,0.16)');
  g.lineCap = 'round';
  g.lineWidth = Math.max(1, cs * 0.055);
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  // the shine: one bright stroke on every end of the block
  for (const [x, y] of pts.length > 1 ? [pts[0], pts[pts.length - 1]] : [pts[0]]) {
    g.beginPath();
    g.moveTo(x - cs * 0.34, y - cs * 0.14);
    g.quadraticCurveTo(x - cs * 0.34, y - cs * 0.34, x - cs * 0.14, y - cs * 0.35);
    g.stroke();
  }
  // facets: two slanting lights on every other cell, as light stands inside clear ice
  for (let i = 0; i < pts.length; i += 2) {
    const [x, y] = pts[i];
    for (const [dx, long, wd] of [[-0.14, 0.24, 0.085], [0.07, 0.13, 0.04]] as const) {
      g.strokeStyle = 'rgba(255,255,255,0.62)';
      g.lineWidth = Math.max(0.8, cs * wd);
      g.beginPath();
      g.moveTo(x + cs * (dx - long / 2), y + cs * long * 0.6);
      g.lineTo(x + cs * (dx + long / 2), y - cs * long * 0.6);
      g.stroke();
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < pts.length; i++) {
    g.beginPath();
    g.arc(pts[i][0] + (rnd(seed + i) - 0.5) * cs * 0.6, pts[i][1] + (rnd(seed + i + 9) - 0.5) * cs * 0.6, cs * 0.028, 0, Math.PI * 2);
    g.fill();
  }
  // cracks: a jagged star from a point of the block, one for every neighbour that has left
  for (let c = 0; c < done; c++) {
    const p = pts[Math.floor(rnd(seed * 3 + c) * pts.length)];
    const x = p[0] + (c ? cs * 0.14 : -cs * 0.1);
    const y = p[1] + (c ? -cs * 0.1 : cs * 0.08);
    for (let k = 0; k < 4; k++) {
      let a = (k / 4) * Math.PI * 2 + rnd(seed + c * 7 + k) * 1.2;
      let px = x;
      let py = y;
      g.beginPath();
      g.moveTo(px, py);
      for (let s = 0; s < 3; s++) {
        a += (rnd(seed + k * 5 + s + c) - 0.5) * 1.4;
        px += Math.cos(a) * cs * 0.13;
        py += Math.sin(a) * cs * 0.13;
        g.lineTo(px, py);
      }
      g.lineWidth = Math.max(1.4, cs * 0.07);
      g.strokeStyle = 'rgba(30,80,150,0.55)';
      g.stroke();
      g.lineWidth = Math.max(0.8, cs * 0.032);
      g.strokeStyle = '#FFFFFF';
      g.stroke();
    }
  }
  // the count: one diamond of ice for every crack still needed
  const mid = pts[(pts.length - 1) >> 1];
  const r = Math.max(4, cs * 0.15);
  for (let i = 0; i < left; i++) {
    const x = mid[0] + (i - (left - 1) / 2) * r * 2.3;
    const y = mid[1] + cs * 0.3;
    g.beginPath();
    g.moveTo(x, y - r * 1.25);
    g.lineTo(x + r, y);
    g.lineTo(x, y + r * 1.25);
    g.lineTo(x - r, y);
    g.closePath();
    g.fillStyle = '#FFFFFF';
    g.strokeStyle = '#1F6FC4';
    g.lineWidth = Math.max(1.2, r * 0.36);
    g.fill();
    g.stroke();
  }
  g.restore();
}

/** The block has burst: splinters fly off every cell. `u` 0..1. */
export function drawShards(g: CanvasRenderingContext2D, pts: readonly Pt[], cs: number, u: number, seed: number): void {
  if (u >= 1) return;
  g.save();
  g.globalAlpha = 1 - u * u;
  for (let i = 0; i < pts.length; i++) {
    for (let k = 0; k < 7; k++) {
      const q = seed + i * 13 + k;
      const a = (k / 7) * Math.PI * 2 + rnd(q) * 0.9;
      const far = cs * (0.3 + (0.5 + rnd(q + 1) * 0.9) * (1 - (1 - u) * (1 - u)));
      const x = pts[i][0] + Math.cos(a) * far;
      const y = pts[i][1] + Math.sin(a) * far + cs * 0.9 * u * u;
      const r = cs * (0.07 + rnd(q + 2) * 0.12) * (1 - u * 0.5);
      const t = a + u * (rnd(q + 3) - 0.5) * 12;
      g.beginPath();
      g.moveTo(x + Math.cos(t) * r * 1.5, y + Math.sin(t) * r * 1.5);
      g.lineTo(x + Math.cos(t + 2.2) * r, y + Math.sin(t + 2.2) * r);
      g.lineTo(x + Math.cos(t + 4.1) * r, y + Math.sin(t + 4.1) * r);
      g.closePath();
      g.fillStyle = k % 3 ? 'rgba(200,236,255,0.9)' : '#FFFFFF';
      g.strokeStyle = 'rgba(70,140,220,0.7)';
      g.lineWidth = 1;
      g.fill();
      g.stroke();
    }
  }
  g.restore();
}

/**
 * The ribbon between two cells that lie side by side: a satin band over both arrows and a bow in the middle. `open` 0..1:
 * the bow comes undone and the two halves fall away.
 */
export function drawRibbon(g: CanvasRenderingContext2D, a: Pt, b: Pt, cs: number, open = 0): void {
  if (open >= 1) return;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const deep = '#A81856';
  const satin = '#F0428A';
  const light = '#FFC2DA';
  g.save();
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  g.rotate(ang);
  g.globalAlpha = 1 - open * open;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // the band: from arrow to arrow, with a turn around each
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * open * cs * 0.55, open * open * cs * 0.6);
    g.rotate(s * open * 0.8);
    for (const [w, c] of [[0.2, deep], [0.13, satin], [0.035, light]] as const) {
      g.lineWidth = Math.max(1, cs * w);
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(s * len, 0);
      g.stroke();
      g.beginPath();
      g.ellipse(s * len, 0, cs * 0.1, cs * 0.21, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }
  // the bow, upright on the screen whichever way the band lies
  g.rotate(-ang);
  const loop = Math.max(5, cs * 0.36) * (1 - open);
  g.translate(0, open * cs * 0.3);
  const shape = (s: number) => {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(s * loop * 0.5, -loop * 1.25, s * loop * 1.7, -loop * 0.9, s * loop * 1.35, 0);
    g.bezierCurveTo(s * loop * 1.5, loop * 0.75, s * loop * 0.6, loop * 0.6, 0, 0);
    g.closePath();
  };
  // the two tails
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(s * cs * 0.06, cs * (0.18 + open * 0.2), s * cs * (0.2 + open * 0.15), cs * (0.3 + open * 0.25));
    g.lineWidth = Math.max(2, cs * 0.11);
    g.strokeStyle = deep;
    g.stroke();
    g.lineWidth = Math.max(1, cs * 0.06);
    g.strokeStyle = satin;
    g.stroke();
  }
  for (const s of [-1, 1]) {
    if (loop < 0.5) break;
    shape(s);
    const f = g.createLinearGradient(0, -loop, 0, loop * 0.7);
    f.addColorStop(0, light);
    f.addColorStop(0.45, satin);
    f.addColorStop(1, deep);
    g.fillStyle = f;
    g.strokeStyle = deep;
    g.lineWidth = Math.max(1, cs * 0.045);
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.ellipse(0, 0, cs * 0.085, cs * 0.1, 0, 0, Math.PI * 2);
  g.fillStyle = satin;
  g.strokeStyle = deep;
  g.lineWidth = Math.max(1, cs * 0.045);
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(-cs * 0.025, -cs * 0.035, cs * 0.028, 0, Math.PI * 2);
  g.fillStyle = '#FFFFFF';
  g.fill();
  g.restore();
}

/**
 * The weathercock's brass: a ring around the cell with the arc that shows where the head goes next (a quarter on, the way
 * a clock turns), and the pin through the arrow. `ang` is where the head points now, in radians.
 */
export function drawBrass(g: CanvasRenderingContext2D, x: number, y: number, cs: number, ang: number, glint: number): void {
  g.save();
  g.lineCap = 'round';
  const gold = g.createLinearGradient(x - cs * 0.5, y - cs * 0.5, x + cs * 0.5, y + cs * 0.5);
  gold.addColorStop(0, '#FFF3C4');
  gold.addColorStop(0.35, '#F2C45A');
  gold.addColorStop(0.7, '#B9842A');
  gold.addColorStop(1, '#F7D57C');
  // the arc: from just past the head to just short of the next quarter, with its own little point
  const R = cs * 0.54;
  const from = ang + 0.38;
  const to = ang + Math.PI / 2 - 0.12;
  const arc = () => {
    g.beginPath();
    g.arc(x, y, R, from, to);
  };
  const tip = () => {
    const tx = x + Math.cos(to) * R;
    const ty = y + Math.sin(to) * R;
    const dir = to + Math.PI / 2;
    const k = cs * 0.2;
    g.beginPath();
    g.moveTo(tx + Math.cos(dir) * k, ty + Math.sin(dir) * k);
    g.lineTo(tx + Math.cos(dir + 2.3) * k, ty + Math.sin(dir + 2.3) * k);
    g.lineTo(tx + Math.cos(dir - 2.3) * k, ty + Math.sin(dir - 2.3) * k);
    g.closePath();
  };
  g.strokeStyle = 'rgba(40,22,0,0.55)';
  g.lineWidth = Math.max(3.2, cs * 0.17);
  arc();
  g.stroke();
  tip();
  g.lineWidth = Math.max(1.5, cs * 0.06);
  g.stroke();
  g.strokeStyle = g.fillStyle = gold;
  g.lineWidth = Math.max(2, cs * 0.105);
  arc();
  g.stroke();
  tip();
  g.fill();
  // four brass studs: the places the head can point at
  for (let i = 0; i < 4; i++) {
    const s = ang + Math.PI * (0.25 + i * 0.5) + Math.PI;
    if (i === 1 || i === 2) {
      g.beginPath();
      g.arc(x + Math.cos(s) * R, y + Math.sin(s) * R, Math.max(1.2, cs * 0.045), 0, Math.PI * 2);
      g.fill();
    }
  }
  // the pin
  const r = Math.max(3, cs * 0.15);
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = Math.max(1, cs * 0.035);
  g.strokeStyle = '#6E4A10';
  g.stroke();
  g.beginPath();
  g.arc(x - r * 0.32, y - r * 0.34, r * 0.26, 0, Math.PI * 2);
  g.fillStyle = '#FFFFFF';
  g.fill();
  if (glint > 0) {
    const k = cs * 0.3 * Math.sin(glint * Math.PI);
    const gx = x + Math.cos(ang - 2.4) * R * 0.8;
    const gy = y + Math.sin(ang - 2.4) * R * 0.8;
    g.strokeStyle = '#FFFDF0';
    g.lineWidth = Math.max(1, cs * 0.04);
    g.beginPath();
    g.moveTo(gx - k, gy);
    g.lineTo(gx + k, gy);
    g.moveTo(gx, gy - k);
    g.lineTo(gx, gy + k);
    g.stroke();
  }
  g.restore();
}
