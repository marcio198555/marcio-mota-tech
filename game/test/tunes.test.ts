declare const process: { exit(code: number): never };
// 3.0: tests of the melodies: the notation, sharing notes out among arrows, the timing of the notes, the closing
// phrase, the singing toys and the recorded instruments. Run: tsx test/tunes.test.ts

import { BANK } from '../src/bank';
import type { Instrument } from '../src/bank';
import { letters, mouthAt, phrase, register, throatOf } from '../src/clayvoice';
import { makeLevel } from '../src/levels';
import { draw } from '../src/musicbox';
import { GAP, Pacer } from '../src/pacer';
import { OWN_TUNES } from '../src/own-tunes';
import { PICTURE_COUNT, makePicture, picture } from '../src/pictures';
import { PIECES } from '../src/pieces';
import { pick, shiftOf } from '../src/samples';
import { STRINGS_MUSIC } from '../src/strings-music';
import {
  BITE, MOUTHFUL, TUNES, above, arrange, bassOf, chordOf, closing, flourish, homeOf, joinIn, middleOf, passage, read, richness,
  LEVELS, scaleOf, scoreOfLevel, songOf, tonicOf, tune, tuneOfDay, tuneOfPicture, tuneOfWorld, under, whole,
} from '../src/tunes';
import type { Score } from '../src/tunes';
import { WORLDS, WORLD_SIZE, themeOf, worldOf } from '../src/worlds';

let failures = 0;
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) {
    failures++;
    console.log('FAIL ' + msg);
  }
};
const near = (a: number, b: number, d = 1e-6) => Math.abs(a - b) <= d;

/** The longest wait inside a bite (seconds), and the most notes. */
function longest(s: Score): [number, number] {
  let wait = 0;
  let most = 0;
  for (let k = 0; k + 1 < s.from.length; k++) {
    wait = Math.max(wait, (s.notes[s.from[k + 1] - 1].at - s.notes[s.from[k]].at) * s.beat);
    most = Math.max(most, s.from[k + 1] - s.from[k]);
  }
  return [wait, most];
}

