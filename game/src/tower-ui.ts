// 5.0: the tower with its hundred floors, as one walks past it on its page, and the piece of it that is shown between two
// floors. The storeys are of clay (tools/toys/tower.py). On every floor that is done somebody moves in: a toy looks out of the
// window (the plain style: the lights go on).

import { heldBack } from './season';
import { BLOCK, FLOORS, landingOf, ruleOf } from './fans';
import type { FanSave, Rule } from './fans';
import { t } from './i18n';
import { ICON } from './icons';
import { sign } from './signs';
import type { Sign } from './signs';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** Who lives in the tower, from the ground up. */
const TENANTS = [
  'dogface', 'catface', 'rabbit', 'teddy', 'frog', 'penguin', 'bee', 'koala', 'owl', 'panda', 'turtle', 'lion', 'ladybug', 'octopus', 'unicorn', 'crab', 'whale', 'dolphin', 'fish', 'snowman',
  'strawberry', 'robot', 'cupcake', 'ghost', 'sunflower', 'pineapple', 'icecream', 'mushroom', 'donut', 'cactus', 'watermelon', 'santa', 'apple', 'pumpkin', 'tulip', 'avocado', 'cherries', 'burger', 'gift', 'teapot',
  'heart', 'clover', 'rose', 'crown', 'shell', 'tree', 'palm', 'castle', 'house', 'mug',
];
const tenant = (floor: number): string => {
  const who = TENANTS[floor <= TENANTS.length ? floor - 1 : (floor * 7 + 3) % TENANTS.length];
  // 5.0: outside December a penguin lives where Santa does, a cactus stands for the Christmas tree
  return !heldBack(who) ? who : who === 'santa' ? 'penguin' : 'cactus';
};

/** The sign of a floor with a rule of its own. */
export const RULE_SIGN: Record<Rule, Sign | ''> = { plain: '', gold: 'gold', clock: 'clock', lock: 'lock', fog: 'mystery', bomb: 'bomb', mono: 'arrow', boss: 'flag' };

function storey(floor: number, state: 'lit' | 'now' | 'up', hero: string, pure: boolean): string {
  const rule = RULE_SIGN[ruleOf(floor)];
  const kind = pure ? Math.floor((floor - 1) / BLOCK) % 4 : Math.floor((floor - 1) / BLOCK) % 10;
  // (within a block the storeys take turns: with and without flowers)
  const pic = pure ? `p/f${(kind + floor) % 4}` : `f${floor % 2 ? kind : (kind + 1) % 10}`;
  const flowers = Number(pic.slice(-1)) % 2 ? ' fl' : '';
  const inside = state === 'lit' ? (pure ? '' : `<img src="assets/pics/t/${tenant(floor)}.webp" alt="" loading="lazy" draggable="false">`) : '';
  return `<div class="tw-f ${state}${flowers}" data-floor="${floor}"><img class="tw-p" src="assets/tower/${pic}.webp" alt="" draggable="false"><span class="tw-w">${inside}</span><i></i><i></i><em>${floor}</em>${
    rule ? `<b class="tw-r">${sign(rule)}</b>` : ''
  }${state === 'now' ? `<span class="tw-at">${hero ? `<img src="assets/pics/${hero}.webp" alt="" draggable="false">` : sign('arrow')}</span>` : ''}</div>`;
}

const piece = (name: string, pure: boolean, more = ''): string => `<div class="tw-${name}"><img class="tw-p" src="assets/tower/${pure ? 'p/' : ''}${name}.webp" alt="" draggable="false">${more}</div>`;

/** Things that fly past, by the height of a floor. */
const SKY: readonly [number, string, number, number][] = [
[3.4, 'bee', 91, 34], [8, 'ladybug', 8, 30], [16.5, 'sailboat', 92, 44], [27.5, 'plane', 9, 56], [38, 'heart', 92, 32], [47.5, 'plane', 91, 50], [58, 'owl', 8, 44], [69, 'star', 92, 34], [77.5, 'rocket', 8, 52], [88, 'ufo', 91, 56], [96.5, 'rocket', 8, 42],
];

