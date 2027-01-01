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
 * The block of ice on a phone without the 3D view: round at its ends and bends, a bright glassy rim, the arrow clearly
 * inside. (With the 3D view the block is made by the arrows' own light: ClayArrows.ice.)
 */
let pane: HTMLCanvasElement | null = null;
export function drawIce(g: CanvasRenderingContext2D, pts: readonly Pt[], cs: number, r: number, plain: boolean, glint = -1): void {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs) - cs);
  const y0 = Math.floor(Math.min(...ys) - cs);
  const w = Math.ceil(Math.max(...xs) + cs) - x0;
  const h = Math.ceil(Math.max(...ys) + cs) - y0;
  const dpr = g.getTransform().a || 1;
  pane ??= document.createElement('canvas');
  pane.width = Math.max(1, Math.round(w * dpr));
  pane.height = Math.max(1, Math.round(h * dpr));
  const q = pane.getContext('2d') as CanvasRenderingContext2D;
  q.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
  q.lineCap = 'round';
  q.lineJoin = 'round';
  const coat = (width: number, style: string | CanvasGradient, ox = 0, oy = 0, mode: GlobalCompositeOperation = 'source-over') => {
    q.globalCompositeOperation = mode;
    q.translate(ox, oy);
    q.lineWidth = width;
    q.strokeStyle = style;
    trace(q, pts);
    q.stroke();
    q.translate(-ox, -oy);
  };
  const wide = r * 2;
  // a ring of glass: deep at its edge, a bright lip just inside, the middle almost empty
  coat(wide, plain ? '#5B6F92' : '#1E74D0');
  coat(wide - cs * 0.06, '#FFFFFF', -cs * 0.012, -cs * 0.02);
  coat(wide - cs * 0.17, '#000', 0, 0, 'destination-out');
  coat(wide - cs * 0.17, plain ? 'rgba(150,170,205,0.34)' : 'rgba(90,180,255,0.34)');
  coat(wide - cs * 0.36, '#000', 0, 0, 'destination-out');
  coat(wide - cs * 0.36, plain ? 'rgba(215,226,242,0.14)' : 'rgba(190,232,255,0.14)');
  if (glint >= 0 && glint <= 1) {
    const at = x0 + w * glint;
    const band = q.createLinearGradient(at - cs * 0.6, y0, at + cs * 0.6, y0 + cs * 0.8);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, `rgba(255,255,255,${0.7 * Math.sin(glint * Math.PI)})`);
    band.addColorStop(1, 'rgba(255,255,255,0)');
    coat(wide, band, 0, 0, 'source-atop');
  }
  q.globalCompositeOperation = 'source-over';
  g.drawImage(pane, x0, y0, w, h);
  // the shine on its round ends, and a few bubbles
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = Math.max(1, cs * 0.06);
  for (const [x, y] of pts.length > 1 ? [pts[0], pts[pts.length - 1]] : [pts[0]]) {
    g.beginPath();
    g.arc(x, y, r - cs * 0.11, Math.PI * 1.1, Math.PI * 1.4);
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < pts.length; i++) {
    g.beginPath();
    g.arc(pts[i][0] + (rnd(i * 7 + 1) - 0.5) * cs * 0.55, pts[i][1] + (rnd(i * 7 + 2) - 0.5) * cs * 0.55, Math.max(0.8, cs * (0.02 + rnd(i) * 0.025)), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** Real cracks, for the flat board: seven jagged rays round (x, y), this long. */
export function drawCrack(g: CanvasRenderingContext2D, x: number, y: number, long: number, cs: number, seed: number): void {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  for (let k = 0; k < 7; k++) {
    let a = (k / 7) * Math.PI * 2 + rnd(seed + k) * 0.6;
    let px = x;
    let py = y;
    g.moveTo(px, py);
    const reach = long * (0.45 + 0.55 * rnd(seed + k * 3));
    for (let st = 0; st < 3; st++) {
      a += (rnd(seed + k * 5 + st) - 0.5) * 1.1;
      px += (Math.cos(a) * reach) / 3;
      py += (Math.sin(a) * reach) / 3;
      g.lineTo(px, py);
    }
  }
  g.lineWidth = Math.max(1.8, cs * 0.07);
  g.strokeStyle = 'rgba(16,54,120,0.55)';
  g.stroke();
  g.lineWidth = Math.max(0.9, cs * 0.032);
  g.strokeStyle = '#FFFFFF';
  g.stroke();
  g.restore();
}

/** How often the block must still be hit: a round frosted button with the number, on the arrow's tail. */
export function drawCount(g: CanvasRenderingContext2D, x: number, y: number, cs: number, left: number, plain: boolean, pop: number): void {
  const r = Math.max(8.5, cs * 0.23) * (1 + 0.3 * pop);
  g.save();
  g.beginPath();
  g.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0,10,40,0.34)';
  g.fill();
  const face = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r);
  face.addColorStop(0, plain ? '#6A7A98' : '#4FB4FF');
  face.addColorStop(1, plain ? '#27344E' : '#0D54B4');
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = face;
  g.fill();
  g.lineWidth = Math.max(1.4, r * 0.17);
  g.strokeStyle = plain ? '#E9D9A8' : '#EAF8FF';
  g.stroke();
  g.fillStyle = '#FFFFFF';
  g.font = `800 ${Math.round(r * 1.35)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(left), x, y + r * 0.07);
  g.restore();
}

/** A piece of broken ice: a thick splinter with a bright side and a shadow. */
function splinter(g: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, alpha: number, cs: number): void {
  const at = (k: number, s: number): Pt => [x + Math.cos(t + k) * r * s, y + Math.sin(t + k) * r * s];
  const shape = (ox: number, oy: number) => {
    g.beginPath();
    [at(0, 1.5), at(1.7, 0.9), at(3.1, 1.1), at(4.5, 0.85)].forEach(([px, py], i) => (i ? g.lineTo(px + ox, py + oy) : g.moveTo(px + ox, py + oy)));
    g.closePath();
  };
  g.globalAlpha = alpha * 0.34;
  g.fillStyle = '#021030';
  shape(cs * 0.07, cs * 0.14);
  g.fill();
  g.globalAlpha = alpha;
  const f = g.createLinearGradient(x - r, y - r, x + r, y + r);
  f.addColorStop(0, '#FFFFFF');
  f.addColorStop(0.45, 'rgba(176,224,255,0.86)');
  f.addColorStop(1, 'rgba(70,150,230,0.82)');
  shape(0, 0);
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = '#F4FCFF';
  g.lineWidth = Math.max(0.7, r * 0.14);
  g.stroke();
}

/** A hit: a few chips spring off the block at (x, y). `u` 0..1. */
export function drawChips(g: CanvasRenderingContext2D, x: number, y: number, cs: number, u: number, seed: number): void {
  if (u >= 1) return;
  g.save();
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + rnd(seed + k) * 0.8;
    const far = cs * (0.15 + u * (0.5 + rnd(seed + k * 3) * 0.6));
    splinter(g, x + Math.cos(a) * far, y + Math.sin(a) * far - cs * 0.5 * Math.sin(u * Math.PI) + cs * 1.1 * u * u, cs * (0.05 + rnd(seed + k * 5) * 0.06), a + u * 9, 1 - u * u, cs);
  }
  g.restore();
}

/** The block has burst: a little mist, and its pieces slide down off the board. `u` 0..1. */
export function drawShards(g: CanvasRenderingContext2D, pts: readonly Pt[], cs: number, u: number, seed: number, floor: number): void {
  if (u >= 1) return;
  g.save();
  const out = 1 - (1 - u) * (1 - u);
  for (let i = 0; i < pts.length; i++) {
    const r = cs * (0.45 + out * 0.7);
    const [x, y] = [pts[i][0] + (rnd(seed + i) - 0.5) * cs * 0.3, pts[i][1] - cs * 0.3 * out];
    const fog = g.createRadialGradient(x, y, 0, x, y, r);
    fog.addColorStop(0, `rgba(230,246,255,${0.45 * Math.max(0, 1 - u * 2)})`);
    fog.addColorStop(1, 'rgba(230,246,255,0)');
    g.fillStyle = fog;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const many = Math.max(12, Math.min(26, pts.length * 5));
  for (let k = 0; k < many; k++) {
    const q = seed + k * 7;
    const from = pts[k % pts.length];
    const side = rnd(q) - 0.5;
    const x = from[0] + side * cs * (0.6 + 2.2 * out);
    const drop = Math.max(0, u - 0.12 - rnd(q + 4) * 0.12);
    const y = from[1] + (rnd(q + 1) - 0.5) * cs * 0.6 - cs * 0.55 * Math.sin(Math.min(1, u * 2.4) * Math.PI) * rnd(q + 6) + (floor - from[1] + cs) * drop * drop * 1.6;
    splinter(g, x, y, cs * (0.1 + rnd(q + 2) * 0.14), side * 3 + u * side * 12, 1 - u * u * u * u, cs);
  }
  g.restore();
}

/**
 * The ribbon of two arrows: a satin band that goes round both, with its folds, and a full silk bow between them.
 * `open` 0..1: the loops slip out of the knot, then the loose ribbon flutters down, in front of the board.
 * `tug` 0..1: somebody touched one of the two: it tightens and wobbles.
 */
export function drawRibbon(g: CanvasRenderingContext2D, a: Pt, b: Pt, cs: number, plain: boolean, open = 0, tug = 0): void {
  if (open >= 1) return;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const [dark, deep, satin, light] = plain ? ['#4A3305', '#96701C', '#D9B25A', '#FFF0C4'] : ['#5C0618', '#B3102E', '#EC2A45', '#FF9AA4'];
  const slip = Math.min(1, open / 0.3);
  const fall = Math.max(0, (open - 0.3) / 0.7);
  const shake = Math.sin(tug * Math.PI * 7) * (1 - tug);
  const size = cs * (plain ? 0.92 : 1);
  g.save();
  g.translate((a[0] + b[0]) / 2 + Math.sin(fall * Math.PI * 3) * cs * 0.35 * fall, (a[1] + b[1]) / 2 + cs * 3.4 * fall * fall + cs * 0.4 * fall);
  g.globalAlpha *= 1 - fall * fall * fall;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // ---- the band: round the outer side of both arrows; its ends turn under them ----
  if (fall === 0) {
    g.save();
    g.rotate(ang);
    const end = len + cs * 0.27;
    const half = size * (0.23 - 0.02 * Math.abs(shake));
    const band = () => {
      g.beginPath();
      g.moveTo(-end, -half);
      g.quadraticCurveTo(-len * 0.45, -half * 0.55, 0, -half * 0.7);
      g.quadraticCurveTo(len * 0.45, -half * 0.55, end, -half);
      g.quadraticCurveTo(end + half * 0.9, 0, end, half);
      g.quadraticCurveTo(len * 0.45, half * 0.55, 0, half * 0.7);
      g.quadraticCurveTo(-len * 0.45, half * 0.55, -end, half);
      g.quadraticCurveTo(-end - half * 0.9, 0, -end, -half);
      g.closePath();
    };
    g.translate(cs * 0.03, cs * 0.07);
    band();
    g.fillStyle = 'rgba(0,4,20,0.32)';
    g.fill();
    g.translate(-cs * 0.03, -cs * 0.07);
    const across = g.createLinearGradient(0, -half, 0, half);
    across.addColorStop(0, deep);
    across.addColorStop(0.22, light);
    across.addColorStop(0.42, satin);
    across.addColorStop(0.68, deep);
    across.addColorStop(0.86, satin);
    across.addColorStop(1, dark);
    band();
    g.fillStyle = across;
    g.fill();
    const along = g.createLinearGradient(-end - half, 0, end + half, 0);
    along.addColorStop(0, 'rgba(30,0,8,0.7)');
    along.addColorStop(0.14, 'rgba(30,0,8,0)');
    along.addColorStop(0.3, 'rgba(30,0,8,0.32)');
    along.addColorStop(0.5, 'rgba(30,0,8,0)');
    along.addColorStop(0.7, 'rgba(30,0,8,0.32)');
    along.addColorStop(0.86, 'rgba(30,0,8,0)');
    along.addColorStop(1, 'rgba(30,0,8,0.7)');
    g.fillStyle = along;
    g.fill();
    g.strokeStyle = dark;
    g.lineWidth = Math.max(0.8, cs * 0.028);
    g.stroke();
    g.restore();
  }
  // ---- the bow, always upright ----
  g.rotate(shake * 0.22 + Math.sin(fall * Math.PI * 3 + 0.6) * 0.5 * fall);
  g.scale(1 - 0.12 * Math.abs(shake) + 0.04 * (tug > 0 && tug < 1 ? 1 : 0), 1 - 0.05 * Math.abs(shake));
  const L = Math.max(15, size * 0.76) * (1 - 0.75 * slip);
  const T = Math.max(14, size * 0.72);
  const bow = () => {
    // the two tails, with a notch at their ends
    for (const s of [-1, 1]) {
      const sway = Math.sin(fall * 10 + s) * T * 0.3 * fall;
      const ex = s * T * (0.56 + slip * 0.7) + sway;
      const ey = T * (0.98 - slip * 0.25);
      g.beginPath();
      g.moveTo(-s * T * 0.04, 0);
      g.bezierCurveTo(s * T * 0.34, T * 0.14, s * T * (0.2 + slip * 0.6), T * 0.6, ex - s * T * 0.22, ey + T * 0.1);
      g.lineTo(ex - s * T * 0.02, ey - T * 0.08);
      g.lineTo(ex + s * T * 0.14, ey - T * 0.04);
      g.bezierCurveTo(ex - s * T * 0.02, T * 0.5, s * T * 0.46, T * 0.08, s * T * 0.12, -T * 0.06);
      g.closePath();
      const f = g.createLinearGradient(0, 0, s * T * 0.7, T);
      f.addColorStop(0, dark);
      f.addColorStop(0.3, satin);
      f.addColorStop(0.52, light);
      f.addColorStop(0.7, satin);
      f.addColorStop(1, deep);
      g.fillStyle = f;
      g.fill();
      g.strokeStyle = dark;
      g.lineWidth = Math.max(0.8, cs * 0.028);
      g.stroke();
    }
    // the two full loops
    for (const s of [-1, 1]) {
      if (slip >= 1) break;
      g.beginPath();
      g.moveTo(0, -T * 0.08);
      g.bezierCurveTo(s * L * 0.3, -L * 0.72, s * L * 1.18, -L * 0.82, s * L * 1.16, -L * 0.1);
      g.bezierCurveTo(s * L * 1.16, L * 0.56, s * L * 0.42, L * 0.46, 0, T * 0.08);
      g.closePath();
      const f = g.createRadialGradient(s * L * 0.72, -L * 0.34, L * 0.05, s * L * 0.62, -L * 0.1, L * 0.82);
      f.addColorStop(0, light);
      f.addColorStop(0.28, satin);
      f.addColorStop(0.75, deep);
      f.addColorStop(1, dark);
      g.fillStyle = f;
      g.fill();
      g.strokeStyle = dark;
      g.lineWidth = Math.max(0.8, cs * 0.028);
      g.stroke();
      // the folds that run into the knot
      g.strokeStyle = dark;
      g.lineWidth = Math.max(0.8, cs * 0.035);
      for (const [tx, ty, cy] of [[0.72, -0.2, -0.04], [0.66, 0.1, 0.12]] as const) {
        g.beginPath();
        g.moveTo(s * L * 0.1, ty * L * 0.2);
        g.quadraticCurveTo(s * L * 0.38, cy * L, s * L * tx, ty * L);
        g.stroke();
      }
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = Math.max(0.9, cs * 0.04);
      g.beginPath();
      g.moveTo(s * L * 0.48, -L * 0.5);
      g.quadraticCurveTo(s * L * 0.82, -L * 0.62, s * L * 1.0, -L * 0.34);
      g.stroke();
    }
    // the knot
    const k = T * 0.2;
    g.beginPath();
    g.ellipse(0, 0, k, k * 1.12, 0, 0, Math.PI * 2);
    const f = g.createRadialGradient(-k * 0.35, -k * 0.45, k * 0.08, 0, 0, k * 1.15);
    f.addColorStop(0, light);
    f.addColorStop(0.45, satin);
    f.addColorStop(1, dark);
    g.fillStyle = f;
    g.fill();
    g.strokeStyle = dark;
    g.lineWidth = Math.max(0.8, cs * 0.028);
    g.stroke();
  };
  g.shadowColor = 'rgba(0,4,20,0.45)';
  g.shadowBlur = cs * 0.12;
  g.shadowOffsetY = cs * 0.1;
  bow();
  g.restore();
}

/**
 * The weathercock's brass above its arrow: the knob it turns on, the rim of its plate (open where the arrow crosses it),
 * and a faint curved arrow in the board that shows where the head will point next. `ang`: where the head points now.
 */
export function drawBrass(g: CanvasRenderingContext2D, x: number, y: number, cs: number, ang: number, plain: boolean, glint: number): void {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const gold = g.createLinearGradient(x - cs * 0.4, y - cs * 0.4, x + cs * 0.4, y + cs * 0.4);
  gold.addColorStop(0, '#FFF7CE');
  gold.addColorStop(0.4, plain ? '#D9BD74' : '#FFC94A');
  gold.addColorStop(0.75, plain ? '#8E7335' : '#C9811A');
  gold.addColorStop(1, '#FFE9A0');
  // the rim of the plate, on both sides of the arrow
  g.strokeStyle = gold;
  g.lineWidth = Math.max(1.8, cs * 0.085);
  for (const side of [0, Math.PI]) {
    g.beginPath();
    g.arc(x, y, cs * 0.45, ang + side + 0.72, ang + side + Math.PI - 0.72);
    g.stroke();
  }
  // where it will point next: a faint bent arrow, a quarter on, the way a clock turns
  const R = cs * 0.62;
  const from = ang + 0.5;
  const to = ang + Math.PI / 2 - 0.06;
  g.globalAlpha *= 0.72;
  for (const [tone, wide] of [['rgba(20,12,0,0.45)', 0.11], [plain ? '#E6D3A0' : '#FFE7A6', 0.055]] as const) {
    g.strokeStyle = tone;
    g.lineWidth = Math.max(1.2, cs * wide);
    g.beginPath();
    g.arc(x, y, R, from, to);
    const tx = x + Math.cos(to) * R;
    const ty = y + Math.sin(to) * R;
    const dir = to + Math.PI / 2;
    for (const turn of [2.55, -2.55]) {
      g.moveTo(tx, ty);
      g.lineTo(tx + Math.cos(dir + turn) * cs * 0.17, ty + Math.sin(dir + turn) * cs * 0.17);
    }
    g.stroke();
  }
  g.globalAlpha /= 0.72;
  // the knob on the shaft
  const kx = x - Math.cos(ang) * cs * 0.21; // behind the head, which must read as a point
  const ky = y - Math.sin(ang) * cs * 0.21;
  const r = Math.max(2.4, cs * 0.08);
  g.beginPath();
  g.arc(kx + r * 0.3, ky + r * 0.6, r, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0,0,0,0.4)';
  g.fill();
  g.beginPath();
  g.arc(kx, ky, r, 0, Math.PI * 2);
  g.fillStyle = gold;
  g.fill();
  g.lineWidth = Math.max(0.8, cs * 0.028);
  g.strokeStyle = '#6E4A10';
  g.stroke();
  g.beginPath();
  g.arc(kx - r * 0.32, ky - r * 0.34, r * 0.3, 0, Math.PI * 2);
  g.fillStyle = '#FFFFFF';
  g.fill();
  if (glint > 0) {
    const k = cs * 0.3 * Math.sin(glint * Math.PI);
    g.strokeStyle = '#FFFDF0';
    g.lineWidth = Math.max(1, cs * 0.035);
    g.beginPath();
    g.moveTo(kx - k, ky);
    g.lineTo(kx + k, ky);
    g.moveTo(kx, ky - k);
    g.lineTo(kx, ky + k);
    g.stroke();
  }
  g.restore();
}

/** The cock's tail of a weathercock: the ends of four coloured feathers, fanned out behind the arrow's own. */
export const PLUMES: readonly (readonly [number, string, string])[] = [
  [-0.62, '#F0503C', '#4A5570'],
  [0.62, '#8A55E0', '#59647E'],
  [-0.22, '#F5A623', '#C9A85C'],
  [0.22, '#22B07D', '#E2C98A'],
];
