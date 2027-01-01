// 5.0: sculpted characters: a picture on one closed skin, soft joints, and real fur (tools/toys/hd.py makes them).
// They are lit by the same shader as the toys of clay (toy3d.ts); here are the parts that are different.
// The fur: the skin is drawn again and again, each time a little further out, and only where a hair is that long.

/** An eye, drawn: white, iris with its rays, pupil, the light in it, lashes and two lids. `e`: place on it (1: its rim), `wide`: its width / height, `side`: which eye. */
const GLSL_EYE = `
/** A robot's eye: light on a screen of black glass. It blinks, looks aside and smiles. */
vec3 screenOf(vec2 e, float wide, vec3 light, vec3 glass, inout vec4 m, inout vec4 m2, out float lit) {
  float shut = uGaze.z, smile = uGaze.w, h = 0.68 * max(1.0 - shut, 0.1), px = max(fwidth(e.y), 0.004);
  vec2 q = vec2((e.x - uGaze.x * 0.22) * wide, e.y - uGaze.y * 0.18);
  float d = length(q / vec2(0.54 + 0.06 * shut, h)), under = length(vec2(q.x / 0.74, (q.y + h * (1.85 - 1.15 * smile)) / h)), aa = 1.5 * px / h;
  lit = (1.0 - smoothstep(1.0 - aa, 1.0 + aa, d)) * smoothstep(1.0 - aa, 1.0 + aa, under);
  m = vec4(0.3, 0.04, 0.08, 0.5);
  m2 = vec4(0.0);
  return glass + light * 0.22 * exp(-3.0 * max(d - 1.0, 0.0)) * (1.0 - lit) * (1.0 - shut);
}
vec3 eyeOf(vec2 e, float wide, float side, int line, inout vec4 m, inout vec4 m2, inout float glint) {
  vec3 iris = texelFetch(uClay, ivec2(0, line), 0).rgb, lid = texelFetch(uClay, ivec2(1, line), 0).rgb, lash = texelFetch(uClay, ivec2(2, line), 0).rgb, white = texelFetch(uClay, ivec2(3, line), 0).rgb;
  float r = length(e), px = max(fwidth(r), 0.004), x2 = min(e.x * e.x, 1.2);
  // the ball: shaded by the lids above it
  vec2 at = vec2(uGaze.x * 0.3 - side * 0.05, uGaze.y * 0.22 - 0.05), q = vec2((e.x - at.x) * wide, e.y - at.y);
  float d = length(q), a = atan(q.y, q.x), R = 0.9;
  vec3 c = white * (0.62 + 0.38 * smoothstep(1.05, 0.5, r));
  float rays = 0.5 + 0.25 * sin(a * 23.0 + 3.0 * sin(a * 5.0)) + 0.25 * sin(a * 41.0 + 1.3);
  vec3 ir = iris * (0.42 + 1.75 * smoothstep(0.45, -0.75, q.y) * smoothstep(0.3, 0.74, d)) * (0.78 + 0.44 * rays * smoothstep(0.25, 0.6, d));
  ir *= 1.0 - 0.82 * smoothstep(R * 0.8, R, d);
  float w = px * wide * 1.2;
  c = mix(c, ir, 1.0 - smoothstep(R - w, R + w, d));
  c = mix(c, vec3(0.004, 0.003, 0.004), 1.0 - smoothstep(0.58 - w, 0.58 + w, d));
  // the light in it stands still while the eye turns
  vec2 g1 = vec2((e.x + 0.24 - at.x * 0.45) * wide, e.y - 0.33 - at.y * 0.45), g2 = vec2((e.x - 0.22 - at.x * 0.45) * wide, e.y + 0.36 - at.y * 0.45);
  glint = (1.0 - smoothstep(0.17, 0.215, length(g1 * vec2(1.0, 0.92)))) + 0.42 * (1.0 - smoothstep(0.05, 0.11, length(g2)));
  m = vec4(0.35, 0.04, 0.08, 0.34);
  m2 = vec4(0.0);
  // the lids: arcs that meet a little below the middle
  float shut = uGaze.z, meet = -0.4 + 0.34 * x2, high = sqrt(max(1.0 - x2, 0.0));
  float over = mix(high * 0.9 + 0.01, meet, shut), under = mix(-high - 0.05, meet, max(shut * 0.98, uGaze.w * 0.42 * (1.0 - 0.5 * x2)));
  float up = over - e.y, down = e.y - under, thick = 0.1 + 0.075 * smoothstep(-0.2, 0.9, abs(e.x)) * smoothstep(-0.6, 0.3, e.y);
  c *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.34, up)); // its shadow on the ball
  float low_ = -thick * shut, covered = max(1.0 - smoothstep(-px, px, up), 1.0 - smoothstep(-px, px, down));
  float line_ = (1.0 - smoothstep(thick - px, thick + px, up)) * smoothstep(low_ - px, low_ + px, up) * smoothstep(1.02, 0.96, abs(e.x) * shut + (1.0 - shut) * 0.5);
  line_ = max(line_, (1.0 - covered) * (1.0 - smoothstep(0.02 - px, 0.02 + px, down)));
  float rim = smoothstep(0.985 - 0.045 * smoothstep(-0.3, 0.8, e.y) - px, 0.985 + px, r) * (1.0 - covered);
  vec2 h = texture(uHairs, vec2(e.x * 0.21, e.y * 0.3) + 0.37).rg;
  vec3 skin = lid * (0.7 + 0.46 * h.r + 0.3 * h.g) * (0.86 + 0.2 * smoothstep(-0.5, 0.35, e.y) * smoothstep(1.1, 0.5, e.y)) * (1.0 - 0.24 * smoothstep(0.6, 1.05, r));
  glint *= (1.0 - max(line_, rim)) * (1.0 - covered);
  c = mix(c, skin, covered);
  c = mix(c, mix(lid * 0.8, lash, smoothstep(-0.7, -0.1, e.y)), rim);
  c = mix(c, lash, line_);
  m = mix(m, vec4(0.92, 0.03, 0.09, 0.0), max(covered, max(line_, rim)));
  return c;
}
`;

