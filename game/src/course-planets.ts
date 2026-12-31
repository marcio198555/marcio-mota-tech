// 5.0: planets in the sky of a circuit. Nothing is modelled: every pixel asks where its ray meets the ball and its ring, and works
// out bands, craters, seas and clouds there. So they stay sharp however near the road comes.

/** One planet as the file of a circuit tells it. */
export interface Planet {
  at: [number, number, number];
  r: number;
  /** 0: gas in bands, 1: rock with craters, 2: seas, land and clouds, 3: ice with cracks. */
  kind: number;
  /** Ring: from, to (in radii). */
  ring?: [number, number];
  axis: [number, number, number];
  /** Turns per minute. */
  spin: number;
  /** Two or three colours of the ground, the last one of the air. */
  c: [string, string, string, string];
}

export const PLANET_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform vec4 uBody;       // middle, radius
uniform float uWide;      // half the picture, in radii
out highp vec3 vP;
void main() {
  vec3 w = uBody.xyz - uEye, z = normalize(w), x = normalize(cross(z, vec3(0.0, 1.0, 0.01))), y = cross(x, z);
  float d = length(w), R = uBody.w * uWide, k = R * d / sqrt(max(d * d - R * R, R * R * 0.01));   // (all of the ring, also where it comes near)
  vP = uBody.xyz + (x * aPos.x + y * aPos.y) * k;
  gl_Position = uView * vec4(vP, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;

export const planetFrag = (tone: string): string => `#version 300 es
precision highp float;
in highp vec3 vP;
uniform vec3 uEye;
uniform vec4 uBody;
uniform vec4 uKind;       // kind, ring from and to, how far it has turned
uniform vec3 uAxis;
uniform vec3 uSunTo;
uniform vec3 uC[4];
uniform sampler2D uGrain;
uniform float uTime;
out vec4 o;
${tone}
float tri(vec3 p, float k) {
  vec3 w = abs(normalize(p));
  w = w * w;
  w /= w.x + w.y + w.z;
  return w.x * texture(uGrain, p.yz * k).w + w.y * texture(uGrain, p.zx * k + 0.31).w + w.z * texture(uGrain, p.xy * k + 0.67).w;
}
float rnd(vec3 i) { return fract(sin(dot(i, vec3(12.989, 78.233, 37.719))) * 43758.5453); }
/** Craters: a floor, a rim, light from one side. x: how deep, y: how much of the rim. */
vec3 craters(vec3 n, float k) {
  vec3 g = n * k, id = floor(g), best = vec3(0.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = id + vec3(float(x), float(y), float(z));
    float h = rnd(c);
    if (h < 0.45) continue;
    vec3 q = c + 0.5 + 0.6 * (vec3(rnd(c + 7.1), rnd(c + 3.7), rnd(c + 9.3)) - 0.5) - g;
    float r = 0.22 + 0.30 * fract(h * 57.0), d = length(q) / r;
    if (d < 1.35) best += vec3(smoothstep(0.95, 0.70, d), smoothstep(0.18, 0.0, abs(d - 0.98)), 0.0) * (1.0 - best.x);
  }
  return best;
}
void main() {
  highp vec3 D = normalize(vP - uEye), O = uEye - uBody.xyz;
  float r = uBody.w, b = dot(O, D), c0 = dot(O, O) - r * r, h = b * b - c0, near = 1e9;
  vec3 A = normalize(uAxis), X = normalize(cross(A, vec3(0.3, 0.1, 1.0))), Z = cross(X, A);
  vec4 col = vec4(0.0);
  float px = max(fwidth(h), 1e-4);
  // the air around it
  float off = (sqrt(max(dot(O, O) - b * b, 0.0)) - r) / r;
  vec3 side = normalize(O + D * -b);
  if (off > -0.04) {
    float a = exp(-max(off, 0.0) * 16.0) * smoothstep(-0.35, 0.75, dot(side, uSunTo)) * 0.75 * smoothstep(0.33, 0.12, off);
    col = vec4(uC[3] * a * 1.5, a * 0.35);
  }
  if (h > 0.0) {
    near = -b - sqrt(h);
    vec3 n = (O + D * near) / r;
    float lat = dot(n, A), turn = uKind.w, cs = cos(turn), sn = sin(turn), x = dot(n, X), z = dot(n, Z);
    vec3 m = vec3(x * cs - z * sn, lat, x * sn + z * cs);   // a point of the ground
    float sun = dot(n, uSunTo), day = smoothstep(-0.10, 0.45, sun), gloss = 0.0;
    vec3 g, lamp = vec3(0.0);
    if (uKind.x < 0.5) {
      // bands that stream past each other and curl where they touch
      float w = tri(m * vec3(1.0, 2.2, 1.0), 0.42) - 0.5, w2 = tri(m * vec3(1.0, 3.6, 1.0) + w * 0.5, 1.7) - 0.5, w3 = tri(m * vec3(1.0, 5.0, 1.0) + w2 * 0.35, 5.3) - 0.5;
      float y = lat + (w * 0.13 + w2 * 0.055 + w3 * 0.018) * (1.0 - lat * lat);
      float k = texture(uGrain, vec2(y * 0.93, 0.13)).w, k2 = texture(uGrain, vec2(y * 2.9 + 0.3, 0.57)).w, k3 = 0.5 + 0.5 * sin(y * 61.0 + w2 * 9.0);
      g = mix(uC[0], uC[1], smoothstep(0.36, 0.60, k + 0.10 * w2));
      g = mix(g, uC[2], 0.70 * smoothstep(0.52, 0.72, k2 + 0.16 * w3) + 0.35 * smoothstep(0.6, 0.95, abs(lat)));
      g = mix(g, uC[0] * 0.62, 0.55 * smoothstep(0.44, 0.30, k2 - 0.12 * w2));
      g *= 0.90 + 0.16 * k3 + 0.5 * w3;
      vec2 e = vec2(atan(m.z, m.x) - 0.6, (lat + 0.30) * 2.6);   // the storm
      e.y += 0.06 * sin(e.x * 9.0);
      float st = length(e * vec2(1.0, 1.35));
      g = mix(g, uC[2] * 1.15, smoothstep(0.36, 0.26, st));
      g = mix(g, uC[1] * 0.7, smoothstep(0.05, 0.0, abs(st - 0.24)) * 0.7);
    } else if (uKind.x < 1.5) {
      float f = 0.6 * tri(m, 0.55) + 0.4 * tri(m, 2.1);
      vec3 q = craters(m, 3.1), q2 = craters(m + 5.0, 8.3);
      g = mix(uC[0], uC[1], smoothstep(0.30, 0.72, f));
      g = mix(g, uC[2], 0.55 * q.x + 0.35 * q2.x);
      g *= 1.0 + 0.34 * q.y + 0.2 * q2.y;
    } else if (uKind.x < 2.5) {
      float f = 0.58 * tri(m, 0.17) + 0.27 * tri(m, 0.52) + 0.15 * tri(m, 1.7), land = smoothstep(0.500, 0.512, f), ice = smoothstep(0.80, 0.86, abs(lat) + (f - 0.5) * 0.5);
      g = mix(uC[0] * (0.75 + 1.2 * smoothstep(0.38, 0.50, f)), mix(uC[1], uC[2], smoothstep(0.53, 0.66, f)), land);
      g = mix(g, vec3(0.90, 0.95, 1.0), ice);
      gloss = (1.0 - land) * (1.0 - ice);
      vec3 mc = vec3(x * cos(turn * 1.3) - z * sin(turn * 1.3), lat * 1.7, x * sin(turn * 1.3) + z * cos(turn * 1.3));
      float cl = smoothstep(0.50, 0.70, 0.60 * tri(mc, 0.40) + 0.40 * tri(mc, 1.5));
      g = mix(g, vec3(0.97), cl * 0.92);
      gloss *= 1.0 - cl;
      lamp = vec3(1.0, 0.72, 0.30) * land * (1.0 - cl) * smoothstep(0.62, 0.72, tri(m, 9.0)) * smoothstep(0.05, -0.12, sun) * 1.3;   // towns by night
    } else {
      float f = tri(m, 0.7), k = smoothstep(0.035, 0.0, abs(tri(m, 0.9) - 0.5)) + 0.7 * smoothstep(0.03, 0.0, abs(tri(m + 3.0, 1.9) - 0.48));
      g = mix(uC[0], uC[1], f);
      g = mix(g, uC[2], clamp(k, 0.0, 1.0) * 0.8);
      gloss = 0.5;
    }
    // the shadow of the ring
    if (uKind.y > 0.0) {
      vec3 P = n;
      float t = -dot(P, A) / dot(uSunTo, A);
      float q = length(P + uSunTo * t);
      if (t > 0.0) day *= 1.0 - 0.62 * smoothstep(uKind.y, uKind.y + 0.05, q) * smoothstep(uKind.z, uKind.z - 0.05, q);
    }
    float rim = pow(1.0 - max(dot(n, -D), 0.0), 3.0);
    vec3 v = g * (day * vec3(1.35, 1.28, 1.18) + vec3(0.045, 0.040, 0.085)) + lamp;
    v += vec3(1.4, 1.3, 1.1) * gloss * day * pow(max(dot(reflect(D, n), uSunTo), 0.0), 60.0);
    v = mix(v, uC[3] * (0.25 + 1.25 * day), rim * 0.75);
    float a = smoothstep(0.0, px * 1.5, h);
    col = mix(col, vec4(v, 1.0), a);
  }
  if (uKind.y > 0.0) {
    float t = -dot(O, A) / dot(D, A);
    vec3 q = (O + D * t) / r;
    float R = length(q);
    if (t > 0.0 && R > uKind.y && R < uKind.z && (h <= 0.0 || t < near)) {
      float k = (R - uKind.y) / (uKind.z - uKind.y), fine = smoothstep(0.05, 0.008, fwidth(R)), l = texture(uGrain, vec2(R * 0.85, 0.37)).w * 0.52 + texture(uGrain, vec2(R * 3.1, 0.71)).w * 0.34 + mix(0.5, texture(uGrain, vec2(R * 13.0, 0.19)).w, fine) * 0.26 - 0.06;
      float a = smoothstep(0.0, 0.05, k) * smoothstep(1.0, 0.92, k) * (0.25 + 0.95 * smoothstep(0.34, 0.66, l)) * (1.0 - 0.85 * smoothstep(0.03, 0.0, abs(k - 0.62)));
      // the shadow of the planet on it
      float s = dot(q, uSunTo), w2 = dot(q, q) - s * s, dark = s < 0.0 ? smoothstep(1.03, 0.97, w2) : 0.0;
      vec3 v = mix(uC[1], uC[2], l) * (1.15 - 1.0 * dark);
      a = clamp(a * 0.85, 0.0, 1.0);
      col = vec4(v * a, a) + col * (1.0 - a);
    }
  }
  if (col.a < 0.004 && max(col.r, max(col.g, col.b)) < 0.004) discard;
  float a = max(col.a, 1e-3);
  o = vec4(tone(col.rgb / max(a, 0.35)) * max(a, 0.0) * step(0.35, a) + col.rgb * (1.0 - step(0.35, a)), clamp(col.a, 0.0, 1.0));
}`;
