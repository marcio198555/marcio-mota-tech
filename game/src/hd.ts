// 2.1: every hidden picture also exists as a smooth 3D drawing (assets/pics/<name>.webp, next to the
// page). It is loaded when its board opens; until then, or without it, the pixel picture is shown.

const cache = new Map<string, HTMLImageElement>();
/** Big drawings kept in memory. */
const KEEP = 6;

/** The 3D drawing of a picture; starts loading it. */
export function hdImage(key: string): HTMLImageElement {
  let img = cache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = `assets/pics/${key}.webp`;
    cache.set(key, img);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value as string);
  }
  return img;
}

/** 3.0: the drawing of a card is made on the phone itself (card-fx.ts): this image is it, now or in a moment. */
export function lendHd(key: string, img: HTMLImageElement): void {
  cache.delete(key);
  cache.set(key, img);
}

export function hdReady(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0;
}

/**
 * Calls `then` once the drawing can be shown (at once if it is already here), never if it is missing.
 * `small`: the light version for cards; the album shows sixty of them.
 */
export function whenHd(key: string, then: (img: HTMLImageElement) => void, small = false): void {
  let img: HTMLImageElement;
  if (small) {
    img = new Image();
    img.src = `assets/pics/t/${key}.webp`;
  } else img = hdImage(key);
  if (hdReady(img)) then(img);
  else if (!img.complete) img.addEventListener('load', () => hdReady(img) && then(img), { once: true });
}
