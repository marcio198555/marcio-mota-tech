"""5.0: the four ways to play for those who love the puzzle (mode-fans.ts, rules: fans.ts), played with real touches:
free play, the arrow of gold, one heart, the tower; the pause strip and the settings from within a board; back everywhere.

Usage: python3 tools/e2e_fans.py
"""
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done

SIZES = [(8, 12), (12, 18), (16, 24), (24, 36), (32, 48), (48, 72)]
FAN = {'free': {'size': 0, 'grade': 1, 'won': 0, 'seed': 3, 'best': {}, 'done': {}}, 'gold': {'at': 1, 'stars': {}},
       'clean': {'best': 0, 'seed': 0, 'i': 0, 'arrows': 0, 'from': 0}, 'tower': {'floor': 0, 'best': 0, 'hearts': 3, 'turn': 0, 'saved': False}}

# the head of an arrow on the screen, or null when something else lies above it there
XY = """(id) => { const p = __g.play; const a = p.board.get(id); const w = p.level.w; const c = a.cells[a.cells.length - 1];
  const r = document.getElementById('board').getBoundingClientRect();
  const x = r.left + __g.view.sx((c % w) + 0.5), y = r.top + __g.view.sy(Math.floor(c / w) + 0.5);
  const top = document.elementFromPoint(x, y); return top && top.tagName === 'CANVAS' && !top.closest('#fan-map') && top.id !== 'fan-map' ? [x, y] : null; }"""
FREE = "() => { const p = __g.play; return p.board.freeArrows(); }"
BLOCKED = "() => __g.play.board.arrows.filter((a) => a && !__g.play.board.isFree(a.id)).map((a) => a.id)"
# the next arrow a good player takes (the arrow of gold: only what has to leave)
NEXT = """() => { const p = __g.play; const f = p.fan; const free = p.board.freeArrows();
  return f && f.gold >= 0 ? (free.find((i) => i === f.gold) ?? free.find((i) => f.need.has(i)) ?? -1) : p.board.bestHint(); }"""
SOLVE = """(n) => { let k = 0; for (; k < n; k++) { const p = __g.play; if (!p || p.done || p.over) break; const f = p.fan; const free = p.board.freeArrows();
  const id = f && f.gold >= 0 ? (free.find((i) => i === f.gold) ?? free.find((i) => f.need.has(i)) ?? -1) : p.board.bestHint(); if (id < 0 || id === undefined) break; __g.tap(id); } return k; }"""
STATE = """() => { const p = __g.play; return p && p.fan ? { kind: p.fan.kind, key: p.key, w: p.level.w, h: p.level.h, total: p.total, gone: [...p.gone], left: p.board.remaining,
  hearts: p.hearts, cells: JSON.stringify(p.level.arrows.map((a) => a.cells)), rule: p.fan.rule, done: p.done, over: p.over } : null; }"""
SAVE = "() => JSON.parse(JSON.stringify(__g.store.data.fan))"


