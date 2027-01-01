"""End-to-end test of Fletch 4.0: the choice of style and view at the first start, the switches on the home screen,
a level in 3D to its end in both styles, its stars in the save, the way home, the rows in the settings, and that a
player who chooses nothing new keeps the flat game. Plays the built game in a phone-sized browser with real touches.
Exit code 1 on any failure.

Usage: python3 tools/e2e_modes.py   (build first: cd game && npm run build)
"""
import json, os, sys
from playwright.sync_api import sync_playwright
from serve import game_url

URL = game_url() + '?debug&ads=off'
CHIP = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'e2e_back.py')).read().split('CHIP = """')[1].split('"""')[0]
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
BRIDGE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'e2e_back.py')).read().split('BRIDGE = """')[1].split('"""')[0]
fails, errors, passed = [], [], 0


def check(cond, label):
    global passed
    if cond:
        passed += 1
        print('  ok   ' + label)
    else:
        fails.append(label)
        print('  FAIL ' + label)


def fresh(p):
    b = p.chromium.launch(args=GL)
    c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1, locale='fr-CH', has_touch=True, is_mobile=True)
    c.add_init_script(CHIP)
    pg = c.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
    return b, pg


PAGE = '__g.mode3.page'
HARD_FR = ['Facile', 'Moyen', 'Difficile', 'Expert']


def set_hard(pg, h):
    """4.0.1: how hard is chosen on the page that the button of the home row opens (style and difficulty)."""
    pg.tap('#a-tune')
    pg.wait_for_selector('.mode-page.two.panel', timeout=10000)
    pg.wait_for_timeout(250)
    pg.tap(f'.mode-page .df [data-df="{h}"]')
    pg.wait_for_timeout(150)
    pg.tap('.mode-page.two .mode-go')
    pg.wait_for_timeout(700)


# 4.0.1 (second round): who comes from an older version (here: level 12, nothing chosen yet) gets the whole page of the
# choice once (style and view), over his home screen. A NEW player is asked his style only (two cards, one tap): see
# to_lone_page; the 3D is shown to him after his third level (tools/e2e_keep.py plays that).
OLD = "localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 12, stars: { '1': 3 }, wins: 11, born: 30, steps: { asked: 1 } }))"


def to_first_page(pg):
    """The whole page of the choice (style and view): it stands over the home screen of a player who comes from an older version."""
    pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
    pg.wait_for_selector('.mode-page.two:not(.lone)', timeout=40000)


def to_lone_page(pg):
    """A brand-new player starts on his first board; the page of his style comes when he leaves it (or wins it)."""
    pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
    pg.wait_for_timeout(900)
    pg.evaluate('() => __g.back()')
    pg.wait_for_selector('.mode-page.two.lone', timeout=40000)


def play3(pg, style, n):
    """Plays the 3D level that is open to its end; returns what the end says."""
    pg.wait_for_function('(() => { const a = [...document.querySelectorAll(".box-level")].pop(); return a && /%d/.test(a.textContent); })()' % n, timeout=90000)
    try:
        pg.wait_for_function(f'{PAGE} && {PAGE}.play && {PAGE}.play.open', timeout=90000)
    except Exception:  # what it looked like, for whoever reads the log
        print('  state', style, n, pg.evaluate(f"() => ({{ cur: __g.ui.current, on: __g.mode3.active, page: !!{PAGE}, play: !!({PAGE} && {PAGE}.play), text: document.body.innerText.slice(0, 300) }})"), errors[-3:], flush=True)
        raise
    if style == 'pure':
        for _ in range(200):
            left = pg.evaluate(f"() => {{ const p = {PAGE}.play; const f = p.board.frees(); if (f.length) p.tap(f[0]); return p.board.left; }}")
            pg.wait_for_timeout(220)
            if left == 0:
                break
    else:
        for _ in range(40):
            if pg.evaluate(f"() => {{ const p = {PAGE}.play; if (p.used < 1) p.tap(p.board.frees()[0]); return p.used; }}") >= 1:
                break
            pg.wait_for_timeout(300)
        pg.wait_for_selector('.box-name', timeout=20000)
        pg.wait_for_timeout(700)
        names = pg.eval_on_selector_all('.box-name', 'e => e.map(x => x.textContent)')
        check(len(names) == 3 and not any('pic.name' in x for x in names), f'{style} {n}: three names to choose from: {names}')
        for i in range(3):
            if pg.evaluate(f'() => {PAGE}.won'):
                break
            pg.eval_on_selector_all('.box-name', f'(e) => e[{i}] && !e[{i}].disabled && e[{i}].click()')
            pg.wait_for_timeout(350)
    pg.wait_for_selector('.box-name.next', timeout=120000)
    pg.wait_for_timeout(1500)
    return pg.inner_text('.box-ask').replace('\n', ' ')


