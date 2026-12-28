// Arrow colour sets. The first one is free; the others unlock with the stars
// won on levels and daily challenges. Colours follow the arrow direction
// order used in types.ts (the same order as the classic set).

export interface Palette {
  id: string;
  /** Stars needed to unlock it. */
  need: number;
  dark: readonly [string, string, string, string];
  light: readonly [string, string, string, string];
  /** 2.0.1 PROGRESS: winter set, open during the winter event and kept after a winter daily win. */
  winter?: boolean;
}

export const PALETTES: readonly Palette[] = [
  {
    id: 'classic',
    need: 0,
    dark: ['#58C4FF', '#FFD166', '#FF6B8B', '#5FE3A1'],
    // 4.0.2: (was #B87400, the dark amber of the yellow) by day the second colour is a bright orange: on the white
    // glass the amber read as brown (« muddy », a reviewer; the first screen of a new player has two such arrows)
    light: ['#1273C4', '#E8640A', '#D42F5C', '#0B8F62'],
  },
  {
    id: 'ocean',
    need: 25,
    dark: ['#4FD8E8', '#7AA7FF', '#3EE0B8', '#B48CFF'],
    light: ['#0A7F8F', '#2F5FCC', '#0B8A6C', '#6B3FC4'],
  },
  {
    id: 'sunset',
    need: 60,
    dark: ['#FF8A3D', '#FFD166', '#FF5C8A', '#C38BFF'],
    light: ['#C2410C', '#8A7000', '#C92E5A', '#7A3DC2'],
  },
  {
    id: 'forest',
    need: 110,
    dark: ['#8EE06B', '#E8C65A', '#5FD3A0', '#D9A066'],
    light: ['#3E8A1E', '#8F6B00', '#147A52', '#8A5420'],
  },
  {
    id: 'neon',
    need: 180,
    dark: ['#00F0FF', '#FAFF00', '#FF2EC8', '#39FF6B'],
    light: ['#0088A8', '#7A7A00', '#C4009A', '#0F8A2E'],
  },
  {
    id: 'candy',
    need: 270,
    dark: ['#FF9ECF', '#A8E6FF', '#FFE08A', '#B9F5C4'],
    light: ['#C2337E', '#1F7FA8', '#9A7300', '#2C8A45'],
  },
  {
    id: 'gold',
    need: 380,
    dark: ['#FFD86B', '#FFB347', '#FFF0B3', '#E8A93C'],
    light: ['#A67C00', '#B35F00', '#7F6A1F', '#8C5A12'],
  },
  // 2.0.1 PROGRESS: winter event palette (ice, lilac, snow, mint)
  {
    id: 'frost',
    need: 0,
    winter: true,
    dark: ['#7FD4FF', '#B9A4FF', '#E8F1FF', '#62E6C8'],
    light: ['#1C6FA8', '#6A4FC2', '#3F5A78', '#0B8A80'],
  },
];

// 2.0.1 PROGRESS: is the winter set usable right now (event running or already won)?
let winterOpen = false;

export function setWinterOpen(open: boolean): void {
  winterOpen = open;
}

/** The set can be chosen with `total` stars. */
export function isOpen(p: Palette, total: number): boolean {
  return p.winter ? winterOpen : p.need <= total;
}

export function paletteById(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** Stars won so far: best stars of every level, every daily challenge and every hidden picture (2.1). */
export function totalStars(stars: Record<string, number>, daily: Record<string, number>, pics: Record<string, number> = {}): number {
  let n = 0;
  for (const k of Object.keys(pics)) n += pics[k] || 0;
  for (const k of Object.keys(stars)) n += stars[k] || 0;
  for (const k of Object.keys(daily)) n += daily[k] || 0;
  return n;
}

/** Palettes unlocked by going from `before` to `after` stars, in order. */
export function newlyUnlocked(before: number, after: number): Palette[] {
  return PALETTES.filter((p) => !p.winter && p.need > 0 && p.need > before && p.need <= after);
}

/** The palette to use: the chosen one if it is unlocked, otherwise the classic set. */
export function usablePalette(id: string, total: number): Palette {
  const p = paletteById(id);
  return isOpen(p, total) ? p : PALETTES[0]; // 2.0.1 PROGRESS: winter set
}
