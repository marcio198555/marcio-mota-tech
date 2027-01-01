"""Kart races over the net on the stand-in server: several browsers, late, uneven and lost messages, somebody who leaves,
a phone put aside, a full server. After `npm run build`:
  python3 tools/e2e_online_race.py [pictures-folder] [scene ...]     scenes: two friends four full doors refused ten slow2 slow4 slow8 (LAG=300)
FAKE=1: a graphics chip that only pretends (tools/online/pretend_gpu.js): for behaviour and bytes, the 3D is blank.
The race is driven by the game itself (kart.ff), pictures are only drawn when one is taken. Bytes are those the stand-in
server counts (bodies and headers, per browser)."""
import functools, http.server, json, os, subprocess, sys, threading, time, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.environ.get('DIST5') or os.path.join(ROOT, 'game', 'dist')
OUT = os.environ.get('OUT') or '/tmp/online-race'
SAVE = {'v': 1, 'level': 24, 'wins': 23, 'born': 40, 'age': {'g': 3, 'at': 4e12}, 'settings': {'style': 'family', 'view': '2d', 'clock': False, 'theme': 'dark'},
        'seen': {'lock': True, 'fog': True, 'bomb': True, 'zoom': True, 'blocked': True, 'peek': True, 'review': 9, 'offer3d': True}}
TOYS = ['fox', 'penguin', 'panda', 'robot', 'catface', 'frog', 'koala', 'owl']
LAG = int(os.environ.get('LAG') or 300)
bad = []
LIVE = []


def check(ok, what):
    print(('ok   ' if ok else 'FAIL ') + what, flush=True)
    if not ok:
        bad.append(what)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def copyfile(self, s, o):
        try:
            super().copyfile(s, o)
        except (BrokenPipeError, ConnectionResetError):
            pass


