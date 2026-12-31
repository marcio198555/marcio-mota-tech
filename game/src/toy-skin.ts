// 5.0: sculpted characters: a picture on one closed skin, soft joints, and real fur (tools/toys/hd.py makes them).
// They are lit by the same shader as the toys of clay (toy3d.ts); here are the parts that are different.
// The fur: the skin is drawn again and again, each time a little further out, and only where a hair is that long.

/** Adds the picture, the second bone and the shells of the fur to the vertex shader of the toys. */
export const skinVert = (vert: string): string =>
  vert
    .replace(
      'uniform vec4 uBone[',
      `layout(location=15) in uvec4 aSkin; // place on the picture (2), second bone + 256 x its share, length of the fur
uniform vec4 uFur;        // the longest hair, shells, repeats of the hairs on the picture, -
uniform vec3 uComb;       // which way the fur lies
out vec2 vUv;
out vec2 vHair;           // how far out this shell is (0: the skin), how long the fur is here
uniform vec4 uBone[`,
    )
    .replace(
      'vec4 r0 = uBone[b], r1 = uBone[b + 1], r2 = uBone[b + 2], q = vec4(rest, 1.0);',
      `int b2 = int(aSkin.z & 255u) * 3;
  float w2 = float(aSkin.z >> 8) / 255.0;
  vec4 r0 = mix(uBone[b], uBone[b2], w2), r1 = mix(uBone[b + 1], uBone[b2 + 1], w2), r2 = mix(uBone[b + 2], uBone[b2 + 2], w2);
  vUv = vec2(aSkin.xy) / 65535.0;
  vHair = vec2(gl_InstanceID > 0 ? float(gl_InstanceID) / uFur.y : 0.0, float(aSkin.w) / 255.0);
  if (gl_InstanceID > 0) rest += (n0 * vHair.x + (uComb - n0 * dot(uComb, n0)) * vHair.x * vHair.x * 0.8) * vHair.y * uFur.x;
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
void main() {
  float shell = vHair.x, hairy = 0.0, own = 0.5;
  if (shell > 0.0) {
    vec2 h = texture(uHairs, vUv * uFur.z).rg;
    if (vHair.y < 0.02 || h.r < shell) discard;
    own = h.g;
  }`,
    )
    .replace('vec4 m = uMat[mat], m2 = uMat2[mat];', 'vec4 m = uMat[min(mat, 4)], m2 = uMat2[min(mat, 4)];\n  vec3 skin = vec3(1.0);\n  if (mat == 5) {\n    skin = texture(uSkin, vUv).rgb;\n    vec2 k = texture(uMarks, vUv).rg;\n    hairy = uFur.x > 0.0 ? smoothstep(0.0, 0.25, vHair.y) : 0.0;\n    float wet = 1.0 - smoothstep(0.3, 0.55, k.x);\n    m = vec4(clamp(k.x, 0.3, 0.95), 0.036, 0.09, wet * 0.9 * (1.0 - hairy));\n    m2 = vec4(0.2, 0.0, 0.0, 0.0);\n  }')
    .replace('vec3 alb = row.rgb;', 'vec3 alb = mat == 5 ? skin * mix(1.0, shell > 0.0 ? (0.62 + 0.5 * shell) * (0.82 + 0.36 * own) : 0.6, hairy) : row.rgb;')
    .replace('if (mat == 0) s1 +=', 'if (mat == 0 || mat == 5) s1 += (1.0 - 0.6 * hairy) *')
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
