// Light that bounces about in a room (garage.py): every point asks the lamps, the sun and what stands around it. Uses the tree of rays.c.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC glow.c -o libglow.so -lm
#include "rays.c"
#include <stdint.h>
static float *AL = 0, *EM = 0, *CDF = 0; static int *LT = 0, NL = 0; static float SUMP = 0;
static float SKY[4][3], SUND[3], SUNC[3], SUNR = .03f;                      // sky: ground, horizon, higher, above; sun: way to it, its light, how soft
typedef struct { uint64_t s; } Rnd;
static inline float rnd(Rnd *r) { r->s = r->s * 6364136223846793005ULL + 1442695040888963407ULL; uint32_t x = (uint32_t)(((r->s >> 18) ^ r->s) >> 27), q = (uint32_t)(r->s >> 59); x = (x >> q) | (x << ((-q) & 31)); return (x >> 8) * (1.f / 16777216.f); }
static int *WHERE = 0;                                                     // triangle -> its place in Q
// albedo per point, own light per triangle (after rays_build with the same triangles)
void glow_set(const float *V, const float *alb, int nv, const float *emit, const float *sky, const float *sund, const float *sunc, float sunr) {
  free(AL); free(EM); free(CDF); free(LT); free(WHERE); AL = malloc(12 * nv); memcpy(AL, alb, 12 * nv); EM = malloc(12 * NT); memcpy(EM, emit, 12 * NT); CDF = malloc(4 * (NT + 1)); LT = malloc(4 * (NT + 1)); WHERE = malloc(4 * NT); NL = 0; SUMP = 0; memcpy(SKY, sky, 48); memcpy(SUND, sund, 12); memcpy(SUNC, sunc, 12); SUNR = sunr;
  for (int i = 0; i < NT; i++) WHERE[Q[i].id] = i;
  for (int i = 0; i < NT; i++) { float l = emit[3 * i] + emit[3 * i + 1] + emit[3 * i + 2]; if (l <= 0) continue; const float *a = V + 3 * TV[3 * i], *b = V + 3 * TV[3 * i + 1], *c = V + 3 * TV[3 * i + 2]; float e[3], f[3]; for (int k = 0; k < 3; k++) e[k] = b[k] - a[k], f[k] = c[k] - a[k]; float x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0]; SUMP += l * .5f * sqrtf(x * x + y * y + z * z); LT[NL] = i; CDF[NL++] = SUMP; }
}
static void skyat(const float *d, float *c) { float y = d[1]; const float *a, *b; float t; if (y < 0) { a = SKY[1]; b = SKY[0]; t = mn(-y * 6.f, 1); } else if (y < .35f) { a = SKY[1]; b = SKY[2]; t = y / .35f; } else { a = SKY[2]; b = SKY[3]; t = (y - .35f) / .65f; } for (int k = 0; k < 3; k++) c[k] = a[k] + (b[k] - a[k]) * t; }
static inline void frame(const float *n, float *x, float *y) { float s = n[2] >= 0 ? 1.f : -1.f, a = -1.f / (s + n[2]), b = n[0] * n[1] * a; x[0] = 1 + s * n[0] * n[0] * a; x[1] = s * b; x[2] = -s * n[0]; y[0] = b; y[1] = s + n[1] * n[1] * a; y[2] = -n[1]; }
static inline void hitat(int h, float u, float v, float *alb, float *nrm) { const int *T = TV + 3 * h; float w = 1 - u - v; for (int k = 0; k < 3; k++) alb[k] = w * AL[3 * T[0] + k] + u * AL[3 * T[1] + k] + v * AL[3 * T[2] + k]; const Tri *q = Q + WHERE[h]; const float *e = q->e, *f = q->f; float x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0], l = 1.f / sqrtf(x * x + y * y + z * z + 1e-30f); nrm[0] = x * l; nrm[1] = y * l; nrm[2] = z * l; }
// Light on a white matt surface at o (n = where it looks): mean of `spp` ways with up to `bounce` bounces.
static void ways(const float *o0, const float *n0, int spp, int bounce, float eps, Rnd *R, float *out) {
  float S[3] = {0, 0, 0};
  for (int s = 0; s < spp; s++) {
    float T[3] = {1, 1, 1}, o[3], n[3], L[3] = {0, 0, 0}; for (int k = 0; k < 3; k++) n[k] = n0[k], o[k] = o0[k] + n[k] * eps;
    for (int b = 0;; b++) {
      float u, v, t;
      if (NL) {                                                             // one lamp
        float x = rnd(R) * SUMP; int lo = 0, hi = NL - 1; while (lo < hi) { int m = (lo + hi) >> 1; if (CDF[m] < x) lo = m + 1; else hi = m; } int id = LT[lo]; const Tri *q = Q + WHERE[id]; float r1 = sqrtf(rnd(R)), r2 = rnd(R), a = r1 * (1 - r2), c = r1 * r2, d[3], q2 = 0; for (int k = 0; k < 3; k++) d[k] = q->p[k] + a * q->e[k] + c * q->f[k] - o[k], q2 += d[k] * d[k];
        float l = sqrtf(q2) + 1e-9f; for (int k = 0; k < 3; k++) d[k] /= l; float co = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
        if (co > 0) { const float *e = q->e, *f = q->f; float X = e[1] * f[2] - e[2] * f[1], Y = e[2] * f[0] - e[0] * f[2], Z = e[0] * f[1] - e[1] * f[0], A = sqrtf(X * X + Y * Y + Z * Z), cl = fabsf(X * d[0] + Y * d[1] + Z * d[2]) / (A + 1e-20f); const float *E = EM + 3 * id; float w = co * cl / (q2 + 4e-4f) * SUMP / ((E[0] + E[1] + E[2]) * 3.14159265f); if (shoot(o, d, 0, l - 2 * eps, 1, &u, &v, &t) < 0) for (int k = 0; k < 3; k++) L[k] += T[k] * E[k] * w; }
      }
      if (SUNC[0] > 0) { float x[3], y[3], a = 6.2831853f * rnd(R), r = SUNR * sqrtf(rnd(R)), d[3]; frame(SUND, x, y); for (int k = 0; k < 3; k++) d[k] = SUND[k] + r * (cosf(a) * x[k] + sinf(a) * y[k]); float co = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (co > 0 && shoot(o, d, 0, 1e9f, 1, &u, &v, &t) < 0) for (int k = 0; k < 3; k++) L[k] += T[k] * SUNC[k] * co / 3.14159265f; }
      float x[3], y[3], a = 6.2831853f * rnd(R), r = rnd(R), q = sqrtf(r), z = sqrtf(1 - r), d[3]; frame(n, x, y); for (int k = 0; k < 3; k++) d[k] = q * (cosf(a) * x[k] + sinf(a) * y[k]) + z * n[k];
      int h = shoot(o, d, 0, 1e9f, 0, &u, &v, &t); if (h < 0) { float c[3]; skyat(d, c); for (int k = 0; k < 3; k++) L[k] += T[k] * c[k]; break; }
      if (b >= bounce) break;
      float al[3], m[3]; hitat(h, u, v, al, m); if (m[0] * d[0] + m[1] * d[1] + m[2] * d[2] > 0) for (int k = 0; k < 3; k++) m[k] = -m[k]; for (int k = 0; k < 3; k++) T[k] *= al[k], o[k] += d[k] * t + m[k] * eps, n[k] = m[k];
      if (b > 1) { float p = mx(T[0], mx(T[1], T[2])); if (p < .7f) { if (rnd(R) > p) break; for (int k = 0; k < 3; k++) T[k] /= p; } }
    }
    for (int k = 0; k < 3; k++) S[k] += mn(L[k], 160.f);
  }
  for (int k = 0; k < 3; k++) out[k] = S[k] / spp;
}
void glow_bake(const float *O, const float *N, int n, int spp, int bounce, float eps, int seed, float *out) {
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < n; i++) { Rnd r = {(uint64_t)(i + 1) * 0x9E3779B97F4A7C15ULL + (uint64_t)seed * 7919ULL}; rnd(&r); rnd(&r); ways(O + 3 * i, N + 3 * i, spp, bounce, eps, &r, out + 3 * i); }
}
// What one sees along the ways D from O: own light + colour x light (per point, baked before); out: r, g, b, distance
void glow_see(const float *O, const float *D, int n, const float *light, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) {
    float u, v, t = 1e9f, *q = out + 4 * i; const float *o = O + 3 * i, *d = D + 3 * i; int h = shoot(o, d, 1e-4f, 1e9f, 0, &u, &v, &t); q[3] = t; if (h < 0) { skyat(d, q); q[3] = 1e3f; continue; }
    const int *T = TV + 3 * h; float w = 1 - u - v; for (int k = 0; k < 3; k++) q[k] = EM[3 * h + k] + (w * AL[3 * T[0] + k] + u * AL[3 * T[1] + k] + v * AL[3 * T[2] + k]) * (w * light[3 * T[0] + k] + u * light[3 * T[1] + k] + v * light[3 * T[2] + k]);
  }
}
// How open a point of a car is: out[0] share of the sky (cosine), [1] share of the ground (triangles from `ground` on), [2..4] mean way out
void glow_open(const float *O, const float *N, int n, const float *D, int nd, float eps, int ground, float *out) {
#pragma omp parallel for schedule(dynamic, 128)
  for (int i = 0; i < n; i++) {
    const float *p = O + 3 * i, *m = N + 3 * i; float *q = out + 5 * i, all = 0, o[3] = {p[0] + m[0] * eps, p[1] + m[1] * eps, p[2] + m[2] * eps}; for (int k = 0; k < 5; k++) q[k] = 0;
    for (int j = 0; j < nd; j++) { const float *d = D + 3 * j; float c = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], u, v, t; if (c < .02f) continue; all += c; int h = shoot(o, d, eps * .5f, 1e9f, 0, &u, &v, &t); if (h >= 0 && h < ground) continue; if (h < 0) q[0] += c; else q[1] += c * mn(1.f, .25f + t * .5f); for (int k = 0; k < 3; k++) q[2 + k] += d[k] * c; }
    q[0] /= mx(all, 1e-6f); q[1] /= mx(all, 1e-6f);
  }
}