def main():
    with sync_playwright() as pw:
        br = pw.chromium.launch()

        def phone(fan=None, **more):
            f = {k: dict(v) for k, v in FAN.items()}
            for k, v in (fan or {}).items():
                f[k].update(v)
            data = {'fan': f}
            data.update(more.pop('save', {}))
            return Phone(br, data, **more)

        def state(p):
            return p.ev(STATE)

        def page_is(p, name):
            return p.until(f"__g.ui.current === 'fans' && document.querySelector('#scr-fans').dataset.page === '{name}' && !__g.ui.modalOpen", None, 8000)

        def touch(p, aid):
            xy = p.ev(XY, aid)
            if not xy:
                return False
            p.page.touchscreen.tap(*xy)
            return True

        def touch_some(p, n, gap=110):
            """n arrows leave by touch; returns how many did."""
            got = 0
            for _ in range(n):
                s = state(p)
                if not s or s['done'] or s['over']:
                    break
                # a card that teaches a new kind of arrow lies over the board: the player closes it first
                if p.ev("__g.ui.modalOpen"):
                    p.ev("() => __g.ui.closeModal(true)")
                    p.wait(300)
                aid = p.ev(NEXT)
                ids = [aid] + p.ev(FREE)
                before = s['left']
                if not any(touch(p, i) for i in ids):  # (on a big board only the arrows in view can be touched)
                    break
                p.wait(gap)
                # a slow machine takes its time: wait for the arrow to be gone, not for a fixed moment
                p.until(f"!__g.play || !__g.play.board || __g.play.board.remaining < {before} || __g.play.done || __g.play.key !== '{s['key']}'", None, 5000)
                s2 = state(p)
                if s2 and s2['key'] != s['key']:  # it was the last one, and the next board is already there (one heart)
                    return got + 1
                if not s2 or s2['left'] >= before:
                    break
                got += 1
            return got

        def slip(p):
            """A real touch on a blocked arrow: the first one that can be touched."""
            before = state(p)['hearts']
            for aid in p.ev(BLOCKED):
                if touch(p, aid):
                    p.wait(150)
                    s = state(p)
                    if s and s['hearts'] < before:
                        p.wait(450)
                        return True
                    if s and s['left'] == 0:
                        return False
            return False

        def play_button(p, name):
            p.ev(f"__g.openScreen('{name}')")
            page_is(p, name)
            p.tap('#scr-fans [data-do=play]')
            p.until(f"__g.ui.current === 'game' && __g.play && __g.play.fan && __g.play.fan.kind === '{name}'", None, 30000)
            p.wait(600)

        # ---- the page of all of them --------------------------------------------------------------------------------------------
        print('the page of the fans, and back')
        p = phone()
        p.ev("__g.openScreen('fans')")
        page_is(p, 'hub')
        check(p.page.locator('#scr-fans .fan-card').count() >= 4, 'tower, golden arrow, one heart and free play are offered')
        for kind in ['tower', 'gold', 'clean', 'free']:
            p.tap(f'#scr-fans [data-go={kind}]')
            check(page_is(p, kind), f'the card opens its page: {kind}')
            p.back()
            check(page_is(p, 'hub'), f'back from {kind} leads to the page of all of them')
            p.tap(f'#scr-fans [data-go={kind}]')
            page_is(p, kind)
            p.tap('#scr-fans [data-back]')
            check(page_is(p, 'hub'), f'the arrow at the top does the same: {kind}')
        p.back()
        p.until("__g.ui.current === 'home'", 'back from there leads home')

        # ---- free play ----------------------------------------------------------------------------------------------------------
        print('free play: every size opens')
        for i, (w, h) in enumerate(SIZES):
            p.ev("__g.openScreen('free')")
            page_is(p, 'free')
            p.tap(f'#scr-fans [data-size="{i}"]')
            p.until(f"__g.store.data.fan.free.size === {i} && document.querySelector('#scr-fans [data-size=\"{i}\"].on')", None, 60000)
            p.tap('#scr-fans [data-do=play]')
            p.until("__g.ui.current === 'game' && __g.play && __g.play.fan", None, 90000)
            p.wait(3200 if i >= 3 else 700)  # (a very big board is shown whole, then from near)
            s = state(p)
            check(s['w'] == w and s['h'] == h and s['total'] > 0, f'size {i}: a board of {w} x {h}: {s["w"]} x {s["h"]}, {s["total"]} arrows')
            check(touch_some(p, 3, 160) == 3, f'size {i}: arrows leave by touch')
            if i == 5:
                check(p.ev("__g.view.zoomed && !!document.getElementById('fan-map')"), 'the biggest board is looked at from near, with a little map')
            p.back()
            p.until("__g.ui.current === 'home'", f'size {i}: back leaves the board')
            check(p.ev("!document.getElementById('fan-map') && !document.getElementById('app').dataset.fan"), f'size {i}: nothing of it stays on the home screen')

        print('free play: leave and come back')
        p.ev("Object.assign(__g.store.data.fan.free, { size: 1, seed: 11 })")
        play_button(p, 'free')
        check(touch_some(p, 6) == 6, 'six arrows leave')
        check(slip(p), 'a blocked arrow costs a heart')
        a = state(p)
        p.back()
        p.until("__g.ui.current === 'home'", None)
        p.ev("__g.openScreen('free')")
        page_is(p, 'free')
        check(p.page.inner_text('#scr-fans .fan-go small').split()[0].replace('\u202f', '') == str(a['left']), 'the page says how many arrows are left on it')
        p.tap('#scr-fans [data-do=play]')
        p.until("__g.ui.current === 'game' && __g.play.fan", None)
        p.wait(500)
        b = state(p)
        check(b['cells'] == a['cells'] and b['gone'] == a['gone'] and b['hearts'] == a['hearts'], f'the same board with its state: {len(b["gone"])} gone, {b["hearts"]} hearts')
        p.ev("__g.store.flush = __g.store.constructor.prototype.flush; __g.store.save = __g.store.constructor.prototype.save; __g.store.save(); __g.store.flush()")
        p.reload()
        play_button(p, 'free')
        b = state(p)
        check(b['cells'] == a['cells'] and b['gone'] == a['gone'] and b['hearts'] == a['hearts'], f'also after closing the game: {len(b["gone"])} gone, {b["hearts"]} hearts')
        p.close()

        print('free play: a board is won, the next one comes')
        p = phone({'free': {'size': 0, 'seed': 5}})
        play_button(p, 'free')
        a = state(p)
        check(touch_some(p, 400, 90) == a['total'], 'the small board is emptied by touch')
        p.until("__g.ui.modalOpen && !!document.querySelector('#sheet .mbtn.primary')", 'the dialog of the win', 15000)
        S = p.ev(SAVE)
        check(S['free']['won'] == 1 and S['free']['done'].get('0-1') == 1 and S['free']['best'].get('0-1', 0) > 0 and S['free']['seed'] != 5, 'counted, with its time, and another board is next')
        p.wait(400)
        p.tap('#sheet .mbtn.primary')
        p.until("__g.ui.current === 'game' && !__g.ui.modalOpen && __g.play.fan && __g.play.gone.length === 0", '"Next" brings a board', 30000)
        b = state(p)
        check(b['cells'] != a['cells'] and b['w'] == 8, 'another board of the same size')
        p.wait(500)
        p.ev(SOLVE, 500)
        p.until("__g.ui.modalOpen", None, 15000)
        p.back()
        check(page_is(p, 'free'), 'back on the dialog of the win leads to the page of free play')

        print('free play: no heart left')
        p.tap('#scr-fans [data-do=play]')
        p.until("__g.ui.current === 'game' && __g.play.fan", None)
        p.wait(500)
        for _ in range(3):
            slip(p)
        p.until("__g.ui.modalOpen", 'no heart left: a dialog', 15000)
        p.wait(300)
        p.back()
        p.until("!__g.ui.modalOpen && __g.play.fan && __g.play.hearts === 3 && __g.play.gone.length === 0 && !__g.play.over", 'back on it: the same board once more, with all hearts', 15000)
        p.close()

        # ---- the arrow of gold --------------------------------------------------------------------------------------------------
        print('the arrow of gold')
        p = phone()
        play_button(p, 'gold')
        par = p.ev("__g.play.fan.par")
        need = p.ev("__g.play.fan.need.size")
        check(par == need + 1, f'par counts what has to leave and the arrow of gold itself: {par}')
        check(p.page.inner_text('#h-tag').strip() == f'0/{par}', 'the bar counts the taps')
        touch_some(p, 100, 160)
        p.until("__g.ui.modalOpen && !!document.querySelector('#sheet .mbtn.primary')", 'the arrow of gold is out: the others follow, then the dialog', 20000)
        S = p.ev(SAVE)
        check(S['gold']['stars'].get('1') == 3 and S['gold']['at'] == 2, f'with as few as possible: three stars, riddle 2 is open: {S["gold"]}')
        p.wait(400)
        p.tap('#sheet .mbtn.primary')
        p.until("__g.ui.current === 'game' && !__g.ui.modalOpen && __g.play.fan && __g.play.fan.n === 2 && __g.play.gone.length === 0", '"Riddle 2" opens the next one', 30000)
        p.wait(800)
        par = p.ev("__g.play.fan.par")
        extra = 0
        for _ in range(3):  # three taps too many
            ids = p.ev("() => { const p = __g.play; return p.board.freeArrows().filter((i) => i !== p.fan.gold && !p.fan.need.has(i)); }")
            before = len(state(p)['gone'])
            if any(touch(p, i) for i in ids):
                p.wait(200)
                extra += len(state(p)['gone']) - before
        check(extra == 3, f'arrows that did not have to leave can be taken: {extra}')
        check(p.ev("document.querySelector('#h-tag').classList.contains('over')"), 'the bar shows that it is one too many')
        check(state(p)['hearts'] == 3, 'it costs no heart here')
        p.ev(SOLVE, 400)
        p.until("__g.ui.modalOpen", None, 20000)
        S = p.ev(SAVE)
        check(S['gold']['stars'].get('2') == 1 and S['gold']['at'] == 3, f'three too many: one star, the next riddle opens all the same: {S["gold"]}')
        p.wait(300)
        p.back()
        check(page_is(p, 'gold'), 'back on the dialog leads to the riddles')
        check(p.page.locator('#scr-fans .tile:not(.lock)').count() == 3, 'three riddles are open')
        p.tap('#scr-fans .tile[data-n="1"]')
        p.until("__g.ui.current === 'game' && __g.play.fan && __g.play.fan.n === 1", 'a solved riddle can be played again', 30000)
        p.wait(600)
        ids = p.ev("() => { const p = __g.play; return p.board.freeArrows().filter((i) => i !== p.fan.gold && !p.fan.need.has(i)); }")
        for i in ids[:3]:
            p.ev('(i) => __g.tap(i)', i)
        p.ev(SOLVE, 400)
        p.until("__g.ui.modalOpen", None, 20000)
        S = p.ev(SAVE)
        check(S['gold']['stars'].get('1') == 3 and S['gold']['at'] == 3, 'a worse second try takes no stars away')

        print('the arrow of gold: leaving while the others still fly out')
        p.back()
        page_is(p, 'gold')
        p.tap('#scr-fans .tile[data-n="3"]')
        p.until("__g.ui.current === 'game' && __g.play.fan && __g.play.fan.n === 3 && __g.play.gone.length === 0", None, 30000)
        p.wait(600)
        p.ev(SOLVE, 400)
        check(p.ev("__g.play.done && !__g.play.won"), 'the arrow of gold is out, the others are on their way')
        p.back()
        p.until("__g.ui.current === 'home'", None)
        p.wait(2500)
        S = p.ev(SAVE)
        check(S['gold']['at'] == 4 and S['gold']['stars'].get('3') == 3, f'the riddle counts all the same: {S["gold"]}')
        check(p.ev("__g.ui.current === 'home' && !__g.ui.modalOpen"), 'and nothing pops up later')
        p.close()

        # ---- one heart ----------------------------------------------------------------------------------------------------------
        print('one heart')
        p = phone()
        play_button(p, 'clean')
        first = state(p)
        check(first['hearts'] == 1, 'one single heart')
        check(touch_some(p, 400, 90) == first['total'], 'the first board is emptied by touch')
        p.until(f"__g.play.fan && __g.play.fan.kind === 'clean' && __g.play.gone.length === 0 && __g.play.key !== '{first['key']}'", 'the next board comes by itself, without a dialog', 30000)
        p.wait(900)
        check(not p.ev("__g.ui.modalOpen"), 'no dialog between the boards')
        check(touch_some(p, 4) == 4, 'four more arrows')
        n = first['total'] + 4
        check(p.page.inner_text('#h-name').replace('\u202f', '').strip() == str(n), f'the arrows are counted over the boards: {n}')
        a = state(p)
        p.back()
        p.until("__g.ui.current === 'home'", None)
        play_button(p, 'clean')
        b = state(p)
        check(b['cells'] == a['cells'] and b['gone'] == a['gone'] and p.page.inner_text('#h-name').replace('\u202f', '').strip() == str(n), 'leave and come back: the run goes on where it was')
        check(slip(p) or p.ev("__g.play.over"), 'one mistake')
        p.until("__g.ui.modalOpen && !!document.querySelector('#sheet .mbtn.primary')", 'ends the run at once', 15000)
        S = p.ev(SAVE)
        check(S['clean']['best'] == n and S['clean']['seed'] == 0, f'the record is kept: {S["clean"]}')
        p.wait(400)
        p.tap('#sheet .mbtn.primary')
        p.until("!__g.ui.modalOpen && __g.play.fan && __g.play.gone.length === 0 && !__g.play.over", '"Once more" starts a new run', 30000)
        p.wait(600)
        check(touch_some(p, 2) == 2 and slip(p), 'a short second run')
        p.until("__g.ui.modalOpen", None, 15000)
        S = p.ev(SAVE)
        check(S['clean']['best'] == n, 'a shorter run takes nothing from the record')
        p.wait(300)
        p.back()
        check(page_is(p, 'clean'), 'back on the dialog leads to the page')
        check(p.page.inner_text('#scr-fans .fan-big b').replace('\u202f', '').strip() == str(n), 'the record stands on the page')
        p.close()

        # ---- the tower ----------------------------------------------------------------------------------------------------------
        print('the tower: eight kinds of floors')
        p = phone()
        seen = []
        for floor, rule in [(1, 'plain'), (3, 'gold'), (5, 'clock'), (8, 'mono'), (10, 'boss'), (13, 'lock'), (22, 'fog'), (32, 'bomb')]:
            p.ev(f"() => {{ __g.ui.closeModal(false); __g.showHome(); __g.store.data.runs = []; Object.assign(__g.store.data.fan.tower, {{ floor: {floor - 1}, best: {floor - 1}, hearts: 3, turn: 0, saved: false }}); }}")
            play_button(p, 'tower')
            s = state(p)
            check(s['rule'] == rule, f'floor {floor} asks for: {rule} ({s["rule"]})')
            check(touch_some(p, 2, 200) == 2, f'floor {floor}: arrows leave by touch')
            if rule in ('lock', 'fog', 'bomb'):
                check(p.ev(f"(__g.play.level.special || []).includes('{rule}')"), f'floor {floor} has its {rule}')
            if rule == 'clock':
                check(p.ev("__g.play.fan.ms > 0 && __g.play.fan.left < __g.play.fan.ms"), 'the clock runs')
            p.ev(SOLVE, 800)
            if floor == 10:
                p.until("__g.ui.modalOpen && !!document.querySelector('#sheet .mbtn.primary')", 'floor 10: the landing', 15000)
            else:
                p.until(f"__g.play.fan && __g.play.fan.n === {floor + 1} && __g.play.gone.length === 0", f'floor {floor} is won, floor {floor + 1} follows', 20000)
            seen.append(s['rule'])
            check(p.ev("__g.store.data.fan.tower.floor") == floor, f'floor {floor} is kept')
        check(len(set(seen)) == 8, f'all eight kinds were played: {seen}')

        print('the tower: hearts, the landing, the fall')
        p.ev("() => { __g.ui.closeModal(false); __g.showHome(); __g.store.data.runs = []; Object.assign(__g.store.data.fan.tower, { floor: 8, best: 8, hearts: 3, turn: 0, saved: false }); }")
        play_button(p, 'tower')  # floor 9: a clock
        check(slip(p), 'a blocked arrow costs a heart in the tower')
        check(p.ev("__g.store.data.fan.tower.hearts") == 2, 'two hearts are kept')
        p.ev(SOLVE, 800)
        p.until("__g.play.fan && __g.play.fan.n === 10 && __g.play.gone.length === 0", None, 20000)
        check(state(p)['hearts'] == 2, 'they go up with him to the next floor')
        p.ev(SOLVE, 800)
        p.until("__g.ui.modalOpen && !!document.querySelector('#sheet .mbtn.primary')", None, 15000)
        T = p.ev(SAVE)['tower']
        check(T['floor'] == 10 and T['hearts'] == 3 and T['turn'] == 0, f'the landing fills the hearts: {T}')
        p.wait(400)
        p.tap('#sheet .mbtn.primary')
        p.until("!__g.ui.modalOpen && __g.play.fan && __g.play.fan.n === 11", 'from the landing to floor 11', 30000)
        p.wait(600)
        p.ev(SOLVE, 800)
        p.until("__g.play.fan && __g.play.fan.n === 12 && __g.play.gone.length === 0", None, 20000)
        p.wait(600)
        for _ in range(3):
            slip(p)
        p.until("__g.ui.modalOpen", 'three mistakes: he falls', 15000)
        T = p.ev(SAVE)['tower']
        check(T['floor'] == 10 and T['hearts'] == 3 and T['turn'] == 1 and T['best'] == 11, f'back to the landing below, best floor kept, the block has new boards: {T}')
        p.wait(300)
        p.back()
        check(page_is(p, 'tower'), 'back on the dialog of the fall leads to the tower')

        print('the tower: the clock runs out')
        p.ev("() => { __g.store.data.runs = []; Object.assign(__g.store.data.fan.tower, { floor: 4, best: 11, hearts: 3, turn: 0 }); }")
        play_button(p, 'tower')
        p.ev("() => { __g.play.fan.left = 400; }")
        p.until("__g.store.data.fan.tower.hearts === 2", 'too late costs a heart', 15000)
        p.until("__g.play.fan && __g.play.fan.n === 5 && !__g.play.over && __g.play.hearts === 2 && __g.play.gone.length === 0", 'and the same floor begins again', 20000)
        p.wait(500)
        p.ev("__g.ui.note(null)")
        left = p.ev("__g.play.fan.left")
        p.tap('#b-pause')
        p.until("document.querySelector('.hud-row').classList.contains('stripped')", 'the pause button opens the strip')
        left = p.ev("__g.play.fan.left")
        p.wait(1500)
        check(left - p.ev("__g.play.fan.left") < 200, 'the clock stands still during the pause')
        p.tap('#strip [data-do=resume]')
        p.wait(900)
        check(left - p.ev("__g.play.fan.left") > 400, 'and runs again after it')

        print('the tower: closed in the middle of a floor')
        p.ev("() => { __g.showHome(); __g.store.data.runs = []; Object.assign(__g.store.data.fan.tower, { floor: 1, best: 11, hearts: 3, turn: 1 }); }")
        play_button(p, 'tower')
        check(touch_some(p, 3) == 3 and slip(p), 'three arrows and a mistake')
        a = state(p)
        p.ev("__g.store.flush = __g.store.constructor.prototype.flush; __g.store.save = __g.store.constructor.prototype.save; __g.store.save(); __g.store.flush()")
        p.reload()
        play_button(p, 'tower')
        b = state(p)
        check(b['cells'] == a['cells'] and b['gone'] == a['gone'] and b['hearts'] == 2, f'the same floor, its arrows and hearts: {len(b["gone"])} gone, {b["hearts"]} hearts')
        p.back()
        p.until("__g.ui.current === 'home'", 'back from a floor leads home')

        print('the tower: floor 100')
        p.ev("() => { __g.store.data.runs = []; Object.assign(__g.store.data.fan.tower, { floor: 99, best: 99, hearts: 3, turn: 0 }); }")
        play_button(p, 'tower')
        check(state(p)['rule'] == 'boss', 'floor 100 is a big board')
        p.ev(SOLVE, 2000)
        p.until("__g.ui.modalOpen && !!document.querySelector('#sheet .mbtn.primary')", 'the top of the tower', 30000)
        check(p.ev("__g.store.data.fan.tower.floor") == 100, 'floor 100 is kept')
        p.wait(300)
        p.back()
        check(page_is(p, 'tower'), 'back leads to the tower')
        check(p.page.locator('#scr-fans .tw-f[data-floor="101"].now').count() == 1, 'it goes on above floor 100')
        p.close()

        # ---- pause strip and settings from within a board ------------------------------------------------------------------------
        print('pause and settings from within a board')
        p = phone({'tower': {'floor': 1, 'best': 1}})
        for kind in ['free', 'gold', 'clean', 'tower']:
            p.ev("() => { __g.showHome(); __g.store.data.runs = []; }")
            play_button(p, kind)
            check(touch_some(p, 2, 200) == 2, f'{kind}: two arrows')
            a = state(p)
            p.tap('#b-pause')
            p.until("document.querySelector('.hud-row').classList.contains('stripped')", f'{kind}: pause')
            dos = p.ev("[...document.querySelectorAll('#strip [data-do]')].map((b) => b.dataset.do)")
            check(dos == ['resume', 'page', 'settings', 'home'], f'{kind}: go on, its page, settings, home: {dos}')
            p.tap('#strip [data-do=resume]')
            p.until("!document.querySelector('.hud-row').classList.contains('stripped')", f'{kind}: go on')
            p.tap('#b-pause')
            p.wait(300)
            p.tap('#strip [data-do=settings]')
            p.until("__g.ui.current === 'settings'", f'{kind}: settings')
            p.back()
            p.until("__g.ui.current === 'game' && !!__g.play && !!__g.play.fan", f'{kind}: back returns to the board', 20000)
            p.wait(500)
            b = state(p)
            check(b['cells'] == a['cells'] and b['gone'] == a['gone'] and b['hearts'] == a['hearts'], f'{kind}: the same board with its state ({len(b["gone"])} of {len(a["gone"])} gone)')
            p.tap('#b-pause')
            p.wait(300)
            p.tap('#strip [data-do=page]')
            check(page_is(p, kind), f'{kind}: from the pause to its page')

        print('on a narrow phone, and in the plain style')
        p.close()
        p = phone(save={'settings': {'style': 'pure', 'view': '2d'}}, w=320, h=568)
        for kind in ['tower', 'gold', 'clean', 'free']:
            p.ev(f"__g.openScreen('{kind}')")
            check(page_is(p, kind), f'plain style: {kind} opens')
            check(p.ev("document.documentElement.scrollWidth <= window.innerWidth"), f'{kind}: nothing sticks out to the side')
            p.back()
            p.until("__g.ui.current === 'home'", f'plain style: back from {kind} leads home')
        p.close()
        br.close()
    done()


main()
