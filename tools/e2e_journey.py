"""End-to-end test of the journey features of Fletch 2.0: world map, backdrop, home, settings switches,
combo note, daily share text, winter snow, missions of the day. Exit code 1 on any failure.

Usage: python3 tools/e2e_journey.py   (build first: cd game && npm run build)
"""
import os, sys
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
        ev("Object.assign(__g.store.data.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true }); __g.winterForce = false; __g.showHome()")

        def win_current():
            left = ev("__g.play.board.remaining")
            for _ in range(left):
                ev("__g.tap(__g.play.board.bestHint())")
                page.wait_for_timeout(60)
            page.wait_for_timeout(1500)

        # ---- world map ------------------------------------------------------------------------
        print('world map')
        ev("__g.store.data.level = 45; for (let n = 1; n < 45; n++) __g.store.data.stars[n] = 2; __g.openLevels()")
        page.wait_for_timeout(300)
        check(len(page.query_selector_all('.wcard')) == 20, 'the map shows 20 worlds')
        check(len(page.query_selector_all('.wcard:not(.locked)')) == 3, 'three worlds are open at level 45')
        check(page.query_selector('.wcard.cur[data-w="3"]') is not None, 'the current world is highlighted')
        check('20/20' in page.inner_text('.wcard[data-w="1"]') and '40/60' in page.inner_text('.wcard[data-w="1"]'), 'a world card shows levels and stars')
        page.tap('.wcard[data-w="2"]')
        page.wait_for_timeout(250)
        check(len(page.query_selector_all('.tile')) == 20, 'a world shows its 20 level tiles')
        check(ev("[...document.querySelectorAll('.tile')].map(t => +t.dataset.n)[0]") == 21, 'world 2 starts at level 21')
        page.tap('.tile[data-n="33"]')
        page.wait_for_timeout(300)
        check(ev("__g.play.n") == 33 and ev("__g.ui.current") == 'game', 'a world tile starts the right level')
        ev("__g.openLevels(); __g.ui.renderLevels(__g.store.data, 3)")
        check(len(page.query_selector_all('.tile.lock')) == 15 and page.query_selector('.tile.cur[data-n="45"]') is not None, 'levels not reached yet look locked')
        ev("__g.back()")
        page.wait_for_timeout(200)
        check(ev("__g.ui.current") == 'levels' and page.query_selector('.wmap') is not None, 'back from a world returns to the map')
        ev("__g.back()")
        check(ev("__g.ui.current") == 'home', 'back from the map returns home')

        # ---- backdrop -------------------------------------------------------------------------
        print('backdrop')
        check(page.is_visible('#backdrop') and ev("document.querySelector('#backdrop').classList.contains('at-home')"), 'the landscape of the world stands behind the home screen')
        ev("__g.begin('level', 1, 0)")
        page.wait_for_timeout(700)
        check(page.is_visible('#backdrop'), 'the backdrop shows behind the board')
        bg1 = ev("document.getElementById('backdrop').style.background")
        f1 = ev("__g.backdropFx.frames")
        page.wait_for_timeout(500)
        check(ev("__g.backdropFx.frames") > f1 and ev("__g.backdropFx.active"), 'the backdrop moves')
        check(0 < ev("__g.backdropFx.count") <= 24, 'at most 24 particles')
        ev("__g.begin('level', 101, 0)")
        page.wait_for_timeout(300)
        check(ev("document.getElementById('backdrop').style.background") != bg1, 'another world, another backdrop')
        ev("__g.store.data.settings.effects = false; __g.applySettings()")
        page.wait_for_timeout(150)
        f = ev("__g.backdropFx.frames")
        page.wait_for_timeout(300)
        check(not ev("__g.backdropFx.active") and ev("__g.backdropFx.frames") == f and page.is_visible('#backdrop'), 'effects off: still gradient, nothing moves')
        ev("__g.store.data.settings.effects = true; __g.applySettings()")
        page.wait_for_timeout(150)
        check(ev("__g.backdropFx.active"), 'effects on again: moves')
        ev("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))")
        check(not ev("__g.backdropFx.active"), 'stopped when the app is hidden')
        ev("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))")
        check(ev("__g.backdropFx.active"), 'resumes when shown again')
        page.emulate_media(reduced_motion='reduce')
        ev("__g.begin('level', 2, 0)")
        page.wait_for_timeout(300)
        check(not ev("__g.backdropFx.active"), 'phone reduced motion: backdrop is still')
        page.emulate_media(reduced_motion='no-preference')
        ev("__g.showHome()")
        check(not ev("__g.backdropFx.active"), 'moving backdrop off back on the home screen')

        # ---- home -----------------------------------------------------------------------------
        print('home')
        ev("__g.store.data.level = 57; for (let n = 1; n < 57; n++) __g.store.data.stars[n] = 1; __g.showHome()")
        page.wait_for_timeout(300)
        txt = page.inner_text('.h5-sheet')
        check('World 3' in txt and 'Desert' in txt and '16/20' in txt and 'Level 57' in txt, 'hero card: world, progress and level')
        for (w, h) in [(320, 568), (360, 640), (390, 844), (412, 915), (800, 1280)]:
            page.set_viewport_size({'width': w, 'height': h})
            page.wait_for_timeout(250)
            r = ev("""(() => { const q = s => document.querySelector(s).getBoundingClientRect();
              const a = q('#a-settings'), p = q('#a-play'), d = q('#a-daily'), m = q('#a-missions');
              return { bottom: Math.max(a.bottom, m.bottom), top: p.top, w: window.innerWidth, h: window.innerHeight, right: Math.max(a.right, p.right) }; })()""")
            check(r['bottom'] <= r['h'] and r['top'] >= 0 and r['right'] <= r['w'], 'home fits %dx%d' % (w, h))
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(600)
        page.tap('#a-play')
        page.wait_for_timeout(500)
        if ev("__g.ui.modalOpen"):  # 5.0: the first time the game asks how difficult it may be
            ev("[...document.querySelectorAll('#sheet .cta, #sheet .mbtn.primary')].pop().click()")
        page.wait_for_function("__g.play && __g.ui.current === 'game'", timeout=8000)
        check(ev("__g.play.n") == 57, 'Play starts the current level')
        ev("__g.showHome()")
        page.tap('#a-levels')
        page.wait_for_timeout(200)
        check(ev("__g.ui.current") == 'levels', 'the Map button opens the map')
        ev("__g.showHome()")

        # ---- settings switches ----------------------------------------------------------------
        print('settings switches')
        ev("__g.openSettings()")
        page.wait_for_timeout(200)
        check('Padlocks' in page.inner_text('#scr-settings'), 'special arrows has a one-line explanation')
        for key in ('special', 'effects', 'praise'):
            page.tap('label.rowi:has(#s-%s)' % key)
            page.wait_for_timeout(150)
            check(ev("__g.store.data.settings.%s" % key) is False, '%s switch turns off' % key)
        ev("__g.store.flush()")
        check(ev("JSON.parse(localStorage.getItem('fletch.save.v1')).settings.praise") is False, 'switches are saved')
        for key in ('special', 'effects', 'praise'):
            page.tap('label.rowi:has(#s-%s)' % key)
            page.wait_for_timeout(150)
        check(ev("__g.store.data.settings.special && __g.store.data.settings.effects && __g.store.data.settings.praise"), 'switches turn on again')
        ev("__g.showHome()")

        # ---- combo note -----------------------------------------------------------------------
        print('combo')
        ev("__g.begin('level', 3, 0)")
        page.wait_for_timeout(400)
        for _ in range(4):
            ev("__g.tap(__g.play.board.bestHint())")
        txt = ev("document.getElementById('h-note').textContent")
        check('Combo ×' in txt, 'a combo of 3+ shows "Combo ×N" (%s)' % txt)
        box = ev("""(() => { const n = document.getElementById('h-note').getBoundingClientRect(); return n.bottom <= __g.view.sy(0) + 1; })()""")
        check(box, 'the combo note sits above the board')
        ev("__g.store.data.settings.praise = false; __g.begin('level', 3, 0)")
        page.wait_for_timeout(300)
        for _ in range(4):
            ev("__g.tap(__g.play.board.bestHint())")
        check(ev("document.getElementById('h-note').textContent") == '', 'praise off: no combo text')
        ev("__g.store.data.settings.praise = true")

        # ---- daily share ----------------------------------------------------------------------
        print('daily share')
        ev("__g.native.share = (t) => { window.__shared = t; }")
        ev("__g.store.data.daily.streak = 4; __g.store.data.daily.last = __g.today() - 1")
        ev("__g.begin('daily', 0, __g.today())")
        page.wait_for_timeout(300)
        win_current()
        try:  # 5.0: first the stars and the toy that jumps for joy, then the dialog
            page.wait_for_selector('#modal:not(.hidden) #sheet h2', timeout=9000)
        except Exception:
            pass
        check(page.is_visible('#modal'), 'the daily win dialog shows')
        page.click('#sheet .mbtn:has(svg)')
        page.wait_for_timeout(300)
        # 5.0: the film of the board first (show.ts), its button « challenge a friend » sends the link
        ev("(() => { const s = document.querySelector('.show'); if (!s) return; s.querySelector('[data-b=\"0\"]').click(); s.querySelector('.show-x').click(); })()")
        page.wait_for_timeout(150)
        sh = ev("window.__shared || ''")
        print('       ' + sh.replace('\n', ' | '))
        check(sh.startswith('Fletch 🏹 Daily challenge #') and '⭐' in sh and '❤️' in sh and '⏱' in sh, 'share text has title, stars, hearts, time')
        check('🔥 5 days in a row' in sh and '/play/?c=D' in sh and 'play.google.com' not in sh, 'share text has the streak and ends with the play link')
        ev("__g.ui.closeModal(false)")
        ev("__g.store.data.settings.lang = 'fr'; __g.applySettings()")
        fr = ev("(() => { const m = {}; return null; })()")
        ev("__g.showHome()")
        txt = page.inner_text('.h5-sheet')
        check('Monde' in txt, 'texts follow the language (French)')
        ev("__g.store.data.settings.lang = 'en'; __g.applySettings()")

        # ---- winter snow ----------------------------------------------------------------------
        print('winter snow')
        check(not page.is_visible('.h5-event') and not page.is_visible('#snow'), 'no event: no ribbon, no snow')
        ev("__g.winterForce = true; __g.showHome()")
        page.wait_for_timeout(500)
        check(page.is_visible('.h5-event') and 'Winter event' in page.inner_text('.h5-event'), 'the winter ribbon shows on home')
        f = ev("__g.snowFx.frames")
        page.wait_for_timeout(400)
        check(page.is_visible('#snow') and ev("__g.snowFx.frames") > f and ev("__g.snowFx.count") <= 40, 'light snow falls (40 flakes at most)')
        ev("__g.openLevels()")
        page.wait_for_timeout(200)
        check(page.is_visible('#snow') and ev("__g.snowFx.active"), 'snow on the map too')
        ev("__g.begin('level', 5, 0)")
        page.wait_for_timeout(200)
        check(not page.is_visible('#snow') and not ev("__g.snowFx.active"), 'no snow while playing')
        ev("__g.showHome(); document.documentElement.dataset.x = 1; __g.store.data.settings.effects = false; __g.applySettings()")
        page.wait_for_timeout(200)
        check(not ev("__g.snowFx.active"), 'calm: no snow')
        ev("__g.store.data.settings.effects = true; __g.applySettings()")
        page.wait_for_timeout(150)
        ev("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))")
        check(not ev("__g.snowFx.active"), 'snow stops when the app is hidden')
        ev("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))")
        ev("__g.winterForce = false; __g.showHome()")

        # ---- missions -------------------------------------------------------------------------
        print('missions')
        # 2.0.1 PROGRESS: worlds already finished have their chest opened, so a win here gives only mission hints
        ev("__g.store.data.chests = { '1': true, '2': true, '3': true }")
        ev("__g.store.data.missions = { day: __g.today(), bonus: false, list: [ {kind:'arrows', goal:3, have:0, claimed:false}, {kind:'levels', goal:1, have:0, claimed:false}, {kind:'combo', goal:3, have:0, claimed:false} ] }; __g.store.data.hints = 0; __g.showHome()")
        page.wait_for_timeout(200)
        # 5.0: the place in the bottom row carries no count while nothing is done, a dot when a reward waits, then the count
        check(page.is_visible('#a-missions') and page.query_selector('#a-missions .h5-mark, #a-missions .h5-dot') is None, 'home shows the missions card, no mark yet')
        ev("__g.begin('level', 4, 0)")
        page.wait_for_timeout(400)
        for _ in range(3):
            ev("__g.tap(__g.play.board.bestHint())")
        m = ev("__g.store.data.missions.list.map(x => x.have)")
        check(m[0] == 3 and m[2] == 3, 'missions follow the game (arrows %s, combo %s)' % (m[0], m[2]))
        check('Mission' in ev("document.getElementById('h-note').textContent"), 'a finished mission shows a note above the board')
        win_current()
        ev("__g.ui.closeModal(false); __g.showHome()")
        page.wait_for_timeout(200)
        check(page.query_selector('#a-missions .h5-dot') is not None, 'home shows a dot: all three done, rewards wait')
        page.tap('#a-missions')
        page.wait_for_timeout(250)
        check(len(page.query_selector_all('#sheet .mrow')) == 3 and len(page.query_selector_all('#sheet [data-claim]')) == 3, 'the panel lists the three missions with Claim buttons')
        for i in range(3):
            page.tap('#sheet [data-claim]')
            page.wait_for_timeout(250)
        check(ev("__g.store.data.hints") == 5, 'claiming gives 3 hints + 2 bonus (hints: %s)' % ev("__g.store.data.hints"))
        page.tap('#sheet [data-claim]') if page.query_selector('#sheet [data-claim]') else None
        check(ev("__g.store.data.hints") == 5, 'a mission cannot be claimed twice')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(200)
        check(page.query_selector('#a-missions .h5-dot') is None, 'the dot goes away after claiming')
        check('3/3' in page.inner_text('#a-missions'), 'the card then says 3/3')
        ev("__g.store.data.missions.day = __g.today() - 1; __g.newMissionDay(); __g.showHome()")
        check(ev("__g.store.data.missions.day") == ev("__g.today()") and ev("__g.store.data.missions.list.length") == 3 and ev("__g.store.data.missions.list.every(m => m.have === 0 && !m.claimed)"), 'a new day brings new missions')

        # ---- old save ------------------------------------------------------------------------
        print('old save')
        # the running game would write its own save (250 ms timer, or when the page goes away): stop it first
        ev("__g.store.flush = () => {}; __g.store.save = () => {}")
        ev("localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 1, level: 30, stars: {'1': 3}, hints: 4, wins: 5, settings: { theme: 'light' } }))")
        page.reload()
        page.wait_for_timeout(600)
        check(ev("__g.store.data.level") == 30 and ev("__g.store.data.hints") == 4 and 'Level 30' in page.inner_text('.h5-sheet'), 'an old save keeps its progress')

        check(not errors, 'no console errors' + (': ' + '; '.join(errors[:3]) if errors else ''))
        browser.close()


main()
print('\n%d passed, %d failed' % (passed, len(fails)))
sys.exit(1 if fails else 0)
