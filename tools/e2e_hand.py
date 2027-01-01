"""5.0: what a tester does by hand. Parts: leave, fingers, saves, storage, chip, turn, lang, clock, hour.

Usage: python3 tools/e2e_hand.py [part ...]      (HOUR=15: minutes of the last part)
Real touches (CDP) wherever a finger would be used. Patience is long: the machine draws 3D with its processor.
"""
import json, os, random, sys, time
from playwright.sync_api import sync_playwright
import e2e_lib
from e2e_lib import Phone, check, done, errors
from kit import CHIP, GL
from serve import game_url

SLOW = 150000
# counts what runs on its own, keeps the graphics contexts, lets the test move the clock and hide the page
SPY = """
window.__n = { iv: new Set(), gl: [] };
const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
window.setInterval = (f, ms, ...a) => { const i = si(f, ms, ...a); __n.iv.add(i); return i; };
window.clearInterval = (i) => { __n.iv.delete(i); ci(i); };
const gc = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, o) { const c = gc.call(this, kind, o); if (c && /webgl/.test(kind) && !__n.gl.includes(c)) __n.gl.push(c); return c; };
window.__hidden = false;
Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden });
Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (window.__hidden ? 'hidden' : 'visible') });
window.__away = (on) => { window.__hidden = on; document.dispatchEvent(new Event('visibilitychange')); };
"""
STATE = """() => ({ ui: __g.ui.current, modal: __g.ui.modalOpen, over: ['.box-page', '.du-page', '.du-hub', '.is-page', '.kt-page', '.show', '.shop', '.mode-page', '.veil.on'].filter((s) => document.querySelector(s)).join(' '),
  kart: __g.kart.active ? __g.kart.view : '', duel: !!__g.duel.arena, egg: !!(__g.mode3.active) })"""
EGG = '__g.mode3.page && __g.mode3.page.play'


def phone(br, save=None, **kw):
    p = Phone(br, save, init=CHIP + ';' + SPY, **kw)
    p.cdp = p.ctx.new_cdp_session(p.page)
    return p


def pause(p, ms=1500):
    """The player goes to another app and comes back."""
    p.ev('() => __away(true)')
    p.wait(ms)
    p.ev('() => __away(false)')
    p.wait(800)


def fingers(p, times=12, seed=7):
    """Two fingers at once, all over the screen: taps, a pinch, a swipe of both, one lifted before the other."""
    r = random.Random(seed)
    size = p.page.viewport_size
    w, h = size['width'], size['height']

    def send(kind, pts):
        p.cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})

    for k in range(times):
        a = [r.uniform(8, w - 8), r.uniform(60, h - 8)]
        b = [r.uniform(8, w - 8), r.uniform(60, h - 8)]
        send('touchStart', [(1, *a)])
        send('touchStart', [(1, *a), (2, *b)])
        if k % 3:
            for _ in range(4):
                a = [min(w - 2, max(2, a[0] + r.uniform(-30, 30))), min(h - 2, max(2, a[1] + r.uniform(-30, 30)))]
                b = [min(w - 2, max(2, b[0] + r.uniform(-30, 30))), min(h - 2, max(2, b[1] + r.uniform(-30, 30)))]
                send('touchMove', [(1, *a), (2, *b)])
        if k % 2:
            send('touchMove', [(1, *a)])  # one finger lifted before the other (the one not named is up)
        send('touchEnd', [])
        p.wait(90)
    p.wait(500)


def new_errors(label):
    check(not errors, f'{label}: no error {json.dumps(errors[:3], ensure_ascii=False) if errors else ""}')
    errors.clear()


def home(p):
    p.ev('() => __g.openScreen("home")')
    p.wait(700)
    return p.ev(STATE)


# ---- the places ------------------------------------------------------------------------------------------------------
def go_level(p):
    p.ev("() => { __g.change({ view: '2d' }); __g.begin('level', 20, 0); }")
    p.wait(1200)


def go_egg(p):
    p.ev("() => { __g.change({ view: '3d' }); __g.showHome(); }")
    p.wait(900)
    p.tap('#a-play')
    p.page.wait_for_function(f'{EGG} && {EGG}.open', timeout=SLOW)
    p.wait(800)


