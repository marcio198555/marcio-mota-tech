// Photo finish: two karts over the line within a fifth of a second. A picture with both noses, and the two times.
import type { Kart } from './kart';

export const PHOTO = 0.2;

/** Whoever came in closest to the player, and close enough for a picture. */
export function photoRival(karts: readonly Kart[], me: Kart): Kart | null {
  if (me.done === null) return null;
  let best: Kart | null = null;
  for (const k of karts) {
    if (k === me || k.done === null) continue;
    const gap = Math.abs(k.done - me.done);
    if (gap <= PHOTO + 1e-9 && (!best || gap < Math.abs((best.done as number) - me.done))) best = k;
  }
  return best;
}

/** To the hundredth: a photo finish is decided there. */
export const stamp = (secs: number): string => {
  const c = Math.round(secs * 100);
  return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`;
};

const W = 1080;
const H = 720;
const FOOT = 190;

/** The moment, cut out of the picture of the race: taken at once, before the screen is painted again. */
export function snap(from: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H + FOOT;
  const g = c.getContext('2d');
  if (g && from.width && from.height) {
    const k = Math.max(W / from.width, H / from.height);
    const [w, h] = [W / k, H / k];
    g.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, W, H);
  }
  return c;
}

export interface Runner {
  toy: string;
  time: number;
  me: boolean;
}

const picture = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((done) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = () => done(null);
    i.src = src;
  });

/** The card below the moment: the title, both toys, both times. Returns the whole thing as a PNG. */
export async function card(c: HTMLCanvasElement, title: string, two: readonly Runner[], rtl = false): Promise<string> {
  const g = c.getContext('2d');
  if (!g) return '';
  const faces = await Promise.all(two.map((r) => picture(`assets/pics/t/${r.toy}.webp`)));
  g.fillStyle = '#241A4E';
  g.fillRect(0, H, W, FOOT);
  g.fillStyle = '#FFC928';
  g.fillRect(0, H - 4, W, 10);
  // a chequered edge, our own: small squares along the top of the picture
  for (let x = 0; x * 30 < W; x++)
    for (let y = 0; y < 2; y++) {
      g.fillStyle = (x + y) % 2 ? '#241A4E' : '#FFFFFF';
      g.fillRect(x * 30, y * 22, 30, 22);
    }
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.direction = rtl ? 'rtl' : 'ltr';
  g.font = '800 58px system-ui, sans-serif';
  g.fillStyle = '#FFE27A';
  g.fillText(title, W / 2, H + 50, W - 40);
  g.direction = 'ltr';
  two.forEach((r, i) => {
    const x = i ? W * 0.74 : W * 0.26;
    const y = H + 132;
    g.fillStyle = i ? '#C9D2E6' : '#FFC928';
    g.beginPath();
    g.arc(x - 170, y, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#241A4E';
    g.font = '800 38px system-ui, sans-serif';
    g.fillText(String(i + 1), x - 170, y + 2);
    const face = faces[i];
    if (face) g.drawImage(face, x - 132, y - 50, (100 * face.width) / face.height, 100);
    g.fillStyle = r.me ? '#FFE27A' : '#FFFFFF';
    g.font = '800 54px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(stamp(r.time), x - 20, y + 2);
    g.textAlign = 'center';
  });
  return c.toDataURL('image/png');
}
