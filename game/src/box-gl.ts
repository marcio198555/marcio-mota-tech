// 4.0: draws the box on the stage of the toys, with the same lamps: slabs of clay, white arrows on them, the shadow on
// the floor, and the light that falls through its holes (GLSL_BOX in toy3d.ts).

import type { BoxBoard } from './box';
import { EGG, GLSL_EGG } from './egg';
import { THICK, boxClay, sideOf } from './box-shape';
import type { Heap, P3 } from './box-shape';
import { SKINS, skinHelp, skinMain } from './box-skin';
import type { SkinName } from './box-skin';
import { GLSL_BOX, GLSL_ROOM, GLSL_SHINE, lin } from './toy3d';
import type { Guest, ToyStage, Uniforms, V3 } from './toy3d';

/** Points per cell on the picture of the holes, and how many times it is halved. */
const FINE = 4;
const LEVELS = 6;

const vert = (skin: number): string => `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;      // in cells, from the middle of the box
layout(location=1) in vec3 aNrm;
layout(location=2) in vec3 aGap;      // how deep in the gap to a neighbour, and where that one is on uHoles
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uPart[3];    // where this arrow is now (in cells)
uniform vec4 uBoxAt;
uniform vec4 uBoxTurn;
${GLSL_EGG}
out vec3 vP;
out vec3 vN;
out vec3 vRest;
${skin ? 'out vec3 vEgg;' : ''}
out vec3 vQ;              // its place in the box as it was before it became an egg: for the light through the holes
out float vDeep;
flat out vec2 vNext;      // the cell on the other side of the gap
void main() {
  vec4 q0 = vec4(aPos, 1.0), q = vec4(egg(aPos), 1.0);
  vec3 n0 = eggTurned(aPos, aNrm);
  vec3 p = vec3(dot(uPart[0], q), dot(uPart[1], q), dot(uPart[2], q)) * uBoxAt.w;
  vec3 n = vec3(dot(uPart[0].xyz, n0), dot(uPart[1].xyz, n0), dot(uPart[2].xyz, n0));
  vQ = vec3(dot(uPart[0], q0), dot(uPart[1], q0), dot(uPart[2], q0)) * uBoxAt.w;
  float c = uBoxTurn.x, s = uBoxTurn.y;
  vP = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) + uBoxAt.xyz;
  vN = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s);
  vRest = aPos;
  ${skin ? 'vEgg = q.xyz;' : ''}
  vDeep = aGap.x;
  vNext = aGap.yz;
  gl_Position = uView * vec4(vP, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;

const frag = (skin: number): string => `#version 300 es
precision highp float;
precision highp int;
precision mediump sampler3D;
in vec3 vP;
in vec3 vN;
in vec3 vRest;
in vec3 vQ;
in float vDeep;
flat in vec2 vNext;
uniform vec3 uEye;
uniform vec3 uColor;
uniform vec4 uClayM;      // roughness, mirror at right angles, roughness and strength of the varnish
uniform vec4 uNow;        // flash (white), flash (red), 1 = off the box, strength of the dents
uniform vec2 uStuff;      // 4.0: 1 = metal (its colour is the colour of its mirror); 1 = stone with veins
uniform float uGap;       // 4.0.2: how dark the gap to a neighbour is (0.86 before)
uniform sampler3D uDents;
${GLSL_ROOM}
${GLSL_SHINE}
${GLSL_BOX}
${skinHelp(skin)}
out vec4 o;
// The cool light in the shade makes yellow clay olive: here it is nearly white.
vec3 plain(vec3 c) { return mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.4); }
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP);
  vec3 q = vQ;
  float in1 = inBox(q) * (1.0 - uNow.z), room1 = roomIn(q, n, in1);
  vec3 g = (texture(uDents, vRest * 0.86).xyz - 0.5) * 0.8 + (texture(uDents, vRest * 0.21 + 0.37).xyz - 0.5);
  n = normalize(n - (g - n * dot(g, n)) * uNow.w);
  vec3 alb = uColor, own = vec3(0.0);
  vec4 M = uClayM;
  float metal = uStuff.x;