/** The mouth: a strip whose points are put where the lips are now. `t`: along the lips (0 to 1), across them (0 to 1: upper lip, inside, lower lip). */
const GLSL_LIPS = `
uniform vec4 uLips[4];    // middle of the closed line (2), half its width, how far it opens; depth beside the middle, height of the corners, lift, half thickness; the face there: 5 numbers; teeth; how far the jaw turns, how far behind its joint is
uniform vec4 uMouth;      // open (0 to 1), wide (-1: round, 1: broad), smile
void lipsAt(inout vec3 p, inout vec3 n, vec2 t) {
  float u = t.x * 2.0 - 1.0, s = t.y * 3.0 - 1.0, k = abs(u), open = uMouth.x, round_ = clamp(-uMouth.y, 0.0, 1.0) * min(1.0, open * 2.0);
  float X = u * uLips[0].z * (1.0 + 0.16 * max(uMouth.y, 0.0) - 0.4 * round_ + 0.1 * uMouth.z);
  float lens = pow(max(1.0 - pow(k, 2.3), 0.0), 0.6);
  float line = uLips[1].y * (1.0 + 0.7 * uMouth.z - 0.35 * open - 0.8 * round_) * k * k - uLips[1].x * sin(3.14159 * k) * (1.0 - min(1.0, open * 1.5)) + (0.07 + 0.13 * round_) * uLips[0].w * open * lens;
  vec4 f = uLips[2];
  vec3 a = vec3(uLips[0].xy + vec2(X, line), f.x + f.y * X + f.z * line + f.w * X * X + uLips[3].x * line * line);
  // the lower lip goes with the jaw: the same turn about the same joint as the chin, least at the corners
  float w = uLips[3].z * open;
  vec2 d = vec2(a.y - uLips[0].y - 0.02, uLips[3].w);
  vec3 b = mix(a, vec3(a.x, uLips[0].y + 0.02 + d.x * cos(w) - d.y * sin(w), a.z - d.y + d.x * sin(w) + d.y * cos(w)), lens);
  float th = uLips[1].w * (0.4 + 0.6 * (1.0 - k * k)) * (1.0 + 0.5 * open);
  // a second mouth (two faces) lies elsewhere: where this point was at rest says how far from the first
  float ry = uLips[1].y * k * k - uLips[1].x * sin(3.14159 * k) + (s < 0.0 ? 0.006 : s > 1.0 ? -0.006 : 0.0), rx = u * uLips[0].z;
  vec3 o = p - vec3(uLips[0].xy + vec2(rx, ry), f.x + f.y * rx + f.z * ry + f.w * rx * rx + uLips[3].x * ry * ry + uLips[1].z);
  if (abs(o.x) < 0.1) o = vec3(0.0);
  p = mix(a, b, clamp(s, 0.0, 1.0)) + o;
  p.y += s < 0.0 ? -s * th : s > 1.0 ? (1.0 - s) * th : 0.0;
  p.z += uLips[1].z + 0.004 + (s < 0.0 || s > 1.0 ? 0.002 : 0.0);
  n = normalize(vec3(-(f.y + 2.0 * f.w * X), -(f.z + 2.0 * uLips[3].x * line), 1.0));
}`;
/** ... and what is in it: the dark, a tongue, perhaps teeth, the lips around. */
const GLSL_MOUTH = `
vec3 mouthOf(vec2 t, float open, float teeth, int line, inout vec4 m, inout vec4 m2) {
  vec3 lip = texelFetch(uClay, ivec2(0, line), 0).rgb, tongue = texelFetch(uClay, ivec2(1, line), 0).rgb, throat = texelFetch(uClay, ivec2(2, line), 0).rgb;
  float u = t.x * 2.0 - 1.0, s = t.y * 3.0 - 1.0, px = max(fwidth(s), 0.01);
  vec3 c = mix(throat * 0.16, throat, smoothstep(0.15, 0.95, s) * (1.0 - 0.5 * u * u));
  vec2 q = vec2(u / 0.66, (s - 1.16) / 0.68);
  float d = length(q);
  vec3 tg = tongue * (0.62 + 0.5 * smoothstep(1.0, 0.2, d)) * (1.0 - 0.25 * exp(-u * u * 260.0) * smoothstep(1.0, 0.4, d));
  c = mix(c, tg, 1.0 - smoothstep(0.93, 1.0, d));
  c = mix(c, vec3(0.86, 0.84, 0.8) * (0.7 + 0.3 * smoothstep(0.0, 0.14, s)), teeth * smoothstep(0.3, 0.5, open) * (1.0 - smoothstep(0.17 - px, 0.17 + px, s + 0.12 * u * u)) * smoothstep(0.62, 0.56, abs(u)));
  c *= 0.55 + 0.45 * smoothstep(0.0, 0.2, s);
  float out_ = max(max(smoothstep(0.0, -px, s - 0.02), smoothstep(1.0, 1.0 + px, s + 0.02)), 1.0 - smoothstep(0.02, 0.14, open)); // shut: one clean line, nothing of the inside
  c = mix(c, lip, out_);
  m = vec4(mix(0.32, 0.7, out_), 0.04, 0.1, 0.4 * (1.0 - out_));
  m2 = vec4(0.25, 0.1 * (1.0 - out_), 0.0, 0.0);
  return c;
}
`;

