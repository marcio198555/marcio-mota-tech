"""End-to-end test of Fletch 4.0.1: what the reviews of 4.0 found.
- 3D: a win is kept at the very moment of the win (a player who leaves during the feast has still won); a level that
  is under way comes back as it was; the stars a right name is worth stand above the names; the round buttons of the
  top row touch neither the question nor its tips.
- Flat: the restart button asks on a board that is under way; a harder level shows flames, not the words of the
  difficulty; a win counts although the player leaves while the last arrow still flies.
- The first minute: a brand-new player plays first, and chooses his style and view after his first win, on a page
  with real pictures; a player of 3.x gets that page at once, over his home screen.
- The home screen: « Play » first, then ONE row (the two views, and one button for style and difficulty that opens
  their page; « back » closes that page without a change).
Plays the built game in a phone-sized browser. Exit code 1 on any failure.

Usage: python3 tools/e2e_keep.py   (build first: cd game && npm run build)
"""
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import Game, P3

OUT = tempfile.mkdtemp(prefix='keep-') + '/'
bad = []
G = 'window.__g'


def check(name, ok, more=''):
    print(('  ok   ' if ok else '  FAIL ') + name + ((' ' + str(more)) if more and not ok else ''))
    if not ok:
        bad.append(name)


print('3D: the win is kept at once, a level under way comes back, no overlaps')
def boxes(g, sels):
    return g.js("""(sels) => Object.fromEntries(sels.map((s) => { const e = document.querySelector(s); if (!e) return [s, null]; const r = e.getBoundingClientRect(); return [s, [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), getComputedStyle(e).opacity]]; }))""", sels)
def cross(a, b):
    return a and b and a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]

for style in ('family', 'pure'):
    for (w, h) in ((390, 844), (320, 568)):
        g = Game(width=w, height=h)
        g.open()
        g.save(level=12, born=30)
        g.mode(style=style, view='3d', hard=1)
        g.home(); g.play3d()
        tag = f'{style}-{w}'
        # a blocked arrow: the bubble must not touch the round buttons
        g.js("() => { const p = %s.play; const b = p.board.pieces.map((q) => q.id).find((i) => !p.board.gone[i] && p.board.blocker(i) >= 0); if (b !== undefined) p.tap(b); }" % P3)
        g.wait(500)
        b = boxes(g, ['.box-back', '.box-bulb', '.box-ask', '.box-tip', '.box-level', '.box-count'])
        g.shot(OUT + f'top-{tag}.png')
        for a in ('.box-ask', '.box-tip', '.box-level'):
            for r in ('.box-back', '.box-bulb'):
                check(f'{tag}: {a} clear of {r}', not cross(b[a], b[r]), (b[a], b[r]))
        check(f'{tag}: back inside the screen', b['.box-back'][0] >= 0 and b['.box-back'][1] >= 0)
        # two arrows off: count, stars (family), kept state
        g.tap3d(2)
        g.wait(600)
        st = g.state3d()
        kept = g.js("() => JSON.parse(JSON.stringify(window.__g.store.data.d3))")
        at = kept[style].get('at')
        check(f'{tag}: two arrows off', st['used'] == 2, st)
        check(f'{tag}: board kept after each step', bool(at) and len(at['off']) == 2 and at['blocked'] == 1, at)
        b = boxes(g, ['.box-count', '.box-names', '.box-worth', '.box-name'])
        # (its class, not how far its fade-in has come: a machine that draws 3D with its processor takes its time)
        shown = g.js("() => document.querySelector('.box-count').classList.contains('on')")
        check(f'{tag}: count in sight', shown and b['.box-count'] and 0 <= b['.box-count'][1] and b['.box-count'][3] <= h, b['.box-count'])
        if style == 'family':
            n = g.js("() => document.querySelectorAll('.box-worth i.got').length")
            check(f'{tag}: three stars shown above the names', n == 3 and b['.box-worth'] and b['.box-worth'][1] >= 0, (n, b['.box-worth']))
            check(f'{tag}: count clear of the names', not cross(b['.box-count'], b['.box-name']), (b['.box-count'], b['.box-name']))
        g.shot(OUT + f'two-{tag}.png')
        # leave and come back: the same board, two arrows gone
        g.js("() => window.__g.back()")
        g.wait(700)
        check(f'{tag}: home after back', g.js("() => !document.querySelector('.box-page')"))
        g.play3d()
        st2 = g.state3d()
        check(f'{tag}: the level came back as it was', st2['used'] == 2 and st2['left'] == st['left'], st2)
        if style == 'family':
            check(f'{tag}: names shown again', g.js("() => document.querySelectorAll('.box-name').length") == 3)
        g.shot(OUT + f'back-{tag}.png')
        # win, and leave at once: the level must be counted
        lvl = g.js("(s) => window.__g.store.data.d3[s].level", style)
        if style == 'family':
            g.js("() => { const q = %s; q.guess(q.riddle.key, document.querySelector('.box-name')); }" % P3)
        else:
            left = st2['left']
            while left and left > 0:
                left = g.tap3d(1, gap=60)
        g.wait(120)
        g.js("() => window.__g.back()")
        g.wait(700)
        d3 = g.js("(s) => JSON.parse(JSON.stringify(window.__g.store.data.d3[s]))", style)
        check(f'{tag}: win kept although the player left during the feast', d3['level'] == lvl + 1 and not d3.get('at'), d3)
        check(f'{tag}: no errors', not g.errors, g.errors[:3])
        g.close()