class Net:
    def __init__(s, players, lag=90, jitter=80, loss=3, w=412, h=860, lang='fr'):
        s.srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=DIST))
        threading.Thread(target=s.srv.serve_forever, daemon=True).start()
        s.base = f'http://127.0.0.1:{s.srv.server_address[1]}/index.html'
        s.child = subprocess.Popen(['node', os.path.join(ROOT, 'tools/online/server.mjs'), '0', str(lag), str(jitter), str(loss)], stdout=subprocess.PIPE, text=True)
        s.port = json.loads(s.child.stdout.readline())['port']
        s.pw = sync_playwright().start()
        s.br = s.pw.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'])
        s.p, s.errs = [], []
        s.writes = []  # (phone, what, answer) of what is written once for a room
        LIVE.append(s)
        for i in range(players):
            c = s.br.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, locale=lang)
            if os.environ.get('FAKE'):
                c.add_init_script(path=os.path.join(ROOT, 'tools/online/pretend_gpu.js'))
            p = c.new_page()
            p.set_default_timeout(180000)  # two cores, several phones
            s.p.append(p)
            p.on('response', lambda r, i=i: s.writes.append((i, r.url.split('/db/')[1].split('.json')[0], r.url.split('override=')[-1].split('&')[0], r.status)) if '/db/' in r.url and r.request.method == 'POST' and ('/r/' in r.url or 'override=DELETE' in r.url and '/kw/' in r.url) else None)
            p.on('pageerror', lambda e, i=i: s.errs.append(f'page {i}: ' + str(e.stack or e)[:700]))
            p.on('response', lambda r, i=i: s.errs.append(f'{i}: 404 {r.url}') if r.status == 404 else None)
            p.on('console', lambda m, i=i: s.errs.append(f'{i}: ' + m.text[:300]) if m.type == 'error' and 'vibrate' not in m.text and not any(c in m.text for c in ('401', '402', '403', '404', '429', '500', '503', 'ERR_')) else None)
            sv = dict(json.loads(json.dumps(SAVE)), duel={'toy': TOYS[i], 'net': {}})
            q = f'?debug&ads=off&net={s.port}&as={i + 1}'
            p.goto(s.base + q)
            p.wait_for_timeout(200)
            p.evaluate("s => { __g.store.flush = () => {}; __g.store.save = () => {}; localStorage.setItem('fletch.save.v1', s); }", json.dumps(sv))
            p.goto(s.base + q)
            p.wait_for_timeout(500)

    def garage(s, i, live=False):
        s.p[i].evaluate("() => __g.openScreen('kart')")
        s.p[i].wait_for_function("() => __g.kart.show && __g.kart.car && !document.querySelector('.kt-veil.on')", timeout=400000)
        if live:
            return
        # the pictures are drawn only when one is taken: two cores carry four phones like that
        s.p[i].evaluate("""() => { const still = () => { const s = __g.kart.show; if (!s || s.__still) return; s.__still = true;
            window.__step = s.step.bind(s); s.stop(); s.step = () => {}; s.play = () => {}; }; still(); window.__still ||= setInterval(still, 20); }""")

    def press(s, i, what):
        s.p[i].evaluate("w => { const b = document.querySelector(`[data-net='${w}']`); if (!b) throw new Error('no button ' + w); b.click(); }", what)

    def online(s, i):
        return s.p[i].evaluate("() => { const o = __g.kart.online, r = o.room, k = __g.kart; return { screen: o.screen, view: k.view, seat: r ? r.seat : -1, host: r ? r.host : -1, seats: r ? r.seats : [], t: k.race ? k.race.t : null, self: o.link ? o.link.self : -1 }; }")

    def drive(s, i):
        s.p[i].evaluate("() => { clearInterval(window.__d); window.__d = setInterval(() => { if (!['race', 'end'].includes(__g.kart.view)) return; window.__n = (window.__n || 0) + 1; __g.kart.ff(1 / 60, true); }, 60); }")

    def stand(s, i):
        s.p[i].evaluate("() => clearInterval(window.__d)")

    def wait(s, i, screen, secs=60):
        t = time.time()
        while time.time() - t < secs:
            if s.online(i)['screen'] == screen:
                return True
            s.p[i].wait_for_timeout(250)
        check(False, f'phone {i} never reached « {screen} »: {s.online(i)}')
        return False

    def shot(s, i, name):
        os.makedirs(OUT, exist_ok=True)
        # as many pictures as the screen needs to settle
        s.p[i].evaluate("() => { if (window.__step) for (let n = 0; n < 3; n++) window.__step(0.05); }")
        s.p[i].wait_for_timeout(350)
        s.p[i].screenshot(path=f'{OUT}/{name}.png')

    def bytes(s):
        return json.load(urllib.request.urlopen(f'http://127.0.0.1:{s.port}/_bytes'))

    def post(s, what):
        urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{s.port}/{what}', method='POST', data=b'')).read()

    def where(s, i):
        """Every kart as this phone has it: by seat, the way driven (m) and the race clock."""
        return s.p[i].evaluate("() => { const k = __g.kart, l = k.online.link, r = k.race; return r && l ? { t: r.t, way: l.seatOf.reduce((a, seat, n) => (a[seat] = r.karts[n].way, a), []), done: l.seatOf.reduce((a, seat, n) => (a[seat] = r.karts[n].done, a), []), v: l.seatOf.reduce((a, seat, n) => (a[seat] = r.karts[n].v, a), []) } : null; }")

    def end(s):
        check(not s.errs, 'no console errors' if not s.errs else f'console errors: {s.errs[:6]}')
        s.close()

    def close(s):
        if s in LIVE:
            LIVE.remove(s)
        for f in (s.br.close, s.pw.stop, s.child.kill, s.srv.shutdown):
            try:
                f()
            except Exception:
                pass


def meet(n, players):
    """Against anybody: everybody comes into the same room. (The garages are loaded first: the waiting room is short.)"""
    for i in range(players):
        n.garage(i)
    n.shot(0, 'garage')
    for i in range(players):
        n.press(i, 'open')
        if i == 0:
            n.p[i].wait_for_timeout(300)
            n.shot(0, 'ask')
        n.press(i, 'yes')
        if i == 0:
            n.p[i].wait_for_timeout(300)
            n.shot(0, 'hub')
    for i in range(players):
        n.press(i, 'anybody')
        n.wait(i, 'wait', 20)
    print('     in the room:', [n.online(i) for i in range(players)], flush=True)


