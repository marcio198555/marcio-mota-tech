// 5.0: what a board is made of. Every world has a slab and arrows of its own stuff: wood in the forest, ice on the glacier, wool in
// autumn, sugar canes in the land of sweets … The stuff of the arrows is worked out for every pixel in gl.ts (K); the relief of the
// slab is a small grey picture that repeats without a seam (tools/boards/tiles.py), laid over its colour in view.ts (plate()).
// The colours of the arrows stay what they are: they say which way an arrow flies.

/** The stuffs of arrows, by their number in the program of gl.ts. */
export const MATS = {
  clay: 0, wood: 1, ice: 2, sugar: 3, light: 4, metal: 5, lacquer: 6, lava: 7, stone: 8, pearl: 9, coral: 10, marble: 11, bamboo: 12,
  porcelain: 13, gem: 14, balloon: 15, wool: 16, steel: 17, seaglass: 18, aurora: 19, enamel: 20,
  leather: 21, chalk: 22, thread: 23, ink: 24, star: 25, gilt: 26,
} as const;

/** The colours of a slab: its face from top to bottom, the edge below it, its bright rim, the dots of empty cells. */
export interface Slab {
  plate: readonly [string, string];
  lip: string;
  rim: string;
  dot: string;
}

export interface Stuff {
  arrows: keyof typeof MATS;
  /** The arrows throw light on the board instead of a shadow (0: they do not). */
  glow?: number;
  /** The picture of its relief, and how strong it is on a dark and on a light slab; how many cells it covers. */
  tile: string;
  deep: readonly [number, number];
  cells: number;
  /** What shines in it by itself, and how strong (assets/boards/<tile>-l.webp). */
  shine?: readonly [string, number];
  dark: Slab;
  /** Without one the board is dark by day too (it lives by its light). */
  light?: Slab;
}

const slab = (a: string, b: string, lip: string, rim: string, dot: string): Slab => ({ plate: [a, b], lip, rim, dot });

