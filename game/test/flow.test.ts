// 3.0: tests of the way through the game: the touch rule, the first board, what comes after a board, consent and ads,
// one key for everything one hears. Run: tsx test/flow.test.ts

import { NEAR_PX, UNSURE_PX, chooseTap } from '../src/taps';
import type { TapCandidate } from '../src/taps';
import { Sfx } from '../src/audio';
import { Engine, moodOf } from '../src/music';
import { TUNES, arrange, homeOf, read, tuneOfDay } from '../src/tunes';
import type { Score } from '../src/tunes';
import { WORLDS } from '../src/worlds';
import { makeDaily, dayIndex } from '../src/levels';
import { winterDay } from '../src/season';
import { ADS_AFTER_WINS, ADS_GAP_MS, BORN_3, CONSENT_AFTER_WINS, HEART, adDue, adsMayWake, comesNext, mayAsk, pointsAt, brandNew, wonAll } from '../src/flow';
import { AGE_AFTER_WINS, ageAsks, ageGroup, groupOf } from '../src/age';
import { needLevel } from '../src/pictures';
import { mergeSave } from '../src/store';
import type { Save } from '../src/store';

declare const process: { exit(code: number): never; env: Record<string, string | undefined> };

let failures = 0;
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) {
    failures++;
    console.log('FAIL ' + msg);
  }
};

// ---- a finger is not a needle ------------------------------------------------------------------
{
  const cell = 22;
  /** An arrow whose body is `px` away from the finger. */
  const at = (id: number, px: number, free: boolean, harmless = false): TapCandidate => ({ id, body: px / cell, head: 9, free, harmless });
  const tap = (...c: TapCandidate[]) => chooseTap(c, NEAR_PX / cell, cell);
  const fires = (id: number, ...c: TapCandidate[]) => tap(...c).id === id && tap(...c).alt === -1;
  check(NEAR_PX === 22, 'the reach of a finger is 22 px');
  check(fires(2, at(1, 1, false), at(2, 21, true)), 'a free arrow within 22 px wins over a blocked one, even right under the finger');
  check(fires(3, at(1, 4, false), at(2, 20, true), at(3, 12, true)), 'of two free arrows the nearest wins');
  check(fires(1, at(1, 6, true), at(2, 5.9, true)) === false && fires(2, at(1, 6, true), at(2, 5.9, true)), 'also when both are close');
  check(tap(at(1, 23, false), at(2, 25, true)).id === -1, 'a touch far from everything does nothing');
  const unsure = tap(at(1, 1, false), at(2, UNSURE_PX - 1, true));
  check(unsure.id === 1 && unsure.alt === 2 && unsure.ask === true, 'a free arrow a little farther: unclear, nothing is lost, the game asks');
  check(fires(1, at(1, 1, false), at(2, UNSURE_PX + 2, true)), 'a free arrow far away: the blocked arrow was meant');
  const two = tap(at(1, 5, false), at(2, 9, false));
  check(two.alt === 2 && !two.ask, 'between two blocked arrows: unclear, always for free');
  check(fires(2, at(1, 2, false, true), at(2, 18, true)), 'a mystery arrow does not take the touch from a free one');
  check(fires(1, at(1, 2, false, true), at(2, 27, true)), 'else the mystery arrow wobbles');
  // On big cells there is no doubt about a touch right on an arrow.
  check(chooseTap([{ id: 1, body: 0.05, head: 9, free: false }, { id: 2, body: 0.5, head: 9, free: true }], 0.6, 56).id === 1, 'big cells: a touch right on a blocked arrow is that arrow');
}