def go_garage(p):
    p.ev("__g.store.data.kart.seen.push('first')")  # 5.0: the very first visit is a race at once
    p.ev("() => __g.openScreen('kart')")
    p.page.wait_for_function("__g.kart.active && __g.kart.view === 'garage' && !!document.querySelector('.kt-dock') && !document.querySelector('.kt-veil.on')", timeout=SLOW)
    p.wait(600)


def go_race(p):
    go_garage(p)
    p.tap('.kt-go .cta')
    p.tap('.kt-course[data-course=beach]')
    p.page.wait_for_function("__g.kart.view === 'race' && !document.querySelector('.kt-veil.on') && __g.kart.race.t > 0.3", timeout=SLOW)


def go_duel(p):
    p.ev("() => __g.openScreen('duel')")
    p.tap('.du-hub [data-do=cup]')
    p.tap('.du-hub [data-do=next]')
    p.page.wait_for_function("__g.duel.arena && __g.duel.arena.state === 'play' && !__g.duel.arena.paused", timeout=SLOW)


def go_isle(p):
    p.ev("() => __g.openScreen('isle')")
    p.page.wait_for_function("__g.isle.active && !!document.querySelector('.is-page')", timeout=SLOW)
    p.wait(2500)


def go_shop(p):
    p.ev("() => __g.openScreen('fans')")
    p.tap('#scr-fans [data-go=shop]')
    p.page.wait_for_selector('.shop-grid', timeout=30000)
    p.wait(600)


def go_video(p):
    p.ev("() => __g.openScreen('sets')")
    p.wait(600)
    p.tap('#scr-fans [data-set=world]')
    p.page.wait_for_selector('.show', timeout=30000)
    p.wait(1500)


def out(p, label):
    """However deep the player is, « back » (and yes to what is asked) leads home."""
    for _ in range(8):
        s = p.ev(STATE)
        if s['ui'] == 'home' and not s['over'] and not s['modal'] and not s['kart'] and not s['duel']:
            break
        if s['kart'] == 'race' and p.ev('() => !!document.querySelector(".kt-stop")'):
            p.tap('.kt-stop [data-do=leave]')  # (in a race « back » only holds and goes on: the door is on the pause)
        else:
            p.back()
        p.wait(500)
    s = p.ev(STATE)
    return check(s['ui'] == 'home' and not s['over'] and not s['modal'], f'{label}: « back » leads home {s}')


FAMILY = {'settings': {'style': 'family', 'view': '2d'}, 'level': 130, 'wins': 129, 'steps': {'asked': 1}}  # (the difficulty is chosen)