with sync_playwright() as p:
    # 1. a test without « choose » starts as before 4.0: no page of the choice, the flat game
    b, pg = fresh(p)
    pg.goto(URL)
    pg.wait_for_function('window.__g && __g.ui', timeout=40000)
    pg.wait_for_timeout(1500)
    check(pg.query_selector('.mode-page') is None, 'without « choose » no page of the choice')
    check(pg.evaluate('() => __g.store.data.settings.view') is None, 'the view is not set: the flat game')
    b.close()

    for style in ('pure', 'family'):
        print(f'-- first start, {style}, 3D')
        b, pg = fresh(p)
        pg.add_init_script(OLD)
        pg.goto(URL + '&choose')
        to_first_page(pg)
        pg.wait_for_timeout(500)
        st = pg.evaluate("() => [__g.ui.current, !!__g.play, document.querySelectorAll('.mode-page .mode-card').length]")
        check(st == ['home', False, 4], f'a player from an older version: the whole page (two styles, two views) over his home screen: {st}')
        on = pg.evaluate("() => [...document.querySelectorAll('.mode-card.on')].map(b => b.dataset.v)")
        check(on == ['family', 'v2d'], f'the choice starts on family and 2D: {on}')
        dim = pg.evaluate("() => [...document.querySelectorAll('.mode-page .mode-card')].map(b => getComputedStyle(b).opacity)")
        check(dim == ['1', '1', '1', '1'], f'(second round) no card looks switched off: {dim}')
        pg.tap(f'.mode-card.{style}')
        pg.tap('.mode-card.v3d')
        pg.tap('.mode-go')
        end = play3(pg, style, 1)
        check(bool(end), f'{style}: level 1 ends: {end}')
        way = pg.evaluate(f"() => __g.store.data.d3['{style}']")
        check(way['level'] == 2 and way['stars'].get('1', 0) >= 1, f'{style}: the stars are kept at once: {json.dumps(way)}')
        pg.tap('.box-name.next')
        end = play3(pg, style, 2)
        check(pg.evaluate(f"() => __g.store.data.d3['{style}'].level") == 3, f'{style}: level 2 won, level 3 is next')
        pg.tap('.box-back')
        pg.wait_for_timeout(1200)
        check(pg.evaluate("() => [__g.ui.current, !!document.querySelector('.box-page'), __g.mode3.active]") == ['home', False, False], f'{style}: the button at the top left goes home')
        bar = pg.evaluate("() => [...document.querySelectorAll('#a-mode .on')].map(b => b.dataset.v)")
        chip = pg.inner_text('#a-tune')
        check(bar == ['3d'] and ('Pur' if style == 'pure' else 'Famille') in chip and 'Moyen' in chip, f'{style}: the home row shows the view, and its button the style and « medium »: {bar}, {chip}')
        order = pg.evaluate("() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return [Math.round(r('#a-play').bottom), Math.round(r('#a-mode').top), Math.round(r('#a-mode .h5-seg').top - r('#a-tune').top)]; }")
        check(order[0] <= order[1] + 1 and abs(order[2]) <= 4, f'{style}: 4.0.1: « Jouer » stands above the row, and the row is one line: {order}')
        label = pg.inner_text('#a-play small')
        check('3' in label, f'{style}: « Jouer » names level 3 of the 3D journey: {label}')
        # the switch on the home screen: 2D plays a flat level, 3D the egg again
        pg.tap('#a-mode [data-v="2d"]')
        pg.wait_for_timeout(800)
        check(pg.evaluate('() => __g.store.data.settings.view') == '2d', f'{style}: 2D chosen on the home screen')
        pg.tap('#a-play')
        pg.wait_for_timeout(2500)
        check(pg.evaluate("() => [__g.ui.current, !!document.querySelector('.box-page'), !!__g.play]") == ['game', False, True], f'{style}: « Jouer » in 2D opens a flat board')
        pg.evaluate('() => __g.showHome()')
        pg.wait_for_timeout(900)
        pg.tap('#a-mode [data-v="3d"]')
        pg.wait_for_timeout(800)
        pg.tap('#a-play')
        pg.wait_for_selector('.box-page', timeout=30000)
        check(True, f'{style}: « Jouer » in 3D opens the egg again')
        pg.evaluate('() => __g.back()')
        pg.wait_for_timeout(900)
        check(pg.evaluate('() => __g.ui.current') == 'home' and not pg.evaluate('() => __g.mode3.active'), f'{style}: the back button of the phone goes home')
        pg.tap('#a-settings')
        pg.wait_for_timeout(700)
        rows = pg.evaluate("() => ['#s-style', '#s-view'].map(i => document.querySelector(i + ' .on')?.dataset.v)")
        check(rows == [style, '3d'], f'{style}: the settings show the style and the view: {rows}')
        b.close()

    # 3. a save from before 4.0 stays valid
    b, pg = fresh(p)
    pg.add_init_script("localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 12, stars: { '1': 3 }, hints: 2, wins: 11, born: 30, steps: { asked: 1 }, settings: { sound: false } }))")
    pg.goto(URL)
    pg.wait_for_function('window.__g && __g.ui', timeout=40000)
    pg.wait_for_timeout(1200)
    d = pg.evaluate('() => [__g.store.data.level, __g.store.data.d3.pure.level, __g.store.data.d3.family.level, __g.store.data.settings.style === undefined]')
    check(d == [12, 1, 1, True], f'an old save keeps its level and gets the 3D journeys: {d}')
    b.close()

    # 4. how hard: 4.0.1: on the page that the button of the home row opens (and in the settings); it changes the next board and the next egg
    b, pg = fresh(p)
    pg.goto(URL)
    pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
    pg.wait_for_timeout(2500)
    pg.evaluate('() => __g.showHome()')
    pg.wait_for_timeout(1200)
    area = {}
    for h in (0, 2, 3, 1):
        set_hard(pg, h)
        on = [pg.evaluate('() => __g.store.data.settings.hard'), pg.inner_text('#a-tune'), pg.evaluate("() => [__g.ui.current, !!document.querySelector('.mode-page')]")]
        check(on[0] == h and HARD_FR[h] in on[1] and on[2] == ['home', False], f'hard {h}: chosen on the page of the home row, the button names it: {on}')
        label = pg.inner_text('#a-play small')
        pg.tap('#a-play')
        pg.wait_for_timeout(2600)
        lv = pg.evaluate('() => __g.play && [__g.play.level.w * __g.play.level.h, __g.play.key, __g.play.n]')
        check(bool(lv) and lv[2] == 1, f'hard {h}: « Jouer » ({label}) opens level 1: {lv}')
        area[h] = lv[0] if lv else 0
        pg.evaluate('() => __g.showHome()')
        pg.wait_for_timeout(1100)
    check(area[0] <= area[1] < area[2] < area[3], f'the flat board grows with the choice: {area}')
    pg.tap('#a-mode [data-v="3d"]')
    pg.wait_for_timeout(900)
    eggs = {}
    for h in (3, 0):
        set_hard(pg, h)
        pg.tap('#a-play')
        pg.wait_for_selector('.box-page', timeout=30000)
        pg.wait_for_function(f'() => {PAGE} && {PAGE}.play && {PAGE}.play.board', timeout=20000)
        eggs[h] = pg.evaluate(f'() => {PAGE}.play.board.pieces.length')
        pg.wait_for_timeout(600)
        pg.evaluate('() => __g.back()')
        pg.wait_for_timeout(1000)
    check(eggs[3] > eggs[0] >= 3, f'the egg of an expert has more arrows than the easy one: {eggs}')
    # 4.0: special effects in 3D: a sheet over the picture; an arrow that takes off puts sparks on it
    pg.tap('#a-play')
    pg.wait_for_selector('.box-page', timeout=30000)
    pg.wait_for_function(f'() => {PAGE} && {PAGE}.play && {PAGE}.play.open', timeout=90000)
    fx = pg.evaluate(f"() => {{ const p = {PAGE}.play; const f = p.board.frees(); p.tap(f[0]); return [!!document.querySelector('.box-page canvas.box-fx'), !!p.fx && p.fx.busy, getComputedStyle(document.querySelector('.box-fx')).pointerEvents]; }}")
    check(fx == [True, True, 'none'], f'an arrow that takes off in 3D has its special effects, and the sheet lets the finger through: {fx}')
    pg.evaluate('() => __g.back()')
    pg.wait_for_timeout(1000)
    check(not pg.query_selector('.box-fx'), 'the sheet of the effects leaves with the egg')
    # ... and none for a player who turned the effects off
    pg.evaluate("() => __g.change({ effects: false })")
    off = pg.evaluate("() => document.documentElement.dataset.calm")
    pg.tap('#a-play')
    pg.wait_for_selector('.box-page', timeout=30000)
    pg.wait_for_function(f'() => {PAGE} && {PAGE}.play && {PAGE}.play.open', timeout=90000)
    none = pg.evaluate(f"() => {{ const p = {PAGE}.play; p.tap(p.board.frees()[0]); return [!!document.querySelector('.box-fx'), !!p.fx]; }}")
    check(off == '1' and none == [False, False], f'effects off in the settings: no sheet, and the arrow still leaves: calm {off}, {none}')
    pg.evaluate("() => { __g.back(); __g.change({ effects: true }); }")
    pg.wait_for_timeout(1000)
    pg.tap('#a-settings')
    pg.wait_for_timeout(700)
    row = pg.evaluate("() => document.querySelector('#s-hard .on')?.dataset.v")
    check(row == '0', f'the settings show the same choice: {row}')
    pg.tap('#s-hard [data-v="1"]')
    pg.wait_for_timeout(500)
    check(pg.evaluate('() => __g.store.data.settings.hard') == 1, 'the settings change it too')
    b.close()

    # 5. after an ad in the middle of the 3D journey the Android shell loads the page afresh: it must go on with the egg.
    #    (With the bridge of the Android app, as far as this needs it; and « live »: the real check of the graphics chip.)
    for style in ('pure', 'family'):
        b, pg = fresh(p)
        pg.add_init_script(BRIDGE)
        pg.add_init_script("localStorage.getItem('fletch.save.v1') || (localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 9, wins: 8, born: 40, steps: { asked: 1 }, settings: { style: '%s', view: '3d' }, d3: { pure: { level: 3, stars: { '1': 3, '2': 2 } }, family: { level: 3, stars: { '1': 3, '2': 3 } } } })), localStorage.setItem('fletch.after', JSON.stringify({ kind: 'egg', n: 3, day: 0, at: Date.now() })))" % style)
        pg.goto(URL.replace('ads=off', 'ads=off&live'))
        pg.wait_for_function('window.__g && __g.ui', timeout=40000)
        try:
            pg.wait_for_selector('.box-page', timeout=30000)
            pg.wait_for_function(f'() => {PAGE} && {PAGE}.play && {PAGE}.play.open', timeout=90000)
            opened = True
        except Exception:
            opened = False
        st = pg.evaluate("() => [__g.mode3.active, __g.store.data.settings.view, ([...document.querySelectorAll('.box-level')].pop() || {}).textContent, __g.ui.current]")
        check(opened and st[0] and st[1] == '3d' and '3' in (st[2] or ''), f'{style}: the fresh page after an ad goes on with level 3 of the 3D journey: {st}')
        if opened:
            left = pg.evaluate(f"() => {{ const p = {PAGE}.play; const n = p.board.left; p.tap(p.board.frees()[0]); return [n, p.board.left]; }}")
            check(left[1] == left[0] - 1, f'{style}: ... and the game goes on: an arrow leaves: {left}')
        b.close()

    # 6. a phone without a graphics chip (« live » and no pretended chip): no 3D, the game goes on flat, and it says so in its trail
    b = p.chromium.launch(args=GL)
    c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1, locale='fr-CH', has_touch=True, is_mobile=True)
    pg = c.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
    pg.add_init_script("window.__trail = []; window.FletchNative = { trail(l) { window.__trail.push(String(l)); } };")
    pg.goto(URL.replace('ads=off', 'ads=off&live&egg=pure'))
    pg.wait_for_function('window.__g && __g.ui', timeout=40000)
    pg.wait_for_timeout(9000)
    st = pg.evaluate("() => [__g.mode3.active, __g.store.data.settings.view, __g.ui.current, !!document.querySelector('.box-page'), (window.__trail || []).filter(l => l.includes('egg'))]")
    check(st[:4] == [False, '2d', 'home', False], f'no graphics chip: the 3D journey does not open, the view is flat again, the home screen is there: {st}')
    b.close()

    # 8. the ads between two boards follow the same rule in 3D: a level won in 3D counts like a flat one. With the bridge
    #    of the Android app: the third 3D level since the last ad asks for the ad, behind the dark cover of the plain
    #    style, and the note for the fresh page names the next 3D level.
    b, pg = fresh(p)
    pg.add_init_script(BRIDGE)
    pg.add_init_script("localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 3, wins: 2, born: 40, steps: { asked: 1 }, age: { g: 3, at: 4e12 }, consent: 'no', settings: { style: 'pure', view: '3d' }, ads: { since: 2, lastAt: 0 }, d3: { pure: { level: 7, stars: {} }, family: { level: 1, stars: {} } } }))")
    pg.goto(URL.replace('ads=off&', '').replace('?debug&ads=off', '?debug'))
    pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { const s = __g.store.data; s.ads.since = 2; s.ads.lastAt = 0; __g.native.startAds(); if (__g.ui.current !== 'home') __g.showHome(); }")
    pg.wait_for_timeout(900)
    before = pg.evaluate("() => [__g.store.data.wins, __g.store.data.d3.pure.level, __g.store.data.ads.since, window.__asked2 || 0]")
    pg.tap('#a-play')
    pg.wait_for_selector('.box-page', timeout=30000)
    play3(pg, 'pure', 7)
    mid = pg.evaluate("() => [__g.store.data.d3.pure.level, __g.store.data.ads.since]")
    check(mid == [8, 3], f'a level won in 3D counts for the ad rule: level and wins since the last ad {mid} (before: {before})')
    pg.tap('.box-name.next')
    try:
        pg.wait_for_function('window.__asked2 === 1', timeout=8000)
        asked = True
    except Exception:
        asked = False
    note = pg.evaluate("() => [window.__land, JSON.parse(localStorage.getItem('fletch.after') || 'null'), __g.store.data.ads.since]")
    check(asked and note[0] == 'pure' and note[1] and note[1].get('kind') == 'egg' and note[1].get('n') == 8 and note[2] == 0, f'the ad is asked between two 3D levels, behind the dark cover, and the note names the next one: asked {asked}, {note}')
    pg.evaluate('() => window.__fletch.interstitialDone()')
    try:
        pg.wait_for_function('(() => { const a = [...document.querySelectorAll(".box-level")].pop(); return a && /8/.test(a.textContent); })()', timeout=30000)
        pg.wait_for_function(f'() => {PAGE} && {PAGE}.play && {PAGE}.play.open', timeout=60000)
        on = True
    except Exception:
        on = False
    after = pg.evaluate("() => [__g.mode3.active, localStorage.getItem('fletch.after'), !!document.documentElement.dataset.shut]")
    check(on and after == [True, None, False], f'where the page is kept after the ad, the next 3D level opens and the cover is gone: {on}, {after}')
    b.close()

    # 9. a new player who took 3D on the first page and comes back: the home screen, not the first flat board
    b, pg = fresh(p)
    pg.add_init_script("localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 1, wins: 0, born: 40, steps: { asked: 1 }, settings: { style: 'family', view: '3d' }, d3: { pure: { level: 1, stars: {} }, family: { level: 4, stars: { '1': 3, '2': 3, '3': 2 } } } }))")
    pg.goto(URL + '&choose')
    pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
    pg.wait_for_timeout(1800)
    st = pg.evaluate("() => [__g.ui.current, !!__g.play, !!document.querySelector('.mode-page'), (document.querySelector('#a-play small') || {}).textContent]")
    check(st[:3] == ['home', False, False] and '4' in (st[3] or ''), f'a 3D player without a flat win starts on the home screen, « Jouer » names his 3D level: {st}')
    b.close()

    # 7. someone who plays in 3D only starts the app four times in a row (« live »: with the guard of the 3D stage, as in
    #    the shop). The egg must open every time: the stage's guard is cleared by the first picture of the 3D game.
    b = p.chromium.launch(args=GL)
    c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1, locale='fr-CH', has_touch=True, is_mobile=True)
    c.add_init_script(CHIP)
    c.add_init_script("localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 9, wins: 8, born: 40, steps: { asked: 1 }, settings: { style: 'pure', view: '3d' } }))")
    opened = []
    for start in range(4):
        pg = c.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
        pg.goto(URL.replace('ads=off', 'ads=off&live'))
        pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
        pg.wait_for_timeout(1500)
        if pg.evaluate('() => __g.ui.current') != 'home':
            pg.evaluate('() => __g.showHome()')
            pg.wait_for_timeout(800)
        pg.tap('#a-play')
        try:
            pg.wait_for_selector('.box-page', timeout=15000)
            pg.wait_for_function(f'() => {PAGE} && {PAGE}.play && {PAGE}.play.seen > 2', timeout=60000)
            opened.append(pg.evaluate("() => [__g.store.data.settings.view, localStorage.getItem('fletch.toy')]") == ['3d', None])
        except Exception:
            opened.append(False)
        pg.close()
    check(opened == [True] * 4, f'four starts of the app in a row, 3D only: the egg opens every time: {opened}')
    b.close()

