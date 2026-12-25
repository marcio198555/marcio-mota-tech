// Light baked into the toys (export.py): what every point sees of the lamps, of the room and of the clay around it.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC bake.c -o libbake.so -lm
#include "sdf.c"
typedef struct { int st, en, pst, pen; float c[3], b[4]; } Lump;       // ops st..en, paints pst..pen, colour (linear), a ball around it
typedef struct { int st, en; float c[3], sf; } Paint;
#define COEF 9
#define GRID 72
static const Op *O; static const Lump *L; static const Paint *Q; static const float *P; static int NL;
static float *coarse = 0; static const float g0 = -1.8f, gc = 3.6f / (GRID - 1);
// Real spherical harmonics up to degree 2 (y is up)
static inline void sh(float x, float y, float z, float *s) {
  s[0] = .282095f; s[1] = .488603f * y; s[2] = .488603f * z; s[3] = .488603f * x; s[4] = 1.092548f * x * y; s[5] = 1.092548f * y * z; s[6] = .315392f * (3 * z * z - 1); s[7] = 1.092548f * x * z; s[8] = .546274f * (x * x - y * y);
}
static inline float scene(float x, float y, float z, int *who) {
  float d = 1e9f; for (int q = 0; q < NL; q++) { const float *b = L[q].b; if (len3(x - b[0], y - b[1], z - b[2]) - b[3] >= d) continue; float e = field(O + L[q].st, L[q].en - L[q].st, P, x, y, z); if (e < d) { d = e; *who = q; } } return d;
}
// The toy to look at from now on, and a coarse map of its distances: far from the clay a ray takes one look at that.
void prepare(const Op *o, const Lump *l, int nl, const Paint *q, const float *p) {
  O = o; L = l; NL = nl; Q = q; P = p; if (!coarse) coarse = malloc(GRID * GRID * GRID * 4);
#pragma omp parallel for schedule(dynamic, 2)
  for (int k = 0; k < GRID; k++) for (int j = 0; j < GRID; j++) for (int i = 0; i < GRID; i++) { int w; coarse[i + GRID * (j + GRID * k)] = scene(g0 + i * gc, g0 + j * gc, g0 + k * gc, &w); }
}
static inline float roughly(float x, float y, float z) {
  float i = (x - g0) / gc + .5f, j = (y - g0) / gc + .5f, k = (z - g0) / gc + .5f; if (i < 0 || j < 0 || k < 0 || i >= GRID || j >= GRID || k >= GRID) return 0;
  return coarse[(int)i + GRID * ((int)j + GRID * (int)k)] - gc * .87f;
}
// Walks from a point towards d: 1 = free, 0 = clay in the way. w: how wide the ray is.
static float walk(V a, V d, float reach, float w, V *hit, int *who) {
  float vis = 1, t = .012f; int q = 0;
  for (int s = 0; s < 48 && t < reach; s++) {
    float x = a.x + d.x * t, y = a.y + d.y * t, z = a.z + d.z * t, m = roughly(x, y, z), e; if (m > .16f) { t += m; continue; }
    e = scene(x, y, z, &q); float v = .5f + .5f * e / (w * t + 1e-4f); if (v < vis) { vis = v; *who = q; hit->x = x; hit->y = y; hit->z = z; }
    if (vis <= 0) return 0; t += mx(e * .9f, .008f);
  }
  return cl(vis, 0, 1);
}
static void tint(V h, int q, float *c) {
  for (int e = 0; e < 3; e++) c[e] = L[q].c[e];
  for (int i = L[q].pst; i < L[q].pen; i++) { float a = cl(.5f - field(O + Q[i].st, Q[i].en - Q[i].st, P, h.x, h.y, h.z) / mx(Q[i].sf, 1e-3f), 0, 1); a = a * a * (3 - 2 * a); for (int e = 0; e < 3; e++) c[e] += (Q[i].c[e] - c[e]) * a; }
}
static inline void frame(V n, V *t, V *b) { if (fabsf(n.y) < .9f) { t->x = n.z; t->y = 0; t->z = -n.x; } else { t->x = 0; t->y = -n.z; t->z = n.y; } float l = 1 / len3(t->x, t->y, t->z); t->x *= l; t->y *= l; t->z *= l; b->x = n.y * t->z - n.z * t->y; b->y = n.z * t->x - n.x * t->z; b->z = n.x * t->y - n.y * t->x; }
// A point that lies in another lump (or too near) moves to the nearest free place: light then fades towards a crease instead of being cut off there.
static V outside(V p, V n) {
  V a = {p.x + n.x * .012f, p.y + n.y * .012f, p.z + n.z * .012f}; int q; const float e = .004f;
  for (int i = 0; i < 6; i++) { float d = scene(a.x, a.y, a.z, &q); if (d >= .010f) break; float x = scene(a.x + e, a.y, a.z, &q) - d, y = scene(a.x, a.y + e, a.z, &q) - d, z = scene(a.x, a.y, a.z + e, &q) - d, k = (.013f - d) / mx(len3(x, y, z), .5f * e); a.x += x * k; a.y += y * k; a.z += z * k; }
  return a;
}
// The room, per point: T[COEF] = free directions x cosine, in harmonics (first one: ambient occlusion x .282); tone[3] = colour of the clay in the way x its share.
// ground: height of the floor; open[gn x gn] over -gs..gs = how bright the floor is there, or NULL. hit, w [nv x dirs] = the point that each blocked direction meets (-1: none) and how much it blocks, or NULL.
void transfer(const V *v, const V *g, int nv, int dirs, float reach, float ground, const float *open, int gn, float gs, float *out, float *tone, int *hitp, float *hitw) {
  const float c = .05f, lo = -1.6f; const int G = 64; int *head = 0, *next = 0;
#define CELL(q) ((int)cl(((q) - lo) / c, 0, G - 1))
  if (hitp) { head = malloc(G * G * G * 4); next = malloc(nv * 4); memset(head, -1, G * G * G * 4); for (int i = 0; i < nv; i++) { int k = CELL(v[i].x) + G * (CELL(v[i].y) + G * CELL(v[i].z)); next[i] = head[k]; head[k] = i; } }
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < nv; i++) {
    V n = g[i], t, b, a = outside(v[i], n); frame(n, &t, &b); float *T = out + COEF * i, *C = tone + 3 * i, y[COEF]; memset(T, 0, COEF * 4); C[0] = C[1] = C[2] = 0; unsigned h = i * 2654435761u; float turn = (h >> 8) * 3.7450704e-7f;
    for (int d = 0; d < dirs; d++) {
      float u = (d + .5f) / dirs, r = sqrtf(u), z = sqrtf(1 - u), f = 2.3999632f * d + turn, cx = r * cosf(f), cy = r * sinf(f); V w = {t.x * cx + b.x * cy + n.x * z, t.y * cx + b.y * cy + n.y * z, t.z * cx + b.z * cy + n.z * z}, hit = a; int who = 0;
      float far = reach, s; int floor = 0; if (w.y < -1e-3f) { float q = (ground - a.y) / w.y; if (q < far) { far = mx(q, 0); floor = 1; } }
      float vis = walk(a, w, far, .06f, &hit, &who); s = vis;
      if (vis < 1) { float k[3]; tint(hit, who, k); for (int e = 0; e < 3; e++) C[e] += k[e] * (1 - vis); }
      if (hitp) { int best = -1; if (vis < .7f) { int I = CELL(hit.x), J = CELL(hit.y), K = CELL(hit.z); float near = 1e9f;
          for (int R = 1; R < 4 && best < 0; R++) for (int k = mx(K - R, 0); k <= mn(K + R, G - 1); k++) for (int j = mx(J - R, 0); j <= mn(J + R, G - 1); j++) for (int q = mx(I - R, 0); q <= mn(I + R, G - 1); q++) for (int e = head[q + G * (j + G * k)]; e >= 0; e = next[e]) {
            if (g[e].x * w.x + g[e].y * w.y + g[e].z * w.z > .1f) continue; float X = v[e].x - hit.x, Y = v[e].y - hit.y, Z = v[e].z - hit.z, D = X * X + Y * Y + Z * Z; if (D < near) { near = D; best = e; } } }
        hitp[i * dirs + d] = best; hitw[i * dirs + d] = 1 - vis; }
      if (floor && open) { float gx = (a.x + w.x * far + gs) / (2 * gs) * (gn - 1), gz = (a.z + w.z * far + gs) / (2 * gs) * (gn - 1); if (gx >= 0 && gz >= 0 && gx < gn - 1 && gz < gn - 1) { int I = gx, J = gz; float p = gx - I, q = gz - J; s *= (open[J * gn + I] * (1 - p) + open[J * gn + I + 1] * p) * (1 - q) + (open[J * gn + gn + I] * (1 - p) + open[J * gn + gn + I + 1] * p) * q; } }
      sh(w.x, w.y, w.z, y); for (int e = 0; e < COEF; e++) T[e] += y[e] * s;
    }
    for (int e = 0; e < COEF; e++) T[e] /= dirs; for (int e = 0; e < 3; e++) C[e] /= dirs;
  }
  free(head); free(next);
}
// Average of E (k numbers per point) over what the blocked directions of every point meet.
void gather(int nv, int dirs, const int *hitp, const float *hitw, const float *E, int k, float *out) {
#pragma omp parallel for schedule(static, 256)
  for (int i = 0; i < nv; i++) { float *H = out + k * i, sum = 1e-6f; memset(H, 0, k * 4); for (int d = 0; d < dirs; d++) { int e = hitp[i * dirs + d]; if (e < 0) continue; float w = hitw[i * dirs + d]; sum += w; for (int j = 0; j < k; j++) H[j] += w * E[e * k + j]; } for (int j = 0; j < k; j++) H[j] /= sum; }
}
// One look with the whole width of a lamp (w = half its size / distance): 1 = all of it is free, 0 = all of it hidden, else -1.
static float wide(V a, V d, float w) {
  float t = .012f; int q; for (int s = 0; s < 60 && t < 3.2f; s++) { float x = a.x + d.x * t, y = a.y + d.y * t, z = a.z + d.z * t, m = roughly(x, y, z), e = m > .16f ? m : scene(x, y, z, &q); if (e < -w * t) return 0; if (m > .16f ? m < w * t : e < w * t) { if (m > .16f) e = scene(x, y, z, &q); if (e < w * t) { for (; s < 60 && t < 3.2f; s++) { x = a.x + d.x * t; y = a.y + d.y * t; z = a.z + d.z * t; e = scene(x, y, z, &q); if (e < -w * t) return 0; t += mx(fabsf(e) * .8f, .02f); } return -1; } } t += mx((e - w * t) * .7f, .012f); }
  return 1;
}
// Share of a square lamp that reaches every point, for n places of the lamp (the toy turns, the lamp stays). q = middles, e1, e2 = half sides; out[nv x n].
void turns(const V *v, const V *g, int nv, const float *q, const float *e1, const float *e2, int n, int side, float *out) {
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < nv; i++) { V m = g[i], a = outside(v[i], m), hit; int who; float *S = out + n * i;
    for (int k = 0; k < n; k++) { const float *c = q + 3 * k, *x = e1 + 3 * k, *y = e2 + 3 * k; V d = {c[0] - a.x, c[1] - a.y, c[2] - a.z}; float r = 1 / len3(d.x, d.y, d.z); if ((d.x * m.x + d.y * m.y + d.z * m.z) * r < -.55f) { S[k] = -1; continue; } float A = 0, B = 0, u0 = (d.x * m.x + d.y * m.y + d.z * m.z) * r, hw = sqrtf(x[0] * x[0] + x[1] * x[1] + x[2] * x[2] + y[0] * y[0] + y[1] * y[1] + y[2] * y[2]) * r;
      if (u0 > hw + .06f) { V c0 = {d.x * r, d.y * r, d.z * r}; float all = wide(a, c0, hw); if (all >= 0) { S[k] = all; continue; } }
      for (int j = 0; j < side * side; j++) { float s = (j % side + .5f) / side * 2 - 1, t = (j / side + .5f) / side * 2 - 1; V w = {c[0] + x[0] * s + y[0] * t - a.x, c[1] + x[1] * s + y[1] * t - a.y, c[2] + x[2] * s + y[2] * t - a.z}; r = 1 / len3(w.x, w.y, w.z); w.x *= r; w.y *= r; w.z *= r; float u = m.x * w.x + m.y * w.y + m.z * w.z, b = mx(u, 0) + .02f;
        if (u < .06f) { w.x += m.x * (.06f - u); w.y += m.y * (.06f - u); w.z += m.z * (.06f - u); r = 1 / len3(w.x, w.y, w.z); w.x *= r; w.y *= r; w.z *= r; }   // a lamp behind the point: look along the horizon instead
        B += b; A += b * walk(a, w, 3.2f, .02f, &hit, &who); }
      S[k] = A / B; }
    for (int s = 1; s < n; s++) for (int k = 0; k < n; k++) if (S[k] < 0 && S[k] > -1.5f) { float p = S[(k + s) % n], u = S[(k + n - s) % n]; if (p >= 0 && u >= 0) S[k] = -2 - (p + u) / 2; else if (p >= 0) S[k] = -2 - p; else if (u >= 0) S[k] = -2 - u; }
    for (int k = 0; k < n; k++) if (S[k] <= -2) S[k] = -2 - S[k]; else if (S[k] < 0) S[k] = 1; }
}
// How far the clay goes on behind every point (up to .3): thin parts let light through.
void thick(const V *v, const V *n, int nv, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < nv; i++) { float d = 0; int w; for (int s = 1; s <= 12; s++) { float q = .025f * s; if (scene(v[i].x - n[i].x * q, v[i].y - n[i].y * q, v[i].z - n[i].z * q, &w) > 0) break; d = q; } out[i] = d; }
}
// How deep every point lies in the other lumps: in[0] = those of its own bone, in[1] = of other bones (negative = inside).
// in[2] = distance to the nearest lump that rises from the surface here (a lump that lies flat on it does not count): the line of the thin shadow.
void depth(const Op *o, const Lump *l, const int *bone, int nl, const float *p, const V *v, const V *n, const int *lump, int nv, float *in) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < nv; i++) { float *I = in + 3 * i; I[0] = I[1] = I[2] = 9;
    for (int q = 0; q < nl; q++) { if (q == lump[i] || bone[q] < 0) continue; const Op *a = o + l[q].st; int m = l[q].en - l[q].st; float d = field(a, m, p, v[i].x, v[i].y, v[i].z); int k = bone[q] != bone[lump[i]]; if (d < I[k]) I[k] = d;
      if (d < .12f && d < I[2]) { float g[3]; grad(a, m, p, 0, 1, v[i].x, v[i].y, v[i].z, g); float c = (g[0] * n[i].x + g[1] * n[i].y + g[2] * n[i].z) / (len3(g[0], g[1], g[2]) + 1e-6f), e = d + .12f * cl((c - .62f) / .3f, 0, 1); if (e < I[2]) I[2] = e; } } }
}
