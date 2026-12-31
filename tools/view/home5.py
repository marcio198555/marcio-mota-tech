"""The new home screen in every situation: python3 home5.py [quick]; sheet /home/claude/review/v5/_h5.jpg"""
import sys; sys.path.insert(0, '/home/claude/v5')
import gallery as Q
names = []
def one(tag, w=390, h=844, lang='fr-CH', save=None, **st):
    g = Q.G('h5' + tag, w=w, h=h, lang=lang, save=save, **st); g.shot('home', ms=1300)
    hi = g.ev("""(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
      const over = [...document.querySelectorAll('#scr-home .h5 *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1) && !e.closest('.h5-board, .h5-hero, .h5-play'); }).map((e) => e.className || e.tagName).slice(0, 4);
      const cutx = [...document.querySelectorAll('#scr-home .h5 b, #scr-home .h5 small, #scr-home .h5 span')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.children.length === 0 && getComputedStyle(e).overflow === 'hidden').map((e) => e.textContent).slice(0, 5);
      return { stage: r('.h5-stage'), sheet: r('.h5-sheet'), nav: r('.h5-nav'), fit: document.querySelector('#scr-home .h5').className, over, cutx }; })()""")
    print(tag, w, h, lang, hi, g.errs[:3] or ''); names.extend(g.names); g.br.close(); g.pw.stop()
one('a'); one('b', theme='light'); one('c', style='pure'); one('d', style='pure', theme='light', view='3d')
if 'quick' not in sys.argv:
    one('e', w=320, h=568); one('f', w=360, h=640); one('g', w=412, h=915, lang='de-DE'); one('h', lang='ar', save={'level': 137}); one('i', save={'level': 2, 'pics': {}, 'stars': {'1': 3}}); one('j', save={'level': 9, 'pics': {'1': 3}}); one('k', w=320, h=568, style='pure', lang='ru-RU'); one('l', w=800, h=1280); one('m', w=844, h=390); one('n', view='3d', save={'level': 260})
Q.sheet('h5', names, cols=7)
