// 5.0: the page of the workshop (the model and the code of a board: workshop.ts). Two tools under one finger: paint the
// squares of a shape, or draw arrows by dragging; a tap on an arrow takes it away. The line under the board says at once
// whether it can be cleared, and shows the arrows that can never leave.

import { buildMask } from './shapes';
import { RNG } from './rng';
import { chooserHtml, bindChooser, setStep, stepOf } from './difficulty';
import { t } from './i18n';
import { ICON } from './icons';
import { shopLink } from './links';
import { NAMES, nameAt } from './names';
import { SETS, opened } from './sets';
import type { SetsHost } from './sets-ui';
import { DX, DY } from './types';
import type { ShapeName } from './types';
import { GRIDS, MAX_LEN, MIN_ARROWS, cropped, decode, encode, propose, stepDir, besideCount, sound, stuck, tieable, vaneRisk, without } from './workshop';
import type { Made } from './workshop';

export interface ShopHost extends SetsHost {
  play(made: Made): void;
}

/** What is kept of the workshop: the board on the table (and the squares painted for it) and the boards one keeps. */
export interface ShopSave {
  draft: string;
  mask: string;
  boards: string[];
}

const KEPT = 12;
const SHAPES: readonly ShapeName[] = ['rect', 'heart', 'star', 'diamond', 'round', 'ring', 'plus', 'triangle', 'arrow'];
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

const shopSave = (h: ShopHost): ShopSave => (h.store.data.shop ??= { draft: '', mask: '', boards: [] });

/** The board on the table. */
interface Table {
  made: Made;
  mask: Uint8Array;
}

function fresh(size: number, shape: ShapeName = 'rect'): Table {
  const [w, h] = GRIDS[size];
  return { made: { w, h, name: Math.floor(Math.random() * NAMES.length), set: 0, arrows: [] }, mask: buildMask(shape, w, h, new RNG(3)) };
}

/** A board that came in (kept, or sent by somebody) on the smallest grid that holds it, in its middle. */
function onTable(m: Made): Table {
  const size = GRIDS.findIndex(([w, h]) => m.w <= w && m.h <= h);
  const [w, h] = size < 0 ? [m.w, m.h] : GRIDS[size];
  const [ox, oy] = [Math.floor((w - m.w) / 2), Math.floor((h - m.h) / 2)];
  const arrows = m.arrows.map((a) => ({ ...a, cells: a.cells.map((c) => (Math.floor(c / m.w) + oy) * w + (c % m.w) + ox) }));
  const mask = new Uint8Array(w * h);
  for (const a of arrows) for (const c of a.cells) mask[c] = 1;
  return { made: { ...m, w, h, arrows }, mask };
}

function load(s: ShopSave): Table {
  const m = decode(s.draft);
  if (!m) return fresh(1);
  const mask = new Uint8Array(m.w * m.h);
  for (let i = 0; i < mask.length; i++) mask[i] = s.mask[i] === '1' ? 1 : 0;
  for (const a of m.arrows) for (const c of a.cells) mask[c] = 1;
  return { made: m, mask };
}

/** The colours of the board (of its collection). */
interface Inks {
  dirs: readonly string[];
  plate: string;
  edge: string;
}

function inks(h: ShopHost, set: number): Inks {
  const { theme } = h.themeOf(set ? SETS[set - 1] : null);
  return { dirs: theme.dirs, plate: theme.plate[0], edge: theme.rim };
}

