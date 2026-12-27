// 4.0: the try: three boxes one after the other, as a page of its own (`bash build.sh box`).

import { Sfx } from './audio';
import { BoxHome } from './box-home';
import { BoxScreen } from './box-ui';
import type { Riddle } from './box-ui';
import { detectLanguage, setLanguage, t } from './i18n';
import { allowAnyChip } from './toy-show';

const LAND = 'assets/worlds/meadow-day.webp';
export const TRY: readonly Riddle[] = [
  { key: 'rabbit', others: ['fox', 'owl'], shape: { w: 3, d: 3, h: 4, lid: false }, seed: 3, land: LAND, night: false, land3: 'meadow' },
  { key: 'fox', others: ['catface', 'dogface'], shape: { w: 4, d: 4, h: 5, lid: false }, seed: 8, land: LAND, night: false, land3: 'meadow' },
  { key: 'penguin', others: ['panda', 'koala'], shape: { w: 5, d: 5, h: 6, lid: false }, seed: 5, land: LAND, night: false, land3: 'meadow' },
];

/** The plain look, for the players who love the puzzle itself: three balls of stone, each bigger than the last. */
const PURE: readonly Riddle[] = [
  { key: 'rabbit', others: [], shape: { w: 3, d: 3, h: 3, lid: true }, seed: 4, land: LAND, night: true, round: 1, pure: true },
  { key: 'rabbit', others: [], shape: { w: 4, d: 4, h: 4, lid: true }, seed: 9, land: LAND, night: true, round: 1, pure: true },
  { key: 'rabbit', others: [], shape: { w: 5, d: 5, h: 5, lid: true }, seed: 6, land: LAND, night: true, round: 1, pure: true },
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
  // Every player chooses his style: plain for those who love the puzzle, or the meadow with its eggs and animals.
  let mode = q.get('mode') === 'pure' ? 'pure' : q.get('mode') === 'family' || q.has('box') ? 'family' : '';
  const choose = () => {
    page?.close();
    sfx.music.stop();
    const root = document.createElement('div');
    root.className = 'mode-page';
    root.innerHTML = '<h1></h1><button type="button" class="mode-card pure"><i></i><span><b></b><small></small></span></button><button type="button" class="mode-card family"><i></i><span><b></b><small></small></span></button><p></p>';
    (root.querySelector('h1') as HTMLElement).textContent = t('mode.ask');
    (root.querySelector('p') as HTMLElement).textContent = t('mode.note');
    for (const m of ['pure', 'family']) {
      const b = root.querySelector('.mode-card.' + m) as HTMLButtonElement;
      (b.querySelector('b') as HTMLElement).textContent = t('mode.' + m);
      (b.querySelector('small') as HTMLElement).textContent = t('mode.' + m + '.sub');
      b.onclick = () => {
        sfx.unlock();
        sfx.click();
        mode = m;
        at = 0;
        void show();
      };
    }
    host.append(root);
    page = { close: () => root.remove() };
  };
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
    if (!mode) return choose();
    page?.close();
    const list = mode === 'pure' ? PURE : TRY;
    if (at >= list.length && mode === 'pure') {
      mode = '';
      return choose();
    }
    if (at >= TRY.length) {
      const home = new BoxHome(host, sfx, TRY.map((r) => r.key), 'meadow', LAND, false, () => {
        mode = '';
        choose();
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
      mode === 'pure' ? PURE[at] : { ...TRY[at], round, shape: { ...TRY[at].shape, lid: round > 0.5 } }, // an egg is closed on top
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
    // back to the choice of the style
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'box-back';
    back.setAttribute('aria-label', t('mode.ask'));
    back.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    back.onclick = () => {
      sfx.click();
      mode = '';
      choose();
    };
    box.root.append(back);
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