print('flat boards: restart asks, flames, a win counts on a quick exit')
g = Game(width=390, height=844)
g.open()
g.save(level=60, born=30)
g.mode(style='family', view='2d', hard=1)
g.home()
# --- restart asks
g.begin2d(12)
left0 = g.js("() => %s.play.board.arrows.filter(Boolean).length" % G)
g.tap_free(4)
g.wait(900)
g.page.tap('#b-restart'); g.wait(400)
check('restart: a question comes', g.js("() => !!document.querySelector('.modal:not(.hidden) , .modal-box')") and g.js("() => %s.ui.modalOpen" % G))
txt = g.js("() => (document.querySelector('.modal-box') || document.querySelector('.modal'))?.innerText || ''")
check('restart: the question says so', 'Recommencer' in txt and 'Continuer' in txt, txt[:80])
g.js("() => { const b = [...document.querySelectorAll('.modal button, .modal-box button')].find((x) => x.textContent.trim() === 'Continuer'); b.click(); }")
g.wait(400)
check('restart: « Continuer » keeps the board', g.js("() => %s.play.gone.length" % G) == 4)
g.page.tap('#b-restart'); g.wait(400)
g.js("() => { const b = [...document.querySelectorAll('.modal button, .modal-box button')].find((x) => x.textContent.trim() === 'Recommencer'); b.click(); }")
g.wait(900)
check('restart: « Recommencer » starts again', g.js("() => %s.play.gone.length" % G) == 0, g.js("() => %s.play.gone.length" % G))
# a fresh board restarts at once (no question)
g.tap_free(1); g.wait(500)
g.page.tap('#b-restart'); g.wait(500)
check('restart: a board hardly begun restarts at once', not g.js("() => %s.ui.modalOpen" % G) and g.js("() => %s.play.gone.length" % G) == 0)
# --- flames
for n in (12, 25, 30, 55, 60):
    g.begin2d(n); g.wait(300)
    tag = g.js("() => { const e = document.querySelector('#h-tag'); return { cls: e.className, n: e.querySelectorAll('svg').length, text: e.textContent.trim(), label: e.getAttribute('aria-label') }; }")
    cls = g.js("() => %s.play.level.difficulty" % G)
    want = 2 if cls == 'expert' else 1 if cls == 'hard' else 0
    check(f'flames: level {n} ({cls})', tag['n'] == want and tag['text'] == '' and (want == 0 or tag['label']), tag)