def agree(n, phones, tag, most):
    """The same karts at the same places on every screen (one after the other, so a little of it is time)."""
    seen = [n.where(i) for i in phones]
    if not all(seen):
        return
    worst, who = 0, -1
    for seat in range(8):
        # brought to the same moment with the speed of each
        ways = [w['way'][seat] + w['v'][seat] * (seen[0]['t'] - w['t']) for w in seen]
        if max(ways) - min(ways) > worst:
            worst, who = max(ways) - min(ways), seat
    print('     clocks', [round(w['t'], 2) for w in seen], 'seat', who, 'ways', [round(w['way'][who]) for w in seen], 'speeds', [round(w['v'][who], 1) for w in seen], flush=True)
    check(worst < most, f'{tag}: the screens differ by {worst:.1f} m at most (allowed {most})')


def two():
    n = Net(2)
    meet(n, 2)
    a, b = n.online(0), n.online(1)
    check(a['seats'] == b['seats'] and len(a['seats']) == 2, f'two strangers in one room: {a["seats"]} {b["seats"]}')
    n.shot(0, 'wait')
    n.press(1, 'wave')
    n.p[0].wait_for_timeout(700)
    n.shot(0, 'wait-wave')
    for i in (0, 1):
        n.wait(i, 'race', 90)
    check(True, 'both started')
    for i in (0, 1):
        n.drive(i)
    n.p[0].wait_for_timeout(6000)
    agree(n, (0, 1), 'after some seconds', 8)
    n.shot(0, 'race-start')
    n.p[0].wait_for_timeout(12000)
    agree(n, (0, 1), 'later', 8)
    n.shot(0, 'race')
    n.shot(1, 'race-1')
    n.p[0].wait_for_timeout(3000)
    # a phone call: the second is away for a while, a computer drives for them, then they are back
    before = n.where(0)['way'][b['seat']]
    n.p[1].evaluate("() => __g.kart.hide()")
    n.stand(1)
    n.p[0].wait_for_timeout(14000)
    during = n.where(0)['way'][b['seat']]
    check(during - before > 60, f'while away their kart drives on: {during - before:.0f} m in 14 s')
    n.p[1].evaluate("() => __g.kart.online.away(false)")
    n.drive(1)
    n.p[0].wait_for_timeout(6000)
    agree(n, (0, 1), 'after the return', 10)
    bytes0 = n.bytes()
    print('     bytes so far', bytes0, flush=True)
    for i in (0, 1):
        n.wait(i, 'end', 200)
    n.p[0].wait_for_timeout(3000)
    n.shot(0, 'end')
    n.shot(1, 'end-1')
    w = [n.where(i) for i in (0, 1)]
    done = [[w[k]['done'][s] for s in (a['seat'], b['seat'])] for k in (0, 1)]
    check(all(d is not None for d in done[0]) and all(abs(x - y) < 0.05 for x, y in zip(*done)), f'the same times on both: {done}')
    print('     bytes of the race', n.bytes(), flush=True)
    n.press(0, 'home')
    n.p[0].wait_for_timeout(1500)
    check(n.online(0)['view'] == 'garage', 'home leads to the garage')
    n.end()