/** The whole page: the tower from the ground (at the bottom) to its roof, and the button below it. `hero` '': the plain style. */
export function towerHtml(T: FanSave['tower'], hero: string): string {
  const pure = !hero;
  const upTo = Math.max(FLOORS, Math.ceil((T.floor + 1) / BLOCK) * BLOCK);
  const here = T.floor + 1;
  let rows = piece('ground', pure);
  for (let f = 1; f <= upTo; f++) {
    rows += storey(f, f < here ? 'lit' : f === here ? 'now' : 'up', hero, pure);
    if (f % BLOCK === 0 && f < upTo) rows += piece('landing', pure, `<span class="tw-n${T.floor >= f ? ' on' : ''}">${T.floor >= f ? ICON.check : ''}<b>${f}</b></span>`);
  }
  rows += piece('roof', pure);
  const things = pure ? '' : SKY.filter(([f]) => f <= upTo).map(([f, key, x, w]) => `<img class="tw-s" src="assets/pics/${key === 'star' ? 'i' : 't'}/${key}.webp" alt="" loading="lazy" draggable="false" style="bottom:${((f / upTo) * 100).toFixed(1)}%;left:${x}%;width:${w}px">`).join('');
  // clouds, from the first floors up to where the stars begin
  const clouds = pure ? '' : Array.from({ length: Math.round(upTo * 0.42) }, (_, i) => {
    const left = i % 2 === 0;
    const k = (i * 7) % 5;
    return `<img class="tw-c" src="assets/tower/cloud${i % 3 ? 0 : 1}.webp" alt="" loading="lazy" draggable="false" style="bottom:${(2.2 + (i * 58) / Math.round(upTo * 0.42)).toFixed(1)}%;${left ? 'left' : 'right'}:${-34 + k * 15}px;width:${74 + ((i * 5) % 4) * 17}px;opacity:${(0.95 - i * (0.75 / (upTo * 0.42))).toFixed(2)}${left ? '' : ';transform:scaleX(-1)'}">`;
  }).join('');
  const hearts = [0, 1, 2].map((i) => `<i class="${i < T.hearts ? 'on' : 'off'}">${sign('heart')}</i>`).join('');
  return `<div class="tw-page${pure ? ' pure' : ''}">
  <div class="tw-road"><div class="tw-sky">${clouds}${things}<div class="tw-tower">${rows}</div></div></div>
  <div class="tw-foot">
    <div class="tw-info"><span class="tw-hearts">${hearts}</span>${landingOf(here) ? `<span>${esc(t('fan.landing', { n: landingOf(here) }))}</span>` : ''}${T.best > T.floor ? `<span>${esc(t('fan.record'))} ${T.best}</span>` : ''}</div>
    <button type="button" class="cta slim fan-go" data-do="play">${ICON.play}<span><b>${esc(t('fan.floor', { n: here }))}</b></span></button>
    ${T.best ? '' : `<p class="fan-rule">${esc(t('fan.tower.rule'))}</p>`}
  </div></div>`;
}

/** Between two floors: the floor that is done gets its tenant, and he goes one up. `floor`: the one that is done now. */
export function climbHtml(floor: number, hearts: number, hero: string): string {
  const pure = !hero;
  let rows = '';
  for (let f = Math.max(1, floor - 2); f <= floor + 2; f++) {
    rows += storey(f, f <= floor ? 'lit' : 'up', '', pure).replace('tw-f lit', f === floor ? 'tw-f lit new' : 'tw-f lit');
    if (f % BLOCK === 0) rows += piece('landing', pure);
  }
  return `<div class="tw-box${pure ? ' pure' : ''}"><div class="tw-tower">${rows}</div><span class="tw-hero">${hero ? `<img src="assets/pics/${hero}.webp" alt="" draggable="false">` : sign('arrow')}</span></div>
  <div class="tw-say"><b>${esc(t('fan.floor', { n: floor + 1 }))}</b><span class="tw-hearts">${[0, 1, 2].map((i) => `<i class="${i < hearts ? 'on' : 'off'}">${sign('heart')}</i>`).join('')}</span></div>`;
}
