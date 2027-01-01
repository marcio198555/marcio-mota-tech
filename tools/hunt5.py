"""A monkey that plays the whole game (5.0): random buttons and touches in every corner, good moves on every kind of board, races, the
island, duels, back, pauses, links, turned phones, a clock that jumps, two fingers at once. Looks for errors, dead or doubled pages,
lost progress, places without a way home.

Usage: python3 tools/hunt5.py FIRST LAST [steps]      (seeds; each one is a phone with its own language, size and save)
Exit code 1 when something was found.
"""
import json
import random
import sys
from playwright.sync_api import sync_playwright
from serve import game_url

A, B = int(sys.argv[1]), int(sys.argv[2])
STEPS = int(sys.argv[3]) if len(sys.argv) > 3 else 150
import os
FAKE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'e2e_native.py'), encoding='utf8').read().split('FAKE = """')[1].split('"""')[0].replace("window.__open = 'daily';", "window.__open = '';")
CLOCK = """(() => { const D = Date; window.__shift = +(sessionStorage.getItem('shift') || 0); const now = D.now.bind(D);
class F extends D { constructor(...a) { if (a.length) super(...a); else super(now() + window.__shift); } static now() { return now() + window.__shift; } }
window.Date = F; })();"""
HERE = ['fox', 'heart', 'catface', 'dogface', 'teddy', 'bee', 'whale', 'panda', 'robot', 'duck']
TOUR = {'cup': 'sun', 'at': 2, 'speed': 0, 'grid': [{'toy': t, 'car': c, 'person': i == 0} for i, (t, c) in enumerate(zip(['fox', 'panda', 'lion', 'robot', 'penguin', 'rabbit', 'frog', 'koala'], ['kart', 'gt', 'retro', 'shark', 'monster', 'duck', 'buggy', 'formula']))], 'points': {'fox': 20, 'panda': 30}, 'won': {}}
SAVES = [None,
  {'v': 1, 'level': 9, 'wins': 8, 'born': 40, 'settings': {'style': 'family', 'view': '3d'}},
  {'v': 1, 'level': 60, 'wins': 59, 'born': 21, 'hints': 3, 'stars': {str(i): 1 + i % 3 for i in range(1, 60)}, 'pics': {str(i): 3 for i in range(1, 14)}, 'settings': {'style': 'family', 'view': '2d', 'hard': 3}, 'isle': {'told': 3, 'here': HERE}, 'kart': {'coins': 300, 'seen': ['cups'], 'tour': TOUR}},
  {'v': 1, 'level': 24, 'wins': 23, 'born': 40, 'settings': {'style': 'pure', 'view': '3d', 'hard': 2, 'theme': 'light', 'clock': False}},
  {'v': 1, 'level': 399, 'wins': 398, 'born': 20, 'stars': {str(i): 3 for i in range(1, 399)}, 'settings': {'style': 'pure', 'view': '2d', 'hard': 1}, 'isle': {'told': 3, 'here': HERE}},
  {'v': 1, 'level': 130, 'wins': 129, 'born': 30, 'settings': {'style': 'family', 'view': '2d', 'zen': True, 'special': False, 'effects': False}, 'isle': {'told': 3, 'here': HERE, 'little': {'boards': 6, 'step': 2, 'calm': 0, 'toys': 3, 'on': True}}},
  {'v': 1, 'level': 80, 'wins': 79, 'born': 60, 'settings': {'style': 'family', 'view': '2d', 'motion': True}, 'isle': {'told': 0, 'here': HERE}, 'fan': {'tower': {'floor': 9, 'best': 9, 'hearts': 3, 'turn': 0, 'saved': False}}, 'kart': {'coins': 900, 'cups': {'sun.0': 3}}}]
LANGS = ['fr-CH', 'en-US', 'de-DE', 'pt-PT', 'ar', 'ja-JP', 'ru-RU', 'hi-IN', 'es-ES', 'th-TH', 'uk-UA', 'vi-VN', 'zh-TW']
SIZES = [(360, 740), (412, 915), (320, 568), (280, 653), (384, 832), (800, 1280), (740, 360)]
SCREENS = ['daily', 'continue', 'isle', 'kart', 'duel', 'little', 'blitz', 'fans', 'free', 'gold', 'clean', 'tower', 'kart', 'isle', 'nothing',
           'wind', 'thread', 'sets', 'shop', 'long:hub', 'long:master', 'long:week', 'long:road', 'long:tour', 'wind', 'thread']
