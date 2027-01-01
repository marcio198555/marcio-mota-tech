"""End-to-end test of Fletch 4.0.1: what the reviews of 4.0 found.
- 3D: a win is kept at the very moment of the win (a player who leaves during the feast has still won); a level that
  is under way comes back as it was; the stars a right name is worth stand above the names; the round buttons of the
  top row touch neither the question nor its tips.
- Flat: the restart button asks on a board that is under way; a harder level shows flames, not the words of the
  difficulty; a win counts although the player leaves while the last arrow still flies.
- The first minute: a brand-new player plays first; after his first win he chooses his style (two pictures, one tap);
  after his third level the 3D is shown to him once. A player of 3.x gets the whole page (style and view) at once,
  over his home screen.
- Second round of reviews: the win second (restart and pause do nothing in it), one kept 3D board per difficulty,
  slips before the first arrow are kept, fairer stars in the egg, names that never break inside a word, a second tap
  on « OK » that does not go through.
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


def sp(s):
    """4.0.2: French texts keep their « ? ! : » on the line with a no-break space: compared as ordinary spaces."""
    return (s or '').replace('\u00a0', ' ')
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
        # (5.0: .box-level is one bar under both round buttons: what must stay clear of them is what stands in it)
        b = boxes(g, ['.box-back', '.box-bulb', '.box-ask', '.box-tip', '.box-title', '.box-now', '.box-count'])
        g.shot(OUT + f'top-{tag}.png')
        for a in ('.box-ask', '.box-tip', '.box-title', '.box-now'):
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
        b = boxes(g, ['.box-count', '.box-names', '.box-name'])
        # (its class, not how far its fade-in has come: a machine that draws 3D with its processor takes its time)
        shown = g.js("() => document.querySelector('.box-count').classList.contains('on')")
        check(f'{tag}: count in sight', shown and b['.box-count'] and 0 <= b['.box-count'][1] and b['.box-count'][3] <= h, b['.box-count'])
        if style == 'family':
            # 4.0.2: the stars stand beside the level at the top (one row, not a second one above the names)
            n = g.js("() => [document.querySelectorAll('.box-level .box-now i').length, document.querySelectorAll('.box-level .box-now i.got').length, document.querySelectorAll('.box-worth').length]")
            check(f'{tag}: three stars beside the level, no second row above the names', n[0] == 3 and 1 <= n[1] <= 3 and n[2] == 0, n)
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
    tag = g.js("() => { const e = document.querySelector('#h-tag'); return { cls: e.className, n: e.querySelectorAll('img[src$=\"/flame.webp\"]').length, text: e.textContent.trim(), label: e.getAttribute('aria-label') }; }")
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
    # a card that teaches a new kind of arrow may be up (taps made by the test go past it): a player closes it first
    g.js("() => { const u = window.__g.ui; if (u.modalOpen) u.closeModal(true); }"); g.wait(300)
    g.js("() => { const p = window.__g.play; window.__g.tap(p.board.bestHint()); }")
    if wait: g.wait(wait)
    g.js("() => window.__g.back()")
    g.wait(600)
    s = g.js("() => { const s = window.__g.store.data; return { level: s.level, stars: s.stars[String(s.level - 1)] || 0, runs: s.runs.length }; }")
    check(f'quick back after {wait} ms: level {lvl} counted', s['level'] == lvl + 1 and s['stars'] >= 1, s)
    check(f'quick back after {wait} ms: home is shown', g.js("() => %s.ui.current" % G) == 'home')
check('no errors', not g.errors, g.errors[:3])
g.close()

print('the first minute: two tiny levels, the heart, the style, and the 3D is shown after the fifth level')
def fresh(g):
    g.page.goto(g.url('ads=off&debug&choose'))
    g.page.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
    g.wait(1200)
SOLVE = """async () => { const g = window.__g; const p = g.play; for (;;) { const left = p.board.arrows.filter(Boolean).length; if (!left || g.play !== p) break; g.tap(p.board.bestHint()); await new Promise((r) => setTimeout(r, 110)); } }"""
def win_heart(g):
    g.js(SOLVE)
    g.page.wait_for_function("() => window.__g.ui.modalOpen", timeout=30000)
    g.wait(900)
def main_button(g):
    g.js("() => document.querySelector('#sheet .mbtn.primary').click()")
def first(g):
    return g.js("() => ({ cur: %s.ui.current, kind: %s.play && %s.play.kind, n: %s.play && %s.play.n, page: !!document.querySelector('.mode-page:not(.gone)'), lone: !!document.querySelector('.mode-page.lone'), modal: %s.ui.modalOpen, style: %s.store.data.settings.style, view: %s.store.data.settings.view || '2d', seen: !!%s.store.data.seen.offer3d })" % ((G,) * 9))
def next_level(g, n):
    g.js(SOLVE)
    g.page.wait_for_function("() => window.__g.play && window.__g.play.n === %d && !window.__g.play.done" % n, timeout=30000)
    g.wait(400)

def to_page(g):
    """A new player's way to the page of his style: level 1, level 2, the heart that comes by itself, its dialog, « Continuer »."""
    next_level(g, 2)
    g.js(SOLVE)
    g.page.wait_for_function("() => window.__g.play && window.__g.play.kind === 'picture' && !window.__g.play.done", timeout=30000); g.wait(900)
    win_heart(g)
    main_button(g); g.wait(700)