// ---- the first board -----------------------------------------------------------------------------
{
  const save = (o: object): Save => mergeSave(o as Partial<Save>);
  check(brandNew(save({ born: BORN_3 }), true), 'no save: a brand-new player (4.0.2: he starts on level 1)');
  check(brandNew(save({ born: BORN_3, level: 1 }), false), 'left before the end of the first board: brand new again');
  check(!brandNew(save({ born: 21, level: 1 }), false), 'a save of 2.1 goes home, never back to the start');
  check(!brandNew(save({ level: 1, stars: { '1': 2 }, wins: 1, born: BORN_3 }), false), 'one level won: home');
  check(!brandNew(save({ level: 1, pics: { '1': 3 }, born: BORN_3 }), false), 'the heart is painted: home');
  check(!brandNew(save({ level: 57, wins: 56 }), false), 'an old player: home');
  check(needLevel(HEART) === 1 && [2, 3, 4, 5, 6, 60].map(needLevel).join() === '5,7,9,12,15,177', 'the heart is open from the start, the others open as before');

  // What comes after a level.
  const grownUp = { g: 3 as const, at: Date.now() }; // 5.0: he has said how old he is
  const up = (n: number, pics: object, more: object = {}) => save({ born: BORN_3, level: n + 1, wins: n, pics, age: grownUp, ...more });
  const heart = { '1': 3 };
  check(comesNext(up(4, heart), 4, 5) === 2, 'after level 4 the second picture comes by itself');
  check([1, 2, 3, 5].every((n) => comesNext(up(n, heart), n, n + 1) === 0), 'after the other levels the next level');
  check(comesNext(up(6, heart), 6, 7) === 0 && pointsAt(up(6, heart), 6, 7) === 2, 'who left the second one for later is only pointed at a new one');
  check(comesNext(up(6, { '1': 3, '2': 1 }), 6, 7) === 3, 'who paints them all gets the next one');
  check(comesNext(up(4, heart), 5, 5) === 0 && pointsAt(up(4, heart, { seen: { picAsk: true } }), 5, 5) === 0, 'an old level played again leads nowhere');
  check(comesNext(save({ born: 21, level: 3, wins: 2 }), 2, 3) === HEART, 'a beginner of 2.1 meets the heart');
  // 4.0.2: the first minute: level 1, level 2, then the heart by itself
  check(comesNext(up(1, {}), 1, 2) === 0 && pointsAt(up(1, {}), 1, 2) === 0, '4.0.2: after level 1 comes level 2, not the heart, and nothing points at it yet');
  check(comesNext(up(2, {}), 2, 3) === HEART, '4.0.2: after level 2 the heart comes by itself');
  check(comesNext(up(3, {}), 3, 4) === HEART && comesNext(up(3, {}, { seen: { picAsk: true } }), 3, 4) === HEART, '4.0.2: who has not painted it yet meets it after level 3, also when it had come once already (he left at that moment)');
  check(comesNext(up(3, {}, { seen: { picAsk: true, picLater: true } }), 3, 4) === 0 && comesNext(up(5, {}, { seen: { picLater: true } }), 5, 6) === 0, '4.0.2: who has said « later » himself is not sent there again');
  check(comesNext(up(4, {}), 4, 5) === HEART && comesNext(up(5, {}), 5, 6) === HEART && comesNext(up(6, {}), 6, 7) === 0, '4.0.2: it comes up to level 5, never later by this rule');
  check(comesNext(up(4, { 1: 3 }), 4, 5) === 2, '4.0.2: the heart painted: after level 4 the second picture comes');
  check(comesNext(save({ level: 58, wins: 57 }), 57, 58) === 0 && pointsAt(save({ level: 58, wins: 57 }), 57, 58) === 1, 'a player from before the pictures is pointed at them once');
  check(pointsAt(save({ level: 59, wins: 58, seen: { picAsk: true } as Save['seen'] }), 58, 59) === 0, 'and only once');

  // 5.0: how old a player is. Only the group is kept; nobody who is a child, or has not said it, has anything to do with advertisements.
  const day = (y: number, m = 6, d = 15) => new Date(y, m - 1, d);
  check(groupOf(2014, day(2026)) === 1 && groupOf(2013, day(2026)) === 1 && groupOf(2012, day(2026)) === 2 && groupOf(2010, day(2026)) === 2 && groupOf(2009, day(2026)) === 3 && groupOf(1985, day(2026)) === 3, 'age: the lower of the two possible ages counts');
  check(groupOf(2026, day(2026)) === 1 && groupOf(2027, day(2026)) === 0 && groupOf(1890, day(2026)) === 0 && groupOf(0) === 0 && groupOf(19) === 0 && groupOf(NaN) === 0, 'age: only years that can be');
  check(groupOf(2528, day(2026)) === 3 && groupOf(2560, day(2026)) === 1 && groupOf(2300, day(2026)) === 0, 'age: the calendar of Thailand');
  const now = 1.8e12;
  const aged = (g: 0 | 1 | 2 | 3, ago = 0) => save({ age: { g, at: now - ago } });
  check(ageGroup(aged(3, 9e11), now) === 3 && ageGroup(aged(1, 3e10), now) === 1 && ageGroup(aged(1, 3.2e10), now) === 0 && ageGroup(aged(2, 3.2e10), now) === 0, 'age: the young are asked again after a year');
  check(ageGroup(save({}), now) === 0 && !ageAsks(save({}), AGE_AFTER_WINS - 1, now) && ageAsks(save({}), AGE_AFTER_WINS, now) && AGE_AFTER_WINS < CONSENT_AFTER_WINS - 1, 'age: asked once, before the ads could wake up');
  check(!ageAsks(aged(0, 3e6), 20, now) && ageAsks(aged(0, 9e7), 20, now) && !ageAsks(aged(1), 20, now) && !ageAsks(aged(3), 20, now), 'age: closed without an answer: again on another day');
  check(mergeSave({ age: { g: 7, at: 1 } } as unknown as Partial<Save>).age === null && mergeSave({ age: { g: 2, at: 5 } } as Partial<Save>).age?.g === 2, 'age: only what can be is read back');
  for (const g of [0, 1] as const) {
    const s = save({ wins: 60, ads: { since: 60, lastAt: 0 }, age: g ? { g, at: Date.now() } : null });
    check(!adsMayWake(s) && !mayAsk(s) && !adDue(s, 1e12), g ? 'a child: no question of Google, no ads, ever' : 'nobody knows: no question of Google, no ads');
  }

  // Consent and ads.
  check(CONSENT_AFTER_WINS === 6 && ADS_AFTER_WINS === 8, 'the question after level 6, the first ad after level 8');
  check(!adsMayWake(up(4, heart)) && adsMayWake(up(5, heart)) && !mayAsk(up(5, heart)) && mayAsk(up(6, heart)), 'the question gets ready after level 5 and is asked after level 6');
  const ad = (wins: number, since: number, ago: number) => adDue(save({ wins, age: grownUp, ads: { since, lastAt: 1e12 - ago } }), 1e12);
  check(!ad(7, 7, 1e9) && ad(8, 3, 1e9), 'no ad before eight levels are won');
  check(!ad(30, 2, 1e9) && !ad(30, 3, ADS_GAP_MS) && ad(30, 3, ADS_GAP_MS + 1), 'then one every three wins and two minutes at most');
  // 4.0: a level won in 3D counts like a flat one (someone who only plays in 3D has no flat win at all)
  const d3 = (pure: number, family: number) => ({ pure: { level: pure, stars: {} }, family: { level: family, stars: {} } });
  const in3d = (wins: number, pure: number, family: number, since: number) => save({ wins, age: grownUp, d3: d3(pure, family), ads: { since, lastAt: 0 } });
  check(wonAll(in3d(0, 1, 1, 0)) === 0 && wonAll(in3d(2, 4, 3, 0)) === 7 && wonAll(save({ wins: 5 })) === 5, 'levels won: flat and 3D together');
  check(!adDue(in3d(0, 5, 4, 3), 1e12) && adDue(in3d(0, 5, 5, 3), 1e12) && adDue(in3d(3, 6, 1, 3), 1e12), '3D only: the first ad after eight levels, like everybody');
  check(!adDue(in3d(0, 20, 1, 2), 1e12), '... and then one every three wins');
  check(!adsMayWake(in3d(0, 3, 3, 0)) && adsMayWake(in3d(0, 4, 3, 0)) && !mayAsk(in3d(0, 4, 3, 0)) && mayAsk(in3d(0, 4, 4, 0)), '3D only: the question comes at the same moment');
}

