// Clouds of gas and dust between the stars (nebula.py): young stars have blown caves into them, light their walls from inside, and throw
// long shadows behind pillars of dust.   gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC nebula.c -o libnebula.so -lm
#include <math.h>
#include <stdlib.h>
static unsigned char P[512];
static inline float mnf(float a, float b) { return a < b ? a : b; }
static inline float mxf(float a, float b) { return a > b ? a : b; }
static inline float sm(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
void nebula_seed(int s) { unsigned r = 7919u * s + 1; for (int i = 0; i < 256; i++) P[i] = i; for (int i = 255; i > 0; i--) { r = r * 1103515245u + 12345u; int j = (r >> 16) % (i + 1); unsigned char t = P[i]; P[i] = P[j]; P[j] = t; } for (int i = 0; i < 256; i++) P[256 + i] = P[i]; }
static inline float val(int x, int y, int z) { return P[(P[(P[x & 255] + y) & 255] + z) & 255] / 255.f; }
static float noise3(float x, float y, float z) {
  int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); float a = x - i, b = y - j, c = z - k; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); c = c * c * c * (c * (c * 6 - 15) + 10);
#define L(p, q, t) ((p) + ((q) - (p)) * (t))
  return L(L(L(val(i, j, k), val(i + 1, j, k), a), L(val(i, j + 1, k), val(i + 1, j + 1, k), a), b), L(L(val(i, j, k + 1), val(i + 1, j, k + 1), a), L(val(i, j + 1, k + 1), val(i + 1, j + 1, k + 1), a), b), c);
}
// (every layer turned a little, or the lattice shows)
static float fbm(float x, float y, float z, int n) { float s = 0, a = .5f; for (int i = 0; i < n; i++) { s += a * noise3(x, y, z); float X = .80f * x + .60f * y, Y = -.60f * x + .80f * y, Z = z; x = X * 2.03f + 1.7f; float q = .86f * Y + .51f * Z; z = (-.51f * Y + .86f * Z) * 2.03f + 4.1f; y = q * 2.03f + 9.2f; a *= .5f; } return s / (1 - a * 2); }
#define MAXS 10
static int NS; static float C[MAXS][3], POW[MAXS], CAVE[MAXS];
#define NT 80
#define NP 160
#define NR 64
#define RMAX 4.2f
static float *T3[MAXS];
static float puffs(float x, float y, float z, int n) { float s = 0, a = .5f, w = 0; for (int i = 0; i < n; i++) { s += a * fabsf(2 * noise3(x, y, z) - 1); w += a; float X = .80f * x + .60f * y, Y = -.60f * x + .80f * y, Z = z; x = X * 2.07f + 1.7f; float q = .86f * Y + .51f * Z; z = (-.51f * Y + .86f * Z) * 2.07f + 4.1f; y = q * 2.07f + 9.2f; a *= .52f; } return s / w; }
// gas that glows, dust that swallows light: heaps like clouds, with caves round the stars and pillars that point to them
static void den(const float *p, int fine, float *gas, float *dust) {
  float x = p[0], y = p[1], z = p[2];
  float w0 = fbm(x * .9f + 3, y * .9f, z * .9f, 2) - .5f, w1 = fbm(x * .9f, y * .9f + 17, z * .9f, 2) - .5f, w2 = fbm(x * .9f, y * .9f, z * .9f + 31, 2) - .5f; x += 1.1f * w0; y += 1.1f * w1; z += 1.1f * w2;
  float hole = 0, pil = 0, core = 0, body = 0, open_ = 0;
  for (int q = 0; q < NS; q++) {
    float a = p[0] - C[q][0], b = p[1] - C[q][1], c = p[2] - C[q][2], r = sqrtf(a * a + b * b + c * c) + 1e-4f, k = r / CAVE[q], R = sqrtf(C[q][0] * C[q][0] + C[q][1] * C[q][1] + C[q][2] * C[q][2]);
    float s = (p[0] * C[q][0] + p[1] * C[q][1] + p[2] * C[q][2]) / R, side = sqrtf(mxf(0, p[0] * p[0] + p[1] * p[1] + p[2] * p[2] - s * s)) / (CAVE[q] * mxf(s, .1f) / R), back = (s - R) / CAVE[q];
    if (s > 0) open_ = mxf(open_, sm(2.5f, 1.1f, side + .8f * w0) * sm(.0f, -.6f, back));       // nothing hides them from us
    if (k > 3.6f) continue;
    hole = mxf(hole, sm(1.25f, .55f, k + .9f * (w0 + w1))); core += sm(1.7f, .2f, k); body = mxf(body, sm(3.2f, 1.2f, k) * sm(-.7f, .5f, back + 1.2f * w1));
    float some = sm(.40f, .58f, noise3(a / r * 1.9f + 5 * q, b / r * 1.9f + 9, c / r * 1.9f)) * sm(.45f, -.25f, b / r), u = noise3(a / r * 4.2f + .45f * k + q * 7 + .8f * w1, b / r * 4.2f + .8f * w2, c / r * 4.2f + .8f * w0) + .3f * (w1 - w2);
    pil = mxf(pil, some * sm(.44f, .80f, u) * sm(.42f + 1.0f * (.80f - u), .80f + 1.0f * (.80f - u), k) * sm(3.0f, 1.6f, k) * sm(-1.3f, -.8f, back));
  }
  float m = fbm(x * .95f + 40, y * .95f + 11, z * .95f, 3) - .660f + .17f * body - .34f * hole - .5f * open_ + .52f * pil; *dust = 0;
  if (m > -.20f) { float q = m + .30f * (.36f - puffs(x * 2.6f, y * 2.6f + 5, z * 2.6f, fine ? 6 : 3)); *dust = sm(-.004f, fine ? .050f : .07f, q); }
  float f = fbm(x * 1.35f, y * 1.35f, z * 1.35f, fine ? 6 : 3), rid = 1 - fabsf(2 * fbm(x * 1.9f, y * 1.9f + 50, z * 1.9f, fine ? 6 : 3) - 1);
  *gas = (.80f * sm(.45f, .78f, f + .10f * (rid - .75f)) * (.25f + 1.1f * sm(.62f, .99f, rid) * rid * rid) + .20f * mnf(core, 1.f)) * (1 - *dust);
}
static inline void dirof(int i, int j, float *d) { float t = (i + .5f) / NT * M_PI, p = (j + .5f) / NP * 2 * M_PI, s = sinf(t); d[0] = s * cosf(p); d[1] = cosf(t); d[2] = s * sinf(p); }
void nebula_stars(const float *s, int n, float thick) {    // x, y, z, power, cave
  NS = n; for (int q = 0; q < n; q++) { C[q][0] = s[5 * q]; C[q][1] = s[5 * q + 1]; C[q][2] = s[5 * q + 2]; POW[q] = s[5 * q + 3]; CAVE[q] = s[5 * q + 4]; }
  for (int q = 0; q < n; q++) {
    free(T3[q]); T3[q] = malloc(sizeof(float) * NT * NP * NR);
#pragma omp parallel for schedule(dynamic, 2)
    for (int i = 0; i < NT; i++) for (int j = 0; j < NP; j++) { float d[3]; dirof(i, j, d); float sum = 0; for (int k = 0; k < NR; k++) { float r = (k + .5f) / NR; r = r * r * RMAX; float dr = 2 * sqrtf(r / RMAX) / NR * RMAX, p[3] = {C[q][0] + d[0] * r, C[q][1] + d[1] * r, C[q][2] + d[2] * r}, g, u; den(p, 0, &g, &u); sum += (u + g * .03f) * dr * thick * .5f; T3[q][k + NR * (j + (size_t)NP * i)] = .62f * expf(-sum * .55f) + .38f * expf(-sum * .11f); sum += (u + g * .03f) * dr * thick * .5f; } }
  }
}
static float lit(int q, const float *p, float *rr) {
  float a = p[0] - C[q][0], b = p[1] - C[q][1], c = p[2] - C[q][2], r = sqrtf(a * a + b * b + c * c) + 1e-4f; *rr = r; if (r > RMAX) return 0;
  float t = acosf(b / r) / M_PI * NT - .5f, h = atan2f(c, a) / (2 * M_PI); if (h < 0) h += 1; h = h * NP - .5f; float k = sqrtf(r / RMAX) * NR - .5f;
  int i = (int)floorf(t), j = (int)floorf(h), l = (int)floorf(k); float u = t - i, v = h - j, w = k - l; int i1 = i + 1; if (i < 0) i = 0; if (i1 > NT - 1) i1 = NT - 1; int j1 = (j + 1 + NP) % NP; j = (j + NP) % NP; int l1 = l + 1; if (l < 0) l = 0; if (l1 > NR - 1) l1 = NR - 1; if (l > NR - 1) l = NR - 1;
  const float *g = T3[q];
#define G(I, J, K) g[(K) + NR * ((J) + (size_t)NP * (I))]
  return L(L(L(G(i, j, l), G(i1, j, l), u), L(G(i, j1, l), G(i1, j1, l), u), v), L(L(G(i, j, l1), G(i1, j, l1), u), L(G(i, j1, l1), G(i1, j1, l1), u), v), w);
}
// n rays (d) from the middle. glow: per star three colours (near, further, far) of the gas, and the colour of its light on dust.
void nebula_look(const float *dirs, int n, int steps, const float *glow, const float *deep, float thick, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) {
    const float *d = dirs + 3 * (size_t)i; float T[3] = {1, 1, 1}, O[3] = {0, 0, 0}, jit = val(i, i >> 8, i >> 16), far = 6.2f, near = .85f;
    for (int s = 0; s < steps; s++) {
      float t0 = (s + jit) / steps, t = near * powf(far / near, t0), dt = t * logf(far / near) / steps, p[3] = {d[0] * t, d[1] * t, d[2] * t}, g, u; den(p, 1, &g, &u);
      float fade = sm(near, near * 1.8f, t); g *= fade; u *= fade;
      float amb = g + 7.f * u * (.75f + .5f * d[1]); float em[3] = {deep[0] * amb, deep[1] * amb, deep[2] * amb};
      if (g + u > .004f) for (int q = 0; q < NS; q++) {
        float r, l = lit(q, p, &r); if (l < .002f) continue; float k = r / CAVE[q], I = POW[q] * l / (1.3f * k * k + .16f); const float *c = glow + 12 * q; float n1 = sm(1.5f, .55f, k), m = sm(3.0f, 1.2f, k);
        for (int z = 0; z < 3; z++) em[z] += I * (g * (c[6 + z] * (1 - m) + m * (c[3 + z] * (1 - n1) + c[z] * n1)) + 6.5f * u * sm(2.7f, .5f, k) * (c[9 + z] * n1 + (1 - n1) * .5f * (c[9 + z] + c[6 + z])));
      }
      float s3[3] = {.72f, .88f, 1.0f};
      for (int z = 0; z < 3; z++) { float A = (u * s3[z] + g * .03f) * thick, x = expf(-A * dt); O[z] += T[z] * em[z] * (A > 1e-4f ? (1 - x) / A : dt); T[z] *= x; }
      if (T[1] < .01f) break;
    }
    float *o = out + 4 * (size_t)i; o[0] = O[0]; o[1] = O[1]; o[2] = O[2]; o[3] = T[1];
  }
}
