// 4.0: the try: three boxes one after the other, as a page of its own (`bash build.sh box`).

import { Sfx } from './audio';
import { BoxHome } from './box-home';
import { BoxScreen } from './box-ui';
import type { Riddle } from './box-ui';
import { detectLanguage, setLanguage } from './i18n';
import { allowAnyChip } from './toy-show';

const LAND = 'assets/worlds/meadow-day.webp';
export const TRY: readonly Riddle[] = [
  { key: 'rabbit', others: ['fox', 'owl'], shape: { w: 3, d: 3, h: 4, lid: false }, seed: 3, land: LAND, night: false, land3: 'meadow' },
  { key: 'fox', others: ['catface', 'dogface'], shape: { w: 4, d: 4, h: 5, lid: false }, seed: 8, land: LAND, night: false, land3: 'meadow' },
  { key: 'penguin', others: ['panda', 'koala'], shape: { w: 5, d: 5, h: 6, lid: false }, seed: 5, land: LAND, night: false, land3: 'meadow' },
];

function boxDemo(host: HTMLElement): void {
  setLanguage(detectLanguage());
  const q = new URLSearchParams(location.search);
  if (q.has('debug')) allowAnyChip();
  // The try has no guard against a page that was closed twice while it started: it would say « no 3D » for nothing.
  try {
    localStorage.removeItem('fletch.toy');
  } catch {
    /* a frame without storage */
  }
  const sfx = new Sfx();
  let at = Math.max(0, Number(q.get('box')) - 1 || 0);
  let page: { close(): void } | null = null;
  window.addEventListener('pointerdown', () => sfx.unlock(), true);
  // How smooth it runs on the phone at hand: told at the end, for a picture of the screen.
  const steps: number[] = [];
  let last = 0;
  const tick = (now: number) => {
    if (last && now - last < 500 && !document.hidden) steps.push(now - last);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const smooth = (): string => {
    const s = steps.slice(60).sort((a, b) => a - b);
    if (s.length < 120) return '';
    const mean = s.reduce((a, b) => a + b, 0) / s.length;
    return `${Math.round(1000 / mean)} · ${Math.round(1000 / s[Math.floor(s.length * 0.95)])} images/s`;
  };
  const show = async () => {
    page?.close();
    if (at >= TRY.length) {
      const home = new BoxHome(host, sfx, TRY.map((r) => r.key), 'meadow', LAND, false, () => {
        at = 0;
        void show();
      }, 'meadow');
      page = home;
      (window as unknown as { __box: unknown }).__box = home;
      await home.open();
      const note = document.createElement('div');
      note.className = 'box-note';
      note.textContent = smooth();
      home.root.append(note);
      return;
    }
    const round = q.has('round') ? Number(q.get('round')) : 1; // an egg; ?round=0: the box
    const box = new BoxScreen(
      host,
      sfx,
      { ...TRY[at], round, shape: { ...TRY[at].shape, lid: round > 0.5 } }, // an egg is closed on top
      {
        haptic: (k) => navigator.vibrate?.(k === 'tap' ? 8 : k === 'bump' ? [18, 40, 28] : [14, 50, 14, 50, 30]),
        beat: (w) => navigator.vibrate?.(w.flatMap((x, i) => (i ? [Math.max(0, x - w[i - 1] - 6), 6] : [9]))),
        next: () => {
          at++;
          void show();
        },
      },
      at === 0,
    );
    page = box;
    (window as unknown as { __box: unknown }).__box = box;
    const ok = await box.open().catch((e: unknown) => {
      box.why = String(e).slice(0, 120);
      return false;
    });
    if (!ok) {
      const none = document.createElement('div');
      none.className = 'box-none';
      none.textContent = 'La 3D ne démarre pas ici. Dis-le-moi, avec le nom de ton téléphone.';
      const why = document.createElement('small');
      why.style.cssText = 'display:block;margin-top:8px;font-weight:500;opacity:.7';
      why.textContent = box.why || 'no reason';
      none.append(why);
      box.root.append(none);
    }
  };
  void show();
}

boxDemo(document.getElementById('app') as HTMLElement);
