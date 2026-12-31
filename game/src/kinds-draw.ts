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
 * A thick block of ice along the cells of an arrow: bright rim above and left, a dark one below, the arrow's own colour
 * clearly inside. `left` cracks are still needed (that many diamonds sit on it, two have a second rim), `done` white
 * stars are in it already. `glint` 0..1: a cold light passes over it (-1: none).
 */
export function drawIce(g: CanvasRenderingContext2D, pts: readonly Pt[], cs: number, left: number, done: number, seed: number, pop = 0, glint = -1): void {
  g.save();
  g.lineCap = 'square';
  g.lineJoin = 'round';
  const wide = cs * (0.94 + 0.08 * pop);
  const edge = Math.max(1.2, cs * 0.075);
  const coat = (width: number, style: string | CanvasGradient, ox = 0, oy = 0) => {
    g.translate(ox, oy);
    g.lineWidth = width;
    g.strokeStyle = style;
    trace(g, pts);
    g.stroke();
    g.translate(-ox, -oy);
  };
  // from the ground up: shadow, the dark underside, the bright rim (up and left), then the clear face inside them
  coat(wide, 'rgba(2,12,36,0.34)', cs * 0.07, cs * 0.17);
  coat(wide, 'rgba(22,82,160,0.72)', cs * 0.035, cs * 0.085);
  coat(wide, 'rgba(236,251,255,0.80)', -edge * 0.45, -edge * 0.55);
  g.globalCompositeOperation = 'source-over';
  coat(wide - edge * 1.7, 'rgba(96,190,255,0.30)', edge * 0.25, edge * 0.3);
  coat(wide * 0.52, 'rgba(214,244,255,0.10)', -cs * 0.04, -cs * 0.06);
  if (left > 1) coat(wide - cs * 0.24, 'rgba(60,140,235,0.14)');
  g.lineCap = 'round';
  // the shine on its corners
  g.lineWidth = Math.max(1, cs * 0.06);
  g.strokeStyle = '#FFFFFF';
  for (const [x, y] of pts.length > 1 ? [pts[0], pts[pts.length - 1]] : [pts[0]]) {
    g.beginPath();
    g.moveTo(x - cs * 0.34, y - cs * 0.14);
    g.quadraticCurveTo(x - cs * 0.34, y - cs * 0.34, x - cs * 0.14, y - cs * 0.35);
    g.stroke();
  }
  // two or three faint cracks deep inside, and air bubbles
  const inner = 2 + (seed % 2);
  g.lineWidth = Math.max(0.7, cs * 0.028);
  g.strokeStyle = 'rgba(240,252,255,0.55)';
  for (let c = 0; c < inner; c++) {
    const p = pts[Math.floor((c + 0.5) * pts.length / inner)];
    const x = p[0] + (rnd(seed + c * 31) - 0.5) * cs * 0.4;
    const y = p[1] + (rnd(seed + c * 37) - 0.5) * cs * 0.4;
    g.beginPath();
    g.moveTo(x - cs * 0.2, y + cs * 0.12);
    g.lineTo(x - cs * 0.04, y - cs * 0.02);
    g.lineTo(x + cs * 0.02, y + cs * 0.06);
    g.lineTo(x + cs * 0.18, y - cs * 0.13);
    g.stroke();
  }
  for (let i = 0; i < pts.length; i++) {
    for (let k = 0; k < 2; k++) {
      const q = seed + i * 5 + k * 17;
      const x = pts[i][0] + (rnd(q) - 0.5) * cs * 0.66;
      const y = pts[i][1] + (rnd(q + 9) - 0.5) * cs * 0.66;
      const r = cs * (0.025 + rnd(q + 3) * 0.035);
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fill();
      g.lineWidth = Math.max(0.6, r * 0.4);
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.stroke();
    }
  }
  // snow crumbs at its foot: under every cell that has no other cell of the block below it
  g.fillStyle = '#F4FBFF';
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (pts.some((p) => Math.abs(p[0] - x) < 1 && p[1] - y > cs * 0.5 && p[1] - y < cs * 1.5)) continue;
    for (let k = 0; k < 4; k++) {
      const q = seed + i * 11 + k;
      g.beginPath();
      g.ellipse(x + (k - 1.5) * cs * 0.21 + (rnd(q) - 0.5) * cs * 0.1, y + wide * 0.5 + cs * 0.03 + rnd(q + 1) * cs * 0.05, cs * (0.05 + rnd(q + 2) * 0.07), cs * (0.035 + rnd(q + 3) * 0.035), 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  // the cold glint: a slanting band of light that crosses the block
  if (glint >= 0 && glint <= 1) {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x - cs / 2);
      x1 = Math.max(x1, x + cs / 2);
      y0 = Math.min(y0, y - cs / 2);
    }
    const at = x0 - cs + (x1 - x0 + cs * 2) * glint;
    const band = g.createLinearGradient(at - cs * 0.45, y0, at + cs * 0.45, y0 + cs * 0.55);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, `rgba(255,255,255,${0.85 * Math.sin(glint * Math.PI)})`);
    band.addColorStop(1, 'rgba(255,255,255,0)');
    g.lineCap = 'square';
    coat(wide - edge, band);
    g.lineCap = 'round';
  }
  // cracks that neighbours made: a white star of lines
  for (let c = 0; c < done; c++) {
    const p = pts[Math.floor(rnd(seed * 3 + c) * pts.length)];
    const x = p[0] + (c ? cs * 0.14 : -cs * 0.1);
    const y = p[1] + (c ? -cs * 0.1 : cs * 0.08);
    for (let k = 0; k < 6; k++) {
      let a = (k / 6) * Math.PI * 2 + rnd(seed + c * 7 + k) * 0.8;
      let px = x;
      let py = y;
      g.beginPath();
      g.moveTo(px, py);
      for (let st = 0; st < 3; st++) {
        a += (rnd(seed + k * 5 + st + c) - 0.5) * 1.2;
        const l = cs * (k % 2 ? 0.12 : 0.19);
        px += Math.cos(a) * l;
        py += Math.sin(a) * l;
        g.lineTo(px, py);
      }
      g.lineWidth = Math.max(1.8, cs * 0.085);
      g.strokeStyle = 'rgba(24,70,140,0.6)';
      g.stroke();
      g.lineWidth = Math.max(1, cs * 0.044);
      g.strokeStyle = '#FFFFFF';
      g.stroke();
    }
    g.beginPath();
    g.arc(x, y, Math.max(1.4, cs * 0.06), 0, Math.PI * 2);
    g.fillStyle = '#FFFFFF';
    g.fill();
  }
  // the count: one diamond for every crack still needed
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