# --- the win counts although the player leaves while the last arrow flies
for wait in (0, 100, 300):
    lvl = g.js("() => %s.store.data.level" % G)
    g.begin2d(lvl); g.wait(300)
    # all arrows but the last, slowly; the last one and « back » at once
    g.js("""async () => { const p = window.__g.play; for (;;) { const left = p.board.arrows.filter(Boolean).length; if (left <= 1) break; const h = p.board.bestHint(); window.__g.tap(h); await new Promise((r) => setTimeout(r, 60)); } }""")
    g.wait(700)
    g.js("() => { const p = window.__g.play; window.__g.tap(p.board.bestHint()); }")
    if wait: g.wait(wait)
    g.js("() => window.__g.back()")
    g.wait(600)
    s = g.js("() => { const s = window.__g.store.data; return { level: s.level, stars: s.stars[String(s.level - 1)] || 0, runs: s.runs.length }; }")
    check(f'quick back after {wait} ms: level {lvl} counted', s['level'] == lvl + 1 and s['stars'] >= 1, s)
    check(f'quick back after {wait} ms: home is shown', g.js("() => %s.ui.current" % G) == 'home')
check('no errors', not g.errors, g.errors[:3])
g.close()

print('the first minute: play first, choose after the first win')
def fresh(g):
    g.page.goto(g.url('ads=off&debug&choose'))
    g.page.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
    g.wait(1200)
def win_heart(g):
    g.js("""async () => { const p = window.__g.play; for (;;) { const left = p.board.arrows.filter(Boolean).length; if (!left) break; window.__g.tap(p.board.bestHint()); await new Promise((r) => setTimeout(r, 90)); } }""")
    g.page.wait_for_function("() => window.__g.ui.modalOpen", timeout=30000)
    g.wait(900)
def main_button(g):
    g.js("() => { const b = document.querySelector('.modal .btn.primary, .modal-box .btn.primary, .modal button.primary'); b.click(); }")

# (a) brand-new: the board first, the page after the first win, then level 1
g = Game(width=390, height=844)
fresh(g)
st = g.js("() => ({ cur: %s.ui.current, kind: %s.play && %s.play.kind, page: !!document.querySelector('.mode-page') })" % (G, G, G))
check('new player: the game opens on a board, no page in front', st['cur'] == 'game' and st['kind'] == 'picture' and not st['page'], st)
g.shot(OUT + 'first-0.png')
win_heart(g)
g.shot(OUT + 'first-1-win.png')
main_button(g); g.wait(700)
check('new player: the page of the choice comes after the first win', g.js("() => !!document.querySelector('.mode-page.two')"))
g.shot(OUT + 'first-2-page.png')
imgs = g.js("() => [...document.querySelectorAll('.mode-page.two .mode-card i')].map((i) => getComputedStyle(i).backgroundImage)")
check('page: four real pictures', len(imgs) == 4 and all('assets/ui/mode-' in x for x in imgs), imgs)
ok = g.js("""async () => { const urls = [...document.querySelectorAll('.mode-page.two .mode-card i')].map((i) => getComputedStyle(i).backgroundImage.slice(5, -2)); const r = await Promise.all(urls.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im.naturalWidth); im.onerror = () => res(0); im.src = u; }))); return r; }""")
check('page: the pictures load', all(w == 400 for w in ok), ok)
g.page.tap('.mode-card.v3d'); g.wait(300)
imgs3 = g.js("() => [...document.querySelectorAll('.mode-page.two .mode-card i')].map((i) => getComputedStyle(i).backgroundImage.split('mode-')[1].split('.')[0])")
check('page: with 3D chosen the styles show their 3D look', imgs3[:2] == ['3d-pure', '3d-family'], imgs3)
g.shot(OUT + 'first-3-page3d.png')
g.page.tap('.mode-card.v2d'); g.wait(200)
g.page.tap('.mode-go'); g.wait(1500)
st = g.js("() => ({ cur: %s.ui.current, kind: %s.play && %s.play.kind, n: %s.play && %s.play.n, page: !!document.querySelector('.mode-page'), style: %s.store.data.settings.style, view: %s.store.data.settings.view })" % (G, G, G, G, G, G, G))
check('new player: after the choice level 1 begins', st['kind'] == 'level' and st['n'] == 1 and not st['page'] and st['style'] == 'family' and st['view'] == '2d', st)
g.shot(OUT + 'first-4-level1.png')
check('(a) no errors', not g.errors, g.errors[:3]); g.close()

