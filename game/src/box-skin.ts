// 5.0: the pieces of an egg are made of the stuff of the land it stands in, as the boards of the flat game are (stuffs.ts):
// ice on the frozen lake, wool in the snow village, sugar in the land of sweets, sandstone in the canyon … A small part of
// the program of box-gl.ts, worked out for every pixel from its place on the egg: no pictures, no seams.

import type { MATS } from './stuffs';

export type SkinName = Extract<keyof typeof MATS, 'clay' | 'wood' | 'ice' | 'sugar' | 'light' | 'metal' | 'stone' | 'pearl' | 'bamboo' | 'porcelain' | 'wool' | 'gem'>;

/** Its number in the program; its surface: how rough, its mirror at right angles, how rough and how strong its varnish; what makes its arrows. */
export const SKINS: Readonly<Record<SkinName, { n: number; clay: readonly [number, number, number, number]; rods?: readonly [number, number, number] }>> = {
  clay: { n: 0, clay: [0.5, 0.0336, 0.3, 0.1] },
  wood: { n: 1, clay: [0.62, 0.03, 0.34, 0.14] },
  ice: { n: 2, clay: [0.34, 0.045, 0.09, 0.75] },
  sugar: { n: 3, clay: [0.46, 0.036, 0.10, 0.62] },
  light: { n: 4, clay: [0.30, 0.05, 0.10, 0.6] },
  metal: { n: 5, clay: [0.36, 0.05, 0.16, 0.18] },
  stone: { n: 8, clay: [0.88, 0.028, 0.6, 0] },
  pearl: { n: 9, clay: [0.38, 0.05, 0.16, 0.5] },
  bamboo: { n: 12, clay: [0.50, 0.034, 0.26, 0.28] },
  porcelain: { n: 13, clay: [0.42, 0.04, 0.07, 0.9] },
  gem: { n: 14, clay: [0.30, 0.055, 0.07, 0.9] },
  wool: { n: 16, clay: [0.96, 0.02, 0.8, 0] },
};

/** Before main(): noises, cells, and the way relief leans a surface. */
export const skinHelp = (n: number): string =>
  !n
    ? ''
    : `
#define SKIN ${n}
in vec3 vEgg;             // its place on the egg while it lay there (in cells, from the middle)
uniform float uSkin;      // 1 on the pieces, 0 on their arrows
float tint3(vec3 p) { return texture(uDents, p * 0.125).x; }
float clouds(vec3 p) { return tint3(p) * 0.55 + tint3(p.yzx * 2.1 + 3.7) * 0.30 + tint3(p.zxy * 4.3 + 1.3) * 0.15; }
vec3 hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
// How far from the border between two cells (x), a number of the cell (y).
vec2 cells3(vec3 p) {
  vec3 i = floor(p - 0.5);
  float a = 9.0, b = 9.0, id = 0.0;
  for (int k = 0; k < 8; k++) {
    vec3 c = i + vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)), h = hash3(c);
    float d = length(c + 0.18 + h * 0.64 - p);
    if (d < a) { b = a; a = d; id = h.x; } else if (d < b) b = d;
  }
  return vec2(b - a, id);
}
// The surface leans where its height h (in cells) changes.
vec3 dent(vec3 n, float h) {
  vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 g = (det < 0.0 ? -1.0 : 1.0) * (dFdx(h) * r1 + dFdy(h) * r2) * uBoxAt.w;
  return normalize(max(abs(det), 1e-9) * n - g);
}
`;

