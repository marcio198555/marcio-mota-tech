// 3.0: a new world opens with a small film: a flight through its clay landscape that ends exactly on the picture
// behind the board (assets/worlds/<id>.mp4, <id>-day.mp4 for the light theme, about 4 s). The player can always
// tap it away. No film on a phone that is too slow (lite) or with calm display: the name of the world stays.

import { FILMS } from './films-list';
import { lite } from './lite';
import { calm } from './motion';

type Mode = 'dark' | 'light';
/** Seconds: from here on the camera stands still, and the board may come in. */
export const FILM_S = 3.6;

/** The first picture of a film, 54 x 108: out of focus on the screen until the film runs. */
const first = (key: string) => `assets/worlds/f/${key}.webp`;
const name = (id: string, mode: Mode) => `${id}${mode === 'light' ? '-day' : ''}`;
let kept: { key: string; blob: Promise<string | null> } | null = null;

/** Test mode (?debug&film): films also on an emulator without a graphics chip. */
const always = /[?&]debug\b/.test(location.search) && /[?&]film\b/.test(location.search);

export function hasFilm(id: string, mode: Mode): boolean {
  return (always || !lite()) && !calm() && FILMS.indexOf(name(id, mode)) >= 0;
}

/** Loads the film of the next world ahead, so that it can start at once. The whole file goes into memory: the app has no server that could send parts of it. */
export function readyFilm(id: string, mode: Mode): Promise<string | null> {
  const key = name(id, mode);
  if (kept?.key === key) return kept.blob;
  dropFilm();
  const blob = fetch(`assets/worlds/${key}.mp4`)
    .then((r) => (r.ok ? r.blob() : null))
    .then((b) => (b ? URL.createObjectURL(new Blob([b], { type: 'video/mp4' })) : null))
    .catch(() => null);
  kept = { key, blob };
  new Image().src = first(key);
  return blob;
}

export function dropFilm(): void {
  const old = kept;
  kept = null;
  void old?.blob.then((u) => u && URL.revokeObjectURL(u));
}

export interface Showing {
  /** Ends it now, softly. */
  stop(): void;
}

/**
 * Plays the film of a world in the backdrop. `begun` is called when the first picture is on the screen, `still` when
 * the camera stands still, `failed` when it cannot start within a moment (then nothing was shown).
 */
export function playFilm(box: HTMLElement, id: string, mode: Mode, on: { begun(): void; still(): void; failed(): void }): Showing {
  const v = document.createElement('video');
  v.className = 'bd-film';
  v.muted = true; // its sound is made by the game (audio.ts), so that one switch rules everything
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('aria-hidden', 'true');
  v.preload = 'auto';
  v.disablePictureInPicture = true;
  const start = document.createElement('img');
  start.className = 'bd-first';
  start.alt = '';
  start.onload = () => start.classList.add('on');
  start.onerror = () => start.remove();
  start.src = first(name(id, mode));
  box.classList.add('opening');
  /** The film (or the picture of the land) covers it now. */
  const covered = () => {
    box.classList.remove('opening');
    window.setTimeout(() => start.remove(), 450);
  };
  let state: 'load' | 'run' | 'gone' = 'load';
  let quiet = false;
  const still = () => {
    if (quiet) return;
    quiet = true;
    on.still();
  };
  const end = () => {
    if (state === 'gone') return;
    state = 'gone';
    window.clearTimeout(late);
    still();
    box.classList.remove('filming');
    delete document.documentElement.dataset.film;
    v.classList.remove('on');
    window.setTimeout(() => {
      v.pause();
      v.removeAttribute('src');
      v.remove();
      dropFilm();
    }, 420);
  };
  const fail = () => {
    if (state !== 'load') return end();
    state = 'gone';
    quiet = true;
    window.clearTimeout(late);
    v.remove();
    start.classList.remove('on');
    covered();
    dropFilm();
    on.failed();
  };
  const late = window.setTimeout(fail, always ? 20000 : 1200);
  const tick = () => {
    if (state !== 'run') return;
    if (v.currentTime >= FILM_S) still();
    if (v.ended || v.currentTime >= (v.duration || 99) - 0.05) return end();
    requestAnimationFrame(tick);
  };
  v.addEventListener('playing', () => {
    if (state !== 'load') return;
    state = 'run';
    window.clearTimeout(late);
    box.classList.add('filming');
    document.documentElement.dataset.film = '1';
    v.classList.add('on');
    covered();
    on.begun();
    tick();
  });
  v.addEventListener('error', fail);
  document.addEventListener('visibilitychange', function hidden() {
    if (state === 'gone') document.removeEventListener('visibilitychange', hidden);
    else if (document.hidden) end();
  });
  (box.querySelector('.bd-pic') ?? box).after(start, v);
  void readyFilm(id, mode).then((url) => {
    if (state !== 'load') return;
    if (!url) return fail();
    v.src = url;
    void v.play().catch(fail);
  });
  return { stop: () => (state === 'load' ? fail() : end()) };
}