# (b) the same, 3D chosen: the first egg opens
g = Game(width=390, height=844)
fresh(g); win_heart(g); main_button(g); g.wait(600)
g.page.tap('.mode-card.v3d'); g.wait(200); g.page.tap('.mode-go')
g.page.wait_for_selector('.box-page', timeout=30000)
g.page.wait_for_function('%s && %s.play && %s.play.open' % (P3, P3, P3), timeout=120000)
check('new player who chooses 3D: the first egg opens', g.js("() => window.__g.store.data.settings.view") == '3d')
g.js("() => window.__g.back()"); g.wait(900)
check('back from the egg: home, no page again', g.js("() => window.__g.ui.current") == 'home' and not g.js("() => !!document.querySelector('.mode-page')"))
check('(b) no errors', not g.errors, g.errors[:3]); g.close()

# (c) brand-new who leaves his first board: the page comes over the home screen; pure and flat chosen: home in the plain look
g = Game(width=390, height=844)
fresh(g)
g.js("() => window.__g.back()"); g.wait(900)
check('new player who leaves the first board: the page comes over home', g.js("() => window.__g.ui.current") == 'home' and g.js("() => !!document.querySelector('.mode-page.two')"))
g.page.tap('.mode-card.pure'); g.wait(200); g.page.tap('.mode-go'); g.wait(900)
st = g.js("() => ({ cur: window.__g.ui.current, style: window.__g.store.data.settings.style, page: !!document.querySelector('.mode-page') })")
check('pure chosen there: home in the plain look', st == {'cur': 'home', 'style': 'pure', 'page': False}, st)
check('(c) no errors', not g.errors, g.errors[:3]); g.close()

# (d) a player of 3.x (level 12, nothing chosen): the page at once, over home
g = Game(width=390, height=844)
g.page.goto(g.url('ads=off&debug'))
g.page.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
g.js("() => { const d = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /fletch|arrows|save/i.test(k)) || '') || 'null'); return d ? Object.keys(d).length : 0; }")
g.save(level=12, born=30)
g.js("() => { delete window.__g.store.data.settings.style; delete window.__g.store.data.settings.view; window.__g.store.flush(); }")
g.page.goto(g.url('ads=off&debug&choose'))
g.page.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000); g.wait(1200)
st = g.js("() => ({ cur: window.__g.ui.current, page: !!document.querySelector('.mode-page.two'), level: window.__g.store.data.level })")
check('player of 3.x: the page at once, over his home screen', st == {'cur': 'home', 'page': True, 'level': 12}, st)
g.page.tap('.mode-go'); g.wait(900)
st = g.js("() => ({ cur: window.__g.ui.current, page: !!document.querySelector('.mode-page'), style: window.__g.store.data.settings.style })")
check('player of 3.x: after the choice his home screen', st == {'cur': 'home', 'page': False, 'style': 'family'}, st)
check('(d) no errors', not g.errors, g.errors[:3]); g.close()

print('the home screen and the page of style and difficulty')
def rects(g):
    return g.js("""() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }; const h = document.querySelector('#scr-home .home'); return { play: r('#a-play'), mode: r('#a-mode'), chip: r('#a-tune'), seg: r('#a-mode .seg'), last: r('.home-actions > :last-child'), home: [h.clientWidth, h.clientHeight, h.scrollHeight], chipText: document.querySelector('#a-tune span').textContent, cut: (() => { const s = document.querySelector('#a-tune span'); return s.scrollWidth > s.clientWidth + 1; })(), fit: [...h.classList].filter((c) => /^fit/.test(c)) }; }""")
