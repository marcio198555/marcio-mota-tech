// Usage: node explore.js <name> <url> [doorText=5] [frameUrlPart]
// Opens a calendar, clicks today's door, then prints the visible text, fields and buttons, and saves screenshots.
const { chromium } = require('playwright');
const [, , name, url, door = '5', framePart] = process.argv;
const SHOTS = require('path').join(__dirname, 'shots');
const COOKIE = /^(tout accepter|accepter tout|accepter|j'accepte|accept all|alle akzeptieren|alle cookies akzeptieren|akzeptieren|einverstanden|zustimmen|allow all|alle zulassen|tout autoriser|ok)$/i;
async function dump(page, tag) {
  for (const f of page.frames()) {
    const d = await f.evaluate(() => {
      const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const lab = (e) => (e.labels && e.labels[0] ? e.labels[0].innerText : '') || e.placeholder || e.getAttribute('aria-label') || '';
      return {
        inputs: [...document.querySelectorAll('input, select, textarea')].filter(vis).map((e) => `${e.tagName.toLowerCase()}[${e.type}] name=${e.name} id=${e.id} label="${lab(e).trim().slice(0, 60)}"`),
        buttons: [...document.querySelectorAll('button, input[type=submit], a.btn, [role=button]')].filter(vis).map((e) => (e.innerText || e.value || '').trim().slice(0, 40)).filter(Boolean).slice(0, 25),
        text: (document.body ? document.body.innerText : '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, 2500),
      };
    }).catch(() => null);
    if (d && (d.text.length > 20 || d.inputs.length)) console.log(`\n===== [${tag}] FRAME ${f.url().slice(0, 100)}\nINPUTS:\n ${d.inputs.join('\n ')}\nBUTTONS: ${d.buttons.join(' | ')}\nTEXT:\n${d.text}`);
  }
}
(async () => {
  const browser = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY } });
  const ctx = await browser.newContext({ locale: 'fr-CH', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(6000);
    for (const f of page.frames()) {
      const b = f.locator('button, a, [role=button]').filter({ hasText: COOKIE });
      if (await b.count().catch(() => 0)) { await b.first().click({ timeout: 3000 }).catch(() => {}); break; }
    }
    await page.waitForTimeout(2000);
    let target = page.mainFrame();
    if (framePart) target = page.frames().find((f) => f.url().includes(framePart)) || target;
    if (door !== '-') {
      const cand = target.locator('a, button, div, li, span, [role=button]').filter({ hasText: new RegExp(`^\\s*0?${door}\\s*$`) });
      const n = await cand.count();
      console.log('door candidates:', n);
      let clicked = false;
      for (let i = n - 1; i >= 0 && !clicked; i--) {
        const c = cand.nth(i);
        if (await c.isVisible().catch(() => false)) { await c.click({ timeout: 4000 }).then(() => { clicked = true; }).catch(() => {}); }
      }
      console.log('clicked door:', clicked);
      await page.waitForTimeout(6000);
    }
    await page.screenshot({ path: `${SHOTS}/${name}-door.png`, fullPage: false });
    await dump(page, 'after door');
  } catch (e) { console.log('ERROR', String(e).slice(0, 200)); }
  await browser.close();
})();