# ---- a phone lying on its side: with the three rows of switches the home screen is higher than before ------------------------------
# It must fit where most phones are (360 high and more), and on a lower screen nothing may be out of reach: the top
# in sight, the last row within a push of the finger (centred by the screen, the top would be cut off for good).
print('the home screen on a phone lying on its side')
with sync_playwright() as p:
    b = p.chromium.launch(args=GL)
    # 5.0: the home screen is .h5: the name, the toy, the sheet (play, switches, tiles) and the row of places
    LOOK = """() => { const r = (e) => { const x = e.getBoundingClientRect(); return [Math.round(x.top), Math.round(x.bottom)]; };
      const sheet = document.querySelector('.h5-sheet'), btns = [...document.querySelectorAll('.h5 button')];
      const words = [...document.querySelectorAll('.h5-place > span:last-child')].map((e) => Math.round(e.getBoundingClientRect().bottom));
      return { more: sheet.scrollHeight - sheet.clientHeight, scrolls: getComputedStyle(sheet).overflowY, first: r(document.querySelector('#a-play')), last: r(document.querySelector('.h5-tiles')),
        top: Math.min(...btns.map((b) => r(b)[0])), bottom: Math.max(...btns.map((b) => r(b)[1])), brand: r(document.querySelector('.h5-brand .logo')), words }; }"""
    for (w, h, must_fit) in ((800, 360, True), (844, 390, True), (740, 336, False), (640, 312, False)):
        for lang in ('de', 'ja', 'ru'):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale=lang, has_touch=True, is_mobile=True)
            c.add_init_script(CHIP)
            pg = c.new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
            pg.goto(URL)
            pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
            pg.wait_for_timeout(700)
            pg.evaluate("([lang]) => { __g.winterForce = true; __g.setSave({ level: 60, born: 0, pics: { 1: 3, 2: 2 }, settings: { lang } }); }", [lang])
            pg.wait_for_timeout(500)
            a = pg.evaluate(LOOK)
            for _ in range(8):  # a slow machine is still popping the cards in
                if not must_fit or (a['more'] <= 1 and a['bottom'] <= h and max(a['words']) <= h):
                    break
                pg.wait_for_timeout(1500)
                a = pg.evaluate(LOOK)
            pg.evaluate("() => { const e = document.querySelector('.h5-sheet'); e.scrollTop = e.scrollHeight; }")
            pg.wait_for_timeout(150)
            z = pg.evaluate(LOOK)
            if must_fit:
                check(a['more'] <= 1 and a['top'] >= 0 and a['bottom'] <= h and a['brand'][0] >= 0 and max(a['words']) <= h, f'{w}x{h} {lang}: the whole home screen is in sight: {a}')
            else:
                check(a['first'][0] >= 0 and a['brand'][0] >= 0, f'{w}x{h} {lang}: too low for all of it, but its top is in sight: {a}')
                check(z['last'][1] <= h and max(z['words']) <= h and (a['more'] <= 1 or a['scrolls'] in ('auto', 'scroll')), f'{w}x{h} {lang}: and the finger reaches the last row: {z}')
            c.close()
    b.close()

