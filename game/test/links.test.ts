declare const process: { exit(code: number): never };
// 2.1: tests of the play links, the codes in them, every text a player shares, and the small rules
// of the web version (free help once per board, when the app card may show). Run: tsx test/links.test.ts

import { makeCode, parseCode } from '../src/challenge';
import { makeLevel } from '../src/levels';
import { journeyLevel } from '../src/long';
import { LANGS, setLanguage } from '../src/i18n';
import { PLAY_URL, STORE_URL, appLink, codeFromUrl, playLink, rawCode, readCode, storeLink } from '../src/links';
import { answerText, dailyShareText, levelShareText, pictureShareText, rushShareText } from '../src/share';
import { STRINGS_LINKS } from '../src/strings-links';
import { CARD_GAP_MS, FreeHelp, SITE, cardDue, deviceOf } from '../src/web';

let failures = 0;
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) {
    failures++;
    console.log('FAIL ' + msg);
  }
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ---- links ------------------------------------------------------------------------------------
check(playLink() === PLAY_URL && PLAY_URL === 'https://marcio198555.github.io/play/', 'the game itself has a link without a code');
check(playLink('L37-3-83') === PLAY_URL + '?c=L37-3-83', 'a board link carries its code as it is');
for (const [kind, n, s, t] of [['level', 37, 3, 83], ['daily', 351, 2, 140], ['picture', 12, 3, 72], ['level', 9999, 1, 99999]] as const) {
  const f = codeFromUrl(playLink(makeCode(kind, n, s, t)));
  check(same(f, { kind, n, stars: s, secs: t }), `${kind} ${n}: the link gives back the board and the score`);
}
check(rawCode('https://marcio198555.github.io/play/') === null && rawCode('?debug') === null, 'no code: null');
check(rawCode('?c=') === '' && rawCode('?c=%3Cscript%3E') === '' && rawCode('?c=x') === '', 'something that cannot be a code: empty');
check(rawCode('?c=hello') === 'hello' && codeFromUrl('?c=hello') === null, 'a word is read but names no board');
check(rawCode('?utm_source=x&c=L5-3-20&fbclid=abc') === 'L5-3-20', 'other parameters around the code do not matter');
check(rawCode('?c=L5-3-20.') === 'L5-3-20' && rawCode('?c=L5-3-20)') === 'L5-3-20', 'punctuation glued behind the link is ignored');
check(rawCode('?abc=L5') === null, 'only the parameter c counts');
check((rawCode('?c=' + 'L'.repeat(60)) ?? '').length <= 24, 'a code is never longer than 24 characters');

// ---- what players paste ------------------------------------------------------------------------
const l37 = { kind: 'level', n: 37, stars: 3, secs: 83 };
for (const text of ['L37-3-83', 'l37-3-83', ' L37 - 3 - 83 ', 'Fletch L37-3-83', playLink('L37-3-83'), 'marcio198555.github.io/play/?c=L37-3-83',
  'fletch 🏹 level 37 🎯 Code: L37-3-83 https://play.google.com/store/apps/details?id=com.motagames.arrows'])
  check(same(readCode(text), l37), `read: ${text.slice(0, 50)}`);
check(same(readCode('D352'), { kind: 'daily', n: 351, stars: 0, secs: 0 }), 'a day code without a score');
check(same(readCode('p12-3-72'), { kind: 'picture', n: 12, stars: 3, secs: 72 }), 'a picture code');
check(readCode('hello') === null && readCode('') === null && readCode(PLAY_URL) === null, 'no code: nothing');
check(parseCode('L0') === null && parseCode('D0') === null && parseCode('P0') === null && parseCode('L10000') === null, 'numbers that name no board');

