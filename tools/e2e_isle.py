"""5.0: the island of toys (mode-island.ts) and its games: it opens, a toy is visited, « Jouer » opens the sheet, the raft,
hide and seek and the game for the littlest ones start, the way to the races, can be left and leave nothing behind (canvas, timers,
loops); the littlest ones can only be left through the lock, also after the game was closed.
The 3D is drawn without a graphics chip here: a small window, and patience.

Usage: python3 tools/e2e_isle.py
"""
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done

# who keeps an interval or a picture loop going
COUNT = """(() => {
  const C = window.__count = { raf: 0, frames: 0, iv: new Set() };
  const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => R((t) => { C.raf++; f(t); });
  const loop = () => { C.frames++; R(loop); }; R(loop);
  const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
  window.setInterval = (f, ms, ...a) => { const id = si(f, ms, ...a); C.iv.add(id); if (String(f).includes('this.tick()') && ms === 200) (C.band ||= new Set()).add(id); return id; };
  window.clearInterval = (id) => { C.iv.delete(id); ci(id); };
})();"""
HERE = ['fox', 'heart', 'catface', 'dogface', 'teddy', 'bee', 'whale']
LEFT_OVER = """() => ({ canvas: document.querySelectorAll('canvas').length, iv: [...__count.iv].filter((i) => !__count.band?.has(i)).length,  // the band of the home screen plays on once a finger woke the sound body: document.body.children.length,
  page: document.querySelectorAll('.is-page, .ip, .ip-lock, .is-games, .is-list').length })"""
SLOW = 240000