# ---- the home screen makes itself as low as the phone needs it (ui.ts: fitHome, css: .fit1 to .fit5) ----------------------------------
# With its three rows of switches it was higher than many phones between the sizes the styles were written for (604, 616,
# 640 and 720 high). Now it measures itself: everything is in sight on every height, and it is not made lower than needed
# (the cards pop in a little lower than they lie: that must not count as "too high").
print('the home screen fits by itself on upright phones of every height')
with sync_playwright() as p:
    b = p.chromium.launch(args=GL)
    SEE = """() => { const home = document.querySelector('.h5'), sheet = home.querySelector('.h5-sheet'), logo = home.querySelector('.h5-brand .logo');
      const words = [...home.querySelectorAll('.h5-place > span:last-child, .h5-tile > b')].map((e) => Math.round(e.getBoundingClientRect().bottom));
      return { steps: [...home.classList].filter((c) => /^fit[0-9]$/.test(c)).length, more: Math.round(Math.max(home.scrollHeight - home.clientHeight, sheet.scrollHeight - sheet.clientHeight)),
        words: Math.max(...words), top: Math.round(sheet.getBoundingClientRect().top), brand: [Math.round(logo.getBoundingClientRect().top), Math.round(logo.getBoundingClientRect().bottom)] }; }"""
    for (w, h) in ((360, 604), (360, 616), (360, 640), (360, 720), (320, 604), (320, 640), (412, 732), (360, 760), (412, 915)):
        for lang in ('de', 'ru', 'ja'):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale=lang, has_touch=True, is_mobile=True)
            c.add_init_script(CHIP)
            pg = c.new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
            pg.goto(URL)
            pg.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
            pg.wait_for_timeout(600)
            worst = None
            for (lv, born) in ((3, 21), (6, 21), (60, 0)):
                pg.evaluate("([l, b, lang]) => { __g.winterForce = true; __g.setSave({ level: l, born: b, pics: l < 4 ? {} : { 1: 3, 2: 2 }, settings: { lang } }); }", [lv, born, lang])
                pg.wait_for_timeout(900)  # the cards have popped in
                a = pg.evaluate(SEE)
                for _ in range(8):  # a slow machine is still popping the cards in: look again before calling it too high
                    if a['more'] <= 1 and a['words'] <= h:
                        break
                    print('        not settled yet', w, h, lang, lv, a, pg.evaluate("() => [document.fonts.status, document.getAnimations().filter((x) => x.playState === 'running').map((x) => x.animationName).slice(0, 6)]"), flush=True)
                    pg.wait_for_timeout(1500)
                    a = pg.evaluate(SEE)
                a['level'] = lv
                bad = a['more'] > 1 or a['words'] > h or a['top'] < 0 or a['brand'][0] < 0 or a['brand'][1] > a['top'] + 1
                if worst is None or bad or a['steps'] > worst['steps']:
                    worst = a
                if bad:
                    break
            ok = worst['more'] <= 1 and worst['words'] <= h and worst['top'] >= 0 and worst['brand'][0] >= 0 and worst['brand'][1] <= worst['top'] + 1
            check(ok, f'{w}x{h} {lang}: all of the home screen is in sight, the name of the game above the cards: {worst}')
            if (w, h) == (412, 915):  # (at 360x760 one small step is needed since 5.0: fit1)
                check(worst['steps'] == 0, f'{w}x{h} {lang}: where it fits anyway, nothing is made smaller: {worst}')
            else:
                # (how many steps a phone needs depends on its letters; the fourth and last one hides the toy)
                check(worst['steps'] <= 3, f'{w}x{h} {lang}: made lower only as far as needed (the toy stays): {worst}')
            c.close()
    b.close()