def to_offer(g):
    """From level 3 to the question about the 3D: level 3, level 4, the second picture left for later, level 5."""
    next_level(g, 4)
    g.js(SOLVE)
    g.page.wait_for_function("() => window.__g.play && window.__g.play.kind === 'picture' && !window.__g.play.done", timeout=30000); g.wait(900)
    g.page.click('#b-skip')
    g.page.wait_for_function("() => window.__g.play && window.__g.play.kind === 'level' && window.__g.play.n === 5 && !window.__g.play.done", timeout=30000); g.wait(500)
    g.js(SOLVE)
    g.page.wait_for_function("() => window.__g.ui.modalOpen", timeout=30000); g.wait(700)

# (a) brand-new (4.0.2): level 1 first, a tiny board; level 2; the heart comes by itself; then the style (two pictures,
#     one tap); levels 3 to 5 (the second picture between them); then the 3D is shown once; « later » goes on flat
g = Game(width=390, height=844)
fresh(g)
st = first(g)
check('new player: the game opens on level 1, no page in front', st['cur'] == 'game' and st['kind'] == 'level' and st['n'] == 1 and not st['page'] and not st['modal'], st)
name = g.js("() => document.getElementById('h-name').textContent.trim()")
small = g.js("() => [window.__g.play.total, window.__g.play.level.w, window.__g.play.level.h, Math.round(window.__g.view.cell)]")
check('new player: « Niveau 1 », a tiny board with big arrows', name == 'Niveau 1' and small[0] <= 6 and small[3] >= 60, [name, small])
check('new player: one line of text and a hand on a free arrow', g.js("() => document.getElementById('banner').textContent.trim() !== '' && window.__g.view.pointer === true"))
g.shot(OUT + 'first-0.png')
next_level(g, 2)
st = first(g)
check('level 2 comes by itself, no question', not st['modal'] and not st['page'] and st['n'] == 2, st)
g.js(SOLVE)
g.page.wait_for_function("() => window.__g.play && window.__g.play.kind === 'picture' && !window.__g.play.done", timeout=30000); g.wait(900)
st = first(g)
name = g.js("() => document.getElementById('h-name').textContent.trim()")
check('after level 2 the heart comes by itself: « Image mystère », in the meadow, no dialog', st['kind'] == 'picture' and st['n'] == 1 and not st['modal'] and name == 'Image mystère' and g.js("() => window.__g.play.firstEver === true"), [st, name])
g.shot(OUT + 'first-0b-heart.png')
win_heart(g)
g.shot(OUT + 'first-1-win.png')
btn = g.js("() => [...document.querySelectorAll('#sheet .mbtn')].map((b) => b.textContent.trim())")
check('the heart is won: the way to level 3 first', btn[:1] == ['Niveau 3'], btn)
main_button(g); g.wait(900)
st = first(g)
check('two boards lie between the heart and the next question', not st['page'] and st['n'] == 3, st)
g.js("() => { __g.store.data.level = 5; __g.begin('level', 3, 0); }"); g.wait(600)
g.js(SOLVE); g.page.wait_for_function("() => window.__g.play && window.__g.play.n === 4 && !window.__g.play.done", timeout=30000); g.wait(900)
g.js(SOLVE)
g.page.wait_for_function("() => !!document.querySelector('.mode-page:not(.gone)')", timeout=30000); g.wait(900)
st = first(g)
check('new player: the page of his style comes two boards after the heart', st['lone'], st)
cards = g.js("() => [...document.querySelectorAll('.mode-page .mode-card')].map((c) => [c.dataset.v, getComputedStyle(c.querySelector('i')).backgroundImage.split('/').pop().replace('\")', ''), c.classList.contains('on'), getComputedStyle(c).opacity])")
# 5.0: a third card leads to the game for the littlest ones
check('page: the cards (family first), a real picture on each, none chosen, none dimmed', [c[0] for c in cards] == ['family', 'pure', 'little'] and [c[1] for c in cards] == ['style-family.webp', 'style-pure.webp', 'game-little.webp'] and not any(c[2] for c in cards) and all(c[3] == '1' for c in cards), cards)
check('page: no view to choose, no button to press', g.js("() => !document.querySelector('.mode-page .mode-go') && !document.querySelector('.mode-page .v3d')"))
ok = g.js("""async () => { const urls = [...document.querySelectorAll('.mode-page .mode-card i')].map((i) => getComputedStyle(i).backgroundImage.slice(5, -2)); const r = await Promise.all(urls.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im.naturalWidth); im.onerror = () => res(0); im.src = u; }))); return r; }""")
check('page: the pictures load', len(ok) == 3 and min(ok) >= 360, ok)
g.shot(OUT + 'first-2-page.png')
g.js("() => { const c = document.querySelectorAll('.mode-page .mode-card'); c[0].click(); c[1].click(); }")  # two fingers: one answer
g.wait(1500)
st = first(g)
check('one tap: family, flat, level 3 begins, the page is gone', st['kind'] == 'level' and st['n'] == 3 and not st['page'] and st['style'] == 'family' and st['view'] == '2d' and not st['seen'], st)
g.shot(OUT + 'first-3-level3.png')
to_offer(g)
st = first(g)
check('after level 5 the 3D is shown: a picture, a question', st['modal'] and st['seen'] and g.js("() => !!document.querySelector('#sheet .offer3d-art')"), st)
txt = g.js("() => ({ title: document.querySelector('#sheet h2').textContent, body: document.querySelector('#sheet p').textContent, tag: document.querySelector('#sheet .offer3d-art i').textContent, btn: [...document.querySelectorAll('#sheet .mbtn')].map((b) => b.textContent.trim()), img: getComputedStyle(document.querySelector('#sheet .offer3d-art')).backgroundImage.split('/').pop().replace('\")', '') })")
check('its words (family, French; 4.0.2: the button says that it is one egg to try)', sp(txt['title']) == 'Qui est dans l’œuf ?' and txt['btn'] == ['Essayer un œuf', 'Plus tard'] and '3D' in txt['tag'] and txt['img'] == 'mode-3d-family.webp', txt)
g.shot(OUT + 'first-4-offer.png')
g.js("() => document.querySelectorAll('#sheet .mbtn')[1].click()")
g.page.wait_for_function("() => window.__g.play && window.__g.play.n === 6 && !window.__g.play.done", timeout=30000); g.wait(500)
st = first(g)
check('« later »: level 6 begins, flat', st['n'] == 6 and st['view'] == '2d' and not st['modal'], st)
g.js(SOLVE); g.wait(4000)
check('it is never shown again', not g.js("() => !!document.querySelector('.modal:not(.hidden) #sheet .offer3d-art')"))
check('(a) no errors', not g.errors, g.errors[:3]); g.close()

