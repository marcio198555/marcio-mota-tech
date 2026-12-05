// Generic daily advent-calendar participation engine.
// Usage: node daily.js <configs.json> [--dry] [--only=name1,name2] [--conc=3]
// Per calendar: open, accept cookies, check rules for automation clauses (cached), click today's door,
// fill the form from me.json by field labels, tick required terms boxes (never newsletters),
// stop on a visible captcha or an unknown required field / quiz, submit, and look for confirmation.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ME = require('./me.json');
const DIR = __dirname;
const args = process.argv.slice(2);
const cfgFile = args[0];
const DRY = args.includes('--dry');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const CONC = +((args.find((a) => a.startsWith('--conc=')) || '--conc=3').slice(7));
const DAY = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', day: 'numeric' }).format(new Date());
const DATE = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date());
const SHOTS = `${DIR}/shots/${DATE}`;
fs.mkdirSync(SHOTS, { recursive: true });
const RESULTS = `${DIR}/results-${DATE}.json`;
const RULES_CACHE = `${DIR}/rules-cache.json`;
const rulesCache = fs.existsSync(RULES_CACHE) ? JSON.parse(fs.readFileSync(RULES_CACHE, 'utf8')) : {};
const results = fs.existsSync(RESULTS) ? JSON.parse(fs.readFileSync(RESULTS, 'utf8')) : {};

