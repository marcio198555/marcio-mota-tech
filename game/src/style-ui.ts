// 4.0: every player chooses how he plays: the style (plain, for those who love the puzzle itself, or the family's with
// its lands and toys) and the view (flat boards, or eggs and balls to turn). Asked once at the first start; the
// settings change it at any time.

import { t } from './i18n';

export type Style = 'pure' | 'family';
export type View = '2d' | '3d';

const card = (group: string, v: string, title: string, sub: string, on: boolean): string =>
  `<button type="button" class="mode-card ${v}${on ? ' on' : ''}" data-g="${group}" data-v="${v}" aria-pressed="${on}"><i></i><span><b>${title}</b><small>${sub}</small></span></button>`;

/** The page of the choice, over everything. `done` gets what was chosen when the player presses the button. */
export function chooseStyle(
  host: HTMLElement,
  now: { style: Style; view: View; hard?: number },
  click: () => void,
  done: (style: Style, view: View, hard?: number) => void,
): { close(): void } {
  const pick = { ...now };
  // 4.0.1: with `hard` the page comes from the home screen: it also asks how hard, and its button says OK
  const panel = now.hard !== undefined;
  const root = document.createElement('div');
  root.className = panel ? 'mode-page two panel' : 'mode-page two';
  const draw = (): void => {
    root.dataset.style = pick.style;
    root.dataset.view = pick.view; // 4.0.1: each card shows a real picture of what the player gets (box.css)
    root.innerHTML =
      `<h1>${t('mode.ask')}</h1>` +
      `<div class="mode-row">${card('style', 'pure', t('mode.pure'), t('mode.pure.sub'), pick.style === 'pure')}${card('style', 'family', t('mode.family'), t('mode.family.sub'), pick.style === 'family')}</div>` +
      `<h2>${t('mode.view')}</h2>` +
      `<div class="mode-row">${card('view', 'v2d', t('mode.2d'), t('mode.2d.sub'), pick.view === '2d')}${card('view', 'v3d', t('mode.3d'), t('mode.3d.sub'), pick.view === '3d')}</div>` +
      (panel
        ? `<h2>${t('hard.pick')}</h2><div class="mode-hard" role="group" aria-label="${t('hard.pick')}">${[0, 1, 2, 3]
            .map((h) => `<button type="button" data-g="hard" data-v="${h}" class="${h === pick.hard ? 'on' : ''}" aria-pressed="${h === pick.hard}">${t('hard.' + h)}</button>`)
            .join('')}</div><button type="button" class="mode-go">${t('common.ok')}</button>`
        : `<button type="button" class="mode-go">${t('mode.go')}</button><p>${t('mode.note')}</p>`);
  };
  draw();
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b) return;
    click();
    if (b.classList.contains('mode-go')) {
      root.remove();
      done(pick.style, pick.view, pick.hard);
      return;
    }
    if (b.dataset.g === 'hard') pick.hard = Number(b.dataset.v);
    else if (b.dataset.g === 'style') pick.style = b.dataset.v as Style;
    else if (b.dataset.g === 'view') pick.view = b.dataset.v === 'v3d' ? '3d' : '2d';
    draw();
  });
  host.append(root);
  return { close: () => root.remove() };
}