# (a2) he leaves his first board (pause, home), chooses his style on the page that comes, and plays from the home
#      screen: level 1, level 2, then the heart comes by itself, in the meadow (not in the painter's room)
g = Game(width=390, height=844)
fresh(g)
g.page.tap('#b-pause'); g.wait(900)
g.js("() => window.__g.back()"); g.wait(1200)
st = first(g)
check('first board left: the home screen, and the page of his style over it', st['cur'] == 'home' and st['lone'], st)
g.js("() => document.querySelector('.mode-page:not(.gone) .mode-card').click()"); g.wait(1500)
g.page.tap('#a-play'); g.wait(1200)
st = first(g)
check('« Play » gives level 1', st['kind'] == 'level' and st['n'] == 1 and st['style'] == 'family', st)
next_level(g, 2)
g.js(SOLVE)
for _ in range(60):
    st = first(g)
    if st['kind'] == 'picture' or st['cur'] != 'game':
        break
    g.wait(300)
g.wait(900)
st = first(g)
name = g.js("() => document.getElementById('h-name').textContent.trim()")
check('level 2 won: the heart comes by itself', st['kind'] == 'picture' and st['n'] == 1, st)
check('and it is in the meadow, « Image mystère »', name == 'Image mystère' and g.js("() => window.__g.play && window.__g.play.firstEver === true"), name)
g.shot(OUT + 'first-back.png')
win_heart(g)
btn = g.js("() => [...document.querySelectorAll('#sheet .mbtn')].map((b) => b.textContent.trim())")
main_button(g); g.wait(1500)
st = first(g)
check('his style is chosen already: after the heart level 3 comes, no page', st['kind'] == 'level' and st['n'] == 3 and not st['page'], [st, btn])
check('(a2) no errors', not g.errors, g.errors[:3]); g.close()

# (a3) 4.0.2, found by a reviewer who played: he leaves at the moment the heart has come (the house in the strip):
#      the heart is not lost: it comes again after his next level; « later » on it is his own word: then it waits in
#      the album and the levels go on
g = Game(width=390, height=844)
fresh(g)
next_level(g, 2)
g.js(SOLVE)
g.page.wait_for_function("() => window.__g.play && window.__g.play.kind === 'picture' && !window.__g.play.done", timeout=30000); g.wait(900)
g.page.tap('#b-pause'); g.wait(600)
g.page.tap('#strip [data-do="home"]'); g.wait(1200)
st = first(g)
check('heart left by the house: home, and the page of his style', st['cur'] == 'home' and st['lone'], st)
g.js("() => document.querySelector('.mode-page:not(.gone) .mode-card').click()"); g.wait(1500)
g.page.tap('#a-play'); g.wait(1200)
st = first(g)
check('« Play » gives level 3', st['kind'] == 'level' and st['n'] == 3, st)
g.js(SOLVE)
g.page.wait_for_function("() => window.__g.play && !window.__g.play.done && (window.__g.play.kind === 'picture' || window.__g.play.n === 4)", timeout=30000); g.wait(900)
st = first(g)
check('after level 3 the heart comes again by itself', st['kind'] == 'picture' and st['n'] == 1 and not st['modal'], st)
g.page.click('#b-skip')
g.page.wait_for_function("() => window.__g.play && window.__g.play.kind === 'level' && window.__g.play.n === 4 && !window.__g.play.done", timeout=30000); g.wait(500)
check('« later » on the heart: level 4, and that word is kept', g.js("() => window.__g.store.data.seen.picLater") is True)
g.js(SOLVE)
g.page.wait_for_function("() => window.__g.play && !window.__g.play.done && (window.__g.play.kind === 'picture' || window.__g.play.n === 5)", timeout=30000); g.wait(900)
st = first(g)
check('after « later » the heart does not come again: level 5', st['kind'] == 'level' and st['n'] == 5, st)
check('(a3) no errors', not g.errors, g.errors[:3]); g.close()