// ---- the tunes: written correctly, and free for everybody (or our own) --------------------------------------------------
const ALL = [...TUNES, ...OWN_TUNES]; // 5.0: the tunes of the worlds, too
check(new Set(ALL.map((t) => t.id)).size === ALL.length, 'every tune has its own id');
for (const t of ALL) {
  check(OWN_TUNES.includes(t) ? t.composer === 'Fletch' && t.id.startsWith('w-') : t.year < 1929, `${t.id}: printed before 1929, or our own`);
  check(/^Traditional/.test(t.composer) || t.composer.length > 5, `${t.id}: its composer is named`);
  check(t.forms.includes(t.full) && t.close[0].length > 0, `${t.id}: its whole form is one of its forms`);
  const sizes = t.forms.map((f) => read(t, f).notes.length);
  check(sizes.every((n, i) => !i || n > sizes[i - 1]), `${t.id}: forms from the shortest to the longest`);
  const first = read(t, t.forms[0]).notes[0].midi;
  const scale = scaleOf(t.key).map((s) => (s + t.up) % 12);
  const open = (t.open ?? []).filter((f) => !t.forms.includes(f));
  for (const f of [...t.forms, ...open]) {
    const { notes, bars, beats, lines } = read(t, f);
    const name = `${t.id} ${f}`;
    // Bars: whole ones, but for a pick-up and the last one, which make up a whole one together or leave a rest.
    const full = (i: number) => t.meter[i % t.meter.length];
    const pickup = bars[0] < full(0) - 1e-6 ? 1 : 0;
    if (!open.includes(f)) {
      check(bars.slice(pickup, -1).every((b, i) => near(b, full(i))), `${name}: the bars add up (${bars.join(' ')})`);
      check(bars[bars.length - 1] <= Math.max(...t.meter) + 1e-6, `${name}: the last bar is not too long`);
      check(notes[0].midi === first, `${name}: starts with the first note of the tune`);
    }
    if (f !== t.open?.[0]) check(notes[notes.length - 1].midi % 12 === homeOf(t), `${name}: ends on the tonic`);
    else check(notes[0].midi === first, `${name}: the call starts like the tune`);
    check(near(beats, bars.reduce((s, b) => s + b, 0)), `${name}: the beats of the bars are the beats of the tune`);
    check(notes.every((n) => n.odd || scale.includes(n.midi % 12)), `${name}: notes without a sign are in the key`);
    check(notes.every((n, i) => !i || n.at >= notes[i - 1].at + notes[i - 1].len - 1e-6), `${name}: one note after another`);
    check(notes.every((n) => n.midi >= 55 && n.midi <= 96), `${name}: where a music box sounds well`);
    check(lines[0] === 0 && lines.every((a, i) => (lines[i + 1] ?? notes.length) - a >= 3 || lines.length === 1), `${name}: no line of one or two notes`);
    check(lines.every((a, i) => (lines[i + 1] ?? notes.length) - a <= 13), `${name}: lines to be sung in one breath`);
    // The harmony carries the tune: on the first beat of a bar nearly every note belongs to its chord.
    // (An open fifth is a drone: anything may walk over it.)
    const strong = notes.filter((n) => n.pos < 0.01 && n.chord && n.chord.tones.length > 2);
    const fits = strong.filter((n) => n.chord?.tones.includes(n.midi % 12)).length;
    check(!strong.length || fits / strong.length >= 0.6, `${name}: ${fits} of ${strong.length} first beats are in their chord`);
  }
}
check(tonicOf('Bb') === 10 && tonicOf('Am') === 9 && chordOf('G7').tones.join() === '7,11,2,5' && chordOf('F#7').root === 6, 'keys and chords are read');
{
  const n = read(tune('twinkle'), 'a').notes;
  check(n.map((x) => x.midi - 72).join() === '0,0,7,7,9,9,7,5,5,4,4,2,2,0', 'Twinkle, note by note');
  check(read(tune('elise'), 'az').notes.slice(0, 5).map((x) => x.midi).join() === '83,82,83,82,83', 'Für Elise: E and D sharp take turns');
  const from = (id: string, form: string, home: number, count: number) => read(tune(id), form).notes.slice(0, count).map((x) => x.midi - home).join();
  check(from('auld', 'a', 72, 14) === '-5,0,0,0,4,2,0,2,4,0,0,4,7,9', 'Auld Lang Syne: should auld acquaintance be forgot, and never brought to mind');
  check(from('birthday', 'a', 72, 12) === '-5,-5,-3,-5,0,-1,-5,-5,-3,-5,2,0', 'Happy Birthday, the first two lines');
  check(from('saints', 'abcd', 70, 16) === '0,4,5,7,0,4,5,7,0,4,5,7,4,0,4,2', 'When the Saints, up to "marching in"');
  check(from('minuet', 'b', 72, 8) === '7,0,2,4,5,7,0,0' && from('canon', 'abz', 67, 8) === '16,14,12,11,9,7,9,11', 'the Minuet and the Canon');
  check(from('turca', 'b', 69, 10) === '2,0,-1,0,3,5,3,2,3,7' && from('swan', 'a', 71, 9) === '7,0,2,3,5,7,3,7,3', 'Rondo alla Turca and Swan Lake');
  const rag = read(tune('entertainer'), 'a');
  check(near(rag.notes[7].len, 1) && rag.notes[8].at - rag.notes[7].at === 1 && rag.bars.slice(1, 4).join() === '2,2,2', 'a tie: one note over the bar line');
}
// ---- the song of the country opens the game ------------------------------------------------------------------------------
for (const lang of ['en', 'fr', 'pt', 'es', 'de', 'it', 'ja', 'ko', 'zh-cn', 'zh-tw', 'ru', 'uk', 'pl', 'tr', 'nl', 'hi', 'id', 'vi', 'th', 'ar']) {
  const t = songOf(lang);
  const [one, two] = [1, 2].map((n) => scoreOfLevel(n, 'meadow', makeLevel(n).arrows.length, lang));
  check(!!t.open && one.tune === t && two.tune === t && one.form === t.open[0] && two.form === t.open[1], `${lang}: ${t.id} asks in level 1 and answers in level 2`);
  check(one.from.length === 6 && two.from.length === 5 && [one, two].every((s) => longest(s)[0] <= BITE + 0.002 && longest(s)[1] <= MOUTHFUL), `${lang}: five arrows and four arrows`);
  check(read(tune('joy'), 'b').notes.slice(0, 8).map((x) => x.midi).join() === '78,78,79,81,81,79,78,76', 'Ode to Joy in D');
}

