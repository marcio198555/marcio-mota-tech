// 2.1: the clay landscapes of the worlds, modelled and lit for this game (tools/clay). They are separate
// files next to the page (assets/worlds/<id>.webp, <id>-day.webp for the light theme), loaded when a world
// is shown; without them its colours stay.

export function sceneryUrl(id: string, mode: 'dark' | 'light'): string {
  return `assets/worlds/${id}${mode === 'light' ? '-day' : ''}.webp`;
}

/** Small picture of the ground of a world, for its card. */
export function sceneryThumb(id: string, mode: 'dark' | 'light'): string {
  return `<img class="w-scene" src="assets/worlds/t/${id}${mode === 'light' ? '-day' : ''}.webp" alt="" loading="lazy" decoding="async" onerror="this.remove()">`;
}

/** Shows the landscape of a world behind the board, or behind the home screen (where the cards stand on its ground). */
export function showScenery(box: HTMLElement, id: string, mode: 'dark' | 'light', place: 'game' | 'home'): void {
  box.classList.toggle('at-home', place === 'home');
  const img = box.querySelector('.bd-pic') as HTMLImageElement | null;
  if (!img) return;
  const url = sceneryUrl(id, mode);
  if (img.dataset.url === url) return;
  img.dataset.url = url;
  img.classList.remove('on');
  img.onload = () => img.classList.add('on');
  img.onerror = () => img.classList.remove('on');
  img.src = url;
}
