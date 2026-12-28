// 4.0: the toys of the game dance and sing together on one stage, on the beats of the game's own music (108 a minute). Frame by frame: __choir.to(seconds, u).
import { ToyShow, allowAnyChip, dress, fetchToyData, toyStage } from '../../game/src/toy-show';
import type { ShownToy } from '../../game/src/toy-show';

const BPM = 108;
const B = 60 / BPM;
/** Two groups answer each other, one bar each; in the last two bars all sing. Mouths open on every beat, wider on the first of a bar. */
const mouth = (i: number, sec: number): number => {
  const b = sec / B;
  if (b < 0) return 0;
  const bar = Math.floor(b / 4);
  if (bar < 1 && Math.floor(b / 2) % 2 !== i % 2) return 0;
  const u = (b * 2 + (i % 3) * 0.05) % 1;
  return Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.3))) * (Math.floor(b * 2) % 8 === 0 ? 1 : 0.72 + 0.12 * (i % 3));
};

type Spot = readonly [key: string, x: number, z: number, scale: number, y?: number];
const WIDE: readonly Spot[] = [
  ['whale', -4.35, -2.0, 1.15], ['panda', -2.55, -2.35, 1.16], ['lion', -0.86, -2.45, 1.16], ['unicorn', 0.95, -2.45, 1.16], ['teddy', 2.65, -2.35, 1.14], ['robot', 4.4, -2.0, 1.1],
  ['frog', -3.35, 0.45, 0.98], ['heart', -1.72, 0.75, 1], ['fox', 0, 1.0, 1.12], ['penguin', 1.75, 0.75, 1], ['catface', 3.4, 0.45, 0.98], ['bee', -2.5, -3.2, 0.62, 1.72], ['rocket', 2.75, -3.4, 0.6, 1.66],
];
const TALL: readonly Spot[] = [
  ['whale', -1.95, -4.5, 1.02], ['lion', 0.05, -4.7, 1.08], ['unicorn', 2.0, -4.5, 1.02],
  ['panda', -1.85, -1.75, 1], ['fox', 0, -1.55, 1.1], ['penguin', 1.85, -1.75, 1],
  ['frog', -1.72, 1.05, 0.92], ['heart', 0, 1.3, 0.97], ['catface', 1.72, 1.05, 0.92], ['bee', -1.25, -4.4, 0.52, 2.3], ['rocket', 1.25, -4.9, 0.5, 2.25],
];

async function begin(host: HTMLElement, tall: boolean): Promise<void> {
  allowAnyChip();
  const stage = toyStage();
  if (!stage) throw new Error('no stage');
  stage.ready(true);
  const show = new ToyShow(host, stage);
  show.open = false;
  stage.alpha = 1;
  dress(stage, tall ? '#6A57E6' : '#6A57E6');
  const spots = tall ? TALL : WIDE;
  const toys: { toy: ShownToy; air: boolean }[] = [];
  for (const [key, x, z, scale, y] of spots) {
    const d = await fetchToyData(key);
    if (!d) throw new Error('no toy ' + key);
    const toy = show.add(d, y ? { x, z, scale, y } : { x, z, scale });
    toys.push({ toy, air: !!y });
  }
  show.stop();
  let t = -3 * B; // the dance starts three beats early: the turn of the eighth beat falls into the middle of the scene
  let beat = -1;
  toys.forEach((x, i) => {
    x.toy.life.sleep(false);
    if (!x.air) x.toy.life.dance(BPM);
    x.toy.life.look(0, 0.1 + (i % 3) * 0.04, 99);
  });
  (window as unknown as { __choir: unknown }).__choir = {
    show,
    /** Goes on without drawing (another machine films that part). */
    blind(on: boolean): void {
      const real = Object.getPrototypeOf(stage).ready as () => boolean;
      stage.ready = on ? () => false : () => real.call(stage);
    },
    /** Goes on to this second of the film and draws. `u`: how far the scene is, 0 to 1. */
    to(sec: number, u: number): void {
      const dt = Math.max(0.0001, sec - t);
      t = sec;
      const b = Math.floor(sec / B + 1e-6);
      if (b !== beat) {
        beat = b;
        toys.forEach((x, i) => {
          if (x.air) x.toy.life.hop(0.12);
          else if (b % 4 === 0 && (i + b / 4) % 3 === 0) x.toy.life.hop(0.3, (i + b) % 2 ? 1 : 0);
        });
        if (b === 4) show.confetti(['#FFD166', '#FF7F72', '#79CCFF', '#B5E352', '#FFFFFF'], 0, 0.6, 90, 1.4);
      }
      toys.forEach((x, i) => x.toy.life.sing(mouth(i, sec)));
      const e = u * u * (3 - 2 * u);
      const h = show.height;
      show.shot = tall
        ? { at: [0, 0.3, -1.6], far: 13 - 1.1 * e, pitch: 0.62 - 0.06 * e, x: show.width / 2 + show.width * 0.012 * Math.sin(sec * 0.9), y: h * 0.615, px: (show.width / 5.85) * (1 + 0.05 * e) }
        : { at: [0, 0.1, -0.8], far: 11.5 - 1.2 * e, pitch: 0.4 - 0.05 * e, x: show.width / 2 + show.width * 0.01 * Math.sin(sec * 0.9), y: h * 0.62, px: (h / 5.75) * (1 + 0.06 * e) };
      show.step(dt);
    },
  };
}
(window as unknown as { __beginChoir: unknown }).__beginChoir = begin;