const COOKIE = /^(tout accepter|accepter tout|accepter|accepter et fermer|j'accepte|accept all|accept|alle akzeptieren|alle cookies akzeptieren|akzeptieren|einverstanden|zustimmen|allow all|alle zulassen|tout autoriser|accepter les cookies|ok|verstanden|ich stimme zu)$/i;
const RULES_LINK = /teilnahmebedingung|teilnahmebestimmung|conditions de participation|conditions du concours|règlement|reglement|wettbewerbsbedingung|spielregeln|gewinnspielbedingung|conditions générales de participation|bedingungen/i;
const AUTO_CLAUSE = /.{0,160}(automatisiert|automatische[nr]? (teilnahme|eintr)|automatisch(e|en)? generiert|participations? automatis|moyens? automatis|automatisch teilnehm|robot|\bbots?\b|skript|\bscripts?\b|gewinnspiel-?(service|club|agentur|eintragsdienst)|eintragsdienst|teilnahmedienst|services? de participation|maschinell|computergesteuert|massenhaft|logiciels? de participation|participation de masse).{0,160}/i;
const CONFIRM = /(merci pour (votre|ta) participation|merci de (votre|ta) participation|participation (a bien été|est) (enregistrée|prise en compte)|vielen dank für (deine|ihre|die) teilnahme|danke für (deine|ihre|die) teilnahme|teilnahme (war )?erfolgreich|erfolgreich teilgenommen|übermittlung war erfolgreich|thank you for (your )?participat|remercions de votre participation|participé avec succès|wir wünschen ihnen viel glück|leider hast du heute kein glück|vielen dank für die teilnahme|merci pour ta participation|wir danken (ihnen|dir) für (ihre|deine) teilnahme|deine teilnahme ist eingegangen|votre participation a été|herzlichen dank fürs mitmachen|danke fürs mitmachen|merci beaucoup pour ta participation|merci beaucoup pour votre participation|wir haben ihre teilnahme registriert|nehmen damit automatisch an der verlosung|ab jetzt entscheidet das glück|du nimmst an der verlosung teil|sie nehmen an der verlosung teil|tu participes|vous participez)/i;
const ALREADY = /(bereits.{0,30}teilgenommen|déjà.{0,25}particip|schon teilgenommen|déjà participé|already participated|nur einmal (pro tag )?teilnehmen|déjà joué|bereits mitgemacht)/i;
const SUBMIT = /^(senden|absenden|abschicken|teilnehmen|jetzt teilnehmen|mitmachen|jetzt mitmachen|participer|je participe|envoyer|valider|soumettre|submit|send|weiter zur teilnahme|gewinnen|jetzt gewinnen|tenter ma chance|teilnahme absenden|confirmer|bestätigen|participer maintenant|go|los|jetzt senden|sign up|anmelden zur verlosung|continuer|continuer vers le cadeau|weiter|weiter zum geschenk|zum geschenk|weiter zum gewinn|découvrir mon cadeau|jetzt öffnen|türchen öffnen|ouvrir|ouvrir la fenêtre|teilnahme senden|jetzt teilnahme sichern|participez|inscription|enregistrer|speichern|valider ma participation|ich möchte den tagespreis gewinnen|je participe au cadeau du jour|envoyer ma participation|jetzt dabei sein|absenden und türchen öffnen|commencer|confirmer ma participation|teilnahme bestätigen)$/i;
const NEWSLETTER = /newsletter|auf dem laufenden|per e-?mail.{0,60}(informationen|informiert|informieren)|tenir informé|informé.{0,20}par e-?mail|rappel|erinnerung|infolettre|werbung|marketing|offres|angebote|news\b|actualités|e-mail-kommunikation|informations commerciales|partenaires|partner|kontaktier|sms/i;
const EXTRA_DRAW = /participer au tirage|participer également|an der verlosung teilnehmen|zusätzlich.{0,40}(verlosung|gewinnspiel)|teilnehmen am gewinnspiel/i;
const TERMS = /teilnahme|bedingung|bestimmung|conditions|règlement|reglement|datenschutz|confidentialit|privacy|agb|j'accepte|ich akzeptiere|einverstanden|cgu|terms|zur kenntnis|politique de protection|protection des données|volljährig|18 ans|majeur|älter als 18|mindestens 18/i;

const log = (n, ...a) => console.log(`[${n}]`, ...a);

function valueFor(desc, type, ctxInfo) {
  const d = desc.toLowerCase();
  if (type === 'email' || /e-?mail|courriel/.test(d)) return /best[äa]tig|confirm|wiederhol|répét/.test(d) ? ME.email : ME.email;
  if (type === 'tel' || /\btel|phone|mobile|natel|handy|portable|téléphone/.test(d)) return ME.tel;
  if (type === 'date' || /geburt|naissance|birth|birthday|date de nais/.test(d)) return type === 'date' ? ME.naissance_iso : ME.naissance;
  if (/hausnummer|haus-?nr|house.?(no|number)|numéro de rue|street_?(nr|no|number)|streetnr|housenr|hausnr|^\s*(nr|no|n°|numéro)\.?\s*\*?\s/.test(d)) return ME.numero;
  if (/plz.{0,3}ort|npa.{0,5}(lieu|localit|ville)|zip.{0,5}city/.test(d)) return `${ME.npa} ${ME.localite}`;
  if (/strasse|straße|street|adresse|address|rue\b|domicile/.test(d) && !/e-?mail/.test(d)) return ctxInfo.hasHouseNo ? ME.rue : ME.adresse;
  if (/plz|npa|postal|zip|postleitzahl|code postal/.test(d)) return ME.npa;
  if (/\bort\b|stadt|city|localité|localite|\blieu\b|ville|wohnort|gemeinde/.test(d)) return ME.localite;
  if (/nachname|nom de famille|last.?name|lname|surname|familienname|\bnom\b(?! complet)|^nom/.test(d) && !/prénom|prenom|vorname/.test(d)) return ME.nom;
  if (/vorname|prénom|prenom|first.?name|fname|given/.test(d)) return ME.prenom;
  if (/full.?name|nom complet|vor- und nachname|vorname und name|name und vorname|prénom et nom|nom et prénom|^name\b|\bname\*?$|^name-input/.test(d)) return ctxInfo.hasFirst && !ctxInfo.hasLast ? ME.nom : (ctxInfo.hasLast && !ctxInfo.hasFirst ? ME.prenom : `${ME.prenom} ${ME.nom}`);
  if (/\bland\b|pays|country/.test(d)) return 'Suisse';
  if (/kanton|canton/.test(d)) return 'VD';
  return null;
}

async function acceptCookies(page) {
  for (const f of page.frames()) {
    const b = f.locator('button, a, [role=button], input[type=button], input[type=submit]').filter({ hasText: COOKIE });
    const n = await b.count().catch(() => 0);
    for (let i = 0; i < n; i++) {
      if (await b.nth(i).isVisible().catch(() => false)) { await b.nth(i).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(1200); return true; }
    }
  }
  return false;
}

async function visibleCaptcha(page) {
  return page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => {
    const src = f.src || ''; const big = f.offsetWidth > 100 && f.offsetHeight > 60;
    return big && ((/recaptcha\/(api2|enterprise)\/(anchor|bframe)/.test(src) && !/size=invisible/.test(src)) || /hcaptcha\.com/.test(src) || /challenges\.cloudflare\.com/.test(src) || /friendlycaptcha|captcha-delivery|geo\.captcha/.test(src));
  })).catch(() => false);
}

