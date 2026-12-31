"""End-to-end test of the progress features of Fletch 2.0.1: streak shield and repair, friend challenge
codes, statistics, world chests, save backup, Frost palette and winter trophy, sharing a past day, and the
QA fixes (missions panel, settings rows, home layouts, special-arrow marks on level tiles).
Exit code 1 on any failure.

Usage: python3 tools/e2e_progress.py   (build first: cd game && npm run build)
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


SEEN = "Object.assign(__g.store.data.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true, review: 9 })"


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1,
                                  has_touch=True, is_mobile=True, locale='en-US')
        page = ctx.new_page()
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
        ev = page.evaluate

        def load(save=None):
            """Fresh page, optionally with a stored save (JSON text)."""
            page.goto(URL)
            page.wait_for_timeout(200)
            # the running game writes its save when the page goes away: stop it first
            ev("__g.store.flush = () => {}; __g.store.save = () => {}")
            if save is not None:
                ev("s => { localStorage.setItem('fletch.save.v1', s); }", save)
            else:
                ev("localStorage.removeItem('fletch.save.v1')")
            page.goto(URL)
            page.wait_for_timeout(500)
            ev(SEEN + "; __g.winterForce = false; __g.native.share = (t) => { window.__shared = t; }; __g.showHome()")

        # 5.0: in texts on screen a sign of clay stands where an emoji was (dress.ts); this reads them back as words.
        def dressed(sel):
            return page.eval_on_selector(sel, """(e) => { const c = e.cloneNode(true); c.querySelectorAll('img.cs').forEach((i) => i.replaceWith('[' + i.getAttribute('src').replace(/.*\\//, '').replace('.webp', '') + ']')); return c.textContent; }""")

        def solve(mistakes=0, wait=True):
            if mistakes:
                ev("""(n) => { const p = __g.play; for (let k = 0; k < n; k++) { for (const a of p.board.arrows) { if (a && !p.board.isHidden(a.id) && !p.board.canLeave(a.id)) { __g.tap(a.id); break; } } } }""", mistakes)
            ev("(() => { const p = __g.play; let guard = 999; while (p.board.remaining && guard--) __g.tap(p.board.bestHint()); })()")
            if wait:
                page.wait_for_timeout(1900)

        def sheet():
            return page.inner_text('#sheet') if page.is_visible('#modal') else ''

        def win_day(day, mistakes=0):
            ev("d => __g.begin('daily', 0, d)", day)
            page.wait_for_timeout(150)
            solve(mistakes)
            txt = sheet()
            ev("__g.ui.closeModal(false)")
            return txt

        # ---- old saves --------------------------------------------------------------------------
        print('old saves')
        load('{"v":1,"level":30,"stars":{"1":3,"2":2},"hints":4,"wins":5,"settings":{"theme":"dark"},"daily":{"done":{"350":3},"streak":5,"best":8,"last":350}}')
        today = ev("__g.today()")
        d = ev("__g.store.data.daily")
        check(d['streak'] == 5 and d['shield'] == -1 and d['kept'] == [] and d['fixed'] == [] and d['score'] == {}, '1.2.0 save loads with the new daily fields')
        old = '{"v":1,"level":30,"stars":{"1":3},"hints":4,"wins":5,"settings":{},"daily":{"done":{"%d":3},"streak":6,"best":8,"last":%d}}' % (today - 2, today - 2)
        load(old)
        check(ev("__g.streak()") == 6, 'a streak that missed yesterday is not lost by the update (shield)')
        ev("__g.openDaily()")
        check('Your shield covers yesterday' in page.inner_text('#scr-daily'), 'daily screen says the shield covers yesterday')

        # ---- shield -----------------------------------------------------------------------------
        print('streak shield')
        txt = win_day(today)
        d = ev("__g.store.data.daily")
        check(d['streak'] == 7 and d['last'] == today and (today - 1) in d['kept'], 'winning today after one missed day: the shield keeps the streak (7)')
        check('shield' in txt.lower(), 'the win dialog says the shield kept the streak')
        check(ev("__g.store.data.daily.score[__g.today()].length") == 2, 'hearts and time of the daily win are kept')
        ev("__g.openDaily()")
        # (the shield belongs to the week of the missed day: on a Monday that was last week, and this week's is still whole)
        same_week = (today + 3) // 7 == (today - 1 + 3) // 7
        check(('Shield used this week' in page.inner_text('#scr-daily')) == same_week, 'daily screen shows the shield used this week (not on a Monday: the missed day was last week)')
        check(page.query_selector('#d-cal .kept') is not None or ev("new Date().getDate()") == 1, 'the saved day is marked on the calendar')
        # a second missed day in the same week: no shield, repair
        week = ev("Math.floor((__g.today() + 3 - 1) / 7)")
        ev("d => { const s = __g.store.data.daily; s.done = {}; s.done[d - 2] = 2; s.streak = 4; s.best = 8; s.last = d - 2; s.kept = []; s.fixed = []; s.lost = []; s.shield = Math.floor((d - 1 + 3) / 7); }", today)
        check(ev("__g.streak()") == 4, 'shield already used: the streak still shows (it can be repaired)')
        ev("__g.openDaily()")
        check(page.is_visible('#d-repair') and 'at risk' in page.inner_text('#scr-daily'), 'daily screen offers to repair yesterday')
        check(page.query_selector('#d-cal .fix') is not None or ev("new Date().getDate()") == 1, 'yesterday is highlighted on the calendar')
        page.tap('#d-repair')
        page.wait_for_timeout(200)
        check(ev("__g.play.kind") == 'daily' and ev("__g.play.day") == today - 1, 'Repair plays yesterday\'s board')
        solve()
        txt = sheet()
        ev("__g.ui.closeModal(false)")
        d = ev("__g.store.data.daily")
        check(d['streak'] == 5 and d['last'] == today - 1 and (today - 1) in d['fixed'], 'winning yesterday\'s board repairs the streak (5)')
        check('repaired' in txt.lower(), 'the win dialog says the streak was repaired')
        win_day(today)
        check(ev("__g.store.data.daily.streak") == 6, 'then today continues it (6)')
        # today first, then the repair gives the old streak back
        ev("d => { const s = __g.store.data.daily; s.done = {}; s.done[d - 2] = 2; s.streak = 9; s.best = 9; s.last = d - 2; s.kept = []; s.fixed = []; s.lost = []; s.shield = Math.floor((d - 1 + 3) / 7); }", today)
        win_day(today)
        check(ev("__g.store.data.daily.streak") == 1, 'no shield and no repair: today starts again at 1')
        ev("__g.openDaily()")
        check(page.is_visible('#d-repair') and 'Get your streak back' in page.inner_text('#scr-daily'), 'the daily screen still offers to get it back today')
        win_day(today - 1)
        check(ev("__g.store.data.daily.streak") == 11 and ev("__g.store.data.daily.best") == 11, 'repairing after today gives the streak back (9 + 2 = 11)')
        # two missed days without shield: lost
        ev("d => { const s = __g.store.data.daily; s.done = {}; s.streak = 9; s.last = d - 4; s.kept = []; s.fixed = []; s.lost = []; s.shield = -1; }", today)
        check(ev("__g.streak()") == 0, 'three missed days: the streak is over')
        ev("__g.openDaily()")
        check(not page.is_visible('#d-repair'), 'nothing to repair then')
        # an archive day does not touch the streak
        ev("d => { const s = __g.store.data.daily; s.done = {}; s.streak = 3; s.best = 3; s.last = d - 1; s.kept = []; s.fixed = []; s.lost = []; }", today)
        win_day(today - 5)
        check(ev("__g.store.data.daily.streak") == 3 and ev("__g.store.data.daily.last") == today - 1, 'an older archive day leaves the streak alone')

        # ---- sharing a past day ---------------------------------------------------------------
        print('share a past day')
        ev("d => { const s = __g.store.data.daily; s.done[d - 3] = 3; s.score[d - 3] = [2, 83]; }", today)
        ev("d => __g.progress.dayTapped(d - 3)", today)
        check(page.is_visible('#modal') and 'Share' in sheet() and 'Play again' in sheet(), 'a finished day opens a card with Share and Play again')
        page.click('#sheet .mbtn.primary')
        sh = ev("window.__shared || ''")
        check(('#%d' % (today - 2)) in sh and '❤️❤️🖤' in sh and '1:23' in sh and ('D%d-3-83' % (today - 2)) in sh, 'past-day share text: number, hearts, time and friend code')
        check(sh.endswith('/play/?c=D%d-3-83' % (today - 2)) and 'play.google.com' not in sh, 'the share text ends with the link to that board')
        ev("__g.ui.closeModal(false)")
        ev("d => { const s = __g.store.data.daily; s.done[d - 4] = 2; delete s.score[d - 4]; }", today)
        ev("d => __g.progress.dayTapped(d - 4)", today)
        page.click('#sheet .mbtn.primary')
        sh = ev("window.__shared || ''")
        check('⭐⭐' in sh and '⏱' not in sh and ('D%d-2' % (today - 3)) in sh, 'a day won before 2.0.1 shares its stars without inventing a time')
        ev("__g.ui.closeModal(false)")
        ev("d => { delete __g.store.data.daily.done[d - 6]; }", today)
        ev("d => __g.progress.dayTapped(d - 6)", today)
        page.wait_for_timeout(150)
        check(ev("__g.ui.current") == 'game' and ev("__g.play.day") == today - 6, 'an unfinished past day starts its board')

        # ---- friend codes -----------------------------------------------------------------------
        print('friend codes')
        load()
        ev("__g.store.data.level = 30; for (let n = 1; n < 30; n++) __g.store.data.stars[n] = 2; __g.openDaily()")

        def enter(code):
            ev("__g.openDaily()")
            page.fill('#d-code', code)
            page.click('#d-code-form button')
            page.wait_for_timeout(200)

        enter('hello')
        check(ev("__g.ui.current") == 'daily' and "link or code doesn't work" in page.inner_text('#d-code-err'), 'an invalid code is rejected kindly')
        enter('D%d' % (today + 5))
        check(ev("__g.ui.current") == 'daily' and "hasn't come yet" in page.inner_text('#d-code-err'), 'a future day is rejected')
        for code, n in [('L12', 12), ('l-12', 12), ('Fletch L12', 12), ('fletch 🏹 level 12 🎯 Code: L12-3-83', 12), ('Can you beat me? 👉 https://marcio198555.github.io/play/?c=L12-3-83', 12)]:
            enter(code)
            check(ev("__g.ui.current") == 'game' and ev("__g.play.kind") == 'level' and ev("__g.play.n") == n, 'code "%s" plays level %d' % (code[-48:], n))
        check('beat [star][star][star] · 1:23' in dressed('#banner'), 'the banner shows the score to beat')
        enter('D%d' % (today - 9 + 1))
        check(ev("__g.play.kind") == 'daily' and ev("__g.play.day") == today - 9 and not ev("__g.play.live"), 'a day code plays that day (not live)')
        # a level not reached yet: a practice run that saves nothing
        enter('L88-3-9999')
        check(ev("__g.play.n") == 88 and ev("__g.play.trial") is True and 'Practice run' in page.inner_text('#banner'), 'a level not reached yet is a practice run')
        ev("__g.restart()")
        check(ev("__g.play.friend !== null && __g.play.friend !== undefined"), 'restarting keeps the challenge')
        solve()
        txt = sheet()
        check('Challenge won!' in txt and 'You beat your friend' in txt and 'Friend: [star][star][star]' in dressed('#sheet'), 'beating the friend\'s score: Challenge won!')
        check(ev("__g.store.data.level") == 30 and ev("__g.store.data.stars['88']") is None, 'the practice run saved nothing')
        page.click('#sheet .mbtn.primary')
        sh = ev("window.__shared || ''")
        check('Level 88' in sh and 'L88-3-' in sh, 'challenge back shares the player\'s own code')
        ev("__g.ui.closeModal(false)")
        enter('L5-3-1')
        solve(mistakes=1)
        txt = sheet()
        check('So close!' in txt and 'still ahead' in txt, 'a worse score: the friend is still ahead')
        check(ev("__g.store.data.stars['5']") == 2, 'a reached level replayed from a code keeps its best stars')
        ev("__g.ui.closeModal(false)")
        ev("__g.begin('level', 7, 0)")
        check(not ev("__g.play.friend"), 'another board ends the challenge')
        ev("__g.showHome()")

        # ---- level share text -----------------------------------------------------------------
        print('level share')
        ev("__g.begin('level', 3, 0)")
        solve(wait=False)  # (the strip stays for 3.2 seconds only)
        # 3.0: no dialog after a level: the share button waits in the strip of the next board
        # (pressed inside the page: on a slow machine the 3.2 seconds are over before Playwright has seen two still frames)
        page.wait_for_function("""__g.play.n === 4 && document.querySelector('.hud-row.stripped') && (() => { const b = document.querySelector('#strip [data-do="share"]');
          if (!b || getComputedStyle(b).visibility !== 'visible') return false; b.click(); return true; })()""", timeout=8000)
        ev("(() => { const s = document.querySelector('.show'); s.querySelector('[data-b=\"0\"]').click(); s.querySelector('.show-x').click(); })()")  # 5.0: the film of the board first, its button sends the link
        sh = ev("window.__shared || ''")
        check(sh.startswith('Fletch level 3 cleared in 0:') and '/play/?c=L3-' in sh and 'Code' not in sh, 'level share text has the time and the link with the score')
        ev("__g.ui.closeModal(false)")
        win_day(today)
        ev("window.__shared = ''")

        # ---- statistics -------------------------------------------------------------------------
        print('statistics')
        ev("__g.showHome()")
        page.tap('#a-stats')
        page.wait_for_timeout(250)
        txt = page.inner_text('#scr-stats')
        check(ev("__g.ui.current") == 'stats' and 'Statistics' in txt, 'statistics open from home')
        # The bomb line shows its count once a bomb was defused, else "from level 61" (depends on the day's daily).
        check('Levels cleared' in txt and 'Time played' in txt and 'Best streak' in txt and ('Bombs defused' in txt or '61' in txt), 'statistics show the expected lines')
        lv = ev("Object.keys(__g.store.data.stars).filter(k => __g.store.data.stars[k] > 0).length")
        check(page.inner_text('.st-hero .st-tile:first-child b') == str(lv), 'levels cleared counts the saved progress (%d)' % lv)
        a0 = ev("__g.store.data.stats.arrows")
        ms0 = ev("__g.store.data.stats.playMs")
        ev("__g.begin('level', 4, 0)")
        page.wait_for_timeout(400)
        solve()
        ev("__g.ui.closeModal(false)")
        check(ev("__g.store.data.stats.arrows") > a0 and ev("__g.store.data.stats.playMs") > ms0, 'playing adds arrows and time played')
        ev("__g.back()")
        check(ev("__g.ui.current") == 'home', 'back returns home')

        # ---- world chests -----------------------------------------------------------------------
        print('world chests')
        ev("(() => { const d = __g.store.data; d.level = 20; d.hints = 2; d.chests = {}; for (let n = 1; n < 20; n++) d.stars[n] = 2; delete d.stars[20]; })()")
        ev("__g.begin('level', 20, 0)")
        solve()
        txt = sheet()
        # 3.0: one dialog says everything: the chest opens in the dialog of the last level of its world.
        check(page.is_visible('.chest-stage') and 'Meadow complete: +3 hints' in txt and ev("__g.store.data.chests['1']") is True and ev("__g.store.data.hints") == 5, 'finishing world 1: the chest opens, +3 hints, saved')
        page.click('#sheet .mbtn:has-text("Next")')
        page.wait_for_timeout(250)
        check(ev("__g.play.n") == 21 and not page.is_visible('.chest-stage'), 'Next goes straight on to level 21')
        ev("__g.ui.closeModal(false); __g.begin('level', 20, 0)")
        solve()
        check(not page.is_visible('.chest-stage') and ev("__g.store.data.hints") == 5, 'the chest opens only once')
        ev("__g.ui.closeModal(false)")
        # a world finished before the update: the chest waits on the map
        ev("(() => { const d = __g.store.data; d.level = 45; for (let n = 21; n <= 40; n++) d.stars[n] = 1; d.hints = 98; __g.openLevels(); })()")
        page.wait_for_timeout(200)
        check(page.query_selector('.wcard[data-w="1"] .wchest.open') is not None and page.query_selector('.wcard[data-w="3"] .wchest.closed') is not None, 'the map shows open and closed chests')
        check(page.query_selector('[data-chest="2"]') is not None, 'a world finished earlier shows a chest ready to open')
        page.click('[data-chest="2"]')
        page.wait_for_timeout(250)
        check(page.is_visible('.chest-stage') and ev("__g.store.data.chests['2']") is True and ev("__g.ui.world") is None, 'tapping it opens the chest (and not the world)')
        check(ev("__g.store.data.hints") == 99, 'hints never go past 99')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(200)
        check(page.query_selector('.wcard[data-w="2"] .wchest.open') is not None, 'back on the map the chest is open')
        # level tiles mark the special arrows
        ev("__g.ui.renderLevels(__g.store.data, 3)")
        page.wait_for_timeout(900)
        marks = ev("document.querySelectorAll('.tiles .tkind').length")
        check(marks >= 5 and page.query_selector('.tile[data-n="41"] .tkind img[src$="/mystery.webp"]') is not None and page.query_selector('.tile[data-n="43"] .tkind img[src$="/lock-0.webp"]') is not None, 'level tiles show padlock / mystery / bomb marks (%d)' % marks)
        ev("__g.store.data.settings.special = false; __g.ui.renderLevels(__g.store.data, 3)")
        page.wait_for_timeout(400)
        check(ev("document.querySelectorAll('.tiles .tkind').length") == 0, 'special arrows off: no marks')
        ev("__g.store.data.settings.special = true; __g.showHome()")

        # ---- backup -----------------------------------------------------------------------------
        print('backup')
        ev("(() => { const d = __g.store.data; d.level = 77; d.stars['50'] = 3; d.settings.theme = 'light'; __g.applySettings(); __g.openSettings(); })()")
        check(page.is_visible('#s-export') and page.is_visible('#s-import'), 'settings have export and import')
        page.click('#s-export')
        page.wait_for_timeout(150)
        code = ev("document.getElementById('s-codebox').value")
        check(code.startswith('FLETCH1:') and len(code) > 100, 'export gives a FLETCH1: code')
        page.click('#sheet .mbtn.primary')
        check(ev("window.__shared") == code, 'Share sends the code to the share sheet')
        ev("__g.ui.closeModal(false)")
        ev("(() => { const d = __g.store.data; d.level = 3; d.stars = {}; d.settings.theme = 'dark'; __g.applySettings(); __g.openSettings(); })()")
        page.click('#s-import')
        page.fill('#s-paste', 'FLETCH1:not-a-code')
        page.click('#sheet .mbtn.primary')
        check('not a Fletch backup code' in page.inner_text('#s-paste-err') and ev("__g.store.data.level") == 3, 'an invalid code is rejected, nothing changes')
        page.fill('#s-paste', 'my code:\n' + code[:60] + '\n' + code[60:] + '  ')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(100)
        check('Replace your progress?' in sheet() and 'level 77' in sheet(), 'a valid code asks before replacing, with both levels')
        page.click('#sheet .mbtn.danger')
        page.wait_for_timeout(300)
        check(ev("__g.store.data.level") == 77 and ev("__g.store.data.stars['50']") == 3 and ev("__g.ui.current") == 'home', 'import restores the progress and goes home')
        check(ev("document.documentElement.dataset.theme") == 'light' and ev("JSON.parse(localStorage.getItem('fletch.save.v1')).level") == 77, 'settings applied and the save written at once')
        old_code = 'FLETCH1:' + ev("btoa(JSON.stringify({ v: 1, level: 12, stars: { '1': 3 }, hints: 1, wins: 2, settings: { theme: 'dark' }, daily: { done: {}, streak: 0, best: 0, last: -1 } }))")
        ev("c => { __g.progress.importSave(); document.getElementById('s-paste').value = c; document.querySelector('#sheet .mbtn.primary').click(); document.querySelector('#sheet .mbtn.danger').click(); }", old_code)
        page.wait_for_timeout(200)
        check(ev("__g.store.data.level") == 12 and ev("Array.isArray(__g.store.data.daily.kept) && __g.store.data.stats.arrows === 0"), 'a backup made by 1.2.0 imports with defaults for the new fields')

        # ---- Frost palette and winter trophy ------------------------------------------------------
        print('winter palette and trophy')
        ev("__g.store.data.daily.done = {}; __g.winterForce = false; __g.applySettings(); __g.openSettings()")
        check(page.query_selector('.pal.winter[disabled]') is not None and 'Winter event' in page.inner_text('.pal.winter'), 'outside the event Frost is locked')
        ev("__g.change({ palette: 'frost' })")
        check(ev("__g.view.theme.dirs[0]") != '#7FD4FF', 'a locked Frost cannot be used')
        ev("__g.winterForce = true; __g.applySettings(); __g.openSettings()")
        check(page.query_selector('.pal.winter:not([disabled])') is not None, 'during the event Frost can be chosen')
        ev("__g.change({ palette: 'frost' })")
        check(ev("__g.view.theme.dirs[0]") == '#7FD4FF', 'Frost colours the arrows')
        ev("__g.winterForce = false; __g.applySettings()")
        check(ev("__g.view.theme.dirs[0]") != '#7FD4FF', 'after the event, without a winter win, Frost is put away')
        txt = win_day(351)  # 18 December 2026
        check('Frost colours are yours' in txt, 'the first winter daily win keeps Frost for good (line in the win dialog)')
        ev("__g.applySettings()")
        check(ev("__g.view.theme.dirs[0]") == '#7FD4FF', 'Frost stays after the event once a winter daily is won')
        ev("(() => { const d = __g.store.data.daily; for (let k = 351; k < 363; k++) d.done[k] = 1; })()")
        ev("__g.openTrophies()")
        page.wait_for_timeout(200)
        # 5.0: the trophies are a page of their own (rows), no longer a dialog; five modes brought trophies of their own
        own = page.eval_on_selector_all('#scr-stats .tr-row.own b', 'l => l.map((b) => b.textContent)')
        check('12 winter daily challenges' in own, 'the winter trophy is earned with 12 winter daily challenges')
        rows = ev("document.querySelectorAll('#scr-stats .tr-row').length")
        check(rows == 39 and '/39' in page.inner_text('#scr-stats .tr-head'), 'there are now 39 trophies, one row each (%d)' % rows)
        ev("__g.showHome(); __g.change({ palette: 'classic' })")

        # ---- calm display ----------------------------------------------------------------------
        print('calm')
        ev("__g.store.data.settings.effects = false; __g.applySettings(); __g.progress.chestMoment({ w: 4, hints: 3 }, () => {})")
        page.wait_for_timeout(100)
        check(page.query_selector('.chest-stage.still') is not None, 'calm: the chest is shown open without motion')
        anim = ev("[...document.querySelectorAll('.chest-stage, .chest-stage *')].map((e) => getComputedStyle(e).animationName).filter((a) => a !== 'none')")
        check(anim == [] and ev("document.querySelectorAll('.chest-stage img').length") >= 2, 'calm: no animation on the chest')
        ev("__g.ui.closeModal(false); __g.store.data.settings.effects = true; __g.applySettings()")

        # ---- layout fixes from QA ---------------------------------------------------------------
        print('layouts')
        ev("__g.showHome()")
        for lang in ['fr', 'pt', 'es', 'de', 'it', 'en']:
            for (w, h) in [(360, 640), (320, 568)]:
                page.set_viewport_size({'width': w, 'height': h})
                ev("l => { __g.store.data.settings.lang = l; __g.store.data.level = 80; __g.applySettings(); __g.store.data.missions.list.forEach((m, i) => { m.kind = ['unlock', 'defuse', 'reveal'][i] || m.kind; m.have = m.goal; m.claimed = false; }); __g.openMissions(); }", lang)
                page.wait_for_timeout(120)
                bad = ev("""(() => { let bad = 0; document.querySelectorAll('.mrow').forEach(r => { const t = r.querySelector('.m-txt b').getBoundingClientRect(); const b = r.querySelector('.m-claim'); if (!b) return; const c = b.getBoundingClientRect();
                  if (!(c.left >= t.right - 1 || c.top >= t.bottom - 1)) bad++; if (t.height > 3 * parseFloat(getComputedStyle(r.querySelector('.m-txt b')).lineHeight || 18)) bad++; }); return bad; })()""")
                check(bad == 0, 'missions %s %dx%d: Claim never covers the text' % (lang, w, h))
                ev("__g.ui.closeModal(false); __g.openSettings()")
                page.wait_for_timeout(100)
                off = ev("""(() => { let bad = 0; document.querySelectorAll('.settings label.rowi').forEach(r => { const sw = r.querySelector('.sw'); if (!sw) return; const s = sw.getBoundingClientRect(), t = r.querySelector('span').getBoundingClientRect(); if (s.left < t.right - 1 || s.top > t.bottom) bad++; }); return bad; })()""")
                check(off == 0, 'settings %s %dx%d: every switch stays on the right of its label' % (lang, w, h))
                ev("__g.showHome()")
        page.set_viewport_size({'width': 360, 'height': 640})
        ev("__g.store.data.settings.lang = 'en'; __g.applySettings(); __g.showHome()")
        page.wait_for_timeout(450)
        # 5.0: the logo stands between the two corner buttons, a little under the top edge
        r = ev("""(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), l = q('.h5-brand .logo img'), a = q('#a-card'), b = q('#a-settings');
          return { top: l.top, left: l.left - a.right, right: b.left - l.right }; })()""")
        check(r['top'] >= 12 and r['left'] >= 0 and r['right'] >= 0, 'home 360x640: the logo has room above it and beside the corner buttons %s' % r)
        page.set_viewport_size({'width': 915, 'height': 412})
        ev("__g.showHome()")
        page.wait_for_timeout(450)
        r = ev("""(() => { const b = document.querySelector('.h5-brand').getBoundingClientRect(), a = document.querySelector('.h5-sheet').getBoundingClientRect(), s = document.querySelector('#a-settings').getBoundingClientRect();
          return { bw: b.width, bright: b.right, aleft: a.left, abottom: s.bottom, h: innerHeight }; })()""")
        check(r['bw'] > 0 and r['bright'] <= r['aleft'] and r['abottom'] <= r['h'], 'landscape home: logo beside the actions, everything on screen')
        page.set_viewport_size({'width': 390, 'height': 844})

        ev("__g.store.data.missions.list[0].claimed = false; __g.store.data.missions.list[0].have = __g.store.data.missions.list[0].goal; __g.showHome()")
        # 5.0: the dot of the new design stands still; what it says stays the same: a dot exactly when a reward waits
        check(page.is_visible('#a-missions .h5-dot'), 'missions: a red dot when a reward waits')
        ev("__g.store.data.missions.list.forEach((m) => { m.claimed = true; m.have = m.goal; }); __g.showHome()")
        check(page.query_selector('#a-missions .h5-dot') is None, 'missions: no dot once everything is claimed')

        check(not errors, 'no console errors (%s)' % '; '.join(errors[:3]))
        browser.close()
    print('\n%d passed, %d failed' % (passed, len(fails)))
    for f in fails:
        print('  - ' + f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