// ---- bites: every arrow plays, and together they play the whole tune once ----------------------------------------------
/** The rules that hold for any board. */
function bites(s: Score, arrows: number, name: string): void {
  check(s.from.length === arrows + 1 && s.from[0] === 0 && s.from[arrows] === s.notes.length, `${name}: from the first note to the last`);
  check(s.from.every((a, i) => !i || a > s.from[i - 1]), `${name}: every arrow has a note, in the order of the tune`);
  check(s.lines[0] === 0 && s.lines[s.lines.length - 1] === s.notes.length, `${name}: its lines are the whole tune`);
}
for (const t of ALL) {
  for (let n = 1; n <= 260; n += n < 70 ? 1 : 19) {
    const s = arrange(t, n);
    bites(s, n, `${t.id}, ${n} arrows`);
    if (s.fits) {
      const [wait, most] = longest(s);
      check(wait <= BITE + 0.002 && most <= MOUTHFUL, `${t.id}, ${n} arrows: bites of ${most} notes, ${wait.toFixed(2)} s`);
      check(s.lines.every((a) => s.from.includes(a)), `${t.id}, ${n} arrows: no bite runs over the end of a line`);
    }
  }
  check(JSON.stringify(arrange(t, 33)) === JSON.stringify(arrange(t, 33)), `${t.id}: always the same bites`);
}
// 5.0: the carols are heard from 1 to 26 December only: everything is checked on a day in July and on one of Christmas
for (const date of [new Date(2027, 6, 15), new Date(2027, 11, 20)]) {
let again = 0;
for (let id = 1; id <= PICTURE_COUNT; id++) {
  const key = (picture(id) as { key: string }).key;
  const arrows = makePicture(id).arrows.length;
  const t = tuneOfPicture(key, date);
  const s = arrange(t, arrows);
  const [wait, most] = longest(s);
  bites(s, arrows, `picture ${key}`);
  check(s.fits && wait <= BITE + 0.002 && most <= MOUTHFUL, `picture ${key}: short bites (${most} notes, ${wait.toFixed(2)} s)`);
  if (t.forms.indexOf(s.form) > t.forms.indexOf(t.full)) again++;
}
check(again === 1 && tuneOfPicture('cake', date).id === 'birthday', `pictures whose tune has to be played more than once: ${again} (the cake: Happy Birthday)`);
{
  const heart = arrange(tuneOfPicture('heart', date), 14);
  check(heart.tune.id === 'twinkle' && heart.notes.length === 14 && heart.from.every((a, i) => a === i), 'heart: 14 arrows are the 14 notes of Twinkle');
  const fox = arrange(tuneOfPicture('fox', date), 24);
  check(fox.form === fox.tune.full && fox.notes.length === 42, 'fox: the whole of Twinkle');
}

// ---- levels and days --------------------------------------------------------------------------------------------------
{
  check(LEVELS === WORLD_SIZE, 'a world has as many levels here as on the map');
  const arrows = Array.from({ length: WORLDS.length * LEVELS }, (_, i) => makeLevel(i + 1).arrows.length);
  const play = (n: number, lang: string) => scoreOfLevel(n, themeOf(worldOf(n)).id, arrows[n - 1], lang, undefined, date);
  let last = '';
  let run = 0;
  let most = 0;
  const heard: Set<string>[] = WORLDS.map(() => new Set());
  for (let n = 1; n <= arrows.length; n++) {
    const s = play(n, 'en');
    const own = tuneOfWorld(themeOf(worldOf(n)).id, date);
    bites(s, arrows[n - 1], `level ${n}`);
    const at = (n - 1) % LEVELS;
    if (n > 1 && [0, 6, 12, 19].includes(at)) check(s.tune === own, `level ${n}: the own tune of its world`);
    const [wait, notes] = longest(s);
    check(wait <= BITE + 0.002 && notes <= MOUTHFUL, `level ${n}: ${s.tune.id}, short bites (${notes} notes, ${wait.toFixed(2)} s)`);
    if (s.tune !== own) check(read(s.tune, s.tune.full).notes.length >= arrows[n - 1], `level ${n}: ${s.tune.id} is long enough`);
    run = s.tune.id === last ? run + 1 : 1;
    most = Math.max(most, run);
    last = s.tune.id;
    heard[worldOf(n) - 1].add(s.tune.id);
  }
  check(most <= 2, `the same tune at most twice in a row (${most})`);
  heard.forEach((h, w) => check(h.size >= 4 && h.size <= 7, `world ${WORLDS[w].id} plays ${h.size} tunes`));
  check(JSON.stringify(play(77, 'fr')) === JSON.stringify(play(77, 'ja')), 'after the first world every language hears the same');
  for (const lang of ['fr', 'ja', 'de', 'pl', 'uk', 'es']) {
    const first = Array.from({ length: LEVELS }, (_, i) => play(i + 1, lang).tune.id);
    check(first.slice(2).includes(songOf(lang, date).id) && first.every((id, i) => i < 3 || id !== first[i - 1]), `${lang}: its song comes back in the first world (${first.join(' ')})`);
  }
  for (const w of WORLDS) check(ALL.includes(tuneOfWorld(w.id)), `world ${w.id} has a tune`);
  check(tuneOfDay(3, 'tree').id === 'tannenbaum' && tuneOfDay(40, 'heart') !== tuneOfDay(41, 'heart') && tuneOfDay(40, 'x') === tuneOfDay(51, 'x'), 'the tunes of the daily challenge');
  check([0, 364, 365].every((d) => tuneOfDay(d, 'tree').id === 'auld') && tuneOfDay(363, 'tree').id !== 'auld', 'Auld Lang Syne on the last and the first day of the year');
}
}