// ---- one key for everything one hears --------------------------------------------------------------
{
  // An audio context that plays nothing and writes down the pitch of every oscillator.
  const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const pc = (f: number) => ((Math.round(12 * Math.log2(f / 261.6256)) % 12) + 12) % 12;
  class Param {
    seen: number[] = [];
    private v = 0;
    set value(x: number) { this.v = x; this.seen.push(x); }
    get value(): number { return this.v; }
    setValueAtTime(x: number) { this.value = x; return this; }
    exponentialRampToValueAtTime(x: number) { this.value = x; return this; }
    linearRampToValueAtTime(x: number) { this.value = x; return this; }
    setTargetAtTime() { return this; }
    cancelScheduledValues() { return this; }
  }
  class Node {
    to: unknown[] = [];
    [k: string]: unknown;
    frequency = new Param(); gain = new Param(); detune = new Param(); Q = new Param(); pan = new Param(); delayTime = new Param();
    threshold = new Param(); knee = new Param(); ratio = new Param(); attack = new Param(); release = new Param();
    connect(x: unknown) { this.to.push(x); return x; }
    disconnect() {} start() {} stop() {}
  }
  const listen = () => {
    const osc: Node[] = [];
    const make = () => new Node();
    const ctx: Record<string, unknown> = { currentTime: 0, sampleRate: 8000, state: 'running', destination: new Node() };
    for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'StereoPanner', 'Delay', 'BufferSource', 'Convolver', 'WaveShaper']) ctx['create' + k] = make;
    ctx.createOscillator = () => { const o = new Node(); osc.push(o); return o; };
    ctx.createBuffer = (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) });
    // The modulator of a bell shapes its tone; it is not a note.
    const notes = () => {
      const out = new Set<number>();
      for (const o of osc) if (!o.to.some((g) => g instanceof Node && g.to.some((x) => x instanceof Param))) for (const f of o.frequency.seen) out.add(pc(f));
      return [...out].sort((a, b) => a - b);
    };
    return { ctx, notes };
  };
  const names = (s: number[]) => s.map((n) => NAMES[n]).join(' ');
  const rubs = (a: number[], b: number[]) => a.reduce((n, x) => n + b.filter((y) => [1, 11].includes((x - y + 12) % 12)).length, 0);
  /** Every sound of a board that has a pitch. */
  const effects = (root: number, minor: boolean, score: Score | null) => {
    const l = listen();
    const s = new Sfx() as unknown as Record<string, (...a: number[]) => void> & { ctx: unknown; master: unknown; box: { score: Score | null }; setKey(r: number, m: boolean): void };
    s.ctx = l.ctx;
    s.master = new Node();
    s.box.score = score;
    s.setKey(root, minor);
    if (!score) {
      for (let i = 0; i < 15; i++) s.note(i);
      for (let i = 0; i <= 20; i++) s.paint(i / 20, i);
      for (const k of [1, 2, 3]) s.combo(k);
      for (const k of ['win', 'gather', 'picture', 'bump', 'cleared', 'timeUp'] as const) s[k]();
      s.count(0); s.count(1); s.clockTick(0); s.clockTick(1);
    }
    for (const k of ['click', 'knock', 'hint', 'fail', 'lock', 'opened', 'reveal', 'defuse'] as const) s[k]();
    for (const k of [1, 2, 3]) s.tick(k);
    return l.notes();
  };
  const table: string[] = [];
  const row = (...c: string[]) => table.push('| ' + c.join(' | ') + ' |');
  row('board', 'key', 'notes of the music', 'notes of arrows, wins, small sounds', 'dissonant pairs');
  row('---', '---', '---', '---', '---');
  let bad = 0;
  const moods: [string, string][] = Array.from({ length: WORLDS.length }, (_, i) => ['w' + (i + 1), 'world ' + (i + 1)] as [string, string]);
  moods.push(['daily', 'daily'], ['winter', 'winter daily'], ['rush', 'Blitz'], ['home', 'pictures']);
  for (const [key, name] of moods) {
    const m = moodOf(key);
    const l = listen();
    const e = new Engine(l.ctx as unknown as BaseAudioContext, 7);
    e.mood = m;
    e.schedule(260); // a hundred bars and more: every chord, every step of the melody
    const music = l.notes();
    const own = effects(m.root, m.minor, null);
    const n = rubs(music, own);
    bad += n;
    check(music.length >= 5 || key === 'winter', `${name}: the music plays all its notes (${names(music)})`);
    check(n === 0, `${name}: nothing rubs against the music (${names(music)} / ${names(own)})`);
    row(name, NAMES[pc(m.root)] + (m.minor ? ' minor' : ''), names(music), names(own), String(n));
  }
  check(bad === 0, 'without melodies: no dissonant pair on any board');
  // With melodies the music of the world is silent: under the tune lie its own tonic and fifth, and the small sounds keep to its key.
  const tuned: string[] = [];
  tuned.push('| board | tune | key | tonic and fifth | small sounds | dissonant pairs |', '| --- | --- | --- | --- | --- | --- |');
  const withTune = (name: string, score: Score) => {
    const home = homeOf(score.tune);
    const bed = [home, (home + 7) % 12];
    const m = moodOf('w1');
    const own = effects(m.root, m.minor, score);
    const n = rubs(bed, own);
    check(n === 0, `${name}: the small sounds keep to the key of ${score.tune.id} (${names(own)})`);
    tuned.push(`| ${name} | ${score.tune.id} | ${NAMES[home]}${score.tune.key.endsWith('m') ? ' minor' : ''} | ${names(bed)} | ${names(own)} | ${n} |`);
  };
  for (const t of TUNES) withTune('levels, pictures, dailies', arrange(t, 20));
  // Winter boards (18 December to 1 January) end on the last note of their tune, with melodies.
  let winter = 0;
  const seen = new Set<string>();
  for (let k = 0; k < 40; k++) {
    const d = new Date(Date.UTC(2026, 11, 10 + k));
    const day = dayIndex(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    if (!winterDay(day)) continue;
    winter++;
    const l = makeDaily(day, true);
    const tune = tuneOfDay(day, l.shape);
    const s = arrange(tune, l.arrows.length);
    const last = s.notes[s.notes.length - 1];
    const end = read(tune, s.form).notes;
    check(s.from[l.arrows.length] === s.notes.length && s.from[l.arrows.length - 1] < s.notes.length, `winter day ${day}: the last arrow plays the last note`);
    check(last.midi === end[end.length - 1].midi && ((last.midi % 12) + 12) % 12 === homeOf(tune), `winter day ${day}: which is the last one of ${tune.id}, its tonic`);
    if (!seen.has(tune.id)) withTune('winter ' + l.shape, s);
    seen.add(tune.id);
  }
  const carols = ['tannenbaum', 'bells', 'halls'].filter((id) => seen.has(id)).length;
  check(winter === 15 && carols === 3 && seen.has('auld'), `winter boards (${winter}): three carols at Christmas, then the tunes of the day and the song of the new year (${[...seen].join(', ')})`);
  if (process.env.TABLE) console.log(['Melodies off', '', ...table, '', 'Melodies on', '', ...tuned].join('\n'));
}

console.log(`${checks - failures}/${checks} flow checks`);
if (failures) process.exit(1);
