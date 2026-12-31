// 5.0: the light of the land falls on the menus. Behind every page lies the land the player is in, far out of focus (a very small
// picture, assets/worlds/l), and glass, sheets and shadows take its colour. tools/land_light.py makes both, dark (or light) enough for
// words anywhere; css/zz9.css uses them. The plain style keeps its calm room.

import { LAND_LIGHT } from './land-light';

const NAMES = ['--v-bg1', '--v-bg0', '--v-sheet', '--v-sheet2', '--v-surface', '--v-surface2', '--v-under', '--v-tint'] as const;
let now = '';

export function lightMenus(id: string, mode: 'dark' | 'light', pure: boolean): void {
  const c = pure ? null : LAND_LIGHT[id]?.[mode === 'light' ? 'd' : 'n'];
  const key = c ? `${id}:${mode}` : '';
  if (key === now) return;
  now = key;
  const s = document.documentElement.style;
  NAMES.forEach((n, i) => (c ? s.setProperty(n, c[i]) : s.removeProperty(n)));
  if (c) s.setProperty('--land-light', `url(assets/worlds/l/${id}${mode === 'light' ? '-day' : ''}.webp)`);
  else s.removeProperty('--land-light');
}