def friends():
    n = Net(3, loss=2)
    for i in range(3):
        n.garage(i)
        n.press(i, 'open')
        n.press(i, 'yes')
        n.p[i].wait_for_timeout(300)
    n.press(0, 'make')
    n.wait(0, 'wait', 20)
    code = n.p[0].evaluate("() => __g.kart.online.code")
    check(len(code) == 10, f'a code of ten arrows: {code}')
    n.shot(0, 'friend-code')
    n.p[0].wait_for_selector('[data-nofriend]', timeout=90000)
    check(True, 'alone for 30 s in the room of a code: the word that the friend cannot come')
    n.shot(0, 'friend-nobody')
    n.press(1, 'enter')
    for c in code[:4]:
        n.p[1].evaluate("c => document.querySelector(`[data-net='arrow'][data-n='${c}']`).click()", c)
    n.shot(1, 'friend-type')
    for c in code[4:]:
        n.p[1].evaluate("c => document.querySelector(`[data-net='arrow'][data-n='${c}']`).click()", c)
    n.wait(1, 'wait', 20)
    # the third comes by the link
    n.p[2].evaluate("c => __g.openLink(`kart=${c}`)", code)
    n.wait(2, 'wait', 30)
    n.p[0].wait_for_timeout(1200)
    check(not n.p[0].evaluate("() => !!document.querySelector('[data-nofriend]')"), 'the word is gone when friends are there')
    check(len(n.online(0)['seats']) == 3, f'three friends together: {n.online(0)["seats"]}')
    n.shot(0, 'friend-wait')
    n.press(0, 'start')
    for i in range(3):
        n.wait(i, 'race', 90)
    seats = [n.online(i)['seat'] for i in range(3)]
    for i in range(3):
        n.drive(i)
    n.p[0].wait_for_timeout(15000)
    agree(n, (0, 1, 2), 'three phones', 10)
    n.shot(1, 'friend-race')
    n.p[0].wait_for_timeout(3000)
    # the one who leads the room is gone without a word
    before = n.where(1)['way']
    n.p[0].close()
    n.p[1].wait_for_timeout(12000)
    after = n.where(1)['way']
    moved = [after[s] - before[s] for s in range(8)]
    check(min(moved) > 40, f'the leader left: every kart drives on ({min(moved):.0f} m at least in 12 s)')
    agree(n, (1, 2), 'after the leader left', 10)
    for i in (1, 2):
        n.wait(i, 'end', 200)
    n.p[1].wait_for_timeout(3000)
    n.shot(1, 'friend-end')
    check(n.online(1)['host'] == seats[1], 'the next one leads the room')
    n.press(1, 'next')
    for i in (1, 2):
        n.wait(i, 'race', 90)
    check(True, 'the second race of the round began')
    n.p[1].evaluate("() => __g.kart.goBack()")
    n.p[1].wait_for_timeout(200)
    n.shot(1, 'friend-pause')
    n.end()


def four():
    n = Net(4, lag=150, jitter=200, loss=8, w=860, h=412)
    meet(n, 4)
    n.p[0].wait_for_timeout(800)
    n.shot(0, 'lying-wait')
    for i in range(4):
        n.wait(i, 'race', 120)
    for i in range(4):
        n.drive(i)
    n.p[0].wait_for_timeout(20000)
    agree(n, (0, 1, 2, 3), 'four phones, bad line', 20)
    n.shot(0, 'lying-race')
    for i in range(4):
        n.wait(i, 'end', 240)
    n.p[0].wait_for_timeout(4000)
    n.shot(0, 'lying-end')
    print('     bytes of the race (4, lying)', n.bytes(), flush=True)
    n.end()


def full():
    n = Net(1)
    n.garage(0)
    n.press(0, 'open')
    n.press(0, 'yes')
    n.post('_full?on=1')
    n.press(0, 'anybody')
    n.p[0].wait_for_function("() => __g.kart.view === 'race' || __g.kart.view === 'load'", timeout=60000)
    n.p[0].wait_for_timeout(500)
    n.shot(0, 'full')
    check(n.online(0)['screen'] == 'off', 'the server is full: a race against computers at once')
    n.errs[:] = [e for e in n.errs if '503' not in e]
    # the hundred listeners of the free plan are taken: writing works, listening does not
    n.post('_full?on=0')
    n.p[0].evaluate("() => __g.kart.goBack()")
    n.p[0].evaluate("() => __g.kart.goBack()")
    n.p[0].wait_for_timeout(1500)
    n.p[0].evaluate("() => __g.openScreen('kart')")
    n.p[0].wait_for_function("() => __g.kart.view === 'garage' && !document.querySelector('.kt-veil.on')", timeout=90000)
    n.post('_most?n=0')
    n.press(0, 'open')
    n.press(0, 'anybody')
    n.p[0].wait_for_function("() => __g.kart.online.screen === 'off' && (__g.kart.view === 'race' || __g.kart.view === 'load')", timeout=60000)
    check(True, 'no listener free: a race against computers, no dead screen')
    n.errs[:] = [e for e in n.errs if '503' not in e and 'EventSource' not in e]
    n.end()


def numbers(n):
    return json.load(urllib.request.urlopen(f'http://127.0.0.1:{n.port}/_numbers'))