// ---- the player leads: when the notes sound ----------------------------------------------------------------------------
{
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [id, n] of [['joy', 34], ['cancan', 22], ['spring', 28], ['bells', 48], ['elise', 29]] as const) {
    for (const style of ['slow', 'fluent', 'fast', 'mad', 'mixed']) {
      const s = arrange(tune(id), n);
      const p = new Pacer(s);
      let now = 10;
      let late = 0;
      let order = true;
      let exact = true;
      let rhythm = true;
      for (let k = 0; k < n; k++) {
        const free = p.waiting(now) === 0;
        const before = k ? p.at[s.from[k] - 1] : -Infinity;
        const [a, b] = p.tap(k, now);
        if (free && now - before > GAP) exact = exact && near(p.at[s.from[k]], now, 1e-9);
        late = Math.max(late, p.at[s.from[k]] - now);
        order = order && b === s.from[k + 1] && a <= s.from[k];
        if (style === 'slow') for (let i = s.from[k] + 1; i < b; i++) rhythm = rhythm && near(p.at[i] - now, (s.notes[i].at - s.notes[s.from[k]].at) * s.beat, 1e-6);
        now += style === 'slow' ? 1.2 + rnd() * 3 : style === 'fluent' ? 0.5 + rnd() * 0.4 : style === 'fast' ? 0.16 + rnd() * 0.2 : style === 'mad' ? 0.05 : 0.05 + rnd() * rnd() * 3;
      }
      const at = [...p.at];
      check(order && at.every((x, i) => !i || x - at[i - 1] > 0.0449), `${id}, ${style} hand: every note once, in order, never on top of each other`);
      check(exact, `${id}, ${style} hand: an arrow sounds at once`);
      check(rhythm, `${id}, slow hand: the notes of a bite in their true rhythm`);
      check(late < (style === 'mad' ? s.notes.length * 0.05 : 0.35), `${id}, ${style} hand: the tune keeps up (${late.toFixed(2)} s behind)`);
    }
  }
  const s = arrange(tune('joy'), 34);
  const p = new Pacer(s);
  p.skip(12);
  check(p.tap(12, 5)[0] === s.from[12] && p.at[s.from[12]] === 5, 'a picture that goes on where it was left');
}

