// 5.0: what the race tells the player without words: what is coming from behind (a sign that beats faster the nearer it is),
// paint over the eyes, and the blink of slow time when something strikes.

import type { Kart, KartEvent, Race } from './kart';
import { calm } from './motion';

export class KartAlert {
  private box: HTMLElement | null = null;
  private paint: HTMLElement | null = null;
  private kind = '';
  private beat = 0;
  private wet = 0;
  /** Seconds of the blink of slow time that are left. */
  private slow = 0;

  /** Into the page of a race. */
  mount(ui: HTMLElement): void {
    const box = document.createElement('div');
    box.className = 'kt-warn';
    box.innerHTML = '<i></i><span><img alt=""></span><i></i>';
    const paint = document.createElement('div');
    paint.className = 'kt-paint';
    // blots of many sizes, most of them at the sides: the road ahead can still be guessed
    const blots = [[4, 10, 44, 320], [58, 4, 52, 195], [70, 44, 40, 50], [-8, 52, 46, 195], [22, 30, 30, 50], [46, 62, 26, 320], [30, -6, 24, 50]];
    paint.innerHTML = blots.map(([x, y, w, h], i) => `<i style="left:${x}%;top:${y}%;width:${w}vmin;height:${w}vmin;--h:${h};--d:${(i % 4) * 0.05}s"><b></b><b></b><b></b></i>`).join('');
    ui.prepend(paint);
    ui.append(box);
    ui.classList.remove('warned');
    [this.box, this.paint] = [box, paint];
    this.kind = '';
    this.wet = this.slow = this.beat = 0;
  }

  /** How fast the time of the race runs now (1: as ever). */
  speed(dt: number): number {
    if (this.slow <= 0) return 1;
    this.slow -= dt;
    // down at once, back gently
    return this.slow > 0.16 ? 0.38 : 0.38 + 0.62 * (1 - Math.max(0, this.slow) / 0.16);
  }

  /** Something has happened: `me` is the number of the player's kart. */
  happened(e: KartEvent, me: number): void {
    if (e.k !== 'hit' || calm() || e.how === 'paint' || e.how === 'cloud') return;
    if (e.i === me) this.slow = 0.42;
    else if (e.by === me) this.slow = 0.26;
  }

  /** Every picture. `beep` sounds the warning, louder the nearer (0 to 1). */
  tell(dt: number, race: Race, me: Kart, beep: (k: number) => void): void {
    const { box, paint } = this;
    if (!box || !paint) return;
    const near = race.t > 0 && me.done === null ? race.threat(me.i) : null;
    const kind = near?.kind ?? '';
    if (kind !== this.kind) {
      this.kind = kind;
      box.classList.toggle('on', !!near);
      box.parentElement?.classList.toggle('warned', !!near); // the hint at the bottom makes room
      if (near) (box.querySelector('img') as HTMLImageElement).src = `assets/pics/k/${near.kind === 'straight' ? 'arrow3' : near.kind === 'ride' ? 'gold' : near.kind}.webp`;
      this.beat = 0;
    }
    if (near) {
      const k = Math.max(0, Math.min(1, 1 - near.far / 34));
      this.beat -= dt;
      if (this.beat <= 0) {
        this.beat = 0.62 - 0.46 * k;
        beep(k);
        box.classList.toggle('flash');
      }
      box.style.setProperty('--x', `${Math.round(near.side * 26)}vw`);
      box.style.setProperty('--s', (0.82 + 0.34 * k).toFixed(2));
    }
    const wet = me.done === null ? Math.min(1, me.splash / 1.6) : 0;
    if (wet !== this.wet) {
      if (!this.wet) paint.classList.add('on');
      this.wet = wet;
      paint.style.opacity = String(wet * (calm() ? 0.6 : 0.96));
      paint.style.setProperty('--run', `${((1 - wet) * 9).toFixed(1)}vh`);
      if (!wet) paint.classList.remove('on');
    }
  }
}