def doors():
    """The friend's link for somebody nobody knows yet and for a child; and the number at the server, erased."""
    n = Net(3, lag=60, jitter=20, loss=0)
    # one opens a room with a code
    n.garage(0)
    n.press(0, 'open')
    n.press(0, 'yes')
    n.press(0, 'make')
    n.wait(0, 'wait', 30)
    code = n.p[0].evaluate("() => __g.kart.online.code")
    # nobody knows how old the second one is: the link asks first
    p = n.p[1]
    p.evaluate("() => { delete __g.store.data.age; }")
    p.evaluate("c => __g.openLink(`kart=${c}`)", code)
    p.wait_for_selector('.age-veil .age-box', timeout=90000)
    p.wait_for_timeout(900)
    on_top = p.evaluate("() => { const b = [...document.querySelectorAll('.age-veil button')].find((x) => x.textContent === '2'), r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; }")
    check(on_top, 'the link asks the year of birth first, and the keys can be touched')
    n.shot(1, 'door-age')
    for k in ('2', '0', '0', '0', 'ok'):
        p.click(f".age-veil [data-k='{k}']")
    p.wait_for_selector("[data-net='yes']", timeout=30000)
    n.press(1, 'yes')
    n.wait(1, 'wait', 30)
    check(len(n.online(1)['seats']) == 2, 'after the year and the yes: in the friend\'s room')
    # the link as the address of the web page: the page opens with the code already in
    p = n.p[2]
    p.goto(f'{n.base}?debug&ads=off&net={n.port}&as=3&x=1#kart={code}')
    p.wait_for_selector("[data-net='yes']", timeout=200000)
    n.press(2, 'yes')
    n.wait(2, 'wait', 40)
    check(len(n.online(2)['seats']) == 3, f'the web address with the code leads into the room: {n.online(2)["seats"]}')
    p.evaluate("() => { __g.kart.goBack(); __g.kart.goBack(); __g.kart.goBack(); }")
    p.wait_for_timeout(1500)
    # a child: no door in the garage, and the link leads to the garage and no further
    p = n.p[2]
    p.evaluate("() => { __g.store.data.age = { g: 1, at: Date.now() }; }")
    n.garage(2)
    check(p.evaluate("() => !document.querySelector('.kn-open')"), 'a child sees no door to the net')
    p.evaluate("c => __g.openLink(`kart=${c}`)", code)
    p.wait_for_timeout(2500)
    o = n.online(2)
    check(o['screen'] == 'off' and o['view'] == 'garage' and not p.evaluate("() => !!document.querySelector('.age-veil')"), f'a child with a link stays in the garage: {o}')
    check(len(numbers(n)) == 3, f'no number for the child: {numbers(n)}')
    n.shot(2, 'door-child')
    # the number of the first one, erased in the settings
    p = n.p[0]
    mine = lambda: p.evaluate("() => localStorage.getItem('fletch.net.test.1')")
    p.evaluate("() => { __g.kart.goBack(); __g.kart.goBack(); __g.kart.goBack(); }")
    p.wait_for_timeout(1200)
    p.evaluate("() => __g.openSettings()")
    p.wait_for_selector('#s-forget', timeout=30000)
    p.locator('#s-forget').scroll_into_view_if_needed()
    n.shot(0, 'forget-row')
    p.click('#s-forget')
    p.wait_for_selector('#sheet button.danger', timeout=30000)
    n.shot(0, 'forget-ask')
    n.post('_down?on=1')
    p.click('#sheet button.danger')
    p.wait_for_timeout(2500)
    check(bool(mine()) and p.evaluate("() => __g.store.data.duel.net.ok && !!document.querySelector('#s-forget')"), 'without a net: the number stays and the row too')
    n.shot(0, 'forget-nonet')
    n.post('_down?on=0')
    before = len(numbers(n))
    p.click('#s-forget')
    p.click('#sheet button.danger')
    p.wait_for_function("() => !document.querySelector('#s-forget')", timeout=30000)
    p.wait_for_timeout(300)
    n.shot(0, 'forget-done')
    check(mine() is None and len(numbers(n)) == before - 1, f'the number is gone at the server and on the phone: {before} -> {len(numbers(n))}')
    check(p.evaluate("() => !__g.store.data.duel.net.ok && __g.store.data.duel.net.kept.length === 0"), 'the yes is forgotten too')
    n.errs[:] = [e for e in n.errs if 'ERR_' not in e]
    n.end()


