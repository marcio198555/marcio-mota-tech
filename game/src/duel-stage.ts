// 5.0: the stage of a duel: the toy of the player and his opponent stand face to face in a land, alive, in real 3D. They
// hop with every arrow, throw snowballs, shake themselves, fall asleep, dance when they win. A phone without 3D shows
// their pictures, which do the same things in a simpler way (css/duel.css).

import { lite } from './lite';
import { calm } from './motion';
import { FEET, STRIP, loadScene } from './toy-scene';
import type { Scene } from './toy-scene';
import { ToyShow, fetchToyData, toyStage } from './toy-show';
import type { ShownToy } from './toy-show';

const CONFETTI = ['#FFD166', '#FF7F72', '#79CCFF', '#B5E352', '#D3BDFF', '#FFFFFF'];
/** Half the way between the two toys, and how far they turn to each other (radians). */
const APART = 1.42;
const TURN = 0.42;

export class DuelStage {
  private show: ToyShow | null = null;
  private readonly toys: (ShownToy | null)[] = [null, null];
  private readonly pics: HTMLElement[] = [];
  private gone = false;
  private scene: Scene | null = null;

  /** `keys`: the player's toy, and the other one ('' = he is alone: a race). */
  constructor(
    readonly host: HTMLElement,
    private readonly keys: readonly [string, string],
    private readonly land: string,
    private readonly night: boolean,
  ) {
    host.style.backgroundImage = `url(assets/worlds/t/${land}${night ? '' : '-day'}.webp)`;
    host.classList.toggle('alone', !keys[1]);
    keys.forEach((k, i) => {
      const el = document.createElement('div');
      el.className = `du-pic p${i}${k ? '' : ' none'}`;
      if (k) el.innerHTML = `<i></i><img src="assets/pics/${k}.webp" alt="" draggable="false">`;
      this.pics.push(el);
      host.append(el);
    });
  }

  /** The real toys take the place of the pictures as soon as they are there. */
  async open(): Promise<void> {
    if (lite()) return;
    const stage = toyStage();
    if (!stage) return;
    const [a, b, scene] = await Promise.all([
      fetchToyData(this.keys[0]),
      this.keys[1] ? fetchToyData(this.keys[1]) : Promise.resolve(null),
      loadScene(`assets/worlds/${this.land}${this.night ? '' : '-day'}.webp`, this.night),
    ]);
    if (this.gone || !a || (this.keys[1] && !b)) return;
    for (let i = 0; i < 60 && !stage.ready(); i++) {
      await new Promise((r) => window.setTimeout(r, 80));
      if (this.gone) return;
    }
    if (!stage.ready() || stage.canvas.isConnected) return; // (the stage is busy somewhere else: the pictures stay)
    const show = new ToyShow(this.host, stage);
    this.show = show;
    this.scene = scene;
    stage.alpha = 1;
    show.tiltMost = 0.1;
    if (scene) {
      stage.setLook(scene.look);
      stage.scenery(scene.soft, scene.strip, STRIP, scene.ground);
    }
    show.onBack = () => scene && stage.scenery(scene.soft, scene.strip, STRIP, scene.ground);
    const alone = !b;
    [a, b].forEach((d, i) => {
      if (!d) return;
      const toy = show.add(d, { x: alone ? 0 : i ? APART : -APART });
      if (!alone) toy.life.face(i ? -TURN : TURN);
      toy.life.look(i ? -1.4 : 1.4, 0.1, 2);
      this.toys[i] = toy;
    });
    this.place();
    this.host.classList.add('real');
  }

