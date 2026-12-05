// Usage: node scan.js <list.json> <out.json> [concurrency]
// For each calendar URL: open, accept cookies, then record what kind of participation it needs.
const { chromium } = require('playwright');
const fs = require('fs');
const [, , listFile, outFile, conc = '4'] = process.argv;
const list = JSON.parse(fs.readFileSync(listFile, 'utf8'));
const SHOTS = require('path').join(__dirname, 'shots', 'scan');
fs.mkdirSync(SHOTS, { recursive: true });
const COOKIE = /^(tout accepter|accepter tout|accepter|j'accepte|accept all|alle akzeptieren|alle cookies akzeptieren|akzeptieren|einverstanden|zustimmen|allow all|ok|accepter et fermer|alle zulassen|accetta tutti|tout autoriser)$/i;

async function scanOne(browser, item) {
  const ctx = await browser.newContext({ locale: 'fr-CH', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
  const page = await ctx.newPage();
  const r = { name: item.name, url: item.url };
  try {
    const resp = await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    r.status = resp ? resp.status() : null;
    await page.waitForTimeout(5000);
    for (const f of page.frames()) {
      const btns = f.locator('button, a[role=button], [role=button], input[type=button]');
      const n = Math.min(await btns.count().catch(() => 0), 80);
      for (let i = 0; i < n; i++) {
        const b = btns.nth(i);
        const t = ((await b.innerText({ timeout: 500 }).catch(() => '')) || (await b.getAttribute('value').catch(() => '')) || '').trim();
        if (COOKIE.test(t) && await b.isVisible().catch(() => false)) { await b.click({ timeout: 2000 }).catch(() => {}); r.cookie = t; break; }
      }
      if (r.cookie) break;
    }
    await page.waitForTimeout(2500);
    r.finalUrl = page.url();
    r.title = (await page.title().catch(() => '')).slice(0, 100);
    const info = { frames: [], iframes: [] };
    for (const f of page.frames()) {
      const d = await f.evaluate(() => {
        const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
        const inputs = [...document.querySelectorAll('input, select, textarea')].filter(vis)
          .map((e) => `${e.tagName.toLowerCase()}:${e.type || ''}:${e.name || e.id || ''}`).slice(0, 25);
        const text = (document.body ? document.body.innerText : '').replace(/\s+/g, ' ');
        const doors = [...document.querySelectorAll('a, button, div, li, span')].filter((e) => vis(e) && e.children.length <= 3 && /^\s*(0?[1-9]|1\d|2[0-4])\s*$/.test(e.innerText || '')).length;
        return { url: location.href.slice(0, 120), inputs, len: text.length, text: text.slice(0, 1500),
          kw: {
            login: /(se connecter|connexion|anmelden|einloggen|login|registrieren|créer un compte|konto erstellen|inscris-toi)/i.test(text),
            app: /(télécharge[rz]? l'app|dans l'app|in der app|app herunterladen|app store|google play)/i.test(text),
            email: /e-?mail/i.test(text),
            quiz: /(question|frage|quiz|réponse|antwort)/i.test(text),
            today5: /(5\.? ?(déc|dez|december|décembre|dezember))/i.test(text),
          }, doors };
      }).catch(() => null);
      if (d && (d.len > 30 || d.inputs.length)) info.frames.push(d);
    }
    info.iframes = await page.evaluate(() => [...document.querySelectorAll('iframe')].map((f) => ({ src: (f.src || '').slice(0, 140), w: f.offsetWidth, h: f.offsetHeight })).filter((f) => f.w > 50)).catch(() => []);
    r.captcha = info.iframes.filter((f) => /recaptcha|hcaptcha|turnstile|challenges\.cloudflare|captcha/i.test(f.src)).map((f) => `${f.src.slice(0, 70)} ${f.w}x${f.h}`);
    r.recaptchaScript = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter((s) => /recaptcha|hcaptcha|turnstile|friendlycaptcha/i.test(s)).slice(0, 3)).catch(() => []);
    r.iframes = info.iframes.filter((f) => !/recaptcha|google|facebook|doubleclick|youtube|cookie|consent|usercentrics|onetrust/i.test(f.src)).slice(0, 5);
    r.inputs = info.frames.flatMap((f) => f.inputs).slice(0, 25);
    r.kw = info.frames.reduce((a, f) => { for (const k in f.kw) a[k] = a[k] || f.kw[k]; return a; }, {});
    r.doors = info.frames.reduce((a, f) => a + f.doors, 0);
    r.text = info.frames.map((f) => f.text).join(' | ').slice(0, 900);
    await page.screenshot({ path: `${SHOTS}/${item.slug}.png` }).catch(() => {});
  } catch (e) { r.error = String(e).split('\n')[0].slice(0, 200); }
  await ctx.close();
  return r;
}

(async () => {
  const browser = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY } });
  const out = [];
  let idx = 0;
  async function worker() {
    while (idx < list.length) {
      const item = list[idx++];
      const res = await Promise.race([scanOne(browser, item), new Promise((r) => setTimeout(() => r({ name: item.name, url: item.url, error: 'timeout 90s' }), 90000))]);
      out.push(res);
      console.log(`${out.length}/${list.length} ${item.name}: ${res.error || `${res.status} inputs=${(res.inputs || []).length} doors=${res.doors} captcha=${(res.captcha || []).length}`}`);
      fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
    }
  }
  await Promise.all(Array.from({ length: +conc }, worker));
  await browser.close();
})();