def part_leave(br):
    print('leave and come back')

    def leave_level(p):
        go_level(p)
        p.ev("() => { for (let i = 0; i < 3; i++) __g.tap(__g.play.board.bestHint()); }")
        p.wait(1500)
        left = p.ev('() => __g.play.board.remaining')
        pause(p)
        check(p.ev('() => __g.play.board.remaining') == left and p.ev(STATE)['ui'] == 'game', 'a level: still there after another app')
        out(p, 'a level')
        p.ev("() => __g.begin('level', 20, 0)")
        p.wait(1200)
        check(p.ev('() => __g.play.board.remaining') == left, f'a level: goes on where it was ({left})')
        p.reload()
        p.ev("() => __g.begin('level', 20, 0)")
        p.wait(1200)
        n = p.ev('() => __g.play.board.remaining')
        check(n == left, f'a level: also after the app was closed ({n}, {left})')
        home(p)
        new_errors('a level')

    def leave_egg(p):
        go_egg(p)
        p.ev(f"() => {{ const q = {EGG}; for (let i = 0; i < 2; i++) {{ const f = q.board.frees(); if (f.length) q.tap(f[0]); }} }}")
        p.wait(2000)
        left = p.ev(f'() => {EGG}.board.left')
        pause(p)
        check(p.ev(f'() => {EGG} && {EGG}.board.left') == left, 'an egg: still there after another app')
        p.ev(f'() => {{ const q = {EGG}; const f = q.board.frees(); if (f.length) q.tap(f[0]); }}')
        p.wait(1500)
        check(p.ev(f'() => {EGG}.board.left') < left, 'an egg: and it still plays')
        left = p.ev(f'() => {EGG}.board.left')
        out(p, 'an egg')
        go_egg(p)
        check(p.ev(f'() => {EGG}.board.left') == left, f'an egg: goes on where it was ({left})')
        out(p, 'an egg')
        new_errors('an egg')

    def leave_race(p):
        go_race(p)
        pause(p, 2500)
        check(p.ev('() => __g.kart.paused && !!document.querySelector(".kt-stop")'), 'a race: the pause stands there after another app')
        t = p.ev('() => __g.kart.race.t')
        p.wait(2000)
        check(abs(p.ev('() => __g.kart.race.t') - t) < 0.05, 'a race: its clock stands')
        p.tap('.kt-stop [data-do=goon]')
        p.until(f'__g.kart.race.t > {t + 0.3}', 'a race: and on it goes', 60000)
        pause(p, 300)
        pause(p, 300)
        check(p.ev("() => document.querySelectorAll('.kt-stop').length") == 1, 'a race: twice away, one pause card')
        out(p, 'a race')
        new_errors('a race')

    def leave_duel(p):
        go_duel(p)
        pause(p, 2500)
        check(p.ev('() => __g.duel.arena && __g.duel.arena.paused && !!document.querySelector(".du-stop")'), 'a duel: stopped after another app')
        p.tap('.du-stop .du-on')
        p.wait(1000)
        check(p.ev('() => __g.duel.arena && !__g.duel.arena.paused'), 'a duel: goes on')
        out(p, 'a duel')
        new_errors('a duel')

    def leave_workshop(p):
        go_shop(p)
        cv = p.page.locator('.shop-grid').bounding_box()
        for fx, fy in ((0.3, 0.3), (0.5, 0.5), (0.7, 0.6)):
            p.page.touchscreen.tap(cv['x'] + cv['width'] * fx, cv['y'] + cv['height'] * fy)
            p.wait(200)
        p.wait(600)
        draft = p.ev('() => JSON.stringify([__g.store.data.shop.draft, __g.store.data.shop.mask])')
        pause(p)
        check(p.ev('() => !!document.querySelector(".shop-grid")'), 'the workshop: still there after another app')
        out(p, 'the workshop')
        go_shop(p)
        check(p.ev('() => JSON.stringify([__g.store.data.shop.draft, __g.store.data.shop.mask])') == draft, 'the workshop: the board on the table is kept')
        out(p, 'the workshop')
        new_errors('the workshop')

    def leave_video(p):
        go_video(p)
        pause(p, 2500)
        check(p.ev('() => !!document.querySelector(".show")'), 'a video: still there after another app')
        p.back()
        check(p.ev('() => !document.querySelector(".show")'), 'a video: « back » closes it')
        out(p, 'a video')
        new_errors('a video')

    for f in (leave_level, leave_egg, leave_race, leave_duel, leave_workshop, leave_video):
        p = phone(br, FAMILY)
        try:
            f(p)
        except Exception as e:
            check(False, f'{f.__name__}: {str(e).splitlines()[0][:200]}')
            new_errors(f.__name__)
        p.close()


def part_fingers(br):
    print('two fingers')
    for name, go in (('home', home), ('a level', go_level), ('an egg', go_egg), ('the garage', go_garage), ('a race', go_race), ('a duel', go_duel),
                     ('the island', go_isle), ('the workshop', go_shop), ('a video', go_video)):
        p = phone(br, FAMILY)
        try:
            go(p)
            fingers(p)
            s = p.ev(STATE)
            print('       after:', s, flush=True)
            if s['kart'] == 'race' and p.ev('() => !__g.kart.paused'):
                p.wait(1500)
                k = p.ev('() => { const k = __g.kart; return JSON.stringify([k.touch ?? null, k.race.karts?.[0]?.steer ?? null, k.race.karts?.[0]?.drift ?? null]); }')
                print('       the car, hands off:', k, flush=True)
            out(p, f'{name}, after two fingers')
            go_level(p)
            n = p.ev('() => __g.play.board.remaining')
            at = p.ev("""() => { const b = __g.play.board, v = __g.view; const a = b.get(b.bestHint()); const c = a.cells[a.cells.length - 1]; const w = __g.play.level.w;
                const r = v.canvas.getBoundingClientRect(); return [r.left + v.sx((c % w) + 0.5), r.top + v.sy(Math.floor(c / w) + 0.5)]; }""")
            p.page.touchscreen.tap(*at)
            p.wait(1200)
            check(p.ev('() => __g.play.board.remaining') == n - 1, f'{name}, after two fingers: one finger still plays')
        except Exception as e:
            check(False, f'{name}: {str(e).splitlines()[0][:200]}')
        new_errors(name)
        p.close()


