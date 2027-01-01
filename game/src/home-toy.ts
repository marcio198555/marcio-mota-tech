// 5.0: the toy of the home screen lives. First its picture stands in the land, at once and on every phone. A moment later
// the same toy in 3D takes the place of the picture, in the same spot and at the same angle, and wakes up: it breathes,
// blinks, looks around and follows the finger, hops and giggles when it is touched, turns when it is pushed. A phone that
// cannot show toys keeps the picture. (Left alone it falls asleep, and then nothing is drawn any more: toy-show.ts.)

import type { Sfx } from './audio';
import { throatOf } from './clayvoice';
import { lite } from './lite';
import { calm } from './motion';
import { lips } from './musicbox';
import { STRIDE } from './toy-data';
import type { ToyData } from './toy-data';
import { sceneLight } from './toy-scene';
import { STUDIO } from './toy3d';
import { ToyShow, fetchToyData, toyStage } from './toy-show';
import type { ShownToy } from './toy-show';
import { tuneOfWorld } from './tunes';

/** The camera of the portraits (tools/toys/toykit.py, portrait): distance, from above, turned to the side, border. */
const FAR = 7.4;
const LENS = 2.65;
const PITCH = (8 * Math.PI) / 180;
const YAW = (-14 * Math.PI) / 180;
const MARGIN = 0.03;

/** Where the toy lies in its portrait: middle and half of the side, as the camera sees it. */
function frameOf(d: ToyData, yaw: number): [number, number, number] {
  const u16 = new Uint16Array(d.vertices);
  const { lo, size, v } = d.info;
  const k = size / 65532;
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(PITCH), Math.sin(PITCH)];
  let [x0, x1, y0, y1] = [9, -9, 9, -9];
  for (let i = 0, at = 0; i < v; i++, at += STRIDE / 2) {
    const px = lo[0] + u16[at] * k;
    const py = lo[1] + u16[at + 1] * k;
    const pz = lo[2] + u16[at + 2] * k;
    const x = cy * px + sy * pz;
    const z = cy * pz - sy * px;
    const y = cp * py - sp * z;
    const f = LENS / (FAR - (sp * py + cp * z));
    if (x * f < x0) x0 = x * f;
    if (x * f > x1) x1 = x * f;
    if (y * f < y0) y0 = y * f;
    if (y * f > y1) y1 = y * f;
  }
  return [(x0 + x1) / 2, (y0 + y1) / 2, (Math.max(x1 - x0, y1 - y0) / 2) * (1 + 2 * MARGIN)];
}

export class HomeToy {
  private show: ToyShow | null = null;
  private toy: ShownToy | null = null;
  private frame: [number, number, number] = [0, 0, 1];
  private key = '';
  private turn = 0;
  private timer = 0;
  private started = false;
  private host: HTMLElement | null = null;
  private world = 'meadow';
  private night = true;
  private touched = 0;

  constructor(
    private readonly sfx: Sfx,
    private readonly haptic: () => void,
  ) {}

  /** The home screen is there, or was drawn again: `screen` holds the picture of the toy (#a-hero img). */
  come(screen: HTMLElement, key: string, world: string, night: boolean): void {
    this.world = world;
    this.night = night;
    const img = screen.querySelector<HTMLImageElement>('#a-hero img');
    if (!img || calm() || lite()) return this.leave();
    if (this.show && this.key === key && this.host?.parentElement === screen) return this.stand(true);
    this.leave();
    this.key = key;
    const mine = this.turn;
    this.timer = window.setTimeout(() => void this.wake(screen, mine), this.started ? 260 : 1100);
  }

  private async wake(screen: HTMLElement, mine: number): Promise<void> {
    this.started = true;
    const light = `assets/worlds/t/${this.world}${this.night ? '' : '-day'}.webp`;
    const [data, look] = await Promise.all([fetchToyData(this.key), sceneLight(light, this.night)]);
    const stage = data ? toyStage() : null;
    if (mine !== this.turn || !data || !stage) return;
    if (!stage.ready()) {
      this.timer = window.setTimeout(() => void this.wake(screen, mine), 120);
      return;
    }
    if (stage.canvas.isConnected) return; // somebody else shows toys right now
    const host = (this.host = document.createElement('div'));
    host.className = 'h5-live';
    screen.append(host);
    const show = (this.show = new ToyShow(host, stage));
    stage.land3 = null;
    stage.scenery(null);
    stage.setLook(look ?? STUDIO); // it stands in the light of its land
    stage.alpha = 0; // the toy alone: the land behind it is the page
    show.tiltMost = 0.25;
    const turned = !!(data.info as { turn?: number }).turn;
    this.frame = frameOf(data, turned ? 0 : YAW);
    const toy = (this.toy = show.add(data));
    toy.life.home = turned ? 0 : YAW;
    toy.life.face(toy.life.home);
    show.onTouch = (_, tap) => tap && this.touch();
    show.onFrame = () => toy.life.sing(...lips());
    show.onStolen = () => this.leave();
    this.stand(false);
    show.step(0);
    host.style.opacity = '1';
    window.setTimeout(() => {
      if (mine !== this.turn) return;
      this.hide();
      // (it hops when its picture is gone: while one fades out before the other nothing may move)
      window.setTimeout(() => mine === this.turn && toy.life.hop(0.2), 320);
    }, 190);
  }

  /** The live toy stands exactly where its picture stands. */
  private stand(drawn: boolean): void {
    const { host, show } = this;
    const img = host?.parentElement?.querySelector<HTMLImageElement>('#a-hero img');
    if (!host || !show || !img) return;
    const page = (host.parentElement as HTMLElement).getBoundingClientRect();
    const r = img.getBoundingClientRect();
    if (r.height < 60) return this.leave(); // no room for a toy here
    // from the top of the page down to a little under its feet
    host.style.height = `${Math.round(r.bottom - page.top + 16)}px`;
    show.resize();
    const side = Math.min(img.offsetWidth, img.offsetHeight);
    const k = side / (2 * this.frame[2]);
    const mid = r.left + r.width / 2 - page.left;
    const low = r.top + r.height - page.top;
    show.shot = { at: [0, 0, 0], far: FAR, pitch: PITCH, x: mid - this.frame[0] * k, y: low - side / 2 + this.frame[1] * k, px: (LENS / FAR) * k };
    if (drawn) this.hide();
    show.play();
  }

  private hide(): void {
    this.host?.parentElement?.querySelector('#a-hero')?.classList.add('live');
  }

  /** It giggles; at the third touch it sings the tune of the land. */
  touch(): void {
    this.haptic();
    if (++this.touched % 3 || !this.toy) return this.sfx.isle('giggle', 0.5, this.key);
    this.sfx.music.stop(1);
    this.sfx.box.perform(tuneOfWorld(this.world), throatOf(this.key));
  }

  /** Another screen comes, or somebody else needs the stage. */
  leave(): void {
    this.turn++;
    window.clearTimeout(this.timer);
    if (!this.show) return;
    const { show, host } = this;
    this.show = null;
    this.toy = null;
    this.host = null;
    show.onStolen = () => {};
    show.dispose();
    this.sfx.box.hush(0.3);
    host?.parentElement?.querySelector('#a-hero')?.classList.remove('live');
    host?.remove();
  }
}
