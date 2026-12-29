declare const process: { exit(code: number): never };
// 3.0: musical cards: the code in the link, the names, the boards and their songs. Run: tsx test/cards.test.ts

import { Board, isSolvable, validateLevel } from '../src/board';
import { FEWEST, INFO, MAX_LETTERS, MOST_ARROWS, OCCASIONS, TOYS, cardBoard, cardInUrl, cardPicture, cardYear, cardsFirst, cleanName, decodeCard, encodeCard, occasionsOn, rude, spells } from '../src/cards';
import type { Card } from '../src/cards';
import { LETTERS, SIGNS } from '../src/cards-data';
import { PICTURE_ROWS, RESERVE_ROWS } from '../src/pictures-data';
import { arrange, tune } from '../src/tunes';

let failures = 0;
let checks = 0;
const ok = (good: boolean, msg = ''): void => {
  checks++;
  if (!good) {
    failures++;
    if (failures < 20) console.log('FAIL ' + msg);
  }
};
const same = (a: unknown, b: unknown, msg = ''): void => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)?.slice(0, 80)} is not ${JSON.stringify(b)?.slice(0, 80)}`);
const differs = (a: unknown, b: unknown, msg = ''): void => ok(JSON.stringify(a) !== JSON.stringify(b), msg);

const LATIN = `Léa Marco Sofia Tom Emma Lucas Mia Paul Chloé Jade Noah Elena Max Nina Hugo Alice David Sara Olivia Jo Al Bo Li An Zoé Aïcha François Noël Hélène
Anne-Lise Jean Luc Marie-Eve Anaïs Benoît Gaëlle Inès Raphaël Thaïs Loïc Maëlys Cédric Agnès Aurélie Joël São João Inês Conceição Antônio Vitória Fátima Luís Célia Mário Márcio
Íñigo Nuño Begoña José María Ángel Óscar Lucía Raúl Jürgen Björn Jörg Käthe Günther Änne Weiß Übeyde Çağla Şule Işıl Gökçe Özgür İpek Ömer Tuğba
Łukasz Małgosia Wojciech Agnieszka Żaneta Zbyszek Grzegorz Świętosława Paweł Kraków Åsa Øystein Søren Bjørg Æsa Jón Þór Sigríður Guðrún Einar Aðalheiður
Nguyễn Hương Đức Thảo Phượng Trần Ánh Tuấn Bảo Ngọc Štěpán Jiří Růžena Zdeněk Dvořák Ľubica Őze Gyöngyi Zsófia Bence Ion Ștefan Țiți Mihăiță O'Brien D'Angelo Quentin
X W M I J Alexandra Christophe Maximilian Bartholomä Wilhelmina Emmanuelle Guillaume Konstantin Christiane Margherita`.split(/\s+/);
const CYRILLIC = `Анна Иван Мария Дмитрий Екатерина Юлия Алексей Наталья Фёдор Щукин Жанна Чингиз Цветана Элина Объедков Рыбаков Їжак Ґанна Євген Олександр Матвій Ђорђе Љубица Његош Џејмс Стојан`.split(/\s+/);
const GREEK = `Ελένη Γιώργος Μαρία Νίκος Σοφία Δημήτρης Θάνος Ξένια Ψαράς Ωραία Αϊντά Φωτεινή Χρήστος Κατερίνα Ιωάννης`.split(/\s+/);
const SIGNED = `محمد فاطمة عائشة ليلى נועה דוד יעל さくら ゆうと はると 田中 陽菜 サクラ 小明 美玲 王伟 李娜 林志玲 지민 서연 민준 김하늘 สมชาย กิตติศักดิ์ นภา พิมพ์ อาทิตย์ प्रियंका राहुल आर्या लक्ष्मी დავით Արամ`.split(/\s+/);
const NAMES = [...LATIN, ...CYRILLIC, ...GREEK, ...SIGNED];

const card = (to: string, more: Partial<Card> = {}): Card => ({ occasion: 'birthday', to, from: '', toy: 'cake', year: more.occasion === 'newyear' ? 2027 : 0, ...more });

// Letters and signs: a cell without a neighbour could not hold an arrow.
for (const [k, g] of [...Object.entries(LETTERS), ...Object.entries(SIGNS)]) {
  const rows = g.split('/');
  rows.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && ok([rows[y][x - 1], rows[y][x + 1], rows[y - 1]?.[x], rows[y + 1]?.[x]].some((n) => n && n !== '.'), `lonely cell in ${k}`)));
}
const keys = [...PICTURE_ROWS, ...RESERVE_ROWS].map((r) => r[0]);
same([...TOYS].sort(), [...keys].sort(), 'every toy exists');
for (const o of OCCASIONS) {
  same(new Set(INFO[o].toys).size, 6);
  ok(INFO[o].toys.every((k) => TOYS.includes(k)));
  tune(INFO[o].song);
}

// Names.
same(cleanName('  Léa  '), 'Léa');
same(cleanName('Jean--Luc!'), 'Jean-Luc');
same(cleanName('<b>Lea</b>\n'), 'bLeab');
same(cleanName('www.spam.com'), 'wwwspamcom');
same(cleanName('0791234567'), '07');
same(cleanName('Maximilianus Rex'), 'Maximilianus');
same(cleanName('🎂😀'), '');
same(cleanName('O’Brien'), "O'Brien");
same(cleanName("Lea'- "), 'Lea');
for (const n of NAMES) {
  same(cleanName(cleanName(n)), cleanName(n), n);
  ok(cleanName(n).length > 0 && !rude(cleanName(n)), n);
}
for (const n of ['pute', 'P.U.T.E', 'Salope', 'b1tch', 'Fuuuck', 'сука', 'Hurensohn', 'n1gger', '死ね']) ok(rude(n), 'blocked: ' + n);
for (const n of ['Kike', 'Isis', 'Dick', 'Cave', 'Lon', 'Kut', 'Assunta', 'Pierre', 'Conrad', 'Titia', 'Negri', 'Cassandra', 'Esmeralda', 'Scunthorpe']) ok(!rude(n), 'a real name: ' + n);

// The code: there and back, short, closed to everything that is damaged.
let longest = 0;
let total = 0;
for (const [i, n] of NAMES.entries()) {
  const to = cleanName(n);
  const c = card(to, { occasion: OCCASIONS[i % 5], from: cleanName(NAMES[(i * 7 + 3) % NAMES.length]), toy: TOYS[i % TOYS.length], year: i % 5 === 1 ? 2027 + (i % 3) : 0 });
  const code = encodeCard(c);
  ok(/^[A-Za-z0-9_-]+$/.test(code), 'only signs that need no escaping');
  same(decodeCard(code), c, n);
  same(decodeCard(cardInUrl(`https://marcio198555.github.io/play/?card=${code}&fbclid=1`) as string), c);
  same(decodeCard(cardInUrl(`Regarde : https://marcio198555.github.io/play/?card=${code}).`) as string), c);
  same(decodeCard(code + '_'), c, 'a sign glued behind the link');
  longest = Math.max(longest, code.length);
  total += code.length;
}
const lea = encodeCard(card('Lea', { from: 'Marco' }));
ok(!/lea|marco/i.test(lea + atob(lea.replace(/-/g, '+').replace(/_/g, '/'))), 'the name cannot be read in the address');
let broken = 0;
for (let i = 0; i < lea.length; i++) {
  for (const x of 'Aa0_') if (lea[i] !== x && decodeCard(lea.slice(0, i) + x + lea.slice(i + 1))) broken++;
  if (i < lea.length - 1 && decodeCard(lea.slice(0, i))) broken++;
}
same(broken, 0, 'no damaged code opens a card');
for (const x of ['', 'A', 'hello', 'L37-3-83', '%00', 'x'.repeat(200)]) same(decodeCard(x), null);
same(cardInUrl('https://x/play/?c=L3'), null);
same(cardInUrl('https://x/play/?card='), '');

