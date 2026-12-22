// 2.1: the living board at the top of the landing page. Every arrow that leaves paints a piece of
// the hidden picture. It plays by itself, slowly; a visitor who taps an arrow takes over.
// Boards come from boards.json (see make-boards.ts). Nothing moves while the board is out of sight,
// paused, or when the device asks for less motion (then an arrow leaves only when it is tapped).

import boards from './boards.json';

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

const IVORY = '#F6F1E3';
const TILE = '#212C5A';
const RED = '#FF4558';
/** Part of a cell that a tile covers while the board is played; the gaps close when the picture is done. */
const COVER = 0.88;

const POP_MS = 220;
const INTRO_MS = 620;
const BUMP_MS = 420;
const DONE_MS = 1100;
/** Time between two arrows when the board plays by itself, and time to look at the finished picture. */
const STEP_MS = 440;
const LOOK_MS = 3800;
/** A visitor who hesitates this long sees one arrow that can leave light up. */
const IDLE_MS = 7000;

interface Arrow {
  cells: number[];
  dir: number;
  gone: boolean;
}

interface Exit {
  a: Arrow;
  t0: number;
  dur: number;
  total: number;
  out: number;
  painted: number;
}

const easeOutBack = (u: number): number => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
const smooth = (u: number): number => u * u * (3 - 2 * u);
const clamp = (u: number): number => Math.max(0, Math.min(1, u));

