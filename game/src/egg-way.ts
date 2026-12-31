// 5.0: the way of the eggs in 3D: through the meadow and the eight lands of the races, a new place after every second egg.

import type { SkinName } from './box-skin';
import { t } from './i18n';
import { worldName } from './journey-ui';

/** What the pieces of the eggs are made of (box-skin.ts), for each place of a land (tools/lands/eggs.py). */
const SKIN: Readonly<Record<string, readonly SkinName[]>> = {
  meadow: ['clay'],
  beach: ['pearl', 'wood'],
  mill: ['porcelain', 'wood'],
  snow: ['ice', 'wool'],
  sweet: ['sugar', 'porcelain'],
  canyon: ['stone', 'wood'],
  city: ['light', 'metal'],
  jungle: ['bamboo', 'stone'],
  space: ['metal', 'gem'],
};
const WAY = ['meadow', 'beach', 'mill', 'snow', 'sweet', 'canyon', 'city', 'jungle', 'space'];
const STAY = 2;
/** The painted world that looks like it: behind the fox on the home page. */
const LIKE: Readonly<Record<string, string>> = { meadow: 'meadow', beach: 'lagoon', mill: 'meadow', snow: 'glacier', sweet: 'candy', canyon: 'desert', city: 'neon', jungle: 'jungle', space: 'space' };

const asked = (what: string): string | undefined => (/[?&]debug/.test(location.search) ? new RegExp(`[?&]${what}=([a-z]+(?::\\d)?)`).exec(location.search)?.[1] : undefined); // (tests)

/** The place of the egg of level `n` ('snow:1'). */
export function placeOf(n: number): string {
  const k = Math.floor((Math.max(1, n) - 1) / STAY);
  return asked('eggland') ?? `${WAY[k % WAY.length]}:${Math.floor(k / WAY.length) % 2}`;
}

export const landOfEgg = (n: number): string => placeOf(n).split(':')[0];
export const hasEggs = (land: string): boolean => land in SKIN;

/** The painted world that is like the land of level `n`. */
export const worldOfEgg = (n: number): string => LIKE[landOfEgg(n)] ?? 'meadow';

/** Only the meadow knows both: in the city and in space it is always night, everywhere else always day. */
export const nightIn = (land: string, night: boolean): boolean => (land === 'meadow' ? night : land === 'city' || land === 'space');

/** Its name: « Le col des neiges ». */
export function eggLandName(n: number): string {
  const land = landOfEgg(n);
  return land === 'meadow' ? worldName(1) : t(`kart.course.${land}`);
}

export function skinOf(place: string): SkinName {
  const [name, n = '0'] = place.split(':');
  const s = SKIN[name] ?? SKIN.meadow;
  return (asked('skin') as SkinName | undefined) ?? s[Number(n) % s.length];
}
