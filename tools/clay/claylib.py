import ctypes, json, os
import numpy as np, cv2
_l = ctypes.CDLL('/home/claude/art/clay/libclay.so')
F = ctypes.POINTER(ctypes.c_float)
class Light(ctypes.Structure):
    _fields_ = [('key', ctypes.c_float * 3), ('keycol', ctypes.c_float * 3), ('keyrad', ctypes.c_float), ('fill', ctypes.c_float * 3), ('fillcol', ctypes.c_float * 3), ('fillrad', ctypes.c_float),
                ('top', ctypes.c_float * 3), ('horiz', ctypes.c_float * 3), ('low', ctypes.c_float * 3), ('nkey', ctypes.c_int), ('nsky', ctypes.c_int), ('nspec', ctypes.c_int), ('maxdist', ctypes.c_float)]
def unit(v): v = np.array(v, np.float32); return v / np.linalg.norm(v)
def light(key=(-0.50, -0.78, 0.66), keycol=(1.86, 1.74, 1.55), keyrad=0.42, fill=(0.85, 0.10, 0.45), fillcol=(0.34, 0.42, 0.60), fillrad=0.6, top=(0.46, 0.51, 0.62), horiz=(0.38, 0.42, 0.52), low=(0.20, 0.18, 0.24), nkey=14, nsky=26, nspec=10, maxdist=600):
    L = Light(); L.key = tuple(unit(key)); L.keycol = keycol; L.keyrad = keyrad; L.fill = tuple(unit(fill)); L.fillcol = fillcol; L.fillrad = fillrad; L.top = top; L.horiz = horiz; L.low = low
    L.nkey, L.nsky, L.nspec, L.maxdist = nkey, nsky, nspec, maxdist; return L
def srgb2lin(c): c = np.asarray(c, np.float32) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
def lin2srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - .055) * 255
def hexlin(h): return srgb2lin([int(h[i:i + 2], 16) for i in (1, 3, 5)])
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s, borderType=cv2.BORDER_REPLICATE) if s > 0.3 else a
def shine(h, alb, gloss, mask, L):
    H, W = h.shape; D = np.zeros((H, W, 3), np.float32); S = np.zeros((H, W, 3), np.float32)
    h, alb, gloss = (np.ascontiguousarray(a, np.float32) for a in (h, alb, gloss)); m = np.ascontiguousarray(mask, np.uint8)
    _l.clay_light(h.ctypes.data_as(F), alb.ctypes.data_as(F), gloss.ctypes.data_as(F), m.ctypes.data_as(ctypes.POINTER(ctypes.c_uint8)), W, H, ctypes.byref(L), D.ctypes.data_as(F), S.ctypes.data_as(F))
    return D, S
def inflate(who, size=300):
    """Balloon height of every part (0 on its edge, about its half width in the middle), any resolution."""
    H, W = who.shape; k = size / max(H, W); w2, h2 = int(round(W * k)), int(round(H * k))
    lo = np.zeros((h2 + 2, w2 + 2), np.int32); lo[1:-1, 1:-1] = cv2.resize(who.astype(np.float32), (w2, h2), interpolation=cv2.INTER_NEAREST).astype(np.int32)
    u = np.zeros(lo.shape, np.float32); _l.inflate(np.ascontiguousarray(lo).ctypes.data_as(ctypes.POINTER(ctypes.c_int32)), w2 + 2, h2 + 2, u.ctypes.data_as(F), 260)
    u = cv2.resize(u[1:-1, 1:-1], (W, H), interpolation=cv2.INTER_CUBIC).clip(0)
    return np.sqrt(2 * u) / k
def finish(alb, D, S, mask, sss=0, expo=1.0):
    if sss > 0:
        m = blur(mask.astype(np.float32), sss); Db = np.dstack([blur(D[..., c] * mask, sss * f) / np.maximum(blur(mask.astype(np.float32), sss * f), 1e-3) for c, f in enumerate((1.25, 0.9, 0.75))])
        D = D * 0.55 + Db * 0.45
    c = (alb * D + S) * expo
    return c / (1 + 0.16 * c * c) * 1.03   # soft shoulder