# (a4) 4.0.2, found by the same reviewer: the plain style has a tune without a title: nothing like « ♪ tune.pure » is
#      written under the bar after a win (and no text of the game is missing: the page would say so in its log)
g = Game(width=390, height=844)
g.open(); g.save(level=14, born=30)
g.mode(style='pure', view='2d', hard=1); g.home()
g.js("() => { const s = window.__g.store.data.seen; s.peekTold = 3; s.peek = true; s.blocked = true; s.zoom = true; s.lock = s.bomb = s.fog = true; s.flames = 9; }")
g.begin2d(14); g.wait(700)
seen = []
g.js(SOLVE)
for _ in range(40):
    seen.append(g.js("() => document.getElementById('h-note').textContent"))
    if g.js("() => window.__g.play && window.__g.play.n === 15 && !window.__g.play.done"):
        break
    g.wait(250)
for _ in range(8):
    g.wait(250); seen.append(g.js("() => document.getElementById('h-note').textContent"))
check('plain style, a level won: no raw name of a text on the screen', not any('tune.' in x or '.pure' in x for x in seen), sorted(set(seen)))
check('(a4) no errors (a missing text is one)', not g.errors, g.errors[:3]); g.close()

# (a5) 4.0.2, third round, found by the reviewer who played by day:
#      - the heart that comes again after level 4 or 5 is still the « mystery picture » in the meadow, not « Image 1 »;
#      - a long name on a guess button keeps its padding and is broken between its words (« Une / grenouille », never
#        « Une gre- / nouille », never from edge to edge), in French and in German, at 390 and at 360 px;
#      (5.0: the row of eggs is no longer on the home screen, so the check of its colour by day is gone with it.)
g = Game(width=390, height=844)
g.open(); g.save(level=6, born=30, wins=5, pics={'2': 2})  # the second picture is painted, the heart is not
g.js("() => window.__g.begin('picture', 1, 0)"); g.wait(900)
h = g.js("() => ({ title: document.getElementById('h-name').textContent.trim(), first: window.__g.play.firstEver === true })")
check('(a5) the heart, not painted yet, at level 6: still « Image mystère », in the meadow', h == {'title': 'Image mystère', 'first': True}, h)
g.close()
# (5.0: a name has its picture above it, so only the lines of its words are counted)
FIT = """() => [...document.querySelectorAll('.box-names .box-name')].map((b) => { const rc = [], w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (!w.currentNode.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(w.currentNode); rc.push(...r.getClientRects()); } const c = getComputedStyle(b);
  return { t: b.textContent, lines: new Set(rc.map((x) => Math.round(x.top))).size, widest: Math.max(...rc.map((x) => x.width)), room: b.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), px: parseFloat(c.fontSize) }; })"""
for (w, h, lang) in ((390, 844, 'fr'), (360, 740, 'fr'), (360, 740, 'de')):
    g = Game(width=w, height=h, lang=lang)
    g.open(); g.save(level=14, born=30, lang=lang)
    g.js("() => { window.__g.change({ theme: 'light', clock: false }); window.__g.store.data.d3.family.level = 1; }")
    g.mode(style='family', view='3d', hard=1); g.home()
    g.play3d(); g.wait(1200); g.tap3d(1); g.wait(1500)
    fit = g.js(FIT)
    check('(a5) %s, %d px: every name has its padding (three names)' % (lang, w), len(fit) == 3 and all(f['widest'] <= f['room'] + 0.6 and f['lines'] <= 2 and f['px'] >= 13 for f in fit), fit)
    check('(a5) %s, %d px: no name of two words is broken inside a word' % (lang, w), not any('\u00ad' in f['t'] for f in fit if ' ' in f['t']), [f['t'] for f in fit])
    check('(a5) %s, %d px: no errors' % (lang, w), not g.errors, g.errors[:3]); g.close()

# (b) the plain style, and « Play » in the question: the first ball opens; back leads home, nothing asks again
g = Game(width=390, height=844)
fresh(g); to_page(g)
g.js("() => document.querySelector('.mode-page .mode-card.pure').click()"); g.wait(1500)
st = first(g)
check('plain chosen: level 3 in the plain look', st['style'] == 'pure' and st['n'] == 3 and st['view'] == '2d', st)
to_offer(g)
txt = g.js("() => [document.querySelector('#sheet h2').textContent, getComputedStyle(document.querySelector('#sheet .offer3d-art')).backgroundImage.split('/').pop().replace('\")', '')]")
check('plain: the question shows the ball and its crystal', txt == ['Libère le cristal', 'mode-3d-pure.webp'], txt)
main_button(g)
g.page.wait_for_selector('.box-page', timeout=30000)
g.page.wait_for_function('%s && %s.play && %s.play.open' % (P3, P3, P3), timeout=180000)
check('« Play »: the first ball stands; it is a try-out: the view of the player is still the flat one', first(g)['view'] == '2d')
stars = g.js("() => document.querySelectorAll('.box-level .box-now i.got').length")
check('4.0.2: the three stars stand beside the level from the first second', stars == 3, stars)
g.js("() => window.__g.back()"); g.wait(900)
st = first(g)
check('back from the try-out: the home screen of the FLAT game, no page, no question', st['cur'] == 'home' and st['view'] == '2d' and not st['page'] and not st['modal'], st)
home = g.js("() => ({ play: document.querySelector('#a-play small').textContent, on: [...document.querySelectorAll('#a-mode .h5-seg .on')].map((b) => b.dataset.v), nudge: !!document.querySelector('#a-mode .h5-seg [data-v=\"3d\"].nudge') })")
check('there « Play » names level 6, 2D is on, and the button « 3D » glows', '6' in home['play'] and home['on'] == ['2d'] and home['nudge'], home)
g.js("() => window.__g.showHome()"); g.wait(500)
check('the glow is for that one return only', not g.js("() => !!document.querySelector('#a-mode .h5-seg .nudge')"))
check('(b) no errors', not g.errors, g.errors[:3]); g.close()