BTN = """() => { const out = []; for (const e of document.querySelectorAll('button, a[href], [role=button], input, select, label')) {
  if (e.disabled || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
  const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue; const t = document.elementFromPoint(x, y);
  if (t && (t === e || e.contains(t) || t.contains(e))) out.push([x, y, (e.id || e.dataset.do || e.dataset.ip || e.className || e.tagName) + '|' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)]); } return out; }"""
STATE = """() => { const g = window.__g; if (!g) return { dead: true }; const d = g.store.data, m = document.querySelector('#modal'); const t = document.body.innerText;
  const many = ['.kt-page', '.is-page', '.box-page', '.du-hub', '.du-page', '.ip', '.kt-stop', '.is-games:not(.off)', '.ip-lock', '.du-sheet'].filter((q) => document.querySelectorAll(q).length > 1);
  const over = ['.kt-page', '.is-page', '.box-page', '.du-hub', '.du-page'].filter((q) => document.querySelector(q));
  return { scr: g.ui.current, over, many, modal: !!m && !m.classList.contains('hidden'), lock: !!document.querySelector('.ip-lock'), choose: !!document.querySelector('.mode-page:not(.gone)'), words: t.length,
    nan: /NaN|undefined|\\[object|Infinity/.test(t) ? (t.match(/.{0,30}(NaN|undefined|\\[object|Infinity).{0,30}/) || [''])[0] : '', level: d.level, wins: d.wins, hints: d.hints, stars: Object.values(d.stars).reduce((a, b) => a + b, 0), coins: d.kart.coins, all: d.kart.all, cars: d.kart.cars.length,
    kart: g.kart.active ? g.kart.view : '', isle: g.isle.active ? (g.isle.game ? 'game' : 'isle') : '' }; }"""
# one good move on whatever board is there
GOOD = """() => { const g = window.__g;
  if (g.kart.active) return g.kart.race ? 'race ' + g.kart.ff(0.4 + Math.random() * 5, Math.random() < 0.8) : 'garage';
  const box = document.querySelector('.box-page'); if (box && g.mode3 && g.mode3.active) { const p = (g.mode3.page || g.mode3.box || {}).play; if (p && p.board) { const f = p.board.freeArrows ? p.board.freeArrows() : []; if (f.length && p.tap) { p.tap(f[0]); return 'box'; } } return 'box?'; }
  if (g.isle.active) { const q = g.isle.game && g.isle.game.game, r = q && q.raft; if (r && r.board) { const f = r.board.freeArrows(); if (f.length) { r.send(f[0]); return 'raft'; } } return 'isle'; }
  if (g.play && g.play.board && g.play.board.remaining && !(g.play.rush && !g.rushRunning)) { const f = g.play.fan, free = g.play.board.freeArrows(); const h = f && f.gold >= 0 ? (free.find((i) => i === f.gold) ?? free.find((i) => f.need.has(i)) ?? -1) : g.play.board.bestHint(); if (h >= 0) { g.tap(h); return 'flat'; } } return ''; }"""
BACK = "() => { if (window.__fletch) return window.__fletch.back(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 'key'; }"
WHERE = """() => [[...document.querySelectorAll('.mode-page')].map((e) => e.className + '/' + e.children.length), !!__g.chooser, __g.panel, __g.kart.active && __g.kart.view, [...document.querySelectorAll('.kt-page, .kt-stop, .kt-veil')].map((e) => e.className), !!(__g.isle.game && __g.isle.game.game), document.visibilityState]"""
found = []


def main():
    base = game_url()
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        for seed in range(A, B):
            one(br, base, seed)
        br.close()
    print('FOUND', len(found))
    for f in found:
        print(' - seed', f[0], f[1][:300])
    sys.exit(1 if found else 0)


