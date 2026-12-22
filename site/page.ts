// 2.1: the landing page: its living board, the video that loads only when asked for, the language menu.

import { startDemo } from './demo';

const demo = document.getElementById('demo');
if (demo) startDemo(demo);

// The game opens in the language of this page (read by keepLanguage in game/src/web.ts). The English page
// is where everybody lands first, so it says nothing about the visitor's language.
const here = document.documentElement.lang.toLowerCase();
if (here !== 'en') {
  for (const a of document.querySelectorAll('a.play')) {
    a.addEventListener('click', () => {
      try {
        localStorage.setItem('fletch.hl', here);
      } catch {
        /* storage blocked: the game follows the browser's language */
      }
    });
  }
}

const poster = document.querySelector<HTMLAnchorElement>('.poster');
poster?.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return; // a new tab: the link does it
  e.preventDefault();
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${poster.dataset.video}?autoplay=1&rel=0&playsinline=1`;
  f.title = poster.textContent ?? 'Fletch';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  poster.replaceWith(f);
  f.focus();
});

const langs = document.getElementById('langs') as HTMLDetailsElement | null;
document.addEventListener('click', (e) => {
  if (langs?.open && !langs.contains(e.target as Node)) langs.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && langs?.open) {
    langs.open = false;
    langs.querySelector('summary')?.focus();
  }
});
