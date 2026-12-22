// 2.1: every hidden picture also exists as a smooth 3D drawing (assets/pics/<name>.webp, next to the
// page). It is loaded when its board opens; until then, or without it, the pixel picture is shown.

const cache = new Map<string, HTMLImageElement>();

/** The 3D drawing of a picture; starts loading it. */
export function hdImage(key: string): HTMLImageElement {
  let img = cache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = `assets/pics/${key}.webp`;
    cache.set(key, img);
  }
  return img;
}

export function hdReady(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0;
}

/** Calls `then` once the drawing can be shown (at once if it is already here), never if it is missing. */
export function whenHd(key: string, then: (img: HTMLImageElement) => void): void {
  const img = hdImage(key);
  if (hdReady(img)) then(img);
  else if (!img.complete) img.addEventListener('load', () => hdReady(img) && then(img), { once: true });
}
