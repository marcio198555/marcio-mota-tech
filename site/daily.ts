// 4.0: the page « arrow puzzle of the day »: draws the board of the date (day.ts), counts the mistakes, lets the player send
// the result to friends, shows yesterday's answer and the six boards before today. All it keeps is one small entry in the
// browser: the last day solved, the days in a row and that result.
import { boardSvg, paperSvg } from './board';
import { dateOf, dayBoard, dayOf } from './day';
import { playBoard } from './play-board';

interface Words {
  arrow: string;
  arrows: string;
  perfect: string;
  one: string;
  many: string;
  share: string;
  copied: string;
  message: string;
  next: string;
  streak: string;
}
interface Kept {
  day: number;
  row: number;
  marks: string;
}
const $ = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
const T = JSON.parse($('words').textContent as string) as Words;
const lang = document.documentElement.lang;
const put = (s: string, v: Record<string, number>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => `${v[k]}`);
const long = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' });
const short = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric' });
const KEY = 'fletch-day';
const TOYS = ['bee', 'fox', 'penguin', 'turtle', 'unicorn', 'whale', 'panda', 'owl', 'rocket', 'gift', 'heart'];

const kept = (): Kept | null => {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null;
    return k && typeof k.day === 'number' ? k : null;
  } catch {
    return null;
  }
};
const today = dayOf(new Date());
let board = document.querySelector('.day .bd') as HTMLElement;
const blank = board.cloneNode(true) as HTMLElement;
let shown = today;
let marks = '';

const title = (day: number): string => long.format(dateOf(day));
/** Ten marks a line: a green one for each arrow that left, a red one for each mistake. */
const lines = (m: string): string => (m.match(/.{1,10}/g) ?? []).map((x) => x.replace(/o/g, '🟩').replace(/x/g, '🟥')).join('\n');

function result(day: number, m: string): void {
  const bad = m.replace(/o/g, '').length;
  $('said').textContent = bad ? (bad > 1 ? put(T.many, { n: bad }) : T.one) : T.perfect;
  $('marks').textContent = lines(m);
  const k = kept();
  $('row').textContent = day === today && k && k.row > 1 ? put(T.streak, { n: k.row }) : '';
  $('row').hidden = !$('row').textContent;
  $('result').hidden = false;
  marks = m;
  clock();
}
/** How long until the next board. */
function clock(): void {
  const now = new Date();
  if (dayOf(now) !== today) return location.reload();
  const left = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()) / 60000);
  $('next').textContent = put(T.next, { h: Math.floor(left / 60), m: left % 60 });
}

function show(day: number): void {
  const b = dayBoard(day);
  const next = blank.cloneNode(true) as HTMLElement;
  next.dataset.b = JSON.stringify({ w: b.w, h: b.h, a: b.a.map((x) => x.slice(0, 2)) });
  (next.querySelector('svg') as SVGElement).outerHTML = boardSvg(b, T.arrow, title(day));
  (next.querySelector('.won') as HTMLImageElement).src = `/img/toys/${TOYS[((day % TOYS.length) + TOYS.length) % TOYS.length]}.webp`;
  board.replaceWith(next);
  board = next;
  shown = day;
  let m = '';
  $('date').textContent = title(day);
  $('count').textContent = put(T.arrows, { n: b.a.length });
  $('result').hidden = true;
  playBoard(board, {
    tap: (ok) => (m += ok ? 'o' : 'x'),
    won: () => {
      const k = kept();
      if (day === today && k?.day !== today) {
        try {
          localStorage.setItem(KEY, JSON.stringify({ day, row: k?.day === today - 1 ? k.row + 1 : 1, marks: m } as Kept));
        } catch {
          /* private window */
        }
      }
      result(day, m);
      m = '';
      $('result').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
  });
  for (const x of document.querySelectorAll<HTMLElement>('.days button')) x.setAttribute('aria-pressed', `${Number(x.dataset.day) === day}`);
}

show(today);
const k = kept();
if (k?.day === today) result(today, k.marks);

const old = dayBoard(today - 1);
$('yesterday').innerHTML = paperSvg(old, title(today - 1), 99);
$('yesterday-date').textContent = title(today - 1);
const days = document.querySelector('.days') as HTMLElement;
for (let d = today - 6; d < today; d++) {
  const x = document.createElement('button');
  x.type = 'button';
  x.dataset.day = `${d}`;
  x.textContent = short.format(dateOf(d));
  x.addEventListener('click', () => {
    show(d === shown ? today : d);
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  days.append(x);
}

const button = $('share') as HTMLButtonElement;
button.addEventListener('click', async () => {
  const text = `${T.message} · ${title(shown)}\n${lines(marks)}\n${location.origin}${location.pathname}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text }));
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = T.copied;
    setTimeout(() => (button.textContent = T.share), 2200);
  } catch {
    /* no clipboard here */
  }
});
setInterval(clock, 20000);
document.addEventListener('visibilitychange', () => !document.hidden && clock());