# (b2) the try-out that pleases: the player wins his first egg and goes on to the next one: the 3D becomes his view
g = Game(width=390, height=844)
fresh(g); to_page(g)
g.js("() => document.querySelector('.mode-page .mode-card.family').click()"); g.wait(1500)
to_offer(g)
main_button(g)
g.page.wait_for_selector('.box-page', timeout=30000)
g.page.wait_for_function('%s && %s.play && %s.play.open' % (P3, P3, P3), timeout=180000)
stars = g.js("() => document.querySelectorAll('.box-level .box-now i.got').length")
check('4.0.2: the egg shows its three stars before the first arrow', stars == 3, stars)
g.tap3d(1); g.wait(600)
g.js("() => { const q = %s; q.guess(q.riddle.key, [...document.querySelectorAll('.box-name')].find((b) => !b.disabled)); }" % P3)
g.page.wait_for_selector('.box-name.next', timeout=60000); g.wait(1600)
check('try-out won: still a try-out until he goes on', first(g)['view'] == '2d')
g.js("() => document.querySelector('.box-name.next').click()")
g.page.wait_for_function("() => window.__g.store.data.settings.view === '3d'", timeout=20000)
g.page.wait_for_function('%s && %s.play && %s.play.open && !%s.won' % (P3, P3, P3, P3), timeout=180000)
st = g.js("() => ({ view: window.__g.store.data.settings.view, level: window.__g.store.data.d3.family.level })")
check('« next egg »: the 3D is his view now, the second egg stands', st == {'view': '3d', 'level': 2}, st)
g.js("() => window.__g.back()"); g.wait(900)
home = g.js("() => ({ cur: window.__g.ui.current, on: [...document.querySelectorAll('#a-mode .h5-seg .on')].map((b) => b.dataset.v), nudge: !!document.querySelector('#a-mode .h5-seg .nudge') })")
check('home after that: 3D is on, nothing glows', home == {'cur': 'home', 'on': ['3d'], 'nudge': False}, home)
check('(b2) no errors', not g.errors, g.errors[:3]); g.close()

# (c) brand-new who leaves his first board: the page of his style comes over the home screen; plain chosen: home in the plain look
g = Game(width=390, height=844)
fresh(g)
g.js("() => window.__g.back()"); g.wait(900)
check('new player who leaves the first board: the page of his style over home', g.js("() => window.__g.ui.current") == 'home' and g.js("() => !!document.querySelector('.mode-page.two.lone')"))
g.page.tap('.mode-card.pure'); g.wait(1200)
st = g.js("() => ({ cur: window.__g.ui.current, style: window.__g.store.data.settings.style, page: !!document.querySelector('.mode-page') })")
check('plain chosen there: home in the plain look', st == {'cur': 'home', 'style': 'pure', 'page': False}, st)
# he finds the 3D himself, on the home screen: nothing is shown to him later
g.page.tap('#a-mode [data-v="3d"]'); g.wait(600)
check('who switches to 3D himself is not asked later', g.js("() => window.__g.store.data.seen.offer3d") is True)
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
st = g.js("() => ({ cur: window.__g.ui.current, page: !!document.querySelector('.mode-page.two:not(.lone)'), cards: document.querySelectorAll('.mode-page .mode-card').length, level: window.__g.store.data.level })")
check('player of 3.x: the whole page (two styles, two views) at once, over his home screen', st == {'cur': 'home', 'page': True, 'cards': 4, 'level': 12}, st)
g.page.tap('.mode-go'); g.wait(900)
st = g.js("() => ({ cur: window.__g.ui.current, page: !!document.querySelector('.mode-page'), style: window.__g.store.data.settings.style })")
check('player of 3.x: after the choice his home screen', st == {'cur': 'home', 'page': False, 'style': 'family'}, st)
check('player of 3.x: he has seen the two views on that page (no question about the 3D later)', g.js("() => window.__g.store.data.seen.offer3d") is True)
check('(d) no errors', not g.errors, g.errors[:3]); g.close()