/** Adds the picture, the second bone and the shells of the fur to the vertex shader of the toys. */
export const skinVert = (vert: string): string =>
  vert
    .replace(
      'uniform vec4 uBone[',
      `layout(location=15) in uvec4 aSkin; // place on the picture (2), second bone + 256 x its share, length of the fur
uniform vec4 uFur;        // the longest hair, shells, repeats of the hairs on the picture, -
uniform vec3 uComb;       // which way the fur lies
uniform vec4 uWind;       // what blows it about: to the side, up, to the front; time
out vec2 vUv;
out vec2 vHair;           // how far out this shell is (0: the skin), how long the fur is here
${GLSL_LIPS}
uniform vec4 uBone[`,
    )
    .replace(
      'vec4 r0 = uBone[b], r1 = uBone[b + 1], r2 = uBone[b + 2], q = vec4(rest, 1.0);',
      `int b2 = int(aSkin.z & 255u) * 3;
  float w2 = float(aSkin.z >> 8) / 255.0;
  vec4 r0 = mix(uBone[b], uBone[b2], w2), r1 = mix(uBone[b + 1], uBone[b2 + 1], w2), r2 = mix(uBone[b + 2], uBone[b2 + 2], w2);
  vUv = vec2(aSkin.xy) / 65535.0;
  vHair = vec2(gl_InstanceID > 0 ? float(gl_InstanceID) / uFur.y : 0.0, float(aSkin.w) / 255.0);
  if ((part >> 5) == 7) lipsAt(rest, n0, vUv);
  if (gl_InstanceID > 0) {
    // gusts run over the fur in waves
    vec3 comb = uComb + uWind.xyz * (1.0 + 0.5 * sin(dot(rest, vec3(6.0, 4.0, 8.0)) - uWind.w) * (0.6 + 0.4 * sin(dot(rest, vec3(-11.0, 7.0, 5.0)) + 1.7 * uWind.w)));
    comb *= min(1.0, 1.3 / max(length(comb), 0.01));
    rest += (n0 * vHair.x + (comb - n0 * dot(comb, n0)) * vHair.x * vHair.x * 0.8) * vHair.y * uFur.x;
  }
  vec4 q = vec4(rest, 1.0);`,
    )
    .replace('a + uOff[bone].x)', 'a + mix(uOff[bone].x, uOff[b2 / 3].x, w2))')
    .replace('a + uOff[bone].y)', 'a + mix(uOff[bone].y, uOff[b2 / 3].y, w2))');

