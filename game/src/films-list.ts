// Written by tools/worlds/build.py: the films of the worlds that are in assets/worlds.
export const FILMS: readonly string[] = ['aurora', 'aurora-day', 'autumn', 'autumn-day', 'blossom', 'blossom-day', 'candy', 'candy-day', 'crystal', 'crystal-day', 'daily', 'daily-day', 'desert', 'desert-day', 'forest', 'forest-day', 'glacier', 'glacier-day', 'jungle', 'jungle-day', 'lagoon', 'lagoon-day', 'meadow', 'meadow-day', 'neon', 'neon-day', 'newyear', 'newyear-day', 'ocean', 'ocean-day', 'peaks', 'peaks-day', 'picture', 'picture-day', 'rainbow', 'rainbow-day', 'reef', 'reef-day', 'rush', 'rush-day', 'space', 'space-day', 'storm', 'storm-day', 'volcano', 'volcano-day', 'winter', 'winter-day', 'zen', 'zen-day'];
/** Worlds whose picture has a distance picture next to it (assets/worlds/d/<name>.webp): they have depth on the home screen. */
export const DEEP: readonly string[] = ['aurora', 'aurora-day', 'autumn', 'autumn-day', 'blossom', 'blossom-day', 'candy', 'candy-day', 'crystal', 'crystal-day', 'daily', 'daily-day', 'desert', 'desert-day', 'forest', 'forest-day', 'glacier', 'glacier-day', 'jungle', 'jungle-day', 'lagoon', 'lagoon-day', 'meadow', 'meadow-day', 'neon', 'neon-day', 'newyear', 'newyear-day', 'ocean', 'ocean-day', 'peaks', 'peaks-day', 'picture', 'picture-day', 'rainbow', 'rainbow-day', 'reef', 'reef-day', 'rush', 'rush-day', 'space', 'space-day', 'storm', 'storm-day', 'volcano', 'volcano-day', 'winter', 'winter-day', 'zen', 'zen-day'];
/** Worlds with a picture in 4K (assets/worlds/4k/<name>.webp, 2160 x 4320) for screens that can show it. */
export const FINE: readonly string[] = ['aurora', 'aurora-day', 'autumn', 'autumn-day', 'blossom', 'blossom-day', 'candy', 'candy-day', 'crystal', 'crystal-day', 'daily', 'daily-day', 'desert', 'desert-day', 'forest', 'forest-day', 'glacier', 'glacier-day', 'jungle', 'jungle-day', 'lagoon', 'lagoon-day', 'meadow', 'meadow-day', 'neon', 'neon-day', 'newyear', 'newyear-day', 'ocean', 'ocean-day', 'peaks', 'peaks-day', 'picture', 'picture-day', 'rainbow', 'rainbow-day', 'reef', 'reef-day', 'rush', 'rush-day', 'space', 'space-day', 'storm', 'storm-day', 'volcano', 'volcano-day', 'winter', 'winter-day', 'zen', 'zen-day'];
/** 5.0: worlds that live (assets/worlds/m/<name>.webp: what wind, water and light move): the place of the eyes of their figure (assets/worlds/e/<name>.webp, shut) and of its chest: x, y, width, height of the picture; x, y, half width, half height. */
export const LIVES: Readonly<Record<string, { eyes?: readonly [number, number, number, number]; chest?: readonly [number, number, number, number] }>> = {
  'autumn': { eyes: [0.0237, 0.7239, 0.4156, 0.2078], chest: [0.2315, 0.8861, 0.1019, 0.0324] },
  'autumn-day': { eyes: [0.0237, 0.7239, 0.4156, 0.2078], chest: [0.2315, 0.8861, 0.1019, 0.0324] },
  'candy': { eyes: [0., 0.6628, 0.3967, 0.1983], chest: [0.1741, 0.8630, 0.0741, 0.0333] },
  'candy-day': { eyes: [0., 0.6628, 0.3967, 0.1983], chest: [0.1741, 0.8630, 0.0741, 0.0333] },
  'desert': { eyes: [0., 0.7402, 0.2393, 0.1197], chest: [0.2407, 0.8889, 0.1185, 0.0315] },
  'desert-day': { eyes: [0., 0.7402, 0.2393, 0.1197], chest: [0.2407, 0.8889, 0.1185, 0.0315] },
  'forest': { eyes: [0.0226, 0.7715, 0.34, 0.17], chest: [0.2074, 0.9111, 0.0630, 0.0278] },
  'forest-day': { eyes: [0.0226, 0.7715, 0.34, 0.17], chest: [0.2074, 0.9111, 0.0630, 0.0278] },
  'glacier': { eyes: [0.4231, 0.8477, 0.2204, 0.1102], chest: [0.5333, 0.9611, 0.0630, 0.0278] },
  'glacier-day': { eyes: [0.4231, 0.8477, 0.2204, 0.1102], chest: [0.5333, 0.9611, 0.0630, 0.0278] },
  'lagoon': { eyes: [0.4723, 0.8463, 0.1889, 0.0945], chest: [0.5741, 0.9167, 0.0630, 0.0167] },
  'lagoon-day': { eyes: [0.4723, 0.8463, 0.1889, 0.0945], chest: [0.5741, 0.9167, 0.0630, 0.0167] },
  'meadow': { chest: [0.1963, 0.8750, 0.1111, 0.0417] },
  'meadow-day': { chest: [0.1963, 0.8750, 0.1111, 0.0417] },
  'neon': {},
  'neon-day': {},
  'ocean': { eyes: [0.5015, 0.7757, 0.2896, 0.1448], chest: [0.6815, 0.9185, 0.1111, 0.0315] },
  'ocean-day': { eyes: [0.5015, 0.7757, 0.2896, 0.1448], chest: [0.6815, 0.9185, 0.1111, 0.0315] },
  'space': { eyes: [0.1417, 0.7273, 0.2204, 0.1102], chest: [0.2519, 0.8287, 0.0556, 0.0241] },
  'space-day': { eyes: [0.1417, 0.7273, 0.2204, 0.1102], chest: [0.2519, 0.8287, 0.0556, 0.0241] },
  'volcano': { eyes: [0.0937, 0.7858, 0.2644, 0.1322], chest: [0.2315, 0.9222, 0.0593, 0.0333] },
  'volcano-day': { eyes: [0.0937, 0.7858, 0.2644, 0.1322], chest: [0.2315, 0.9222, 0.0593, 0.0333] },
  'winter': { chest: [0.7907, 0.7500, 0.0667, 0.0407] },
  'winter-day': { chest: [0.7907, 0.7500, 0.0667, 0.0407] },
  'zen': { eyes: [0.0807, 0.7857, 0.3274, 0.1637], chest: [0.2444, 0.9370, 0.0667, 0.0296] },
  'zen-day': { eyes: [0.0807, 0.7857, 0.3274, 0.1637], chest: [0.2444, 0.9370, 0.0667, 0.0296] },
};