export const STUFFS: Readonly<Record<string, Stuff>> = {
  meadow: { arrows: 'clay', tile: 'felt', deep: [0.52, 0.42], cells: 5,
    dark: slab('#1F4631', '#163425', '#0B1D13', 'rgba(196,240,170,0.40)', 'rgba(200,240,190,0.22)'), light: slab('#F2FAD9', '#DDF0B8', '#A3BF7E', '#FFFFFF', 'rgba(74,110,40,0.26)') },
  lagoon: { arrows: 'seaglass', tile: 'water', deep: [0.26, 0.24], cells: 5.5,
    dark: slab('#0F4B57', '#0A3541', '#051F28', 'rgba(170,244,240,0.42)', 'rgba(180,240,240,0.22)'), light: slab('#E4FAF6', '#C4EDE7', '#7FC1BB', '#FFFFFF', 'rgba(20,110,110,0.24)') },
  desert: { arrows: 'stone', tile: 'star', deep: [0.26, 0.24], cells: 6,
    dark: slab('#54301D', '#3F2315', '#22110A', 'rgba(255,214,150,0.42)', 'rgba(255,214,160,0.20)'), light: slab('#FBE9C4', '#F1D19A', '#D3A566', '#FFFDF4', 'rgba(140,86,24,0.26)') },
  forest: { arrows: 'wood', tile: 'plank', deep: [0.34, 0.30], cells: 7,
    dark: slab('#4C2E1B', '#392113', '#1D0F07', 'rgba(244,204,150,0.38)', 'rgba(244,210,160,0.20)'), light: slab('#F3DBB2', '#E5C38E', '#B98B5A', '#FFF9EE', 'rgba(110,66,20,0.28)') },
  glacier: { arrows: 'ice', tile: 'frost', deep: [0.55, 0.40], cells: 7,
    dark: slab('#1D4C74', '#153757', '#0A2038', 'rgba(214,242,255,0.55)', 'rgba(210,240,255,0.24)'), light: slab('#EAF7FF', '#C9E6F8', '#93C0DE', '#FFFFFF', 'rgba(40,100,150,0.24)') },
  volcano: { arrows: 'lava', glow: 0.5, tile: 'basalt', deep: [0.36, 0.26], cells: 6, shine: ['#FF6A1E', 0.62],
    dark: slab('#30242A', '#20171C', '#0D080B', 'rgba(255,150,96,0.42)', 'rgba(255,190,150,0.16)') },
  ocean: { arrows: 'pearl', tile: 'scale', deep: [0.60, 0.44], cells: 5,
    dark: slab('#17407A', '#102E5C', '#071936', 'rgba(170,214,255,0.44)', 'rgba(180,214,255,0.22)'), light: slab('#E3F1FF', '#C2DEF8', '#8DB3DE', '#FFFFFF', 'rgba(30,80,150,0.24)') },
  neon: { arrows: 'light', glow: 0.9, tile: 'grid', deep: [0.4, 0.3], cells: 4, shine: ['#C64BFF', 0.42],
    dark: slab('#180F36', '#0F0925', '#060312', 'rgba(232,130,255,0.75)', 'rgba(220,150,255,0.18)') },
  zen: { arrows: 'lacquer', tile: 'waves', deep: [0.34, 0.28], cells: 5,
    dark: slab('#2B3A2C', '#1F2B20', '#0F170F', 'rgba(230,214,150,0.44)', 'rgba(230,222,180,0.20)'), light: slab('#F1F4DC', '#DBE3BC', '#A9B486', '#FFFFFF', 'rgba(80,96,40,0.26)') },
  space: { arrows: 'metal', tile: 'hull', deep: [0.60, 0.3], cells: 7, shine: ['#9FD8FF', 0.9],
    dark: slab('#23254A', '#171833', '#08091B', 'rgba(196,196,255,0.48)', 'rgba(200,204,255,0.20)') },
  autumn: { arrows: 'wool', tile: 'plaid', deep: [0.46, 0.34], cells: 6,
    dark: slab('#5B2B1B', '#451F13', '#250E07', 'rgba(255,206,150,0.40)', 'rgba(255,214,170,0.20)'), light: slab('#F8E1C2', '#EBC79B', '#CB9766', '#FFFAF2', 'rgba(140,70,20,0.26)') },
  aurora: { arrows: 'aurora', tile: 'veil', deep: [0.55, 0.40], cells: 8, shine: undefined,
    dark: slab('#123F47', '#0C2B39', '#04161F', 'rgba(150,255,220,0.46)', 'rgba(170,255,226,0.20)'), light: slab('#E4FBF3', '#C3EEE1', '#86C5B2', '#FFFFFF', 'rgba(20,110,90,0.24)') },
  reef: { arrows: 'coral', tile: 'maze', deep: [0.24, 0.20], cells: 5,
    dark: slab('#55223E', '#40182F', '#220A17', 'rgba(255,186,196,0.42)', 'rgba(255,200,210,0.20)'), light: slab('#FFE6E0', '#F8C8C1', '#DE9A98', '#FFFFFF', 'rgba(150,50,60,0.24)') },
  peaks: { arrows: 'marble', tile: 'slate', deep: [0.32, 0.26], cells: 6,
    dark: slab('#33455A', '#253444', '#121B26', 'rgba(214,230,248,0.44)', 'rgba(214,230,250,0.20)'), light: slab('#EDF3FA', '#D2DEEB', '#A3B2C4', '#FFFFFF', 'rgba(50,70,96,0.26)') },
  jungle: { arrows: 'bamboo', tile: 'basket', deep: [0.34, 0.30], cells: 5,
    dark: slab('#1C4A2C', '#13351F', '#081C0F', 'rgba(190,240,160,0.40)', 'rgba(200,244,180,0.20)'), light: slab('#EAF5CE', '#CFE4A6', '#97B96C', '#FFFFFF', 'rgba(50,96,20,0.26)') },
  blossom: { arrows: 'porcelain', tile: 'petals', deep: [0.40, 0.34], cells: 6,
    dark: slab('#4F2343', '#3B1933', '#1E0A19', 'rgba(255,196,224,0.44)', 'rgba(255,206,230,0.20)'), light: slab('#FFEAF2', '#F9CADD', '#DFA0BC', '#FFFFFF', 'rgba(150,50,90,0.22)') },
  storm: { arrows: 'steel', tile: 'treads', deep: [0.42, 0.34], cells: 5,
    dark: slab('#303B58', '#222B43', '#0F1524', 'rgba(190,210,255,0.44)', 'rgba(196,212,255,0.20)'), light: slab('#E9EEF8', '#CCD7EA', '#98A7C2', '#FFFFFF', 'rgba(50,66,110,0.26)') },
  candy: { arrows: 'sugar', tile: 'chocolate', deep: [0.40, 0.34], cells: 4,
    dark: slab('#4C2822', '#391C17', '#1C0C09', 'rgba(255,206,190,0.40)', 'rgba(255,214,200,0.18)'), light: slab('#FFEDE6', '#F9CFC6', '#E3A79E', '#FFFFFF', 'rgba(150,60,60,0.22)') },
  crystal: { arrows: 'gem', tile: 'facets', deep: [0.24, 0.22], cells: 7,
    dark: slab('#3A2468', '#291850', '#120930', 'rgba(222,196,255,0.52)', 'rgba(222,204,255,0.20)'), light: slab('#F1E8FF', '#D9C6F8', '#B79AE0', '#FFFFFF', 'rgba(90,50,160,0.22)') },
  rainbow: { arrows: 'balloon', tile: 'quilt', deep: [0.46, 0.36], cells: 5,
    dark: slab('#2A3A78', '#1E2B5E', '#0D1536', 'rgba(210,220,255,0.46)', 'rgba(210,220,255,0.20)'), light: slab('#EAF2FF', '#CBDBF8', '#9DB2E2', '#FFFFFF', 'rgba(50,70,150,0.22)') },
  winter: { arrows: 'ice', tile: 'nordic', deep: [0.30, 0.26], cells: 7,
    dark: slab('#23477A', '#19345C', '#0A1A33', 'rgba(220,240,255,0.50)', 'rgba(216,238,255,0.20)'), light: slab('#EAF4FF', '#CADFF5', '#9DBBDD', '#FFFFFF', 'rgba(40,80,140,0.22)') },
  newyear: { arrows: 'metal', tile: 'party', deep: [0.40, 0.3], cells: 7,
    dark: slab('#2A2263', '#1D174A', '#0B0826', 'rgba(255,224,150,0.55)', 'rgba(226,214,255,0.20)') },
  daily: { arrows: 'clay', tile: 'comb', deep: [0.38, 0.30], cells: 5,
    dark: slab('#26307A', '#1B2360', '#0B1038', 'rgba(204,216,255,0.44)', 'rgba(200,212,255,0.20)'), light: slab('#FFF6DE', '#F7DFAE', '#DDB66E', '#FFFFFF', 'rgba(140,96,20,0.24)') },
  rush: { arrows: 'metal', tile: 'carbon', deep: [0.55, 0.4], cells: 6,
    dark: slab('#272B38', '#191C26', '#08090E', 'rgba(255,214,120,0.50)', 'rgba(230,230,250,0.16)') },
  picture: { arrows: 'clay', tile: 'linen', deep: [0.30, 0.22], cells: 6,
    dark: slab('#222B66', '#1A2152', '#0E1339', 'rgba(196,208,255,0.36)', 'rgba(176,192,255,0.22)'), light: slab('#FFFDF8', '#FFF6E6', '#E2C391', '#FFFFFF', 'rgba(120,88,40,0.24)') },
  pure: { arrows: 'enamel', tile: 'leather', deep: [0.34, 0.26], cells: 5,
    dark: slab('#1D2332', '#151A26', '#07090F', 'rgba(236,214,158,0.40)', 'rgba(240,226,190,0.17)') },
};

/** The pictures of the slabs, each loaded once; `back` is told when one has come. */
const pics = new Map<string, HTMLImageElement>();
export function tileOf(name: string, back: () => void): HTMLImageElement | null {
  let i = pics.get(name);
  if (!i) {
    i = new Image();
    i.decoding = 'async';
    i.src = `assets/boards/${name}.webp`;
    pics.set(name, i);
  }
  if (i.complete && i.naturalWidth) return i;
  i.addEventListener('load', back, { once: true });
  return null;
}

/** 5.0: its picture is still on its way (a broken one is not waited for). */
export const tileComing = (name: string): boolean => pics.get(name)?.complete === false;
