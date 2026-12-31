"""Looks over a screen as a reader and a finger would (used by screens.py check=1): contrast of every word against what really lies
behind it (the same picture once more without letters), size of everything one can touch, words that are cut."""
import io
import numpy as np
from PIL import Image

SEEN = """const W = innerWidth, H = innerHeight; const top = (e, b) => { const x = Math.min(W - 1, Math.max(0, b.left + b.width / 2)), y = Math.min(H - 1, Math.max(0, b.top + b.height / 2)), t = document.elementFromPoint(x, y); if (!t) return true;
  return t === e || t.contains(e) || e.contains(t) || !!(t.closest('button, label, section, .sheet, .kt-res, .kt-sheet, .scroll') || { contains: () => false }).contains(e); };
const clear = (e) => { let o = 1; for (let q = e; q && q.nodeType === 1; q = q.parentElement) { const c = getComputedStyle(q); if (c.visibility === 'hidden' || c.display === 'none') return 0; o *= +c.opacity; } return o; };"""
WORDS = "() => { " + SEEN + """ const out = [], T = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (T.nextNode()) { const n = T.currentNode, s = n.textContent.trim(), e = n.parentElement; if (!s || !e || e.closest('script, style, svg, option, noscript, title')) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || b.bottom < 4 || b.top > H - 4 || b.right < 2 || b.left > W - 2 || !top(e, b)) continue; const o = clear(e); if (o < .05) continue; const c = getComputedStyle(e);
    let sc = e; while (sc && sc !== document.body && !/auto|scroll/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement; if (b.bottom > H + 1 || (sc && sc !== document.body && (b.bottom > sc.getBoundingClientRect().bottom + 1 || b.top < sc.getBoundingClientRect().top - 1))) continue; // (half scrolled away)
    // cut: wider than its box, over the edge of the screen, or over the edge of a box that hides what sticks out
    let cut = b.left < -1.5 || b.right > W + 1.5; for (let q = e; q && q !== document.body && !cut; q = q.parentElement) { const k = getComputedStyle(q); if (/hidden|clip/.test(k.overflowX + k.overflowY) && !/scroll|auto/.test(k.overflowX + k.overflowY)) { const p = q.getBoundingClientRect(); if (b.left < p.left - 1.5 || b.right > p.right + 1.5 || (b.bottom - b.height * .24 > p.bottom + 1 && p.height > 0)) cut = true; } }
    out.push([s.slice(0, 36), b.left, b.top, b.width, b.height, c.color, o, parseFloat(c.fontSize), +c.fontWeight, (e.closest('[id]') || {}).id + ' ' + (e.className || e.parentElement.className || e.tagName), cut]); }
  return out; }"""
TOUCH = "() => { " + SEEN + """ return [...document.querySelectorAll('button, a[href], select, input:not([type=hidden]), [role=button]')].map((e) => [e, (e.closest('label') || e).getBoundingClientRect()]).filter(([e, b]) => b.width > 1 && b.height > 1 && b.bottom > 4 && b.top < H - 4 && clear(e) > .05 && !e.disabled && getComputedStyle(e).pointerEvents !== 'none' && top(e, b))
  .filter(([e, b]) => Math.min(b.width, b.height) < 47.4 && b.top >= 0 && b.bottom <= H)
  // what a finger really hits: also a wider invisible edge counts
  .filter(([e, b]) => { const x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2, hit = (X, Y) => X < 0 || Y < 0 || X > W || Y > H || ((t) => t && (t === e || e.contains(t) || (e.closest('label') || e).contains(t)))(document.elementFromPoint(X, Y)); return !(hit(x - 23.4, y) && hit(x + 23.4, y) && hit(x, y - 23.4) && hit(x, y + 23.4)); }).map(([e, b]) => (e.id || e.className || e.tagName).toString().slice(0, 30) + ' «' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 14) + '» ' + Math.round(b.width) + 'x' + Math.round(b.height)); }"""


def lum(a): a = a / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); return a @ np.array([.2126, .7152, .0722])
def look(page, dsf, least=4.5):
    """→ list of lines, empty when all is well."""
    W = page.evaluate(WORDS); bad = []
    page.evaluate("() => { const s = document.createElement('style'); s.id = 'no-words'; s.textContent = '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; transition: none !important }'; document.head.append(s); }"); page.wait_for_timeout(90)
    I = np.asarray(Image.open(io.BytesIO(page.screenshot(timeout=120000))).convert('RGB'), float); page.evaluate("() => document.getElementById('no-words').remove()")
    for s, x, y, w, h, c, o, px, wt, where, cut in W:
        if cut: bad.append(f'CUT «{s}» {where}')
        q = [float(v) for v in c[c.index('(') + 1:-1].replace('/', ',').replace(' ', ',').split(',') if v]; a = (q[3] if len(q) > 3 else 1) * o; x0, y0, x1, y1 = (int(max(0, v * dsf)) for v in (x, y + h * .12, x + w, y + h * .88)); P = I[y0:max(y0 + 1, y1), x0:max(x0 + 1, x1)].reshape(-1, 3)
        if not len(P): continue
        P = P[::max(1, len(P) // 4000)]; f = np.array(q[:3]) * a + P * (1 - a); A, B = lum(f), lum(P); k = (np.maximum(A, B) + .05) / (np.minimum(A, B) + .05); k = float(np.percentile(k, 12)); big = px >= 24 or (px >= 18.6 and wt >= 700)
        if k < (3 if big else least): bad.append(f'PALE {k:.1f} «{s}» {px:.0f}px {where}')
        if px < 10.6: bad.append(f'TINY {px:.1f}px «{s}» {where}')
    return bad + ['SMALL ' + t for t in page.evaluate(TOUCH)]