// ---- harmony ----------------------------------------------------------------------------------------------------------
check([0, 1, 2, 3, 4].map((l) => richness(l, 5)).join() === '0,1,2,2,3' && richness(0, 1) === 3 && [0, 1].map((l) => richness(l, 2)).join() === '0,3', 'the harmony grows line by line');
for (const t of ALL) {
  const { notes, lines } = read(t, t.full);
  const alone = passage(notes, 0, lines[1] ?? notes.length, 0, 0.5);
  check(alone.every((x) => x.role === 'lead'), `${t.id}: the first line stands alone`);
  for (const n of notes) {
    if (!n.chord) continue;
    const u = under(n);
    check(n.midi - u >= 3 && n.midi - u <= 12, `${t.id}: the second voice lies under the tune`);
    check(bassOf(n.chord) >= 45 && bassOf(n.chord) < 57 && middleOf(n.chord).every((m) => m >= 55 && m < 67), `${t.id}: bass and chords stay in their register`);
  }
  const c = closing(t);
  const lead = c.sounds.filter((x) => x.role === 'lead');
  check(c.end >= 3 && c.end <= 5, `${t.id}: the closing phrase lasts ${c.end.toFixed(2)} s`);
  check(lead.length >= 3 && lead[0].at === 0 && near(lead[lead.length - 1].at, c.final) && lead[lead.length - 1].midi % 12 === homeOf(t), `${t.id}: it ends on the tonic`);
  check((['bass', 'chord', 'second', 'fan'] as const).every((r) => c.sounds.some((x) => x.role === r)), `${t.id}: with all the harmony`);
  const w = whole(t);
  check(w.end > 6 && w.end < 32 && near(w.sounds[0].at, 0) && w.sounds.filter((x) => x.role === 'lead').length >= 9, `${t.id}: a toy sings it in ${w.end.toFixed(0)} s`);
  check(flourish(t).length >= 6 && flourish(t).every((x) => x.at < 0.6), `${t.id}: a chord at the end of a level`);
}
check(above(60, 11) === 71 && above(60, 0) === 60, 'a tone in the octave above a note');

