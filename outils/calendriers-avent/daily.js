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

const COOKIE = /^(tout accepter|accepter tout|accepter|accepter et fermer|j'accepte|accept all|accept|alle akzeptieren|alle cookies akzeptieren|akzeptieren|einverstanden|zustimmen|allow all|alle zulassen|tout autoriser|accepter les cookies|ok|verstanden|ich stimme zu|alle cookies erlauben|alle erlauben|alle cookies zulassen|alle annehmen|accept all cookies|allow all cookies|accepter tous les cookies|tout accepter et continuer|j'accepte tout|ich akzeptiere|akzeptieren und schliessen|akzeptieren und schließen|zustimmen und weiter|accetta tutti|accetta|alle akzeptieren und schliessen|cookies akzeptieren|got it|ok, verstanden)$/i;
const RULES_LINK = /teilnahmebedingung|teilnahmebestimmung|conditions de participation|conditions du concours|règlement|reglement|wettbewerbsbedingung|spielregeln|gewinnspielbedingung|conditions générales de participation|bedingungen/i;
const AUTO_CLAUSE = /.{0,160}(automatisiert|automatische[nr]? (teilnahme|eintr)|automatisch(e|en)? generiert|participations? automatis|moyens? automatis|automatisch teilnehm|\\brobote?r?n?\\b|\\brobots?\\b(?!\\.txt)|\\bskripte?n?\\b|\\bscripts?\\b|\\bbots?\\b|gewinnspiel-?(service|club|agentur|eintragsdienst)|eintragsdienst|teilnahmedienst|services? de participation|maschinell|computergesteuert|massenhaft|logiciels? de participation|participation de masse).{0,160}/i;
// A clause only counts when it really speaks about taking part: a privacy page that mentions
// reCAPTCHA "gegen Bots", a "Robotik" menu entry or "Manuskripte" is not a ban on participating.
const CLAUSE_CTX = /teilnahm|teilnehm|particip|wettbewerb|gewinnspiel|verlosung|concours|eintr(a|ä)g/i;
const CLAUSE_NOT = /nicht von einem roboter|kein roboter|robots?\\.txt|recaptcha|manuskript|robotik/i;
const CONFIRM = /(merci pour (votre|ta) participation|merci de (votre|ta) participation|participation (a bien été|est) (enregistrée|prise en compte)|vielen dank für (deine|ihre|die) teilnahme|danke für (deine|ihre|die) teilnahme|teilnahme (war )?erfolgreich|erfolgreich teilgenommen|übermittlung war erfolgreich|thank you for (your )?participat|remercions de votre participation|participé avec succès|wir wünschen ihnen viel glück|leider hast du heute kein glück|vielen dank für die teilnahme|merci pour ta participation|wir danken (ihnen|dir) für (ihre|deine) teilnahme|deine teilnahme ist eingegangen|votre participation a été|herzlichen dank fürs mitmachen|danke fürs mitmachen|merci beaucoup pour ta participation|merci beaucoup pour votre participation|wir haben ihre teilnahme registriert|nehmen damit automatisch an der verlosung|ab jetzt entscheidet das glück|du nimmst an der verlosung teil|sie nehmen an der verlosung teil|tu participes|vous participez)/i;
const ALREADY = /(bereits.{0,30}teilgenommen|déjà.{0,25}particip|schon teilgenommen|déjà participé|already participated|nur einmal (pro tag )?teilnehmen|déjà joué|bereits mitgemacht)/i;
const SUBMIT = /^(senden|absenden|abschicken|teilnehmen|jetzt teilnehmen|mitmachen|jetzt mitmachen|participer|je participe|envoyer|valider|soumettre|submit|send|weiter zur teilnahme|gewinnen|jetzt gewinnen|tenter ma chance|teilnahme absenden|confirmer|bestätigen|participer maintenant|go|los|jetzt senden|sign up|anmelden zur verlosung|continuer|continuer vers le cadeau|weiter|weiter zum geschenk|zum geschenk|weiter zum gewinn|découvrir mon cadeau|jetzt öffnen|türchen öffnen|ouvrir|ouvrir la fenêtre|teilnahme senden|jetzt teilnahme sichern|participez|inscription|enregistrer|speichern|valider ma participation|ich möchte den tagespreis gewinnen|je participe au cadeau du jour|envoyer ma participation|partecipa|partecipa ora|invia|invia ora|jetzt dabei sein|absenden und türchen öffnen|commencer|confirmer ma participation|teilnahme bestätigen|einschicken|abschicken und teilnehmen|jetzt mitspielen|mitspielen|teilnahme abschicken|verschicken|eintragen|jetzt eintragen|absenden und gewinnen)$/i;
// Marketing consent detection. STRONG words always mean marketing (never ticked; a required one blocks the participation).
// WEAK words (being contacted / e-mails) are only marketing when the label is not about contacting the winner.
const NL_STRONG = /recevoir (des |de )?communications|communications? (commerciales?|marketing|publicitaires?|promotionnelles?)|werbliche (mitteilung|kommunikation)|newsletter|infolettre|bulletin|neuigkeit|erlebnistipp|nouveaut|novità|auf dem laufenden|tenir informé|tenir au courant|(?<!be)werb|publicit|pubblicit|marketing|angebot|\boffres?\b|offerte|promotion(?!s?-?(bedingung|regel))|promotionnel|promozion|news\b|actualités|e-mail-kommunikation|informations commerciales|comunicazioni commerciali|informazioni commerciali|\bsms\b|whatsapp/i;
// sharing data with third parties: a consent only when a sharing/receiving verb is there
// ("staff of partner firms are excluded from the draw" is not a consent)
const NL_SHARE = /(partenaires?|partner\w*|\btiers\b|\bdritte\w*|\bterzi\b)[^.;]{0,60}(weiterge|weiterzugeb|übermitt|ubermitt|bekanntgab|transmis|transmett|partag|communiqu|cedut|comunicat|erhalten|zusenden|kontaktier|werb|publicit|angebot|offre)|(weiterge|weiterzugeb|übermitt|transmis|transmett|partag|communiqu)[^.;]{0,60}(partenaires?|partner\w*|\btiers\b|\bdritte\w*|\bterzi\b)/i;
const NL_WEAK = /kontaktier|kontaktaufnahme|per e-?mail.{0,60}(informationen|informiert|informieren|zusenden|erhalten)|informé.{0,20}par e-?mail|information.{0,30}par e-?mail|recevoir.{0,50}(e-?mail|courriel|informations|actualit)|erhalten.{0,40}(e-?mail|informationen|news)|rappel|erinnerung|contatt/i;
const NL_WINNER = /gewinnfall|bei (einem )?gewinn|falls ich gewinne|wenn ich gewinne|gewinner|gewinnbenachrichtigung|im rahmen de[rs] (gewinnspiel|wettbewerb|verlosung)|zur durchführung de[rs] (gewinnspiel|wettbewerb|verlosung)|en cas de gain|si je gagne|gagnant|dans le cadre du (concours|tirage|jeu)|in caso di vincita|vincit/i;
// "data are NOT passed to third parties" is a reassurance, not a consent to share
const NL_NEG = /(nicht|niemals|keine?)\b[^.;]{0,40}\b(dritte|partner)\w*|\b(dritte|partner)\w*[^.;]{0,25}\b(nicht|niemals)\b|\bne\b[^.;]{0,40}\b(pas|jamais)\b[^.;]{0,40}\b(tiers|partenaires)\b|\baucun\w*\s[^.;]{0,25}\b(tiers|partenaires)\b|\bnon\b[^.;]{0,40}\bterzi\b/gi;
function isMarketing(label) { const s = String(label || '').replace(NL_NEG, ' '); if (NL_STRONG.test(s)) return true; if (NL_SHARE.test(s)) return true; return NL_WEAK.test(s) && !NL_WINNER.test(s); }
const NEWSLETTER = { test: isMarketing }; // kept for older call sites
// radio groups / fields that belong to the page furniture, never to the contest form
const DECOR = /menu|toggle|\bnav\b|navigation|suche|search|durchsuchen|recherche|\btab\b|filter|sortier|\bsort\b|sprache|langue|language|cookie|consent|newsletter-?footer/i;
const EXTRA_DRAW = /participer au tirage|participer également|an der verlosung teilnehmen|zusätzlich.{0,40}(verlosung|gewinnspiel)|teilnehmen am gewinnspiel/i;
const TERMS = /teilnahme|bedingung|bestimmung|conditions|règlement|reglement|datenschutz|confidentialit|privacy|agb|j'accepte|ich akzeptiere|einverstanden|cgu|terms|zur kenntnis|politique de protection|protection des données|volljährig|18 ans|majeur|älter als 18|mindestens 18|wohnsitz.{0,12}in der schweiz|in der schweiz wohnhaft|wohnhaft in der schweiz|domicilié en suisse|domicile en suisse|résid\w* en suisse|residenza in svizzera|domicilio in svizzera/i;

