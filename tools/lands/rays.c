// Rays through a whole land (export_land.py): what every vertex sees of the sun, the sky, the lamps and of the clay around it.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC rays.c -o librays.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float lo[3]; int a; float hi[3]; int n; } Node;           // n > 0: leaf of n triangles from a; n = 0: children a and a + 1
typedef struct { float p[3], e[3], f[3]; int id; } Tri;
static Node *B = 0; static Tri *Q = 0; static int NB, NT; static int *TV = 0;
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float mx(float a, float b) { return a > b ? a : b; }
typedef struct { float lo[3], hi[3]; } Box;
static void none(Box *b) { for (int k = 0; k < 3; k++) b->lo[k] = 1e30f, b->hi[k] = -1e30f; }
static void join(Box *b, const Box *c) { for (int k = 0; k < 3; k++) b->lo[k] = mn(b->lo[k], c->lo[k]), b->hi[k] = mx(b->hi[k], c->hi[k]); }
static float area(const Box *b) { float x = b->hi[0] - b->lo[0], y = b->hi[1] - b->lo[1], z = b->hi[2] - b->lo[2]; return x < 0 ? 0 : x * y + y * z + z * x; }
#define BINS 16
// Tree of boxes around the triangles (surface area heuristic).
void rays_build(const float *V, const int *T, int nt) {
  free(B); free(Q); free(TV); NT = nt; B = malloc(sizeof(Node) * (2 * nt + 2)); Q = malloc(sizeof(Tri) * nt); TV = malloc(12 * nt); memcpy(TV, T, 12 * nt);
  Box *bb = malloc(sizeof(Box) * nt); float *c = malloc(12 * nt); int *id = malloc(4 * nt);
  for (int i = 0; i < nt; i++) { none(bb + i); for (int j = 0; j < 3; j++) { const float *p = V + 3 * T[3 * i + j]; for (int k = 0; k < 3; k++) bb[i].lo[k] = mn(bb[i].lo[k], p[k]), bb[i].hi[k] = mx(bb[i].hi[k], p[k]); } for (int k = 0; k < 3; k++) c[3 * i + k] = .5f * (bb[i].lo[k] + bb[i].hi[k]); id[i] = i; }
  int *st = malloc(sizeof(int) * 3 * 256), sp = 0; NB = 1; st[0] = 0; st[1] = 0; st[2] = nt; sp = 1;
  while (sp) {
    sp--; int me = st[3 * sp], a = st[3 * sp + 1], b = st[3 * sp + 2], n = b - a; Box all, mid; none(&all); none(&mid);
    for (int i = a; i < b; i++) { join(&all, bb + id[i]); for (int k = 0; k < 3; k++) mid.lo[k] = mn(mid.lo[k], c[3 * id[i] + k]), mid.hi[k] = mx(mid.hi[k], c[3 * id[i] + k]); }
    memcpy(B[me].lo, all.lo, 12); memcpy(B[me].hi, all.hi, 12); B[me].a = a; B[me].n = n; if (n <= 3) continue;
    float best = n * area(&all); int ax = -1, cut = 0;
    for (int k = 0; k < 3; k++) {
      float w = mid.hi[k] - mid.lo[k]; if (w < 1e-7f) continue; Box bin[BINS]; int cnt[BINS] = {0}; for (int j = 0; j < BINS; j++) none(bin + j);
      for (int i = a; i < b; i++) { int j = (int)((c[3 * id[i] + k] - mid.lo[k]) / w * BINS); if (j >= BINS) j = BINS - 1; cnt[j]++; join(bin + j, bb + id[i]); }
      float left[BINS]; Box q; none(&q); int m = 0; for (int j = 0; j < BINS - 1; j++) join(&q, bin + j), m += cnt[j], left[j] = m * area(&q);
      none(&q); m = 0; for (int j = BINS - 1; j > 0; j--) { join(&q, bin + j); m += cnt[j]; float s = left[j - 1] + m * area(&q) + area(&all); if (s < best) best = s, ax = k, cut = j; }
    }
    int m = a;
    if (ax < 0) { if (n <= 12) continue; m = a + n / 2; }
    else { float w = mid.hi[ax] - mid.lo[ax]; for (int i = a; i < b; i++) { int j = (int)((c[3 * id[i] + ax] - mid.lo[ax]) / w * BINS); if (j >= BINS) j = BINS - 1; if (j < cut) { int t = id[i]; id[i] = id[m]; id[m++] = t; } } if (m == a || m == b) m = a + n / 2; }
    B[me].n = 0; B[me].a = NB; int l = NB; NB += 2; if (sp > 250) { B[me].n = n; B[me].a = a; NB -= 2; continue; }
    st[3 * sp] = l; st[3 * sp + 1] = a; st[3 * sp + 2] = m; sp++; st[3 * sp] = l + 1; st[3 * sp + 1] = m; st[3 * sp + 2] = b; sp++;
  }
  for (int i = 0; i < nt; i++) { int t = id[i]; const float *p = V + 3 * T[3 * t], *q = V + 3 * T[3 * t + 1], *r = V + 3 * T[3 * t + 2]; for (int k = 0; k < 3; k++) Q[i].p[k] = p[k], Q[i].e[k] = q[k] - p[k], Q[i].f[k] = r[k] - p[k]; Q[i].id = t; }
  free(bb); free(c); free(id); free(st);
}
static inline float enter(const Node *b, const float *o, const float *i, float far) {
  float a0 = (b->lo[0] - o[0]) * i[0], a1 = (b->hi[0] - o[0]) * i[0], b0 = (b->lo[1] - o[1]) * i[1], b1 = (b->hi[1] - o[1]) * i[1], c0 = (b->lo[2] - o[2]) * i[2], c1 = (b->hi[2] - o[2]) * i[2];
  float n = mx(mx(mn(a0, a1), mn(b0, b1)), mx(mn(c0, c1), 0)), f = mn(mn(mx(a0, a1), mx(b0, b1)), mn(mx(c0, c1), far)); return n <= f ? n : 1e30f;
}
// The first triangle a ray meets between t0 and far (any: whichever comes first in the tree). -1: none.
static int shoot(const float *o, const float *d, float t0, float far, int any, float *u, float *v, float *tt) {
  float i[3]; for (int k = 0; k < 3; k++) i[k] = 1.f / (fabsf(d[k]) < 1e-9f ? 1e-9f : d[k]); int st[96], sp = 0, hit = -1, me = 0; if (enter(B, o, i, far) > 1e29f) return -1;
  for (;;) {
    const Node *b = B + me;
    if (b->n) {
      for (int j = b->a; j < b->a + b->n; j++) {
        const Tri *q = Q + j; const float *e = q->e, *f = q->f; float px = d[1] * f[2] - d[2] * f[1], py = d[2] * f[0] - d[0] * f[2], pz = d[0] * f[1] - d[1] * f[0], det = e[0] * px + e[1] * py + e[2] * pz; if (fabsf(det) < 1e-12f) continue; float s = 1.f / det;
        float sx = o[0] - q->p[0], sy = o[1] - q->p[1], sz = o[2] - q->p[2], U = (sx * px + sy * py + sz * pz) * s; if (U < 0 || U > 1) continue; float qx = sy * e[2] - sz * e[1], qy = sz * e[0] - sx * e[2], qz = sx * e[1] - sy * e[0], W = (d[0] * qx + d[1] * qy + d[2] * qz) * s; if (W < 0 || U + W > 1) continue;
        float t = (f[0] * qx + f[1] * qy + f[2] * qz) * s; if (t > t0 && t < far) { far = t; hit = q->id; *u = U; *v = W; *tt = t; if (any) return hit; }
      }
    } else {
      float l = enter(B + b->a, o, i, far), r = enter(B + b->a + 1, o, i, far); int L = b->a, R = b->a + 1; if (r < l) { float t = l; l = r; r = t; int k = L; L = R; R = k; }
      if (l < 1e29f) { if (r < 1e29f) st[sp++] = R; me = L; continue; }
    }
    if (!sp) return hit; me = st[--sp];
  }
}
static inline float sink(float c, float s) { return c > s ? c : c < -s ? 0 : (c + s) * (c + s) / (4 * s); }
// Light of a sun whose disc is the directions D (nd of them): mean of the soft cosine where nothing is in the way.
// through > 0: the light that comes through thin clay from its other side (starts `through` behind the point).
void rays_sun(const float *O, const float *N, int n, const float *D, int nd, float eps, float soft, float through, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) {
    const float *p = O + 3 * i, *m = N + 3 * i; float s = 0;
    for (int j = 0; j < nd; j++) { const float *d = D + 3 * j; float c = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], w = through > 0 ? sink(-c, soft) : sink(c, soft), u, v, t; if (w <= 0) continue; float g = through > 0 ? 0 : eps, o[3] = {p[0] + m[0] * g, p[1] + m[1] * g, p[2] + m[2] * g}; if (shoot(o, d, through > 0 ? through : eps * .5f, 1e9f, 1, &u, &v, &t) < 0) s += w; }
    out[i] = s / nd;
  }
}
// Light of a round lamp at L (radius r): soft cosine / distance^2 where nothing is in the way; P = points on a ball.
void rays_lamp(const float *O, const float *N, int n, const float *L, float r, const float *P, int np, float eps, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) {
    const float *p = O + 3 * i, *m = N + 3 * i; float s = 0;
    for (int j = 0; j < np; j++) { float o[3] = {p[0] + m[0] * eps, p[1] + m[1] * eps, p[2] + m[2] * eps}, d[3], u, v, t, q = 0; for (int k = 0; k < 3; k++) d[k] = L[k] + r * P[3 * j + k] - o[k], q += d[k] * d[k]; q = sqrtf(q); for (int k = 0; k < 3; k++) d[k] /= q; float w = sink(m[0] * d[0] + m[1] * d[1] + m[2] * d[2], .25f); if (w <= 0) continue; if (shoot(o, d, eps * .5f, q, 1, &u, &v, &t) < 0) s += w / (q * q + r * r); }
    out[i] = s / np;
  }
}
// What a point sees of its half of the world (D = directions all over the ball), weighted with the cosine:
// out[0] share of the sky, out[1] the same x how high it is there (0 low, 1 from 53 degrees up), then K numbers of the clay it meets (R per vertex; more than `far` away counts as sky).
void rays_gather(const float *O, const float *N, int n, const float *D, int nd, float eps, float far, const float *R, int K, float *out) {
#pragma omp parallel for schedule(dynamic, 128)
  for (int i = 0; i < n; i++) {
    const float *p = O + 3 * i, *m = N + 3 * i; float *q = out + (size_t)i * (K + 2), all = 0, o[3] = {p[0] + m[0] * eps, p[1] + m[1] * eps, p[2] + m[2] * eps}; for (int k = 0; k < K + 2; k++) q[k] = 0;
    for (int j = 0; j < nd; j++) {
      const float *d = D + 3 * j; float c = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], u, v, t; if (c < .02f) continue; all += c; int h = shoot(o, d, eps * .5f, far, 0, &u, &v, &t);
      if (h < 0) { q[0] += c; q[1] += c * mn(mx(d[1] / .8f, 0), 1); } else { const int *T = TV + 3 * h; const float *a = R + (size_t)K * T[0], *b = R + (size_t)K * T[1], *e = R + (size_t)K * T[2]; float w = 1 - u - v; for (int k = 0; k < K; k++) q[2 + k] += c * (w * a[k] + u * b[k] + v * e[k]); }
    }
    for (int k = 0; k < K + 2; k++) q[k] /= mx(all, 1e-6f);
  }
}
// How far it is to the other side of the clay under every point.
void rays_thick(const float *O, const float *N, int n, float eps, float far, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) { const float *p = O + 3 * i, *m = N + 3 * i; float o[3] = {p[0] - m[0] * eps, p[1] - m[1] * eps, p[2] - m[2] * eps}, d[3] = {-m[0], -m[1], -m[2]}, u, v, t = far; out[i] = shoot(o, d, 0, far, 0, &u, &v, &t) < 0 ? far : t; }
}