async function allText(page) {
  let t = '';
  for (const f of page.frames()) t += ' ' + (await f.innerText('body').catch(() => ''));
  return t.replace(/\s+/g, ' ');
}

async function checkRules(ctx, page, name) {
  if (rulesCache[name]) return rulesCache[name];
  const links = [];
  for (const f of page.frames()) {
    const ls = await f.$$eval('a[href]', (as) => as.map((a) => ({ t: (a.innerText || '').trim().slice(0, 80), h: a.href }))).catch(() => []);
    for (const l of ls) if ((RULES_LINK.test(l.t) || /teilnahmebedingung|teilnahmebestimmung|conditions-de-participation|reglement|règlement|spielregeln/i.test(l.h)) && /^https?:/.test(l.h)) links.push(l.h);
  }
  const uniq = [...new Set(links)].slice(0, 3);
  const res = { checked: uniq, clause: null };
  for (const h of uniq) {
    try {
      const r = await ctx.request.get(h, { timeout: 25000 });
      const ct = r.headers()['content-type'] || '';
      let text = '';
      if (ct.includes('pdf')) {
        const p = `${DIR}/shots/rules-${name.replace(/\W+/g, '_')}.pdf`;
        fs.writeFileSync(p, await r.body());
        try { text = require('child_process').execFileSync('pdftotext', [p, '-'], { encoding: 'utf8' }); } catch { text = ''; res.pdfUnread = p; }
      } else text = (await r.text()).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
      const m = text.match(AUTO_CLAUSE);
      if (m) { res.clause = m[0].trim(); res.clauseUrl = h; break; }
    } catch (e) { res.err = String(e).slice(0, 100); }
  }
  rulesCache[name] = res;
  fs.writeFileSync(RULES_CACHE, JSON.stringify(rulesCache, null, 1));
  return res;
}

async function clickDoor(page, cfg) {
  if (cfg.door === false) return 'no-door';
  const frames = cfg.frame ? page.frames().filter((f) => f.url().includes(cfg.frame)) : page.frames();
  const rx = new RegExp(`^\\s*((türchen|tag|jour|case|fenêtre|fenster|door|day|porte)\\s*(nr\\.?\\s*)?0?${DAY}(\\s+(öffnen|heute|ouvrir|aujourd'hui|heute öffnen))*|0?${DAY}|${DAY}\\.?\\s*(déc|dez|dec)\\w*\\.?)\\s*$`, 'i');
  for (const f of frames) {
    const cand = f.locator(cfg.doorSelector || 'a, button, [role=button], li, div, span, p, h2, h3, td, img').filter({ hasText: rx });
    const n = await cand.count().catch(() => 0);
    // try the innermost (last) visible candidates first, then their clickable ancestors
    for (let i = n - 1; i >= 0; i--) {
      const c = cand.nth(i);
      if (!(await c.isVisible().catch(() => false))) continue;
      const pagesBefore = page.context().pages().length;
      const ok = await c.click({ timeout: 4000 }).then(() => true).catch(() => false);
      if (ok) {
        await page.waitForTimeout(5000);
        const pages = page.context().pages();
        if (pages.length > pagesBefore) return { popup: pages[pages.length - 1] };
        return 'clicked';
      }
    }
  }
  // doors whose label is the number followed by a title or date ("5 Coffret abricot", "5 5. Dez.")
  const rx2 = new RegExp(`^\\s*0?${DAY}\\s+(${DAY}\\.?\\s*(dez|déc|dec)|[A-Za-zÀ-ÿ«"])`, 'i');
  for (const f of frames) {
    const cand = f.locator('a, button, [role=button], li').filter({ hasText: rx2 });
    const n = await cand.count().catch(() => 0);
    for (let i = 0; i < n && i < 3; i++) {
      const c = cand.nth(i);
      if (!(await c.isVisible().catch(() => false))) continue;
      const pagesBefore = page.context().pages().length;
      if (await c.click({ timeout: 4000 }).then(() => true).catch(() => false)) {
        await page.waitForTimeout(5000);
        const pages = page.context().pages();
        if (pages.length > pagesBefore) return { popup: pages[pages.length - 1] };
        return 'clicked:titled';
      }
    }
  }
  // generic "today/active door" markers (Scratcher image maps, other platforms)
  const ACTIVE = ['.map-item:not(.is-inactive)', '[class*="door"][class*="today"]', '[class*="today"]:not(body):not(html)', '[class*="door"][class*="current"]', '[class*="door"][class*="active"]:not([class*="inactive"])', `[data-day="${DAY}"]`, `[data-door="${DAY}"]`, `[data-tag="${DAY}"]`, `[data-number="${DAY}"]`, `[aria-label*="${DAY}. Dez"]`, `[aria-label*="${DAY} déc"]`];
  for (const f of frames) {
    for (const sel of ACTIVE) {
      const c = f.locator(sel);
      const n = await c.count().catch(() => 0);
      if (n < 1 || n > 2) continue;
      if (!(await c.first().isVisible().catch(() => false))) continue;
      const pagesBefore = page.context().pages().length;
      if (await c.first().click({ timeout: 4000 }).then(() => true).catch(() => false)) {
        await page.waitForTimeout(5000);
        const pages = page.context().pages();
        if (pages.length > pagesBefore) return { popup: pages[pages.length - 1] };
        return 'clicked:' + sel;
      }
    }
  }
  return 'door-not-found';
}

