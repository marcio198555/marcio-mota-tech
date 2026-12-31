"""End-to-end test of the melodies of Fletch 3.0, over a small web server of its own (the recordings need one): every
arrow plays the next notes, the line of notes, the echo of a line, the secret title, the singing toys, the album, the
switches, fast hands, phones without the recordings, pictures that go on where they were left.
Exit code 1 on any failure.

Usage: python3 tools/e2e_music.py [--shots out.jpg]   (build first: cd game && npm run build)
"""
import functools, http.server, io, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else ''
fails, errors, asked, passed = [], [], [], 0
SEEN = "{ pic: true, picAsk: true, lock: true, bomb: true, fog: true, zoom: true, peek: true, tap: true, blocked: true, review: 9 }"
SAVE = "(more) => { __g.winterForce = false; __g.setSave({ level: 150, born: 21, wins: 149, pics: { 60: 3 }, picSeen: 60, ...more, settings: { lang: 'en', praise: false, ...(more.settings || {}) }, seen: %s }); }" % SEEN
TITLES = ['Twinkle', 'Ode to', 'Elise', 'Élise', 'Lullaby', 'Jacques', 'Jingle', 'Spring', 'Nachtmusik', 'Night Music', 'Can-can', 'Cancan', 'Mountain King', 'Danube', 'Promenade', 'Row, Row', 'Au clair', 'Minuet', 'Menuet', 'Entertainer', 'Sugar Plum', 'William Tell', 'Swan Lake', 'Susanna']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def check(cond, label):
    global passed
    if cond:
        passed += 1
        print('  ok   ' + label)
    else:
        fails.append(label)
        print('  FAIL ' + label)


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(ROOT, 'game', 'dist')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    home = 'http://127.0.0.1:%d/' % srv.server_address[1]
    shots = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])

        def game(w=360, h=640, block=False, lang='en-US', **more):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=lang, **more)
            page = c.new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: asked.append(r.url))
            if block:
                page.route('**/assets/sound/**', lambda r: r.abort())
            page.goto(home + 'index.html?debug&ads=off&toys=off')
            page.wait_for_function("window.__g && __g.ui.current")
            return c, page

        def picture(page, n, more='{}'):
            page.evaluate(SAVE, page.evaluate('() => (%s)' % more))
            page.evaluate("(n) => { __g.unlock(); __g.picture(n); }", n)

        def ready(page):
            page.wait_for_function("__g.sfx.box.samples.wish.length > 0 && __g.sfx.box.samples.complete", timeout=30000)

        TAP = """() => { const x = __g.sfx.box, f = x.tap.bind(x); let plan = null; x.tap = (k) => (plan = f(k)); const at = x.ctx.currentTime;
          const id = __g.play.board.bestHint(); __g.tap(id); delete x.tap; return { plan, at }; }"""
        LEADS = "__g.sfx.box.heard.filter((n) => n.part === 'lead').map((n) => n.midi)"
        SCORE = "__g.play.tune.notes.map((n) => n.midi)"
        text = lambda page: page.evaluate("document.documentElement.outerHTML.replace(/<script[\\s\\S]*?<\\/script>/g, '')")
        secret = lambda page: not any(x in text(page) for x in TITLES)

        def shoot(page, name):
            if SHOTS:
                shots.append((name, page.screenshot(type='jpeg', quality=88)))

        # ---- the first board of a new player -------------------------------------------------------------------
        print('a new player')
        c, page = game()
        ev = page.evaluate
        page.wait_for_function("performance.getEntriesByType('resource').some((e) => e.name.includes('/sound/'))", timeout=9000)
        t = ev("[performance.getEntriesByName('first-contentful-paint')[0].startTime, performance.getEntriesByType('resource').find((e) => e.name.includes('/sound/')).startTime]")
        check(t[1] - t[0] > 500, 'the recordings come %.1f s after the first board' % ((t[1] - t[0]) / 1000))
        # 4.0.2: the first board of all is level 1; the heart, the first picture, plays Twinkle
        check(ev("__g.play.kind === 'level' && __g.play.n === 1"), 'the first board of all is level 1')
        ev("__g.begin('picture', 1, 0)")
        page.wait_for_timeout(500)
        check(ev("__g.play.kind === 'picture' && __g.play.n === 1 && __g.play.tune.tune.id") == 'twinkle', 'the heart, the first picture, plays Twinkle')
        ev("__g.begin('level', 1, 0)")
        page.wait_for_timeout(500)
        # 4.0.2: the very first board is nothing but its lesson (no progress bar). 5.0: the line of notes above the board is gone
        # on purpose (one bar above); the arrows still play the tune, and from the next board on the plain bar shows the progress
        check(ev("__g.play.n") == 1 and ev("!!__g.play.tune && !document.getElementById('h-tune')") and not page.is_visible('.hud-top .prog'), 'the very first board: it plays its tune, and no bar is shown (the lesson alone)')
        check(ev("__g.play.tune.tune.id") == 'row' and ev("__g.play.tune.from.length") == 6, 'an English phone opens the game with Row, Row, Row Your Boat')
        ev("() => { __g.unlock(); __g.sfx.box.heard = []; }")
        r = ev(TAP)
        h = ev("__g.sfx.box.heard[0]")
        check(h and h['part'] == 'lead' and 0 <= h['t'] - r['at'] < 0.01 and h['midi'] == ev(SCORE)[0], 'the first arrow sounds at once: %.1f ms' % ((h['t'] - r['at']) * 1000 if h else -1))
        check(secret(page), 'the title of the tune is not on the page')
        ev("__g.begin('level', 2, 0)")
        page.wait_for_timeout(500)
        check(ev("__g.play.n") == 2 and page.is_visible('.hud-top .prog'), 'level 2 has its progress bar')
        c.close()
        for lang, song in (('fr-FR', 'clair'), ('ja-JP', 'sakura'), ('es-ES', 'jacques')):
            c, page = game(lang=lang)
            page.wait_for_function("__g.play && __g.play.tune")
            page.evaluate("__g.begin('level', 1, 0)")
            check(page.evaluate("__g.play.tune.tune.id") == song, 'a phone in %s: %s' % (lang, song))
            c.close()

        # ---- a whole picture --------------------------------------------------------------------------------------
        print('the fox')
        c, page = game()
        ev = page.evaluate
        picture(page, 2)
        ready(page)
        page.wait_for_timeout(900)
        ev("() => { __g.sfx.box.heard = []; }")
        total = ev("__g.play.tune.from.length") - 1
        late, plans = [], []
        for k in range(total):
            r = ev(TAP)
            plans.append(r['plan'])
            # What sounds with this touch: its own note, or one that a quick hand left waiting (two are never closer than 75 ms).
            late.append(max(0, min(t for t in ev("__g.sfx.box.heard.filter((x) => x.part === 'lead').map((x) => x.t)") if t >= r['at'] - .076) - r['at']))
            if k == 3:  # the end of the first line: a longer look at the board
                page.wait_for_timeout(5400)
                e = ev("__g.sfx.box.heard.filter((n) => n.part === 'echo').map((n) => n.midi)")
                # 5.0: where the band of the world plays, it fills the silence; without it the music box repeats the line
                live = ev("__g.sfx.box.joined")
                check(e == ([] if live else ev(SCORE)[:7]), 'the band fills the silence after the line' if live else 'the music box repeats the line')
            elif k == 7:  # the next arrow comes before the echo is over
                page.wait_for_timeout(2300)
                shoot(page, 'in play')
            elif k == 5:
                page.wait_for_timeout(900)
                ev("() => { __g.sfx.box.dull(); }")
                m = ev("__g.sfx.box.heard.filter((n) => n.part === 'mute')")
                check(len(m) == 1 and len(ev(LEADS)) == ev("__g.play.tune.from[6]"), 'a blocked arrow: a dull pluck in the key, the tune waits')
                page.wait_for_timeout(330)
            else:
                page.wait_for_timeout(330)
            if k == total // 2:
                check(secret(page), 'half of the arrows: the title is still a secret')
        check(max(late) < 0.02, 'every arrow sounds with its touch (%.1f ms at most)' % (max(late) * 1000))
        check(all(p['last'] - p['first'] >= 1 for p in plans) and plans[-1]['last'] == 42, 'the last arrow lands on the last note')
        page.wait_for_function("__g.sfx.box.mouth() > .5", timeout=6000)
        check(True, 'the fox opens its mouth')
        shoot(page, 'the finale')
        page.wait_for_selector('#modal:not(.hidden) #sheet .tune-line', timeout=9000)
        check(ev(LEADS)[:42] == ev(SCORE), 'all 42 notes of Twinkle were played, once and in order')
        voice = ev("__g.sfx.box.heard.filter((n) => n.part === 'voice')")
        check(len(voice) == 7 and voice[0]['by'] == 'la', 'the toy sings the closing phrase')
        by = ev("[...new Set(__g.sfx.box.heard.filter((n) => n.part !== 'mute').map((n) => n.by))]")
        check('code' not in by and {'box', 'harp', 'strings'} <= set(by), 'by recorded instruments: ' + ', '.join(by))
        check('Twinkle' in page.inner_text('#sheet .tune-line'), 'the title comes with the picture: ' + page.inner_text('#sheet .tune-line'))
        page.wait_for_timeout(700)
        shoot(page, 'the title')
        page.wait_for_function("__g.sfx.box.mouth() === 0", timeout=6000)
        check(True, 'and closes it')
        c.close()

        # ---- a picture that goes on, and very fast hands ---------------------------------------------------------------
        print('fast hands')
        c, page = game()
        ev = page.evaluate
        picture(page, 9, '{ settings: { lang: "fr" } }')
        ready(page)
        page.wait_for_timeout(900)
        ev("() => { __g.sfx.box.heard = []; }")
        for k in range(10):
            ev(TAP)
            page.wait_for_timeout(25)
        lit = ev("__g.play.tune.from[10]")
        page.wait_for_timeout(2500)
        t = ev("__g.sfx.box.heard.filter((n) => n.part === 'lead').map((n) => n.t)")
        check(ev(LEADS) == ev(SCORE)[:lit] and all(y - x > .04 for x, y in zip(t, t[1:])), 'ten arrows in half a second: every note, in order, one after another')
        if fails and fails[-1].startswith('ten arrows'):
            print(ev(LEADS), ev(SCORE)[:lit], [round(x - t[0], 3) for x in t])
        ev("() => { __g.showHome(); }")
        page.wait_for_timeout(200)
        ev("() => { __g.picture(9); }")
        page.wait_for_timeout(1100)
        check(ev("__g.play.gone.length") == 10 and ev("__g.play.board.remaining") == ev("__g.play.total") - 10, 'a picture goes on where it was left')
        ev("() => { __g.sfx.box.heard = []; }")
        ev(TAP)
        check(ev(LEADS)[0] == ev(SCORE)[lit], 'and with the next note of its tune')
        c.close()

        # ---- the album ------------------------------------------------------------------------------------------------
        print('the album')
        c, page = game()
        ev = page.evaluate

        def soon(js, ms=2500):  # a slow machine needs a moment
            try:
                page.wait_for_function(js, timeout=ms)
                return True
            except Exception:
                return False
        ev(SAVE, ev("() => ({ pics: { 1: 3, 2: 3, 8: 2 }, picBest: { 1: 21, 2: 48, 8: 60 } })"))
        ev("() => { __g.unlock(); __g.album(); __g.sfx.box.heard = []; }")
        page.wait_for_timeout(300)
        page.click('.pcard[data-id="8"]')
        page.wait_for_function("__g.sfx.box.mouth() > .4", timeout=5000)
        check(ev("__g.sfx.box.performing") and ev("__g.music.back") is True, 'a touched toy sings, the music of the game makes room')
        check(ev("__g.sfx.box.heard.some((n) => n.part === 'voice' && n.by === 'miau')"), 'the cat: miau')
        check(ev("document.querySelector('.pic-hero').style.transform").startswith('scale'), 'it stretches with its song')
        shoot(page, 'the album')
        page.click('.pic-hero')
        check(soon("!__g.sfx.box.performing && __g.music.back === false && __g.sfx.box.mouth() === 0"), 'a second touch: silence, and the music comes back')
        page.click('.tune-play')
        check(soon("__g.sfx.box.performing"), 'a touch on the title starts it again')
        page.click('#sheet .mbtn:last-child')
        page.wait_for_timeout(200)
        check(not ev("__g.sfx.box.performing") and ev("__g.music.back") is False, 'closing the picture ends the song')
        c.close()

        # ---- without sound ------------------------------------------------------------------------------------------------
        print('switches')
        c, page = game()
        ev = page.evaluate
        picture(page, 1, "{ settings: { sound: false } }")
        page.wait_for_timeout(1000)
        for k in range(14):
            p = ev("() => { const x = __g.sfx.box, f = x.tap.bind(x); let plan = null; x.tap = (k) => (plan = f(k)); __g.tap(__g.play.board.bestHint()); delete x.tap; return plan; }")
            page.wait_for_timeout(120)
        check(p and p['last'] == 14 and ev("__g.play.total - __g.play.board.remaining") == 14, 'with the sound off the tune goes on all the same')
        page.wait_for_function("__g.sfx.box.mouth() > .5", timeout=6000)
        check(True, 'and the heart sings in silence')
        c.close()
        c, page = game()
        ev = page.evaluate
        picture(page, 1, "{ settings: { melodies: false } }")
        page.wait_for_timeout(900)
        check(ev("__g.play.tune") is None and not page.is_visible('#h-tune') and page.is_visible('.hud-top .prog'), 'melodies off: the progress bar of before')
        ev("() => { __g.sfx.box.heard = []; __g.tap(__g.play.board.bestHint()); }")
        check(ev("__g.sfx.box.heard.length") == 0, 'and its sounds of before')
        ev("() => { __g.showHome(); __g.ui.openSettings ? __g.ui.openSettings() : document.querySelector('#h-settings, #a-settings, [data-act=\"settings\"]')?.click(); }")
        page.wait_for_timeout(300)
        if page.query_selector('#s-melodies'):
            check(ev("document.getElementById('s-melodies').checked") is False, 'the switch in Settings shows it')
            ev("() => document.getElementById('s-melodies').closest('label').click()")
            check(ev("__g.store.data.settings.melodies") is True, 'and turns the melodies on again')
            shoot(page, 'settings')
        else:
            check(False, 'the switch in Settings')
        c.close()

        # ---- without the recordings -------------------------------------------------------------------------------------------
        print('no recordings')
        c, page = game(block=True)
        ev = page.evaluate
        picture(page, 1)
        page.wait_for_timeout(1800)
        ev("() => { __g.sfx.box.heard = []; }")
        for k in range(14):
            ev(TAP)
            page.wait_for_timeout(90)
        page.wait_for_function("__g.sfx.box.mouth() > .5", timeout=6000)
        check(ev("__g.sfx.box.heard.filter((n) => n.part !== 'voice').every((n) => n.by === 'code')") and ev(LEADS)[:14] == ev(SCORE), 'the sounds of the code play the tune, and the toy sings')
        c.close()

        # ---- a cheap phone, calm mode, other shapes of screen -------------------------------------------------------------------
        print('other phones')
        before = len(asked)
        c, page = game()
        ev = page.evaluate
        ev("() => { const s = __g.sfx.box; s.samples.want([]); }")
        c.close()
        for name, w, h, theme, lang, calm in (('light', 360, 640, 'light', 'en', False), ('landscape', 844, 390, 'dark', 'en', False), ('right to left', 412, 915, 'dark', 'ar', False), ('calm', 320, 568, 'dark', 'fr', True)):
            c, page = game(w, h, **({'reduced_motion': 'reduce'} if calm else {}))
            ev = page.evaluate
            picture(page, 14, "{ settings: { lang: '%s', theme: '%s' } }" % (lang, theme))
            page.wait_for_timeout(1000)
            for k in range(17):
                ev(TAP)
                page.wait_for_timeout(70)
            page.wait_for_timeout(260)
            r = ev("(() => { const a = document.querySelector('.hud-top .prog').getBoundingClientRect(); const o = ['.hud-top', '#board'].map((q) => document.querySelector(q).getBoundingClientRect()); return [a.left, a.top, a.right, a.bottom, o[0].left, o[0].right, innerWidth]; })()")
            check(r[0] >= 0 and r[2] <= r[6] + .5 and r[3] - r[1] >= 3 and ev("__g.play.gone.length") == 17, '%s, %dx%d: the progress bar is on the screen and the tune goes on' % (name, w, h))
            if calm:
                check(ev("__g.view.notes.length") == 0, 'calm: no note flies')
            shoot(page, name)
            c.close()
        b.close()
    check(all(u.startswith((home, 'data:', 'blob:')) for u in asked), 'nothing is asked from anywhere else')
    check(not errors, 'no errors ' + ' | '.join(errors[:3]))
    if SHOTS:
        from PIL import Image, ImageDraw
        H, x, tiles = 640, 0, []
        for name, data in shots:
            im = Image.open(io.BytesIO(data)).convert('RGB')
            im = im.resize((round(im.width * H / im.height), H)) if im.height > im.width else im.resize((640, round(640 * im.height / im.width)))
            tiles.append((name, im))
        row = Image.new('RGB', (sum(i.width + 8 for _, i in tiles), H + 18), 'white')
        for name, im in tiles:
            row.paste(im, (x, 18))
            ImageDraw.Draw(row).text((x + 4, 3), name, fill='black')
            x += im.width + 8
        row.save(SHOTS, quality=88)
    print(f'{passed} passed, {len(fails)} failed')
    for f in fails:
        print('FAILED: ' + f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