const log = (n, ...a) => console.log(`[${n}]`, ...a);

function valueFor(desc, type, ctxInfo) {
  const d = desc.toLowerCase();
  if (type === 'email' || /e-?mail|courriel/.test(d)) return /best[äa]tig|confirm|wiederhol|répét/.test(d) ? ME.email : ME.email;
  if (type === 'tel' || /\btel|phone|mobile|natel|handy|portable|téléphone/.test(d)) return ME.tel;
  if (type === 'date' || /geburt|naissance|birth|birthday|date de nais/.test(d)) return type === 'date' ? ME.naissance_iso : ME.naissance;
  if (/hausnummer|haus-?nr|house.?(no|number)|numéro de rue|street_?(nr|no|number)|streetnr|housenr|hausnr|^\s*(nr|no|n°|numéro)\.?\s*\*?\s/.test(d)) return ME.numero;
  if (/plz.{0,3}ort|npa.{0,5}(lieu|localit|ville)|zip.{0,5}city/.test(d)) return `${ME.npa} ${ME.localite}`;
  if (/strasse|straße|street|adresse|address|rue\b|domicile/.test(d) && !/e-?mail/.test(d)) return ctxInfo.hasHouseNo ? ME.rue : ME.adresse;
  if (/plz|npa|postal|zip|postleitzahl|code postal|\bnap\b|cap\b|codice postale/.test(d)) return ME.npa;
  if (/\bort\b|stadt|city|localité|localite|\blieu\b|ville|wohnort|gemeinde|località|localita|città|citta|comune/.test(d)) return ME.localite;
  if (/nachname|nom de famille|last.?name|lname|surname|familienname|\bnom\b(?! complet)|^nom|cognome/.test(d) && !/prénom|prenom|vorname/.test(d)) return ME.nom;
  if (/vorname|prénom|prenom|first.?name|fname|given|^\s*nome\b/.test(d)) return ME.prenom;
  if (/full.?name|nom complet|vor- und nachname|vorname und name|name und vorname|prénom et nom|nom et prénom|^name\b|\bname\*?$|^name-input/.test(d)) return ctxInfo.hasFirst && !ctxInfo.hasLast ? ME.nom : (ctxInfo.hasLast && !ctxInfo.hasFirst ? ME.prenom : `${ME.prenom} ${ME.nom}`);
  if (/\bland\b|pays|country/.test(d)) return 'Suisse';
  if (/kanton|canton/.test(d)) return 'VD';
  return null;
}

const CMP_SEL = ['#onetrust-accept-btn-handler', '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll', '#CybotCookiebotDialogBodyButtonAccept',
  '.cm-btn-accept-all', '.cc-allow', '.cc-btn.cc-allow', '#didomi-notice-agree-button', '.sp_choice_type_11', '.fc-cta-consent',
  '[data-testid="uc-accept-all-button"]', '[data-testid*="accept-all" i]', '[aria-label*="accepter tout" i]', '[aria-label*="alle akzeptieren" i]',
  '#axeptio_btn_acceptAll', '.orejime-Button--save', '#tarteaucitronPersonalize2', '.iubenda-cs-accept-btn'];