print('the home screen and the page of style and difficulty')
def rects(g):
    return g.js("""() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }; const h = document.querySelector('#scr-home .h5'); return { play: r('#a-play'), mode: r('#a-mode'), chip: r('#a-tune'), seg: r('#a-mode .h5-seg'), last: r('.h5-nav > :last-child'), home: [h.clientWidth, h.clientHeight, h.scrollHeight], chipText: document.querySelector('#a-tune span').textContent, cut: (() => { const s = document.querySelector('#a-tune span'); return s.scrollWidth > s.clientWidth + 1; })(), fit: [...h.classList].filter((c) => /^fit/.test(c)) }; }""")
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
    q = g.js("""() => { const p = document.querySelector('.mode-page.two.panel'); if (!p) return null; const go = p.querySelector('.mode-go').getBoundingClientRect(); const hd = [...p.querySelectorAll('.df [data-df]')]; return { more: p.scrollHeight - p.clientHeight, goBottom: Math.round(go.bottom), goText: p.querySelector('.mode-go').textContent, hard: hd.map((b) => b.textContent), cut: hd.some((b) => b.scrollWidth > b.clientWidth + 1), on: p.querySelector('.df .on')?.dataset.df }; }""")
    check(f'{tag}: the page opens with the difficulty', bool(q) and len(q['hard']) == 4 and q['on'] == '1', q)
    if q:
        check(f'{tag}: the page fits, button in sight', q['more'] <= 1 and q['goBottom'] <= h, q)
        check(f'{tag}: no word of the difficulty is cut', not q['cut'], q['hard'])
    other = 'pure' if style == 'family' else 'family'
    g.page.tap(f'.mode-page.two .mode-card.{other}'); g.wait(150)
    g.page.tap('.mode-page .df [data-df="3"]'); g.wait(150)
    g.page.tap('.mode-go'); g.wait(800)
    st = g.js("() => ({ style: window.__g.store.data.settings.style, hard: window.__g.store.data.settings.hard, view: window.__g.store.data.settings.view, cur: window.__g.ui.current, page: !!document.querySelector('.mode-page'), egg: !!document.querySelector('.box-page') })")
    check(f'{tag}: OK keeps the choice and returns home', st == {'style': other, 'hard': 3, 'view': '2d', 'cur': 'home', 'page': False, 'egg': False}, st)
    # back closes it without a change
    g.page.tap('#a-tune'); g.wait(400)
    g.page.tap('.mode-page .df [data-df="0"]'); g.wait(100)
    g.js("() => window.__g.back()"); g.wait(400)
    st = g.js("() => ({ hard: window.__g.store.data.settings.hard, page: !!document.querySelector('.mode-page') })")
    check(f'{tag}: « back » closes the page and changes nothing', st == {'hard': 3, 'page': False}, st)
    # the two views in the row still work
    g.page.tap('#a-mode [data-v="3d"]'); g.wait(500)
    check(f'{tag}: 3D chosen in the row', g.js("() => window.__g.store.data.settings.view") == '3d')
    g.page.tap('#a-mode [data-v="2d"]'); g.wait(400)
    check(f'{tag}: no errors', not g.errors, g.errors[:3])
    g.close()

print('second round: the second of a win (restart and pause do nothing in it)')
g = Game(width=390, height=844)
g.open()
g.save(level=40, born=30)
g.mode(style='family', view='2d', hard=1)
g.home()
QUICK = """async () => { const g = window.__g; const p = g.play; for (;;) { const left = p.board.arrows.filter(Boolean).length; if (!left || g.play !== p) break; g.tap(p.board.bestHint()); await new Promise((r) => setTimeout(r, 50)); } }"""
for what in ('#b-restart', '#b-pause'):
    lvl = g.js("() => window.__g.store.data.level")
    g.begin2d(lvl); g.wait(300)
    g.js(QUICK)
    g.page.wait_for_function("() => window.__g.play.done && document.querySelector('.wstars').classList.contains('on')", timeout=20000)
    g.wait(300)
    g.js("(s) => document.querySelector(s).click()", what)
    g.wait(3000)
    st = g.js("() => ({ cur: window.__g.ui.current, n: window.__g.play && window.__g.play.n, gone: window.__g.play && window.__g.play.gone.length, stars: document.querySelector('.wstars').classList.contains('on'), modal: window.__g.ui.modalOpen, level: window.__g.store.data.level })")
    check(f'{what} in the second of a win: the next level comes, its board is fresh, no stars left over it', st == {'cur': 'game', 'n': lvl + 1, 'gone': 0, 'stars': False, 'modal': False, 'level': lvl + 1}, st)
# ... and while the LAST ARROW IS STILL FLYING (before the stars): a quick finger on « restart » threw the win away
for what in ('#b-restart', '#b-pause'):
    for gap in (0, 120, 260):
        lvl = g.js("() => window.__g.store.data.level")
        g.begin2d(lvl); g.wait(300)
        g.js("""async () => { const p = window.__g.play; for (;;) { const left = p.board.arrows.filter(Boolean).length; if (left <= 1) break; window.__g.tap(p.board.bestHint()); await new Promise((r) => setTimeout(r, 50)); } }""")
        g.wait(700)
        g.js("(a) => { const g = window.__g, p = g.play; g.tap(p.board.bestHint()); const press = () => document.querySelector(a[0]).click(); if (a[1]) setTimeout(press, a[1]); else press(); }", [what, gap])
        g.wait(3200)
        st = g.js("() => ({ cur: window.__g.ui.current, n: window.__g.play && window.__g.play.n, gone: window.__g.play && window.__g.play.gone.length, level: window.__g.store.data.level, stars: window.__g.store.data.stars[String(window.__g.store.data.level - 1)] || 0 })")
        check(f'{what} {gap} ms after the last arrow (it still flies): the win counts and the next level comes', st['cur'] == 'game' and st['n'] == lvl + 1 and st['gone'] == 0 and st['level'] == lvl + 1 and st['stars'] >= 1, st)
