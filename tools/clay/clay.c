// Soft studio light on a height field seen from above: area-light shadows, sky light with one bounce, glossy reflections.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC clay.c -o libclay.so -lm
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float key[3], keycol[3], keyrad, fill[3], fillcol[3], fillrad, top[3], horiz[3], low[3]; int nkey, nsky, nspec; float maxdist; } Light;
static inline float smp(const float *h, int W, int H, float x, float y) {
  if (x < 0) x = 0; if (y < 0) y = 0; if (x > W - 1.001f) x = W - 1.001f; if (y > H - 1.001f) y = H - 1.001f;
  int i = (int)x, j = (int)y; float fx = x - i, fy = y - j; const float *p = h + (size_t)j * W + i;
  return (p[0] * (1 - fx) + p[1] * fx) * (1 - fy) + (p[W] * (1 - fx) + p[W + 1] * fx) * fy;
}
static inline uint32_t rng(uint32_t *s) { uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static inline float rf(uint32_t *s) { return (rng(s) >> 8) * (1.f / 16777216.f); }
static inline float hash2(int x, int y) { // interleaved gradient noise
  float f = 0.06711056f * x + 0.00583715f * y; f -= floorf(f); f *= 52.9829189f; return f - floorf(f);
}
// distance to the hit, or -1 when the ray leaves the relief
static inline float march(const float *h, int W, int H, float x, float y, float z, const float *d, float hmax, float maxd, float jit) {
  float t = 1.2f + jit, st = 1.35f;
  if (d[2] <= 0.001f) return -1; // cannot happen for the upper half
  float tend = (hmax - z) / d[2]; if (tend > maxd) tend = maxd;
  while (t < tend) {
    float px = x + d[0] * t, py = y + d[1] * t, pz = z + d[2] * t;
    if (px < 0 || py < 0 || px >= W || py >= H) return -1;
    float q = smp(h, W, H, px, py);
    if (q > pz + 0.25f) return t;
    t += st; st *= 1.075f;
  }
  return -1;
}
static inline void frame(const float *n, float *t, float *b) {
  float s = n[2] >= 0 ? 1.f : -1.f, a = -1.f / (s + n[2]), c = n[0] * n[1] * a;
  t[0] = 1 + s * n[0] * n[0] * a; t[1] = s * c; t[2] = -s * n[0]; b[0] = c; b[1] = s + n[1] * n[1] * a; b[2] = -n[1];
}
static inline float dot3(const float *a, const float *b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
static inline float sst(float a, float b, float x) { float t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static void env(const Light *L, const float *d, int boxes, float *o) {
  float up = -d[1]; // top of the picture
  float a = sst(-0.9f, 0.9f, up);
  for (int c = 0; c < 3; c++) o[c] = L->low[c] * (1 - a) + L->horiz[c] * a + (L->top[c] - L->horiz[c]) * sst(0.55f, 1.f, d[2]) * 0.6f;
  if (boxes) {
    float k = sst(cosf(L->keyrad * 1.25f), cosf(L->keyrad * 0.75f), dot3(d, L->key)), f = sst(cosf(L->fillrad * 1.3f), cosf(L->fillrad * 0.6f), dot3(d, L->fill));
    for (int c = 0; c < 3; c++) o[c] += L->keycol[c] * k * 2.6f + L->fillcol[c] * f * 1.6f;
  }
}
void clay_light(const float *h, const float *alb, const float *gloss, const uint8_t *mask, int W, int H, const Light *L, float *outD, float *outS) {
  float hmax = 0; for (size_t i = 0; i < (size_t)W * H; i++) if (h[i] > hmax) hmax = h[i];
  float kt[3], kb[3]; frame(L->key, kt, kb); float cr = cosf(L->keyrad);
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    size_t i = (size_t)y * W + x; float *D = outD + 3 * i, *S = outS + 3 * i; D[0] = D[1] = D[2] = S[0] = S[1] = S[2] = 0;
    if (!mask[i]) continue;
    int x0 = x > 0 ? x - 1 : x, x1 = x < W - 1 ? x + 1 : x, y0 = y > 0 ? y - 1 : y, y1 = y < H - 1 ? y + 1 : y;
    float n[3] = { -(h[(size_t)y * W + x1] - h[(size_t)y * W + x0]) / (x1 - x0), -(h[(size_t)y1 * W + x] - h[(size_t)y0 * W + x]) / (y1 - y0), 1 };
    float l = 1.f / sqrtf(n[0] * n[0] + n[1] * n[1] + 1); n[0] *= l; n[1] *= l; n[2] *= l;
    float z = h[i] + 0.4f, t[3], b[3]; frame(n, t, b);
    uint32_t s = (uint32_t)(x * 73856093u ^ y * 19349663u) | 1u; rng(&s); rng(&s);
    float j0 = hash2(x, y), j1 = hash2(x + 47, y + 17);
    // key light, a big round lamp
    float kv = 0;
    for (int k = 0; k < L->nkey; k++) {
      float u = (k + j0) / L->nkey, ph = 6.2831853f * (k * 0.61803399f + j1), ct = 1 - u * (1 - cr), st = sqrtf(1 - ct * ct), cp = cosf(ph) * st, sp = sinf(ph) * st;
      float d[3] = { kt[0] * cp + kb[0] * sp + L->key[0] * ct, kt[1] * cp + kb[1] * sp + L->key[1] * ct, kt[2] * cp + kb[2] * sp + L->key[2] * ct };
      float nd = dot3(n, d); if (nd <= 0) continue;
      if (march(h, W, H, x, y, z, d, hmax, L->maxdist, rf(&s)) < 0) kv += nd;
    }
    kv /= L->nkey;
    float E[3] = { L->keycol[0] * kv, L->keycol[1] * kv, L->keycol[2] * kv };
    // sky and bounce
    float A[3] = { 0, 0, 0 };
    for (int k = 0; k < L->nsky; k++) {
      float u = (k + j1) / L->nsky, ph = 6.2831853f * (k * 0.61803399f + j0), r = sqrtf(u), c = sqrtf(1 - u), cp = cosf(ph) * r, sp = sinf(ph) * r;
      float d[3] = { t[0] * cp + b[0] * sp + n[0] * c, t[1] * cp + b[1] * sp + n[1] * c, t[2] * cp + b[2] * sp + n[2] * c };
      if (d[2] <= 0.02f) { for (int q = 0; q < 3; q++) A[q] += L->low[q] * 0.5f; continue; }
      float th = march(h, W, H, x, y, z, d, hmax, L->maxdist, rf(&s));
      if (th < 0) { float e[3]; env(L, d, 0, e); float f = sst(cosf(L->fillrad * 1.5f), cosf(L->fillrad * 0.5f), dot3(d, L->fill)); for (int q = 0; q < 3; q++) A[q] += e[q] + L->fillcol[q] * f; }
      else {
        int hx = (int)(x + d[0] * th + .5f), hy = (int)(y + d[1] * th + .5f); if (hx < 0) hx = 0; if (hy < 0) hy = 0; if (hx >= W) hx = W - 1; if (hy >= H) hy = H - 1;
        const float *q = alb + 3 * ((size_t)hy * W + hx); for (int c2 = 0; c2 < 3; c2++) A[c2] += q[c2] * 0.42f;
      }
    }
    for (int q = 0; q < 3; q++) D[q] = E[q] + A[q] / L->nsky;
    // reflections: the lamps and the sky in a satin surface
    float rough = 1 - gloss[i], al = rough * rough; if (al < 0.02f) al = 0.02f; float v[3] = { 0, 0, 1 };
    for (int k = 0; k < L->nspec; k++) {
      float u = (k + j0) / L->nspec, ph = 6.2831853f * (k * 0.61803399f + j1), ct = sqrtf((1 - u) / (1 + (al * al - 1) * u)), st = sqrtf(1 - ct * ct), cp = cosf(ph) * st, sp = sinf(ph) * st;
      float m[3] = { t[0] * cp + b[0] * sp + n[0] * ct, t[1] * cp + b[1] * sp + n[1] * ct, t[2] * cp + b[2] * sp + n[2] * ct };
      float vm = m[2]; if (vm <= 0) continue;
      float d[3] = { 2 * vm * m[0] - v[0], 2 * vm * m[1] - v[1], 2 * vm * m[2] - v[2] }; float nd = dot3(n, d); if (nd <= 0) continue;
      float fr = 0.045f + 0.955f * powf(1 - vm, 5), e[3];
      if (d[2] <= 0.02f) { for (int q = 0; q < 3; q++) S[q] += L->low[q] * fr * 0.5f; continue; }
      float th = march(h, W, H, x, y, z, d, hmax, L->maxdist, rf(&s));
      if (th < 0) env(L, d, 1, e); else { int hx = (int)(x + d[0] * th), hy = (int)(y + d[1] * th); if (hx < 0) hx = 0; if (hy < 0) hy = 0; if (hx >= W) hx = W - 1; if (hy >= H) hy = H - 1; const float *q = alb + 3 * ((size_t)hy * W + hx); for (int c2 = 0; c2 < 3; c2++) e[c2] = q[c2] * 0.4f; }
      for (int q = 0; q < 3; q++) S[q] += e[q] * fr;
    }
    for (int q = 0; q < 3; q++) S[q] /= L->nspec;
  }
}
// inflation: solves laplace(u) = -1 inside each part (value 0 on its edge) by over-relaxation
void inflate(const int32_t *who, int W, int H, float *u, int iters) {
  float om = 1.93f;
  for (int it = 0; it < iters; it++) for (int col = 0; col < 2; col++) {
#pragma omp parallel for
    for (int y = 1; y < H - 1; y++) for (int x = 1 + ((y + col) & 1); x < W - 1; x += 2) {
      size_t i = (size_t)y * W + x; int w = who[i]; if (!w) { u[i] = 0; continue; }
      float s = (who[i - 1] == w ? u[i - 1] : 0) + (who[i + 1] == w ? u[i + 1] : 0) + (who[i - W] == w ? u[i - W] : 0) + (who[i + W] == w ? u[i + W] : 0);
      u[i] += om * ((s + 1) * 0.25f - u[i]);
    }
  }
}
