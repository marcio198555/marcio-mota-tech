// 4.0: the page where a musical card is made (tools/site.py, maker_pages): a name, a toy, and the card is on its way. It draws
// the very board that the friend will get (game/src/cards.ts), without loading the game.
import { Board } from '../game/src/board';
import type { Occasion } from '../game/src/cards';
import { cardBoard, cardPicture, cardYear, cleanName, encodeCard, INFO, occasionsOn, rude } from '../game/src/cards';

interface Words {
  lang: string;
  base: string;
  /** The page for birthdays begins with a birthday, whatever the day. */
  start?: Occasion;
  you: string;
  need: string;
  rude: string;
  copied: string;
  copy: string;
  share: Record<string, string>;
  toys: Record<string, string>;
}
const w = JSON.parse(document.getElementById('words')!.textContent!) as Words;
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const to = $<HTMLInputElement>('to');
const by = $<HTMLInputElement>('by');
const view = $('view');
const said = $('said');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
let occasion: Occasion = w.start ?? occasionsOn()[0];
let toy = INFO[occasion].toys[0];
let timer = 0;

try {
  by.value = cleanName(localStorage.getItem('fletch-card-from') ?? '');
} catch {
  /* storage blocked */
}

/** The board of the card: dark letters under white arrows; an arrow that leaves uncovers its colours. */
function draw(): void {
  window.clearTimeout(timer);
  const name = cleanName(to.value);
  const card = { occasion, to: name && !rude(name) ? name : w.you, year: occasion === 'newyear' ? cardYear() : 0 };
  const pic = cardPicture(card);
  const level = cardBoard(card, pic);
  let s = '';
  for (let y = 0; y < pic.h; y++)
    for (let x = 0; x < pic.w; x++) {
      const c = pic.cells[y * pic.w + x];
      if (c) s += `<rect data-c="${y * pic.w + x}" x="${x * 10 + 0.4}" y="${y * 10 + 0.4}" width="9.2" height="9.2" rx="2.4" style="--c:${pic.colors[c - 1]}"/>`;
    }
  for (const a of level.arrows) {
    const p = a.cells.map((c) => [(c % level.w) * 10 + 5, Math.floor(c / level.w) * 10 + 5]);
    const [hx, hy] = p[p.length - 1];
    const dx = DX[a.dir];
    const dy = DY[a.dir];
    s +=
      `<g data-a="${a.id}" style="--x:${dx * 60}px;--y:${dy * 60}px"><path d="M${p.map((q) => q.join(' ')).join('L')}"/><circle cx="${p[0][0]}" cy="${p[0][1]}" r="1.9"/>` +
      `<path class="tip" d="M${hx + dx * 4.4} ${hy + dy * 4.4}L${hx - dx * 0.8 - dy * 3.2} ${hy - dy * 0.8 + dx * 3.2}L${hx - dx * 0.8 + dy * 3.2} ${hy - dy * 0.8 - dx * 3.2}Z"/></g>`;
  }
  view.innerHTML = `<svg viewBox="-4 -4 ${pic.w * 10 + 8} ${pic.h * 10 + 8}" aria-hidden="true">${s}</svg>`;
  const cell = new Map([...view.querySelectorAll<SVGRectElement>('rect')].map((r) => [Number(r.dataset.c), r]));
  const board = new Board(level);
  let step = 0;
  const next = (): void => {
    const free = board.freeArrows();
    if (!free.length) {
      if (!calm) timer = window.setTimeout(draw, 2600);
      return;
    }
    const id = free[(step++ * 5) % free.length]; // here and there, as somebody would tap them
    board.remove(id);
    view.querySelector(`[data-a="${id}"]`)?.classList.add('go');
    for (const c of level.arrows[id].cells) cell.get(c)?.classList.add('on');
    if (!calm) timer = window.setTimeout(next, 230);
    else if (board.remaining > level.arrows.length / 2) next();
  };
  timer = window.setTimeout(next, calm ? 0 : 900);
}

function choose(o: Occasion, k?: string): void {
  occasion = o;
  toy = k ?? INFO[o].toys[0];
  document.querySelectorAll<HTMLElement>('[data-o]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.o === o)));
  $<HTMLImageElement>('scene').src = `/img/cards/${o}.jpg`;
  const box = $('toys');
  box.textContent = '';
  for (const key of INFO[o].toys) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', w.toys[key]);
    b.setAttribute('aria-pressed', String(key === toy));
    const i = new Image(64, 64);
    i.src = `/play/assets/pics/${key}.webp`;
    i.alt = '';
    b.append(i);
    b.addEventListener('click', () => {
      toy = key;
      box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    box.append(b);
  }
}

/** The message with the link, or null when the name is missing or cannot stand on a card. */
function message(): { text: string; url: string } | null {
  const name = cleanName(to.value);
  const from = cleanName(by.value);
  const bad = !name || rude(name) ? to : rude(from) ? by : null;
  said.textContent = bad ? (name && bad === to ? w.rude : bad === by ? w.rude : w.need) : '';
  if (bad) {
    bad.focus();
    return null;
  }
  try {
    localStorage.setItem('fletch-card-from', from);
  } catch {
    /* storage blocked */
  }
  const url = `${w.base}/card/${occasion}/${w.lang}/#${encodeCard({ occasion, to: name, from, toy, year: occasion === 'newyear' ? cardYear() : 0 })}`;
  return { text: w.share[occasion].replace('{name}', name).replace('{url}', url), url };
}

let wait = 0;
to.addEventListener('input', () => {
  said.textContent = '';
  window.clearTimeout(wait);
  wait = window.setTimeout(draw, 220);
});
document.querySelectorAll<HTMLElement>('[data-o]').forEach((b) =>
  b.addEventListener('click', () => {
    choose(b.dataset.o as Occasion);
    draw();
    if (b.dataset.up) $('maker').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }),
);
$('maker').addEventListener('submit', (e) => {
  e.preventDefault();
  const m = message();
  if (m) window.open('https://wa.me/?text=' + encodeURIComponent(m.text), '_blank', 'noopener');
});
const other = $('other');
if (!('share' in navigator)) other.textContent = w.copy;
other.addEventListener('click', async () => {
  const m = message();
  if (!m) return;
  if ('share' in navigator) {
    try {
      await navigator.share({ text: m.text });
    } catch {
      /* the person closed the sheet */
    }
    return;
  }
  try {
    await (navigator as Navigator).clipboard.writeText(m.text);
    said.textContent = w.copied;
  } catch {
    said.textContent = m.url;
  }
});
$('see').addEventListener('click', () => {
  const m = message();
  if (m) window.open(m.url, '_blank', 'noopener');
});
choose(occasion);
draw();