# (last round) a board that ends with a result card (the daily board, a hidden picture, a level with a chest): a tap on
# « restart » or « pause » after the last arrow has gone, before the card, took the card away for good
ALLBUT = """async () => { const p = window.__g.play; for (;;) { const left = p.board.arrows.filter(Boolean).length; if (left <= 1) break; window.__g.tap(p.board.bestHint()); await new Promise((r) => setTimeout(r, 50)); } }"""
for kind, n in (('daily', 0), ('picture', 3), ('level', 10)):
    for what in ('#b-restart', '#b-pause'):
        g.save(level=40 if kind != 'level' else n, born=30, stars={}, pics={'1': 3}, daily={'done': {}})
        g.js("(a) => window.__g.begin(a[0], a[1], a[0] === 'daily' ? window.__g.today() : 0)", [kind, n]); g.wait(900)
        g.js(ALLBUT); g.wait(900)
        g.js("() => window.__g.tap(window.__g.play.board.bestHint())")
        g.page.wait_for_function("() => window.__g.play && window.__g.play.won", timeout=20000, polling=30)
        g.wait(120)
        g.js("(s) => document.querySelector(s).click()", what)
        try:
            g.page.wait_for_function("() => window.__g.ui.modalOpen", timeout=14000)
        except Exception:
            pass
        g.wait(400)
        st = g.js("() => ({ cur: window.__g.ui.current, card: window.__g.ui.modalOpen, left: window.__g.play ? window.__g.play.board.arrows.filter(Boolean).length : -1 })")
        check(f'{kind} {n}: {what} right after the last arrow: the result card still comes, the board is not begun again', st == {'cur': 'game', 'card': True, 'left': 0}, st)
        g.js("() => window.__g.ui.closeModal(false)"); g.wait(500)
g.save(level=41, born=30); g.mode(style='family', view='2d', hard=1); g.home()
# and whatever starts a board, the stars of the last win do not stay over it
lvl = g.js("() => window.__g.store.data.level")
g.begin2d(lvl); g.wait(300); g.js(QUICK)
g.page.wait_for_function("() => document.querySelector('.wstars').classList.contains('on')", timeout=20000)
g.js("(n) => window.__g.begin('level', n, 0)", lvl); g.wait(700)
check('a board that starts under the stars of a win: they leave', not g.js("() => document.querySelector('.wstars').classList.contains('on')"))
check('no errors', not g.errors, g.errors[:3]); g.close()

print('second round: the flames are explained twice, then no more')
g = Game(width=390, height=844)
g.open(); g.save(level=60, born=30); g.mode(style='family', view='2d', hard=1); g.home()
easy = []
for n in (1, 2, 6, 12):
    g.begin2d(n); g.wait(500)
    easy.append(g.js("() => { const e = document.getElementById('h-note'); return e.classList.contains('on') ? e.textContent : ''; }"))
check('flames: no line on a level without flames (the easy first ones, an ordinary one)', not any('lamme' in x for x in easy) and not g.js("() => window.__g.store.data.seen.flames"), easy)
said = []
for n in (25, 30, 55):
    g.begin2d(n); g.wait(500)
    said.append(g.js("() => { const e = document.getElementById('h-note'); return e.classList.contains('on') ? e.textContent : ''; }"))
    g.wait(300)
check('flames: a line the first two times, none the third', sp(said[0]) == sp(said[1]) == 'Flammes : niveau corsé !' and said[2] == '', said)
check('no errors', not g.errors, g.errors[:3]); g.close()

print('second round, 3D: one kept board per difficulty; slips before the first arrow are kept; fairer stars; the first eggs say how')
BLOCK = "() => { const p = %s.play; const b = p.board.pieces.map((q) => q.id).find((i) => !p.board.gone[i] && p.board.blocker(i) >= 0); if (b !== undefined) p.tap(b); return b; }" % P3
g = Game(width=390, height=844)
g.open()
g.save(level=12, born=30)
g.mode(style='family', view='3d', hard=1)
g.home(); g.play3d()
rid = g.js("() => ({ every: %s.riddle.slipEvery, early: %s.riddle.early })" % (P3, P3))
check('medium egg: five blocked arrows cost a star; one of the first eggs', rid == {'every': 5, 'early': True}, rid)
calc = g.js("() => { const q = %s; const out = []; for (const b of [0, 4, 5, 10]) { q.blocked = b; out.push(q.stars); } q.blocked = 0; q.cleared = true; out.push(q.stars); q.blocked = 1; out.push(q.stars); q.blocked = 0; q.cleared = false; return out; }" % P3)
check('stars: 3 with up to four slips, 2 from five, 1 from ten; the whole egg opened without a slip: 2, with one: 1', calc == [3, 3, 2, 1, 2, 1], calc)
g.tap3d(1); g.wait(500)
tip = g.js("() => document.querySelector('.box-tip').textContent")
check('first eggs: the line under the question says how the stars are won', sp(tip) == 'Devine tôt : plus d’étoiles !', tip)
g.tap3d(1); g.wait(400)
g.js("() => window.__g.back()"); g.wait(700)
# another difficulty: a slip BEFORE any arrow is kept, and the medium board is still there
g.mode(hard=2); g.play3d()
check('hard egg: three blocked arrows cost a star', g.js("() => %s.riddle.slipEvery" % P3) == 3)
g.js(BLOCK); g.wait(400)
d3 = g.js("() => JSON.parse(JSON.stringify(window.__g.store.data.d3.family))")
check('a slip before the first arrow is kept', bool(d3.get('at')) and d3['at']['hard'] == 2 and d3['at']['off'] == [] and d3['at']['blocked'] == 1, d3.get('at'))
check('the board of the other difficulty is kept beside it', [(k['hard'], len(k['off'])) for k in d3.get('more', [])] == [(1, 2)], d3.get('more'))
g.js("() => window.__g.back()"); g.wait(700)
g.play3d()
back = g.js("() => ({ blocked: %s.blocked, used: %s.play.used })" % (P3, P3))
check('back on the hard board: the slip is still counted, no arrow gone', back == {'blocked': 1, 'used': 0}, back)
# twice on the same blocked arrow: its way and what blocks it stay lit
b1 = g.js(BLOCK); g.wait(250); g.js(BLOCK); g.wait(200)
lit = g.js("() => { const s = %s.play.shown; return s ? [s.piece, s.by >= 0] : null; }" % P3)
check('twice on the same blocked arrow: it and its blocker stay lit for a moment', lit == [b1, True], lit)
tip = g.js("() => document.querySelector('.box-tip').textContent")
star = g.js("""() => !!document.querySelector('.box-tip img[src$="/star.webp"]')""")  # 5.0: the star is a picture
check('the third blocked arrow of a hard egg costs a star, and the line says so in signs', sp(tip).strip() == '3 flèches bloquées : −1' and star, tip)
g.tap3d(1); g.wait(400)
g.js("() => window.__g.back()"); g.wait(700)
g.mode(hard=1); g.play3d()
st = g.state3d()
check('back on the medium board: its two arrows are still gone', st['used'] == 2, st)
# reload: both boards survive
g.js("() => window.__g.store.flush()")
g.page.goto(g.url('ads=off&debug')); g.page.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000); g.wait(900)
d3 = g.js("() => JSON.parse(JSON.stringify(window.__g.store.data.d3.family))")
both = sorted((k['hard'], len(k['off']), k['blocked']) for k in [d3.get('at')] + d3.get('more', []) if k)
check('after a reload both boards are still kept (medium: two arrows gone; hard: one, and its three slips)', both == [(1, 2, 0), (2, 1, 3)], d3)
check('no errors', not g.errors, g.errors[:3]); g.close()