/** The block has burst: a little mist, and 16 splinters with their own shadows fly and fall. `u` 0..1. */
export function drawShards(g: CanvasRenderingContext2D, pts: readonly Pt[], cs: number, u: number, seed: number): void {
  if (u >= 1) return;
  g.save();
  const out = 1 - (1 - u) * (1 - u);
  // mist
  for (let i = 0; i < pts.length; i++) {
    const r = cs * (0.45 + out * 0.7);
    const [x, y] = [pts[i][0] + (rnd(seed + i) - 0.5) * cs * 0.3, pts[i][1] - cs * 0.3 * out];
    const fog = g.createRadialGradient(x, y, 0, x, y, r);
    fog.addColorStop(0, `rgba(230,246,255,${0.42 * (1 - u)})`);
    fog.addColorStop(1, 'rgba(230,246,255,0)');
    g.fillStyle = fog;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const many = Math.max(12, Math.min(20, pts.length * 5));
  for (let k = 0; k < many; k++) {
    const q = seed + k * 7;
    const from = pts[k % pts.length];
    const a = (k / many) * Math.PI * 2 * 3 + rnd(q) * 1.4;
    const far = cs * (0.2 + (0.6 + rnd(q + 1) * 1.1) * out);
    const x = from[0] + Math.cos(a) * far;
    const y = from[1] + Math.sin(a) * far * 0.8 + cs * 1.3 * u * u - cs * 0.5 * Math.sin(u * Math.PI) * rnd(q + 4);
    const r = cs * (0.1 + rnd(q + 2) * 0.13) * (1 - u * 0.35);
    const t = a + u * (rnd(q + 3) - 0.5) * 11;
    const piece = (ox: number, oy: number) => {
      g.beginPath();
      g.moveTo(x + ox + Math.cos(t) * r * 1.5, y + oy + Math.sin(t) * r * 1.5);
      g.lineTo(x + ox + Math.cos(t + 2.2) * r, y + oy + Math.sin(t + 2.2) * r);
      g.lineTo(x + ox + Math.cos(t + 4.1) * r, y + oy + Math.sin(t + 4.1) * r);
      g.closePath();
    };
    g.globalAlpha = (1 - u * u) * 0.4;
    g.fillStyle = '#021030';
    piece(cs * 0.08, cs * (0.12 + 0.2 * Math.sin(u * Math.PI)));
    g.fill();
    g.globalAlpha = 1 - u * u;
    piece(0, 0);
    g.fillStyle = k % 3 ? 'rgba(186,230,255,0.92)' : '#FFFFFF';
    g.strokeStyle = 'rgba(60,130,210,0.85)';
    g.lineWidth = 1;
    g.fill();
    g.stroke();
  }
  g.restore();
}

/**
 * The ribbon between two cells that lie side by side: a satin band that goes round both arrows and a bow 1.35 cells wide.
 * `open` 0..1: first the loops slip out of the knot, then the loose ribbon flutters slowly down, in front of the board.
 */
export function drawRibbon(g: CanvasRenderingContext2D, a: Pt, b: Pt, cs: number, open = 0): void {
  if (open >= 1) return;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const deep = '#A3124F';
  const satin = '#F23C86';
  const light = '#FFD0E2';
  const slip = Math.min(1, open / 0.32); // the loops
  const fall = Math.max(0, (open - 0.32) / 0.68); // the flight down
  const sway = Math.sin(fall * Math.PI * 3) * cs * 0.35 * fall;
  g.save();
  g.translate((a[0] + b[0]) / 2 + sway, (a[1] + b[1]) / 2 + cs * 3.2 * fall * fall + cs * 0.5 * fall);
  g.rotate(Math.sin(fall * Math.PI * 3 + 0.6) * 0.5 * fall);
  g.globalAlpha = 1 - fall * fall * fall;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // the band: from arrow to arrow, with a turn around each; once loose it curls
  g.save();
  g.rotate(ang);
  for (const s of [-1, 1]) {
    for (const [w, c] of [[0.24, deep], [0.16, satin], [0.04, light]] as const) {
      g.lineWidth = Math.max(1, cs * w);
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(s * len * 0.6, s * cs * 0.5 * fall, s * len * (1 + 0.3 * fall), s * cs * 0.15 * fall);
      g.stroke();
      if (fall === 0) {
        g.beginPath();
        g.ellipse(s * len, 0, cs * 0.11, cs * 0.23, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }
  g.restore();
  const loop = Math.max(8, cs * 0.45) * (1 - 0.8 * slip);
  const long = Math.max(8, cs * 0.45);
  // the two tails, longer as the loops slip into them
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(s * long * (0.1 + slip * 0.6), long * (0.55 - slip * 0.2), s * long * (0.62 + slip * 0.75), long * (0.85 + Math.sin(fall * 9 + s) * 0.25 * fall));
    g.lineWidth = Math.max(2.5, cs * 0.17);
    g.strokeStyle = deep;
    g.stroke();
    g.lineWidth = Math.max(1.4, cs * 0.1);
    g.strokeStyle = satin;
    g.stroke();
  }
  for (const s of [-1, 1]) {
    if (slip >= 1) break;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(s * loop * 0.45, -loop * 1.0, s * loop * 1.65, -loop * 0.82, s * loop * 1.45, 0);
    g.bezierCurveTo(s * loop * 1.55, loop * 0.62, s * loop * 0.6, loop * 0.5, 0, 0);
    g.closePath();
    const f = g.createLinearGradient(0, -loop * 0.8, 0, loop * 0.55);
    f.addColorStop(0, '#FF7FB2');
    f.addColorStop(0.5, satin);
    f.addColorStop(1, deep);
    g.fillStyle = f;
    g.strokeStyle = deep;
    g.lineWidth = Math.max(1, cs * 0.05);
    g.fill();
    g.stroke();
    // the one highlight of satin
    g.beginPath();
    g.moveTo(s * loop * 0.42, -loop * 0.42);
    g.quadraticCurveTo(s * loop * 0.95, -loop * 0.72, s * loop * 1.2, -loop * 0.3);
    g.strokeStyle = light;
    g.lineWidth = Math.max(1, cs * 0.055);
    g.stroke();
  }
  g.beginPath();
  g.ellipse(0, 0, cs * 0.13, cs * 0.15, 0, 0, Math.PI * 2);
  g.fillStyle = satin;
  g.strokeStyle = deep;
  g.lineWidth = Math.max(1, cs * 0.05);
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(-cs * 0.04, -cs * 0.055, Math.max(1, cs * 0.035), 0, Math.PI * 2);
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
  gold.addColorStop(0, '#FFFBE0');
  gold.addColorStop(0.35, '#FFD765');
  gold.addColorStop(0.7, '#D99E2E');
  gold.addColorStop(1, '#FFE89A');
  // the cock's tail: three curved plumes behind the arrow, so that nobody takes it for an ordinary short one
  g.save();
  g.translate(x - Math.cos(ang) * cs * 0.3, y - Math.sin(ang) * cs * 0.3);
  g.rotate(ang);
  for (const [bend, long, tone] of [[-1, 0.34, '#E8553C'], [1, 0.34, '#1F9E86'], [0, 0.3, '#F2C45A']] as const) {
    g.beginPath();
    g.moveTo(cs * 0.04, 0);
    g.quadraticCurveTo(-cs * long * 0.7, cs * bend * 0.34, -cs * long * 0.75, cs * (bend * 0.34 + 0.01));
    g.quadraticCurveTo(-cs * long * 0.2, cs * bend * 0.16, cs * 0.04, cs * bend * 0.02);
    g.closePath();
    if (!bend) {
      g.moveTo(cs * 0.02, -cs * 0.055);
      g.quadraticCurveTo(-cs * long, -cs * 0.08, -cs * long, 0);
      g.quadraticCurveTo(-cs * long, cs * 0.08, cs * 0.02, cs * 0.055);
    }
    g.fillStyle = tone;
    g.strokeStyle = 'rgba(30,14,0,0.6)';
    g.lineWidth = Math.max(0.8, cs * 0.03);
    g.fill();
    g.stroke();
  }
  g.restore();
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
  // the pin, with its small shadow
  const r = Math.max(3.4, cs * 0.16);
  g.beginPath();
  g.ellipse(x + r * 0.45, y + r * 0.75, r * 1.05, r * 0.85, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0,0,0,0.38)';
  g.fill();
  g.fillStyle = gold;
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
