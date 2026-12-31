"""Screenshots of the progress features (streak shield and repair, friend codes, statistics, world chests,
backup, Frost palette) into shots/progress/. Dark and light at 390x844, plus a tablet at 800x1280.

Usage: python3 tools/shots_progress.py [lang]   (build first: cd game && npm run build)
"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?debug&nolite&ads=off'
OUT = os.path.join(ROOT, 'shots', 'progress')
LANG = sys.argv[1] if len(sys.argv) > 1 else 'en'

SETUP = """(() => {
  const g = __g, d = g.store.data, today = g.today();
  d.level = 67;
  for (let n = 1; n < 67; n++) d.stars[n] = 1 + (n % 3);
  d.chests = { '1': true };
  Object.assign(d.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true });
  // a 9-day streak that stopped two days ago, the shield of last week used
  const done = {};
  for (let k = 3; k <= 14; k++) if (k !== 6) done[today - k] = 2 + (k % 2);
  done[today - 2] = 3;
  d.daily.done = done;
  d.daily.streak = 9; d.daily.best = 14; d.daily.last = today - 2;
  d.daily.kept = [today - 6]; d.daily.shield = Math.floor((today + 2) / 7);
  d.daily.score[today - 2] = [2, 83];
  Object.assign(d.stats, { arrows: 4182, bestCombo: 14, playMs: 3.6e6 * 5 + 60000 * 23, hints: 37, unlocks: 41, reveals: 96, defuses: 3 });
  g.winterForce = true;
})()"""


def main():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for theme in ['dark', 'light']:
            for (w, h) in [(390, 844), (800, 1280)]:
                if theme == 'light' and w == 800:
                    continue
                ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=LANG)
                page = ctx.new_page()
                page.goto(URL)
                page.wait_for_timeout(700)
                ev = page.evaluate
                ev(SETUP)
                ev("__g.store.data.settings.theme = '%s'; __g.applySettings(); __g.showHome()" % theme)
                tag = '%s-%dx%d' % (theme, w, h)

                def shot(name, wait=450, full=False):
                    page.wait_for_timeout(wait)
                    page.screenshot(path=os.path.join(OUT, '%s-%s.png' % (name, tag)), full_page=full)

                shot('01-home', 900)
                ev("__g.openDaily()")
                shot('02-daily-repair')
                ev("document.querySelector('#scr-daily .scroll').scrollTop = 9999")
                shot('03-daily-friend-code')
                ev("__g.store.data.daily.shield = -1; __g.openDaily()")
                shot('04-daily-shield')
                ev("(() => { const t = __g.today(); __g.progress.dayTapped(t - 2); })()")
                shot('05-daily-past-day')
                ev("__g.ui.closeModal(false)")
                # friend challenge on a level not reached yet, won
                ev("__g.progress.h.playFriend({ kind: 'level', n: 88, stars: 2, secs: 95 })")
                shot('06-friend-board', 900)
                ev("(() => { const p = __g.play; while (p.board.remaining) __g.tap(p.board.bestHint()); })()")
                page.wait_for_timeout(2600)
                shot('07-friend-result', 300)
                ev("__g.ui.closeModal(false)")
                ev("__g.openStats()")
                shot('08-stats')
                ev("document.querySelector('#scr-stats .scroll').scrollTop = 9999")
                shot('09-stats-bottom')
                # world 3 finished before the update: its chest is ready on the map
                ev("(() => { const d = __g.store.data; for (let n = 41; n <= 60; n++) d.stars[n] = 2; delete d.chests['3']; __g.openLevels(); })()")
                ev("document.querySelector('.wcard[data-w=\"3\"]').scrollIntoView({ block: 'center' })")
                shot('10-map-chests')
                ev("document.querySelector('[data-chest=\"3\"]').click()")
                shot('11-chest-moment', 1700)
                ev("__g.ui.closeModal(false)")
                ev("__g.ui.renderLevels(__g.store.data, 4)")
                shot('12-world-tiles', 1200)
                ev("__g.openSettings()")
                ev("document.querySelector('.s-backup').scrollIntoView({ block: 'center' })")
                shot('13-settings-backup')
                ev("document.querySelector('.pal.winter').scrollIntoView({ block: 'center' })")
                shot('14-settings-frost')
                ev("__g.change({ palette: 'frost' }); __g.begin('level', 67, 0)")
                shot('15-frost-board', 900)
                ev("__g.change({ palette: 'classic' }); __g.showHome(); __g.progress.exportSave()")
                shot('16-backup-export')
                ev("__g.ui.closeModal(false); __g.progress.importSave(); document.getElementById('s-paste').value = 'hello'; document.querySelector('#sheet .mbtn.primary').click()")
                shot('17-backup-import-bad')
                ctx.close()
        # QA fixes: home on a small phone and in landscape, missions panel in French, settings in German
        for (lang, w, h, what) in [('en', 360, 640, 'home'), ('en', 915, 412, 'home'), ('fr', 360, 640, 'missions'), ('de', 360, 640, 'settings')]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=lang)
            page = ctx.new_page()
            page.goto(URL)
            page.wait_for_timeout(700)
            ev = page.evaluate
            ev(SETUP)
            ev("__g.winterForce = false; __g.showHome()")
            if what == 'missions':
                ev("(() => { const d = __g.store.data; d.level = 80; d.missions.list = [{ kind: 'unlock', goal: 3, have: 3, claimed: false }, { kind: 'defuse', goal: 2, have: 2, claimed: false }, { kind: 'reveal', goal: 4, have: 4, claimed: false }]; __g.openMissions(); })()")
            if what == 'settings':
                ev("__g.openSettings()")
            page.wait_for_timeout(900)
            page.screenshot(path=os.path.join(OUT, '20-qa-%s-%s-%dx%d.png' % (what, lang, w, h)))
            ctx.close()
        b.close()


main()