def one(br, base, seed):
    rnd = random.Random(seed)
    lang, size, save, app = LANGS[seed % len(LANGS)], SIZES[(seed // 2) % len(SIZES)], SAVES[seed % len(SAVES)], seed % 3 != 2
    c = br.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1, has_touch=True, is_mobile=True, locale=lang, timezone_id=rnd.choice(['Europe/Zurich', 'Asia/Tokyo', 'America/Sao_Paulo', 'Pacific/Auckland']))
    c.add_init_script(CLOCK)
    for host in ('googleapis.com', 'firebasedatabase.app'):
        c.route(f'**://*.{host}/**', lambda r: r.abort())  # the robots stay among themselves: the online duel finds no line
    if app:
        c.add_init_script(FAKE)
    p = c.new_page()
    p.set_default_timeout(90000)
    errs, log = [], []
    p.on('pageerror', lambda e: errs.append('PAGE ' + str(e)[:300] + ' @ ' + (getattr(e, 'stack', '') or '')[:400]))
    p.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' and 'net::ERR_FAILED' not in m.text else None)
    url = base + '?debug&nolite' + ('' if app else '&ads=off')

    def note(what):
        found.append((seed, what))
        print(f'!! seed {seed} {lang} {size} app={app} save={seed % len(SAVES)}: {what}\n     after {log[-9:]}', flush=True)

    def unlock():
        """The lock of the littlest ones: a grown-up answers the sum."""
        p.evaluate("""() => { const e = document.querySelector('.ip-lock'); e && e.click(); const h = document.querySelector('#grown-t'); if (!h) return;
          const [a, b] = h.dataset.sum.split(' ');
          for (const k of [...String(a * b), 'ok']) document.querySelector(`.grown [data-k="${k}"]`)?.click(); }""")
        p.wait_for_timeout(1500)

    try:
        if save:
            p.goto(url)
            p.wait_for_timeout(150)
            p.evaluate("s => { if (window.__g) { __g.store.flush = () => {}; __g.store.save = () => {}; } localStorage.setItem('fletch.save.v1', s); window.__save = ''; }", json.dumps(save))
        p.goto(url)
        p.wait_for_timeout(700)
        before = p.evaluate(STATE)
        for _ in range(STEPS):
            r = rnd.random()
            if r < 0.36:
                bs = [b for b in p.evaluate(BTN) if 'play.google' not in b[2]]
                if bs:
                    x, y, name = rnd.choice(bs)
                    log.append('btn ' + name.replace('\n', ' '))
                    p.touchscreen.tap(x, y)
                    if rnd.random() < 0.12:
                        p.touchscreen.tap(x, y)
                        log.append('twice')
            elif r < 0.62:
                log.append('good ' + str(p.evaluate(GOOD))[:60])
            elif r < 0.70:
                x, y = rnd.uniform(5, size[0] - 5), rnd.uniform(60, size[1] - 40)
                log.append(f'touch {x:.0f},{y:.0f}')
                p.touchscreen.tap(x, y)
            elif r < 0.785:
                log.append('back ' + str(p.evaluate(BACK)))
            elif r < 0.82:
                log.append('pause')
                p.evaluate("() => { const f = window.__fletch; if (f && f.pause) f.pause(); }")
                p.wait_for_timeout(120)
                p.evaluate("() => { const f = window.__fletch; if (f && f.resume) f.resume(); }")
            elif r < 0.835:
                w, h = p.viewport_size['width'], p.viewport_size['height']
                log.append('turn')
                p.set_viewport_size({'width': h, 'height': w})
                size = (h, w)
            elif r < 0.85:
                d = rnd.choice([3600e3, 86400e3, 2 * 86400e3, 8 * 86400e3, -86400e3])
                log.append(f'clock {d / 3600e3:.0f} h')
                p.evaluate("d => { window.__shift += d; sessionStorage.setItem('shift', window.__shift); }", d)
            elif r < 0.91:
                o = rnd.choice(SCREENS)
                log.append('open ' + o)
                # (the pages of « Maîtrise » have no name there: their own door)
                p.evaluate("o => { const g = window.__g; if (!g) return 0; if (o.startsWith('long:')) return g.long && g.ui.current === 'home' && !g.ui.modalOpen && !g.mode3.active && !document.querySelector('.mode-page:not(.gone), .ip-lock') ? g.long.open(o.slice(5)) : 0; return g.openScreen ? g.openScreen(o) : 0; }", o)
                p.wait_for_timeout(500)
            elif r < 0.925:
                o = rnd.choice(['L9', 'L37', 'D340', 'P5-3-40', 'x', 'R3-1'])
                log.append('link ' + o)
                p.evaluate("o => window.fletchLink && window.fletchLink(o)", o)
            elif r < 0.935:
                log.append('reload')
                p.reload()
                p.wait_for_timeout(900)
            else:
                x, y = rnd.uniform(40, size[0] - 40), rnd.uniform(90, size[1] - 60)
                log.append('drag')
                p.mouse.move(x, y)
                p.mouse.down()
                p.mouse.move(x + rnd.uniform(-140, 140), y + rnd.uniform(-140, 140), steps=4)
                if rnd.random() < 0.3:
                    p.touchscreen.tap(rnd.uniform(5, size[0] - 5), rnd.uniform(60, size[1] - 40))  # another finger at the same time
                p.mouse.up()
            p.wait_for_timeout(rnd.choice([15, 40, 90, 200, 450, 900]))
            if errs:
                for e in errs:
                    note(e)
                errs.clear()
            s = p.evaluate(STATE)
            if s.get('dead'):
                note('the page is dead')
                break
            if s['many']:
                note(f"twice on the page: {s['many']}")
            if len(s['over']) > 1:
                note(f"two pages over each other: {s['over']}")
            if s['nan']:
                note('NaN / undefined on the page: ' + s['nan'])
            if s['words'] < 2 and s['scr'] != 'game' and not s['over']:
                note(f'empty page {s}')
            for k in ('stars', 'wins', 'level', 'all', 'cars'):
                if s[k] < before[k]:
                    note(f'{k} went back: {before[k]} -> {s[k]}')
            if s['hints'] < 0 or s['coins'] < 0:
                note('below zero: hints or coins')
            before = s
        # can the player always get home, and play?
        way = []  # what the way home looked like, told when it fails
        def year():
            """The question of the year of birth, or the sum for grown-ups, lies over everything (it is not a page, and the lock of the
            littlest ones waits behind it): a player closes it where he may, or answers it."""
            return p.evaluate("""() => { const v = document.querySelector('.age-veil:not(.off)'); if (!v) return false; const x = v.querySelector('.age-x'); if (x) { x.click(); return true; }
              for (const k of ['b', 'b', 'b', 'b', '1', '9', '9', '0', 'ok']) { const b = v.querySelector(`[data-k="${k}"]`); b && b.click(); } return true; }""")

        for _ in range(22):
            if year():
                p.wait_for_timeout(600)
            s = p.evaluate(STATE)
            way.append((s['scr'], s['choose'], s['modal'], s['over'], s['kart'], s['isle'], p.evaluate(WHERE)))
            if s['scr'] == 'home' and not s['modal'] and not s['over'] and not s['choose']:
                break
            if s['lock']:
                unlock()
            elif s['choose']:
                p.evaluate("() => { const b = document.querySelector('.mode-page .mode-go') || document.querySelector('.mode-page .mode-card'); b && b.click(); }")
            elif p.evaluate("() => !!document.querySelector('.kt-stop')"):
                p.evaluate("() => document.querySelector('.kt-stop [data-do=leave]').click()")  # (« Back » only pauses a race and goes on)
            else:
                p.evaluate(BACK)
            p.wait_for_timeout(700)
        p.wait_for_timeout(900)
        for _ in range(4):  # (the page of the choice comes over the home page of somebody who has not chosen yet)
            if p.evaluate(STATE)['choose']:
                p.evaluate("() => { const b = document.querySelector('.mode-page .mode-go') || document.querySelector('.mode-page .mode-card'); b && b.click(); }")
                p.wait_for_timeout(900)
        s = p.evaluate(STATE)
        if not (s['scr'] == 'home' and not s['modal'] and not s['over']):
            note(f'does not come home by itself: {s}\n     way {way[-6:]}')
        else:
            p.wait_for_timeout(600)
            here = p.evaluate("() => [...document.querySelectorAll('.screen:not(.hidden)')].map((e) => e.id)")
            if here != ['scr-home']:
                note(f'on the home page, but these are on: {here}')
            if year():
                p.wait_for_timeout(700)
            go = [b for b in p.evaluate(BTN) if b[2].startswith('a-play')]
            if not go:
                note('no play button on the home page: ' + str([b[2] for b in p.evaluate(BTN)][:12]) + f'\n     now {p.evaluate(WHERE)}\n     way {way[-4:]}')
            else:
                p.touchscreen.tap(go[0][0], go[0][1])
                for _ in range(120):
                    p.wait_for_timeout(250)
                    s = p.evaluate(STATE)
                    if s['over'] or s['scr'] == 'game' or s['modal']:
                        break
                else:
                    note(f'« Play » opens nothing: {s}')
        for e in errs:
            note(e)
    except Exception as e:
        note('the test stopped: ' + str(e)[:400])
    c.close()
    print(f'seed {seed} done', flush=True)


if __name__ == '__main__':
    main()
