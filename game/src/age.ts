// 5.0: how old a player is. Asked once and in a neutral way (the year of birth, on number keys) before the first
// advertisement could come and before the first game with strangers. Only the group stays on the phone, never the year:
// under 13, 13 to 15, 16 and over. Whoever is under 13, or has not answered, sees no advertisement and meets no strangers;
// nothing on the page says so, and there is no second try (a child must not learn which year opens a door). A grown-up can
// ask for the question again in the settings: he answers a multiplication first, like at the lock of the littlest ones.
// Closed twice without an answer, the third question has no cross.

import { t } from './i18n';
import { ICON } from './icons';
import type { Save } from './store';

/** 1 = under 13, 2 = 13 to 15, 3 = 16 and over. */
export type AgeGroup = 1 | 2 | 3;
/** Levels won before the question may come: one calm moment earlier than Google's own question (flow.ts). */
export const AGE_AFTER_WINS = 4;
const DAY = 86400000;
/** The young grow: after a year they are asked again. */
const AGAIN = 366 * DAY;
/** Closed without an answer: not again on the same day. */
const REST = DAY;

/** The group of somebody born in `year`; the birthday of this year may still come, so the lower of the two ages counts. 0 = not a year. */
export function groupOf(year: number, now = new Date()): AgeGroup | 0 {
  const y = now.getFullYear();
  const born = year > y + 400 ? year - 543 : year; // the calendar of Thailand
  if (!Number.isInteger(born) || born > y || born < y - 115) return 0;
  const least = y - born - 1;
  return least < 13 ? 1 : least < 16 ? 2 : 3;
}

/** What is known about this player: 0 = not asked yet, or a year ago when he was young. */
export function ageGroup(s: Save, now = Date.now()): AgeGroup | 0 {
  const a = s.age;
  if (!a || !a.g) return 0;
  return a.g < 3 && now - a.at > AGAIN ? 0 : a.g;
}

/** Advertisements and strangers: only from 13 on, and only when the player has said so. */
export const grown = (s: Save): boolean => ageGroup(s) >= 2;
/** Somebody who has said that he is under 13: his help is free, the doors to strangers are not there. */
export const small = (s: Save): boolean => ageGroup(s) === 1;
/** The question may come between two boards now. */
export const ageAsks = (s: Save, wins: number, now = Date.now()): boolean => wins >= AGE_AFTER_WINS && !ageGroup(s, now) && now - (s.age?.at ?? 0) > REST;

let open: { box: HTMLElement; end: (g: AgeGroup | 0) => void; must?: boolean } | null = null;

/** The question is on the screen. */
export const ageOpen = (): boolean => !!open;

/** The way back of the phone, or the cross: no answer, everything stays shut. */
export function closeAge(): boolean {
  if (!open) return false;
  if (!open.must) open.end(0);
  return true;
}

/** Asks for the year of birth. Answers with the group, or 0 when it was closed without an answer. */
export function askAge(s: Save, save: () => void, tap: () => void = () => undefined, how: { must?: boolean; fix?: boolean } = {}): Promise<AgeGroup | 0> {
  if (open) return Promise.resolve(0);
  return new Promise((resolve) => {
    let year = '';
    // the game asks by itself and was sent away twice: no way past it this time
    const must = !!how.must && (s.age?.n ?? 0) >= 2;
    const box = document.createElement('div');
    box.className = 'age-veil';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'age-t');
    box.innerHTML = `<div class="age-box">${must ? '' : `<button type="button" class="age-x" data-k="x" aria-label="${t('common.close')}">${ICON.close}</button>`}<h2 id="age-t">${t('age.title')}</h2><div class="age-year" aria-live="polite">${'<i></i>'.repeat(4)}</div><div class="age-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((n) => `<button type="button" data-k="${n}">${n}</button>`)
      .join('')}<button type="button" class="soft" data-k="b" aria-label="${t('age.back')}">${ICON.back}</button><button type="button" data-k="0">0</button><button type="button" class="ok" data-k="ok" aria-label="${t('common.ok')}" disabled>${ICON.check}</button></div><p>${t('age.note')}</p></div>`;
    const cells = Array.from(box.querySelectorAll('.age-year i'));
    const ok = box.querySelector<HTMLButtonElement>('.ok') as HTMLButtonElement;
    const row = box.querySelector('.age-year') as HTMLElement;
    const show = (): void => {
      cells.forEach((c, i) => {
        c.textContent = year[i] ?? '';
        c.classList.toggle('now', i === year.length);
      });
      ok.disabled = !groupOf(Number(year));
      if (year.length === 4 && ok.disabled) {
        row.classList.remove('no');
        void row.offsetWidth;
        row.classList.add('no');
      }
    };
    const end = (g: AgeGroup | 0): void => {
      if (!open || open.box !== box) return;
      open = null;
      document.removeEventListener('keydown', key, true);
      const was = ageGroup(s);
      // no second try for a child: an answer « under 13 » stays until the game asks again by itself (a year later),
      // or until a grown-up has passed the check and asked for the question (`fix`)
      if (was === 1 && g > 1 && !how.fix) g = 1;
      if (g || !was) {
        s.age = g ? { g, at: Date.now() } : { g, at: Date.now(), n: (s.age?.n ?? 0) + 1 };
        save();
      }
      box.classList.add('off');
      window.setTimeout(() => box.remove(), 220);
      resolve(g);
    };
    const press = (k: string): void => {
      tap();
      if (k === 'x') return end(0);
      if (k === 'ok') {
        const g = groupOf(Number(year));
        if (year.length === 4 && g) end(g);
        return;
      }
      if (k === 'b') year = year.slice(0, -1);
      else if (year.length < 4) year += k;
      show();
    };
    const key = (e: KeyboardEvent): void => {
      const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'b' : e.key === 'Enter' ? 'ok' : '';
      if (!k) return;
      e.preventDefault();
      e.stopPropagation();
      press(k);
    };
    box.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-k]');
      if (b && !b.disabled) press(b.dataset.k as string);
    });
    document.addEventListener('keydown', key, true);
    open = { box, end, must };
    show();
    (document.getElementById('app') ?? document.body).append(box);
  });
}

