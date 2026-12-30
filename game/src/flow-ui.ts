// 3.0: what shows between two boards. The stars of the level that is done, in the middle, for a moment; then its result
// in a slim strip that takes the place of the top bar, so it never lies over the board: the stars and the time, play
// again, challenge a friend, home. It goes away by itself, or at once when a heart is lost; the pause button brings it back.

import { sign } from './signs'; // 5.0

export interface StripAction {
  /** Name for tests and styles. */
  id: string;
  icon: string;
  label: string;
  /** 4.0.2: its word stands beside its sign, where there is room (the one button a player does not know yet). */
  told?: boolean;
  run: () => void;
}

export interface StripOptions {
  /** 0 to 3; -1: a board that is still being played. */
  stars: number;
  /** Second line: which level (left out when there is little room), and its time. */
  name: string;
  time: string;
  /** A small prize next to the stars. */
  gain?: string;
  actions: StripAction[];
  /** Opened by the pause button: it stays, and this goes on with the game. */
  resume?: StripAction;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

const stars = (n: number): string => [1, 2, 3].map((k) => `<i class="${k <= n ? 'on' : ''}">${sign('star')}</i>`).join('');

export class Strip {
  private readonly el: HTMLElement;
  private timer = 0;

  constructor(private readonly row: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'strip';
    this.el.className = 'strip';
    row.appendChild(this.el);
  }

  get open(): boolean {
    return this.row.classList.contains('stripped');
  }

  /** `ms` 0: until something closes it. */
  show(o: StripOptions, ms: number): void {
    window.clearTimeout(this.timer);
    const button = (a: StripAction) =>
      `<button class="ibtn${a.told ? ' told' : ''}" data-do="${a.id}" aria-label="${esc(a.label)}">${a.icon}${a.told ? `<span>${esc(a.label)}</span>` : ''}</button>`;
    // Above the time: the stars of a level that was won, or in a pause the name of this one.
    this.el.innerHTML = `${o.resume ? button(o.resume) : ''}<div class="st-res" role="status">${
      o.stars >= 0
        ? `<span class="st-stars" role="img" aria-label="${o.stars}/3">${stars(o.stars)}${o.gain ? `<b dir="ltr">${esc(o.gain)}</b>` : ''}</span><small><span>${esc(o.name)} · </span>${esc(o.time)}</small>`
        : `<small class="st-name">${esc(o.name)}</small><small>${esc(o.time)}</small>`
    }</div>${o.actions.map(button).join('')}`;
    const all = o.resume ? [o.resume, ...o.actions] : o.actions;
    this.el.querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => all.find((a) => a.id === (b as HTMLElement).dataset.do)?.run()));
    this.el.classList.toggle('many', all.length > 3);
    // 4.0.2: (a reviewer: « icons without words ») the new thing, a picture or a set of colours, says its name. Only
    // where the whole row still fits: on a narrow phone or in a long language it stays a sign alone.
    const told = this.el.querySelector('.ibtn.told');
    this.el.classList.toggle('telling', !!told);
    if (told && this.el.scrollWidth > this.el.clientWidth + 1) {
      told.classList.remove('told');
      this.el.classList.remove('telling');
    }
    this.row.classList.add('stripped');
    if (ms) this.timer = window.setTimeout(() => this.hide(), ms);
  }

  hide(): void {
    window.clearTimeout(this.timer);
    this.row.classList.remove('stripped');
  }
}

/** The stars of a level in the middle of the screen. `off`: they fly up into the strip. */
export class WinStars {
  constructor(private readonly el: HTMLElement) {}

  /** 4.0.1: `word`: a word of praise: the win has a moment of its own. 5.0: `hero`: the player's toy jumps for joy ('' in the plain style). */
  show(n: number, word = '', hero = ''): void {
    this.el.innerHTML = `<i class="ws-rays"></i><div class="ws-row">${stars(n)}</div>${hero ? `<span class="ws-hero"><img src="assets/pics/${hero}.webp" alt=""></span>` : ''}${word ? '<p class="ws-word"></p>' : ''}`;
    const w = this.el.querySelector('.ws-word');
    if (w) w.textContent = word;
    this.el.className = 'wstars on' + (hero ? ' toy' : '');
  }

  off(): void {
    if (this.el.classList.contains('on')) this.el.className = 'wstars up' + (this.el.classList.contains('toy') ? ' toy' : '');
  }

  /** 4.0.1 (second round): the stars of a win are on the screen at this moment. */
  get up(): boolean {
    return this.el.classList.contains('on');
  }

  clear(): void {
    this.el.className = 'wstars';
    this.el.innerHTML = '';
  }
}