/** ... and to the fragment shader: colours and roughness from the picture, hairs. */
export const skinFrag = (frag: string): string =>
  frag
    .replace(
      'void main() {',
      `in vec2 vUv;
in vec2 vHair;
uniform sampler2D uSkin;    // the picture
uniform sampler2D uMarks;   // how rough, how much metal
uniform sampler2D uHairs;   // how long each hair is, its own shade
uniform vec4 uFur;
uniform vec4 uGaze;         // where the eyes look (to the side, up), how far they are shut, how far a smile lifts the lower lids
${GLSL_EYE}
${GLSL_MOUTH}
uniform vec4 uMouth;
uniform vec4 uLips[4];
void main() {
  float shell = vHair.x, hairy = 0.0, own = 0.5;
  if (shell > 0.0) {
    vec2 h = texture(uHairs, vUv * uFur.z).rg;
    if (vHair.y < 0.02 || h.r < shell) discard;
    own = h.g;
  }`,
    )
    .replace('vec4 m = uMat[mat], m2 = uMat2[mat];', 'vec4 m = uMat[min(mat, 4)], m2 = uMat2[min(mat, 4)];\n  vec3 skin = vec3(1.0);\n  if (mat == 5) {\n    skin = texture(uSkin, vUv).rgb;\n    vec2 k = texture(uMarks, vUv).rg;\n    hairy = uFur.x > 0.0 ? smoothstep(0.0, 0.25, vHair.y) : 0.0;\n    float wet = 1.0 - smoothstep(0.3, 0.55, k.x);\n    m = vec4(clamp(k.x, 0.3, 0.95), 0.036, 0.09, wet * 0.9 * (1.0 - hairy));\n    m2 = vec4(0.2, 0.0, 0.0, 0.0);\n  }\n  float glint = 0.0;\n  vec4 scrLit = vec4(0.0);\n  if (mat == 6 && abs(vPaint.z) > 0.07) {\n    scrLit.rgb = texelFetch(uClay, ivec2(3, vMat.y), 0).rgb;\n    skin = screenOf(vUv * 2.6 - 1.3, 1.0 + vPaint.y * 10.0, scrLit.rgb, texelFetch(uClay, ivec2(1, vMat.y), 0).rgb, m, m2, scrLit.a);\n  } else if (mat == 6) skin = eyeOf(vUv * 2.6 - 1.3, 1.0 + vPaint.y * 10.0, vPaint.z > 0.0 ? 1.0 : -1.0, vMat.y, m, m2, glint);\n  if (mat == 7) skin = mouthOf(vUv, uMouth.x, uLips[3].y, vMat.y, m, m2);')
    .replace('vec3 alb = row.rgb;', 'vec3 alb = mat >= 6 ? skin : mat == 5 ? skin * mix(1.0, shell > 0.0 ? (0.68 + 0.42 * shell) * (0.9 + 0.2 * own) : 0.66, hairy) : row.rgb;')
    .replace('int paints = int(row.a);', 'int paints = mat >= 6 ? 0 : int(row.a);')
    .replace('if (mat == 0) s1 +=', 'if (mat == 0 || mat == 5) s1 += (1.0 - 0.6 * hairy) *')
    .replace('E *= seam;', 'E *= seam;\n  if (mat >= 5) E = mix(E, dot(E, vec3(0.3, 0.55, 0.15)) * vec3(1.05, 1.0, 0.92), 0.5); // as in a film: the characters have a light of their own, the room only tints it')
    .replace('c += uWake.w *', 'c = mix(c, vec3(1.15, 1.17, 1.2), glint * (1.0 - tile));\n  c = mix(c, scrLit.rgb * 1.25 + 0.06, scrLit.a * (1.0 - tile));\n  c += uWake.w *')
    .replace('c = c * (1.0 - coat)', 'c += alb * E * (1.0 - nv) * (1.0 - nv) * 0.45 * hairy; // light in the tips of the hairs\n  c = c * (1.0 - coat)');

/** The hairs: small cones side by side, each of its own length (r) and shade (g). They repeat at the borders. */
export function hairs(size = 256, cells = 72): Uint8Array {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = Array.from({ length: cells * cells }, () => [rnd(), rnd(), 0.35 + 0.65 * Math.pow(rnd(), 0.7), rnd()]);
  const out = new Uint8Array(size * size * 2);
  const k = cells / size;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) * k;
      const v = (y + 0.5) * k;
      let best = 0;
      let own = 0.5;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const p = Math.floor(u) + i;
          const q = Math.floor(v) + j;
          const h = c[((q + cells) % cells) * cells + ((p + cells) % cells)];
          const d = Math.hypot(p + 0.15 + 0.7 * h[0] - u, q + 0.15 + 0.7 * h[1] - v);
          const t = h[2] * (1 - d / 0.72);
          if (t > best) [best, own] = [t, h[3]];
        }
      out[(y * size + x) * 2] = Math.round(best * 255);
      out[(y * size + x) * 2 + 1] = Math.round(own * 255);
    }
  return out;
}