# ---- saves -----------------------------------------------------------------------------------------------------------
def old_save(version, level):
    """The fields that version wrote."""
    s = {'v': 1, 'level': level, 'stars': {str(i): 1 + i % 3 for i in range(1, level)}, 'hints': 2, 'wins': level - 1,
         'settings': {'sound': True, 'haptics': True, 'theme': 'dark', 'colors': 'dir', 'lang': 'auto'},
         'daily': {'done': {'20000': 3}, 'streak': 1, 'best': 4, 'last': 20000}, 'seen': {'blocked': True, 'zoom': True, 'review': 0}, 'ads': {'lastAt': 0, 'since': 0}}
    if version >= '2.1':
        s['settings'].update({'music': True, 'clock': False})
        s['daily'].update({'shield': -1, 'kept': [], 'fixed': [], 'lost': [], 'score': {}})
        s['seen'].update({'peek': True, 'lock': True, 'bomb': True, 'fog': True, 'pic': True})
        s.update({'stats': {}, 'missions': {'day': -1, 'list': [], 'bonus': False}, 'chests': {}, 'rush': {}, 'pics': {'1': 3, '2': 2}, 'picBest': {}, 'picPages': {}, 'born': 40})
    if version >= '3.1':
        s.update({'runs': [], 'picRun': None, 'picSeen': 0})
    if version >= '4.0':
        s['settings'].update({'style': 'pure', 'view': '2d', 'hard': 1})
        s['d3'] = {'pure': {'level': 3, 'stars': {'1': 3}}, 'family': {'level': 1, 'stars': {}}}
    return s


DAMAGED = {
    'not json': '{"v":1,"level":3',
    'null': 'null',
    'a list': '[1,2,3]',
    'a word': '"hello"',
    'empty object': '{}',
    'level is a word': '{"v":1,"level":"abc","hints":"x","wins":"y"}',
    'level is huge': '{"v":1,"level":1e12,"wins":1e12,"born":40}',
    'level is negative': '{"v":1,"level":-5,"hints":-3}',
    'parts are null': '{"v":1,"level":40,"settings":null,"daily":null,"seen":null,"ads":null,"stars":null,"stats":null,"missions":null,"chests":null,"rush":null,"pics":null,"runs":null,"d3":null,"duel":null,"isle":null,"fan":null,"kart":null,"steps":null,"long":null,"tour":null,"age":null,"shop":null}',
    'parts are of the wrong kind': '{"v":1,"level":40,"settings":7,"daily":"x","seen":[1],"stars":[1,2],"stats":3,"missions":{"list":[null,5]},"runs":[null,1,{"key":"level:40"}],"d3":{"pure":{"at":5,"more":"x"}},"duel":[],"isle":"x","fan":[],"kart":{"cars":"all","best":7},"shop":5,"picRun":{"id":"a"},"age":{"g":9}}',
    'settings unknown': '{"v":1,"level":40,"settings":{"lang":"xx","colors":"nothing","theme":"pink","style":"x","view":"9d","hard":99}}',
    'daily lists wrong': '{"v":1,"level":40,"daily":{"done":null,"score":null,"lost":[1],"kept":"a","streak":"many"},"missions":{"day":0,"list":[{"id":"nothing"}]}}',
    'shop damaged': '{"v":1,"level":40,"shop":{"draft":"zzzz","mask":5,"boards":[null,"x",{}]}}',
    'island damaged': '{"v":1,"level":40,"isle":{"put":[null,{"k":"nothing","x":-5}],"little":{"on":"yes"}}}',
}