async function acceptCookies(page) {
  for (const f of page.frames()) {
    const b = f.locator('button, a, [role=button], input[type=button], input[type=submit]').filter({ hasText: COOKIE });
    const n = await b.count().catch(() => 0);
    for (let i = 0; i < n; i++) {
      if (await b.nth(i).isVisible().catch(() => false)) { await b.nth(i).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(1200); return true; }
    }
  }
  // Known consent platforms (OneTrust, Cookiebot, Usercentrics, Didomi, Sourcepoint...) whose button text
  // we may not match, in the page and in every frame.
  for (const f of page.frames()) {
    for (const sel of CMP_SEL) {
      const e = f.locator(sel).first();
      if (await e.isVisible({ timeout: 200 }).catch(() => false)) { await e.click({ timeout: 2500 }).catch(() => {}); await page.waitForTimeout(1200); return true; }
    }
  }
  // Buttons living inside a shadow root (Usercentrics and friends) are invisible to normal selectors.
  const shadowHit = await page.evaluate((words) => {
    const rx = new RegExp(words, 'i');
    const walk = (root, out) => {
      for (const el of root.querySelectorAll('*')) {
        if (el.shadowRoot) walk(el.shadowRoot, out);
        if (!/^(BUTTON|A)$/.test(el.tagName)) continue;
        const t = (el.innerText || el.textContent || '').trim();
        if (t && t.length < 60 && rx.test(t)) out.push(el);
      }
      return out;
    };
    const hits = walk(document, []);
    if (!hits.length) return false;
    hits[0].click();
    return true;
  }, 'alle akzeptieren|accept all|tout accepter|accepter|akzeptieren|einverstanden|zustimmen|j.accepte|accetta').catch(() => false);
  if (shadowHit) { await page.waitForTimeout(1200); return true; }
  // Last resort: a full-screen consent/language overlay that swallows every click is taken out of the way.
  // Only elements that really cover the viewport and look like a consent or country gate are touched.
  await page.evaluate(() => {
    const rx = /cookie|consent|cmp|gdpr|privacy|datenschutz|usercentrics|onetrust|didomi|axeptio|tarteaucitron|country-?(select|gate)|language-?(select|gate)|geo-?modal/i;
    for (const el of document.querySelectorAll('body *')) {
      const s = getComputedStyle(el);
      if (!['fixed', 'sticky'].includes(s.position) || s.display === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.width < innerWidth * 0.5 || r.height < innerHeight * 0.3) continue;
      const id = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`;
      if (!rx.test(id)) continue;
      el.remove();
    }
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }).catch(() => {});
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
      if (m && CLAUSE_CTX.test(m[0]) && !CLAUSE_NOT.test(m[0])) { res.clause = m[0].trim(); res.clauseUrl = h; break; }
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
      let ok = await c.click({ timeout: 4000 }).then(() => true).catch(() => false);
      if (!ok) ok = await c.click({ timeout: 2500, force: true }).then(() => 'force').catch(() => false);
      if (ok) {
        await page.waitForTimeout(5000);
        const pages = page.context().pages();
        if (pages.length > pagesBefore) return { popup: pages[pages.length - 1] };
        return ok === 'force' ? 'clicked:force' : 'clicked';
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
  // Scratcher image maps: the first 24 .map-item are the doors in day order; today's is the one not marked is-inactive
  for (const f of frames) {
    const items = f.locator('.map-item');
    if ((await items.count().catch(() => 0)) >= 24) {
      const it = items.nth(DAY - 1);
      const cls = (await it.getAttribute('class').catch(() => '')) || '';
      if (!/is-inactive/.test(cls)) {
        const pagesBefore = page.context().pages().length;
        if (await it.click({ timeout: 4000 }).then(() => true).catch(() => false)) {
          await page.waitForTimeout(5000);
          const pages = page.context().pages();
          if (pages.length > pagesBefore) return { popup: pages[pages.length - 1] };
          return 'clicked:map-item-index';
        }
      }
    }
  }
  // generic "today/active door" markers (Scratcher image maps, other platforms)
  const ACTIVE = ['.map-item:not(.is-inactive)', '[class*="door"][class*="today"]', '[class*="today"]:not(body):not(html)', '[class*="door"][class*="current"]', '[class*="door"][class*="active"]:not([class*="inactive"])', `[data-day="${DAY}"]`, `[data-door="${DAY}"]`, `[data-tag="${DAY}"]`, `[data-number="${DAY}"]`, `[aria-label*="${DAY}. Dez"]:not([aria-label*="1${DAY}. Dez"]):not([aria-label*="2${DAY}. Dez"])`, `[aria-label*="${DAY} déc"]:not([aria-label*="1${DAY} déc"]):not([aria-label*="2${DAY} déc"])`];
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
  const v2 = await clickDoorV2(page, cfg);
  if (v2) return v2;
  const grid = await clickDoorGrid(page, cfg);
  if (grid) return grid;
  return 'door-not-found';
}


// Last resort: a calendar is a grid of 24 sibling elements. Find the parent whose direct children
// carry the numbers 1..24 (the number may sit inside an image caption or a nested span, so we read
// the whole subtree text), then click the child that carries today's number — even if the number
// itself is not clickable.
async function clickDoorGrid(page, cfg) {
  const frames = cfg.frame ? page.frames().filter((f) => f.url().includes(cfg.frame)) : page.frames();
  for (const f of frames) {
    const found = await f.evaluate((DAY) => {
      document.querySelectorAll('[data-cbot-grid]').forEach((x) => x.removeAttribute('data-cbot-grid'));
      const numOf = (el) => {
        const t = (el.innerText || el.textContent || '').trim();
        const m = t.match(/^\s*(?:türchen|tag|jour|case|fenster|door|day|porte)?\s*0?([0-9]{1,2})\b/i);
        if (m) return parseInt(m[1], 10);
        for (const a of ['data-day', 'data-door', 'data-number', 'data-tag', 'data-advent-number']) {
          const v = el.getAttribute && el.getAttribute(a);
          if (v && /^0?[0-9]{1,2}$/.test(v.trim())) return parseInt(v, 10);
        }
        const img = el.querySelector && el.querySelector('img[alt]');
        if (img) { const m2 = img.alt.match(/0?([0-9]{1,2})/); if (m2) return parseInt(m2[1], 10); }
        return null;
      };
      let best = null;
      for (const parent of document.querySelectorAll('div, ul, ol, section, main, table, tbody, tr')) {
        const kids = [...parent.children];
        if (kids.length < 12 || kids.length > 40) continue;
        const nums = kids.map(numOf);
        const set = new Set(nums.filter((n) => n >= 1 && n <= 24));
        if (set.size < 12) continue;
        const idx = nums.findIndex((n) => n === DAY);
        if (idx < 0) continue;
        const el = kids[idx];
        const r = el.getBoundingClientRect();
        if (r.width < 15 || r.height < 15) continue;
        if (!best || set.size > best.size) best = { size: set.size, el };
      }
      if (!best) return false;
      const target = best.el.querySelector('a, button, [role=button]') || best.el;
      target.setAttribute('data-cbot-grid', '1');
      return true;
    }, DAY).catch(() => false);
    if (!found) continue;
    const loc = f.locator('[data-cbot-grid]').first();
    const pagesBefore = page.context().pages().length;
    let ok = await loc.click({ timeout: 4000 }).then(() => true).catch(() => false);
    if (!ok) ok = await loc.click({ timeout: 2500, force: true }).then(() => true).catch(() => false);
    if (!ok) ok = await loc.evaluate((el) => { el.click(); return true; }).then(() => true).catch(() => false);
    if (!ok) continue;
    await page.waitForTimeout(5000);
    const pages = page.context().pages();
    if (pages.length > pagesBefore) return { popup: pages[pages.length - 1] };
    return 'clicked:grid';
  }
  return null;
}

// Fallback door finder: classes, ids, data-* attributes, links or labels that carry today's number
// (e.g. class="calendar-door-5", data-day="5", data-date="2026-12-05", href=".../door/5", alt="Türchen 5").
async function clickDoorV2(page, cfg) {
  const frames = cfg.frame ? page.frames().filter((f) => f.url().includes(cfg.frame)) : page.frames();
  for (const f of frames) {
    const found = await f.evaluate((DAY) => {
      const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 8 && r.height > 8 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0; };
      const rxAttr = new RegExp(`(?:day|door|tag|tuer|türchen|turchen|jour|case|window|fenster|tile|kalender|calendar|advent|box|prize)[-_ ]?(?:nr|no|number)?[-_ ]?0?${DAY}(?![0-9])`, 'i');
      const rxData = new RegExp(`^0?${DAY}$`);
      const rxDate = new RegExp(`2026-12-0?${DAY}(?![0-9])|(?:^|[^0-9])0?${DAY}[.-]12[.-](?:20)?26`);
      const rxHref = new RegExp(`(?:door|day|tag|tuer|tuerchen|jour|case|fenster)[/=_-]?0?${DAY}(?![0-9])`, 'i');
      const rxLab = new RegExp(`^\\s*(?:tag|türchen|tuerchen|door|day|jour|case|fenster|fenêtre|porte)?\\s*0?${DAY}\\.?\\s*(?:dez\\w*|déc\\w*|dec\\w*)?\\s*$`, 'i');
      let best = null;
      for (const e of document.querySelectorAll('a, button, div, li, span, area, img, svg, g, [role=button], [onclick], article, figure')) {
        if (e.tagName !== 'AREA' && !vis(e)) continue;
        let score = 0; const why = [];
        const cls = typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '';
        if (rxAttr.test(cls) || rxAttr.test(e.id || '')) { score += 5; why.push('class/id'); }
        for (const a of e.attributes) {
          if (/^data-(day|door|tag|number|nr|date|tuer|turchen|day-number|door-number|daynumber)$/i.test(a.name) && (rxData.test(a.value.trim()) || rxDate.test(a.value))) { score += 6; why.push(a.name); }
          if (['href', 'data-url', 'data-href', 'data-link'].includes(a.name) && rxHref.test(a.value)) { score += 4; why.push('href'); }
          if (['alt', 'title', 'aria-label'].includes(a.name) && rxLab.test(a.value)) { score += 4; why.push(a.name); }
        }
        if (score && /inactive|disabled|locked|future|expired|gesperrt/i.test(cls)) score -= 3;
        if (score >= 4 && (!best || score > best.score)) best = { score, why: why.join('+'), e };
      }
      if (!best) return null;
      let t = best.e;
      for (let q = t, i = 0; q && i < 4; q = q.parentElement, i++) { if (q.matches && q.matches('a, button, area, [role=button], [onclick]')) { t = q; break; } }
      document.querySelectorAll('[data-cbot-door]').forEach((x) => x.removeAttribute('data-cbot-door'));
      t.setAttribute('data-cbot-door', '1');
      return `${best.why} <${t.tagName.toLowerCase()} ${(typeof t.className === 'string' ? t.className : '').slice(0, 50)}>`;
    }, DAY).catch(() => null);
    if (!found) continue;
    const loc = f.locator('[data-cbot-door]').first();
    const pagesBefore = page.context().pages().length;
    let ok = await loc.click({ timeout: 4000 }).then(() => true).catch(() => false);
    if (!ok) ok = await loc.click({ timeout: 3000, force: true }).then(() => true).catch(() => false);
    if (!ok) ok = await loc.evaluate((e) => { e.click(); return true; }).catch(() => false);
    if (ok) {
      await page.waitForTimeout(5000);
      const pages = page.context().pages();
      if (pages.length > pagesBefore) return { popup: pages[pages.length - 1] };
      return 'clicked:v2:' + found;
    }
  }
  return null;
}

// Scroll through the page so that lazily loaded calendars and iframes appear, then go back up.
async function autoScroll(page) {
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => window.scrollBy(0, 800)).catch(() => {});
    await page.mouse.wheel(0, 400).catch(() => {});
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  await page.waitForTimeout(500);
}

// Find the frame holding the participation form (most fillable visible fields incl. an email field).
async function findFormFrame(page, cfg) {
  let best = null;
  for (const f of page.frames()) {
    const n = await f.evaluate((emailOnly) => {
      const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden'; };
      const isNl = (e) => { for (let p = e; p && p.nodeType === 1 && p !== document.body; p = p.parentElement) { const s = `${p.id || ''} ${typeof p.className === 'string' ? p.className : ''} ${p.getAttribute('action') || ''} ${p.getAttribute('data-alturos') || ''}`; if (/newsletter|subscribe|abonnement|abonnier|infolettre|mailchimp|klaviyo|sendinblue|brevo|mc4wp|mc-embedded/i.test(s)) return true; if (p.tagName === 'FOOTER' && !p.closest('[role=dialog], dialog, .modal')) return true; } return false; };
      const deepAll = (sel) => { const out = []; const walk = (r) => { for (const el of r.querySelectorAll('*')) { if (el.matches(sel)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(document); return out; };
      const ins = deepAll('input, select, textarea').filter((e) => vis(e) && !['hidden', 'search', 'submit', 'button'].includes(e.type) && !isNl(e));
      const hasEmail = ins.some((e) => e.type === 'email' || /mail/i.test(e.name + e.id + (e.placeholder || '')));
      if (!hasEmail) return 0;
      if (!emailOnly && ins.length < 2) return 0; // an e-mail field alone is almost always a newsletter sign-up
      return ins.length;
    }, !!(cfg && cfg.emailOnly)).catch(() => 0);
    if (n && (!best || n > best.n)) best = { f, n };
  }
  if (best) return best.f;
  // Last resort: a form with nothing but an e-mail field. We normally refuse it, because that is what a
  // newsletter box looks like. We accept it only when the frame itself says it is a prize draw AND carries
  // a taking-part button, and when the field is not inside a newsletter container (isNl already checks that).
  for (const f of page.frames()) {
    const ok = await f.evaluate(() => {
      const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden'; };
      const isNl = (e) => { for (let p = e; p && p.nodeType === 1 && p !== document.body; p = p.parentElement) { const s = `${p.id || ''} ${typeof p.className === 'string' ? p.className : ''} ${p.getAttribute('action') || ''}`; if (/newsletter|subscribe|abonnement|abonnier|infolettre|mailchimp|klaviyo|sendinblue|brevo|mc4wp|mc-embedded/i.test(s)) return true; if (p.tagName === 'FOOTER' && !p.closest('[role=dialog], dialog, .modal')) return true; } return false; };
      const deepAll = (sel) => { const out = []; const walk = (r) => { for (const el of r.querySelectorAll('*')) { if (el.matches(sel)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(document); return out; };
      const mails = deepAll('input').filter((e) => vis(e) && (e.type === 'email' || /mail/i.test(e.name + e.id + (e.placeholder || ''))) && !isNl(e));
      if (mails.length !== 1) return false;
      const txt = (document.body.innerText || '').slice(0, 6000);
      const draw = /gewinnspiel|wettbewerb|verlosung|adventskalender|teilnahmebedingung|concours|calendrier de l.avent|tirage au sort|jeu-concours/i.test(txt);
      const nl = /newsletter anmeld|zum newsletter|s.inscrire (à|a) la newsletter|infolettre/i.test(txt);
      const btn = deepAll('button, input[type=submit], [role=button]').filter(vis).some((e) => /teilnehm|mitmach|mitspiel|particip|jouer|gewinnen|absenden|einsenden|envoyer|senden/i.test((e.innerText || e.value || '')));
      return draw && btn && !nl;
    }).catch(() => false);
    if (ok) return f;
  }
  return null;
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
    const isNl = (e) => { for (let p = e; p && p.nodeType === 1 && p !== document.body; p = p.parentElement) { const s = `${p.id || ''} ${typeof p.className === 'string' ? p.className : ''} ${p.getAttribute('action') || ''} ${p.getAttribute('data-alturos') || ''}`; if (/newsletter|subscribe|abonnement|abonnier|infolettre|mailchimp|klaviyo|sendinblue|brevo|mc4wp|mc-embedded/i.test(s)) return true; if (p.tagName === 'FOOTER' && !p.closest('[role=dialog], dialog, .modal')) return true; } return false; };
    const deepAll = (sel) => { const out = []; const walk = (r) => { for (const el of r.querySelectorAll('*')) { if (el.matches(sel)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(document); return out; };
    const all = deepAll('input, select, textarea');
    return all.map((e, i) => {
      e.setAttribute('data-cbot', String(i));
      const opts = e.tagName === 'SELECT' ? [...e.options].map((o) => o.text.trim()) : null;
      return { i, tag: e.tagName.toLowerCase(), type: (e.type || '').toLowerCase(), name: e.name || '', id: e.id || '', ph: e.placeholder || '',
        label: labelOf(e).slice(0, 220), prefixed: !!e.closest('.iti, .vti, .vue-tel-input, .react-tel-input, [class*="tel-input"], [class*="phone-input"], [class*="PhoneInput"]') || /^\+\d/.test(e.value || ''), required: e.required || e.getAttribute('aria-required') === 'true', nl: isNl(e), vis: vis(e) || (['checkbox', 'radio'].includes(e.type) && vis(e.parentElement || e)), opts, value: e.value };
    }).filter((x) => !x.nl && !/^s2id_autogen|select2/.test(x.id) && x.vis && !['hidden', 'search', 'submit', 'button', 'image', 'reset', 'file'].includes(x.type));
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
      if (NEWSLETTER.test(lbl)) { if (x.required) report.consentBlock = x.label.slice(0, 160); continue; } // never consent to marketing; a required marketing box blocks the participation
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
      if (!pick && (x.required || /\*/.test(x.label)) && o.length >= 2) {
        // Generic fallback for a required select we have no rule for: a door/day select takes today's
        // number, anything else takes the first real option (the first entry is usually "please choose").
        const real = o.filter((t) => t && t.trim() && !/^(bitte|merci|veuillez|please|choisir|wählen|select|-+|\.\.\.)/i.test(t.trim()));
        if (/t(ü|ue)r|t(ü|ue)rchen|fenster|jour|porte|case|door|\btag\b/i.test(desc)) pick = real.find((t) => new RegExp(`^0?${DAY}$`).test(t.trim()));
        if (!pick) pick = real[0];
      }
      if (pick) { await loc.selectOption({ label: pick }).catch(() => {}); report.filled.push(`${x.name || x.label.slice(0, 20)}=${pick}`); }
      else if (x.required || /\*/.test(x.label) || /merci de sélectionner|bitte wählen|veuillez (choisir|sélectionner)/i.test(o[0] || '')) report.unknown.push(`select ${desc.slice(0, 80)} [${o.slice(0, 6).join('/')}]`);
      continue;
    }
    const ans = (cfg.answers || []).find((a) => new RegExp(a.label, 'i').test(x.label) || new RegExp(a.label, 'i').test(desc)); // the question is sometimes only in the placeholder or the name
    if (ans && ans.value !== undefined) { await loc.fill(String(ans.value)); report.filled.push(`answer:${x.label.slice(0, 30)}`); continue; }
    if (cfg.fields && cfg.fields[x.name || x.id] !== undefined) { await loc.fill(String(cfg.fields[x.name || x.id])); report.filled.push(x.name || x.id); continue; }
    if (x.value && x.value.length > 1 && !/^\+\d{1,3}$/.test(x.value.trim())) continue;
    let v = valueFor(desc, x.type, ctxInfo);
    if (v === ME.tel && x.prefixed) v = ME.tel.replace(/^\+41\s*/, '');
    if (v !== null) { await loc.fill(v, { timeout: 4000 }).catch(async () => { await loc.pressSequentially(v).catch(() => {}); }); report.filled.push(`${(x.name || x.id || x.label).slice(0, 25)}`); }
    else if (DECOR.test(desc)) continue; // site search box and the like
    else if (x.required || /\*/.test(x.label)) report.unknown.push(`${x.tag}[${x.type}] ${desc.slice(0, 100)}`);
    // an optional free-text box ("your message") is left empty, it does not block the participation
  }
  for (const [g, items] of Object.entries(radioGroups)) {
    if (DECOR.test(g) || items.every((x) => DECOR.test(x.label))) continue; // menu, tabs, filters: not a question
    const labels = items.map((x) => x.label.replace(/\s+/g, ' ').trim());
    let idx = labels.findIndex((t) => /^(herr|monsieur|m\.?|mr\.?)$/i.test(t));
    if (idx < 0 && cfg.radios) { // one answer per radio group: { "regex du groupe": "regex de la réponse" }
      for (const [gk, gv] of Object.entries(cfg.radios)) {
        if (!new RegExp(gk, 'i').test(g)) continue;
        const j = labels.findIndex((t) => new RegExp(gv, 'i').test(t));
        if (j >= 0) { idx = j; break; }
      }
    }
    if (idx < 0 && cfg.radio) for (const rx of [].concat(cfg.radio)) { idx = labels.findIndex((t) => new RegExp(rx, 'i').test(t)); if (idx >= 0) break; }
    if (idx < 0 && labels.some((t) => /^(non|nein|no)$/i.test(t)) && items.some((x) => NEWSLETTER.test(x.label + x.name))) idx = labels.findIndex((t) => /^(non|nein|no)$/i.test(t));
    if (idx < 0 && labels.length === 2) {
      // A plain two-way question we have no rule for. Age, residence and terms are answered yes, because
      // they are conditions of entry; anything else is answered with the refusal, which can never
      // subscribe Marcio to anything.
      const all = labels.join(' ') + ' ' + g + ' ' + items.map((x) => x.label).join(' ');
      const NEG = /^(nein|non|no|lieber nicht|nein,? danke|non,? merci|kein interesse|pas merci|nicht|plutôt pas)$/i;
      const POS = /^(ja|oui|yes|ja,? gerne|ja,? bitte|einverstanden|j.accepte)$/i;
      if (/volljährig|18 ans|majeur|älter als 18|mindestens 18|wohnhaft|domicil|résid|schweiz|suisse|teilnahmebedingung|conditions|einverstanden/i.test(all)) {
        idx = labels.findIndex((t) => POS.test(t.trim()));
      } else {
        idx = labels.findIndex((t) => NEG.test(t.trim()));
      }
    }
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
    if (SUBMIT.test(t.replace(/[\s»!.›>↗→]+$/, '')) && await e.isVisible().catch(() => false) && !(await e.evaluate((el) => { const isNl = (e) => { for (let p = e; p && p.nodeType === 1 && p !== document.body; p = p.parentElement) { const s = `${p.id || ''} ${typeof p.className === 'string' ? p.className : ''} ${p.getAttribute('action') || ''} ${p.getAttribute('data-alturos') || ''}`; if (/newsletter|subscribe|abonnement|abonnier|infolettre|mailchimp|klaviyo|sendinblue|brevo|mc4wp|mc-embedded/i.test(s)) return true; if (p.tagName === 'FOOTER' && !p.closest('[role=dialog], dialog, .modal')) return true; } return false; }; return isNl(el); }).catch(() => false))) return { e, t };
  }
  const emailBox = await frame.locator('input[type=email]:visible, input[name*=mail i]:visible').last().boundingBox().catch(() => null);
  const c = frame.locator('button, input[type=submit], a, [role=button], div.btn, span.btn');
  const n = Math.min(await c.count(), 300);
  let best = null;
  for (let i = 0; i < n; i++) {
    const e = c.nth(i);
    const t = ((await e.innerText({ timeout: 300 }).catch(() => '')) || (await e.getAttribute('value').catch(() => '')) || '').trim();
    if (!SUBMIT.test(t.replace(/[\s»!.›>↗→]+$/, '')) || !(await e.isVisible().catch(() => false))) continue;
    if (await e.evaluate((el) => { const isNl = (e) => { for (let p = e; p && p.nodeType === 1 && p !== document.body; p = p.parentElement) { const s = `${p.id || ''} ${typeof p.className === 'string' ? p.className : ''} ${p.getAttribute('action') || ''} ${p.getAttribute('data-alturos') || ''}`; if (/newsletter|subscribe|abonnement|abonnier|infolettre|mailchimp|klaviyo|sendinblue|brevo|mc4wp|mc-embedded/i.test(s)) return true; if (p.tagName === 'FOOTER' && !p.closest('[role=dialog], dialog, .modal')) return true; } return false; }; return isNl(el); }).catch(() => false)) continue;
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
    await autoScroll(page);
    const d = await clickDoor(page, cfg);
    if (d && d.popup) { page = d.popup; await page.waitForLoadState('domcontentloaded').catch(() => {}); await page.waitForTimeout(5000); await acceptCookies(page); r.door = 'popup'; } else r.door = d;
    for (const post of cfg.post || []) { // optional clicks after the door, e.g. "Jetzt mitmachen"
      for (const f of page.frames()) { if (await f.getByText(post, { exact: false }).first().click({ timeout: 3000 }).then(() => true).catch(() => false)) break; }
      await page.waitForTimeout(3000);
    }
    let frame = await findFormFrame(page, cfg);
    // a modal form often loads a few seconds after the door opens: look again before giving up
    for (let w = 0; !frame && w < 4; w++) {
      await page.waitForTimeout(2500);
      // the opened door often shows the prize and the form further down, and a lazy form only
      // builds itself once it is on screen: scroll a little each time before looking again
      await page.evaluate(() => window.scrollBy(0, 700)).catch(() => {});
      await page.mouse.wheel(0, 500).catch(() => {});
      await page.waitForTimeout(1200);
      frame = await findFormFrame(page, cfg);
    }
    // the door sometimes reports a click that did nothing (the number is a text node under an image):
    // try every element that shows today's number, force-clicking its clickable ancestor, until a form shows up
    // some calendars (countdowns, calendars whose doors are not numbered by date) mark the door of the
    // day with a class instead: if the numbered door says "opens in N days", take the one marked open
    if (!frame) {
      for (const f of page.frames()) {
        if (frame) break;
        const marked = f.locator('[class*=openable]:not([class*=inactive]), [class*=is-open]:not([class*=inactive]), [class*=is-active], [class*=today], [class*=current-day], [data-open=true]');
        const m = Math.min(await marked.count().catch(() => 0), 4);
        for (let i = 0; i < m && !frame; i++) {
          const e = marked.nth(i);
          if (!(await e.isVisible().catch(() => false))) continue;
          await e.click({ timeout: 3000, force: true }).catch(() => {});
          await page.waitForTimeout(3500);
          frame = await findFormFrame(page, cfg);
          if (frame) r.door = `${r.door}+marked${i}`;
        }
      }
    }
    if (!frame) {
      for (const f of page.frames()) {
        if (frame) break;
        const cands = f.getByText(new RegExp(`^\\s*0?${DAY}\\s*$`));
        const n = Math.min(await cands.count().catch(() => 0), 6);
        for (let i = 0; i < n && !frame; i++) {
          const e = cands.nth(i);
          if (!(await e.isVisible().catch(() => false))) continue;
          const ok = await e.click({ timeout: 3000, force: true }).then(() => true).catch(() => false);
          if (!ok) await e.evaluate((el) => { const c = el.closest('a, button, [role=button], li, div'); (c || el).click(); }).catch(() => {});
          await page.waitForTimeout(3500);
          frame = await findFormFrame(page, cfg);
          if (frame) r.door = `${r.door}+force${i}`;
        }
      }
    }
    if (!frame && cfg.radio) { // quiz shown before the form: tick the answer first
      for (const f of page.frames()) {
        const lab = f.locator('label').filter({ hasText: new RegExp(cfg.radio, 'i') });
        if (await lab.count().catch(() => 0)) { await lab.first().click({ timeout: 3000 }).catch(() => {}); r.preAnswer = true; break; }
      }
    }
    const ADV = /^(participez dès maintenant|participez maintenant|heute öffnen|zum türchen von heute|jetzt loslegen|frage beantworten|rejoignez la fête de noël|commencer|participer|je participe|participer maintenant|jetzt teilnehmen|teilnehmen|mitmachen|jetzt mitmachen|start|starten|los geht'?s|los|weiter|continuer|zum formular|zur teilnahme|zum gewinnspiel|jouer|spielen|ouvrir|öffnen|türchen öffnen|ouvrir la fenêtre|jetzt öffnen|tenter ma chance|gewinnen|jetzt gewinnen|play|i'm in|ich bin dabei|zum wettbewerb|au concours|participer au concours|am gewinnspiel teilnehmen|zum gewinnspiel)!?$/i;
    // looser second pass: a short button that merely mentions taking part ("Jetzt teilnehmen und gewinnen", "Zum Wettbewerb →")
    const ADV2 = /teilnehm|mitmach|mitspiel|particip|concours|gewinnspiel|wettbewerb|verlosung|zum formular|jetzt gewinnen|gewinnchance/i;
    const ADV_NO = /bedingung|règlement|reglement|datenschutz|conditions|\bagb\b|impressum|gewinner|résultat|archiv|newsletter|abonn/i;
    for (let step = 0; !frame && step < 3; step++) {
      let clicked = false;
      for (const f of page.frames()) {
        const c = f.locator('button, a, [role=button], input[type=button], input[type=submit], div.btn, span.btn');
        const n = Math.min(await c.count().catch(() => 0), 150);
        for (let i = 0; i < n && !clicked; i++) {
          const e = c.nth(i);
          const t = ((await e.innerText({ timeout: 300 }).catch(() => '')) || (await e.getAttribute('value').catch(() => '')) || '').trim();
          const good = ADV.test(t) || (t.length > 2 && t.length <= 45 && ADV2.test(t) && !ADV_NO.test(t));
          if (good && await e.isVisible().catch(() => false)) {
            const before = page.context().pages().length;
            clicked = await e.click({ timeout: 4000 }).then(() => true).catch(() => false);
            if (clicked) { r.steps = (r.steps || []).concat(t); await page.waitForTimeout(4500); const ps = page.context().pages(); if (ps.length > before) { page = ps[ps.length - 1]; await page.waitForTimeout(4000); await acceptCookies(page); } }
          }
        }
        if (clicked) break;
      }
      if (!clicked) break;
      frame = await findFormFrame(page, cfg);
    }
    if (!frame) {
      r.status = 'no-form'; r.detail = (await allText(page)).slice(0, 400);
      // Diagnosis for the next day: what WAS on the page. Buttons, iframes and input count tell us
      // whether a form exists at all, whether it sits in a widget, or whether this is not a contest.
      r.diag = await page.evaluate(() => {
        const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2; };
        const deep = (sel) => { const out = []; const walk = (r) => { for (const el of r.querySelectorAll('*')) { if (el.matches(sel)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(document); return out; };
        return {
          btns: [...new Set(deep('button, a, [role=button], input[type=submit]').filter(vis)
            .map((e) => ((e.innerText || e.value || '').trim().replace(/\s+/g, ' '))).filter((t) => t && t.length < 40))].slice(0, 25),
          iframes: deep('iframe').filter(vis).map((f) => (f.src || '').slice(0, 90)).slice(0, 8),
          // Count only fields that could belong to an entry form: the site search box and a newsletter
          // block must not make a page look like it holds a contest form (that reading cost us a whole
          // wave on 6 December).
          inputs: deep('input, select, textarea').filter(vis).filter((e) => {
            if (['hidden', 'search', 'submit', 'button', 'image', 'reset', 'file'].includes(e.type)) return false;
            if (/search|suche|recherche|\bq\b/i.test(e.name + e.id + (e.placeholder || ''))) return false;
            for (let p = e; p && p.nodeType === 1 && p !== document.body; p = p.parentElement) {
              const c = `${p.id || ''} ${typeof p.className === 'string' ? p.className : ''}`;
              if (/newsletter|subscribe|abonnement|abonnier|infolettre|mailchimp|klaviyo|brevo|search|suche/i.test(c)) return false;
              if (p.tagName === 'FOOTER') return false;
            }
            return true;
          }).length,
        };
      }).catch(() => null);
      await page.screenshot({ path: `${SHOTS}/${slug}-noform.png` }).catch(() => {});
      return r;
    }
    const txtBefore = await allText(page);
    if (ALREADY.test(txtBefore)) { r.status = 'already'; return r; }
    const rep = await fillForm(frame, cfg);
    r.filled = rep.filled; r.checked = rep.checked; r.radios = rep.radios;
    if (rep.consentBlock) { r.status = 'consent-required'; r.detail = rep.consentBlock; return r; } // participation needs a marketing consent: skipped
    await page.screenshot({ path: `${SHOTS}/${slug}-filled.png`, fullPage: true }).catch(() => {});
    if (cfg.skipUnknown) rep.unknown = rep.unknown.filter((u) => !cfg.skipUnknown.some((rx) => new RegExp(rx, 'i').test(u)));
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
  const SRC = (args.find((a) => a.startsWith('--src=')) || '').slice(6);
  if (SRC) cfgs = cfgs.filter((c) => (c.src || '') === SRC);
  // Never take part twice in the same calendar on the same day: skip anything already tried for real today.
  // `--retry=nom1,nom2` forces a new attempt (only for sites where nothing was sent, e.g. a form that never loaded).
  const RETRY = (args.find((a) => a.startsWith('--retry=')) || '').slice(8).split(',').map((s) => s.trim()).filter(Boolean);
  const RETRY_ALL = args.includes('--retry-all');
  if (!DRY) cfgs = cfgs.filter((c) => RETRY_ALL || !results[c.name] || RETRY.some((n) => c.name.toLowerCase().includes(n.toLowerCase())));
  console.log(`Jour ${DAY} (${DATE}) — ${cfgs.length} calendriers${DRY ? ' (DRY)' : ''}`);
  const browser = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY } });
  let idx = 0;
  async function worker() {
    while (idx < cfgs.length) {
      const cfg = cfgs[idx++];
      if (!DRY) { try { const cur = JSON.parse(fs.readFileSync(RESULTS, 'utf8')); if (cur[cfg.name] && ['ok', 'already'].includes(cur[cfg.name].status)) continue; } catch (e) { /* no file yet */ } }
      const r = await Promise.race([runOne(browser, cfg), new Promise((res) => setTimeout(() => res({ name: cfg.name, status: 'timeout' }), 150000))]);
      const key = DRY ? `DRY:${cfg.name}` : cfg.name;
      results[key] = r;
      // Merge into the file as it is now, so that two runs at the same time never erase each other's results.
      let cur = {}; try { cur = JSON.parse(fs.readFileSync(RESULTS, 'utf8')); } catch (e) { cur = {}; }
      cur[key] = r; fs.writeFileSync(RESULTS + '.tmp', JSON.stringify(cur, null, 1)); fs.renameSync(RESULTS + '.tmp', RESULTS);
      log(cfg.name, r.status, r.door ? `door=${typeof r.door === 'string' ? r.door : 'popup'}` : '', JSON.stringify(r.detail || '').slice(0, 220));
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  await browser.close();
})();
