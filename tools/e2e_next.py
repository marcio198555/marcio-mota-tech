"""End-to-end test of Fletch 2.0.1 "dynamic": Blitz mode, fair taps, zoom kept on restart, winter
daily boards, ambient music (offline render levels), combo note, padlock banner, landscape layout,
blast effects, old saves. Plays the built game in a phone-sized browser with real touches.
Exit code 1 on any failure.

Usage: python3 tools/e2e_next.py   (build first: cd game && npm run build)
"""
import json, os, sys
from playwright.sync_api import sync_playwright
from serve import game_url

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = game_url() + '?debug&ads=off'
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

# A point on the board where a touch could mean two blocked arrows (or null).
DOUBT_SPOT = """(() => { const v = __g.view, l = __g.play.level, r = document.getElementById('board').getBoundingClientRect();
  for (let y = 0.25; y < l.h; y += 0.25) for (let x = 0.25; x < l.w; x += 0.25) {
    const px = v.sx(x), py = v.sy(y); const c = v.pickTap(px, py);
    if (c.alt >= 0) return [r.left + px, r.top + py, c.id, c.alt];
  } return null; })()"""

# Average and worst time of one full board drawing, in ms.
DRAW_TIME = """(n) => { const v = __g.view; const ts = []; for (let i = 0; i < n; i++) { v.dirty = true; const t = performance.now(); v.draw(performance.now()); ts.push(performance.now() - t); }
  ts.sort((a, b) => a - b); return [ts.reduce((a, b) => a + b, 0) / n, ts[n - 1]]; }"""


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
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
            page.wait_for_timeout(60)

        def close_modal():
            if page.is_visible('#modal'):
                page.keyboard.press('Escape')
                page.wait_for_timeout(200)

        ev("Object.assign(__g.store.data.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true }); __g.winterForce = false; __g.showHome()")  # 2.1: the first launch opens level 1

        # ---- music ---------------------------------------------------------------------------
        print('music')
        for key in ['home', 'w1', 'w7', 'daily', 'rush']:
            r = ev("(k) => __Music.renderOffline(16, k, 3)", key)
            check(r['peak'] < 0.9 and r['rms'] > 0.004 and r['jump'] < 0.2,
                  f"music '{key}' renders without clipping or clicks (peak {r['peak']:.2f}, rms {r['rms']:.3f}, max step {r['jump']:.3f})")
        page.click('#a-settings')
        page.wait_for_timeout(250)
        check(page.is_visible('#s-music') or page.locator('#s-music').count() == 1, 'Settings has a Music switch')
        check(ev("__g.music.playing"), 'music plays after the first touch (sound and music on)')
        ev("__g.music.setHidden(true)")
        check(not ev("__g.music.playing"), 'music stops when the app is hidden')
        ev("__g.music.setHidden(false)")
        check(ev("__g.music.playing"), 'and comes back')
        ev("__g.music.hold(true)")
        check(not ev("__g.music.playing"), 'music waits while an ad is on screen')
        ev("__g.music.hold(false)")
        page.locator('#s-music + i.sw').click()
        page.wait_for_timeout(150)
        check(not ev("__g.music.playing") and ev("__g.store.data.settings.music") is False, 'the Music switch turns it off and is saved')
        page.locator('#s-music + i.sw').click()
        page.wait_for_timeout(150)
        check(ev("__g.music.playing"), 'and on again')
        ev("__g.change({ sound: false })")
        check(not ev("__g.music.playing"), 'no music when the sound is off')
        ev("__g.change({ sound: true })")
        ev("__g.showHome()")
        page.wait_for_timeout(200)
        check(ev("__g.music.mood") == 'home', 'home has the calm mood')

        # ---- Blitz: entry ----------------------------------------------------------------------
        print('Blitz')
        # 5.0: in the family style Blitz is one of the challenges (the tile a-fans, shown once it is open); the plain
        # style still has its own tile on the home screen, with a padlock before level 6.
        def blitz_card():
            page.click('#a-fans')
            page.wait_for_timeout(300)

        ev("__g.store.data.level = 5; __g.showHome()")
        page.wait_for_timeout(200)
        blitz_card()
        check(page.query_selector('#scr-fans [data-go="blitz"]') is None, 'before level 6 the challenges have no Blitz')
        ev("__g.store.data.settings.style = 'pure'; __g.showHome()")
        page.wait_for_timeout(200)
        check(page.is_visible('#a-rush') and page.is_visible('#a-rush .h5-mark.shut'), 'plain style: home shows Blitz, locked before level 6')
        page.locator('#a-rush').click(force=True)
        page.wait_for_timeout(200)
        check(ev("__g.ui.current") == 'home' and 'level 6' in page.inner_text('#toast'), 'a locked Blitz says when it opens')
        ev("__g.store.data.level = 12; __g.store.data.wins = 11; __g.showHome()")
        page.wait_for_timeout(200)
        check(page.is_visible('#a-rush') and page.query_selector('#a-rush .h5-mark.shut') is None, 'plain style: Blitz is open from level 6')
        ev("__g.store.data.settings.style = 'family'; __g.showHome()")
        page.wait_for_timeout(200)
        blitz_card()
        card = page.inner_text('#scr-fans [data-go="blitz"]')
        check('Blitz' in card and '60 seconds' in card, 'family style: Blitz is one of the challenges from level 6')
        page.click('#scr-fans [data-go="blitz"]')
        page.wait_for_timeout(300)
        check(page.is_visible('#rush-count') and page.inner_text('#rush-count').strip() in ('3', '2'), '3-2-1 countdown first')
        check(ev("document.getElementById('board').style.opacity") == '0' and ev("!__g.view.interactive"), 'no board in play during the countdown')
        check(page.inner_text('#h-hearts').strip() == '1:00', 'the clock shows 1:00 in the place of the hearts')
        page.wait_for_timeout(2600)
        check(not page.is_visible('#rush-count') and ev("__g.view.interactive") and ev("__g.rushRunning"), 'then the board arrives and the clock runs')
        check(ev("__g.music.mood") == 'rush', 'Blitz has its own livelier music')
        check(not page.is_visible('#b-hint') and not page.is_visible('#b-restart'), 'no hint and no restart in Blitz')
        page.wait_for_timeout(1100)
        left = ev("__g.play.rush.left")
        check(57000 < left < 59900, f'the clock counts down ({left / 1000:.1f} s)')
        # Play the first board by touch.
        n = 0
        while ev("__g.play.rush.boards") == 0 and n < 60:
            if not ev("__g.play.done"):
                tap(ev("__g.play.board.bestHint()"))
            else:
                page.wait_for_timeout(120)
            n += 1
        page.wait_for_timeout(200)
        sc = ev("__g.play.rush.score")
        check(ev("__g.play.rush.boards") == 1 and sc > 0, f'clearing a board scores points ({sc}) and counts it')
        check(page.inner_text('#h-name').strip() == str(sc) and page.is_visible('#h-name img[src$="/blitz.webp"]'), 'the score shows in the top bar')
        check(ev("__g.play.rush.index") == 1 and ev("__g.play.level.w") >= 5 and ev("__g.play.board.remaining") > 0, 'the next board slid in')
        check(ev("__g.view.slideT0 > 0") or ev("document.documentElement.dataset.calm === '1'"), 'it slides (not in calm mode)')
        page.wait_for_timeout(400)
        # A mistake: −3 s, no heart.
        blocked = ev("(() => { const b = __g.play.board; for (const a of b.arrows) if (a && !b.canLeave(a.id) && !b.isHidden(a.id)) return a.id; return -1; })()")
        if blocked >= 0:
            before = ev("__g.play.rush.left")
            ev("(id) => __g.tap(id)", blocked)
            after = ev("__g.play.rush.left")
            check(2700 <= before - after <= 3400, f'a mistake costs 3 s ({(before - after) / 1000:.1f} s)')
            check('hit' in ev("document.getElementById('h-hearts').className") and 'clock' in ev("document.getElementById('h-hearts').className"), 'the clock flashes red, no heart is shown')
        # Leaving asks first, and the clock waits.
        page.click('#b-pause')
        page.wait_for_timeout(200)
        check(page.is_visible('#modal') and 'Leave' in page.inner_text('#sheet'), 'leaving a run asks first')
        a = ev("__g.play.rush.left")
        page.wait_for_timeout(800)
        check(abs(ev("__g.play.rush.left") - a) < 120, 'the clock waits while the dialog is open')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(500)
        check(ev("__g.play.rush.left") < a - 200, 'Keep playing: the clock runs again')
        # Hidden app: the clock loop stops.
        ev("__g.rushPause()")
        check(ev("__g.rushTimer") == 0, 'the clock loop can stop (hidden app)')
        ev("__g.rushResume()")
        # Last ten seconds.
        ev("__g.play.rush.left = 9000")
        page.wait_for_timeout(300)
        check('low' in ev("document.getElementById('h-hearts').className"), 'the last 10 s pulse')
        # End: a record.
        ev("__g.store.data.rush.best = 3; __g.play.rush.score = 54; __g.play.rush.left = 300")
        page.wait_for_timeout(1700)
        txt = page.inner_text('#sheet') if page.is_visible('#modal') else ''
        check("Time's up" in txt and '54' in txt and 'New record' in txt, 'results: score and the new record')
        check(ev("__g.store.data.rush.best") == 54 and ev("__g.store.data.rush.runs") >= 1, 'the record and the run are saved')
        check('Blitz: 50 points' in txt, 'the Blitz trophy is announced at 50 points')
        check(ev("__g.play.over") and not ev("__g.view.interactive"), 'the board stops at the end')
        check(page.locator('#sheet .mbtn').count() == 3, 'Play again, Share, Home')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(400)
        check(page.is_visible('#rush-count') and ev("__g.play.rush.score") == 0, 'Play again starts a new run')
        page.wait_for_timeout(2700)
        ev("__g.play.rush.left = 200")
        page.wait_for_timeout(1300)
        txt = page.inner_text('#sheet') if page.is_visible('#modal') else ''
        check('Record: 54' in txt and 'New record' not in txt, 'a run below the record shows the record')
        page.locator('#sheet .mbtn').nth(2).click()
        page.wait_for_timeout(300)
        check(ev("__g.ui.current") == 'home', 'Home goes home')
        blitz_card()
        check(page.inner_text('#scr-fans [data-go="blitz"] em').strip() == '54', 'the Blitz card shows the record')
        ev("__g.showHome()")
        check(not ev("document.documentElement.querySelector('.rushing')") and ev("__g.rushTimer") == 0, 'leaving Blitz stops the clock and clears its bar')
        ev("__g.begin('level', 12, 0)")
        page.wait_for_timeout(300)
        check(ev("document.querySelectorAll('#h-hearts i').length") == 3 and page.is_visible('#b-hint'), 'a normal level has its hearts and hint again')

        # ---- fair taps -------------------------------------------------------------------------
        print('fair taps')
        found = None
        for lv in [30, 45, 60, 90, 120, 150, 200, 250]:
            ev("(n) => __g.begin('level', n, 0)", lv)
            page.wait_for_timeout(700)
            close_modal()
            found = ev(DOUBT_SPOT)
            if found:
                break
        check(found is not None, 'a board has spots between two blocked arrows')
        if found:
            x, y, a1, a2 = found
            hearts, mistakes = ev("__g.play.hearts"), ev("__g.play.mistakes")
            ev("__g.store.data.seen.tap = false")
            page.touchscreen.tap(x, y)
            page.wait_for_timeout(120)
            check(ev("__g.play.hearts") == hearts and ev("__g.play.mistakes") == mistakes and ev("__g.play.board.remaining") == ev("__g.play.total"),
                  'a doubtful touch costs nothing and fires nothing')
            check(ev("__g.view.doubts && __g.view.doubts.ids.length === 2"), 'both arrows glow')
            check(page.is_visible('#banner') and 'tap the one you want' in page.inner_text('#banner'), 'a banner asks to tap again (first time)')
            check(ev("__g.store.data.seen.tap"), 'the tip is remembered')
            page.wait_for_timeout(3400)
            page.touchscreen.tap(x, y)
            page.wait_for_timeout(150)
            check(not page.is_visible('#banner') and ev("__g.play.hearts") == hearts, 'the second time: glow only, no banner, still no heart lost')
        # A touch just beyond a head (on the drawn point) goes to that arrow.
        ok = True
        tested = 0
        for aid in ev("__g.play.board.arrows.filter(Boolean).map(a => a.id)")[:40]:
            spot = ev("""(id) => { const v = __g.view, p = __g.play, a = p.board.get(id), w = p.level.w; const h = a.cells[a.cells.length - 1];
              const dx = [0, 1, 0, -1][a.dir], dy = [-1, 0, 1, 0][a.dir]; const x = (h % w) + 0.5 + dx * 0.4, y = Math.floor(h / w) + 0.5 + dy * 0.4;
              return v.pickTap(v.sx(x), v.sy(y)); }""", aid)
            tested += 1
            # The point of an arrow belongs to it; only a free arrow may take the touch instead (forgiving rule).
            if spot['id'] != aid and not ev(f"__g.play.board.canLeave({spot['id']})"):
                ok = False
        check(ok and tested > 5, f'a touch on the point of an arrow counts for that arrow ({tested} heads)')
        check(ev("__g.play.mistakes") == 0, 'no mistake from any of these touches')

        # ---- zoom kept on restart --------------------------------------------------------------
        print('zoom')
        ev("__g.begin('level', 200, 0)")
        page.wait_for_timeout(500)
        ev("__g.view.zoomAt(200, 400, 2.2)")
        check(ev("__g.view.zoomed") and page.is_visible('#b-fit'), 'zoomed in: the fit button shows')
        # 5.0: on a board where nothing has happened there is nothing to start again, and no button for it
        check(not ev("getComputedStyle(document.querySelector('#b-restart')).opacity > 0.5"), 'a fresh board offers no restart')
        ev("__g.tap(__g.play.board.bestHint())")
        page.wait_for_timeout(600)
        z = ev("__g.view.zoom")
        page.click('#b-restart')
        page.wait_for_timeout(300)
        check(abs(ev("__g.view.zoom") - z) < 0.01 and page.is_visible('#b-fit'), 'restarting the same board keeps the zoom')
        page.click('#b-fit')
        page.wait_for_timeout(200)
        check(not ev("__g.view.zoomed"), 'the fit button resets the view in one tap')
        ev("__g.view.zoomAt(200, 400, 2.2); __g.begin('level', 201, 0)")
        page.wait_for_timeout(300)
        check(not ev("__g.view.zoomed"), 'another board starts unzoomed')

        # ---- combo note --------------------------------------------------------------------------
        print('combo')
        ev("__g.change({ theme: 'light' }); __g.begin('level', 7, 0)")
        page.wait_for_timeout(700)
        classes = []
        for i in range(10):
            if ev("__g.play.done"):
                break
            tap(ev("__g.play.board.bestHint()"))
            classes.append(ev("document.getElementById('h-note').className"))
        check(any('c1' in c for c in classes) and any('c2' in c and 'big' in c for c in classes), 'combo note escalates at ×5 (colour and size)')
        col = ev("""(() => { const el = document.getElementById('h-note'); const s = getComputedStyle(el); return [s.color, s.backgroundColor]; })()""")
        light = [int(v) for v in col[1].split('(')[1].split(')')[0].split(',')[:3]]  # 5.0: a cream pill
        ink = [int(v) for v in col[0].split('(')[1].split(')')[0].split(',')[:3]]
        check(min(light) >= 230 and sum(ink) < 450, f'the note sits on a light pill in the day theme, in dark ink ({col})')
        ev("__g.change({ theme: 'dark' })")
        page.wait_for_timeout(1500)
        close_modal()

        # ---- padlock banner ----------------------------------------------------------------------
        print('padlock banner')
        ev("__g.begin('level', 21, 0)")
        page.wait_for_timeout(600)
        close_modal()
        fl = ev("(() => { const b = __g.play.board; for (const a of b.arrows) if (a && b.locked(a.id) && b.isFree(a.id)) return a.id; return -1; })()")
        if fl >= 0:
            tap(fl)
            check(page.is_visible('#banner') and 'key' in page.inner_text('#banner').lower(), 'tapping a shut padlock shows the key tip')
            L = fl
            g = 0
            while ev(f"__g.play.board.locked({L})") and g < 60:
                tap(ev("__g.play.board.bestHint()"))
                g += 1
            page.wait_for_timeout(100)
            check(not page.is_visible('#banner'), 'the tip goes away when the padlock opens')
            page.wait_for_timeout(300)
            check(ev("__g.view.glows.length") > 0 or ev("document.documentElement.dataset.calm === '1'"), 'the opened arrow glows (click-and-glow)')

        # ---- bomb blast --------------------------------------------------------------------------
        print('blast')
        ev("__g.change({ zen: false }); __g.begin('level', 61, 0)")
        page.wait_for_timeout(600)
        close_modal()
        B = ev("__g.play.level.arrows.find(a => a.bomb !== undefined).id")
        ev(f"__g.view.explode({B})")
        page.wait_for_timeout(60)
        check(ev("__g.view.shakeT0 > 0") and ev("__g.view.sparks.some(s => s.slow)") and ev("__g.view.sparks.length <= 40"), 'a blast shakes, its debris hangs in slow motion (≤ 40 particles)')
        ev("__g.change({ effects: false })")
        ev(f"__g.view.load(__g.play.level, __g.play.board); __g.view.explode({B})")
        check(ev("__g.view.shakeT0") == 0 and ev("__g.view.sparks.length") == 0, 'calm: no shake, no debris')
        ev("__g.change({ effects: true }); __g.view.endBlast()")
        # Drawing time of a busy board with special arrows and effects.
        ev("__g.begin('level', 200, 0)")
        page.wait_for_timeout(900)
        ev("__g.view.celebrate()")
        avg, worst = ev(DRAW_TIME, 60)
        check(avg < 8, f'a busy board draws fast enough (avg {avg:.2f} ms, worst {worst:.2f} ms, without throttling)')

        # ---- winter daily ------------------------------------------------------------------------
        print('winter daily')
        ev("(d) => __g.begin('daily', 0, d)", 352)
        page.wait_for_timeout(500)
        close_modal()
        check(ev("__g.play.level.shape") in ('tree', 'snowflake', 'gift'), f"a winter day has a winter board ({ev('__g.play.level.shape')})")
        ev("(d) => __g.begin('daily', 0, d)", 300)
        page.wait_for_timeout(400)
        close_modal()
        check(ev("__g.play.level.shape") not in ('tree', 'snowflake', 'gift'), 'an autumn day keeps the usual shapes')

        # ---- landscape ---------------------------------------------------------------------------
        print('landscape')
        page.set_viewport_size({'width': 915, 'height': 412})
        ev("__g.begin('level', 61, 0)")
        page.wait_for_timeout(500)
        close_modal()
        box = ev("""(() => { const v = __g.view, l = __g.play.level, t = document.getElementById('hud-top').offsetHeight;
          return { h: v.sy(l.h) - v.sy(0), avail: window.innerHeight - t, right: v.sx(l.w), hb: document.getElementById('hud-bottom').getBoundingClientRect().left }; })()""")
        check(box['h'] > 0.8 * box['avail'], f"915×412: the board uses the height ({box['h']:.0f} of {box['avail']} px)")
        check(box['right'] < box['hb'], 'the side buttons do not cover the board')
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(200)

        # ---- old saves ---------------------------------------------------------------------------
        print('old saves')
        ev("__g.store.flush = () => {}; __g.store.save = () => {}")  # the page being left must not write over the old save
        ev("localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 30, stars: {'1': 3}, hints: 4, wins: 5, settings: { theme: 'light', sound: true } }))")
        page.reload()
        page.wait_for_timeout(600)
        check(ev("__g.store.data.level") == 30 and ev("__g.store.data.rush.best") == 0 and ev("__g.store.data.settings.music") is True, 'a 1.2.0 save loads: progress kept, Blitz at 0, music on')
        ev("__g.store.flush = () => {}; __g.store.save = () => {}")
        ev("""localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 80, stars: {}, hints: 2, wins: 70, settings: { theme: 'dark', music: true, special: true, effects: true, praise: true },
          seen: { lock: true }, stats: { arrows: 900 }, missions: { day: 1, list: [], bonus: false }, chests: {} }))""")
        page.reload()
        page.wait_for_timeout(600)
        check(ev("__g.store.data.level") == 80 and ev("__g.store.data.stats.arrows") == 900 and ev("__g.store.data.rush.runs") == 0, 'a 2.0.0 save loads: progress kept')
        check(page.is_visible('#a-fans') and page.is_visible('#a-missions'), 'home shows the challenges (with Blitz) and missions')

        check(not errors, 'no console errors' + (': ' + '; '.join(errors[:3]) if errors else ''))
        browser.close()


main()
print('\n%d passed, %d failed' % (passed, len(fails)))
sys.exit(1 if fails else 0)
