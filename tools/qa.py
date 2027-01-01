"""Layout check in every language: no text may be cut off or spill out of the screen.

Opens the main screens in the 6 languages on a small and a regular phone and
reports any visible element that is wider than its box or leaves the viewport.
Usage: python3 tools/qa.py
"""
import os, sys
from playwright.sync_api import sync_playwright
from serve import game_url

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = game_url() + '?ads=off&debug'
LANGS = sys.argv[1:] or ['en', 'fr', 'pt', 'es', 'de', 'it']  # python3 tools/qa.py fr de: only these languages
SIZES = [(320, 568), (360, 740), (412, 915)]

OVERFLOW = """() => {
  // where things stand when they have arrived (tiles and dialogs slide in)
  for (const a of document.getAnimations()) { const t = a.effect && a.effect.getComputedTiming(); if (t && isFinite(t.endTime) && a.playState === 'running') { try { a.finish(); } catch (e) { /* it goes on */ } } }
  const bad = [];
  const vw = window.innerWidth, vh = window.innerHeight;
  const all = document.querySelectorAll('#app *');
  for (const el of all) {
    if (el.id === 'board' || el.tagName === 'CANVAS' || el.tagName === 'svg' || el.closest('svg, .screen.leave')) continue; // (a page that is on its way out)
    const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own || !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    const st = getComputedStyle(el);
    if (Number(st.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const text = el.textContent.trim().slice(0, 40);
    let clipped = false;
    for (let p = el.parentElement; p && p.id !== 'app'; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflowX === 'visible') continue;
      const pr = p.getBoundingClientRect();
      if (r.right > pr.right + 1 || r.left < pr.left - 1) { clipped = true; break; }
    }
    if (clipped) { bad.push('cut off by its box: ' + text); continue; }
    if (el.id === 'h-name' && el.parentElement.classList.contains('brand')) continue; // 4.0.2: the logo stands there on the very first board
    if (el.id === 'h-name' && r.height > 30) { bad.push('level name on two lines: ' + text); continue; }
    if (r.right > vw + 1 || r.left < -1) bad.push('outside screen: ' + text);
    else if (el.scrollWidth > el.clientWidth + 1 && st.overflowX !== 'visible') bad.push('cut off: ' + text);
    else if (r.bottom > vh + 1 && !el.closest('.scroll, #scr-levels, #scr-settings, #scr-daily, #scr-album, #sheet')) bad.push('below screen: ' + text);
  }
  return bad;
}"""