def visit(p, label):
    s = p.ev(STATE)
    check(s['ui'] in ('home', 'game'), f'{label}: the game starts {s}')
    for name in ('home', 'continue', 'daily', 'fans', 'free', 'gold', 'clean', 'tower', 'sets', 'duel', 'isle', 'kart'):
        p.ev(f'() => {{ __g.openScreen("{name}"); }}')
        p.wait(2500 if name in ('isle', 'kart') else 500)
        home(p)
    p.ev("() => { __g.ui.closeModal(false); __g.begin('level', __g.store.data.level, 0); }")
    p.wait(900)
    check(p.ev('() => !!__g.play && __g.play.board.remaining > 0'), f'{label}: the next level opens')
    new_errors(label)


def part_saves(br):
    print('old saves')
    p = phone(br)
    real = p.url
    for version in ('1.0', '2.1', '3.1', '4.0'):
        for level in (1, 64, 214, 431):
            label = f'save of {version} at level {level}'
            try:
                put(p, json.dumps(old_save(version, level)))
                got = p.ev('() => [__g.store.data.level, Object.keys(__g.store.data.stars).length]')
                check(got == [level, level - 1], f'{label}: level and stars are kept {got}')
                p.ev('() => __g.ui.closeModal(false)')
                if p.ev("() => !!document.querySelector('.mode-page')"):
                    p.back()
                visit(p, label)
            except Exception as e:
                check(False, f'{label}: {str(e).splitlines()[0][:200]}')
                new_errors(label)
    print('damaged saves')
    for label, raw in DAMAGED.items():
        try:
            put(p, raw)
            visit(p, label)
        except Exception as e:
            check(False, f'{label}: {str(e).splitlines()[0][:200]}')
            new_errors(label)
    p.close()


def put(p, raw):
    p.ev("s => { __g.store.flush = () => {}; __g.store.save = () => {}; localStorage.clear(); localStorage.setItem('fletch.save.v1', s); }", raw)
    p.reload()
    p.wait(500)


def part_storage(br):
    print('storage')
    full = "Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); };"
    none = "Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } });"
    for label, init in (('storage full', full), ('no storage', none)):
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, locale='fr-CH')
        ctx.add_init_script(CHIP + ';' + SPY + ';' + init)
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)[:300]))
        page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
        p = Phone.__new__(Phone)
        p.ctx, p.page = ctx, page
        try:
            page.goto(game_url() + '?debug&ads=off')
            page.wait_for_function('window.__g && __g.ui.current', timeout=60000)
            p.wait(1500)
            visit(p, label)
            p.ev("() => __g.begin('level', 3, 0)")
            p.wait(900)
            for _ in range(40):
                if p.ev('() => __g.play.done'):
                    break
                p.ev('() => __g.tap(__g.play.board.bestHint())')
                p.wait(150)
            check(p.ev('() => __g.play.done || __g.store.data.wins > 0'), f'{label}: a level can be won')  # (the next one comes by itself)
            p.wait(3000)
            new_errors(label + ', a win')
        except Exception as e:
            check(False, f'{label}: {str(e).splitlines()[0][:200]}')
            new_errors(label)
        ctx.close()


LOSE = """() => { window.__lost = __n.gl.filter((g) => !g.isContextLost() && g.canvas.isConnected).map((g) => [g, g.getExtension('WEBGL_lose_context')]);
  __lost.forEach(([, e]) => e.loseContext()); return __lost.length; }"""
BACK = "() => __lost.forEach(([, e]) => { try { e.restoreContext(); } catch (x) {} })"


def part_chip(br):
    print('the graphics chip is lost')
    for name, go in (('an egg', go_egg), ('a race', go_race), ('the island', go_isle), ('the garage', go_garage)):
        for gives_back in (True, False):
            p = phone(br, FAMILY)
            label = f'{name}, chip lost' + ('' if gives_back else ' for good')
            try:
                go(p)
                n = p.ev(LOSE)
                p.wait(1500)
                if gives_back:
                    p.ev(BACK)
                p.wait(8000)
                s = p.ev(STATE)
                print(f'       {label}: {n} contexts, then {s}', flush=True)
                os.makedirs(os.environ.get('OUT', '/tmp/hand'), exist_ok=True)
                p.page.screenshot(path=os.path.join(os.environ.get('OUT', '/tmp/hand'), f'chip-{name.split()[-1]}-{int(gives_back)}.png'), timeout=60000)
                out(p, label)
                go_level(p)
                check(p.ev('() => __g.play.board.remaining') > 0, f'{label}: a flat level plays afterwards')
            except Exception as e:
                check(False, f'{label}: {str(e).splitlines()[0][:200]}')
            # (the game may tell the console that the chip went: that is not an error of its own)
            errors[:] = [e for e in errors if 'context' not in e.lower()]
            new_errors(label)
            p.close()


