// 3.0: the toy that waits inside a musical card. The screens of the card (cards-ui.ts) only know `ShowToy`; the 3D toys
// (toy3d.ts) can take the place of this stand-in, which is the clay picture of the album: it hops in, breathes, and
// swells a little with every note it sings.

import { calm } from './motion';
import { mouth } from './musicbox';

export interface ToyOnShow {
  /** It leaves, with everything it needed. */
  remove(): void;
}

/**
 * Shows the toy `key` (a picture of the album) in `box`, on its lower edge. `onSing` is called once, when it stands and
 * looks at the player: its song can start. The promise is kept as soon as it is on the screen.
 */
export type ShowToy = (box: HTMLElement, key: string, onSing: () => void) => Promise<ToyOnShow>;

const HOP_MS = 620;

export const showPicture: ShowToy = (box, key, onSing) => {
  const el = document.createElement('div');
  el.className = 'ct' + (calm() ? '' : ' hop');
  el.innerHTML = '<i></i><img alt="" draggable="false">';
  const img = el.lastElementChild as HTMLImageElement;
  img.src = `assets/pics/${key}.webp`;
  let raf = 0;
  let gone = false;
  let open = 0;
  const breathe = () => {
    if (gone) return;
    // Wide and low while it breathes in, tall while it sings.
    open += (mouth() - open) * 0.45;
    img.style.transform = `scale(${1 - 0.035 * open}, ${1 + 0.085 * open})`;
    raf = requestAnimationFrame(breathe);
  };
  return new Promise((resolve) => {
    let on = false;
    const start = () => {
      if (on || gone) return;
      on = true;
      box.appendChild(el);
      window.setTimeout(() => {
        if (gone) return;
        onSing();
        if (!calm()) breathe();
      }, calm() ? 60 : HOP_MS);
      resolve({
        remove: () => {
          gone = true;
          cancelAnimationFrame(raf);
          el.remove();
        },
      });
    };
    img.onload = start;
    img.onerror = start; // without the picture there is still the song
    if (img.complete) start();
    window.setTimeout(start, 2500); // a very slow network: nobody waits for it
  });
};
