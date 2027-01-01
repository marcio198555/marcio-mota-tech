// 4.0: the toys that were found live here, in their land: they look around, hop, answer a touch, and three of them sing
// the tune of the land together.

import type { Sfx } from './audio';
import { throatOf } from './clayvoice';
import { t } from './i18n';
import { land3Left, land3Of } from './land-of';
import type { EggScene } from './egg-land';
import { calm } from './motion';
import { lips, mouth } from './musicbox';
import { STRIP, loadScene } from './toy-scene';
import { ToyShow, fetchToyData, toyStage } from './toy-show';
import { tuneOfWorld } from './tunes';

/** Places in the land: left, right, and one in front in the middle. */
const PLACES = [
  { x: -1.18, z: -0.35, scale: 0.8 },
  { x: 1.18, z: -0.35, scale: 0.8 },
  { x: 0, z: 0.75, scale: 0.86 },
];
const FEET = 0.95;

export class BoxHome {
  readonly root: HTMLElement;
  show: ToyShow | null = null;
  private gone = false;
  private far: EggScene | null = null;
  private t = 0;
  private next = 4;

  constructor(
    host: HTMLElement,
    private readonly sfx: Sfx,
    private readonly keys: readonly string[],
    private readonly world: string,
    private readonly land: string,
    private readonly night: boolean,
    private readonly again: () => void,
    private readonly land3 = '',
  ) {
    this.root = document.createElement('div');
    this.root.className = 'box-page';
    this.root.innerHTML = '<div class="box-top"><div class="box-ask"></div></div><div class="box-names on"><button type="button" class="box-name next"></button></div>';
    (this.root.querySelector('.box-ask') as HTMLElement).textContent = t('box.home');
    const b = this.root.querySelector('button') as HTMLButtonElement;
    b.textContent = t('box.again');
    b.onclick = () => this.again();
    host.append(this.root);
  }

  async open(): Promise<boolean> {
    const stage = toyStage();
    if (!stage) return false;
    const [far, ...all] = await Promise.all([this.land3 ? land3Of(stage, this.land3) : null, ...this.keys.slice(0, 3).map((k) => fetchToyData(k))]);
    const scene = far ? null : await loadScene(this.land, this.night);
    if (this.gone || !stage.ready(true)) return false;
    this.far = far;
    const show = new ToyShow(this.root, stage);
    this.show = show;
    stage.alpha = 1;
    const dress = () => {
      stage.land3 = far;
      if (far) {
        stage.night = this.night ? 1 : 0;
        far.room = [0, 0.2, 1.9, 0.8];
        stage.setLook(far.look(stage.night));
      }
      if (!scene) return;
      stage.setLook(scene.look);
      stage.scenery(scene.soft, scene.strip, STRIP, scene.ground);
    };
    dress();
    show.onBack = dress;
    show.tiltMost = 0.2;
    all.forEach((d, i) => {
      if (!d) return;
      const toy = show.add(d, PLACES[i]);
      window.setTimeout(() => toy.life.drop(calm() ? 0.01 : 0.9), 0);
    });
    show.onTouch = (toy, tap) => {
      if (!tap) return;
      this.sfx.click();
      this.sing(toy.key);
    };
    show.onFrame = (dt) => this.frame(dt);
    show.play();
    this.sing(this.keys[2] ?? this.keys[0]);
    return true;
  }

  /** The trio: one gives the voice, all move their mouths. */
  private sing(lead: string): void {
    this.sfx.music.stop(1.2); // 4.0: they sing their own song now
    this.sfx.box.perform(tuneOfWorld(this.world), throatOf(lead));
  }

  private frame(dt: number): void {
    const show = this.show;
    if (!show) return;
    const { stage } = show;
    const W = show.width;
    const H = show.height;
    show.shot = { at: [0, -0.35, 0], far: 7.4, pitch: 0.2, x: W / 2, y: H * 0.665, px: Math.min(W / 4.05, H / 6.6) };
    const feet = show.spotOf(0, -1, 0.2)[1];
    const size = Math.max(W * 2.08, H * 1.2);
    if (!this.far) stage.landBox = [(W / 2 - size / 4) / W, (feet - FEET * size) / H, size / 2 / W, size / H, FEET, 0.99];
    const open = mouth();
    this.t += dt;
    // now and then one of them hops, or they look at each other
    if (this.t > this.next) {
      this.next = this.t + 2.2 + 2 * Math.random();
      const a = show.toys[Math.floor(Math.random() * show.toys.length)];
      if (Math.random() < 0.5) a?.life.hop(0.24 + 0.2 * Math.random(), Math.random() < 0.3 ? 1 : 0);
      else for (const y of show.toys) y.life.look(((a?.x ?? 0) - y.x) * 1.2, 0.1, 1.4);
    }
    show.toys.forEach((y, i) => y.life.sing(open * (0.82 + 0.18 * Math.sin(this.t * 9 + i * 2)), lips()[1]));
  }

  close(): void {
    if (this.gone) return;
    this.gone = true;
    if (this.show) this.show.stage.land3 = null;
    this.show?.dispose();
    this.show = null;
    land3Left();
    this.sfx.box.hush(0.4);
    this.root.remove();
  }
}