${skinMain(skin)}
  float nv = clamp(dot(n, v), 0.02, 1.0);
  // dark in the gap to a neighbour that is still there
  float shut = 1.0 - textureLod(uHoles, vNext, 0.0).r;
  float gap = 1.0 - vDeep * shut * (1.0 - uNow.z) * uGap;
  if (uStuff.y > 0.0) {
    // veins of marble: thin darker lines that wander through the stone, and soft clouds
    vec3 w = vRest * 0.16 + (texture(uDents, vRest * 0.05 + 0.11).xyz - 0.5) * 0.5;
    float line = abs(texture(uDents, w).x - 0.5), cloud = texture(uDents, vRest * 0.07 + 0.6).y;
    alb *= mix(1.0, mix(0.58, 1.0, smoothstep(0.0, 0.05, line)) * (0.86 + 0.28 * cloud), uStuff.y);
  }
  float f0 = mix(M.y, 0.9, metal);
  float a1 = M.x * M.x, a2 = M.z * M.z;
  vec2 k1 = mirror(M.x, nv), k2 = mirror(M.z, nv);
  vec3 r = 2.0 * nv * n - v, across = normalize(cross(v, n) + 1e-5);
  float gv = 2.0 / (nv + sqrt(a1 * a1 + (1.0 - a1 * a1) * nv * nv));
  float full = f0 * k1.x + k1.y;
  seeRoom(r);
  float occ = room1 * gap;
  vec3 s1 = room(r.y, M.x) * occ * full, s2 = room(r.y, M.z) * occ;
  // the room: sky above, the bright floor below
  vec3 low = uFloor * (skyOn(vec3(0.0, 1.0, 0.0)) + lampOn(0, vec3(vP.x, -1.0, vP.z), vec3(0.0, 1.0, 0.0))) / PI;
  float up = 0.5 + 0.5 * n.y, far = 1.0 / (1.0 + 0.55 * (vP.y + 1.0) * (vP.y + 1.0));
  vec3 E = (plain(skyOn(n)) * (0.55 + 0.6 * up) + PI * mix(plain(low), low, 0.35) * (1.0 - up) * (0.3 + 0.6 * far)) * occ;
  for (int i = 0; i < 3; i++) {
    vec3 d = uLampAt[i] - vP;
    float r2 = dot(d, d);
    vec3 l = d * inversesqrt(r2);
    float face = max(dot(l, uLampZ[i]), 0.0) / r2;
    float c = dot(n, l), s = i == 0 ? 0.24 : i == 1 ? 0.29 : 0.21;
    vec3 k = mix(vec3(sink(c, s)), vec3(sink(c, s + 0.32), sink(c, s + 0.17), sink(c, s + 0.12)), 0.16);
    float open = lampIn(i, vP, q, in1) * gap;
    E += (i == 1 ? plain(uLampE[i]) * 1.5 : uLampE[i]) * k * (face * open);
    s1 += uLampL[i] * (shine(l, face * uLampS[i], n, v, gv, a1 * a1, f0) * open);
    s2 += uLampL[i] * (window(i, r, across, nv, 2.0 * a2) * open);
  }
  E /= PI;
  float coat = (0.04 * k2.x + k2.y) * M.w;
  s1 += full * alb * E * (0.6 * (1.0 - occ));
  vec3 c = alb * E * (1.0 - full) * (1.0 - metal) + s1 * mix(vec3(1.0), alb, metal);
  c = c * (1.0 - coat) + coat * s2;
  c += own * (0.35 + 0.65 * occ);
  float rim = pow(1.0 - nv, 2.0);
  // (second round) « no »: the piece itself turns red, whatever its colour (red light alone made a yellow one a soft orange)
  c = mix(c, vec3(0.86, 0.09, 0.11) * (0.55 + 0.6 * dot(c, vec3(0.3, 0.5, 0.2)) + 0.5 * rim), clamp(uNow.y * 0.45, 0.0, 0.82));
  c += uNow.x * (0.22 + 0.7 * rim) * vec3(1.0, 0.96, 0.86) + uNow.y * (0.16 + 0.8 * rim) * vec3(1.0, 0.10, 0.12);
  o = vec4(show(c), 1.0);
}`;

/** The soft shadow of an arrow on its slab. */
const TINT_FRAG = `#version 300 es
precision highp float;
in vec3 vP;
in vec3 vN;
in vec3 vRest;
in float vDeep;
flat in vec2 vNext;
uniform vec3 uColor;
out vec4 o;
void main() {
  float a = clamp(vDeep, 0.0, 1.0);
  a = a * a * (3.0 - 2.0 * a);
  o = vec4(mix(vec3(1.0), uColor, a), 1.0);
}`;

/** The shadow of the whole box on the floor. */
const FLOOR_VERT = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uBoxAt;
uniform float uFloorY;
${GLSL_ROOM}
out vec3 at;
out vec3 vSky;
out vec3 vL0;
out vec3 vL1;
out vec3 vL2;
out vec3 vShown;
void main() {
  int cell = gl_VertexID / 6, k = gl_VertexID % 6;
  vec2 q = vec2(cell % 12, cell / 12) + vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0);
  q = (q / 6.0 - 1.0) * 5.2;
  at = vec3(uBoxAt.x + q.x, uFloorY, uBoxAt.z + q.y);
  vec3 n = vec3(0.0, 1.0, 0.0);
  vSky = skyOn(n);
  vL0 = lampOn(0, at, n);
  vL1 = lampOn(1, at, n);
  vL2 = lampOn(2, at, n);
  vShown = show(uFloor * (vSky + vL0 + vL1 + vL2) / PI);
  gl_Position = uView * vec4(at + vec3(0.0, 0.003, 0.0), 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const FLOOR_FRAG = `#version 300 es
