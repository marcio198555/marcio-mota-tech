// 2.1: light and shade of the arrows. Every colour gets a darker one (the side that
// turns away from the light) and a lighter one (the shine), worked out once.

export interface Tones {
  deep: string;
  shine: string;
}

const known = new Map<string, Tones>();

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function mix(a: [number, number, number], b: [number, number, number], k: number): string {
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
}

/** Shade and shine of a colour written as #RRGGBB. */
export function tones(color: string): Tones {
  let t = known.get(color);
  if (!t) {
    const c = rgb(color);
    // The shade leans to blue, like a shadow under an evening sky.
    t = { deep: mix(c, [18, 14, 58], 0.42), shine: mix(c, [255, 255, 255], 0.72) };
    known.set(color, t);
  }
  return t;
}
