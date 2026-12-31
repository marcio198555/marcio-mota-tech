"""5.0: the duel (mode-duel.ts, duel-ui.ts): against a toy (win, lose, once more, the cup is kept), two on one phone
(both halves answer at the same moment), leaving in the middle, back.

Usage: python3 tools/e2e_duel.py
"""
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done

CUP0 = "Object.entries(__g.store.data.duel.cup)"
ARENA = "__g.duel.arena"
# the head of a free arrow of one half on the screen (the upper half of two is turned round)
XY = """(i) => { const A = __g.duel.arena; const side = A.sides[i]; const view = A.halves[i].view;
  const id = side.board.bestHint(); const a = side.board.get(id); if (!a) return null;
  const w = side.level.w; const c = a.cells[a.cells.length - 1];
  const r = document.querySelector('.du-half.h' + i + ' .du-canvas canvas:last-child').getBoundingClientRect();
  const x = view.sx((c % w) + 0.5), y = view.sy(Math.floor(c / w) + 0.5);
  return view.turned ? [r.right - x, r.bottom - y] : [r.left + x, r.top + y]; }"""
LEFT = "(i) => __g.duel.arena.sides[i].board.remaining"


def main():
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        p = Phone(br, {'duel': {}})

        def playing():
            return p.until(f"!!{ARENA} && {ARENA}.state === 'play' && !{ARENA}.paused", None, 40000)

        def forward(ms):
            """Moves the clock of the duel by hand."""
            p.ev(f"(ms) => {{ if ({ARENA}) {ARENA}.off -= ms; }}", ms)

        def play_to_the_end(gap=60):
            """The player takes free arrows by touch until the duel is over; returns how many left the board."""
            got = 0
            for _ in range(900):
                st = p.ev(f"{ARENA} ? {ARENA}.state : ''")
                if st == 'over' or not st:
                    break
                if st != 'play':
                    forward(600)
                    p.wait(60)
                    continue
                xy = p.ev(XY, 0)
                if not xy:
                    p.wait(60)
                    continue
                before = p.ev(LEFT, 0)
                p.page.touchscreen.tap(*xy)  # (a lump of snow that lies there is wiped away by the same touch)
                p.wait(gap)
                if p.ev(f"{ARENA} && {ARENA}.state === 'play' ? {ARENA}.sides[0].board.remaining : -1") not in (-1, before):
                    got += 1
            return got

        def let_him_win():
            for _ in range(700):
                if p.ev(f"!{ARENA} || {ARENA}.state === 'over'"):
                    break
                forward(900)
                p.wait(50)

        def nothing_left(label):
            check(p.ev("!__g.duel.arena && !document.querySelector('.du-page, .du-stop, .du-ball')"), f'{label}: nothing of the duel stays behind')

        print('against a toy: the pages')
        p.ev("__g.openScreen('duel')")
        p.until("!!document.querySelector('.du-hub.hub')", 'the page of the duel opens')
        p.tap('.du-hub [data-do=cup]')
        p.until("!!document.querySelector('.du-hub.cup')", 'the cup')
        check(p.page.locator('.du-foe').count() == 12 and p.page.locator('.du-foe.next').count() == 1 and p.page.locator('.du-foe.shut').count() == 11, 'twelve toys, the first one waits')
        p.tap('.du-foe[data-foe="3"]')
        p.wait(300)
        check(p.ev(f"!{ARENA} && !!document.querySelector('.du-tell.on')"), 'a later one cannot be played yet: it says who comes first')
        p.back()
        check(p.ev("!!document.querySelector('.du-hub.hub')"), 'back from the cup leads to the page of the duel')
        p.tap('.du-hub [data-do=cup]')

        print('against a toy: win')
        p.tap('.du-hub [data-do=next]')
        p.until(f"!!{ARENA} && !!document.querySelector('.du-page.solo')", 'the duel begins', 30000)
        check(playing(), 'three, two, one, go')
        p.ev(f"{ARENA}.toy.pace *= 6; {ARENA}.s.foe.pace *= 6")  # the hands of this test are slow on a busy machine: the toy thinks longer in the round that has to be won
        got = play_to_the_end()
        check(got > 4, f'arrows leave by touch: {got}')
        p.until("!!document.querySelector('.du-end .du-btn.main')", 'the card at the end', 30000)
        cup = p.ev(CUP0)
        check(len(cup) == 1 and cup[0][1] in (2, 3), f'the toy is beaten, with its stars: {cup}')
        check(p.ev("__g.store.data.duel.won") == 1 and p.ev("__g.store.data.duel.played") == 1, 'counted as played and won')

        print('against a toy: the next one, lose, once more')
        p.wait(500)
        p.tap('.du-end .du-btn.main')  # the next toy
        p.until(f"!!{ARENA} && {ARENA}.state !== 'over' && !document.querySelector('.du-end')", '"Next" brings the next toy', 30000)
        second = p.ev(f"{ARENA}.s.foe.rival.key")
        check(second != cup[0][0], f'another one: {second}')
        playing()
        let_him_win()
        p.until("!!document.querySelector('.du-end .du-btn.main')", 'a player who does nothing loses', 30000)
        check(p.ev("__g.store.data.duel.played") == 2 and p.ev("__g.store.data.duel.won") == 1, 'played, not won')
        check(p.ev(f"__g.store.data.duel.lost['{second}']") == 1 and len(p.ev(CUP0)) == 1, 'the cup is not moved')
        p.wait(500)
        p.tap('.du-end .du-btn.main')  # once more
        p.until(f"!!{ARENA} && {ARENA}.state !== 'over' && !document.querySelector('.du-end')", '"Once more" starts again', 30000)
        check(p.ev(f"{ARENA}.s.foe.rival.key") == second, 'against the same toy')

        print('leaving in the middle')
        playing()
        p.tap('.du-pause')
        p.until("!!document.querySelector('.du-stop')", 'the pause button stops the duel')
        t0 = p.ev(f"{ARENA}.now")
        p.wait(700)
        check(abs(p.ev(f"{ARENA}.now") - t0) < 5, 'its clock stands still')
        p.tap('.du-stop .du-on')
        p.wait(500)
        check(p.ev(f"!document.querySelector('.du-stop') && {ARENA}.now") > t0 + 200, 'and goes on')
        p.back()
        check(p.ev(f"!!document.querySelector('.du-stop') && {ARENA}.paused"), 'back stops it first')
        p.back()
        p.until("!__g.duel.arena && !!document.querySelector('.du-hub')", 'back once more leaves it')
        nothing_left('after leaving')
        check(p.ev("__g.store.data.duel.played") == 2, 'a duel that is left does not count')
        p.back()
        if p.ev("!!document.querySelector('.du-hub')"):
            p.back()
        p.until("__g.ui.current === 'home' && !__g.duel.active", 'back leads home')

        print('the cup is kept')
        p.ev("__g.store.flush = __g.store.constructor.prototype.flush; __g.store.save = __g.store.constructor.prototype.save; __g.store.save(); __g.store.flush()")
        p.reload()
        p.ev("__g.openScreen('duel')")
        p.tap('.du-hub [data-do=cup]')
        check(p.page.locator('.du-foe.won').count() == 1 and p.ev(CUP0) == cup, 'after closing the game the beaten toy is still beaten')
        p.tap('.du-hub [data-do=home]')
        p.tap('.du-hub [data-do=home]')
        p.until("__g.ui.current === 'home' && !__g.duel.active", 'the arrow at the top leads back')

        print('two on one phone')
        p.ev("__g.openScreen('duel')")
        p.tap('.du-hub [data-do=pair]')
        p.until("!!document.querySelector('.du-page.pair .du-ready')", 'both halves ask who is ready', 30000)
        check(p.page.locator('.du-go').count() == 2, 'one button for each')
        p.tap('.du-half.h0 .du-go')
        p.wait(300)
        check(p.ev(f"{ARENA}.state") == 'ready', 'one alone does not start it')
        p.tap('.du-half.h1 .du-go')
        check(playing(), 'with both it starts')
        cdp = p.ctx.new_cdp_session(p.page)

        def touch(kind, pts):
            cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in pts]})

        a, b = p.ev(XY, 0), p.ev(XY, 1)
        n0, n1 = p.ev(LEFT, 0), p.ev(LEFT, 1)
        touch('touchStart', [(0, a)])
        touch('touchStart', [(0, a), (1, b)])
        p.wait(60)
        touch('touchEnd', [])
        p.wait(250)
        check(p.ev(LEFT, 0) == n0 - 1 and p.ev(LEFT, 1) == n1 - 1, f'two fingers at the same moment: an arrow leaves on each half ({n0}->{p.ev(LEFT, 0)}, {n1}->{p.ev(LEFT, 1)})')
        # one finger rests on its half while the other one plays
        a, b = p.ev(XY, 0), p.ev(XY, 1)
        n0, n1 = p.ev(LEFT, 0), p.ev(LEFT, 1)
        touch('touchStart', [(0, a)])
        p.wait(500)
        touch('touchStart', [(0, a), (1, b)])
        p.wait(60)
        touch('touchEnd', [(1, b)])
        p.wait(250)
        check(p.ev(LEFT, 1) == n1 - 1, 'a finger that rests on one half does not hold up the other one')
        touch('touchEnd', [(0, a)])
        p.wait(200)

        print('two on one phone: to the end, and once more')
        play_to_the_end()
        p.until("document.querySelectorAll('.du-end.two').length === 2", 'each reads the end on his own side', 30000)
        check(p.ev("document.querySelector('.du-half.h0 .du-end').classList.contains('good') && document.querySelector('.du-half.h1 .du-end').classList.contains('bad')"), 'the lower one has won')
        check(p.ev("__g.store.data.duel.pairs") == 1, 'counted')
        p.wait(500)
        p.tap('.du-half.h0 .du-end .du-btn.main')
        p.until("!!document.querySelector('.du-page.pair .du-ready')", '"Once more": both are asked again', 30000)
        p.tap('.du-half.h0 .du-go')
        p.tap('.du-half.h1 .du-go')
        playing()
        play_to_the_end()
        p.until("document.querySelectorAll('.du-end.two').length === 2", None, 30000)
        check(p.ev("document.querySelector('.du-half.h0 .du-score').textContent").replace(' ', '') == '2:0', 'the duels won in this sitting are counted')

        print('two on one phone: leaving')
        p.wait(400)
        p.tap('.du-pause.go-home')
        p.until("!__g.duel.arena && !!document.querySelector('.du-hub')", 'the house leads back to the page of the duel')
        p.tap('.du-hub [data-do=pair]')
        p.until("!!document.querySelector('.du-ready')", None)
        p.back()
        check(p.ev("!!document.querySelector('.du-stop')"), 'back on the ready page asks first')
        p.tap('.du-stop .du-home')
        p.until("!__g.duel.arena && !!document.querySelector('.du-hub')", 'and leaves')
        p.tap('.du-hub [data-do=pair]')
        p.until("!!document.querySelector('.du-ready')", None)
        p.tap('.du-half.h0 .du-go')
        p.tap('.du-half.h1 .du-go')
        p.until(f"{ARENA}.state === 'count'", None)
        p.back()
        p.back()
        nothing_left('left during the count')
        p.wait(3000)
        check(p.ev("!__g.duel.arena && !!document.querySelector('.du-hub')"), 'and nothing starts afterwards')
        p.ev("__g.showHome()")
        check(p.ev("!__g.duel.active && !document.querySelector('.du-hub')"), 'home: the duel is gone')
        p.close()

        print('the plain style, on a narrow phone')
        p = Phone(br, {'settings': {'style': 'pure', 'view': '2d'}}, w=320, h=568)
        p.ev("__g.openScreen('duel')")
        p.tap('.du-hub [data-do=cup]')
        p.tap('.du-hub [data-do=next]')
        check(playing(), 'against the first one, his board small above')
        check(p.ev("!!document.querySelector('.du-stage.mini .du-canvas')"), 'the other board is there')
        check(play_to_the_end() > 4, 'and it can be won')
        p.until("!!document.querySelector('.du-end .du-btn.main')", None, 30000)
        check(len(p.ev(CUP0)) == 1, 'the cup counts in the plain style too')
        p.back()
        p.until("!__g.duel.arena && !!document.querySelector('.du-hub') && !document.querySelector('.du-canvas')", 'back from the card leaves the duel')
        p.close()
        br.close()
    done()


main()