def main():
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for lang in LANGS:
            for (w, h) in SIZES:
                ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=lang)
                page = ctx.new_page()
                errs = []
                page.on('pageerror', lambda e: errs.append(str(e)))
                page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
                page.goto(URL)
                page.wait_for_timeout(900)
                ev = page.evaluate

                def check(name):
                    page.wait_for_timeout(350)
                    for b in ev(OVERFLOW):
                        problems.append(f'{lang} {w}x{h} [{name}] {b}')

                check('first launch')  # 4.0.2: a new player starts on level 1
                ev("__g.begin('picture', 1, 0)"); check('the heart')  # (the first picture: it came first from 3.0 to 4.0.1)
                ev("__g.showHome()"); check('home of a new player')
                for lv in (4, 6, 30):
                    ev("n => __g.setSave({ level: n, pics: n > 6 ? { 1: 3, 2: 2 } : {} })", lv); check('home at level %d' % lv)
                # 4.0.1 (second round): the pages of the choice and the picture that shows the 3D, in every language
                ev("__g.setSave({ level: 1, pics: {} }); __g.showHome(); __g.askStyle()"); check('style page of a new player')
                ev("__g.chooser.close(); __g.chooser = null; __g.setSave({ level: 30, pics: { 1: 3, 2: 2 } }); __g.showHome(); __g.askStyle()"); check('page of style and view')
                ev("__g.chooser.close(); __g.chooser = null; __g.askStyle(undefined, true)"); check('page of style, view and difficulty')
                ev("__g.chooser.close(); __g.chooser = null; void __g.offer3d()"); check('the 3D is shown (family)')
                ev("__g.ui.closeModal(true); __g.change({ style: 'pure' }); __g.showHome(); void __g.offer3d()"); check('the 3D is shown (plain)')  # (the home is drawn anew in the plain style, as after the page of the style: the game never shows the old one under the new letters)
                ev("__g.ui.closeModal(true); __g.showHome()"); check('plain home')
                ev("__g.setSave({ level: 30, pics: { 1: 3, 2: 2 } }); __g.showHome()")
                ev("__g.album()"); check('album')
                ev("__g.picture(3)"); check('picture')
                ev("__g.solve(1)"); page.wait_for_selector('#modal:not(.hidden) #sheet h2', timeout=20000); check('picture win')
                ev("__g.ui.closeModal(false); __g.setSave({ level: 1, pics: {} })")
                ev("__g.store.data.daily.streak = 12; __g.store.data.daily.best = 31; __g.store.data.daily.last = __g.today() - 1")
                ev("__g.begin('level', 1, 0)"); check('level 1 tip')
                ev("__g.begin('level', 2, 0)"); check('level 2 tip')
                ev("__g.begin('level', 3, 0)"); check('level 3 tip (hold)')
                ev("__g.store.data.seen.peek = true; __g.begin('level', 60, 0)"); check('level 60 expert + zoom tip')
                ev("__g.store.data.hints = 0; __g.play.freeHint = false; __g.hint()"); check('hint offer')
                ev("__g.ui.closeModal(false)")
                # lose all hearts
                ev("""(() => { const p = __g.play; for (let k = 0; k < 3; k++) { for (const a of p.board.arrows) { if (a && !p.board.isFree(a.id)) { __g.tap(a.id); break; } } } })()""")
                page.wait_for_timeout(1300); check('out of hearts')
                ev("__g.ui.closeModal(false)")
                ev("__g.begin('level', 4, 0)")
                left = ev("__g.play.board.remaining")
                for _ in range(left):
                    ev("__g.tap(__g.play.board.bestHint())"); page.wait_for_timeout(90)
                page.wait_for_timeout(1500); check('win')  # 3.0: the next board, the result in the top bar
                ev("__g.last = { n: 188, stars: 3, secs: 725, gain: '💡+1', picture: 3, palette: '' }; __g.pause()"); check('pause')
                ev("__g.ui.closeModal(false)")
                ev("__g.openDaily()"); check('daily')
                ev("__g.openSettings()"); check('settings')
                ev("__g.howTo()"); check('how to play')
                ev("__g.ui.closeModal(false)")
                ev("__g.askReset()"); check('reset question')
                ev("__g.ui.closeModal(false)")
                ev("__g.store.data.level = 137; __g.openLevels()"); check('levels')
                # 2.0.1 PROGRESS: statistics, streak repair, chest moment, backup, missions, friend result
                ev("__g.store.data.stats.playMs = 4e7; __g.store.data.stats.arrows = 123456; __g.openStats()"); check('statistics')
                ev("(() => { const d = __g.store.data.daily, t = __g.today(); d.done = {}; d.done[t - 2] = 3; d.streak = 12; d.last = t - 2; d.shield = Math.floor((t + 2) / 7); __g.openDaily(); })()"); check('daily repair')
                ev("__g.progress.chestMoment({ w: 7, hints: 3 }, () => {})"); check('chest moment')
                ev("__g.ui.closeModal(false); __g.progress.exportSave()"); check('backup export')
                ev("__g.ui.closeModal(false); __g.progress.importSave()"); check('backup import')
                ev("__g.ui.closeModal(false); __g.store.data.missions.list.forEach((m) => { m.have = m.goal; m.claimed = false; }); __g.openMissions()"); check('missions claim')
                ev("__g.ui.closeModal(false); __g.ui.modal(__g.progress.friendModal({ kind: 'level', n: 88, day: 0, friend: { kind: 'level', n: 88, stars: 3, secs: 61 } }, 2, 75, []))"); check('friend result')
                ev("__g.ui.closeModal(false)")
                for e in errs:
                    problems.append(f'{lang} {w}x{h} console: {e[:120]}')
                ctx.close()
        browser.close()
    seen = set()
    for pr in problems:
        if pr not in seen:
            seen.add(pr); print(pr)
    print(f'{len(seen)} problem(s) in {len(LANGS) * len(SIZES)} language/size combinations')
    sys.exit(1 if seen else 0)


if __name__ == '__main__':
    main()