// ---- which board of a level a code means ----------------------------------------------------------
{
  const old = parseCode('L250-3-83')!;
  const grown = parseCode('L250-3-83-N')!;
  check(!old.grown && grown.grown === true && grown.n === 250 && grown.secs === 83, 'the mark is read, a code of the released game has none');
  check(makeCode('level', 250, 3, 83) === 'L250-3-83' && makeCode('level', 250, 3, 83, true) === 'L250-3-83-N', 'the mark is written only for a new board');
  check(makeCode('daily', 9, 3, 83, true) === 'D10-3-83', 'days have no mark');
  check(codeFromUrl(playLink('L250-3-83-N'))?.grown === true && readCode('Fletch L250-n!')?.grown === true, 'the mark travels in links and pasted texts');
  check(!readCode('L250-3-83 - nice one')?.grown && !readCode('L250 -now')?.grown, 'a word behind a code is not the mark');
  check(levelShareText({ n: 250, stars: 3, secs: 83 }, true, true).endsWith(playLink('L250-3-83-N')), 'a new board is shared with the mark');
  check(answerText('level', 250, 3, 70, true, true).endsWith(playLink('L250-3-70-N')), 'the answer keeps the mark');
  // The released board above 200 for an old code, the new one for a marked code (same rule as main.ts begin()).
  const board = (code: string) => {
    const f = parseCode(code)!;
    return JSON.stringify(journeyLevel(f.n, true, 1, f.grown ? 1 : Infinity).arrows);
  };
  check(board('L250') === JSON.stringify(makeLevel(250, true).arrows), 'an old friend link opens the released board also above 200');
  check(board('L250-N') === JSON.stringify(journeyLevel(250, true, 1, 1).arrows) && board('L250-N') !== board('L250'), 'a marked link opens the new board');
}

// ---- Google Play link --------------------------------------------------------------------------
{
  const u = new URL(storeLink('web', { lv: 7 }));
  check(u.origin + u.pathname + '?id=' + u.searchParams.get('id') === STORE_URL, 'the store link opens our page');
  check(u.searchParams.get('referrer') === 'utm_source=web&utm_medium=game&lv=7', 'its referrer says where from and the level');
  const lv = (n: number) => new URLSearchParams(new URL(appLink(n)).searchParams.get('referrer') ?? '').get('lv');
  check(lv(1) === null && lv(2) === '2' && lv(60) === '60' && lv(321) === '60', 'the level travels from 2, and never more than 60');
}

// ---- shared texts, in every language --------------------------------------------------------------
const urlAtEnd = (s: string, code: string) => s.endsWith(playLink(code)) && s.split('https://').length === 2;
for (const lang of Object.keys(LANGS)) {
  setLanguage(lang);
  const texts: [string, string, string][] = [
    ['level', levelShareText({ n: 37, stars: 3, secs: 83 }), 'L37-3-83'],
    ['picture', pictureShareText({ n: 12, stars: 2, secs: 72 }), 'P12-2-72'],
    ['daily', dailyShareText({ day: 351, stars: 2, hearts: 2, secs: 140, streak: 7 }), 'D352-2-140'],
    ['old daily', dailyShareText({ day: 351, stars: 2, streak: 0 }), 'D352-2'],
    ['blitz', rushShareText(42), ''],
    ['answer, won', answerText('level', 37, 3, 70, true), 'L37-3-70'],
    ['answer, not won', answerText('daily', 351, 2, 150, false), 'D352-2-150'],
    ['answer, picture', answerText('picture', 12, 3, 60, true), 'P12-3-60'],
  ];
  for (const [name, text, code] of texts) {
    check(urlAtEnd(text, code), `${lang} ${name}: one link, at the end, to the right board`);
    check(!/[{}]|undefined|NaN|links\.|social\./.test(text), `${lang} ${name}: nothing left to fill in: ${text}`);
    check(!text.includes('play.google.com') && !/🎯 (Code|Código|Codice)/.test(text), `${lang} ${name}: no store address, no code to type`);
    check(text.length <= 230 && text.split('\n').length <= 4, `${lang} ${name}: short (${text.length})`);
    if (code) check(same(readCode(text), parseCode(code)), `${lang} ${name}: pasting the whole message finds the board`);
  }
  check(texts[0][1].includes('⭐⭐⭐') && texts[0][1].includes('1:23') && texts[0][1].includes('37'), `${lang}: a level tells its number, stars and time`);
  check(texts[2][1].includes('❤️❤️🖤') && texts[2][1].includes('2:20') && texts[2][1].includes('🔥') && texts[2][1].includes('#352'), `${lang}: a daily tells hearts, time and streak`);
  check(!texts[3][1].includes('⏱'), `${lang}: a day without a recorded time does not invent one`);
  check(texts[4][1].includes('42') && texts[4][1].includes('⚡'), `${lang}: Blitz tells the score`);
}
setLanguage('en');

