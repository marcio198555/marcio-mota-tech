// 3.0: the landscape behind a toy that wakes up: the picture of the world the player is in (assets/worlds), softly out
// of focus, only the ground at the feet of the toy is sharp. The colours of its sky and of its ground light the toy, so
// that both belong together.

import { lite } from './lite';
import { STUDIO, lin } from './toy3d';
import type { Look, V3 } from './toy3d';

/** Height of the picture (0 top, 1 bottom) at which a toy stands on its ground. */
export const FEET = 0.92;
/** Where the sharp strip begins. */
export const STRIP = 0.76;

export interface Scene {
  url: string;
  soft: HTMLCanvasElement;
  strip: HTMLCanvasElement | null;
  look: Look;
  /** Average colour of the ground at the lower edge, as on the screen (0 to 1). */
  ground: V3;
}

const sheet = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: w === 1 });
  if (!g) throw new Error('no canvas');
  g.imageSmoothingQuality = 'high';
  return [c, g];
};

const light = (c: V3): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Average colour of a part of the picture (from `a` to `b` of its height), as light. */
function average(img: HTMLImageElement, a: number, b: number): V3 {
  const [, g] = sheet(1, 1);
  // two steps: a browser that takes only a few pixels for a very small copy would miss most of the picture
  const [mid, m] = sheet(32, 32);
  m.drawImage(img, 0, a * img.naturalHeight, img.naturalWidth, (b - a) * img.naturalHeight, 0, 0, 32, 32);
  g.drawImage(mid, 0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return lin('#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join(''));
}

/** The colour of `c` with the brightness of `like`, mixed into it by `k`. */
function tinted(like: V3, c: V3, k: number): V3 {
  const s = light(like) / Math.max(light(c), 0.004);
  return [0, 1, 2].map((i) => like[i] + (Math.min(1.25, c[i] * s) - like[i]) * k) as V3;
}

/** The colours of its sky and of its ground, as the light on a toy that stands in it. */
function lightOf(img: HTMLImageElement, night: boolean): Look {
  const top = average(img, 0, 0.5);
  const low = average(img, 0.5, 0.74);
  const ground = average(img, 0.78, 1);
  const k = night ? 0.88 : 1;
  return {
    lamps: STUDIO.lamps.map((l, i) => ({ ...l, watts: l.watts * k, color: i === 1 ? tinted(l.color, low, 0.6) : i === 2 && night ? tinted(l.color, top, 0.35) : l.color })),
    skyTop: tinted(STUDIO.skyTop, top, 0.7),
    skyLow: tinted(STUDIO.skyLow, low, 0.7),
    sky: night ? 0.82 : 1,
    floor: ground.map((v) => Math.min(0.85, Math.max(0.02, v / 1.3))) as V3,
    wall: 60,
  };
}

/** 5.0: only the light of a landscape (its small picture is enough); null: the light of the studio. */
export async function sceneLight(url: string, night: boolean): Promise<Look | null> {
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return lightOf(img, night);
  } catch {
    return null;
  }
}

/** Loads a landscape and makes ready what the stage needs of it; null when it cannot be read (then the toy stands in its studio). */
export async function loadScene(url: string, night: boolean): Promise<Scene | null> {
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const [soft, g] = sheet(216, 432);
    if ('filter' in g) g.filter = 'blur(1.6px)';
    g.drawImage(img, -3, -3, 222, 438);
    let strip: HTMLCanvasElement | null = null;
    if (!lite()) {
      const w = Math.min(1080, img.naturalWidth);
      const h = Math.round(w * 2 * (1 - STRIP));
      const [c, s] = sheet(w, h);
      s.drawImage(img, 0, STRIP * img.naturalHeight, img.naturalWidth, (1 - STRIP) * img.naturalHeight, 0, 0, w, h);
      strip = c;
    }
    const look = lightOf(img, night);
    const edge = average(img, 0.9, 1).map((v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)) as V3;
    return { url, soft, strip, look, ground: edge };
  } catch {
    return null;
  }
}