def freeze(n, phones, tag):
    """What each phone shows at one and the same moment: all draw at the same time of day, then stand still to be looked at."""
    at = max(n.p[i].evaluate('() => Date.now()') for i in phones) + 2500
    for i in phones:
        n.p[i].evaluate("t => { window.__frozen = false; setTimeout(() => { clearInterval(window.__d); if (window.__step) window.__step(0.016); const k = __g.kart; window.__run = k.run; k.run = () => {}; if (window.__step) for (let n = 0; n < 2; n++) window.__step(0.016); window.__frozen = Date.now(); }, t - Date.now()); }", at)
    for i in phones:
        n.p[i].wait_for_function('() => window.__frozen', timeout=120000)
    agree(n, phones, tag, 25)
    print(f'     frozen {max(n.p[i].evaluate("() => window.__frozen") for i in phones) - at} ms after the moment at most', flush=True)
    os.makedirs(OUT, exist_ok=True)
    for i in phones:
        n.p[i].screenshot(path=f'{OUT}/{tag}-phone{i + 1}.png')
    for i in phones:
        n.p[i].evaluate('() => { __g.kart.run = window.__run; }')
        n.drive(i)


def slow(count):
    """A code, so many friends, a slow line that loses messages; one phone goes away and comes back."""
    n = Net(count, lag=LAG, jitter=100, loss=5)
    for i in range(count):
        n.garage(i)
        n.press(i, 'open')
        n.press(i, 'yes')
    n.press(0, 'make')
    n.wait(0, 'wait', 60)
    code = n.p[0].evaluate("() => __g.kart.online.code")
    for i in range(1, count):
        n.p[i].evaluate("c => __g.openLink(`kart=${c}`)", code)
    for i in range(1, count):
        n.wait(i, 'wait', 90)
    t = time.time()
    while len(n.online(0)['seats']) < count and time.time() - t < 60:
        n.p[0].wait_for_timeout(500)
    check(len(n.online(0)['seats']) == count, f'{count} friends in one room: {n.online(0)["seats"]}')
    n.p[count - 1].wait_for_timeout(1500)
    n.shot(count - 1, f'{count}-wait')
    n.press(0, 'start')
    for i in range(count):
        n.wait(i, 'race', 180)
    for i in range(count):
        n.drive(i)
    everyone = list(range(count))
    n.p[0].wait_for_timeout(10000)
    freeze(n, everyone, f'{count}-early')
    print('     pictures drawn per phone so far', [n.p[i].evaluate('() => window.__n') for i in everyone], flush=True)
    away = count - 1
    seat = n.online(away)['seat']
    n.p[away].evaluate("() => __g.kart.hide()")
    n.stand(away)
    before = n.where(0)['way'][seat]
    n.p[0].wait_for_timeout(12000)
    during = n.where(0)['way'][seat]
    check(during - before > 40, f'while phone {away + 1} is away its kart drives on: {during - before:.0f} m in 12 s')
    freeze(n, everyone[:-1], f'{count}-away')
    n.p[away].evaluate("() => __g.kart.online.away(false)")
    n.drive(away)
    n.p[0].wait_for_timeout(8000)
    freeze(n, everyone, f'{count}-back')
    for i in everyone:
        n.wait(i, 'end', 300)
    n.p[0].wait_for_timeout(5000)
    n.shot(0, f'{count}-end')
    seats = [n.online(i)['seat'] for i in everyone]
    done = [[n.where(i)['done'][s] for s in seats] for i in everyone]
    same = all(a is not None and b is not None and abs(a - b) < 0.05 for d in done[1:] for a, b in zip(done[0], d))
    check(same, f'the same times of the {count} people on every phone: {done}')
    b = n.bytes()
    print(f'     bytes of the race ({count} phones)', b, 'together', sum(x['bytes'] for x in b.values()), flush=True)
    n.end()


def listening(n):
    return json.load(urllib.request.urlopen(f'http://127.0.0.1:{n.port}/_listening'))