def main():
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        p = Phone(br, {'isle': {'told': 3, 'here': HERE}}, w=320, h=568, query='?debug&ads=off&nolite', init=COUNT)

        def loops():
            """Picture loops that run, beside the one that counts the pictures."""
            a = p.ev('[__count.raf, __count.frames]')
            p.wait(1500)
            b = p.ev('[__count.raf, __count.frames]')
            return (b[0] - a[0]) / max(1, b[1] - a[1])

        def click(selector):
            """A real touch; the 3D page is slow here, so the element is waited for."""
            p.page.wait_for_selector(selector, state='visible', timeout=SLOW)
            p.wait(250)
            p.tap(selector)

        def on_island(label=None):
            return p.until("!!document.querySelector('.is-page.on') && !document.querySelector('.ip') && __g.isle.active", label, SLOW)

        def open_island():
            p.ev("__g.openScreen('isle')")
            return on_island('the island opens')

        def sheet():
            click('.is-bar [data-do=play]')
            p.until("!!document.querySelector('.is-games:not(.off)')", '« Jouer » opens the sheet', SLOW)

        p.wait(1500)
        before = p.ev(LEFT_OVER)
        base = loops()

        print('the island')
        open_island()
        check(p.page.locator('.is-view canvas').count() >= 1, 'it is drawn')
        click('.is-bar [data-do=toys]')
        p.until("!!document.querySelector('.is-list [data-toy]')", 'all its toys as little pictures', SLOW)
        n = p.page.locator('.is-list [data-toy]').count()
        check(n >= len(HERE), f'{n} toys live there')
        click('.is-list [data-toy=fox]')
        p.until("__g.isle.star && __g.isle.star.d.key === 'fox'", 'a toy is visited', SLOW)
        p.until("(document.querySelector('.is-card b') || {}).textContent !== ''", 'its card says its name', SLOW)
        p.back()
        p.until("!__g.isle.star && !!__g.isle.page", 'back lets the toy go first', SLOW)
        sheet()
        cards = p.ev("[...document.querySelectorAll('.is-games [data-game]')].map((b) => b.dataset.game)")
        check(cards == ['kart', 'raft', 'seek', 'little'], f'four games: {cards}')
        p.back()
        p.until("!document.querySelector('.is-games:not(.off)') && !!__g.isle.page", 'back closes the sheet first', SLOW)

        for kind in ['raft', 'seek']:
            print(f'the game: {kind}')
            for way in ['the arrow at the top', 'the back key']:
                sheet()
                click(f'.is-games [data-game={kind}]')
                p.until(f"!!document.querySelector('.ip.{kind}') && !!(__g.isle.game && __g.isle.game.game)", f'{kind} starts', SLOW)
                p.wait(1200)
                if way == 'the back key':
                    p.back()
                else:
                    click('.ip [data-ip=back]')
                on_island(f'{way} leads back to the island')
                check(p.ev("!__g.isle.game && !document.querySelector('.is-page.playing') && document.querySelectorAll('.ip').length === 0"), f'nothing of {kind} stays on the page')

        print('the way to the races')
        sheet()
        p.ev("__g.store.data.kart.seen.push('first')")  # 5.0: the very first visit is a race at once (e2e_kart)
        click('.is-games [data-game=kart]')
        p.until("!!document.querySelector('.kt-dock') && !document.querySelector('.is-page')", 'the garage opens, the island is closed', SLOW)
        p.back()
        p.until("!document.querySelector('.kt-page') && __g.ui.current === 'home'", 'back: the home page', SLOW)
        open_island()

        print('leaving the island')
        p.back()
        p.until("__g.ui.current === 'home' && !__g.isle.active", 'back leaves the island', SLOW)
        p.wait(2500)
        after = p.ev(LEFT_OVER)
        check(after['page'] == 0, 'no part of the island is left in the page')
        check(after['canvas'] <= before['canvas'], f'no canvas more than before: {before["canvas"]} -> {after["canvas"]}')
        check(after['iv'] <= before['iv'], f'no timer more than before: {before["iv"]} -> {after["iv"]}')
        now = loops()
        for _ in range(12):  # (what is winding down when the page is left gets its time: what stays is a leak)
            if now <= base + 0.2:
                break
            now = loops()
        check(now <= base + 0.2, f'no picture loop more than before: {base:.2f} -> {now:.2f} a picture')
        # once more, left in the middle of a game by the way home
        open_island()
        sheet()
        click('.is-games [data-game=raft]')
        p.until("!!document.querySelector('.ip.raft')", None, SLOW)
        p.ev("__g.showHome()")
        p.wait(2500)
        after = p.ev(LEFT_OVER)
        check(after['page'] == 0 and after['canvas'] <= before['canvas'] and after['iv'] <= before['iv'], f'left in the middle of a game: nothing stays behind: {after}')

        print('the littlest ones')
        open_island()
        sheet()
        click('.is-games [data-game=little]')
        locked = "!!document.querySelector('.ip.little') && !!document.querySelector('.ip-lock') && !!__g.isle.game"
        p.until(locked, 'their game starts, with the lock of the grown-ups', SLOW)
        check(p.ev("__g.store.data.isle.little.on") is True, 'the phone remembers that a child is playing')
        p.wait(1200)
        check(p.ev("[...document.querySelectorAll('.ip-top, .ip-jump')].every((e) => getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden')"), 'no other button to press')
        p.back()
        check(p.ev("document.querySelector('.ip-lock').classList.contains('on')"), 'the back key only shows the lock')
        for _ in range(3):
            p.back()
        p.wait(600)
        check(p.ev(locked), 'and does not lead out, however often it is pressed')
        cdp = p.ctx.new_cdp_session(p.page)

        def finger(kind, pts):
            cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y} for x, y in pts]})

        def lock_xy():
            b = p.page.locator('.ip-lock').bounding_box()
            return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

        p.page.touchscreen.tap(*lock_xy())
        p.grown(right=False)
        check(p.ev(locked), 'a wrong sum does not open it')

        print('closed in the middle: the child comes back to the game')

        def close_the_game():
            p.ev("__g.store.flush = __g.store.constructor.prototype.flush; __g.store.save = __g.store.constructor.prototype.save; __g.store.save(); __g.store.flush()")
            p.reload()

        close_the_game()
        if not p.until(locked, 'started from the island, then the game closed: it opens again by itself, still locked', SLOW):
            p.ev("__g.openScreen('little')")  # (so that what follows is checked all the same)
            p.until(locked, None, SLOW)
        p.wait(1500)

        print('the lock opens')
        p.page.touchscreen.tap(*lock_xy())
        p.grown()
        ok = p.until("!__g.isle.active && __g.ui.current === 'home'", 'the right sum leads home', SLOW)
        check(ok and p.ev("__g.store.data.isle.little.on") is False, 'and the phone forgets the child')
        p.wait(2500)
        after = p.ev(LEFT_OVER)
        check(after['page'] == 0 and after['iv'] <= before['iv'], f'nothing of it stays behind: {after}')
        p.ev("__g.store.flush()")
        p.reload()
        p.wait(1500)
        check(p.ev("__g.ui.current === 'home' && !__g.isle.active"), 'the next start is the home screen')

        print('from the home screen')
        p.ev("__g.openScreen('little')")
        p.until(locked, 'straight to the littlest ones', SLOW)
        check(p.ev("__g.store.data.isle.little.on") is True, 'started from outside the island: the phone remembers that a child is playing')
        p.wait(500)
        close_the_game()
        p.until(locked, 'and after closing the game it opens again, still locked', SLOW)
        p.wait(1500)
        p.page.touchscreen.tap(*lock_xy())
        p.grown()
        p.until("!__g.isle.active && __g.ui.current === 'home'", 'the lock leads home, not to the island', SLOW)
        p.close()
        br.close()
    done()


main()
