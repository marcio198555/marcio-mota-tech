// 3.0: web views from before the summer of 2020 (Chromium below 84) know `gap` only in a grid: in a flex box buttons and
// words would touch each other. There, and only there, the gaps become margins. Phones with updates never run this.

type Gap = readonly [row: number, column: number];
type Side = 'marginInlineStart' | 'marginInlineEnd' | 'marginTop' | 'marginBottom';

/** What the style sheets wanted: the gaps of a box, and the margins of its parts before they were changed. */
const gaps = new WeakMap<Element, Gap>();
const own = new WeakMap<Element, Partial<Record<Side, number>>>();

function known(): boolean {
  const box = document.createElement('div');
  box.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
  box.append(document.createElement('div'), document.createElement('div'));
  document.body.appendChild(box);
  const ok = box.scrollHeight === 1;
  box.remove();
  return ok;
}

function push(el: HTMLElement, cs: CSSStyleDeclaration, side: Side, by: number): void {
  const mine = own.get(el) ?? {};
  own.set(el, mine);
  const base = mine[side] ?? (mine[side] = parseFloat(cs[side]) || 0);
  const v = `${base + by}px`;
  if (el.style[side] !== v) el.style[side] = v;
}

/** The gaps of one flex box. */
function mend(el: HTMLElement): void {
  const cs = getComputedStyle(el);
  if (!cs.display.endsWith('flex')) return;
  let g = gaps.get(el);
  if (!g) {
    g = [parseFloat(cs.rowGap) || 0, parseFloat(cs.columnGap) || 0];
    gaps.set(el, g);
    if (g[0] || g[1]) el.style.gap = '0px'; // for the test in a new browser: an old one ignores it anyway
  }
  const down = cs.flexDirection.startsWith('column');
  const wrap = !down && cs.flexWrap === 'wrap' && g[0] > 0;
  const by = down ? g[0] : g[1];
  if (!by && !wrap) return;
  // The parts in their order: an element, or null for bare words.
  const all: ({ el: HTMLElement; cs: CSSStyleDeclaration } | null)[] = [];
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === 1) {
      const c = getComputedStyle(n as HTMLElement);
      if (c.display === 'none' || c.position === 'absolute' || c.position === 'fixed') continue;
      all.push({ el: n as HTMLElement, cs: c });
    } else if (n.nodeType === 3 && (n as Text).data.trim()) all.push(null);
  }
  all.forEach((x, i) => {
    const next = all[i + 1];
    if (x) {
      push(x.el, x.cs, down ? 'marginBottom' : 'marginInlineEnd', i === all.length - 1 ? 0 : by);
      if (wrap) push(x.el, x.cs, 'marginTop', (g as Gap)[0]);
    } else if (next) push(next.el, next.cs, down ? 'marginTop' : 'marginInlineStart', by);
  });
  // A new line keeps its distance from the one above; the first line does not need it.
  if (wrap) push(el, cs, 'marginTop', -g[0]);
}

/** `test`: also in a browser that does not need it. */
export function mendGaps(test = false): void {
  if (!test && known()) return;
  const todo = new Set<Element>([document.body]);
  let asked = 0;
  const run = (): void => {
    asked = 0;
    const roots = Array.from(todo);
    todo.clear();
    for (const r of roots) {
      if (!r.isConnected) continue;
      mend(r as HTMLElement);
      r.querySelectorAll('*').forEach((el) => mend(el as HTMLElement));
    }
  };
  run();
  new MutationObserver((list) => {
    for (const m of list) if (Array.from(m.addedNodes).some((n) => n.nodeType === 1)) todo.add(m.target as Element);
    if (todo.size && !asked) asked = requestAnimationFrame(run);
  }).observe(document.body, { childList: true, subtree: true });
}