// Find the frame holding the participation form (most fillable visible fields incl. an email field).
async function findFormFrame(page) {
  let best = null;
  for (const f of page.frames()) {
    const n = await f.evaluate(() => {
      const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden'; };
      const ins = [...document.querySelectorAll('input, select, textarea')].filter((e) => vis(e) && !['hidden', 'search', 'submit', 'button'].includes(e.type));
      const hasEmail = ins.some((e) => e.type === 'email' || /mail/i.test(e.name + e.id + (e.placeholder || '')));
      return hasEmail ? ins.length : 0;
    }).catch(() => 0);
    if (n && (!best || n > best.n)) best = { f, n };
  }
  return best && best.f;
}

// Tick a checkbox/radio robustly (custom-styled inputs often ignore a forced check).
async function tick(frame, idx) {
  const loc = frame.locator(`[data-cbot="${idx}"]`);
  await loc.check({ force: true, timeout: 2500 }).catch(() => {});
  if (await loc.isChecked().catch(() => false)) return true;
  await frame.evaluate((i) => { const e = document.querySelector(`[data-cbot="${i}"]`); const l = e.labels && e.labels[0]; (l || e).click(); }, idx).catch(() => {});
  if (await loc.isChecked().catch(() => false)) return true;
  await frame.evaluate((i) => { const e = document.querySelector(`[data-cbot="${i}"]`); e.checked = true; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, idx).catch(() => {});
  return loc.isChecked().catch(() => false);
}

async function fillForm(frame, cfg) {
  // hidden selects behind custom widgets (select2, chosen…): set Switzerland / Monsieur directly
  await frame.evaluate(() => {
    for (const sel of document.querySelectorAll('select')) {
      const b = sel.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) continue;
      if (sel.value && !/^(0|-1|)$/.test(sel.value)) continue;
      const o = [...sel.options].find((x) => /^(suisse|schweiz|switzerland|svizzera)\b|^ch$/i.test(x.text.trim()))
        || [...sel.options].find((x) => /^(herr|monsieur|m\.?|mr\.?)$/i.test(x.text.trim()));
      if (!o) continue;
      sel.value = o.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      if (window.jQuery) window.jQuery(sel).trigger('change');
    }
  }).catch(() => {});
  // visible custom dropdowns (select2/chosen) for the country: click, type, Enter
  const widgets = frame.locator('.select2-choice, .select2-selection, .chosen-single');
  const nw = await widgets.count().catch(() => 0);
  for (let k = 0; k < nw; k++) {
    const w = widgets.nth(k);
    if (!(await w.isVisible().catch(() => false))) continue;
    const around = await w.evaluate((e) => (e.closest('.form-group, .field, div') || e).innerText).catch(() => '');
    if (!/pays|land|country|nation|merci de sélectionner|bitte wählen/i.test(around)) continue;
    await w.click({ timeout: 3000 }).catch(() => {});
    await frame.page().keyboard.type(/pays|merci/i.test(around) ? 'Suisse' : 'Schweiz', { delay: 60 });
    await frame.page().waitForTimeout(1200);
    await frame.page().keyboard.press('Enter');
    await frame.page().waitForTimeout(600);
  }
  // describe every visible field
  const fields = await frame.evaluate(() => {
    const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const labelOf = (e) => {
      let t = '';
      if (e.labels && e.labels.length) t = [...e.labels].map((l) => l.innerText).join(' ');
      if (!t && e.getAttribute('aria-label')) t = e.getAttribute('aria-label');
      if (!t && e.getAttribute('aria-labelledby')) t = (document.getElementById(e.getAttribute('aria-labelledby')) || {}).innerText || '';
      if (!t) { const p = e.closest('label, .form-group, .field, .form-field, div'); if (p) t = p.innerText.slice(0, 200); }
      return t.replace(/\s+/g, ' ').trim();
    };
    const all = [...document.querySelectorAll('input, select, textarea')];
    return all.map((e, i) => {
      e.setAttribute('data-cbot', String(i));
      const opts = e.tagName === 'SELECT' ? [...e.options].map((o) => o.text.trim()) : null;
      return { i, tag: e.tagName.toLowerCase(), type: (e.type || '').toLowerCase(), name: e.name || '', id: e.id || '', ph: e.placeholder || '',
        label: labelOf(e).slice(0, 220), prefixed: !!e.closest('.iti, .vti, .vue-tel-input, .react-tel-input, [class*="tel-input"], [class*="phone-input"], [class*="PhoneInput"]') || /^\+\d/.test(e.value || ''), required: e.required || e.getAttribute('aria-required') === 'true', vis: vis(e) || (['checkbox', 'radio'].includes(e.type) && vis(e.parentElement || e)), opts, value: e.value };
    }).filter((x) => !/^s2id_autogen|select2/.test(x.id) && x.vis && !['hidden', 'search', 'submit', 'button', 'image', 'reset', 'file'].includes(x.type));
  });
  const descOf = (x) => `${x.label} ${x.name} ${x.id} ${x.ph}`;
  const ctxInfo = {
    hasHouseNo: fields.some((x) => /hausnummer|haus-?nr|house.?(no|number)|numéro de rue|\bnr\.?\*?$/i.test(x.label) || /house|hausn|street_?number|housenumber/i.test(x.name + x.id)),
    hasFirst: fields.some((x) => /vorname|prénom|prenom|first.?name|fname/i.test(descOf(x))),
    hasLast: fields.some((x) => /nachname|nom de famille|last.?name|lname|surname|familienname/i.test(descOf(x))),
  };
  const report = { filled: [], unknown: [], checked: [], radios: [] };
  const radioGroups = {};
  for (const x of fields) {
    const loc = frame.locator(`[data-cbot="${x.i}"]`);
    const desc = descOf(x);
    if (x.type === 'checkbox') {
      const lbl = x.label.toLowerCase();
      if (NEWSLETTER.test(lbl) && !x.required && !(TERMS.test(lbl) && !/newsletter|infolettre/.test(lbl))) continue;
      if (TERMS.test(lbl) || x.required || EXTRA_DRAW.test(lbl)) { await tick(frame, x.i); report.checked.push(x.label.slice(0, 60)); }
      continue;
    }
    if (x.type === 'radio') { (radioGroups[x.name || x.id] = radioGroups[x.name || x.id] || []).push(x); continue; }
    if (x.tag === 'select') {
      const o = x.opts || [];
      let pick = null;
      if (/anrede|civilit|titre|salutation|gender|geschlecht|title|anredeform/i.test(desc) || o.some((t) => /^(herr|monsieur|m\.|mr\.?|monsignore)$/i.test(t.trim()))) pick = o.find((t) => /^(herr|monsieur|m\.?|mr\.?|homme|männlich|monsignore|signore|sig\.)$/i.test(t.trim()));
      else if (/\bland\b|pays|country|nation/i.test(desc) || o.some((t) => /^(suisse|schweiz)/i.test(t.trim()))) pick = o.find((t) => /^(suisse|schweiz|switzerland|svizzera)\b|^ch$/i.test(t.trim()));
      else if (/kanton|canton/i.test(desc)) pick = o.find((t) => /^(vd|vaud|waadt)$/i.test(t));
      else if (cfg.selects && cfg.selects[x.name || x.id]) pick = cfg.selects[x.name || x.id];
      if (pick) { await loc.selectOption({ label: pick }).catch(() => {}); report.filled.push(`${x.name || x.label.slice(0, 20)}=${pick}`); }
      else if (x.required || /\*/.test(x.label) || /merci de sélectionner|bitte wählen|veuillez (choisir|sélectionner)/i.test(o[0] || '')) report.unknown.push(`select ${desc.slice(0, 80)} [${o.slice(0, 6).join('/')}]`);
      continue;
    }
    const ans = (cfg.answers || []).find((a) => new RegExp(a.label, 'i').test(x.label));
    if (ans && ans.value !== undefined) { await loc.fill(String(ans.value)); report.filled.push(`answer:${x.label.slice(0, 30)}`); continue; }
    if (cfg.fields && cfg.fields[x.name || x.id] !== undefined) { await loc.fill(String(cfg.fields[x.name || x.id])); report.filled.push(x.name || x.id); continue; }
    if (x.value && x.value.length > 1 && !/^\+\d{1,3}$/.test(x.value.trim())) continue;
    let v = valueFor(desc, x.type, ctxInfo);
    if (v === ME.tel && x.prefixed) v = ME.tel.replace(/^\+41\s*/, '');
    if (v !== null) { await loc.fill(v, { timeout: 4000 }).catch(async () => { await loc.pressSequentially(v).catch(() => {}); }); report.filled.push(`${(x.name || x.id || x.label).slice(0, 25)}`); }
    else if (x.required || /\*/.test(x.label) || x.tag === 'textarea') report.unknown.push(`${x.tag}[${x.type}] ${desc.slice(0, 100)}`);
  }
  for (const [g, items] of Object.entries(radioGroups)) {
    const labels = items.map((x) => x.label.replace(/\s+/g, ' ').trim());
    let idx = labels.findIndex((t) => /^(herr|monsieur|m\.?|mr\.?)$/i.test(t));
    if (idx < 0 && cfg.radio) idx = labels.findIndex((t) => new RegExp(cfg.radio, 'i').test(t));
    if (idx < 0 && labels.some((t) => /^(non|nein|no)$/i.test(t)) && items.some((x) => NEWSLETTER.test(x.label + x.name))) idx = labels.findIndex((t) => /^(non|nein|no)$/i.test(t));
    if (idx >= 0) { await tick(frame, items[idx].i); report.radios.push(`${g}=${labels[idx]}`); }
    else report.unknown.push(`radio ${g}: ${labels.join(' / ').slice(0, 150)}`);
  }
  return report;
}

