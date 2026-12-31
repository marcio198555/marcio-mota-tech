"""5.0: whatever is open and whatever is asked for from outside (the reminder, a shortcut, a play link, the menu): one page is on the
screen, the right one, and « Back » leads home. Every corner of the game meets every request.

Usage: python3 tools/e2e_corner.py [corner corner ...]      (none: all of them; their names are in OPEN)
"""
import json
import sys
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done, errors

GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
HERE = ['fox', 'heart', 'catface', 'dogface', 'teddy', 'bee', 'whale', 'panda', 'robot', 'duck']
SAVE = {'level': 64, 'wins': 63, 'isle': {'told': 7, 'here': HERE}, 'kart': {'coins': 60}, 'seen': {'pic': True, 'picAsk': True, 'duel': True, 'offer3d': True}}
CARD = 'card=' + '1-0-0'
# what lies on the page
NOW = """() => { const q = (s) => !!document.querySelector(s); const g = __g; const over = [];
  if (q('.kt-page')) over.push('kart'); if (q('.is-page')) over.push(q('.ip') || g.store.data.isle.little.on ? 'little' : 'isle'); if (q('.box-page')) over.push('egg');
  if (q('.du-hub')) over.push('duel'); if (q('.du-page')) over.push('race');
  const scr = [...document.querySelectorAll('.screen:not(.hidden)')].map((e) => e.id.slice(4)); if (!document.querySelector('#hud-top').classList.contains('hidden')) scr.push('game');
  return { over: over.join('+'), scr: scr.join('+'), at: g.ui.current, modal: g.ui.modalOpen, play: g.play ? g.play.kind : '', little: g.store.data.isle.little.on, active: [g.mode3.active && 'egg', g.duel.active && 'duel', g.isle.active && 'isle', g.kart.active && 'kart'].filter(Boolean).join('+') }; }"""
GARAGE = "__g.kart.active && __g.kart.view === 'garage' && !!document.querySelector('.kt-dock') && !document.querySelector('.kt-veil.on')"
# who opens what: [name, how, wait until, in 3D]
OPEN = [
    ['home', "openScreen('home')", "__g.ui.current === 'home'"],
    ['egg', "mode3.start()", "!!document.querySelector('.box-page')"],
    ['duel', "openScreen('duel')", "!!document.querySelector('.du-hub')"],
    ['guest', "openScreen('duel')", "!!document.querySelector('.du-hub')", "document.querySelector('.du-hub [data-do=guest]').click()", "!!document.querySelector('.du-page')"],
    ['isle', "openScreen('isle')", "!!document.querySelector('.is-page')"],
    ['raft', "openScreen('isle')", "!!(__g.isle.show && __g.isle.land && __g.isle.life)", "__g.isle.play('raft')", "!!(__g.isle.game && __g.isle.game.game)"],
    ['little', "openScreen('little')", "!!(__g.isle.game && __g.isle.game.game)"],
    ['garage', "openScreen('kart')", GARAGE],
    ['race', "openScreen('kart')", GARAGE, "__g.kart.begin({ course: 'beach', trial: false })", "__g.kart.view === 'race' && !document.querySelector('.kt-veil.on')"],
    ['fans', "openScreen('fans')", "__g.ui.current === 'fans'"],
    ['fanboard', "openScreen('tower')", "__g.ui.current === 'fans'", "document.querySelector('#scr-fans [data-do=play]').click()", "__g.ui.current === 'game'"],
    ['board', "openLink('L9')", "__g.ui.current === 'game'"],
    ['blitz', "openScreen('blitz')", "__g.ui.current === 'game'"],
    ['daily', "openScreen('daily')", "__g.ui.current === 'daily'"],
    ['trophies', "openTrophies()", "__g.ui.current === 'stats'"],
    ['missions', "openMissions()", "__g.ui.modalOpen"],
]
# what is asked: [name, call, what must be on the page then]
ASK = [
    ['home', "fletchOpen('home')", ('', 'home')],
    ['daily', "fletchOpen('daily')", ('', 'daily')],
    ['continue', "fletchOpen('continue')", ('', 'game')],
    ['blitz', "fletchOpen('blitz')", ('', 'game')],
    ['duel', "fletchOpen('duel')", ('duel', 'home')],
    ['isle', "fletchOpen('isle')", ('isle', 'home')],
    ['kart', "fletchOpen('kart')", ('kart', 'home')],
    ['little', "fletchOpen('little')", ('little', 'home')],
    ['tower', "fletchOpen('tower')", ('', 'fans')],
    ['level link', "fletchLink('L9')", ('', 'game')],
    ['day link', "fletchLink('D340')", ('', 'game')],
    ['picture link', "fletchLink('P5-3-40')", ('', 'game')],
]