// The season.
same(occasionsOn(new Date(2026, 11, 30))[0], 'newyear');
same(occasionsOn(new Date(2027, 0, 10))[0], 'newyear');
same(occasionsOn(new Date(2027, 0, 11))[0], 'birthday');
ok(!occasionsOn(new Date(2027, 5, 1)).includes('newyear'));
same(cardYear(new Date(2026, 11, 30)), 2027);
same(cardYear(new Date(2027, 0, 3)), 2027);
ok(cardsFirst(new Date(2027, 0, 2)) && !cardsFirst(new Date(2027, 0, 11)));

// The boards: every name, every occasion.
const t0 = Date.now();
let boards = 0;
let few = 99;
let many = 0;
let bare = 0;
let slow = 0;
const wide: number[] = [];
for (const n of NAMES) {
  const to = cleanName(n);
  for (const occasion of OCCASIONS) {
    const c = card(to, { occasion });
    const pic = cardPicture(c);
    same(pic.spelled, !SIGNED.includes(n), n);
    same(spells(to), pic.spelled);
    const t1 = performance.now();
    const level = cardBoard(c, pic);
    slow = Math.max(slow, performance.now() - t1);
    const k = level.arrows.length;
    ok(k >= FEWEST && k <= MOST_ARROWS, `${n} ${occasion}: ${k} arrows`);
    ok(level.arrows.every((a) => a.cells.length >= 2), 'no arrow shorter than two cells');
    ok(isSolvable(level), `${n} ${occasion} can be solved`);
    same(validateLevel(level).filter((p) => !/hole|density|free/i.test(p)), [], n);
    const b = new Board(level);
    ok(b.freeArrows().length >= 2, 'more than one way to start');
    ok(pic.w <= 27 && pic.h <= 31, `${n}: ${pic.w} x ${pic.h}`);
    const covered = level.arrows.reduce((s, a) => s + a.cells.length, 0);
    bare = Math.max(bare, pic.count - covered);
    arrange(tune(INFO[occasion].song), k);
    few = Math.min(few, k);
    many = Math.max(many, k);
    wide.push(pic.w);
    boards++;
  }
}
// Some messengers end a link at its last letter or digit: a card whose code ends in - or _ opens all the same.
let dropped = 0;
for (const n of NAMES)
  for (const toy of INFO.birthday.toys) {
    const c = card(cleanName(n), { from: 'Marcio', toy });
    const code = encodeCard(c);
    if (/[-_]$/.test(code)) {
      dropped++;
      same(decodeCard(code.slice(0, -1)), c, `${n}: the last sign left off`);
    }
  }
ok(dropped > 5, `only ${dropped} codes end in - or _`);

// The same board for everybody, whoever sends it and whatever waits inside, in capitals or not.
const key = (c: Card): string => JSON.stringify(cardBoard(c).arrows);
same(key(card('Léa', { from: 'Tom', toy: 'bee' })), key(card('LÉA')));
differs(key(card('Léa')), key(card('Lea')));
same(MAX_LETTERS, 12);

console.log(`cards: ${NAMES.length} names, codes ${(total / NAMES.length).toFixed(0)} signs on average, ${longest} at most; ${boards} boards, ${few} to ${many} arrows, at most ${bare} bare cells, up to ${Math.max(...wide)} cells wide, slowest ${slow.toFixed(0)} ms, all ${Date.now() - t0} ms`);
if (failures) {
  console.log(`${failures} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`cards: ${checks} checks ok`);