precision highp float;
in vec3 at;
in vec3 vSky;
in vec3 vL0;
in vec3 vL1;
in vec3 vL2;
in vec3 vShown;
uniform vec4 uBoxAt;
uniform vec4 uBoxTurn;
uniform vec4 uFoot;       // half width, half depth, height of the box, how high it is in the air
uniform float uThere;     // 1 = the box is there, 0 = it is gone
uniform float uRound;     // 1 = it is an egg: its foot is round
uniform vec3 uDim;        // 5.0: how dark it may get: by day the open sky lights every shadow
${GLSL_ROOM}
out vec4 o;
float side(vec2 p) {
  p -= uBoxAt.xz;
  p = vec2(p.x * uBoxTurn.x - p.y * uBoxTurn.y, p.y * uBoxTurn.x + p.x * uBoxTurn.y);
  vec2 d = abs(p) - uFoot.xy + 0.05;
  float box = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.05;
  return mix(box, (length(p / uFoot.xy) - 1.0) * min(uFoot.x, uFoot.y), uRound);
}
float shut(int i, float wide) {
  vec3 d = uLampAt[i] - at;
  vec2 dir = d.xz / d.y;
  float s = 0.0;
  for (int k = 0; k < 9; k++) {
    float y = uFoot.w + uFoot.z * float(k) / 8.0, soft = 0.03 + y * wide;
    s = max(s, smoothstep(soft, -soft, side(at.xz + dir * y)) * (1.0 - 0.3 * y / (1.0 + y)));
  }
  return s;
}
void main() {
  float solid = uThere * (1.0 - 0.85 * uBoxTurn.w);
  float d = side(at.xz), air = uFoot.w;
  float sky = mix(0.10, 1.0, smoothstep(-0.28 - air * 0.4, 0.75 + air, d)) ;
  sky = mix(1.0, sky, solid / (1.0 + 1.6 * air));
  // a dark line where the box touches the floor
  float touch = exp(-max(d, 0.0) * 16.0) * smoothstep(0.12, 0.0, air) * solid;
  vec3 lit = vSky * sky + vL0 * (1.0 - shut(0, 0.24) * solid) + vL1 * (1.0 - shut(1, 0.27) * solid) + vL2 * (1.0 - shut(2, 0.2) * solid);
  lit *= mix(1.0, 0.35, solid * solid * smoothstep(0.03, -0.3, d) / (1.0 + 2.5 * air)); // (not while it is high in the air)
  vec3 k = min(show(uFloor * lit * (1.0 - 0.45 * touch) / PI) / max(vShown, 0.004), 1.0);
  k = uDim + (1.0 - uDim) * k;
  // fades out before the patch ends
  vec2 e = abs(at.xz - uBoxAt.xz) / 5.2;
  o = vec4(mix(k, vec3(1.0), smoothstep(0.7, 0.98, max(e.x, e.y))), 1.0);
}`;

/** One arrow of the box at this moment. */
export interface Loose {
  /** Its place: three rows of four numbers, in cells. */
  m: Float32Array;
  /** Flashes white (a hint, a touch) or red (its way is blocked). */
  white: number;
  red: number;
  /** 0 on the box, 1 in the air. */
  air: number;
  hidden: boolean;
}

/** The points and triangles of one kind of clay, packed for the chip. `wide`: numbers per point. */
interface Packed {
  v: Float32Array;
  i: Uint32Array;
  wide: number;
  parts: [number, number][];
}

interface Mesh {
  vao: WebGLVertexArrayObject;
  bufs: WebGLBuffer[];
  parts: [number, number][];
}

const cream = lin('#FFF7E8');
/** 4.0, plain look: the gold of the arrows (the colour of its mirror), and the light of the crystal. */
const GOLD: V3 = [1.0, 0.76, 0.3];
const CRYSTAL: V3 = lin('#9FE8FF');
const IVORY: V3 = lin('#EFE6D2');

/** 4.0: the crystal inside a plain ball: six sides, two points. */
const GEM_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uGemAt;      // its middle, its size
uniform vec2 uGemTurn;    // cos, sin
out vec3 vP;
out vec3 vN;
out vec3 vL;
vec3 turned(vec3 p) {
  p = vec3(p.x * 0.9689 - p.y * 0.2474, p.x * 0.2474 + p.y * 0.9689, p.z); // it leans a little
  return vec3(p.x * uGemTurn.x + p.z * uGemTurn.y, p.y, p.z * uGemTurn.x - p.x * uGemTurn.y);
}
void main() {
  vL = aPos;
  vN = turned(aNrm);
  vP = turned(aPos) * uGemAt.w + uGemAt.xyz;
  gl_Position = uView * vec4(vP, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const GEM_FRAG = `#version 300 es
precision highp float;
in vec3 vP;
in vec3 vN;
in vec3 vL;
uniform vec3 uEye;
uniform vec3 uGemColor;
uniform float uGemGlow;
${GLSL_ROOM}
out vec4 o;
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP);
  float nv = clamp(dot(n, v), 0.0, 1.0), edge = pow(1.0 - nv, 3.0);
  // every face has its own depth of blue: bright towards the lamp, deep away from it
  float face = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.5)));
  vec3 deep = uGemColor * uGemColor * vec3(0.10, 0.22, 0.5);
  vec3 c = mix(deep, uGemColor * 0.55, face * face) * (0.55 + 0.45 * uGemGlow);
  // light that lives inside: strongest at its heart, seen best straight through a face
  float heart = exp(-dot(vL, vL) * 1.6);
  c += uGemColor * heart * nv * (0.25 + 0.75 * uGemGlow);
  // 4.0.2: what a cut stone does: its far faces are seen through its near ones, as bright and dark patches that
  // wander when it turns (the reviewers: « flat », « plain » after a long level)
  vec3 rr = refract(-v, n, 0.62);
  vec3 q = rr * 2.6 + vL * 2.3;
  vec2 uv = vec2(dot(q, vec3(1.0, 0.3, 0.6)), dot(q, vec3(-0.4, 1.0, 0.5)));
  vec2 cell = floor(uv), f = fract(uv);
  float half_ = step(f.x + f.y, 1.0); // every cell is two triangles: the far faces are small flat patches
  float h = fract(sin(dot(cell + half_ * 0.37, vec2(127.1, 311.7))) * 43758.5453);
  // (their borders are a little soft, so that they do not flicker when the stone turns)
  float rim = min(min(f.x, f.y), min(abs(f.x + f.y - 1.0), min(1.0 - f.x, 1.0 - f.y)));
  float soft = smoothstep(0.0, 0.05, rim);
  float facet = smoothstep(0.6, 0.9, h) * soft, shade = smoothstep(0.4, 0.1, h) * soft;
  c = c * (1.0 - 0.38 * shade) + mix(uGemColor, vec3(1.0), 0.5) * facet * (0.2 + 0.55 * uGemGlow) * (0.35 + 0.65 * nv);
  // its faces mirror the lamps and the room: a wide sheen, and a sharp glint when a face looks at a lamp; its edges
  // catch the light and split it a little, as a prism does
  vec3 r = reflect(-v, n);
  for (int i = 0; i < 3; i++) {
    float s = max(dot(r, normalize(uLampAt[i] - vP)), 0.0);
    c += uLampL[i] * (pow(s, 40.0) * 0.012 + pow(s, 260.0) * 0.05);
  }
  vec3 prism = 0.5 + 0.5 * cos(6.2832 * (edge * 0.9 + vec3(0.0, 0.33, 0.67)));
  c += mix(uGemColor, vec3(1.0), 0.7) * edge * (0.25 + 0.5 * uGemGlow) + skyAt(r.y) * (0.1 + 0.25 * edge);
  c += prism * edge * edge * 0.16 * uGemGlow;
  o = vec4(show(c), 1.0);
}`;
/** ... and its shine in the air around it: a soft disc that always faces the player. */
const GLOW_VERT = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uGemAt;
uniform vec3 uGlowX;      // across and up, as the player sees them, as long as the shine is wide
uniform vec3 uGlowY;
out vec2 vQ;
void main() {
  int k = gl_VertexID;
  vQ = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : -1.0, k == 2 || k == 4 || k == 5 ? 1.0 : -1.0);
  gl_Position = uView * vec4(uGemAt.xyz + uGlowX * vQ.x + uGlowY * vQ.y, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const GLOW_FRAG = `#version 300 es