async function findSubmit(frame) {
  // Prefer a submit control inside the form that holds the email field, else the matching control closest below it.
  const inForm = frame.locator('form:has(input[type=email]) button, form:has(input[type=email]) input[type=submit], form:has(input[name*=mail i]) button, form:has(input[name*=mail i]) input[type=submit]');
  const nf = await inForm.count().catch(() => 0);
  for (let i = 0; i < nf; i++) {
    const e = inForm.nth(i);
    const t = ((await e.innerText({ timeout: 300 }).catch(() => '')) || (await e.getAttribute('value').catch(() => '')) || '').trim();
    if (SUBMIT.test(t.replace(/[\s»!.›>↗→]+$/, '')) && await e.isVisible().catch(() => false)) return { e, t };
  }
  const emailBox = await frame.locator('input[type=email]:visible, input[name*=mail i]:visible').last().boundingBox().catch(() => null);
  const c = frame.locator('button, input[type=submit], a, [role=button], div.btn, span.btn');
  const n = Math.min(await c.count(), 300);
  let best = null;
  for (let i = 0; i < n; i++) {
    const e = c.nth(i);
    const t = ((await e.innerText({ timeout: 300 }).catch(() => '')) || (await e.getAttribute('value').catch(() => '')) || '').trim();
    if (!SUBMIT.test(t.replace(/[\s»!.›>↗→]+$/, '')) || !(await e.isVisible().catch(() => false))) continue;
    const b = await e.boundingBox().catch(() => null);
    const dist = emailBox && b ? (b.y >= emailBox.y - 5 ? b.y - emailBox.y : 100000 + (emailBox.y - b.y)) : i;
    if (!best || dist < best.dist) best = { e, t, dist };
  }
  return best;
}