// ---- 5.0: the pieces of the worlds: every board plays in the key, the tempo and on the instrument of the band under it ------
for (const [id, p] of Object.entries(PIECES)) {
  check(p.bpm >= 60 && p.bpm <= 140 && p.swing >= 0.5 && p.swing < 0.7 && p.key >= 0 && p.key < 12 && p.home >= 0 && p.home < 12, `${id}: tempo, swing and key`);
  const bar = (p.beats * 60) / p.bpm;
  const parts = [p.bed, p.beat, p.lift, p.lead].map(([from, bars]) => [from, from + bars * bar]);
  check(parts.every(([a, b], i) => a >= 0.5 && b > a + 8 && (!i || a > parts[i - 1][1] + 0.3)) && p.win[0] > parts[3][1] && p.rise[0] >= p.win[0] + p.win[1], `${id}: its parts lie one after another`);
  check(p.rise[0] + p.rise[1] < 140, `${id}: not too long for the memory of a phone (${(p.rise[0] + p.rise[1]).toFixed(0)} s)`);
  check([p.bed, p.beat, p.lift, p.lead].every(([, bars]) => bars % p.chords.length === 0), `${id}: every loop is whole rounds of its harmony (${p.chords.length} bars)`);
  check(p.voice in BANK, `${id}: the arrows have an instrument`);
  const scale = [0, 2, 4, 5, 7, 9, 11].map((x) => (x + p.key) % 12);
  for (const t of ALL) {
    if (t.id.startsWith('w-') && t.id !== 'w-' + id) continue;
    const j = joinIn(t, p.key, p.bpm, p.voice);
    const { notes } = read(j, j.full);
    const inKey = notes.filter((n) => scale.includes(n.midi % 12)).length / notes.length;
    check(notes.every((n) => n.midi >= 54 && n.midi <= 93), `${t.id} in ${id}: not too low, not too shrill`);
    const far = notes.map((n) => Math.log2(pick(p.voice, n.midi).speed) * 12);
    check(p.voice === 'box' || far.every((x) => x > -8 && x < 7), `${t.id} in ${id}: ${p.voice} is not stretched too far (${Math.min(...far).toFixed(1)} to ${Math.max(...far).toFixed(1)} half tones)`);
    check(inKey > 0.6, `${t.id} in ${id}: in the key of the band (${Math.round(inKey * 100)} %)`);
    check(j.tempo / t.tempo > 0.66 && j.tempo / t.tempo < 1.5, `${t.id} in ${id}: about as fast as it is meant (${t.tempo} -> ${j.tempo})`);
    check(notes.map((n) => n.midi - notes[0].midi).join() === read(t, t.full).notes.map((n, _, a) => n.midi - a[0].midi).join(), `${t.id} in ${id}: the same tune`);
  }
  const own = OWN_TUNES.find((t) => t.id === 'w-' + id);
  if (own) check(joinIn(own, p.key, p.bpm, p.voice).tempo === p.bpm && tonicOf(own.key) === p.key, `${id}: the arrows play the tune of the band as it is`);
}

// ---- the singing toys ---------------------------------------------------------------------------------------------------
for (let id = 1; id <= PICTURE_COUNT; id++) {
  const key = (picture(id) as { key: string }).key;
  const T = throatOf(key);
  check(/^[mnlwaeiou]+$/.test(T.word) && /[aeiou]$/.test(T.word) && T.size >= 0.7 && T.size <= 1.5, `${key} sings ${T.word}`);
  const lead = closing(tuneOfPicture(key)).sounds.filter((x) => x.role === 'lead');
  const up = register(lead.map((x) => x.midi), T.size);
  const sung = phrase(T, lead.map((x) => ({ at: x.at, len: x.len, midi: x.midi + up, vel: x.vel })));
  check(up % 12 === 0 && sung.every((n) => n.midi >= 43 && n.midi <= 86), `${key}: in a register that its throat can sing`);
  check(sung.every((n, i) => n.len >= 0.05 && (!i || n.at >= sung[i - 1].at + sung[i - 1].len)), `${key}: a breath between two notes`);
  let widest = 0;
  let steady = true;
  let old = 0;
  for (let t = -0.2; t < 6; t += 1 / 60) {
    const m = mouthAt(T, sung, t);
    steady = steady && m >= 0 && m <= 1 && Math.abs(m - old) < 0.6;
    old = m;
    widest = Math.max(widest, m);
  }
  check(steady && widest > 0.3 && mouthAt(T, sung, 60) === 0 && mouthAt(T, sung, -1) === 0, `${key}: the mouth opens (${widest.toFixed(2)}) and closes`);
}
check(letters('miau', 1).every((x, i, a) => !i || x > a[i - 1]) && letters('miau', 0.2)[3] <= 0.1401, 'a long word still fits into a short note');
check(mouthAt(throatOf('heart'), [], 0) === 0, 'no song: the mouth is closed');