precision highp float;
in vec2 vQ;
uniform vec3 uGemColor;
uniform float uGemGlow;
out vec4 o;
void main() {
  float d = dot(vQ, vQ), a = exp(-d * 6.5) * 0.4 + exp(-d * 26.0) * 0.45;
  // 4.0.2: four fine rays, as a bright stone has in a photograph
  vec2 q = abs(vQ);
  a += (exp(-q.y * 46.0) * exp(-q.x * 3.4) + exp(-q.x * 46.0) * exp(-q.y * 3.4)) * 0.34;
  a *= smoothstep(1.0, 0.6, d);
  o = vec4(uGemColor * a * uGemGlow, 1.0);
}`;
/**
 * 4.0.1: the cuts of the crystal: how many sides, how wide, how high its belt, how far its two points. Every level of
 * the plain look frees another one (with another colour: journey3.ts).
 */
const GEM_CUTS: readonly (readonly [number, number, number, number])[] = [
  [6, 0.5, 0.42, 1.12], // six sides, two points (the first one, since 4.0)
  [4, 0.66, 0.04, 0.98], // eight faces: a diamond
  [5, 0.44, 0.58, 1.22], // a tall one with five sides
  [8, 0.6, 0.15, 0.86], // low and round, many faces
];
/** The crystal as points, directions and triangles (every face has its own corners: its faces are flat). */
function gemMesh(cut = 0): { v: Float32Array; n: number } {
  const [S, R, H, TIP] = GEM_CUTS[((cut % GEM_CUTS.length) + GEM_CUTS.length) % GEM_CUTS.length];
  const ring = (y: number): P3[] => Array.from({ length: S }, (_, k) => [R * Math.cos((k * 2 * Math.PI) / S), y, R * Math.sin((k * 2 * Math.PI) / S)] as P3);
  const [up, low] = [ring(H), ring(-H)];
  const tris: [P3, P3, P3][] = [];
  for (let k = 0; k < S; k++) {
    const j = (k + 1) % S;
    tris.push([[0, TIP, 0], up[j], up[k]], [up[k], up[j], low[j]], [up[k], low[j], low[k]], [[0, -TIP, 0], low[k], low[j]]);
  }
  const v = new Float32Array(tris.length * 18);
  tris.forEach(([a, b, c], i) => {
    const [e, f] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
    let n: P3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const mid = [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]];
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) n = [-n[0], -n[1], -n[2]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    [a, b, c].forEach((p, k) => v.set([p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l], i * 18 + k * 6));
  });
  return { v, n: tris.length * 3 };
}

export class BoxGL implements Guest {
  readonly parts: Loose[] = [];
  readonly mid: P3[];
  readonly out: P3[];
  /** The middle of the box in the world, and how far it is turned. */
  at: V3 = [0, 0, 0];
  yaw = 0;
  /** 4.0: how round it is: 0 = a box, 1 = an egg (egg.ts). */
  round = 0;
  /** 4.0: its shape when it is round: an egg, or a ball (egg.ts). */
  form: readonly [number, number] = EGG;
  /** 5.0: the darkest its shadow gets. */
  dim: V3 = [0, 0, 0];
  /** 5.0: what its pieces are made of (box-skin.ts). */
  private skin: (typeof SKINS)[SkinName];
  /** 4.0: plain and noble, for the players who love the puzzle itself: polished stone, arrows of gold, a crystal inside. */
  pure = false;
  /** 4.0: the crystal inside: how strongly it shines (0: none), how high it floats, how far it has turned. */
  core = { glow: 0, lift: 0, turn: 0, size: 1 };
  /** 4.0.1: the colour of the crystal of this ball (every level frees another one). */
  private gemColor: V3 = CRYSTAL;
  private gemCut = 0;
  /** (before build(): the mesh of the crystal is made there) */
  setGem(hex: string, cut = 0): void {
    this.gemColor = lin(hex);
    this.gemCut = cut;
  }
  /** Height above the floor. */
  lift = 0;
  /** 1 = the box is there; fades with its last arrows. */
  there = 1;
  floorY = -1;
  private readonly colors: V3[];
  private readonly holes: Float32Array;
  private readonly open: Float32Array;
  private readonly tw: number;
  private readonly th: number;
  private dirty = true;
  private tex: WebGLTexture | null = null;
  private slabs!: Mesh;
  private rods!: Mesh;
  private vanes!: Mesh;
  private shades!: Mesh;
  private clay!: { p: WebGLProgram; u: Uniforms };
  private tint!: { p: WebGLProgram; u: Uniforms };
  private ground!: { p: WebGLProgram; u: Uniforms };
  private gem!: { p: WebGLProgram; u: Uniforms };
  private shine!: { p: WebGLProgram; u: Uniforms };
  private gemVao!: WebGLVertexArrayObject;
  private gemN = 0;
  private eye: V3 = [0, 0, 8];
  private empty!: WebGLVertexArrayObject;
  /** The clay as the chip takes it (kept to give it again after the chip was taken away): small, no lists of numbers. */
  private readonly heaps: Packed[];
  private readonly half: P3;

  /** `cell`: size of a cell in the world; `colors`: up, right, down, left. */
  constructor(
    private readonly stage: ToyStage,
    private readonly board: BoxBoard,
    readonly cell: number,
    colors: readonly string[],
    skin: SkinName = 'clay',
  ) {
    this.skin = SKINS[skin];
    const { w, h, d } = board.shape;
    const c = boxClay(board);
    this.mid = c.mid;
    this.out = c.out;
    this.colors = board.pieces.map((p) => lin(colors[p.dir]));
    this.tw = (2 * w + 2 * d) * FINE;
    this.th = (h + d + 2) * FINE;
    this.holes = new Float32Array(this.tw * this.th);
    this.open = new Float32Array(board.map.cells.length);
    this.half = [(w / 2 - THICK / 2) * cell, (h / 2 - (board.shape.lid ? THICK / 2 : 0)) * cell, (d / 2 - THICK / 2) * cell];
    this.gaps(c.slabs);
    // packed once; the long lists of numbers they were made from are let go (several megabytes for a big box)
    this.heaps = [c.slabs, c.rods, c.vanes, c.shade].map((h) => ({ v: new Float32Array(h.v), i: new Uint32Array(h.i), wide: h.v.length / h.points, parts: h.parts }));
    for (let i = 0; i < board.pieces.length; i++) this.parts.push({ m: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), white: 0, red: 0, air: 0, hidden: false });
    this.build();
  }

  /** 5.0 (tests): the same egg made of something else. */
  wear(skin: SkinName): void {
    this.skin = SKINS[skin];
    this.clay = this.stage.add3d(vert(this.skin.n), frag(this.skin.n));
    this.stage.setLook(this.stage.look);
  }

  /** Everything the chip needs (again, after it was taken away). */
  build(): void {
    const gl = this.stage.gl;
    this.stage.boxed();
    this.clay = this.stage.add3d(vert(this.skin.n), frag(this.skin.n));
    this.tint = this.stage.add3d(vert(0), TINT_FRAG);
    this.ground = this.stage.add3d(FLOOR_VERT, FLOOR_FRAG);
    this.gem = this.stage.add3d(GEM_VERT, GEM_FRAG);
    this.shine = this.stage.add3d(GLOW_VERT, GLOW_FRAG);
    const g = gemMesh(this.gemCut);
    this.gemN = g.n;
    this.gemVao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(this.gemVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindVertexArray(null);
    [this.slabs, this.rods, this.vanes, this.shades] = this.heaps.map((h) => this.mesh(h));
    this.empty = gl.createVertexArray() as WebGLVertexArrayObject;
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.dirty = true;
  }

  private mesh(h: Packed): Mesh {
    const gl = this.stage.gl;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    const wide = h.wide; // 7 numbers, 9 for the slabs
    gl.bufferData(gl.ARRAY_BUFFER, h.v, gl.STATIC_DRAW);
    for (const [i, n, at] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, wide - 6, 24],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, wide * 4, at);
    }
    const ib = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, h.i, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, bufs: [vb, ib], parts: h.parts };
  }

  /** For every point of the slabs: how deep it lies in a gap, and which cell is on the other side. */
  private gaps(h: Heap): void {
    const map = this.board.map;
    const { w, h: high, d } = map.shape;
    const n = h.points;
    const v: number[] = new Array(n * 9);
    const sides = [0, 1, 2, 3, 4].map((f) => sideOf(map, f));
    const at = [0, w, w + d, 2 * w + d, 0];
    // (plain numbers all the way: this runs for every point of the clay, about eighty thousand times for a big box)
    const count = map.shape.lid ? 5 : 4;
    const [ex, ey, ez] = [w / 2, high / 2, d / 2];
    const edge = sides.map((S) => Math.abs(S.n[0] * ex + S.n[1] * ey + S.n[2] * ez));
    const src = h.v;
    for (let i = 0; i < n; i++) {
      const s = i * 7;
      const [p0, p1, p2, q0, q1, q2] = [src[s], src[s + 1], src[s + 2], src[s + 3], src[s + 4], src[s + 5]];
      // the side it belongs to: the one whose surface is nearest
      let f = 0;
      let deep = 9;
      for (let k = 0; k < count; k++) {
        const N = sides[k].n;
        const z = edge[k] - (p0 * N[0] + p1 * N[1] + p2 * N[2]);
        const facing = q0 * N[0] + q1 * N[1] + q2 * N[2];
        if (z - 0.02 * facing < deep) {
          deep = z - 0.02 * facing;
          f = k;
        }
      }
      const S = sides[f];
      const out = q0 * S.n[0] + q1 * S.n[1] + q2 * S.n[2];
      const along = Math.sqrt(Math.max(0, 1 - out * out));
      const [r0, r1, r2] = [p0 - S.o[0], p1 - S.o[1], p2 - S.o[2]];
      let u = S.u[0] * r0 + S.u[1] * r1 + S.u[2] * r2 + (S.u[0] * q0 + S.u[1] * q1 + S.u[2] * q2) * 0.5;
      let t = S.v[0] * r0 + S.v[1] * r1 + S.v[2] * r2 + (S.v[0] * q0 + S.v[1] * q1 + S.v[2] * q2) * 0.5;
      // over the edge of the box: the cell round the corner
      if (f < 4) {
        u = u < 0 ? u - 0.1 : u > map.wide(f) ? u + 0.1 : u;
        if (t < 0) t = map.shape.lid ? 0.3 : -9;
        if (t > high) t = high + 0.5; // the floor: dark, like a neighbour
      } else {
        u = Math.max(0.3, Math.min(w - 0.3, u));
        t = Math.max(0.3, Math.min(d - 0.3, t));
      }
      const x = at[f] + u;
      const y = f === 4 ? high + 1 + t : t;
      const wall = Math.max(0, Math.min(1, (deep - 0.005) / 0.12));
      const none = t === -9;
      for (let k = 0; k < 6; k++) v[i * 9 + k] = src[s + k];
      v[i * 9 + 6] = none ? 0 : along * wall * (out < -0.5 ? 0 : 1);
      v[i * 9 + 7] = (x * FINE) / this.tw;
      v[i * 9 + 8] = (Math.max(0.1, y) * FINE) / this.th;
    }
    // the heap takes the new list as it is (nine numbers per point now), without copying it number by number
    (h as { v: number[] }).v = v;
    Object.defineProperty(h, 'points', { value: n });
  }

  /** How far the cells of an arrow are open (0 to 1). */
  setOpen(piece: number, v: number): void {
    for (const c of this.board.pieces[piece].cells) this.open[c] = v;
    this.dirty = true;
  }

  /** Share of the box that is open. */
  get openness(): number {
    let s = 0;
    for (const v of this.open) s += v;
    return s / this.open.length;
  }

  /**
   * The picture of the holes, and softer and softer ones for light from further away. They are worked out here: side by side, so that the
   * holes of one side do not shine through another one, and with real numbers (steps of one 255th would show as squares on the clay).
   */
  private upload(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const { map } = this.board;
    const { w, d, h, lid } = map.shape;
    const at = [0, w, w + d, 2 * w + d, 0];
    const { tw, th, holes } = this;
    holes.fill(0);
    map.cells.forEach((c, i) => {
      const v = this.open[i];
      if (!v) return;
      const x0 = (at[c.f] + c.x) * FINE;
      const y0 = (c.f === 4 ? h + 1 + c.y : c.y) * FINE;
      for (let y = 0; y < FINE; y++) holes.fill(v, (y0 + y) * tw + x0, (y0 + y) * tw + x0 + FINE);
    });
    const gl = this.stage.gl;
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    const patch = [0, 1, 2, 3].map((f) => [at[f] * FINE, 0, map.wide(f) * FINE, h * FINE]);
    if (lid) patch.push([0, (h + 1) * FINE, w * FINE, d * FINE]);
    for (let level = 0; level <= LEVELS; level++) {
      const W = Math.max(1, tw >> level);
      const H = Math.max(1, th >> level);
      if (level && W === 1 && H === 1 && this.last < level) break;
      let from = holes;
      if (level) from = this.soften(patch, 2 ** (level - 1) * 1.15);
      const out = level ? new Float32Array(W * H) : holes;
      if (level)
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const sx = Math.min(tw - 1, Math.floor(((x + 0.5) * tw) / W));
            const sy = Math.min(th - 1, Math.floor(((y + 0.5) * th) / H));
            out[y * W + x] = from[sy * tw + sx];
          }
      gl.texImage2D(gl.TEXTURE_2D, level, gl.R16F, W, H, 0, gl.RED, gl.FLOAT, out);
      this.last = level;
      if (W === 1 && H === 1) break;
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, this.last);
  }
  private last = 0;

  /** Every side blurred for itself: twice a running average over `r` points to each side, across and down. */
  private soften(patch: readonly number[][], r: number): Float32Array {
    const { tw, th } = this;
    const out = this.holes.slice();
    const R = Math.max(1, Math.round(r));
    const line = new Float32Array(Math.max(tw, th));
    const run = (from: number, step: number, n: number) => {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < n; i++) line[i] = out[from + i * step];
        let sum = 0;
        const get = (i: number) => line[i < 0 ? 0 : i >= n ? n - 1 : i];
        for (let i = -R; i <= R; i++) sum += get(i);
        for (let i = 0; i < n; i++) {
          out[from + i * step] = sum / (2 * R + 1);
          sum += get(i + R + 1) - get(i - R);
        }
      }
    };
    for (const [x0, y0, w, h] of patch) {
      for (let y = 0; y < h; y++) run((y0 + y) * tw + x0, 1, w);
      for (let x = 0; x < w; x++) run(y0 * tw + x0 + x, tw, h);
    }
    return out;
  }

  light(u: Uniforms): void {
    const gl = this.stage.gl;
    const { w, h, d, lid } = this.board.shape;
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(u.uHoles, 6);
    gl.uniform4f(u.uBoxAt, this.at[0], this.at[1] + this.lift, this.at[2], this.cell);
    gl.uniform4f(u.uBoxTurn, Math.cos(this.yaw), Math.sin(this.yaw), lid ? 1 : 0, Math.max(this.openness, 1 - this.there));
    gl.uniform4f(u.uBoxGrid, w, h, d, FINE);
    gl.uniform3fv(u.uBoxHalf, this.half);
    gl.uniform4f(u.uEgg ?? null, w / 2, h / 2, d / 2, this.round);
    gl.uniform2f(u.uEggForm ?? null, this.form[0], this.form[1]);
  }

  solid(view: Float32Array, shift: readonly number[], eye: V3): void {
    const gl = this.stage.gl;
    this.upload();
    gl.disable(gl.CULL_FACE);
    const { p, u } = this.clay;
    gl.useProgram(p);
    this.light(u);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2f(u.uShift, shift[0], shift[1]);
    gl.uniform3fv(u.uEye, eye);
    gl.activeTexture(gl.TEXTURE1);
    this.stage.bindDents();
    gl.uniform1i(u.uDents, 1);
    const each = (m: Mesh, f: (i: number, q: Loose) => void) => {
      gl.bindVertexArray(m.vao);
      this.parts.forEach((q, i) => {
        if (q.hidden) return;
        f(i, q);
        gl.drawElements(gl.TRIANGLES, m.parts[i][1], gl.UNSIGNED_INT, m.parts[i][0] * 4);
      });
    };
    gl.enable(gl.CULL_FACE);
    const pure = this.pure;
    // clay with a thin varnish; or polished stone
    // 4.0.2: the stone is less of a mirror (varnish 0.5 → 0.25, and a softer one: 0.1 → 0.16) and the gaps between the
    // stones are a little darker (0.86 → 0.93): the gold arrows are what shines on a sculpture, and each stone reads as
    // one piece (a reviewer: « reflective pieces compete with the directions »)
    if (pure) gl.uniform4f(u.uClayM, 0.36, 0.045, 0.16, 0.25);
    else gl.uniform4fv(u.uClayM, this.skin.clay);
    gl.uniform1f(u.uSkin ?? null, 1);
    gl.uniform1f(u.uGap ?? null, pure ? 0.93 : 0.86);
    gl.uniform2f(u.uStuff ?? null, 0, pure ? 1 : 0);
    each(this.slabs, (i, q) => {
      gl.uniform4fv(u.uPart, q.m);
      gl.uniform3fv(u.uColor, this.colors[i]);
      gl.uniform4f(u.uNow, q.white, q.red, q.air, pure ? 0.008 : this.skin.n ? 0.012 : 0.05);
    });
    // the arrows: cream clay; or gold
    gl.uniform1f(u.uSkin ?? null, 0);
    if (pure) gl.uniform4f(u.uClayM, 0.3, 0.04, 0.2, 0);
    else gl.uniform4f(u.uClayM, 0.4, 0.04, 0.22, 0.2);
    // 4.0.1: (was 1) not a pure mirror any more: a third of the gold is its own colour, so that an arrow stays bright
    // where it mirrors the dark room, and reads at once on every stone
    gl.uniform2f(u.uStuff ?? null, pure ? 0.5 : 0, 0); // (second round: 0.66 → 0.5: brighter still on the pale stones)
    gl.uniform3fv(u.uColor, pure ? GOLD : cream);
    gl.vertexAttrib3f(2, 0, 0, 0);
    each(this.rods, (_, q) => {
      gl.uniform4fv(u.uPart, q.m);
      gl.uniform4f(u.uNow, q.white * 0.5, q.red, q.air, pure ? 0.006 : 0.03);
    });
    // 5.0: their feathers: of the same clay with a good deal of the colour of their piece; ivory on the gold ones
    if (pure) {
      gl.uniform4f(u.uClayM, 0.42, 0.04, 0.24, 0.12);
      gl.uniform2f(u.uStuff ?? null, 0, 0);
    }
    each(this.vanes, (i, q) => {
      const c = this.colors[i];
      if (pure) gl.uniform3fv(u.uColor, IVORY);
      else gl.uniform3f(u.uColor, cream[0] * 0.3 + c[0] * 0.62, cream[1] * 0.3 + c[1] * 0.62, cream[2] * 0.3 + c[2] * 0.62);
      gl.uniform4fv(u.uPart, q.m);
      gl.uniform4f(u.uNow, q.white * 0.5, q.red, q.air, pure ? 0.006 : 0.03);
    });
    if (this.core.glow > 0) this.crystal(view, shift, eye);
    // the shadows of the arrows on the slabs
    const t = this.tint;
    gl.useProgram(t.p);
    this.light(t.u);
    gl.uniformMatrix4fv(t.u.uView, false, view);
    gl.uniform2f(t.u.uShift, shift[0], shift[1]);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE);
    gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-1.5, -2);
    each(this.shades, (i, q) => {
      gl.uniform4fv(t.u.uPart, q.m);
      const c = this.colors[i];
      // (second round) plain look: a darker shadow: gold on a pale stone needs its outline
      // (4.0.2, third round) family look by day: the light is bright and flat there and the cream arrows were soft on
      // the pale pieces (a reviewer who played by day: « the arrows are the information »): their shadow on the piece
      // is darker by day (0.42 → 0.28), by night as before
      const deep = this.pure ? 0.3 : 0.42 - 0.14 * (1 - Math.min(1, Math.max(0, this.stage.night)));
      gl.uniform3f(t.u.uColor, deep + 0.3 * c[0], deep + 0.3 * c[1], deep + 0.3 * c[2]);
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  /** 4.0: the crystal and its shine. */
  private crystal(view: Float32Array, shift: readonly number[], eye: V3): void {
    const gl = this.stage.gl;
    const c = this.core;
    const at: V3 = [this.at[0], this.at[1] + this.lift + c.lift, this.at[2]];
    const set = (u: Uniforms) => {
      gl.uniformMatrix4fv(u.uView, false, view);
      gl.uniform2f(u.uShift, shift[0], shift[1]);
      gl.uniform4f(u.uGemAt, at[0], at[1], at[2], c.size);
      gl.uniform3fv(u.uGemColor, this.gemColor);
      gl.uniform1f(u.uGemGlow, c.glow);
    };
    gl.useProgram(this.gem.p);
    set(this.gem.u);
    gl.uniform3fv(this.gem.u.uEye, eye);
    gl.uniform2f(this.gem.u.uGemTurn, Math.cos(c.turn), Math.sin(c.turn));
    gl.bindVertexArray(this.gemVao);
    gl.drawArrays(gl.TRIANGLES, 0, this.gemN);
    this.eye = eye;
    gl.useProgram(this.clay.p);
  }

  /** ... its shine in the air and on the floor: added to what is there (after the room is drawn), behind whatever stands in front. */
  private glow(view: Float32Array, shift: readonly number[]): void {
    const gl = this.stage.gl;
    const c = this.core;
    const eye = this.eye;
    const at: V3 = [this.at[0], this.at[1] + this.lift + c.lift, this.at[2]];
    const set = (u: Uniforms) => {
      gl.uniformMatrix4fv(u.uView, false, view);
      gl.uniform2f(u.uShift, shift[0], shift[1]);
      gl.uniform4f(u.uGemAt, at[0], at[1], at[2], c.size);
      gl.uniform3fv(u.uGemColor, this.gemColor);
      gl.uniform1f(u.uGemGlow, c.glow);
    };
    const f = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]];
    const fl = Math.hypot(f[0], f[1], f[2]) || 1;
    let x = [-f[2] / fl, 0, f[0] / fl];
    const xl = Math.hypot(x[0], x[2]) || 1;
    x = [x[0] / xl, 0, x[2] / xl];
    const y = [(x[1] * f[2] - x[2] * f[1]) / fl, (x[2] * f[0] - x[0] * f[2]) / fl, (x[0] * f[1] - x[1] * f[0]) / fl];
    const wide = c.size * (2.4 + 0.8 * Math.min(c.glow, 2));
    gl.useProgram(this.shine.p);
    set(this.shine.u);
    gl.uniform3f(this.shine.u.uGlowX, x[0] * wide, 0, x[2] * wide);
    gl.uniform3f(this.shine.u.uGlowY, -y[0] * wide, -y[1] * wide, -y[2] * wide);
    gl.bindVertexArray(this.empty);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    // a pool of its light on the floor
    const pool = c.size * 6.5;
    gl.uniform4f(this.shine.u.uGemAt, at[0], this.floorY + 0.012, at[2], c.size);
    gl.uniform1f(this.shine.u.uGemGlow, c.glow * 0.3);
    gl.uniform3f(this.shine.u.uGlowX, pool, 0, 0);
    gl.uniform3f(this.shine.u.uGlowY, 0, 0, pool);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  shade(view: Float32Array, shift: readonly number[]): void {
    if (this.core.glow > 0 && this.lift < 3) this.glow(view, shift); // (not while it is still above the clouds)
    if (this.there <= 0.01) return;
    const gl = this.stage.gl;
    const { p, u } = this.ground;
    const { w, h, d } = this.board.shape;
    gl.useProgram(p);
    this.light(u);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2f(u.uShift, shift[0], shift[1]);
    const fat = 1 + 0.12 * this.round; // an egg is a little wider than its box
    gl.uniform4f(u.uFoot, (w / 2) * this.cell * fat, (d / 2) * this.cell * fat, h * this.cell, this.lift);
    gl.uniform1f(u.uRound ?? null, this.round);
    gl.uniform1f(u.uThere, this.there);
    gl.uniform3fv(u.uDim ?? null, this.dim);
    gl.uniform1f(u.uFloorY, this.floorY);
    gl.bindVertexArray(this.empty);
    if (this.dim[0]) {
      // 5.0: the ground of a land is not as level as a floor: the shadow comes a hand's breadth towards the eye
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(0, -7000);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 864);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  free(): void {
    const gl = this.stage.gl;
    for (const m of [this.slabs, this.rods, this.vanes, this.shades]) {
      gl.deleteVertexArray(m.vao);
      m.bufs.forEach((b) => gl.deleteBuffer(b));
    }
    gl.deleteVertexArray(this.empty);
    gl.deleteTexture(this.tex);
    const lit = this.stage.lit;
    for (const x of [this.clay, this.tint, this.ground]) {
      gl.deleteProgram(x.p);
      const i = lit.indexOf(x);
      if (i >= 0) lit.splice(i, 1);
    }
    if (this.stage.guest === this) this.stage.guest = null;
  }
}