/** In main(), after the dents of the clay: changes alb (its colour), n, M (its surface), metal and own (light of its own). */
export const skinMain = (n: number): string =>
  !n
    ? ''
    : `
  if (uSkin > 0.0) {
    vec3 e = vEgg;
    float bump = 0.0, thin = 1.0 - clamp(dot(n, v), 0.0, 1.0), round_ = atan(e.x, e.z) / 6.28318531;
    // (small marks melt away where a pixel would hold several of them)
    float fine = 1.0 - smoothstep(0.05, 0.22, length(fwidth(e)));
#if SKIN == 1 // wood, turned on a lathe: rings round an axis that lies askew
    vec3 w = e + (vec3(clouds(e * 0.5), clouds(e.zxy * 0.5 + 5.0), 0.0) - 0.5) * 1.5;
    float r1 = length(vec2(w.x * 0.62 + w.z * 0.30 + 1.7, w.y * 0.42 - 0.6));
    float ring = 0.5 + 0.5 * sin(r1 * 15.0), fibre = tint3(e * vec3(9.0, 1.1, 9.0));
    alb *= mix(1.0, 0.60 + 0.46 * ring + 0.30 * (fibre - 0.5), 0.86);
    alb = mix(alb, alb * vec3(1.10, 0.90, 0.70), 0.55);
    bump = (ring * 0.018 + fibre * 0.020) * fine;
#elif SKIN == 2 // ice: cracks, a light inside
    vec2 c = cells3(e * 0.62 + 7.0);
    float crack = smoothstep(0.045, 0.0, c.x), milk = clouds(e * 1.3);
    alb = mix(alb, vec3(0.66, 0.90, 1.0), 0.16 + 0.42 * thin + 0.22 * milk * c.y);
    own = alb * (0.10 + 0.16 * (1.0 - thin)) + vec3(0.55, 0.80, 1.0) * crack * 0.30;
    bump = c.y * 0.030 + milk * 0.05;
#elif SKIN == 3 // sugar: stripes that wind round to the top, under a glaze
    float d = round_ * 6.0 + e.y * 0.62, w = fwidth(d);
    w = w > 0.5 ? 0.02 : w; // (behind the egg the angle jumps by a whole turn)
    float s = smoothstep(0.52 - w * 2.2, 0.52 + w * 2.2, abs(fract(d) - 0.5) * 2.0);
    alb = mix(alb, mix(alb, vec3(1.0, 0.93, 0.90), 0.50), s * smoothstep(0.35, 1.0, length(e.xz)));
    float grain = tint3(e * 26.0);
    bump = s * 0.020 * smoothstep(0.35, 1.0, length(e.xz)) + grain * 0.006 * fine;
#elif SKIN == 4 // dark glass, light in its edges
    float line = smoothstep(0.35, 0.95, vDeep);
    own = alb * (0.10 + 0.55 * pow(thin, 2.2) + 2.3 * line);
    alb *= 0.30;
#elif SKIN == 5 // painted metal: plates, rivets
    vec3 b3 = abs(vRest), g3 = fract(vRest + 0.5 * mod(uBoxGrid.xzy, 2.0).xzy) - 0.5;
    vec2 q2 = b3.x / uBoxGrid.x > max(b3.y / uBoxGrid.y, b3.z / uBoxGrid.z) ? g3.zy : b3.z / uBoxGrid.z > b3.y / uBoxGrid.y ? g3.xy : g3.xz;
    vec2 edge2 = 0.5 - abs(q2);
    float seam = smoothstep(0.012, 0.035, min(edge2.x, edge2.y)), rivet = smoothstep(0.050, 0.036, length(edge2 - 0.13));
    float wear = clouds(e * vec3(2.0, 9.0, 2.0));
    metal = 0.78;
    alb = alb * (1.02 + 0.35 * wear) + 0.03;
    alb *= mix(0.42, 1.0, seam);
    M.x += 0.16 * (wear - 0.5);
    bump = (seam * 0.020 + rivet * 0.030) * max(fine, 0.35);
#elif SKIN == 8 // sandstone: layers, grains, a few that stick out
    float lay = clouds(vec3(e.x * 0.12, e.y * 2.6 + clouds(e * 0.6) * 1.1, e.z * 0.12)), grain = tint3(e * 17.0), big = clouds(e * 1.4);
    alb *= 0.62 + 0.62 * smoothstep(0.30, 0.70, lay) + 0.26 * (grain - 0.5);
    alb = mix(alb, alb * vec3(1.14, 0.92, 0.72), 0.6);
    bump = smoothstep(0.36, 0.64, lay) * 0.045 + (grain * 0.016) * fine + big * 0.07;
#elif SKIN == 9 // mother of pearl
    float f = clouds(e * 0.55 + 2.0) * 1.7 + thin * 1.1 + e.y * 0.10;
    vec3 film = 0.5 + 0.5 * cos(6.28318 * (f + vec3(0.0, 0.33, 0.67)));
    alb = mix(alb, alb * 0.55 + film * 0.50, 0.40) + 0.02;
    own = film * 0.05 * (0.4 + thin);
    bump = clouds(e * 0.9) * 0.05;
#elif SKIN == 12 // canes of bamboo, tied round the egg
    float d = round_ * 30.0, i = floor(d), f = fract(d) - 0.5, r = length(e.xz), k = hash3(vec3(mod(i, 30.0), 3.0, 7.0)).x, on = smoothstep(0.5, 1.3, r);
    float y = e.y * 0.42 + k, knot = abs(fract(y) - 0.5) / 0.42, line = smoothstep(0.10, 0.02, abs(knot - 0.08));
    float cane = sqrt(max(0.0, 1.0 - 3.7 * f * f)), fibre = tint3(vec3(e.x * 9.0, e.y * 0.9, e.z * 9.0));
    alb *= mix(1.0, (0.80 + 0.32 * k) * (0.42 + 0.62 * cane) * (1.0 - 0.45 * line), on) * (0.90 + 0.24 * fibre);
    alb = mix(alb, alb * vec3(1.06, 1.0, 0.76), 0.5);
    bump = (cane * 0.090 + smoothstep(0.22, 0.05, knot) * 0.030 - line * 0.025) * on + fibre * 0.008;
#elif SKIN == 13 // porcelain: a net of fine cracks in its glaze, gold in the seams
    vec2 c = cells3(e * 1.5 + 3.0);
    float net = smoothstep(0.030, 0.0, c.x) * fine, seam = smoothstep(0.50, 0.72, vDeep);
    alb = mix(alb, vec3(0.97, 0.96, 0.95), 0.10);
    alb *= 1.0 - 0.26 * net;
    alb = mix(alb, vec3(1.0, 0.70, 0.28), seam);
    metal = seam * 0.85;
    own = vec3(0.55, 0.30, 0.06) * seam * 0.35;
    bump = clouds(e * 0.7) * 0.03;
#elif SKIN == 14 // a cut stone: faces that catch the light one after the other
    vec2 c = cells3(e * 0.95 + 11.0);
    vec3 h = hash3(vec3(c.y * 97.0, c.y * 31.0, 5.0)) - 0.5;
    n = normalize(n + h * 0.62);
    float edge = smoothstep(0.05, 0.0, c.x);
    own = alb * (0.05 + 0.34 * c.y * (1.0 - thin)) + vec3(1.0) * edge * 0.10;
    alb *= 0.80 + 0.3 * c.y;
#elif SKIN == 16 // knitted wool
    float r = length(e.xz), many = 34.0, d = round_ * many, f = abs(fract(d) - 0.5), y = e.y * many / 9.5 + f * 1.10;
    float on = smoothstep(0.55, 1.4, r), st = 0.5 + 0.5 * cos(6.28318 * y), rib = 0.5 + 0.5 * cos(6.28318 * (fract(d) - 0.5)), yarn = tint3(e * 21.0);
    alb *= mix(0.9, 0.52 + 0.50 * st * (0.45 + 0.55 * rib), on) + 0.24 * yarn;
    bump = (st * 0.060 + rib * 0.035) * on + yarn * 0.012 * fine;
    own = alb * 0.42 * thin * thin; // (the fluff catches the light)
#endif
    if (bump != 0.0) n = dent(n, bump);
  }
`;