/**
 * The check for grown-ups: a multiplication, new numbers each time. True when it was solved; a wrong answer, the cross or the
 * way back close it. (Before the age question is asked again, and before the corner of the littlest ones is left.)
 */
export function askGrown(tap: () => void = () => undefined): Promise<boolean> {
  if (open) return Promise.resolve(false);
  return new Promise((resolve) => {
    const a = 12 + Math.floor(Math.random() * 8);
    const b = 6 + Math.floor(Math.random() * 4);
    let typed = '';
    let good = false;
    const box = document.createElement('div');
    box.className = 'age-veil grown';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'grown-t');
    box.innerHTML = `<div class="age-box"><button type="button" class="age-x" data-k="x" aria-label="${t('common.close')}">${ICON.close}</button><h2 id="grown-t" data-sum="${a} ${b}" dir="ltr">${a} × ${b} = ?</h2><div class="age-year" aria-live="polite" dir="ltr">${'<i></i>'.repeat(3)}</div><div class="age-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((n) => `<button type="button" data-k="${n}">${n}</button>`)
      .join('')}<button type="button" class="soft" data-k="b" aria-label="${t('age.back')}">${ICON.back}</button><button type="button" data-k="0">0</button><button type="button" class="ok" data-k="ok" aria-label="${t('common.ok')}" disabled>${ICON.check}</button></div><p>${t('little.hold')}</p></div>`;
    const cells = Array.from(box.querySelectorAll('.age-year i'));
    const ok = box.querySelector<HTMLButtonElement>('.ok') as HTMLButtonElement;
    const end = (): void => {
      if (!open || open.box !== box) return;
      open = null;
      document.removeEventListener('keydown', key, true);
      box.classList.add('off');
      window.setTimeout(() => box.remove(), 220);
      resolve(good);
    };
    const press = (k: string): void => {
      tap();
      if (k === 'x') return end();
      if (k === 'ok') {
        if (!typed) return;
        good = Number(typed) === a * b;
        return end();
      }
      if (k === 'b') typed = typed.slice(0, -1);
      else if (typed.length < 3) typed += k;
      cells.forEach((c, i) => {
        c.textContent = typed[i] ?? '';
        c.classList.toggle('now', i === typed.length);
      });
      ok.disabled = !typed;
    };
    const key = (e: KeyboardEvent): void => {
      const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'b' : e.key === 'Enter' ? 'ok' : '';
      if (!k) return;
      e.preventDefault();
      e.stopPropagation();
      press(k);
    };
    box.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-k]');
      if (btn && !btn.disabled) press(btn.dataset.k as string);
    });
    document.addEventListener('keydown', key, true);
    open = { box, end };
    cells[0].classList.add('now');
    (document.getElementById('app') ?? document.body).append(box);
  });
}

/** What needs somebody of 13 or more (strangers, a room on the net): asks once if nobody knows yet. True = come in. */
export async function doorOpens(s: Save, save: () => void, tap?: () => void): Promise<boolean> {
  if (grown(s)) return true;
  if (small(s)) return false;
  return (await askAge(s, save, tap)) >= 2;
}