PAGES = (('home', home), ('a level', go_level), ('an egg', go_egg), ('the garage', go_garage), ('a race', go_race), ('a duel', go_duel),
         ('the island', go_isle), ('the workshop', go_shop), ('a video', go_video),
         ('the fans', lambda p: p.ev("() => __g.openScreen('fans')")), ('the sets', lambda p: p.ev("() => __g.openScreen('sets')")),
         ('the tower', lambda p: p.ev("() => __g.openScreen('tower')")), ('a golden board', lambda p: p.ev("() => __g.openScreen('gold')")),
         ('the settings', lambda p: (home(p), p.tap('#a-settings'))), ('style and difficulty', lambda p: (home(p), p.tap('#a-tune'))))
# parts of the page that must be on the screen wherever one is
OFF = """() => { const W = innerWidth, H = innerHeight; const bad = [];
  if (document.documentElement.scrollWidth > W + 1) bad.push('wider than the screen');
  for (const e of document.querySelectorAll('canvas')) { const r = e.getBoundingClientRect(); let s = e.parentElement; while (s && !(s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).overflowX !== 'visible')) s = s.parentElement; if (!s && r.width > 2 && (r.right > W * 1.6 || r.left < -W * 0.6)) bad.push('a picture off the screen ' + [r.left, r.right, r.width].map(Math.round).join('/') + ' ' + (e.parentElement?.className || '') + ' ' + e.className); }
  for (const e of document.querySelectorAll('.kt-go button, .kt-pause, .du-pause, .box-page button, .show button, .is-page button')) { const r = e.getBoundingClientRect();
    if (r.width && getComputedStyle(e).visibility !== 'hidden' && (r.right > W + 2 || r.bottom > H + 2 || r.left < -2 || r.top < -2) && !e.closest('[class*=scroll], .is-shelf, .du-cup')) bad.push('button off the screen: ' + (e.className || e.textContent.trim().slice(0, 20))); }
  return [...new Set(bad)].slice(0, 6); }"""


def part_turn(br):
    print('the phone is turned')
    for name, go in PAGES:
        p = phone(br, FAMILY)
        try:
            go(p)
            p.wait(600)
            for w, h, how in ((844, 390, 'lying'), (390, 844, 'upright again'), (640, 320, 'small and lying'), (320, 568, 'small')):
                p.page.set_viewport_size({'width': w, 'height': h})
                p.wait(1800 if name in ('an egg', 'a race', 'the island', 'the garage') else 700)
                bad = p.ev(OFF)
                check(not bad, f'{name}, {how}: all on the screen {bad if bad else ""}')
                if bad:
                    p.page.screenshot(path=os.path.join(os.environ.get('OUT', '/tmp/hand'), f'turn-{name.split()[-1]}-{w}.png'), timeout=60000)
            p.page.set_viewport_size({'width': 390, 'height': 844})
            p.wait(1200)
            out(p, f'{name}, after turning')
        except Exception as e:
            check(False, f'{name}: {str(e).splitlines()[0][:200]}')
        new_errors(name)
        p.close()


def part_lang(br):
    print('the language changes in the middle')
    for name, go in PAGES[:-2]:
        p = phone(br, FAMILY)
        try:
            go(p)
            for lang in ('de', 'ar', 'ja', 'fr'):
                p.ev(f"() => __g.change({{ lang: '{lang}' }})")
                p.wait(500)
            p.wait(1000)
            out(p, f'{name}, after other languages')
            left = p.ev("() => [...document.querySelectorAll('#scr-home button')].map((b) => b.textContent).join(' ').match(/[\\u0600-\\u06ff\\u3040-\\u30ff]/g)")
            check(not left, f'{name}: home is French again {left[:5] if left else ""}')
        except Exception as e:
            check(False, f'{name}: {str(e).splitlines()[0][:200]}')
        new_errors(name)
        p.close()


