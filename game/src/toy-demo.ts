// 3.0: a page to check the toys quickly (index.html?toys, never in the app or on the web site): one toy large with a
// button for every move, six toys at once, and the wake-up of its picture.

import { PICTURE_COUNT, RESERVE_COUNT, picture } from './pictures';
import type { Picture } from './pictures';
import { loadFew, toyKeys } from './toy-data';
import { ToyShow, allowAnyChip, dress, fetchToyData, stageColor, toyStage } from './toy-show';
import { WakeUp } from './toy-wake';

export async function toyDemo(host: HTMLElement): Promise<void> {
  allowAnyChip();
  const page = document.createElement('div');
  page.style.cssText = 'position:absolute;inset:0;z-index:60;background:#0c1022;overflow:hidden';
  const bar = document.createElement('div');
  bar.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:30;display:flex;flex-wrap:wrap;gap:6px;padding:8px;justify-content:center;font:600 13px system-ui';
  const info = document.createElement('div');
  info.style.cssText = 'position:absolute;left:8px;top:8px;z-index:30;color:#fff;font:600 12px ui-monospace,monospace;white-space:pre;pointer-events:none;text-shadow:0 1px 2px #000';
  page.append(bar, info);
  host.append(page);
  const all = [...Array.from({ length: PICTURE_COUNT }, (_, i) => picture(i + 1)), ...Array.from({ length: RESERVE_COUNT }, (_, i) => picture(-i - 1))].filter((p): p is Picture => !!p);
  const keys = [...new Set([...all.map((p) => p.key), ...toyKeys()])].filter((k) => toyKeys().includes(k));
  const q = new URLSearchParams(location.search);
  let at = Math.max(0, keys.indexOf(q.get('toys') || ''));
  let six = q.has('six');
  const level = Number(q.get('level') || 0); // the shorter lists of triangles: 1 or 2
  let show: ToyShow | null = null;
  let voice = 0;
  let t = 0;
  const wake = new WakeUp(page);
  const stage = toyStage();
  if (!stage) {
    info.textContent = 'no WebGL 2 here';
    return;
  }
  stage.ready(true);
  const free = () => ({ x: 0, y: 20, w: page.clientWidth, h: page.clientHeight - bar.offsetHeight - 30 });
  const load = async () => {
    wake.leave(true);
    show?.dispose();
    const s = new ToyShow(page, stage);
    show = s;
    stage.alpha = 1;
    dress(stage, stageColor(keys[at]));
    voice = 0;
    let n = 0;
    let sum = 0;
    s.onFrame = (dt) => {
      t += dt;
      sum += dt;
      if (++n >= 30) {
        info.textContent = `${keys[at]}  ${(n / sum).toFixed(0)} fps  ${((sum / n) * 1000).toFixed(1)} ms  ${stage.canvas.width}x${stage.canvas.height}`;
        n = sum = 0;
      }
      for (const [i, y] of s.toys.entries()) y.life.sing(voice ? Math.max(0, Math.sin(t * 7 + i * 0.7)) ** 0.6 * (Math.sin(t * 0.9 + i) > -0.6 ? 1 : 0) : 0);
    };
    const names = six ? [0, 1, 2, 3, 4, 5].map((i) => keys[(at + i) % keys.length]) : [keys[at]];
    for (const [i, k] of names.entries()) {
      const d = await fetchToyData(k);
      if (!d || show !== s) continue;
      if (level) await loadFew(k); // before its lists go to the graphics chip
      const toy = six ? s.add(d, { x: i % 2 ? 0.98 : -0.98, z: 1 - 1.75 * Math.floor(i / 2), scale: 0.74 }) : s.add(d);
      toy.level = level;
    }
    if (show !== s || !s.toys.length) return;
    s.shot = six ? { at: [0, -0.35, -0.75], far: 10, pitch: 0.5, x: page.clientWidth / 2, y: free().h * 0.52, px: Math.min(page.clientWidth / 4.1, free().h / 5.2) } : s.frameToy(free(), s.toys[0]);
  };
  const each = (f: (l: ToyShow['toys'][number]['life']) => void) => show?.toys.forEach((x) => f(x.life));
  const go = (d: number) => {
    at = (at + d + keys.length) % keys.length;
    pick.value = keys[at];
    void load();
  };
  const button = (label: string, f: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'padding:9px 11px;border-radius:12px;border:0;background:rgba(12,16,34,.72);color:#fff;font:inherit';
    b.onclick = () => {
      f();
      show?.play();
    };
    bar.append(b);
  };
  const pick = document.createElement('select');
  pick.style.cssText = 'padding:8px;border-radius:12px;font:inherit;max-width:120px';
  pick.innerHTML = keys.map((k) => `<option>${k}</option>`).join('');
  pick.value = keys[at];
  pick.onchange = () => go(keys.indexOf(pick.value) - at);
  button('‹', () => go(six ? -6 : -1));
  bar.append(pick);
  button('›', () => go(six ? 6 : 1));
  button('hop', () => each((l) => l.hop(0.35)));
  button('turn', () => each((l) => l.hop(0.45, 1)));
  button('poke', () => each((l) => l.poke(0.2, 0.1)));
  button('sing', () => (voice = voice ? 0 : 1));
  button('dance', () => each((l) => l.dance(l.dancing ? 0 : 116)));
  button('spin', () => each((l) => (l.grab(), l.drag(0.3, 0.016), l.release())));
  button('sleep', () => each((l) => l.sleep(l.awake === 1)));
  button('back', () => each((l) => l.face(Math.PI)));
  button('confetti', () => show?.confetti(['#FFD166', '#FF7F72', '#79CCFF', '#B5E352', '#FFFFFF'], 0, 0));
  button('one / six', () => {
    six = !six;
    void load();
  });
  button('wake up', () => {
    const p = all.find((x) => x.key === keys[at]);
    if (!p) return;
    wake.prepare(p.key);
    const start = () => {
      if (!wake.ready(p.key)) return void window.setTimeout(start, 60);
      show?.dispose();
      show = null;
      const w = page.clientWidth - 40;
      const h = (w * p.h) / p.w;
      wake.start({ picture: p, rect: { x: 20, y: (page.clientHeight - h) / 2 - 40, w, h }, mouth: () => Math.max(0, Math.sin(performance.now() / 130)) * 0.9, alive: () => !show, onLand: () => {}, onLeave: () => {}, onTap: () => wake.finish() });
    };
    start();
  });
  page.addEventListener('keydown', (e) => e.key === 'ArrowRight' && go(1));
  (window as unknown as { __toys: unknown }).__toys = { go, load, get show() { return show; }, wake };
  await load();
}