export function startDemo(box: HTMLElement): void {
  const canvas = box.querySelector('canvas') as HTMLCanvasElement;
  const say = box.querySelector('[data-say]') as HTMLElement;
  const button = box.querySelector('button') as HTMLButtonElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const words = box.dataset;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let at = 0;
  let w = 0;
  let h = 0;
  let colors: (string | null)[] = [];
  let arrows: Arrow[] = [];
  let owner: (Arrow | null)[] = [];
  /** When each cell was painted (0: not yet). */
  let paint: number[] = [];
  let exits: Exit[] = [];
  let bump: { a: Arrow; t0: number; reach: number } | null = null;
  let hint: Arrow | null = null;
  let introT0 = 0;
  let doneT0 = 0;

  let auto = !still;
  let visible = false;
  let timer = 0;
  let idle = 0;
  let raf = 0;
  let W = 0;
  let H = 0;
  let cell = 0;

  // ---- the board ----

  function load(k: number): void {
    at = ((k % boards.length) + boards.length) % boards.length;
    const b = boards[at];
    w = b.w;
    h = b.h;
    const pal = b.colors as Record<string, string>;
    colors = b.rows.join('').split('').map((c) => pal[c] ?? null);
    owner = colors.map(() => null);
    paint = colors.map(() => 0);
    arrows = b.arrows.map(([first, steps]) => {
      const cells = [first as number];
      let dir = 0;
      for (const m of steps as string) {
        dir = 'URDL'.indexOf(m);
        cells.push(cells[cells.length - 1] + DX[dir] + DY[dir] * w);
      }
      const a = { cells, dir, gone: false };
      for (const c of cells) owner[c] = a;
      return a;
    });
    exits = [];
    bump = null;
    hint = null;
    doneT0 = 0;
    introT0 = still ? 0 : performance.now();
    size();
  }

  /** Empty cells in front of the head, and what stands behind them (null: the way out is clear). */
  function probe(a: Arrow): { steps: number; blocker: Arrow | null } {
    const head = a.cells[a.cells.length - 1];
    let x = (head % w) + DX[a.dir];
    let y = Math.floor(head / w) + DY[a.dir];
    let steps = 0;
    while (x >= 0 && y >= 0 && x < w && y < h) {
      const o = owner[y * w + x];
      if (o) return { steps, blocker: o };
      steps++;
      x += DX[a.dir];
      y += DY[a.dir];
    }
    return { steps, blocker: null };
  }

  const firstFree = (): Arrow | null => arrows.find((a) => !a.gone && !probe(a).blocker) ?? null;

  function leave(a: Arrow): void {
    const { steps } = probe(a);
    a.gone = true;
    if (hint === a) hint = null;
    for (const c of a.cells) owner[c] = null;
    const now = performance.now();
    if (still) {
      for (const c of a.cells) paint[c] = 1;
    } else {
      const total = steps + a.cells.length + 3;
      exits.push({ a, t0: now, dur: Math.min(900, 330 + total * 24), total, out: steps + 0.6, painted: 0 });
    }
    if (arrows.every((q) => q.gone) && still) finish();
    wake();
  }

  /** The last arrow is out: the picture is whole. */
  function finish(): void {
    doneT0 = still ? 1 : performance.now();
    // The page was ivory on night until now; the first finished picture gives it its colours (style.css).
    document.documentElement.classList.add('painted');
    say.textContent = words[boards[at].id] ?? '';
    window.clearTimeout(idle);
    schedule(LOOK_MS);
  }

  // ---- playing by itself ----

  function schedule(ms: number): void {
    window.clearTimeout(timer);
    timer = 0;
    if (!visible || document.hidden) return;
    // A finished picture makes way for the next one, whoever played it; otherwise only the demo needs the clock.
    if (doneT0 || auto) timer = window.setTimeout(step, ms);
  }

  function step(): void {
    timer = 0;
    if (doneT0) {
      load(at + 1);
      say.textContent = words.tap ?? '';
      schedule(INTRO_MS + 500);
      if (!auto) waitForVisitor();
      wake();
      return;
    }
    const a = firstFree();
    if (a) leave(a);
    schedule(STEP_MS);
  }

  function setAuto(on: boolean): void {
    auto = on;
    button.setAttribute('aria-label', (on ? words.pause : words.resume) ?? '');
    button.classList.toggle('paused', !on);
    if (on) {
      hint = null;
      window.clearTimeout(idle);
      schedule(200);
    } else if (!doneT0) schedule(0);
    wake();
  }

  // ---- the visitor plays ----

  function waitForVisitor(): void {
    window.clearTimeout(idle);
    idle = window.setTimeout(() => {
      if (auto || doneT0) return;
      hint = firstFree();
      wake();
    }, IDLE_MS);
  }

  function tap(px: number, py: number): void {
    if (doneT0) return;
    const fx = (px - (W - w * cell) / 2) / cell;
    const fy = (py - (H - h * cell) / 2) / cell;
    let best: Arrow | null = null;
    let bestD = 1.1;
    for (const a of arrows) {
      if (a.gone) continue;
      const free = !probe(a).blocker;
      for (const c of a.cells) {
        // Between two arrows about as close, the one that can leave is meant.
        const d = Math.hypot((c % w) + 0.5 - fx, Math.floor(c / w) + 0.5 - fy) + (free ? 0 : 0.35);
        if (d < bestD) {
          bestD = d;
          best = a;
        }
      }
    }
    if (!best) return;
    if (auto) setAuto(false);
    waitForVisitor();
    const { steps, blocker } = probe(best);
    if (!blocker) {
      say.textContent = words.tap ?? '';
      leave(best);
      return;
    }
    say.textContent = words.blocked ?? '';
    bump = { a: best, t0: performance.now(), reach: steps + 0.2 };
    wake();
  }

  // ---- drawing ----

  function size(): void {
    // The canvas is larger than the board's place on the page (style.css), so that arrows can fly off the board.
    const place = canvas.parentElement as HTMLElement;
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = Math.min(place.clientWidth / w, place.clientHeight / h);
    wake();
  }

  function wake(): void {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function frame(): void {
    raf = 0;
    if (draw(performance.now()) && visible && !document.hidden) wake();
  }

  /** One arrow whose tail has moved `s` cells along its track. */
  function snake(a: Arrow, s: number, color: string, alpha: number, halo = false): void {
    const g = ctx!;
    const n = a.cells.length;
    const ox = (W - w * cell) / 2;
    const oy = (H - h * cell) / 2;
    const node = (i: number): [number, number] => {
      const c = a.cells[Math.min(i, n - 1)];
      const more = Math.max(0, i - (n - 1));
      return [(c % w) + 0.5 + DX[a.dir] * more, Math.floor(c / w) + 0.5 + DY[a.dir] * more];
    };
    const point = (p: number): [number, number] => {
      const i = Math.floor(p);
      const f = p - i;
      const [x1, y1] = node(i);
      const [x2, y2] = node(i + 1);
      return [ox + (x1 + (x2 - x1) * f) * cell, oy + (y1 + (y2 - y1) * f) * cell];
    };
    const lw = Math.max(2, cell * 0.26);
    const [tx, ty] = point(s);
    const [ex, ey] = point(s + n - 1);
    const shape = (grow: number): void => {
      g.lineWidth = lw + grow * 2;
      g.beginPath();
      g.moveTo(tx, ty);
      for (let i = Math.floor(s) + 1; i <= Math.floor(s + n - 1); i++) g.lineTo(...point(i));
      g.lineTo(ex, ey);
      g.stroke();
      g.beginPath();
      g.arc(tx, ty, lw * 0.78 + grow, 0, Math.PI * 2);
      g.fill();
      const dx = DX[a.dir];
      const dy = DY[a.dir];
      const half = cell * 0.31;
      g.lineWidth = Math.max(1, cell * 0.07) + grow * 2;
      g.beginPath();
      g.moveTo(ex + dx * cell * 0.42, ey + dy * cell * 0.42);
      g.lineTo(ex - dx * cell * 0.1 - dy * half, ey - dy * cell * 0.1 + dx * half);
      g.lineTo(ex - dx * cell * 0.1 + dy * half, ey - dy * cell * 0.1 - dx * half);
      g.closePath();
      g.fill();
      g.stroke();
    };
    g.lineCap = g.lineJoin = 'round';
    if (halo) {
      g.globalAlpha = 0.3 * alpha;
      g.strokeStyle = g.fillStyle = IVORY;
      shape(cell * 0.16);
    }
    g.globalAlpha = alpha;
    g.strokeStyle = g.fillStyle = color;
    shape(0);
    g.globalAlpha = 1;
  }

  /** Returns true while something still moves. */
  function draw(now: number): boolean {
    const g = ctx!;
    g.clearRect(0, 0, W, H);
    const ox = (W - w * cell) / 2;
    const oy = (H - h * cell) / 2;
    let moving = false;

    const flying: Exit[] = [];
    for (const e of exits) {
      const u = (now - e.t0) / e.dur;
      const s = e.total * u * u;
      // The tail uncovers its cells one after the other.
      while (e.painted < e.a.cells.length && (u >= 1 || s >= e.painted + 0.6)) paint[e.a.cells[e.painted++]] = now;
      if (u < 1) flying.push(e);
    }
    exits = flying;
    if (!doneT0 && !exits.length && arrows.every((a) => a.gone)) finish();

    const intro = introT0 ? clamp((now - introT0) / INTRO_MS) : 1;
    const done = doneT0 ? (still ? 1 : clamp((now - doneT0 - 160) / 420)) : 0;
    const cover = COVER + (1.02 - COVER) * smooth(done);
    if (intro < 1 || exits.length || (doneT0 && !still && now - doneT0 < DONE_MS)) moving = true;

    const tile = (c: number, color: string, k: number): void => {
      const s = cell * cover * k;
      const x = ox + ((c % w) + 0.5) * cell - s / 2;
      const y = oy + (Math.floor(c / w) + 0.5) * cell - s / 2;
      g.fillStyle = color;
      if (done >= 1 || !g.roundRect) {
        g.fillRect(x, y, s, s);
        return;
      }
      g.beginPath();
      g.roundRect(x, y, s, s, cell * 0.16 * (1 - done));
      g.fill();
    };
    g.globalAlpha = smooth(intro);
    for (let c = 0; c < colors.length; c++) {
      const color = colors[c];
      if (!color) continue;
      const u = paint[c] ? (still ? 1 : (now - paint[c]) / POP_MS) : -1;
      if (u < 1) tile(c, TILE, 1);
      if (u < 0) continue;
      if (u < 1) moving = true;
      tile(c, color, u < 1 ? Math.max(0, easeOutBack(u)) : 1);
    }
    g.globalAlpha = 1;

    // A light crosses the finished picture.
    if (doneT0 && !still) {
      const u = (now - doneT0 - 380) / 700;
      if (u > 0 && u < 1) {
        const x = ox - w * cell * 0.4 + w * cell * 1.8 * u;
        const band = g.createLinearGradient(x - cell * 3, 0, x + cell * 3, cell * 3);
        band.addColorStop(0, 'rgba(255,255,255,0)');
        band.addColorStop(0.5, 'rgba(255,255,255,.55)');
        band.addColorStop(1, 'rgba(255,255,255,0)');
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = band;
        g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'source-over';
      }
    }

    if (bump && (now - bump.t0 >= BUMP_MS || bump.a.gone || still)) {
      if (still && now - bump.t0 < BUMP_MS) moving = true;
      else bump = null;
    }
    const mid = Math.hypot(w, h) / 2;
    for (const a of arrows) {
      if (a.gone) continue;
      let s = 0;
      let color = IVORY;
      if (bump && bump.a === a) {
        const u = (now - bump.t0) / BUMP_MS;
        if (!still) s = Math.max(0, bump.reach * (u < 0.34 ? 1 - Math.pow(1 - u / 0.34, 2) : Math.pow(1 - (u - 0.34) / 0.66, 2)));
        color = RED;
        moving = true;
      }
      const c = a.cells[a.cells.length - 1];
      const far = Math.hypot((c % w) - w / 2, Math.floor(c / w) - h / 2) / mid;
      snake(a, s, color, intro < 1 ? smooth(clamp(intro * 1.8 - far * 0.8)) : 1, hint === a);
    }
    for (const e of exits) {
      const u = (now - e.t0) / e.dur;
      const s = e.total * u * u;
      snake(e.a, s, IVORY, s <= e.out ? 1 : Math.max(0, 1 - (s - e.out) / (e.total - e.out)));
    }
    return moving;
  }

  // ---- start ----

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    tap(e.clientX - r.left, e.clientY - r.top);
  });
  button.addEventListener('click', () => setAuto(!auto));
  button.hidden = still;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.clearTimeout(timer);
    else {
      schedule(STEP_MS);
      wake();
    }
  });
  new IntersectionObserver(
    (list) => {
      visible = list[list.length - 1].isIntersecting;
      if (!visible) {
        window.clearTimeout(timer);
        return;
      }
      schedule(doneT0 ? LOOK_MS : STEP_MS);
      wake();
    },
    { threshold: 0.15 },
  ).observe(canvas);
  new ResizeObserver(() => size()).observe(canvas);

  load(0);
  // The idea shows at once, even where nothing may move: the board starts with part of its picture painted.
  for (let i = 0; i < (still ? 14 : 5); i++) {
    const a = firstFree();
    if (!a) break;
    a.gone = true;
    for (const c of a.cells) {
      owner[c] = null;
      paint[c] = 1;
    }
  }
  setAuto(auto);
  if (new URLSearchParams(location.search).has('debug')) {
    (window as unknown as { __demo: unknown }).__demo = {
      state: () => ({ id: boards[at].id, left: arrows.filter((a) => !a.gone).length, painted: paint.filter((p) => p).length, auto, done: !!doneT0, hint: !!hint, moving: !!raf }),
      free: () => {
        const a = firstFree();
        return a ? where(a) : null;
      },
      blocked: () => {
        const a = arrows.find((q) => !q.gone && probe(q).blocker);
        return a ? where(a) : null;
      },
    };
  }

  /** Where the head of an arrow is on the page (tests tap there). */
  function where(a: Arrow): [number, number] {
    const r = canvas.getBoundingClientRect();
    const c = a.cells[a.cells.length - 1];
    return [r.left + (W - w * cell) / 2 + ((c % w) + 0.5) * cell, r.top + (H - h * cell) / 2 + (Math.floor(c / w) + 0.5) * cell];
  }
}