# ---- the first page (style and view) on a short phone and on a phone lying on its side ---------------------------------------------
# Its title must be in sight and its button too: a new player who cannot reach « Let's go » never gets into the game.
print('the first page on a short phone and on a phone lying on its side')
with sync_playwright() as p:
    b = p.chromium.launch(args=GL)
    LONE = """() => { const r = (e) => { const x = e.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.right), Math.round(x.bottom)]; };
      const q = document.querySelector('.mode-page.two.lone');
      const cut = [...q.querySelectorAll('.mode-card b, .mode-card small')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
      return { more: q.scrollHeight - q.clientHeight, wide: q.scrollWidth - q.clientWidth, h1: r(q.querySelector('h1')), note: r(q.querySelector('p')), cards: [...q.querySelectorAll('.mode-card')].map(r), cut }; }"""
    FIRST = """() => { const r = (e) => { const x = e.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.right), Math.round(x.bottom)]; };
      const q = document.querySelector('.mode-page.two');
      return { more: q.scrollHeight - q.clientHeight, wide: q.scrollWidth - q.clientWidth, h1: r(q.querySelector('h1')), go: r(q.querySelector('.mode-go')), cards: [...q.querySelectorAll('.mode-card')].map(r) }; }"""
    for (w, h) in ((320, 568), (360, 640), (800, 360), (640, 312)):
        for lang in ('fr', 'de', 'ja', 'ar'):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale=lang, has_touch=True, is_mobile=True)
            c.add_init_script(CHIP)
            pg = c.new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
            pg.add_init_script(OLD)
            pg.goto(URL + '&choose')
            to_first_page(pg)
            pg.wait_for_timeout(400)
            a = pg.evaluate(FIRST)
            sight = a['h1'][1] >= 0 and a['go'][3] <= h and all(k[0] >= 0 and k[1] >= 0 and k[2] <= w for k in a['cards']) and a['wide'] <= 1
            check(sight, f'{w}x{h} {lang}: the title, the four cards and the button are in sight: {a}')
            c.close()
            # (second round) the page of a NEW player: its title, its cards with all their words and the line under them
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale=lang, has_touch=True, is_mobile=True)
            c.add_init_script(CHIP)
            pg = c.new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
            pg.goto(URL + '&choose')
            to_lone_page(pg)
            pg.wait_for_timeout(400)
            a = pg.evaluate(LONE)
            sight = a['h1'][1] >= 0 and a['note'][3] <= h and len(a['cards']) == 3 and all(k[0] >= 0 and k[1] >= 0 and k[2] <= w for k in a['cards']) and a['wide'] <= 1 and not a['cut']
            check(sight, f'{w}x{h} {lang}: the page of a new player: the title, the three cards (5.0: the littlest ones too) and the line under them are in sight: {a}')
            c.close()
    # and the button does its work there: a tap on it, lying on the side, opens the game
    c = b.new_context(viewport={'width': 800, 'height': 360}, device_scale_factor=1, locale='fr-CH', has_touch=True, is_mobile=True)
    c.add_init_script(CHIP)
    pg = c.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
    pg.add_init_script(OLD)
    pg.goto(URL + '&choose')
    to_first_page(pg)
    pg.wait_for_timeout(400)
    pg.tap('.mode-page.two .mode-card.pure')
    pg.wait_for_timeout(250)
    pg.tap('.mode-page.two .mode-go')
    pg.wait_for_timeout(1800)
    st = pg.evaluate("() => ({ page: !!document.querySelector('.mode-page.two'), style: __g.store.data.settings.style, view: __g.store.data.settings.view })")
    check(not st['page'] and st['style'] == 'pure' and st['view'] == '2d', f'lying on its side, a tap on the plain style and on the button keeps that style: {st}')
    c.close()
    b.close()

check(not errors, f'no error on the pages: {errors[:3]}')
print(f'\n{passed} passed, {len(fails)} failed')
if fails:
    print('FAILED:', *fails, sep='\n  ')
    sys.exit(1)
print('ALL OK')
