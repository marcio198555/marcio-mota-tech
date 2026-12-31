// 5.0: one choice of difficulty for every game: the same four steps, names, colours and pictures everywhere.
// A game asks for its step (stepOf), shows the chooser before it starts (askStep, or chooserHtml on its own page)
// and remembers the choice for itself (setStep). Changing costs nothing and can be done at any time.

import { t } from './i18n';
import { sign } from './signs';
import type { Sign } from './signs';
import type { Save } from './store';
import type { UI } from './ui';

/** 0 easy, 1 medium, 2 hard, 3 expert. */
export type Step = 0 | 1 | 2 | 3;
export const ALL_STEPS: readonly Step[] = [0, 1, 2, 3];

/** Picture and colour of each step; its name is t('hard.' + step). */
export const LOOK: readonly { sign: Sign; color: string }[] = [
  { sign: 'heart', color: '#3fca84' },
  { sign: 'star', color: '#46a6ff' },
  { sign: 'flame', color: '#ff9436' },
  { sign: 'cup', color: '#d86bf0' },
];

/** A number as it was saved (or nothing) as a step: what is not one of the four counts as `or`. */
export function toStep(v: unknown, or: Step = 1): Step {
  return v === 0 || v === 1 || v === 2 || v === 3 ? v : or;
}

/** What a step changes on every flat board, besides the board itself. */
export interface Rules {
  hearts: number;
  /** One help for nothing on every board. */
  freeHint: boolean;
  /** Holding an arrow shows its way. */
  peek: boolean;
  /** An arrow that can go lights up by itself when the player is stuck (it teaches). */
  teach: boolean;
}
export const RULES: readonly Rules[] = [
  { hearts: 5, freeHint: true, peek: true, teach: true },
  { hearts: 3, freeHint: true, peek: true, teach: false },
  { hearts: 2, freeHint: false, peek: true, teach: false },
  { hearts: 2, freeHint: false, peek: false, teach: false },
];

export const stepName = (s: Step): string => t('hard.' + s);
/** What a step changes on the flat boards (hearts and help). */
export const aboutRules = (s: Step): string => t('long.rules.' + s);
/** The same for games whose boards also grow with the step. */
export const aboutSized = (s: Step): string => `${t('long.size.' + s)} · ${t('long.rules.' + s)}`;

/** The journey and its eggs keep their choice where version 4 put it (settings.hard). */
const OLD = (game: string): boolean => game === 'journey' || game === 'eggs';

/** The step of a game: the player's choice for it, else what he chose for the journey, else medium. */
export function stepOf(save: Save, game: string): Step {
  const main = toStep(save.settings.hard);
  return OLD(game) ? main : toStep(save.steps?.[game], main);
}

export function setStep(save: Save, game: string, step: Step): void {
  if (OLD(game)) save.settings.hard = step;
  else (save.steps ??= {})[game] = step;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** A small mark "picture + name" of a step, for a button or a title. */
export function stepBadge(s: Step): string {
  return `<span class="df-badge df-${s}">${sign(LOOK[s].sign)}<b>${esc(stepName(s))}</b></span>`;
}

/** The chooser: four big buttons and, below, one line that says what the chosen step changes (`about`). */
export function chooserHtml(step: Step, about?: (s: Step) => string): string {
  const cards = ALL_STEPS.map(
    (s) =>
      `<button type="button" class="df-card df-${s}${s === step ? ' on' : ''}" data-df="${s}" aria-pressed="${s === step}">${sign(LOOK[s].sign)}<b>${esc(stepName(s))}</b><span class="df-pips">${ALL_STEPS.map((k) => `<i${k <= s ? ' class="on"' : ''}></i>`).join('')}</span></button>`,
  ).join('');
  return `<div class="df"><div class="df-row" role="group" aria-label="${esc(t('hard.pick'))}">${cards}</div>${
    about ? `<p class="df-about df-${step}" aria-live="polite">${esc(about(step))}</p>` : ''
  }</div>`;
}

/** Makes the chooser inside `root` work. */
export function bindChooser(root: ParentNode, onPick: (s: Step) => void, about?: (s: Step) => string): void {
  const box = root.querySelector('.df');
  if (!box) return;
  box.querySelectorAll<HTMLElement>('[data-df]').forEach((b) =>
    b.addEventListener('click', () => {
      const s = toStep(Number(b.dataset.df));
      box.querySelectorAll<HTMLElement>('[data-df]').forEach((o) => {
        o.classList.toggle('on', o === b);
        o.setAttribute('aria-pressed', String(o === b));
      });
      const p = box.querySelector('.df-about');
      if (p && about) {
        p.textContent = about(s);
        p.className = 'df-about df-' + s;
      }
      onPick(s);
    }),
  );
}

export interface AskStep {
  /** Name of the game that is about to start. */
  title: string;
  step: Step;
  /** What the step changes in this game. */
  about?: (s: Step) => string;
  /** Words of the button that starts (default: « Play »). */
  go?: string;
  /** Another button under it (for example « continue the board begun »). */
  more?: { label: string; run: () => void };
  onPick: (s: Step) => void;
  onGo: (s: Step) => void;
  onDismiss?: () => void;
}

/** The dialog before a game: what it is, the four steps, play. */
export function askStep(ui: UI, o: AskStep): void {
  let step = o.step;
  ui.modal({
    title: o.title,
    sign: 'dial',
    cls: 'df-sheet',
    html: chooserHtml(step, o.about) + `<p class="df-anytime">${esc(t('long.anytime'))}</p>`,
    actions: [
      { label: o.go ?? t('home.play'), kind: 'primary', run: () => o.onGo(step) },
      ...(o.more ? [{ label: o.more.label, run: o.more.run }] : []),
    ],
    onDismiss: o.onDismiss ?? (() => undefined),
  });
  bindChooser(
    ui.sheetEl,
    (s) => {
      step = s;
      o.onPick(s);
      ui.fitSheet();
    },
    o.about,
  );
}
