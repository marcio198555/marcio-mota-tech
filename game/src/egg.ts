// 4.0: a box that is an egg. The puzzle lives on the five sides of a box (box.ts); here those sides are laid onto a round
// clay egg: every point of the box keeps its side and its cell, only its place changes. The same sums run on the
// graphics chip (GLSL_EGG, for every point of the clay) and here (eggOf: where a finger points, how much room the toy has).
//
// Above the middle the sides and the lid close over the top as on a ball made from a cube. Below the middle the four
// sides run straight down to a flat foot, so that the egg stands on the ground and the lower rim is level.

export type P3 = [number, number, number];

/** How much bigger than the box the ball is; how far down the sides reach (sine of the latitude of the foot). */
export const EGG_GROW = 1.22;
export const EGG_FOOT = 0.8;
/** The shape of an egg: its width at the top, in the middle and at the foot is 1 - A * y - B * y * y (y from -1 to 1). */
export const EGG_A = 0.14;
export const EGG_B = 0.08;

/** The shape of an egg, and of a ball (for the players who want it plain). */
export const EGG: readonly [number, number] = [EGG_A, EGG_B];
export const BALL: readonly [number, number] = [0, 0];

/** A point of the box (in cells, from its middle; `half`: half its sizes) on the egg. `round`: 0 = the box, 1 = the egg. */
export function eggOf(p: P3, half: P3, round: number, form: readonly [number, number] = EGG): P3 {
  if (round <= 0) return p;
  const q = [p[0] / half[0], p[1] / half[1], p[2] / half[2]];
  const m = Math.max(Math.abs(q[0]), Math.abs(q[1]), Math.abs(q[2]));
  if (m < 1e-4) return p;
  const [cx, cy, cz] = [q[0] / m, q[1] / m, q[2] / m];
  let s: P3;
  if (cy >= 0) {
    s = [
      cx * Math.sqrt(Math.max(1 - (cy * cy + cz * cz) / 2 + (cy * cy * cz * cz) / 3, 0)),
      cy * Math.sqrt(Math.max(1 - (cz * cz + cx * cx) / 2 + (cz * cz * cx * cx) / 3, 0)),
      cz * Math.sqrt(Math.max(1 - (cx * cx + cy * cy) / 2 + (cx * cx * cy * cy) / 3, 0)),
    ];
  } else {
    const y = cy * EGG_FOOT;
    const r = Math.sqrt(1 - y * y);
    s = [cx * Math.sqrt(1 - (cz * cz) / 2) * r, y, cz * Math.sqrt(1 - (cx * cx) / 2) * r];
  }
  const wide = 1 - form[0] * s[1] - form[1] * s[1] * s[1];
  const k = m * EGG_GROW;
  const e: P3 = [s[0] * wide * k * half[0], s[1] * k * half[1], s[2] * wide * k * half[2]];
  return [p[0] + (e[0] - p[0]) * round, p[1] + (e[1] - p[1]) * round, p[2] + (e[2] - p[2]) * round];
}

export const GLSL_EGG = `
uniform vec4 uEgg;        // half the sizes of the box in cells; how round it is (0 = a box, 1 = an egg)
uniform vec2 uEggForm;    // how much narrower its top is than its foot (0, 0: a ball)
vec3 egg(vec3 p) {
  if (uEgg.w <= 0.0) return p;
  vec3 q = p / uEgg.xyz;
  float m = max(max(abs(q.x), abs(q.y)), abs(q.z));
  if (m < 1e-4) return p;
  vec3 c = q / m, c2 = c * c, s;
  if (c.y >= 0.0) s = c * sqrt(max(1.0 - 0.5 * (c2.yzx + c2.zxy) + c2.yzx * c2.zxy / 3.0, 0.0));
  else {
    float y = c.y * ${EGG_FOOT.toFixed(3)}, r = sqrt(1.0 - y * y);
    s = vec3(c.x * sqrt(1.0 - 0.5 * c2.z) * r, y, c.z * sqrt(1.0 - 0.5 * c2.x) * r);
  }
  float wide = 1.0 - uEggForm.x * s.y - uEggForm.y * s.y * s.y;
  vec3 e = vec3(s.x * wide, s.y, s.z * wide) * (m * ${EGG_GROW.toFixed(3)}) * uEgg.xyz;
  return mix(p, e, uEgg.w);
}
// The direction a face looks in, on the egg: from two small steps along the face.
vec3 eggTurned(vec3 p, vec3 n) {
  if (uEgg.w <= 0.0) return n;
  vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), b = cross(n, t);
  vec3 o = egg(p), r = cross(egg(p + t * 0.03) - o, egg(p + b * 0.03) - o);
  float l = length(r);
  return l > 1e-9 ? r / l : n;
}
`;
