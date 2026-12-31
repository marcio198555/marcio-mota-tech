// 4.0: every player chooses how he plays: the style (plain, for those who love the puzzle itself, or the family's with
// its lands and toys) and the view (flat boards, or eggs and balls to turn). Asked once at the first start; the
// settings change it at any time.
// 4.0.1: a NEW player is asked one thing only, after his first board: the style, with two tall pictures; one tap and he
// plays. The 3D is shown to him two levels later, as an invitation (main.ts: offer3d). Who comes from an older version
// gets the whole page once (style and view): he knows the game, and the views are what is new for him.

import { t } from './i18n';

export type Style = 'pure' | 'family';
export type View = '2d' | '3d';

const card = (group: string, v: string, title: string, sub: string, on: boolean): string =>
  `<button type="button" class="mode-card ${v}${on ? ' on' : ''}" data-g="${group}" data-v="${v}" aria-pressed="${on}"><i></i><span><b>${title}</b><small>${sub}</small></span></button>`;

/** The page of the choice, over everything. `done` gets what was chosen when the player presses the button. */
export function chooseStyle(
  host: HTMLElement,
  now: { style: Style; view: View; hard?: number; lone?: boolean; little?: boolean },
  click: () => void,
  done: (style: Style, view: View, hard?: number, little?: boolean) => void,
): { close(): void } {
  const pick = { ...now };
  // 4.0.1: with `hard` the page comes from the home screen: it also asks how hard, and its button says OK
  const panel = now.hard !== undefined;
  // 4.0.1: `lone`: the style only (a new player): no card is lit before he taps, and his tap is the answer
  const lone = !!now.lone && !panel;
  let chosen: Style | null = null;
  let small = false;
  let timer = 0;
  let gone = 0;
  const root = document.createElement('div');
  // (second round) the page leaves: it stays there for a moment, empty and see-through, so that the second tap of a
  // quick finger does not land on the card or the arrow that was under its button
  const leave = (): void => {
    root.replaceChildren();
    root.classList.add('gone');
    gone = window.setTimeout(() => root.remove(), 380);
  };
  root.className = lone ? 'mode-page two lone' : panel ? 'mode-page two panel' : 'mode-page two';
  // (last round) the page measures itself, whatever the font of the phone: the four words of the difficulty row get
  // smaller together until none loses a letter (Ukrainian « Середньо » at 320 px), and where long words make the page
  // higher than the screen its pictures give way (Russian at 320 x 568: the button was 7 px too low)
  const fit = (): void => {
    if (!root.isConnected) return;
    // a new player: the pictures give way until the title and the last line are on the screen, then the line under each name goes
    if (lone) {
      root.removeAttribute('data-brief');
      root.style.removeProperty('--k');
      const over = (): boolean => {
        const [r, a, b] = [root, root.firstElementChild, root.lastElementChild].map((x) => (x as Element).getBoundingClientRect());
        return a.top < r.top + 6 || b.bottom > r.bottom - 6;
      };
      for (let k = 0.95; k > 0.55 && over(); k -= 0.05) root.style.setProperty('--k', k.toFixed(2));
      if (over()) root.setAttribute('data-brief', '');
      for (let k = 0.5; k > 0.25 && over(); k -= 0.05) root.style.setProperty('--k', k.toFixed(2));
      return;
    }
    if (!panel) return;
    const words = [...root.querySelectorAll<HTMLElement>('.mode-hard button')];
    for (const b of words) b.style.fontSize = '';
    let size = words.length ? parseFloat(getComputedStyle(words[0]).fontSize) || 14 : 0;
    while (size > 10 && words.some((b) => b.scrollWidth > b.clientWidth)) {
      size -= 0.5;
      for (const b of words) b.style.fontSize = size + 'px';
    }
    root.removeAttribute('data-trim');
    root.removeAttribute('data-brief');
    const pic = root.querySelector<HTMLElement>('.mode-card i');
    let high = pic ? parseFloat(getComputedStyle(pic).height) || 0 : 0;
    // 5.0: on a very small screen the line under each name goes before its picture gets too low to show anything
    if (high && high - (root.scrollHeight - root.clientHeight) / 2 < 62) root.setAttribute('data-brief', '');
    for (let i = 0; i < 4 && high > 20; i++) {
      const over = root.scrollHeight - root.clientHeight;
      if (over <= 0) break;
      high = Math.max(20, Math.floor(high - over / 2 - 1));
      root.style.setProperty('--pic', high + 'px');
      root.setAttribute('data-trim', '');
    }
  };
  const draw = (): void => {
    paint();
    fit();
  };
  const paint = (): void => {
    root.dataset.style = pick.style;
    root.dataset.view = pick.view; // 4.0.1: each card shows a real picture of what the player gets (box.css)
    if (lone) {
      root.innerHTML =
        `<h1>${t('mode.ask')}</h1>` +
        `<div class="mode-row">${card('style', 'family', t('mode.family'), t('mode.family.sub'), chosen === 'family' && !small)}${card('style', 'pure', t('mode.pure'), t('mode.pure.sub'), chosen === 'pure')}</div>` +
        // 5.0: a phone in the hands of a small child
        (now.little ? `<div class="mode-row one">${card('little', 'little', t('little.title'), t('little.pick'), small)}</div>` : '') +
        `<p>${t('mode.note')}</p>`;
      if (chosen) root.classList.add('picked');
      return;
    }
    // (opened from the home screen it is not a question any more: its first title is the word « style », like the two under it)
    root.innerHTML =
      `<h1>${panel ? t('mode.style') : t('mode.ask')}</h1>` +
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
    if (lone) {
      if (chosen || (b.dataset.g !== 'style' && b.dataset.g !== 'little')) return; // (one answer: a second finger changes nothing)
      click();
      small = b.dataset.g === 'little';
      chosen = pick.style = small ? 'family' : (b.dataset.v as Style);
      draw();
      timer = window.setTimeout(() => {
        leave();
        done(pick.style, pick.view, undefined, small);
      }, 240); // (the card lights up for a moment: the player sees what he took)
      return;
    }
    click();
    if (b.classList.contains('mode-go')) {
      leave();
      done(pick.style, pick.view, pick.hard);
      return;
    }
    if (b.dataset.g === 'hard') pick.hard = Number(b.dataset.v);
    else if (b.dataset.g === 'style') pick.style = b.dataset.v as Style;
    else if (b.dataset.g === 'view') pick.view = b.dataset.v === 'v3d' ? '3d' : '2d';
    draw();
  });
  host.append(root);
  fit();
  return {
    close: () => {
      window.clearTimeout(timer);
      window.clearTimeout(gone);
      root.remove();
    },
  };
}