/** A board on a canvas: cell size `s`, its upper left corner at (x0, y0). */
function paint(g: CanvasRenderingContext2D, m: Made, ink: Inks, s: number, x0: number, y0: number, bad: ReadonlySet<number> = new Set()): void {
  const at = (c: number): [number, number] => [x0 + ((c % m.w) + 0.5) * s, y0 + (Math.floor(c / m.w) + 0.5) * s];
  g.lineCap = g.lineJoin = 'round';
  m.arrows.forEach((a, i) => {
    g.strokeStyle = g.fillStyle = bad.has(i) ? '#ff3b4e' : ink.dirs[a.dir];
    g.lineWidth = s * 0.26;
    g.beginPath();
    a.cells.forEach((c, k) => {
      const [x, y] = at(c);
      if (k) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    const [hx, hy] = at(a.cells[a.cells.length - 1]);
    if (a.cells.length === 1) g.moveTo(hx - DX[a.dir] * s * 0.3, hy - DY[a.dir] * s * 0.3);
    g.lineTo(hx, hy);
    g.stroke();
    const [dx, dy] = [DX[a.dir], DY[a.dir]];
    g.beginPath();
    g.moveTo(hx + dx * s * 0.46, hy + dy * s * 0.46);
    g.lineTo(hx - dy * s * 0.32 - dx * s * 0.04, hy + dx * s * 0.32 - dy * s * 0.04);
    g.lineTo(hx + dy * s * 0.32 - dx * s * 0.04, hy - dx * s * 0.32 - dy * s * 0.04);
    g.closePath();
    g.fill();
  });
  marks(g, m, s, at);
}

/** Ice (a pane with the cracks it needs), ribbons (a knot between two) and weathercocks (a pivot). */
function marks(g: CanvasRenderingContext2D, m: Made, s: number, at: (c: number) => [number, number]): void {
  m.arrows.forEach((a, i) => {
    if (a.ice) {
      g.fillStyle = 'rgba(190,236,255,0.55)';
      for (const c of a.cells) {
        const [x, y] = at(c);
        g.fillRect(x - s * 0.46, y - s * 0.46, s * 0.92, s * 0.92);
      }
      const [x, y] = at(a.cells[0]);
      g.fillStyle = '#0d2a52';
      g.font = `900 ${Math.round(s * 0.62)}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(a.ice), x, y);
    }
    if (a.vane) {
      const [x, y] = at(a.cells[0]);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x, y, s * 0.17, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#ffc53d';
      g.lineWidth = s * 0.08;
      g.beginPath();
      g.arc(x, y, s * 0.4, 0, Math.PI * 1.5);
      g.stroke();
    }
    if (a.ribbon !== undefined && a.ribbon > i) {
      // the knot joins the two cells that are beside each other
      const b = m.arrows[a.ribbon];
      const pair = a.cells.flatMap((c) => b.cells.map((d) => [c, d])).find(([c, d]) => stepDir(m.w, c, d) >= 0);
      if (!pair) return;
      const [x1, y1] = at(pair[0]);
      const [x2, y2] = at(pair[1]);
      g.strokeStyle = g.fillStyle = '#ff7ac8';
      g.lineWidth = s * 0.16;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      g.beginPath();
      g.arc((x1 + x2) / 2, (y1 + y2) / 2, s * 0.17, 0, Math.PI * 2);
      g.fill();
    }
  });
}

function squares(g: CanvasRenderingContext2D, w: number, h: number, mask: Uint8Array, ink: Inks, s: number, x0: number, y0: number): void {
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? ink.plate : ink.edge;
    const more = pass ? 0.5 : s * 0.14;
    for (let c = 0; c < w * h; c++) if (mask[c]) g.fillRect(x0 + (c % w) * s - more, y0 + Math.floor(c / w) * s - more, s + 2 * more, s + 2 * more);
  }
}

function small(c: HTMLCanvasElement, m: Made, ink: Inks): void {
  const k = Math.min(3, window.devicePixelRatio || 1);
  const [w, h] = [c.clientWidth || 64, c.clientHeight || 90];
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d');
  if (!g) return;
  const s = Math.min(c.width / (m.w + 0.6), c.height / (m.h + 0.6));
  const [x0, y0] = [(c.width - m.w * s) / 2, (c.height - m.h * s) / 2];
  const mask = new Uint8Array(m.w * m.h);
  for (const a of m.arrows) for (const x of a.cells) mask[x] = 1;
  squares(g, m.w, m.h, mask, ink, s, x0, y0);
  paint(g, m, ink, s, x0, y0);
}

/** The picture one sends: the board large, its name over it. */
export function shopPicture(h: ShopHost, m: Made): string {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext('2d');
  if (!g) return '';
  const ink = inks(h, m.set);
  const back = g.createLinearGradient(0, 0, 0, 1350);
  back.addColorStop(0, '#2a3a86');
  back.addColorStop(1, '#141a42');
  g.fillStyle = back;
  g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = '900 92px system-ui, sans-serif';
  g.fillText(nameAt(m.name), 540, 140, 980);
  g.font = '700 42px system-ui, sans-serif';
  g.fillStyle = '#c9d3ff';
  g.fillText(t('fan.arrows', { n: m.arrows.length }), 540, 204, 980);
  const b = cropped(m);
  const s = Math.min(940 / b.w, 1000 / b.h);
  const [x0, y0] = [(1080 - b.w * s) / 2, 250 + (1000 - b.h * s) / 2];
  const mask = new Uint8Array(b.w * b.h);
  for (const a of b.arrows) for (const x of a.cells) mask[x] = 1;
  squares(g, b.w, b.h, mask, ink, s, x0, y0);
  paint(g, b, ink, s, x0, y0);
  g.fillStyle = '#ffc53d';
  g.font = '900 56px system-ui, sans-serif';
  g.fillText('Fletch', 540, 1316);
  return c.toDataURL('image/png');
}

/** Which tool is in the hand (kept while the page is drawn anew). */
type Tool = 'shape' | 'arrow' | 'ice' | 'ribbon' | 'vane';
let tool: Tool = 'shape';

export function shopHtml(): string {
  return '<div class="shop"></div>';
}

/** Puts the page together in `el` and listens. A board that came in from outside is put on the table first. */
export function shopBind(h: ShopHost, el: HTMLElement, came?: Made): void {
  const save = shopSave(h);
  const box = el.querySelector('.shop') as HTMLElement;
  let table = came ? onTable(came) : load(save);

  const keepDraft = () => {
    save.draft = encode(table.made);
    save.mask = Array.from(table.mask).join('');
    h.store.save();
  };

  const bad = () => new Set(stuck(table.made));
  const solvable = () => sound(table.made);
  /** The arrow a ribbon starts from, waiting for its neighbour (-1: none). */
  let held = -1;

  let canvas: HTMLCanvasElement;
  let drawing: number[] = [];

  const draw = () => {
    const m = table.made;
    const k = Math.min(2.5, window.devicePixelRatio || 1);
    const [cw, ch] = [canvas.clientWidth, canvas.clientHeight];
    if (!cw || !ch) return;
    if (canvas.width !== Math.round(cw * k)) {
      canvas.width = Math.round(cw * k);
      canvas.height = Math.round(ch * k);
    }
    const g = canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    const s = Math.min(canvas.width / m.w, canvas.height / m.h);
    const [x0, y0] = [(canvas.width - m.w * s) / 2, (canvas.height - m.h * s) / 2];
    const ink = inks(h, m.set);
    squares(g, m.w, m.h, table.mask, ink, s, x0, y0);
    for (let c = 0; c < m.w * m.h; c++) {
      g.fillStyle = table.mask[c] ? 'rgba(127,127,160,0.45)' : 'rgba(160,175,230,0.30)';
      g.beginPath();
      g.arc(x0 + ((c % m.w) + 0.5) * s, y0 + (Math.floor(c / m.w) + 0.5) * s, s * (table.mask[c] ? 0.07 : 0.09), 0, Math.PI * 2);
      g.fill();
    }
    paint(g, m, ink, s, x0, y0, bad());
    if (held >= 0 && m.arrows[held]) {
      g.strokeStyle = '#ff7ac8';
      g.lineWidth = s * 0.08;
      for (const c of m.arrows[held].cells) g.strokeRect(x0 + (c % m.w) * s + 2, y0 + Math.floor(c / m.w) * s + 2, s - 4, s - 4);
    }
    if (drawing.length > 1) {
      const dir = stepDir(m.w, drawing[drawing.length - 2], drawing[drawing.length - 1]);
      paint(g, { ...m, arrows: [{ cells: drawing, dir: dir as 0 | 1 | 2 | 3 }] }, ink, s, x0, y0);
    } else if (drawing.length) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x0 + ((drawing[0] % m.w) + 0.5) * s, y0 + (Math.floor(drawing[0] / m.w) + 0.5) * s, s * 0.22, 0, Math.PI * 2);
      g.fill();
    }
  };

  const state = () => {
    const m = table.made;
    const n = m.arrows.length;
    const b = stuck(m).length;
    const line = box.querySelector('.shop-state') as HTMLElement;
    const risk = !b && vaneRisk(m);
    const ok = n >= MIN_ARROWS && !b && !risk;
    const kindTool = tool === 'ice' || tool === 'ribbon' || tool === 'vane';
    line.className = 'shop-state ' + (b || risk ? 'bad' : ok && !kindTool ? 'ok' : '');
    const hint = t('shop.hint.' + (tool === 'arrow' ? 'arrows' : tool));
    line.textContent = b ? t('shop.stuck', { n: b }) : risk ? t('shop.risk') : kindTool ? hint : ok ? t('shop.ok', { n }) : hint;
    box.querySelectorAll<HTMLButtonElement>('[data-need]').forEach((x) => (x.disabled = !ok));
  };

  const changed = () => {
    keepDraft();
    draw();
    state();
  };

  const cellAt = (e: PointerEvent): number => {
    const r = canvas.getBoundingClientRect();
    const m = table.made;
    const s = Math.min(r.width / m.w, r.height / m.h);
    const x = Math.floor((e.clientX - r.left - (r.width - m.w * s) / 2) / s);
    const y = Math.floor((e.clientY - r.top - (r.height - m.h * s) / 2) / s);
    return x < 0 || y < 0 || x >= m.w || y >= m.h ? -1 : y * m.w + x;
  };
  const arrowAt = (c: number) => table.made.arrows.findIndex((a) => a.cells.includes(c));

  let brush = -1;
  const down = (e: PointerEvent) => {
    const c = cellAt(e);
    if (c < 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (tool === 'shape') {
      brush = table.mask[c] ? 0 : 1;
      spot(c);
    } else if (tool !== 'arrow') piece(tool, c);
    else {
      const a = arrowAt(c);
      if (a >= 0) {
        table.made.arrows = without(table.made.arrows, a);
        h.sfx.click();
        changed();
      } else {
        drawing = [c];
        draw();
      }
    }
  };
  /** A touch with one of the three pieces in the hand. */
  const piece = (what: 'ice' | 'ribbon' | 'vane', c: number) => {
    const m = table.made;
    const i = arrowAt(c);
    const a = m.arrows[i];
    if (what === 'vane') {
      // on an empty cell a new one; then each touch turns it, the fourth takes it away
      if (!a) m.arrows.push({ cells: [c], dir: 0, vane: true });
      else if (a.vane && a.dir < 3) a.dir = (a.dir + 1) as 0 | 1 | 2 | 3;
      else if (a.vane) m.arrows = without(m.arrows, i);
      else return;
      table.mask[c] = 1;
    } else if (!a || a.vane) return;
    else if (what === 'ice') {
      if (a.ribbon !== undefined) return;
      const ice = ((a.ice ?? 0) + 1) % (Math.min(2, besideCount(m, i)) + 1);
      if (ice) a.ice = ice;
      else delete a.ice;
    } else if (a.ribbon !== undefined) {
      delete m.arrows[a.ribbon].ribbon;
      delete a.ribbon;
      held = -1;
    } else if (held >= 0 && tieable(m, held, i)) {
      m.arrows[held].ribbon = i;
      a.ribbon = held;
      held = -1;
    } else held = held === i || a.ice ? -1 : i;
    h.sfx.click();
    h.native.haptic('tap');
    changed();
  };
  const spot = (c: number) => {
    if (table.mask[c] === brush) return;
    table.mask[c] = brush;
    if (!brush) {
      const a = arrowAt(c);
      if (a >= 0) table.made.arrows = without(table.made.arrows, a);
    }
    h.sfx.tick(brush ? 1 : 3);
    changed();
  };
  const move = (e: PointerEvent) => {
    const c = cellAt(e);
    if (c < 0) return;
    if (brush >= 0) return spot(c);
    if (!drawing.length) return;
    const last = drawing[drawing.length - 1];
    if (c === last) return;
    if (c === drawing[drawing.length - 2]) drawing.pop(); // back again
    else if (drawing.length < MAX_LEN && stepDir(table.made.w, last, c) >= 0 && !drawing.includes(c) && arrowAt(c) < 0) {
      drawing.push(c);
      h.sfx.tick(2);
    } else return;
    draw();
  };
  const up = () => {
    brush = -1;
    if (drawing.length > 1) {
      for (const c of drawing) table.mask[c] = 1;
      const dir = stepDir(table.made.w, drawing[drawing.length - 2], drawing[drawing.length - 1]) as 0 | 1 | 2 | 3;
      table.made.arrows.push({ cells: drawing.slice(), dir });
      h.native.haptic('tap');
    }
    const was = drawing.length;
    drawing = [];
    if (was) changed();
  };

  const render = () => {
    const m = table.made;
    const size = GRIDS.findIndex(([w, hh]) => w === m.w && hh === m.h);
    const grade = stepOf(h.store.data, 'shop');
    const looks = [0, ...SETS.map((x, i) => (opened(h.store.data, x) ? i + 1 : 0)).filter(Boolean)];
    const button = (act: string, label: string, cls = '', need = false, icon = '') => `<button type="button" class="${cls}" data-act="${act}"${need ? ' data-need' : ''}>${icon}<span>${esc(label)}</span></button>`;
    box.innerHTML = `
<div class="shop-tools" role="group">${button('shape', t('shop.shape'), tool === 'shape' ? 'on' : '')}${button('arrow', t('shop.arrows'), tool === 'arrow' ? 'on' : '')}</div>
<div class="shop-tools shop-kinds" role="group">${(['ice', 'ribbon', 'vane'] as const).map((k) => button(k, t('play.tut.' + k + '.title'), tool === k ? 'on' : '')).join('')}</div>
<canvas class="shop-grid" style="aspect-ratio:${m.w} / ${m.h}"></canvas>
<p class="shop-state" role="status"></p>
${
  tool === 'shape'
    ? `<div class="shop-shapes">${SHAPES.map((s) => `<button type="button" data-shape="${s}" aria-label="${s}"><canvas></canvas></button>`).join('')}</div>
<div class="shop-sizes" role="group">${GRIDS.map(([w, hh], i) => `<button type="button" data-size="${i}" class="${i === size ? 'on' : ''}">${w} × ${hh}</button>`).join('')}</div>`
    : ''
}
${chooserHtml(grade, (s) => t('fan.about.' + s))}
<div class="shop-row">${button('propose', t('shop.propose'), 'shop-big', false, ICON.restart)}${button('clear', t('shop.clear'), '', false)}</div>
<h3>${esc(t('shop.name'))}</h3>
<div class="shop-name"><button type="button" data-name="-1" aria-label="-">‹</button><b>${esc(nameAt(m.name))}</b><button type="button" data-name="1" aria-label="+">›</button></div>
<h3>${esc(t('shop.look'))}</h3>
<div class="shop-looks">${looks.map((i) => `<button type="button" data-look="${i}" class="${i === m.set ? 'on' : ''}"><i style="background:linear-gradient(135deg, ${inks(h, i).plate} 40%, ${inks(h, i).dirs[0]} 40% 60%, ${inks(h, i).dirs[1]} 60% 80%, ${inks(h, i).dirs[2]} 80%)"></i><span>${esc(i ? t('set.name.' + SETS[i - 1].id) : t('set.world'))}</span></button>`).join('')}</div>
<div class="shop-row">${button('play', t('shop.play'), 'shop-go', true, ICON.play)}</div>
<div class="shop-row">${button('send', t('shop.send'), '', true, ICON.share)}${button('picture', t('shop.picture'), '', true, ICON.share)}${button('keep', t('shop.keep'), '', true, ICON.check)}</div>
${
  save.boards.length
    ? `<h3>${esc(t('shop.kept'))}</h3><div class="shop-kept">${save.boards
        .map((code, i) => {
          const b = decode(code);
          return b ? `<div><button type="button" data-load="${i}"><canvas></canvas><small>${esc(nameAt(b.name))}</small></button><button type="button" class="x" data-drop="${i}" aria-label="×">×</button></div>` : '';
        })
        .join('')}</div>`
    : ''
}`;
    canvas = box.querySelector('.shop-grid') as HTMLCanvasElement;
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    const on = (sel: string, run: (e: HTMLElement) => void) => box.querySelectorAll<HTMLElement>(sel).forEach((b) => b.addEventListener('click', () => h.click(() => run(b))));
    on('[data-act]', (b) => act(b.dataset.act as string));
    on('[data-size]', (b) => {
      const next = fresh(Number(b.dataset.size));
      next.made.name = table.made.name;
      next.made.set = table.made.set;
      table = next;
      redo();
    });
    on('[data-shape]', (b) => {
      table.mask = buildMask(b.dataset.shape as ShapeName, m.w, m.h, new RNG(3));
      table.made.arrows = [];
      redo();
    });
    on('[data-name]', (b) => {
      table.made.name = (table.made.name + Number(b.dataset.name) + NAMES.length) % NAMES.length;
      redo();
    });
    on('[data-look]', (b) => {
      table.made.set = Number(b.dataset.look);
      redo();
    });
    on('[data-load]', (b) => {
      const made = decode(save.boards[Number(b.dataset.load)]);
      if (!made) return;
      table = onTable(made);
      redo();
      box.closest('.scroll')?.scrollTo({ top: 0 });
    });
    on('[data-drop]', (b) => {
      save.boards.splice(Number(b.dataset.drop), 1);
      redo();
    });
    bindChooser(box, (s) => {
      setStep(h.store.data, 'shop', s);
      redo();
    }, (s) => t('fan.about.' + s));
    box.querySelectorAll<HTMLElement>('[data-shape]').forEach((b) => {
      const [w, hh] = [9, 11];
      const mask = buildMask(b.dataset.shape as ShapeName, w, hh, new RNG(3));
      const c = b.querySelector('canvas') as HTMLCanvasElement;
      c.width = w * 8;
      c.height = hh * 8;
      const g = c.getContext('2d');
      if (!g) return;
      g.fillStyle = '#dfe6ff';
      for (let i = 0; i < w * hh; i++) if (mask[i]) g.fillRect((i % w) * 8, Math.floor(i / w) * 8, 8.3, 8.3);
    });
    box.querySelectorAll<HTMLElement>('[data-load]').forEach((b) => {
      const made = decode(save.boards[Number(b.dataset.load)]);
      if (made) small(b.querySelector('canvas') as HTMLCanvasElement, made, inks(h, made.set));
    });
    draw();
    state();
  };

  const redo = () => {
    keepDraft();
    render();
  };

  const act = (what: string) => {
    const m = table.made;
    if (what === 'shape' || what === 'arrow' || what === 'ice' || what === 'ribbon' || what === 'vane') {
      tool = what;
      held = -1;
      render();
    } else if (what === 'propose') {
      m.arrows = propose(m.w, m.h, table.mask, stepOf(h.store.data, 'shop'), 1 + Math.floor(Math.random() * 1e6));
      h.sfx.hint();
      changed();
    } else if (what === 'clear') {
      m.arrows = [];
      changed();
    } else if (!solvable()) return;
    else if (what === 'play') h.play(cropped(m));
    else if (what === 'send') h.native.share(`${t('shop.share', { name: nameAt(m.name) })}\n${shopLink(encode(cropped(m)))}`);
    else if (what === 'picture') h.native.shareImage(shopPicture(h, m), `${t('shop.share', { name: nameAt(m.name) })}\n${shopLink(encode(cropped(m)))}`);
    else if (what === 'keep') {
      const code = encode(cropped(m));
      save.boards = [code, ...save.boards.filter((x) => x !== code)].slice(0, KEPT);
      h.native.haptic('win');
      redo();
    }
  };

  render();
  requestAnimationFrame(draw); // (measured once the page is laid out)
}