def main():
    names = sys.argv[1:] or [a[0] for a in OPEN]
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=GL)
        for a in OPEN:
            if a[0] in names:
                corner(br, a)
        br.close()
    done()


def corner(br, a):
    print(a[0])
    p = Phone(br, SAVE, query='?debug&ads=off&nolite')

    def come():
        p.ev("() => { __g.openScreen('home'); }")
        p.wait(120)
        p.ev('() => { void __g.' + a[1] + '; }')
        ok = p.until(a[2], None, 30000)
        if ok and len(a) > 3:
            p.wait(150)
            p.ev('() => { void (' + a[3] + '); }')
            ok = p.until(a[4], None, 60000)
        p.wait(250)
        return ok

    for name, call, (over, scr) in ASK:
        if a[0] == 'race' and name not in ('home', 'daily', 'continue', 'isle', 'level link'):
            continue  # (a race takes long to load without a graphics chip)
        if not come():
            check(False, f'{a[0]}: it opens ({p.ev(NOW)})')
            continue
        p.ev('() => { void window.' + call + '; }')
        locked = a[0] == 'little' and call.startswith('fletchOpen')
        if locked:
            p.wait(300)
            s = p.ev(NOW)
            check(s['over'] == 'little' and s['little'], f"{a[0]} -> {name}: the lock of the grown-ups holds {'' if s['over'] == 'little' else s}")
            if name in ('home', 'little', 'isle'):
                continue
            p.ev("() => document.querySelector('.ip-lock').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 5 }))")  # a grown-up holds the lock
            p.until("!document.querySelector('.ip-lock')", None, 60000)
        want = 'egg' if a[0] == 'egg' and name == 'continue' else over
        p.until(f"(() => {{ const s = ({NOW})(); return s.over === '{want}'; }})()", None, 15000)
        p.wait(500)
        s = p.ev(NOW)
        good = s['over'] == want and (s['scr'] == scr or want == 'egg') and s['active'] == {'little': 'isle', 'race': 'duel'}.get(want, want) and not s['modal'] and (scr != 'game' or want == 'egg' or bool(s['play']))
        check(good, f'{a[0]} -> {name}: only that is on the page' + ('' if good else f' (wanted {want}/{scr}, got {json.dumps(s)})'))
        if s['over'] == 'little':
            p.ev("() => __g.isle.stopGame()")
            p.wait(200)
            continue
        for _ in range(4):
            if p.ev(NOW)['at'] == 'home' and not p.ev(NOW)['over'] and not p.ev(NOW)['modal']:
                break
            p.back()
            m = p.ev("() => { const b = __g.ui.modalOpen && document.querySelector('#sheet .btn.ghost, #sheet .btn:last-child'); return !!b; }")
            if m:
                p.ev("() => __g.openScreen('home')")
        s = p.ev(NOW)
        ok = s['at'] == 'home' and not s['over']
        check(ok, f'{a[0]} -> {name}: back leads home' + ('' if ok else ' ' + json.dumps(s)))
    p.close()


if __name__ == '__main__':
    main()
