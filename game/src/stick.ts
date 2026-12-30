// 5.0: a stick under the thumb: wherever a finger is put down and drawn aside, the toy goes that way. A short touch is a
// touch (a place on the screen), a second finger is a jump. On a computer: arrow keys and space.

const R = 56;
/** So far a finger may slip and it is still a touch. */
const SLIP = 12;
const TOUCH_MS = 260;

export interface StickSays {
  /** Somebody touched this place (pixels of the page). */
  tap(x: number, y: number): void;
  jump(): void;
}

export class Stick {
  /** To the right and down, together not longer than 1. */
  x = 0;
  y = 0;
  private id = -1;
  private x0 = 0;
  private y0 = 0;
  private t0 = 0;
  private on = false;
  private readonly el: HTMLElement;
  private readonly keys = new Set<string>();
  private readonly others = new Map<number, number>();

  constructor(
    host: HTMLElement,
    private readonly says: StickSays,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'ip-stick';
    this.el.innerHTML = '<i></i>';
    host.append(this.el);
    window.addEventListener('keydown', this.key);
    window.addEventListener('keyup', this.key);
  }

  free(): void {
    window.removeEventListener('keydown', this.key);
    window.removeEventListener('keyup', this.key);
    this.el.remove();
  }

  private readonly key = (e: KeyboardEvent): void => {
    const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
    const known = /^(arrow(up|down|left|right)|[wasd]|space)$/.test(k);
    if (!known) return;
    e.preventDefault();
    if (e.type === 'keyup') this.keys.delete(k);
    else {
      if (k === 'space' && !e.repeat) this.says.jump();
      this.keys.add(k);
    }
    const on = (...a: string[]) => (a.some((n) => this.keys.has(n)) ? 1 : 0);
    const [x, y] = [on('arrowright', 'd') - on('arrowleft', 'a'), on('arrowdown', 's') - on('arrowup', 'w')];
    const l = Math.hypot(x, y) || 1;
    if (this.id < 0) [this.x, this.y] = [x / l, y / l];
  };

  down(id: number, x: number, y: number): void {
    if (this.id >= 0) {
      this.others.set(id, performance.now());
      this.says.jump();
      return;
    }
    this.id = id;
    this.x0 = x;
    this.y0 = y;
    this.t0 = performance.now();
    this.on = false;
  }

  move(id: number, x: number, y: number): void {
    if (id !== this.id) return;
    let [dx, dy] = [x - this.x0, y - this.y0];
    const l = Math.hypot(dx, dy);
    if (!this.on) {
      if (l < SLIP) return;
      this.on = true;
      this.el.classList.add('on');
    }
    if (l > R) {
      // the foot of the stick comes along
      this.x0 += dx * (1 - R / l);
      this.y0 += dy * (1 - R / l);
      dx *= R / l;
      dy *= R / l;
    }
    this.x = dx / R;
    this.y = dy / R;
    this.el.style.transform = `translate(${this.x0}px, ${this.y0}px)`;
    (this.el.firstElementChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`;
  }

  up(id: number, x: number, y: number, ok: boolean): void {
    this.others.delete(id);
    if (id !== this.id) return;
    this.id = -1;
    this.x = this.y = 0;
    this.el.classList.remove('on');
    if (ok && !this.on && performance.now() - this.t0 < TOUCH_MS * 3) this.says.tap(x, y);
    this.on = false;
  }

  /** No finger any more. */
  rest(): void {
    this.id = -1;
    this.x = this.y = 0;
    this.on = false;
    this.others.clear();
    this.keys.clear();
    this.el.classList.remove('on');
  }

  get held(): boolean {
    return this.on;
  }
}