def ten():
    """Ten races one after the other in one room of friends: the same list on both phones, no listener more, none left."""
    n = Net(2, lag=60, jitter=20, loss=1)
    for i in (0, 1):
        n.garage(i)
        n.press(i, 'open')
        n.press(i, 'yes')
    n.press(0, 'make')
    n.wait(0, 'wait', 40)
    code = n.p[0].evaluate("() => __g.kart.online.code")
    n.p[1].evaluate("c => __g.openLink(`kart=${c}`)", code)
    n.wait(1, 'wait', 60)
    n.press(0, 'start')
    names = lambda i: n.p[i].evaluate("() => [...document.querySelectorAll('.kn-rows li:not(.cpu)')].map((li) => li.querySelector('em').textContent + ' ' + li.querySelector('b').textContent)")
    for race in range(10):
        for i in (0, 1):
            n.wait(i, 'race', 200)
            n.drive(i)
        check(listening(n) == 2, f'race {race + 1}: two phones, two listeners: {listening(n)}')
        for i in (0, 1):
            n.wait(i, 'end', 400)
        n.p[0].wait_for_selector("[data-net='next'], [data-net='home']", timeout=60000)
        n.p[1].wait_for_timeout(2500)
        a, b = names(0), names(1)
        check(len(a) == 2 and a == b and not any('…' in x for x in a), f'race {race + 1}: both see {a} / {b}')
        if race < 9:
            n.press(0, 'next')
    print('     bytes of ten races', n.bytes(), flush=True)
    for i in (0, 1):
        n.press(i, 'home')
    n.p[0].wait_for_timeout(3000)
    check(listening(n) == 0 and n.online(0)['view'] == 'garage', f'home: no listener is left: {listening(n)}')
    n.end()


# steering from outside, through the controls: the game runs and counts its time by itself (no ff)
STEER = """slow => { window.__s = setInterval(() => { const m = __g.kart, r = m.race; if (!r || m.view !== 'race' || !m.online.link) return;
    const k = r.karts[m.online.link.self], look = 4 + k.v * 0.36, want = Math.atan2(r.best(k.s + look) - k.u, look * 0.8);
    const w = Math.max(-1, Math.min(1, (want - k.psi) * 2.4 + (r.road.bend(k.s + 1.5) * k.v * 0.45) / 1.95));
    m.stick = { id: -9, x0: 0, x: Math.sign(w) * Math.abs(w) ** 0.8 * 54, y: 0 };
    m.keys[r.t % 9 < slow ? 'add' : 'delete']('arrowdown'); }, 30); }"""


def alone(friends=True):
    """Three phones whose games run by themselves in real time and arrive well apart: the same list on all of them."""
    n = Net(3, lag=350, jitter=100, loss=2)
    for i in range(3):
        n.garage(i, live=True)
        n.press(i, 'open')
        n.press(i, 'yes')
    if friends:
        n.press(0, 'make')
        n.wait(0, 'wait', 60)
        code = n.p[0].evaluate("() => __g.kart.online.code")
        for i in (1, 2):
            n.p[i].evaluate("c => __g.openLink(`kart=${c}`)", code)
            n.wait(i, 'wait', 60)
        n.p[0].wait_for_timeout(1500)
        n.press(0, 'start')
    else:
        for i in range(3):
            n.press(i, 'anybody')
            n.wait(i, 'wait', 30)
    for i in range(3):
        n.wait(i, 'race', 150)
        n.p[i].evaluate(STEER, [0, 1.6, 4][i])
    for i in range(3):
        n.wait(i, 'end', 500)
    n.p[0].wait_for_timeout(6000)
    rows = [n.p[i].evaluate("() => [...document.querySelectorAll('.kn-rows li:not(.cpu)')].map((li) => [li.querySelector('em').textContent, li.querySelector('b').textContent, li.querySelector('strong')?.textContent || ''].join(' ').trim())") for i in range(3)]
    for i in range(3):
        print(f'     phone {i + 1} shows {rows[i]}', flush=True)
        n.shot(i, f'alone-{"friends" if friends else "anybody"}-{i + 1}')
    check(all(len(r) == 3 and r == rows[0] for r in rows) and not any('…' in x for r in rows for x in r), 'the same list with every time on all three')
    secs = sorted(int(m) * 60 + float(s) for m, s in (x.split()[-2 if friends else -1].split(':') for x in rows[0] if ':' in x))
    check(len(secs) == 3 and secs[1] - secs[0] > 5 and secs[2] - secs[1] > 5, f'they arrived more than 5 s apart: {secs}')
    seen = [(w[1].split('/', 3)[-1] if '/k/' in w[1] else 'kw', w[2]) for w in n.writes]
    twice = sorted({x for x in seen if seen.count(x) > 1})
    check(not twice and all(w[3] < 300 for w in n.writes), f'the round, « go » and the ticket are written once: {n.writes}')
    n.end()