// ---- instruments --------------------------------------------------------------------------------------------------------
for (const t of ALL) {
  const lead = read(t, t.forms[t.forms.length - 1]).notes;
  const uses: [Instrument, number[]][] = [
    [t.band[0], lead.map((n) => n.midi)],
    [t.band[1], lead.flatMap((n) => (n.chord ? [bassOf(n.chord)] : []))],
    [t.band[2], lead.map(under)],
    ['strings', lead.flatMap((n) => (n.chord ? middleOf(n.chord) : []))],
    ...(t.dry ? [] : [['box', lead.map((n) => n.midi)] as [Instrument, number[]]]), // the echo of a line
  ];
  for (const [name, midis] of uses) {
    const far = midis.map((m) => Math.log2(pick(name, m).speed) * 12);
    // The plates of the box are played an octave lower on purpose; the others keep their own colour.
    check(far.every((x) => (name === 'box' ? x < -5 && x > -20 : x > -8 && x < 7)), `${t.id}: ${name} is not stretched too far (${Math.min(...far).toFixed(1)} to ${Math.max(...far).toFixed(1)} half tones)`);
  }
}
for (const [name, rows] of Object.entries(BANK)) {
  check(rows[0][1] === 0.05 && rows.every((r, i) => r[2] > 0.5 && r[3] > 0.5 && r[3] < 2 && (!i || r[1] >= rows[i - 1][1] + rows[i - 1][2])), `${name}: its notes lie one after another`);
}
{
  const d = new Float32Array(48000);
  d.fill(0.5, 2400 + 53, 9000);
  check(near(shiftOf(d, 48000), 53 / 48000, 0.002), 'the silence that a decoder adds is found');
  check(shiftOf(new Float32Array(48000), 48000) === 0, 'an empty file does no harm');
  for (const v of ['tine', 'bass', 'pad', 'mute'] as const) {
    const s = draw(v, 72, 8000);
    check(s.every((x) => Math.abs(x) <= 1 && x === x) && Math.abs(s[s.length - 1]) < 0.01, `the worked-out ${v} is clean`);
  }
}

// ---- texts ----------------------------------------------------------------------------------------------------------------
for (const lang of ['en', 'fr'] as const) {
  const texts = STRINGS_MUSIC[lang] as Record<string, string>;
  for (const t of TUNES) check(!!texts['tune.' + t.id], `${lang}: a title for ${t.id}`);
  check(Object.keys(texts).join() === Object.keys(STRINGS_MUSIC.en as object).join(), `${lang}: the same texts as in English`);
  check(Object.values(texts).every((s) => s.trim() === s && s.length > 1 && s.length < 60), `${lang}: short texts`);
}
for (const [lang, texts] of Object.entries(STRINGS_MUSIC)) {
  if (lang === 'en' || lang === 'fr') continue;
  check(Object.entries(texts).every(([k, s]) => k.startsWith('tune.') && k in STRINGS_MUSIC.en && s.trim() === s && s.length > 1 && s.length < 48), `${lang}: titles of tunes only`);
}
// Other tools read the key of the tune of every world out of this file.
{
  const own = Object.fromEntries(WORLDS.map((w) => [w.id, tuneOfWorld(w.id)]));
  check(Object.values(own).every((t) => /^[A-G][b#]?m?$/.test(t.key) && Number.isInteger(t.up)), 'every world tune has a plain key');
}

console.log(`${checks} checks`);
if (failures) {
  console.log(`${failures} FAILED (tunes)`);
  process.exit(1);
}
console.log('ALL OK (tunes)');