for (w, h, lang, style) in ((390, 844, 'fr', 'family'), (390, 844, 'fr', 'pure'), (360, 640, 'de', 'family'), (320, 568, 'ru', 'family'), (320, 568, 'ja', 'pure'), (412, 915, 'es', 'family')):
    g = Game(width=w, height=h, lang=lang)
    g.open()
    g.save(level=12, born=30, lang=lang)
    g.mode(style=style, view='2d', hard=1)
    g.wait(500)
    r = rects(g)
    tag = f'{w}x{h}-{lang}-{style}'
    check(f'{tag}: Play stands above the row of modes', r['play'] and r['mode'] and r['play'][3] <= r['mode'][1] + 1, (r['play'], r['mode']))
    check(f'{tag}: the row is one line (views + one button)', r['seg'] and r['chip'] and abs(r['seg'][1] - r['chip'][1]) <= 4 and r['seg'][2] <= r['chip'][0] + 1, (r['seg'], r['chip']))
    check(f'{tag}: the words of the button are whole', not r['cut'], r['chipText'])
    check(f'{tag}: everything ends inside the screen', r['last'][3] <= h + 1, (r['last'], r['fit']))
    # the page opened from the row
    g.page.tap('#a-tune'); g.wait(500)
    q = g.js("""() => { const p = document.querySelector('.mode-page.two.panel'); if (!p) return null; const go = p.querySelector('.mode-go').getBoundingClientRect(); const hd = [...p.querySelectorAll('.mode-hard button')]; return { more: p.scrollHeight - p.clientHeight, goBottom: Math.round(go.bottom), goText: p.querySelector('.mode-go').textContent, hard: hd.map((b) => b.textContent), cut: hd.some((b) => b.scrollWidth > b.clientWidth + 1), on: p.querySelector('.mode-hard .on')?.dataset.v }; }""")
    check(f'{tag}: the page opens with the difficulty', bool(q) and len(q['hard']) == 4 and q['on'] == '1', q)
    if q:
        check(f'{tag}: the page fits, button in sight', q['more'] <= 1 and q['goBottom'] <= h, q)
        check(f'{tag}: no word of the difficulty is cut', not q['cut'], q['hard'])
    other = 'pure' if style == 'family' else 'family'
    g.page.tap(f'.mode-page.two .mode-card.{other}'); g.wait(150)
    g.page.tap('.mode-hard [data-v="3"]'); g.wait(150)
    g.page.tap('.mode-go'); g.wait(800)
    st = g.js("() => ({ style: window.__g.store.data.settings.style, hard: window.__g.store.data.settings.hard, view: window.__g.store.data.settings.view, cur: window.__g.ui.current, page: !!document.querySelector('.mode-page'), egg: !!document.querySelector('.box-page') })")
    check(f'{tag}: OK keeps the choice and returns home', st == {'style': other, 'hard': 3, 'view': '2d', 'cur': 'home', 'page': False, 'egg': False}, st)
    # back closes it without a change
    g.page.tap('#a-tune'); g.wait(400)
    g.page.tap('.mode-hard [data-v="0"]'); g.wait(100)
    g.js("() => window.__g.back()"); g.wait(400)
    st = g.js("() => ({ hard: window.__g.store.data.settings.hard, page: !!document.querySelector('.mode-page') })")
    check(f'{tag}: « back » closes the page and changes nothing', st == {'hard': 3, 'page': False}, st)
    # the two views in the row still work
    g.page.tap('#a-mode [data-v="3d"]'); g.wait(500)
    check(f'{tag}: 3D chosen in the row', g.js("() => window.__g.store.data.settings.view") == '3d')
    g.page.tap('#a-mode [data-v="2d"]'); g.wait(400)
    check(f'{tag}: no errors', not g.errors, g.errors[:3])
    g.close()

print('FAILED: %d' % len(bad) if bad else 'ALL OK')
for n in bad:
    print('  ' + n)
sys.exit(1 if bad else 0)
