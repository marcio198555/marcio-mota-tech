// Clay toys as signed distance fields: evaluate, mesh (surface nets), colour masks, ambient occlusion.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC sdf.c -o libsdf.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct { int type, mode, off, n; float k, m[12], p[8]; } Op;
typedef struct { float x, y, z; } V;
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float mx(float a, float b) { return a > b ? a : b; }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float smin(float a, float b, float k) { if (k <= 0) return mn(a, b); float h = mx(k - fabsf(a - b), 0) / k; return mn(a, b) - h * h * h * k / 6; }
static inline float len2(float a, float b) { return sqrtf(a * a + b * b); }
static inline float len3(float a, float b, float c) { return sqrtf(a * a + b * b + c * c); }
static float roundcone(float px, float py, float pz, const float *a, float r1, const float *b, float r2) {
  float bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2], l2 = bax * bax + bay * bay + baz * baz + 1e-12f, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  float pax = px - a[0], pay = py - a[1], paz = pz - a[2], y = pax * bax + pay * bay + paz * baz, z = y - l2;
  if (a2 <= 0) { float d1 = len3(pax, pay, paz) - r1, d2 = len3(px - b[0], py - b[1], pz - b[2]) - r2; return mn(d1, d2); }
  float cx = pax * l2 - bax * y, cy = pay * l2 - bay * y, cz = paz * l2 - baz * y, x2 = cx * cx + cy * cy + cz * cz, y2 = y * y * l2, z2 = z * z * l2;
  float k = (rr > 0 ? 1.f : rr < 0 ? -1.f : 0.f) * rr * rr * x2;
  if ((z > 0 ? 1.f : -1.f) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - r2;
  if ((y > 0 ? 1.f : -1.f) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - r1;
  return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - r1;
}
static float poly2(float x, float y, const float *v, int n) {           // signed distance to a closed outline
  float d = (x - v[0]) * (x - v[0]) + (y - v[1]) * (y - v[1]), s = 1;
  for (int i = 0, j = n - 1; i < n; j = i, i++) {
    float ex = v[2 * j] - v[2 * i], ey = v[2 * j + 1] - v[2 * i + 1], wx = x - v[2 * i], wy = y - v[2 * i + 1];
    float t = cl((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12f), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = mn(d, bx * bx + by * by);
    int c1 = y >= v[2 * i + 1], c2 = y < v[2 * j + 1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * sqrtf(d);
}
static float prim(const Op *o, const float *P, float x, float y, float z) {
  const float *m = o->m, *p = o->p; float a = m[0] * x + m[1] * y + m[2] * z + m[3], b = m[4] * x + m[5] * y + m[6] * z + m[7], c = m[8] * x + m[9] * y + m[10] * z + m[11];
  switch (o->type) {
    case 1: { float k0 = len3(a / p[0], b / p[1], c / p[2]), k1 = len3(a / (p[0] * p[0]), b / (p[1] * p[1]), c / (p[2] * p[2])); return k0 < 1e-5f ? -mn(p[0], mn(p[1], p[2])) : k0 * (k0 - 1) / k1; }
    case 2: { float r = p[3], u = fabsf(a) - p[0] + r, v = fabsf(b) - p[1] + r, w = fabsf(c) - p[2] + r; return len3(mx(u, 0), mx(v, 0), mx(w, 0)) + mn(mx(u, mx(v, w)), 0) - r; }
    case 3: { float r = p[2], R = p[0]; if (p[3] != 0) R += p[3] * cosf(p[4] * atan2f(c, a)); float u = len2(a, c) - R + r, v = fabsf(b) - p[1] + r; return mn(mx(u, v), 0) + len2(mx(u, 0), mx(v, 0)) - r; }
    case 4: { float r = p[3], r1 = p[0] - r, r2 = p[1] - r, h = p[2] - r, q = len2(a, c); if (p[4] != 0) q -= p[4] * cosf(p[5] * atan2f(c, a));
      float k1x = r2, k1y = h, k2x = r2 - r1, k2y = 2 * h, cax = q - mn(q, b < 0 ? r1 : r2), cay = fabsf(b) - h, t = cl(((k1x - q) * k2x + (k1y - b) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
      float cbx = q - k1x + k2x * t, cby = b - k1y + k2y * t, s = (cbx < 0 && cay < 0) ? -1.f : 1.f; return s * sqrtf(mn(cax * cax + cay * cay, cbx * cbx + cby * cby)) - r; }
    case 5: return roundcone(a, b, c, p, p[3], p + 4, p[7]);
    case 6: return len2(len2(a, c) - p[0], b * (p[2] > 0 ? p[2] : 1)) - p[1];
    case 7: { float s = sinf(p[2]), co = cosf(p[2]), px = fabsf(a), k = (co * px > s * b) ? px * s + b * co : len2(px, b); return sqrtf(mx(px * px + b * b + c * c + p[0] * p[0] - 2 * p[0] * k, 0)) - p[1]; }
    case 8: { float r = p[1], d = poly2(a, b, P + o->off, o->n), u = d + r, w = fabsf(c) - p[0] + r; return mn(mx(u, w), 0) + len2(mx(u, 0), mx(w, 0)) - r; }
    case 9: { float q = len2(a, c); if (p[1] != 0) q -= p[1] * cosf(p[2] * atan2f(c, a)) * mn(q * 4, 1); return poly2(q, b, P + o->off, o->n) - p[0]; }
    case 10: { float d = 1e9f; const float *t = P + o->off; if (o->n == 1) return len3(a - t[0], b - t[1], c - t[2]) - t[3];
      for (int i = 0; i + 1 < o->n; i++) { float e = roundcone(a, b, c, t + 4 * i, t[4 * i + 3], t + 4 * i + 4, t[4 * i + 7]); d = i ? smin(d, e, p[0]) : e; } return d; }
    case 11: return a;                                                   // everything with local x < 0
    case 12: { float d = poly2(a, b, P + o->off, o->n), t = cl(-d / p[1], 0, 1), th = p[0] * sqrtf(1 - (1 - t) * (1 - t)); return d > 0 ? len2(d, c) - 0 : mx((fabsf(c) - th) * 0.7f, d); }   // pillow
    case 13: { float d = poly2(a, b, P + o->off, o->n), t = cl(-d / p[1], 0, 1), th = p[0] * sqrtf(1 - (1 - t) * (1 - t)); if (d > 0) return len2(d, mx(-c, mx(c, 0))); return mx(mx((c - th) * 0.7f, -c), d); }  // pillow, flat back
  }
  return 1e9f;
}
static float field(const Op *o, int n, const float *P, float x, float y, float z) {
  float d = 1e9f; for (int i = 0; i < n; i++) { float e = prim(o + i, P, x, y, z), k = o[i].k; if (o[i].mode == 0) d = d > 1e8f ? e : smin(d, e, k); else if (o[i].mode == 1) d = -smin(-d, e, k); else d = -smin(-d, -e, k); }
  return d;
}
static inline unsigned hsh(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
static float noise(float x, float y, float z) {
  int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); float u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  float r = 0; for (int a = 0; a < 8; a++) { float t = (hsh(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2)) & 65535) / 32767.5f - 1; r += t * ((a & 1) ? u : 1 - u) * ((a & 2) ? v : 1 - v) * ((a & 4) ? w : 1 - w); }
  return r;
}
static inline float full(const Op *o, int n, const float *P, float amp, float fr, float x, float y, float z) { float d = field(o, n, P, x, y, z); return amp > 0 ? d + amp * noise(x * fr + 7, y * fr + 3, z * fr + 5) : d; }
void eval(const Op *o, int n, const float *P, float amp, float fr, const V *v, int nv, float *out) {
#pragma omp parallel for schedule(static, 256)
  for (int i = 0; i < nv; i++) out[i] = full(o, n, P, amp, fr, v[i].x, v[i].y, v[i].z);
}
static void grad(const Op *o, int n, const float *P, float amp, float fr, float x, float y, float z, float *g) {
  const float e = 0.0015f; g[0] = full(o, n, P, amp, fr, x + e, y, z) - full(o, n, P, amp, fr, x - e, y, z); g[1] = full(o, n, P, amp, fr, x, y + e, z) - full(o, n, P, amp, fr, x, y - e, z); g[2] = full(o, n, P, amp, fr, x, y, z + e) - full(o, n, P, amp, fr, x, y, z - e);
  for (int i = 0; i < 3; i++) g[i] /= 2 * e;
}
typedef struct { V *v, *nrm; int *t; int nv, nt; } Mesh;
void freemesh(Mesh *m) { free(m->v); free(m->nrm); free(m->t); }
int mesh(const Op *o, int n, const float *P, float amp, float fr, const float *lo, float h, int nx, int ny, int nz, Mesh *M) {
  size_t N = (size_t)nx * ny * nz; float *f = malloc(N * 4); int *id = malloc(N * 4); const int B = 8;
#define I(i, j, k) ((size_t)(k) * ny * nx + (size_t)(j) * nx + (i))
#pragma omp parallel for collapse(2) schedule(dynamic, 4)
  for (int bk = 0; bk < nz; bk += B) for (int bj = 0; bj < ny; bj += B) for (int bi = 0; bi < nx; bi += B) {
    float c = full(o, n, P, amp, fr, lo[0] + (bi + 3.5f) * h, lo[1] + (bj + 3.5f) * h, lo[2] + (bk + 3.5f) * h); int far = fabsf(c) > 14 * h;
    for (int k = bk; k < bk + B && k < nz; k++) for (int j = bj; j < bj + B && j < ny; j++) for (int i = bi; i < bi + B && i < nx; i++) f[I(i, j, k)] = far ? c : full(o, n, P, amp, fr, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  }
  int nv = 0, cap = 1 << 16; V *v = malloc(cap * sizeof(V));
  for (int k = 0; k < nz - 1; k++) for (int j = 0; j < ny - 1; j++) for (int i = 0; i < nx - 1; i++) {
    float c[8]; int mask = 0; for (int a = 0; a < 8; a++) { c[a] = f[I(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))]; if (c[a] < 0) mask |= 1 << a; }
    id[I(i, j, k)] = -1; if (mask == 0 || mask == 255) continue;
    float s[3] = {0, 0, 0}; int cnt = 0;
    for (int a = 0; a < 8; a++) for (int ax = 0; ax < 3; ax++) { int b = a | (1 << ax); if (b == a) continue; if ((c[a] < 0) == (c[b] < 0)) continue; float t = c[a] / (c[a] - c[b]); s[0] += (a & 1) + (ax == 0 ? t : 0); s[1] += ((a >> 1) & 1) + (ax == 1 ? t : 0); s[2] += (a >> 2) + (ax == 2 ? t : 0); cnt++; }
    if (nv == cap) v = realloc(v, (cap *= 2) * sizeof(V));
    v[nv].x = lo[0] + (i + s[0] / cnt) * h; v[nv].y = lo[1] + (j + s[1] / cnt) * h; v[nv].z = lo[2] + (k + s[2] / cnt) * h; id[I(i, j, k)] = nv++;
  }
  int nt = 0, ct = 1 << 17; int *t = malloc(ct * 12);
  for (int k = 1; k < nz - 1; k++) for (int j = 1; j < ny - 1; j++) for (int i = 1; i < nx - 1; i++) for (int ax = 0; ax < 3; ax++) {
    float a = f[I(i, j, k)], b = f[I(i + (ax == 0), j + (ax == 1), k + (ax == 2))]; if ((a < 0) == (b < 0)) continue;
    int q[4]; if (ax == 0) { q[0] = id[I(i, j - 1, k - 1)]; q[1] = id[I(i, j, k - 1)]; q[2] = id[I(i, j, k)]; q[3] = id[I(i, j - 1, k)]; }
    else if (ax == 1) { q[0] = id[I(i - 1, j, k - 1)]; q[1] = id[I(i - 1, j, k)]; q[2] = id[I(i, j, k)]; q[3] = id[I(i, j, k - 1)]; }
    else { q[0] = id[I(i - 1, j - 1, k)]; q[1] = id[I(i, j - 1, k)]; q[2] = id[I(i, j, k)]; q[3] = id[I(i - 1, j, k)]; }
    if (q[0] < 0 || q[1] < 0 || q[2] < 0 || q[3] < 0) continue; if (a >= 0) { int s = q[1]; q[1] = q[3]; q[3] = s; }
    if (nt + 2 > ct) t = realloc(t, (ct *= 2) * 12); int w[6] = {q[0], q[1], q[2], q[0], q[2], q[3]}; memcpy(t + nt * 3, w, 24); nt += 2;
  }
  V *g = malloc((nv + 1) * sizeof(V));
#pragma omp parallel for schedule(static, 256)
  for (int i = 0; i < nv; i++) { float q[3]; for (int it = 0; it < 3; it++) { float d = full(o, n, P, amp, fr, v[i].x, v[i].y, v[i].z); grad(o, n, P, amp, fr, v[i].x, v[i].y, v[i].z, q); float l = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + 1e-9f, s = cl(d / l, -h, h) * (it ? 1 : .8f); if (it == 2) break; v[i].x -= s * q[0]; v[i].y -= s * q[1]; v[i].z -= s * q[2]; }
    float l = 1 / (len3(q[0], q[1], q[2]) + 1e-9f); g[i].x = q[0] * l; g[i].y = q[1] * l; g[i].z = q[2] * l; }
  free(f); free(id); M->v = v; M->nrm = g; M->t = t; M->nv = nv; M->nt = nt; return nv;
}
// How much sky every point sees (cosine-weighted cones walked through the field), 0..1; lumps = several fields in a row (starts[nl+1])
void ao(const Op *o, const int *st, int nl, const float *P, const V *v, const V *g, int nv, int dirs, float reach, float *out) {
#pragma omp parallel for schedule(dynamic, 128)
  for (int i = 0; i < nv; i++) {
    float nx = g[i].x, ny = g[i].y, nz = g[i].z, tx, ty, tz; if (fabsf(ny) < .9f) { tx = nz; ty = 0; tz = -nx; } else { tx = 0; ty = -nz; tz = ny; } float l = 1 / len3(tx, ty, tz); tx *= l; ty *= l; tz *= l;
    float bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, sum = 0;
    for (int d = 0; d < dirs; d++) { float u = (d + .5f) / dirs, r = sqrtf(u), z = sqrtf(1 - u), a = 2.399963f * d, cx = r * cosf(a), cy = r * sinf(a), dx = tx * cx + bx * cy + nx * z, dy = ty * cx + by * cy + ny * z, dz = tz * cx + bz * cy + nz * z, t = .02f, vis = 1;
      for (int s = 0; s < 14 && t < reach; s++) { float X = v[i].x + nx * .012f + dx * t, Y = v[i].y + ny * .012f + dy * t, Z = v[i].z + nz * .012f + dz * t, e = 1e9f; for (int q = 0; q < nl; q++) e = mn(e, field(o + st[q], st[q + 1] - st[q], P, X, Y, Z)); vis = mn(vis, mx(5 * e / t, 0)); if (vis < .02f) { vis = 0; break; } t += mx(e, .02f); }
      sum += vis; }
    out[i] = sum / dirs;
  }
}
// Quick look: triangles with a z-buffer and the light the game uses (sky x ao + warm key + rim + highlight). m = 3x4 view, f = focal length in heights
void draw(const V *v, const V *n, const float *c, const float *ao, const int *mat, const int *t, int nt, const float *m, float f, float dist, int W, int H, float *rgb, float *zb) {
  for (int i = 0; i < W * H; i++) zb[i] = 1e9f;
  for (int q = 0; q < nt; q++) { float X[3], Y[3], Z[3]; for (int a = 0; a < 3; a++) { const V *p = v + t[3 * q + a]; float x = m[0] * p->x + m[1] * p->y + m[2] * p->z + m[3], y = m[4] * p->x + m[5] * p->y + m[6] * p->z + m[7], z = dist - (m[8] * p->x + m[9] * p->y + m[10] * p->z + m[11]); X[a] = W * .5f + x / z * f * H; Y[a] = H * .5f - y / z * f * H; Z[a] = z; }
    float A = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (A >= 0) continue; int x0 = mx(0, floorf(mn(X[0], mn(X[1], X[2])))), x1 = mn(W - 1, ceilf(mx(X[0], mx(X[1], X[2])))), y0 = mx(0, floorf(mn(Y[0], mn(Y[1], Y[2])))), y1 = mn(H - 1, ceilf(mx(Y[0], mx(Y[1], Y[2]))));
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { float px = x + .5f, py = y + .5f, w0 = ((X[1] - px) * (Y[2] - py) - (X[2] - px) * (Y[1] - py)) / A, w1 = ((X[2] - px) * (Y[0] - py) - (X[0] - px) * (Y[2] - py)) / A, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue; float z = w0 * Z[0] + w1 * Z[1] + w2 * Z[2]; if (z >= zb[y * W + x]) continue; zb[y * W + x] = z;
      const int *T = t + 3 * q; float N[3] = {0, 0, 0}, C[3] = {0, 0, 0}, a = 0, w[3] = {w0, w1, w2}; for (int k = 0; k < 3; k++) { N[0] += w[k] * n[T[k]].x; N[1] += w[k] * n[T[k]].y; N[2] += w[k] * n[T[k]].z; for (int e = 0; e < 3; e++) C[e] += w[k] * c[3 * T[k] + e]; a += w[k] * ao[T[k]]; }
      float vx = m[0] * N[0] + m[1] * N[1] + m[2] * N[2], vy = m[4] * N[0] + m[5] * N[1] + m[6] * N[2], vz = m[8] * N[0] + m[9] * N[1] + m[10] * N[2], l = 1 / (len3(vx, vy, vz) + 1e-6f); vx *= l; vy *= l; vz *= l;
      int M = mat[T[0]]; float kd = vx * -.50f + vy * .62f + vz * .60f, dif = mx(0, (kd + .25f) / 1.25f), sky = .5f + .5f * vy, rim = powf(1 - mx(vz, 0), 3) * mx(0, .4f + vy * .6f), hx = -.27f, hy = .335f, hz = .86f, sp = powf(mx(0, (vx * hx + vy * hy + vz * hz) / .961f), M == 0 ? 28 : 220) * (M == 0 ? .16f : 1.1f), occ = .25f + .75f * a; float *o = rgb + 3 * (y * W + x); const float am[3] = {.50f, .52f, .66f}, key[3] = {.95f, .88f, .78f};
      for (int e = 0; e < 3; e++) o[e] = M == 2 ? C[e] * 1.1f : C[e] * ((.35f + .65f * sky) * am[e] * a + key[e] * dif * occ) + (sp + rim * .22f) * occ; } }
}