# the whole egg opened without a name and without a slip: two stars
g = Game(width=390, height=844)
g.open()
g.save(level=12, born=30)
g.mode(style='family', view='3d', hard=0)
g.home(); g.play3d()
left = 99
while left and left > 0:
    left = g.tap3d(1, gap=70)
g.wait(300)
kept = g.js("() => [%s.won, %s.kept, window.__g.store.data.d3.family.stars['1']]" % (P3, P3))
check('easy egg opened whole, no name given, no slip: two stars', kept == [True, 2, 2], kept)
check('no errors', not g.errors, g.errors[:3]); g.close()

print('second round, 3D: a name never breaks inside a word')
for (w, h, lang, lvl) in ((320, 568, 'fr', 20), (360, 640, 'de', 20), (320, 568, 'de', 20), (320, 568, 'ru', 7), (360, 640, 'fr', 5)):
    g = Game(width=w, height=h, lang=lang)
    g.open()
    g.save(level=12, born=30, lang=lang, d3={'family': {'level': lvl, 'stars': {}}, 'pure': {'level': 1, 'stars': {}}})
    g.mode(style='family', view='3d', hard=1)
    g.home(); g.play3d()
    g.tap3d(1); g.wait(900)
    names = g.js("""() => [...document.querySelectorAll('.box-name')].map((b) => { const r = document.createRange(); r.selectNodeContents(b); const lines = new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; return { text: b.textContent, wide: b.scrollWidth - b.clientWidth, px: parseFloat(getComputedStyle(b).fontSize), lines, words: b.textContent.trim().split(/\s+/).length, wrap: getComputedStyle(b).overflowWrap }; })""")
    # (a name is broken between its words, or at the place the name itself allows: « champi-gnon »; never anywhere else)
    ok = len(names) == 3 and all(n['wide'] <= 1 and n['px'] >= 12.5 and n['lines'] <= 3 and n['wrap'] == 'normal' for n in names)
    check(f'{w}x{h} {lang} level {lvl}: three names, at most three lines each, no word cut where it must not be, readable (12.5 px and more)', ok, names)
    g.shot(OUT + f'names-{w}-{lang}.png')
    check(f'{w}x{h} {lang}: no errors', not g.errors, g.errors[:3])
    g.close()

print('second round: a second tap on « OK » does not go through to the home screen')
g = Game(width=390, height=844)
g.open(); g.save(level=12, born=30); g.mode(style='family', view='2d', hard=1); g.home()
g.page.tap('#a-tune'); g.wait(500)
box = g.js("() => { const r = document.querySelector('.mode-page .mode-go').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
under = g.js("(p) => { const page = document.querySelector('.mode-page'); page.style.display = 'none'; const e = document.elementFromPoint(p[0], p[1]); page.style.display = ''; const b = e && e.closest('button'); return b ? b.id : ''; }", box)
g.page.touchscreen.tap(box[0], box[1]); g.wait(60); g.page.touchscreen.tap(box[0], box[1])
g.wait(1200)
st = g.js("() => ({ cur: window.__g.ui.current, modal: window.__g.ui.modalOpen && document.querySelector('#sheet').textContent, play: !!window.__g.play, egg: !!document.querySelector('.box-page'), page: !!document.querySelector('.mode-page') })")
check(f'double tap on OK (over « {under} »): home, nothing else opened', st == {'cur': 'home', 'modal': False, 'play': False, 'egg': False, 'page': False}, st)
check('no errors', not g.errors, g.errors[:3]); g.close()

print('FAILED: %d' % len(bad) if bad else 'ALL OK')
for n in bad:
    print('  ' + n)
sys.exit(1 if bad else 0)
