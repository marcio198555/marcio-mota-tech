// Heaps of clouds for the sky of the lands (clouds.py): balls on balls on balls, frayed by noise, looked at with rays that ask at every step
// how much light comes from the sun and from the sky.   gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC clouds.c -o libclouds.so -lm
#include <math.h>
#include <stdlib.h>
static unsigned char P[512];
static inline float mnf(float a, float b) { return a < b ? a : b; }
static inline float mxf(float a, float b) { return a > b ? a : b; }
static inline float sm(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
void clouds_seed(int s) { unsigned r = 7919u * s + 1; for (int i = 0; i < 256; i++) P[i] = i; for (int i = 255; i > 0; i--) { r = r * 1103515245u + 12345u; int j = (r >> 16) % (i + 1); unsigned char t = P[i]; P[i] = P[j]; P[j] = t; } for (int i = 0; i < 256; i++) P[256 + i] = P[i]; }
static inline float val(int x, int y, int z) { return P[(P[(P[x & 255] + y) & 255] + z) & 255] / 255.f; }
static float noise3(float x, float y, float z) {
  int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); float a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
#define L(p, q, t) ((p) + ((q) - (p)) * (t))
  return L(L(L(val(i, j, k), val(i + 1, j, k), a), L(val(i, j + 1, k), val(i + 1, j + 1, k), a), b), L(L(val(i, j, k + 1), val(i + 1, j, k + 1), a), L(val(i, j + 1, k + 1), val(i + 1, j + 1, k + 1), a), b), c);
}
static float fbm(float x, float y, float z, int n) { float s = 0, a = .5f; for (int i = 0; i < n; i++) { s += a * noise3(x, y, z); x = x * 2.03f + 1.7f; y = y * 2.03f + 9.2f; z = z * 2.03f + 4.1f; a *= .5f; } return s; }
static float puffs(float x, float y, float z, int n) { float s = 0, a = .5f, w = 0; for (int i = 0; i < n; i++) { s += a * fabsf(2 * noise3(x, y, z) - 1); w += a; x = x * 2.03f + 1.7f; y = y * 2.03f + 9.2f; z = z * 2.03f + 4.1f; a *= .55f; } return s / w; }
static float *G = 0; static int NX, NY, NZ; static float B[6], S[3];
// Balls (x, y, z, r) -> how far inside of them every point of a grid lies, lifted and sunk by noise; flat below.
void clouds_grid(const float *ball, int n, const float *box, int nx, int ny, int nz, float rough, float base) {
  free(G); NX = nx; NY = ny; NZ = nz; G = malloc(sizeof(float) * nx * ny * nz); for (int k = 0; k < 6; k++) B[k] = box[k]; S[0] = (nx - 1) / (box[3] - box[0]); S[1] = (ny - 1) / (box[4] - box[1]); S[2] = (nz - 1) / (box[5] - box[2]);
#pragma omp parallel for schedule(dynamic, 2)
  for (int k = 0; k < nz; k++) for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) {
    float x = box[0] + i / S[0], y = box[1] + j / S[1], z = box[2] + k / S[2], d = -9;
    for (int q = 0; q < n; q++) { const float *b = ball + 4 * q; float a = x - b[0], c = y - b[1], e = z - b[2], l2 = a * a + c * c + e * e, r = b[3]; if (l2 > (r + .3f) * (r + .3f)) continue; float s = r - sqrtf(l2); d = d < -8 ? s : mxf(d, s) + .012f * expf(-fabsf(d - s) * 40.f); }
    if (d > -.4f) { float f = fbm(x * 5.5f + 31, y * 5.5f + 7, z * 5.5f + 3, 4) - .47f, h = fbm(x * 17.f + 3, y * 17.f, z * 17.f, 3) - .44f; d += rough * (f * 1.3f + h * .42f); if (d > -.2f) d += .105f * (.40f - puffs(x * 6.4f + 5, y * 6.4f, z * 6.4f + 9, 4)); }
    d -= sm(base + .055f, base - .075f, y + .11f * (fbm(x * 4.f, 5.f, z * 4.f, 3) - .45f)) * .5f; G[i + nx * (j + (size_t)ny * k)] = d;
  }
}
static inline float at(float x, float y, float z) {
  float u = (x - B[0]) * S[0], v = (y - B[1]) * S[1], w = (z - B[2]) * S[2]; if (u < 0 || v < 0 || w < 0 || u >= NX - 1 || v >= NY - 1 || w >= NZ - 1) return -9; int i = (int)u, j = (int)v, k = (int)w; float a = u - i, b = v - j, c = w - k; const float *g = G + i + NX * (j + (size_t)NY * k); size_t dy = NX, dz = (size_t)NX * NY;
  return (((g[0] * (1 - a) + g[1] * a) * (1 - b) + (g[dy] * (1 - a) + g[dy + 1] * a) * b) * (1 - c) + ((g[dz] * (1 - a) + g[dz + 1] * a) * (1 - b) + (g[dz + dy] * (1 - a) + g[dz + dy + 1] * a) * b) * c);
}
static inline float rho(float d) { return sm(-.012f, .075f, d); }
// W x H picture over x0..x1, y0..y1, seen along -z. L: directions to nl suns. out per pixel: cover, light of every sun, light of the sky.
void clouds_look(const float *win, int W, int H, const float *L, int nl, float dense, float *out) {
  int M = nl + 2; float dz = .011f;
#pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float x = win[0] + (win[2] - win[0]) * (i + .5f) / W, y = win[3] - (win[3] - win[1]) * (j + .5f) / H, T = 1, *o = out + (size_t)(j * W + i) * M; for (int k = 0; k < M; k++) o[k] = 0;
    for (float z = B[5]; z > B[2] && T > .004f; ) {
      float d = at(x, y, z); if (d < -.06f) { z -= mxf(dz, mnf(.05f, -d * .55f)); continue; } float r = rho(d); if (r < .004f) { z -= dz; continue; }
      float a = 1 - expf(-r * dense * dz), s[8];
      for (int q = 0; q < nl; q++) { const float *l = L + 3 * q; float t = .012f, sum = 0, h = .016f; for (int k = 0; k < 13; k++) { sum += rho(at(x + l[0] * t, y + l[1] * t, z + l[2] * t)) * h; t += h; h *= 1.30f; } sum *= dense; s[q] = .62f * expf(-sum * .42f) + .38f * expf(-sum * .085f); }   // (light that is thrown about in it reaches deeper)
      float up = 0, t = .02f, h = .03f; for (int k = 0; k < 7; k++) { up += (rho(at(x, y + t, z + t * .35f)) + .5f * rho(at(x + t * .7f, y + t * .6f, z + t * .4f)) + .5f * rho(at(x - t * .7f, y + t * .6f, z + t * .4f))) * h * .5f; t += h; h *= 1.35f; } up = expf(-up * dense * .16f);
      for (int q = 0; q < nl; q++) o[1 + q] += T * a * s[q]; o[1 + nl] += T * a * up; o[0] += T * a; T *= 1 - a; z -= dz;
    }
  }
}
