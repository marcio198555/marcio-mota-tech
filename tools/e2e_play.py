"""End-to-end test of the special arrows of Fletch 2.0 (padlocks and keys, mystery arrows, bombs).
Plays the built game in a phone-sized browser with real touches. Exit code 1 on any failure.

Usage: python3 tools/e2e_play.py   (build first: cd game && npm run build)
"""
import os, sys
from playwright.sync_api import sync_playwright
from serve import game_url

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = game_url() + '?debug'
fails = []
errors = []
passed = 0


def check(cond, label):
    global passed
    if cond:
        passed += 1
        print('  ok   ' + label)
    else:
        fails.append(label)
        print('  FAIL ' + label)


XY = """([id, head]) => { const p = __g.play; const a = p.board.get(id); const w = p.level.w;
  const c = head ? a.cells[a.cells.length - 1] : a.cells[a.cells.length >> 1];
  const r = document.getElementById('board').getBoundingClientRect();
  return [r.left + __g.view.sx((c % w) + 0.5), r.top + __g.view.sy(Math.floor(c / w) + 0.5)]; }"""


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                  has_touch=True, is_mobile=True, locale='en-US')
        page = ctx.new_page()
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
        page.goto(URL)
        page.wait_for_timeout(700)
        ev = page.evaluate

        def tap(aid, head=True):
            x, y = ev(XY, [aid, head])
            page.touchscreen.tap(x, y)
            page.wait_for_timeout(90)

        def begin(n):
            ev("__g.begin('level', %d, 0)" % n)
            page.wait_for_timeout(500)

        def close_card():
            if page.is_visible('#modal'):
                page.click('#sheet .mbtn.primary')
                page.wait_for_timeout(200)

        # ---- padlocks and keys --------------------------------------------------------------
        print('padlocks and keys')
        begin(21)
        check(page.is_visible('#modal') and 'Padlocks' in page.inner_text('#sheet h2'), 'level 21 opens the padlock tutorial card')
        check(page.is_visible('#sheet svg.play-art'), 'the card has a drawing')
        close_card()
        check(not page.is_visible('#modal') and ev("__g.store.data.seen.lock"), 'the card closes and is remembered')
        locks = ev("__g.play.level.arrows.filter(a => a.lock !== undefined).map(a => [a.id, a.lock])")
        check(len(locks) == 1, 'level 21 has exactly one padlock pair')
        L, K = locks[0]
        check(ev("__g.play.board.locked(%d)" % L) and not ev("__g.play.level.arrows.some(a => a.id === %d && a.lock !== undefined)" % K),
              'the padlock is shut and its key is not locked')
        # An early tap on the padlocked arrow (way clear but padlock shut) costs a heart.
        free_locked = ev("(() => { const b = __g.play.board; for (const a of b.arrows) if (a && b.locked(a.id) && b.isFree(a.id)) return a.id; return -1; })()")
        check(free_locked >= 0, 'a padlocked arrow with a clear way exists at the start')
        hearts = ev("__g.play.hearts")
        ev("() => { window.__shook = 0; const v = __g.view; let list = v.jolts; Object.defineProperty(v, 'jolts', { configurable: true, get: () => list, set: (x) => { list = x; const push = x.push.bind(x); x.push = (...a) => { __shook += 1; return push(...a); }; } }); v.jolts = list.slice(); }")
        tap(free_locked)
        check(ev("__g.play.hearts") == hearts - 1 and ev("__g.play.board.get(%d) !== null" % free_locked), 'tapping the padlocked arrow early costs a heart and it stays')
        check(ev("__shook") > 0, 'it shakes (padlock wiggle, key glow)')
        # Free the key: the padlock opens.
        guard = 0
        while ev("__g.play.board.locked(%d)" % L) and guard < 80:
            tap(ev("__g.play.board.bestHint()"))
            page.wait_for_timeout(60)
            guard += 1
        check(not ev("__g.play.board.locked(%d)" % L), 'when the key arrow leaves, the padlock opens')
        check(ev("__g.view.opens.length") > 0, 'the key flies to the padlock (animation running)')
        page.wait_for_timeout(900)
        ok = True
        n = 0
        while ev("__g.play && !__g.play.done") and n < 200:
            aid = ev("__g.play.board.bestHint()")
            before = ev("__g.play.board.remaining")
            tap(aid, head=(n % 2 == 0))
            if ev("__g.play.board.remaining") != before - 1:
                ok = False
                break
            n += 1
        check(ok and ev("__g.play.done"), 'the level is cleared by following the hints')
        page.wait_for_timeout(1200)
        if page.is_visible('#modal'):
            page.keyboard.press('Escape')

        # ---- mystery arrows ------------------------------------------------------------------
        print('mystery arrows')
        begin(41)
        check(page.is_visible('#modal') and 'Mystery' in page.inner_text('#sheet h2'), 'level 41 opens the mystery tutorial card')
        close_card()
        hidden = ev("(() => { const b = __g.play.board; for (const a of b.arrows) if (a && b.isHidden(a.id)) return a.id; return -1; })()")
        check(hidden >= 0, 'mystery arrows are hidden at the start')
        hearts = ev("__g.play.hearts")
        tap(hidden, head=False)
        check(ev("__g.play.hearts") == hearts and ev("__g.play.board.get(%d) !== null" % hidden) and ev("__g.play.mistakes") == 0,
              'tapping a hidden arrow costs nothing and does nothing')
        check(ev("(() => { const b = __g.play.board; return b.freeArrows().every(id => !b.isHidden(id)); })()"), 'every arrow that can leave is revealed')
        # Play on until some arrow reveals.
        was = ev("(() => { const b = __g.play.board; let n = 0; for (const a of b.arrows) if (a && b.isHidden(a.id)) n++; return n; })()")
        revealed_seen = False
        n = 0
        while ev("__g.play && !__g.play.done") and n < 200:
            aid = ev("__g.play.board.bestHint()")
            tap(aid)
            if ev("__g.view.reveals.length") > 0:
                revealed_seen = True
            ok_free = ev("(() => { const b = __g.play.board; return b.freeArrows().every(id => !b.isHidden(id)); })()")
            if not ok_free:
                check(False, 'a free arrow stayed hidden')
                break
            n += 1
        now_hidden = ev("(() => { const b = __g.play.board; let n = 0; for (const a of b.arrows) if (a && b.isHidden(a.id)) n++; return n; })()")
        check(was > 0 and now_hidden < was and revealed_seen, 'mystery arrows flip over when a neighbour cell empties')
        check(ev("__g.play.mistakes") == 0, 'no mistake along the whole level')
        page.wait_for_timeout(1200)
        if page.is_visible('#modal'):
            page.keyboard.press('Escape')

        # ---- bombs ---------------------------------------------------------------------------
        print('bombs')
        begin(61)
        check(page.is_visible('#modal') and 'Bomb' in page.inner_text('#sheet h2'), 'level 61 opens the bomb tutorial card')
        close_card()
        B = ev("__g.play.level.arrows.find(a => a.bomb !== undefined).id")
        start = ev("__g.play.board.bombLeft[%d]" % B)
        total = ev("__g.play.total")
        other = ev("(() => { const b = __g.play.board; return b.freeArrows().find(id => id !== %d); })()" % B)
        tap(other)
        check(ev("__g.play.board.bombLeft[%d]" % B) == start - 1, 'every exit of another arrow lowers the bomb count')
        # Let it go off: keep taking other arrows.
        guard = 0
        while not ev("__g.play.over") and guard < 120:
            nxt = ev("(() => { const b = __g.play.board; const f = b.freeArrows().filter(id => id !== %d); return f.length ? f[0] : -1; })()" % B)
            if nxt < 0:
                break
            tap(nxt)
            guard += 1
        check(ev("__g.play.over") and ev("__g.play.board.bombLeft[%d]" % B) == 0, 'at zero with the bomb on the board, the bomb goes off')
        page.wait_for_timeout(1500)
        check(page.is_visible('#modal') and 'bomb' in page.inner_text('#sheet h2').lower(), 'the "bomb went off" dialog opens')
        check('Try again' in page.inner_text('#sheet'), 'the dialog offers Retry')
        check('+5' in page.inner_text('#sheet'), 'the dialog offers a video for +5 moves when one is ready')
        page.click('#sheet .mbtn:has-text("Try again")')
        page.wait_for_timeout(600)
        check(not ev("__g.play.over") and ev("__g.play.board.remaining") == total and ev("__g.play.board.bombLeft[%d]" % B) == start, 'Retry restarts the board with the full count')
        close_card()
        # Defuse: take the bomb out in time (hints are bomb-aware).
        n = 0
        defused = False
        while ev("__g.play && !__g.play.done") and n < 200:
            aid = ev("__g.play.board.bestHint()")
            if aid == B:
                defused = True
            tap(aid)
            n += 1
        check(defused and ev("__g.play.done") and not ev("__g.play.over"), 'following the hints defuses the bomb and clears the board')
        page.wait_for_timeout(1200)
        if page.is_visible('#modal'):
            page.keyboard.press('Escape')

        # ---- zen mode: no explosion ----------------------------------------------------------
        print('zen mode')
        ev("__g.store.data.settings.zen = true")
        begin(61)
        close_card()
        B = ev("__g.play.level.arrows.find(a => a.bomb !== undefined).id")
        start = ev("__g.play.board.bombLeft[%d]" % B)
        fizzled = False
        last = start
        guard = 0
        while guard < 120:
            nxt = ev("(() => { const b = __g.play.board; const f = b.freeArrows().filter(id => id !== %d); return f.length ? f[0] : -1; })()" % B)
            if nxt < 0:
                break
            tap(nxt)
            cur = ev("__g.play.board.bombLeft[%d]" % B)
            if cur > last:
                fizzled = True
            last = cur
            guard += 1
        check(not ev("__g.play.over") and ev("__g.play.hearts") == 3, 'zen: the bomb never explodes')
        check(fizzled or start > guard, 'zen: the count goes back to its start at zero')
        ev("__g.store.data.settings.zen = false")

        # ---- reduced motion ------------------------------------------------------------------
        print('calm mode')
        page.emulate_media(reduced_motion='reduce')
        begin(21)
        close_card()
        L = ev("__g.play.level.arrows.find(a => a.lock !== undefined).id")
        guard = 0
        while ev("__g.play.board.locked(%d)" % L) and guard < 80:
            tap(ev("__g.play.board.bestHint()"))
            guard += 1
        check(not ev("__g.play.board.locked(%d)" % L) and ev("__g.view.opens.length") == 0, 'calm: the padlock opens at once, with no flying key')
        page.emulate_media(reduced_motion='no-preference')

        # ---- the switch ----------------------------------------------------------------------
        print('special arrows off')
        ev("__g.store.data.settings.special = false")
        ev("__g.store.data.seen.lock = false; __g.store.data.seen.fog = false; __g.store.data.seen.bomb = false")
        for n in (21, 41, 61, 70):
            begin(n)
            plain = ev("__g.play.level.arrows.every(a => a.lock === undefined && a.key === undefined && !a.fog && a.bomb === undefined)")
            check(plain and not page.is_visible('#modal'), 'special off: level %d is classic, with no card' % n)
        ev("__g.store.data.settings.special = true")

        check(not errors, 'no console errors' + (': ' + '; '.join(errors[:3]) if errors else ''))
        browser.close()


main()
print('\n%d passed, %d failed' % (passed, len(fails)))
sys.exit(1 if fails else 0)
