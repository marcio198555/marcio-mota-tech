// Pictures of leaves, needles, grass and flowers for the plants of the lands (leaves.py): a small bunch of real leaves is looked at from the
// front with rays: how much of a pixel it covers, the light on it from above, how deep it lies in the bunch, which way it faces, what it is.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC leaves.c -o libleaves.so -lm
#include "rays.c"
static inline float norm3(float *v) { float l = sqrtf(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) + 1e-12f; v[0] /= l; v[1] /= l; v[2] /= l; return l; }
// N: which way every point faces; A: K numbers of every point; box: x0, y0, x1, y1 (y up); ss x ss rays per pixel from z = zf downwards;
// L: nl directions of a soft light; D: nd directions all over the ball; reach: what is further away throws no shade.
// out per pixel: cover, light, openness, normal (x, y, z), the K numbers: sums over what is hit / (ss * ss).
void leaves_card(const float *N, const float *A, int K, const float *box, int W, int H, int ss, float zf, const float *L, int nl, const float *D, int nd, float reach, float *out) {
  float px = (box[2] - box[0]) / W, py = (box[3] - box[1]) / H; int M = 6 + K;
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float *q = out + (size_t)(j * W + i) * M; for (int k = 0; k < M; k++) q[k] = 0;
    for (int s = 0; s < ss * ss; s++) {
      float o[3] = {box[0] + px * (i + (s % ss + .5f) / ss), box[3] - py * (j + (s / ss + .5f) / ss), zf}, d[3] = {0, 0, -1}, u, v, t; int h = shoot(o, d, 0, 1e9f, 0, &u, &v, &t); if (h < 0) continue;
      const int *T = TV + 3 * h; float w = 1 - u - v, n[3], p[3] = {o[0], o[1], zf - t}; for (int k = 0; k < 3; k++) n[k] = w * N[3 * T[0] + k] + u * N[3 * T[1] + k] + v * N[3 * T[2] + k]; norm3(n); if (n[2] < 0) n[0] = -n[0], n[1] = -n[1], n[2] = -n[2];
      float f[3] = {p[0] + n[0] * 1e-3f, p[1] + n[1] * 1e-3f, p[2] + n[2] * 1e-3f}, b[3] = {p[0] - n[0] * 1e-3f, p[1] - n[1] * 1e-3f, p[2] - n[2] * 1e-3f}, sun = 0, open_ = 0, all = 0, a, c, e;
      for (int k = 0; k < nl; k++) { const float *l = L + 3 * k; float g = n[0] * l[0] + n[1] * l[1] + n[2] * l[2]; if (g > 0) { if (shoot(f, l, 1e-4f, 1e9f, 1, &a, &c, &e) < 0) sun += g; } else if (shoot(b, l, 1e-4f, 1e9f, 1, &a, &c, &e) < 0) sun += -.55f * g; } // (light goes through a leaf, too)
      for (int k = 0; k < nd; k++) { const float *l = D + 3 * ((k + (s * 7 + i * 13 + j * 31) % 97) % nd); float g = n[0] * l[0] + n[1] * l[1] + n[2] * l[2]; if (g < .05f) continue; all += g; if (shoot(f, l, 1e-4f, reach, 1, &a, &c, &e) < 0) open_ += g; }
      q[0] += 1; q[1] += sun / nl; q[2] += open_ / mx(all, 1e-6f); for (int k = 0; k < 3; k++) q[3 + k] += n[k]; for (int k = 0; k < K; k++) q[6 + k] += w * A[K * T[0] + k] + u * A[K * T[1] + k] + v * A[K * T[2] + k];
    }
    for (int k = 0; k < M; k++) q[k] /= ss * ss;
  }
}