def part_clock(br):
    print('the clock of the phone is set back')
    shift = """const R = Date; const skew = () => Number(sessionStorage.getItem('skew') || 0);
    window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + skew()); } static now() { return R.now() + skew(); } };"""
    p = Phone(br, FAMILY, init=CHIP + ';' + SPY + ';' + shift)

    def at(days):
        p.ev(f"() => sessionStorage.setItem('skew', {days * 86400000})")
        p.ev('() => __away(true)')
        p.ev('() => __away(false)')
        p.wait(900)

    def daily():
        p.ev("() => __g.begin('daily', 0, __g.today())")  # (the « daily » screen is the calendar: no board)
        p.wait(1500)
        for _ in range(200):
            if p.ev('() => !__g.play || __g.play.done'):
                break
            p.ev('() => __g.tap(__g.play.board.bestHint())')
            p.wait(70)
        p.wait(3000)
        p.ev('() => __g.ui.closeModal(false)')
        home(p)
        return p.ev('() => ({ streak: __g.store.data.daily.streak, last: __g.store.data.daily.last, done: Object.keys(__g.store.data.daily.done).length })')

    a = daily()
    at(-3)
    visit(p, 'clock three days back')
    b = daily()
    print('       ', a, b, flush=True)
    check(a['done'] >= 1 and b['streak'] >= 1 and b['done'] >= a['done'], f'three days back: nothing is taken away {a} {b}')
    at(0)
    c = daily()
    check(c['done'] >= b['done'] and c['streak'] >= 1, f'the right day again: still there {c}')
    at(-800)
    visit(p, 'clock two years back')
    at(800)
    visit(p, 'clock two years on')
    p.close()


def part_hour(br):
    minutes = float(os.environ.get('HOUR', '15'))
    print(f'{minutes} minutes of going everywhere')
    p = phone(br, FAMILY)
    p.cdp.send('Performance.enable')

    def measure():
        p.cdp.send('HeapProfiler.collectGarbage')
        m = {x['name']: x['value'] for x in p.cdp.send('Performance.getMetrics')['metrics']}
        return {'mb': round(m['JSHeapUsedSize'] / 1e6, 1), 'listeners': int(m['JSEventListeners']), 'nodes': int(m['Nodes']),
                'iv': p.ev('() => __n.iv.size'), 'canvas': p.ev("() => document.querySelectorAll('canvas').length"), 'gl': p.ev('() => __n.gl.filter((g) => !g.isContextLost()).length')}

    seen = []
    end = time.time() + minutes * 60
    round_ = 0
    while time.time() < end:
        round_ += 1
        for name, go in PAGES:
            try:
                go(p)
                p.wait(1200)
                out(p, name) if p.ev(STATE)['over'] or p.ev(STATE)['ui'] != 'home' else None
            except Exception as e:
                check(False, f'round {round_}, {name}: {str(e).splitlines()[0][:200]}')
                p.reload()
            if time.time() > end:
                break
        home(p)
        m = measure()
        seen.append(m)
        print(f'       round {round_}: {m}', flush=True)
        errors[:] = errors[:5]
    if len(seen) >= 3:
        first, last = seen[1], seen[-1]
        for key, room in (('mb', first['mb'] * 0.5 + 10), ('listeners', 150), ('nodes', 2500), ('iv', 1), ('canvas', 3), ('gl', 3)):
            check(last[key] - first[key] <= room, f'{key} does not grow without end: {first[key]} -> {last[key]} in {len(seen) - 1} rounds')
    new_errors('the long run')
    p.close()


PARTS = {k[5:]: v for k, v in globals().items() if k.startswith('part_')}


def main():
    want = sys.argv[1:] or list(PARTS)
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=GL)
        for name in want:
            try:
                PARTS[name](br)
            except Exception as e:
                check(False, f'{name}: {str(e).splitlines()[0][:300]}')
                new_errors(name)
        br.close()
    done()


if __name__ == '__main__':
    main()