// ---- every language has every text ------------------------------------------------------------------
{
  const en = Object.keys(STRINGS_LINKS.en).sort();
  check(same(Object.keys(STRINGS_LINKS).sort(), ['de', 'en', 'es', 'fr', 'it', 'pt']) && en.length >= 15, 'the texts exist in the six languages');
  for (const lang of Object.keys(STRINGS_LINKS)) {
    const d = STRINGS_LINKS[lang];
    check(same(Object.keys(d).sort(), en), `${lang}: the same keys as English`);
    for (const k of en) {
      const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
      check(same(vars(d[k]), vars(STRINGS_LINKS.en[k])), `${lang} ${k}: the same placeholders as English`);
      check(!/vid[eé]o|\bads?\b|pub\b|anuncio|anúncio|werbung|pubblicità/i.test(d[k]), `${lang} ${k}: no word about videos or ads`);
    }
    for (const k of ['links.bad', 'links.welcome', 'links.copied']) check(d[k].length <= 42, `${lang} ${k}: fits one line of a small phone (${d[k].length})`);
    if (lang === 'fr') for (const k of en) check(!/[^\u00a0][:;!?](?!\/)(\s|$)/.test(d[k]), `fr ${k}: a non-breaking space before : ; ! ?`);
  }
}

// ---- the web version ------------------------------------------------------------------------------------
check(SITE === false, 'the code runs as the app build unless the site build says otherwise');
const UA = {
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
};
check(deviceOf(UA.android, 5) === 'android' && deviceOf(UA.iphone, 5) === 'ios', 'phones are recognised');
check(deviceOf(UA.mac, 0) === 'other' && deviceOf(UA.mac, 5) === 'ios' && deviceOf(UA.windows, 10) === 'other', 'a Mac is a computer, an iPad that says it is a Mac is not');
{
  const h = new FreeHelp();
  h.begin('level 5 0');
  check(h.ready('heart') && h.take('heart') && !h.ready('heart') && !h.take('heart'), 'one help of each kind per board');
  check(h.ready('hint'), 'hearts and hints are counted apart');
  h.begin('level 5 0');
  check(!h.ready('heart'), 'restarting the same board does not give it again');
  h.begin('level 6 0');
  check(h.ready('heart'), 'the next board does');
}
{
  const now = 1e12;
  const win = (n: number, o: { kind?: string; first?: boolean; friend?: boolean } = {}) => ({ kind: 'level', n, first: true, friend: false, ...o });
  check(![1, 2, 3, 4, 6, 9, 11].some((n) => cardDue(win(n), now, 0)) && [5, 10, 15, 100].every((n) => cardDue(win(n), now, 0)), 'the app card comes after level 5, then every 5 levels');
  check(cardDue(win(37, { first: false, friend: true }), now, 0) && cardDue(win(0, { kind: 'picture', friend: true }), now, 0), "and after a friend's board, whatever its kind");
  check(!cardDue(win(5, { first: false }), now, 0) && !cardDue(win(5, { kind: 'daily' }), now, 0), 'not when an old level is played again, not after a daily');
  check(!cardDue(win(5), now, now - CARD_GAP_MS + 1) && cardDue(win(5), now, now - CARD_GAP_MS), 'at most once every 3 minutes');
  check(cardDue(win(5), now, now + 5e6), 'a clock that was set back does not silence it for ever');
}

console.log(`links: ${checks - failures}/${checks} checks passed`);
if (failures) process.exit(1);