  /** The two toys fill the stage, whatever its shape. */
  place(): void {
    const show = this.show;
    if (!show || this.gone) return;
    show.resize();
    const w = show.width;
    const h = show.height;
    const feet = h * 0.9;
    const wide = this.keys[1] ? APART + 1.12 : 1.5;
    const shot = show.frame({ x: 0, y: 0, w, h }, -wide, wide, 1.2);
    shot.px = Math.min(w / (2 * wide), Math.max(h * 0.5, Math.min(h * 0.8, h * 0.9 - 50)) / 2.12); // (5.0: on a low stage their heads stay below the two names)
    show.shot = shot;
    shot.y += feet - show.spotOf(0, -1, 0, shot)[1];
    if (!this.scene) return;
    const size = Math.max(w * 2.08, h * 1.2);
    const y = show.spotOf(0, -1, 0, shot)[1];
    show.stage.landBox = [(w / 2 - size / 4) / w, (y - FEET * size) / h, size / 2 / w, size / h, FEET];
  }

  /** Where the middle of a toy is on the page. */
  spot(i: number): { x: number; y: number } {
    const r = this.host.getBoundingClientRect();
    const toy = this.toys[i];
    if (this.show && toy) {
      const [x, y] = this.show.spotOf(toy.x, 0.1, 0.6);
      return { x: r.left + x, y: r.top + y };
    }
    const p = this.pics[i]?.getBoundingClientRect();
    return p && p.width ? { x: p.left + p.width / 2, y: p.top + p.height * 0.45 } : { x: r.left + r.width * (i ? 0.75 : 0.25), y: r.top + r.height / 2 };
  }

  private act(i: number, cls: string, ms: number): void {
    const el = this.pics[i];
    if (!el || this.toys[i] || calm()) return;
    el.classList.remove('hop', 'fling', 'struck', 'glad');
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), ms);
  }

  /** An arrow of this one has left. */
  hop(i: number): void {
    this.toys[i]?.life.hop(0.13);
    this.act(i, 'hop', 320);
  }

  /** It throws a snowball. */
  fling(i: number): void {
    const toy = this.toys[i];
    if (toy) {
      toy.life.hop(0.42, i ? -1 : 1);
      toy.life.sing(1);
      window.setTimeout(() => toy.life.sing(0), 420);
    }
    this.act(i, 'fling', 520);
  }

  /** A snowball has hit it. */
  struck(i: number): void {
    const toy = this.toys[i];
    if (toy) {
      toy.life.poke(i ? -0.4 : 0.4, 0.2);
      toy.life.look(0, -0.7, 1.4);
    }
    this.act(i, 'struck', 700);
  }

  /** It touched a blocked arrow. */
  slip(i: number): void {
    this.toys[i]?.life.look(i ? 0.5 : -0.5, -0.8, 0.8);
  }

  nap(i: number, on: boolean): void {
    this.toys[i]?.life.sleep(on);
    this.pics[i]?.classList.toggle('nap', on);
  }

  /** One of them has won (the round, or the duel: `whole`): it dances, the other one looks down. */
  end(winner: number, whole: boolean): void {
    this.nap(0, false);
    this.nap(1, false);
    const w = this.toys[winner];
    if (w) {
      w.life.face(0);
      w.life.hop(0.6, 1);
      if (!calm()) window.setTimeout(() => !this.gone && w.life.dance(whole ? 118 : 132), 500);
      if (whole) w.life.look(0, 0.1, 9);
    }
    const l = this.toys[1 - winner];
    l?.life.look(0, -0.9, whole ? 3 : 1.6);
    this.pics[winner]?.classList.toggle('glad', !w && !calm());
    if (whole) this.show?.confetti(CONFETTI, w ? w.x : 0, 0.2, 90, 1);
  }

  /** The next round: both look at each other again. */
  again(): void {
    this.toys.forEach((toy, i) => {
      if (!toy) return;
      toy.life.dance(0);
      toy.life.sing(0);
      toy.life.sleep(false);
      if (this.keys[1]) toy.life.face(i ? -TURN : TURN);
      toy.life.look(i ? -1.4 : 1.4, 0.1, 1.5);
    });
    for (const p of this.pics) p.classList.remove('glad', 'nap');
  }

  dispose(): void {
    this.gone = true;
    this.show?.dispose();
    this.show = null;
    this.host.replaceChildren();
  }
}
