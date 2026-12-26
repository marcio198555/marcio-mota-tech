// 4.0: the try: three boxes one after the other (index.html?box). Not in the app yet.

import { Sfx } from './audio';
import { BoxScreen } from './box-ui';
import type { Riddle } from './box-ui';
import { allowAnyChip } from './toy-show';

const LAND = 'assets/worlds/meadow-day.webp';
export const TRY: readonly Riddle[] = [
  { key: 'rabbit', others: ['fox', 'owl'], shape: { w: 3, d: 3, h: 4, lid: false }, seed: 3, land: LAND, night: false },
  { key: 'fox', others: ['catface', 'dogface'], shape: { w: 4, d: 4, h: 5, lid: false }, seed: 8, land: LAND, night: false },
  { key: 'penguin', others: ['panda', 'koala'], shape: { w: 5, d: 5, h: 6, lid: false }, seed: 5, land: LAND, night: false },
];

export function boxDemo(host: HTMLElement): void {
  const q = new URLSearchParams(location.search);
  if (q.has('debug')) allowAnyChip();
  const sfx = new Sfx();
  let at = Math.max(0, Number(q.get('box')) - 1 || 0);
  let page: BoxScreen | null = null;
  window.addEventListener('pointerdown', () => sfx.unlock(), true);
  const show = async () => {
    page?.close();
    page = new BoxScreen(
      host,
      sfx,
      TRY[at % TRY.length],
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
    (window as unknown as { __box: unknown }).__box = page;
    if (!(await page.open())) page.root.append('no WebGL 2 here');
  };
  void show();
}
