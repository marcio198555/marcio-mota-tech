// 3.0: the toy that waits inside a musical card. The screens of the card (cards-ui.ts) only know `ShowToy`. A phone that
// can shows the toy in real 3D: it falls into the landscape of the card, lands with a squash, opens its eyes, looks at
// the player and sings; then it can be turned and poked. Everywhere else its clay picture hops in, breathes, and swells a
// little with every note.

import { sceneryUrl } from './scenery';
import { calm } from './motion';
import { lips, mouth } from './musicbox';
import type { ToyData } from './toy-data';
import { FEET, STRIP, loadScene } from './toy-scene';
import type { Scene } from './toy-scene';
import { ToyShow, dress, fetchToyData, stageColor, toyStage, warmUp } from './toy-show';
import type { Box } from './toy-show';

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

// ---- in real 3D ------------------------------------------------------------------------------------------------------

/** What waits for its entrance: the toy and the landscape around it, loaded while the friend plays. */
let ready: { key: string; world: string; data: ToyData | null; scene: Scene | null } = { key: '', world: '', data: null, scene: null };

/** The board can be played: now its toy (about 400 kB) and the landscape of the card are made ready. */
export function prepareToy(key: string, land: string, night: boolean): void {
  const url = sceneryUrl(land, night ? 'dark' : 'light');
  if (ready.key === key && ready.world === url && ready.data) return;
  const mine = (ready = { key, world: url, data: null, scene: null } as typeof ready);
  const here = () => ready === mine;
  // Not in the first second: the board comes in then.
  window.setTimeout(() => {
    if (!here()) return;
    void fetchToyData(key).then((d) => {
      if (!here() || !d) return;
      mine.data = d;
      warmUp(d, here);
      void loadScene(url, night).then((s) => {
        mine.scene = s;
      });
    });
  }, 1200);
}

const HIGH = 0.62;
const DROP_S = 0.12;
const CONFETTI = ['#FFD166', '#FF7F72', '#79CCFF', '#B5E352', '#D3BDFF', '#FFFFFF'];

export const showReal: ShowToy = (box, key, onSing) => {
  const { data, scene } = ready;
  const stage = data && data.key === key ? toyStage() : null;
  const host = document.getElementById('app');
  if (!data || !stage || !stage.ready(true) || !host) return showPicture(box, key, onSing);
  host.classList.add('card-toy');
  const show = new ToyShow(host, stage);
  if (scene) {
    stage.setLook(scene.look);
    stage.scenery(scene.soft, scene.strip, STRIP, scene.ground);
    show.tiltMost = 0.3; // the landscape is a picture: it cannot be seen from above
  } else dress(stage, stageColor(key));
  show.onBack = () => scene && stage.scenery(scene.soft, scene.strip, STRIP, scene.ground);
  const toy = show.add(data);
  const life = toy.life;
  let t = 0;
  let landed = -1;
  let sang = false;
  let wide = 0;
  /** The place on the page that the toy has to itself: its feet stand near the lower edge of `box`. */
  const place = () => {
    const h = host.getBoundingClientRect();
    const r = box.getBoundingClientRect();
    if (!r.height || Math.abs(wide - r.width * 4096 - r.top - r.height) < 0.5) return;
    wide = r.width * 4096 + r.top + r.height;
    // A little more than its box: only a hop reaches up to the words.
    const free: Box = { x: r.left - h.left, y: r.top - h.top - r.height * 0.26, w: r.width, h: r.height * 1.26 };
    const feet = free.y + free.h - Math.min(14, free.h * 0.04);
    show.shot = show.frameToy(free, toy, -1, feet);
    if (!scene) return;
    // The ground of the landscape lies under the feet (as in the wake-up).
    const size = Math.max(show.width * 2.08, show.height * 1.2);
    const y = show.spotOf(0, -1, 0)[1];
    stage.landBox = [(show.width / 2 - size / 4) / show.width, (y - FEET * size) / show.height, size / 2 / show.width, size / show.height, FEET];
  };
  const land = () => {
    if (landed >= 0) return;
    landed = t;
    if (!calm()) show.confetti(CONFETTI, 0, -0.2, 60, 0.9);
  };
  life.sleep(true);
  life.onLand = land;
  if (calm()) land();
  else life.hover = HIGH;
  show.open = false;
  show.onTap = () => box.click();
  show.onTouch = (_, tap) => tap && box.click();
  show.onNap = () => !box.isConnected && show.dispose();
  show.onFrame = (dt) => {
    const was = t;
    t += dt;
    const passed = (at: number) => was < at && t >= at;
    place();
    stage.alpha = Math.min(1, t / (calm() ? 0.01 : 0.34));
    if (!calm() && passed(DROP_S)) {
      life.hover = 0;
      life.drop(HIGH);
    }
    if (landed < 0 && t > 1.5) land(); // whatever happens, it sings
    if (landed < 0) return;
    if (passed(landed + 0.3)) {
      life.sleep(false);
      life.look(0, 0.12, 1.2);
    }
    if (!sang && t > landed + (calm() ? 0.35 : 0.72)) {
      sang = true;
      show.open = true;
      onSing();
    }
    if (sang) life.sing(...lips());
    else life.sing(0);
  };
  const c = stage.canvas;
  c.style.opacity = '0';
  place();
  stage.alpha = 0;
  show.step(0);
  void c.offsetWidth;
  c.style.opacity = '1';
  show.play();
  return Promise.resolve({
    remove: () => {
      show.dispose();
      host.classList.remove('card-toy');
    },
  });
};
