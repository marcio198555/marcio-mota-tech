// 3.0: the landing page: loops that play only while they are in view, the trailer that loads only when asked for, the
// language menu, and things that rise when they come into view.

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

// 4.0: a musical card stands on top of the page: around the New Year the one with the fireworks, else the one for birthdays.
const wishes = document.querySelectorAll<HTMLElement>('.wishes');
const today = new Date();
const newYear = (today.getMonth() === 11 && today.getDate() >= 15) || (today.getMonth() === 0 && today.getDate() <= 10);
if (wishes.length) wishes[newYear ? 0 : 1].hidden = false;

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
const loops = [...document.querySelectorAll('video')];
const wide = matchMedia('(min-width: 860px)').matches;
for (const v of loops) {
  if (wide && v.dataset.wide) {
    v.dataset.src = v.dataset.wide;
    v.poster = v.dataset.widePoster ?? v.poster;
    v.width = 1280;
    v.height = 720;
  }
}
if ('IntersectionObserver' in window) {
  if (!calm && !saver) {
    const look = new IntersectionObserver(
      (seen) => {
        for (const s of seen) {
          const v = s.target as HTMLVideoElement;
          if (s.isIntersecting) {
            if (!v.src) v.src = v.dataset.src ?? '';
            void v.play().catch(() => undefined);
          } else v.pause();
        }
      },
      { threshold: 0.25 },
    );
    for (const v of loops) look.observe(v);
  } else for (const v of loops) v.controls = true;
  const rise = new IntersectionObserver(
    (seen) => {
      for (const s of seen) {
        if (!s.isIntersecting) continue;
        s.target.classList.add('in');
        rise.unobserve(s.target);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  );
  for (const e of document.querySelectorAll('main .text, .frame, .strip, .card > img, .four > div, .film, .faq, .figs')) {
    e.classList.add('rise');
    rise.observe(e);
  }
}
if (calm || saver) for (const v of loops) v.addEventListener('play', () => (v.src ||= v.dataset.src ?? ''), { once: true });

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