async function runOne(browser, cfg) {
  const ctx = await browser.newContext({ locale: 'fr-CH', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
  let page = await ctx.newPage();
  const r = { name: cfg.name, url: cfg.url, day: DAY, at: new Date().toISOString() };
  const slug = cfg.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-');
  try {
    await page.goto(cfg.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(cfg.wait || 6000);
    await acceptCookies(page);
    const rules = await checkRules(ctx, page, cfg.name);
    if (rules.clause && !cfg.rulesOk) { r.status = 'rules-exclude-automation'; r.detail = rules.clause.slice(0, 300); return r; }
    for (const pre of cfg.pre || []) { // optional clicks before the door, e.g. "Jetzt öffnen"
      const f = cfg.frame ? page.frames().find((fr) => fr.url().includes(cfg.frame)) || page.mainFrame() : page.mainFrame();
      await f.getByText(pre, { exact: false }).first().click({ timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(3000);
    }
    const d = await clickDoor(page, cfg);
    if (d && d.popup) { page = d.popup; await page.waitForLoadState('domcontentloaded').catch(() => {}); await page.waitForTimeout(5000); await acceptCookies(page); r.door = 'popup'; } else r.door = d;
    for (const post of cfg.post || []) { // optional clicks after the door, e.g. "Jetzt mitmachen"
      for (const f of page.frames()) { if (await f.getByText(post, { exact: false }).first().click({ timeout: 3000 }).then(() => true).catch(() => false)) break; }
      await page.waitForTimeout(3000);
    }
    let frame = await findFormFrame(page);
    if (!frame && cfg.radio) { // quiz shown before the form: tick the answer first
      for (const f of page.frames()) {
        const lab = f.locator('label').filter({ hasText: new RegExp(cfg.radio, 'i') });
        if (await lab.count().catch(() => 0)) { await lab.first().click({ timeout: 3000 }).catch(() => {}); r.preAnswer = true; break; }
      }
    }
    const ADV = /^(participez dès maintenant|participez maintenant|heute öffnen|zum türchen von heute|jetzt loslegen|frage beantworten|rejoignez la fête de noël|commencer|participer|je participe|participer maintenant|jetzt teilnehmen|teilnehmen|mitmachen|jetzt mitmachen|start|starten|los geht'?s|los|weiter|continuer|zum formular|zur teilnahme|zum gewinnspiel|jouer|spielen|ouvrir|öffnen|türchen öffnen|ouvrir la fenêtre|jetzt öffnen|tenter ma chance|gewinnen|jetzt gewinnen|play|i'm in|ich bin dabei|zum wettbewerb|au concours|participer au concours|am gewinnspiel teilnehmen|zum gewinnspiel)!?$/i;
    for (let step = 0; !frame && step < 3; step++) {
      let clicked = false;
      for (const f of page.frames()) {
        const c = f.locator('button, a, [role=button], input[type=button], input[type=submit], div.btn, span.btn');
        const n = Math.min(await c.count().catch(() => 0), 150);
        for (let i = 0; i < n && !clicked; i++) {
          const e = c.nth(i);
          const t = ((await e.innerText({ timeout: 300 }).catch(() => '')) || (await e.getAttribute('value').catch(() => '')) || '').trim();
          if (ADV.test(t) && await e.isVisible().catch(() => false)) {
            const before = page.context().pages().length;
            clicked = await e.click({ timeout: 4000 }).then(() => true).catch(() => false);
            if (clicked) { r.steps = (r.steps || []).concat(t); await page.waitForTimeout(4500); const ps = page.context().pages(); if (ps.length > before) { page = ps[ps.length - 1]; await page.waitForTimeout(4000); await acceptCookies(page); } }
          }
        }
        if (clicked) break;
      }
      if (!clicked) break;
      frame = await findFormFrame(page);
    }
    if (!frame) { r.status = 'no-form'; r.detail = (await allText(page)).slice(0, 400); await page.screenshot({ path: `${SHOTS}/${slug}-noform.png` }).catch(() => {}); return r; }
    const txtBefore = await allText(page);
    if (ALREADY.test(txtBefore)) { r.status = 'already'; return r; }
    const rep = await fillForm(frame, cfg);
    r.filled = rep.filled; r.checked = rep.checked; r.radios = rep.radios;
    await page.screenshot({ path: `${SHOTS}/${slug}-filled.png`, fullPage: true }).catch(() => {});
    if (rep.unknown.length) { r.status = 'needs-answer'; r.detail = rep.unknown; r.text = txtBefore.slice(0, 600); return r; }
    if (await visibleCaptcha(page)) { r.status = 'captcha'; return r; }
    const sub = await findSubmit(frame);
    if (!sub) { r.status = 'no-submit'; r.detail = await frame.evaluate(() => [...document.querySelectorAll('button, input[type=submit], a, [role=button]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => (e.innerText || e.value || '').trim().slice(0, 40)).filter(Boolean).slice(-25)).catch(() => []); return r; }
    if (DRY) { r.status = 'dry-ok'; r.submit = sub.t; return r; }
    await sub.e.click({ timeout: 8000 }).catch(async () => { await sub.e.scrollIntoViewIfNeeded().catch(() => {}); await sub.e.click({ force: true, timeout: 5000 }).catch(async () => { await sub.e.evaluate((el) => el.click()); }); });
    await page.waitForTimeout(7000);
    if (await visibleCaptcha(page)) { r.status = 'captcha-after-submit'; await page.screenshot({ path: `${SHOTS}/${slug}-captcha.png` }).catch(() => {}); return r; }
    // post-submit "play" step (spin / scratch / reveal) that some platforms require to finish the entry
    const PLAY = /^(commencer|commecner|spin|drehen|jetzt drehen|tourner|jouer|play|start|starten|reveal|aufdecken|découvrir|rubbeln|gratter|öffnen|ouvrir)!?$/i;
    for (const f of page.frames()) {
      const c = f.locator('button, a, [role=button]');
      const n = Math.min(await c.count().catch(() => 0), 60);
      let done = false;
      for (let i = 0; i < n && !done; i++) {
        const e = c.nth(i);
        const tt = (await e.innerText({ timeout: 300 }).catch(() => '')).trim();
        if (PLAY.test(tt) && await e.isVisible().catch(() => false) && !(await f.locator('input[type=email]:visible').count().catch(() => 0))) {
          done = await e.click({ timeout: 4000 }).then(() => true).catch(() => false);
          if (done) { r.played = tt; await page.waitForTimeout(8000); }
        }
      }
      if (done) break;
    }
    const t = await allText(page);
    await page.screenshot({ path: `${SHOTS}/${slug}-after.png`, fullPage: true }).catch(() => {});
    const m = t.match(new RegExp('.{0,80}' + CONFIRM.source + '.{0,80}', 'i'));
    const a = t.match(ALREADY);
    const errs = await frame.evaluate(() => [...document.querySelectorAll('.error, .invalid-feedback, .has-error, [class*="error"], [aria-invalid="true"]')].filter((e) => e.getBoundingClientRect().height > 0 && (e.innerText || '').trim()).map((e) => e.innerText.trim().slice(0, 80)).slice(0, 4)).catch(() => []);
    if (m) { r.status = 'ok'; r.detail = m[0]; }
    else if (a) { r.status = 'already'; }
    else if (errs.length) { r.status = 'form-error'; r.detail = errs; }
    else if (!(await frame.locator('input[type=email]:visible, input[name*=mail i]:visible').count().catch(() => 1))) { r.status = 'ok'; r.detail = 'formulaire disparu après envoi: ' + t.slice(0, 200); }
    else { r.status = 'submitted-unconfirmed'; r.detail = t.slice(0, 300); }
  } catch (e) { r.status = 'error'; r.detail = String(e).split('\n')[0].slice(0, 200); await page.screenshot({ path: `${SHOTS}/${slug}-error.png` }).catch(() => {}); }
  finally { await ctx.close().catch(() => {}); }
  return r;
}

(async () => {
  let cfgs = JSON.parse(fs.readFileSync(cfgFile, 'utf8')).filter((c) => !c.disabled && (!c.days || c.days.includes(DAY)));
  // Answers of the day (quiz answers written each morning): answers-YYYY-MM-DD.json = { "<name>": { answers:[{label,value}], radio, fields, ... } }
  const ansFile = `${DIR}/answers-${DATE}.json`;
  if (fs.existsSync(ansFile)) { const A = JSON.parse(fs.readFileSync(ansFile, 'utf8')); cfgs = cfgs.map((c) => (A[c.name] ? { ...c, ...A[c.name] } : c)); }
  if (ONLY.length) cfgs = cfgs.filter((c) => ONLY.some((o) => c.name.toLowerCase().includes(o.toLowerCase())));
  if (!DRY) cfgs = cfgs.filter((c) => !(results[c.name] && ['ok', 'already'].includes(results[c.name].status)));
  console.log(`Jour ${DAY} (${DATE}) — ${cfgs.length} calendriers${DRY ? ' (DRY)' : ''}`);
  const browser = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY } });
  let idx = 0;
  async function worker() {
    while (idx < cfgs.length) {
      const cfg = cfgs[idx++];
      const r = await Promise.race([runOne(browser, cfg), new Promise((res) => setTimeout(() => res({ name: cfg.name, status: 'timeout' }), 150000))]);
      if (!DRY) results[cfg.name] = r; else results[`DRY:${cfg.name}`] = r;
      fs.writeFileSync(RESULTS, JSON.stringify(results, null, 1));
      log(cfg.name, r.status, r.door ? `door=${typeof r.door === 'string' ? r.door : 'popup'}` : '', JSON.stringify(r.detail || '').slice(0, 220));
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  await browser.close();
})();