def refused():
    """The free month used up, the server turning away, no net: a friendly sentence, a race against computers, nothing hangs."""
    n = Net(2, lag=60, jitter=20, loss=0)
    p = n.p[0]
    said = lambda: p.evaluate("() => document.querySelector('.toast')?.textContent || ''")
    def back():
        n.stand(0)
        p.evaluate("() => { __g.kart.toGarage ? __g.kart.toGarage() : __g.kart.goBack(); }")
        p.wait_for_function("() => __g.kart.view === 'garage' && !document.querySelector('.kt-veil.on')", timeout=200000)
    n.garage(0)
    n.press(0, 'open')
    n.press(0, 'yes')
    for code in (402, 403, 429, 500, 503, 'no net'):
        n.post('_down?on=1' if code == 'no net' else f'_fail?code={code}')
        n.press(0, 'open') if n.online(0)['screen'] == 'off' else None
        t = time.time()
        n.press(0, 'anybody')
        p.wait_for_function("() => __g.kart.view === 'race' || __g.kart.view === 'load'", timeout=120000)
        check(n.online(0)['screen'] == 'off' and len(said()) > 10, f'{code} at « against anybody »: a race against computers after {time.time() - t:.0f} s, « {said()} »')
        n.post('_down?on=0' if code == 'no net' else '_fail?code=0')
        back()
    # ... while waiting in a room
    n.press(0, 'open')
    n.press(0, 'make')
    n.wait(0, 'wait', 40)
    t = time.time()
    n.post('_fail?code=429')
    p.wait_for_function("() => __g.kart.online.screen === 'off' && (__g.kart.view === 'race' || __g.kart.view === 'load')", timeout=120000)
    check(time.time() - t < 60, f'turned away in the waiting room: a race against computers after {time.time() - t:.0f} s')
    n.post('_fail?code=0')
    back()
    # ... in the middle of a race of two
    n.garage(1)
    for i in (0, 1):
        n.press(i, 'open')
    n.press(1, 'yes')
    n.press(0, 'anybody')
    n.wait(0, 'wait', 40)
    n.press(1, 'anybody')
    for i in (0, 1):
        n.wait(i, 'race', 200)
        n.drive(i)
    p.wait_for_timeout(8000)
    before = n.where(0)
    n.post('_fail?code=402')
    p.wait_for_timeout(20000)
    after = n.where(0)
    moved = [b - a for a, b in zip(before['way'], after['way'])]
    check(after['t'] - before['t'] > 10 and min(moved) > 50, f'turned away in a race: every kart drives on ({min(moved):.0f} m at least in {after["t"] - before["t"]:.0f} s)')
    n.shot(0, 'refused-race')
    for i in (0, 1):
        n.wait(i, 'end', 300)
    check(True, 'both reach the results')
    p.wait_for_timeout(3000)
    n.shot(0, 'refused-end')
    host = n.online(0)['seat'] == n.online(0)['host']
    if p.evaluate("() => !!document.querySelector(\"[data-net='next']\")"):
        n.press(0, 'next')
        p.wait_for_function("() => __g.kart.online.screen === 'off'", timeout=120000)
        check(True, '« next race » without a server: a race against computers')
    n.post('_fail?code=0')
    n.errs[:] = [e for e in n.errs if 'EventSource' not in e]
    n.end()


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and '/' in args[0]:
        OUT = args.pop(0)
    for name in args or ['two', 'friends', 'four', 'full', 'doors']:
        print('--', name, flush=True)
        try:
            {'two': two, 'friends': friends, 'four': four, 'full': full, 'doors': doors, 'refused': refused, 'alone': alone, 'alone-any': lambda: alone(False), 'ten': ten, 'slow2': lambda: slow(2), 'slow4': lambda: slow(4), 'slow8': lambda: slow(8)}[name]()
        except Exception as e:
            check(False, f'{name}: {type(e).__name__}: {str(e)[:700]}')
        finally:
            # a scene that broke off must not leave its browser and its server behind
            while LIVE:
                LIVE.pop().close()
    print('FAILED' if bad else 'all ok', bad)
    sys.exit(1 if bad else 0)
