// 3.0: musical cards. A card is a board whose arrows spell a friend's name; every arrow plays the next bite of the
// song of the occasion, and at the end a clay toy wakes up and says the wish. Everything stands in the link: there is
// no server and no account. This file knows the link, the name, the board and the song; the screens are in cards-ui.ts.
//
// The same card gives the same board on every phone: nothing here is random and nothing depends on the language of
// the reader.

import { Board } from './board';
import { LETTERS, SIGNS, VEILED } from './cards-data';
import { generateOnce } from './gen';
import { PICTURE_COLORS, PICTURE_ROWS } from './pictures-data';
import type { Picture } from './pictures';
import { RNG, hash32 } from './rng';
import type { Level } from './types';

export type Occasion = 'birthday' | 'newyear' | 'thinking' | 'thanks' | 'luck';

export interface Card {
  occasion: Occasion;
  /** Name of the friend, as it was typed. */
  to: string;
  /** Name of the sender, '' when they did not say. */
  from: string;
  /** Key of the toy that waits inside. */
  toy: string;
  /** The year that begins (New Year only, else 0). */
  year: number;
}

export interface OccasionInfo {
  emoji: string;
  /** Its song (tunes.ts). */
  song: string;
  /** Its landscape: assets/worlds/<scene>.webp, and <scene>-day.webp for the light theme. It need not be a world of the game. */
  scene: string;
  /** Always at night, whatever the theme: its sky is for fireworks. */
  night?: boolean;
  /** Whose colours stand there until the landscape is loaded, and what floats in the air ('winter' or a world of worlds.ts). */
  world: string;
  /** Colours of the letters, one after another (pictures-data.ts). */
  colors: string;
  /** Sign for names that the board cannot spell (cards-data.ts, or a picture of the album), and the small one under a short name. New Year: the year. */
  sign: string;
  small: string;
  /** Six toys to choose from; the first one is the suggestion. */
  toys: readonly string[];
}

/** Order in the link: never change it, only add at the end. */
export const OCCASIONS: readonly Occasion[] = ['birthday', 'newyear', 'thinking', 'thanks', 'luck'];

export const INFO: Readonly<Record<Occasion, OccasionInfo>> = {
  birthday: { emoji: '🎂', song: 'birthday', scene: 'candy', world: 'candy', colors: 'pyIhaX', sign: 'cake', small: 'cake2', toys: ['cake', 'teddy', 'cupcake', 'gift', 'unicorn', 'icecream'] },
  newyear: { emoji: '🎆', song: 'auld', scene: 'newyear', night: true, world: 'winter', colors: 'yeIpha', sign: 'star', small: '', toys: ['penguin', 'snowman', 'rocket', 'clover', 'crown', 'unicorn'] },
  thinking: { emoji: '❤️', song: 'lullaby', scene: 'blossom', world: 'blossom', colors: 'epaLXI', sign: 'heart', small: 'heart2', toys: ['heart', 'teddy', 'owl', 'koala', 'rose', 'catface'] },
  thanks: { emoji: '🙏', song: 'joy', scene: 'meadow', world: 'meadow', colors: 'yaehpI', sign: 'star', small: 'star2', toys: ['sunflower', 'tulip', 'bee', 'dogface', 'strawberry', 'heart'] },
  luck: { emoji: '🍀', song: 'saints', scene: 'rainbow', world: 'rainbow', colors: 'hyqgaI', sign: 'clover', small: 'clover2', toys: ['clover', 'ladybug', 'trophy', 'rocket', 'lion', 'frog'] },
};

/** Every toy that can wait in a card. Order in the link: never change it, only add at the end. */
export const TOYS: readonly string[] = (
  'heart fox watermelon bee whale rocket crown catface strawberry tulip fish car trophy panda donut mushroom turtle ufo snowman frog ' +
  'cherries ladybug crab house gift koala burger cactus octopus train teddy rabbit icecream sunflower penguin plane bell dogface cupcake rose ' +
  'sailboat bus santa unicorn avocado palm dolphin camera tree lion leaf shell tractor cake owl pineapple clover ship castle gem ' +
  'apple robot mug ghost teapot soccer sock pumpkin'
).split(' ');

/** The year of a New Year card sent today: from July on, the one that is coming. */
export function cardYear(d: Date = new Date()): number {
  return d.getFullYear() + (d.getMonth() >= 6 ? 1 : 0);
}

/**
 * The occasions of the season, the one that fits today first: New Year from December to 10 January (it is still
 * there until the end of January), thinking of you in the first two weeks of February.
 */
export function occasionsOn(d: Date = new Date()): Occasion[] {
  const m = d.getMonth();
  const day = d.getDate();
  const rest: Occasion[] = ['birthday', 'thinking', 'thanks', 'luck'];
  if (m === 11 || (m === 0 && day <= 10)) return ['newyear', ...rest];
  if (m === 0) return [...rest, 'newyear'];
  if (m === 1 && day <= 14) return ['thinking', 'birthday', 'thanks', 'luck'];
  return rest;
}

/** The first days of January: the card stands on the first place of the home screen. */
export function cardsFirst(d: Date = new Date()): boolean {
  return (d.getMonth() === 11 && d.getDate() >= 28) || (d.getMonth() === 0 && d.getDate() <= 10);
}

// ---- names -----------------------------------------------------------------------------------------------------------

/** Letters of a name, without the spaces, hyphens and apostrophes between them. */
export const MAX_LETTERS = 12;
/** The same limit in units of the link (accents and vowel signs of some scripts are characters of their own). */
const MAX_UNITS = 30;

/**
 * What may stand on a card: letters of any script with their marks, single spaces, hyphens and apostrophes between
 * them, two digits at most (no telephone number), no full stop (no address). Too long: cut after twelve letters.
 */
export function cleanName(raw: string): string {
  const text = String(raw).normalize('NFC').replace(/[\u2018\u2019\u02BC`´]/g, "'").replace(/[\u2010-\u2015\u2212]/g, '-');
  let out = '';
  let letters = 0;
  let digits = 0;
  for (const c of text) {
    if (/\p{N}/u.test(c)) {
      if (!/[0-9]/.test(c) || ++digits > 2) continue;
    } else if (/[\p{M}\u200C\u200D]/u.test(c)) {
      if (!out) continue;
    } else if (/[\s'-]/.test(c)) {
      // One sign between two letters, not more.
      if (!out || /[ '-]$/.test(out)) continue;
      if (out.length < MAX_UNITS) out += c === "'" || c === '-' ? c : ' ';
      continue;
    } else if (!/\p{L}/u.test(c)) continue;
    if (/[\p{L}\p{N}]/u.test(c) && ++letters > MAX_LETTERS) break;
    if (out.length + c.length > MAX_UNITS) break;
    out += c;
  }
  return out.replace(/[ '\-\u200C\u200D]+$/, '');
}

/** What somebody means with n1gg3r, P-U-T-E or fuuuck. */
function plain(s: string): string {
  const leet: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };
  return s
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/[0-9]/g, (d) => leet[d] ?? '')
    .replace(/(.)\1+/gu, '$1');
}
let block: Set<string> | null = null;

/** This name is one of the worst insults: it does not go on a card. */
export function rude(name: string): boolean {
  if (!block) block = new Set(VEILED.split(' ').map((w) => plain([...w].map((c) => String.fromCharCode(c.charCodeAt(0) - 1)).join(''))));
  const p = plain(name);
  if (block.has(p)) return true;
  for (const w of block) if (w.length >= 6 && p.indexOf(w) >= 0) return true;
  return false;
}

// ---- the link --------------------------------------------------------------------------------------------------------

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VERSION = 1;
const YEAR_0 = 2020;

/** A name in bytes: one byte a letter when all of them stand on the same page of Unicode, else two. */
function packName(s: string): number[] {
  const units = [...Array(s.length).keys()].map((i) => s.charCodeAt(i));
  const page = units.length ? units[0] >> 8 : 0;
  const mode = units.every((u) => u < 256) ? 0 : units.every((u) => u >> 8 === page) ? 1 : 2;
  const out = [(s.length << 2) | mode];
  if (mode === 1) out.push(page);
  for (const u of units) {
    if (mode === 2) out.push(u >> 8);
    out.push(u & 255);
  }
  return out;
}

/** Two check bytes; they also choose the veil over the rest, so that nobody reads the name in the address. */
function check(body: readonly number[]): number {
  return hash32(0xca2d, body.length, ...body) & 0xffff;
}
function veil(bytes: readonly number[], key: number): number[] {
  const rng = new RNG(hash32(key, 0xf1e7));
  return bytes.map((b) => b ^ rng.int(256));
}

/** The code of a card: letters, digits, - and _ (about 20 of them for short names). */
export function encodeCard(c: Card): string {
  const from = cleanName(c.from);
  const occ = OCCASIONS.indexOf(c.occasion);
  const body = [(VERSION << 5) | (occ << 1) | (from ? 1 : 0), Math.max(0, TOYS.indexOf(c.toy))];
  if (c.occasion === 'newyear') body.push((c.year || cardYear()) - YEAR_0);
  body.push(...packName(cleanName(c.to)));
  if (from) body.push(...packName(from));
  const key = check(body);
  const bytes = [key >> 8, key & 255, ...veil(body, key)];
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const len = Math.min(4, bytes.length - i + 1);
    for (let k = 0; k < len; k++) out += ABC[(n >> (18 - 6 * k)) & 63];
  }
  return out;
}

function unpack(code: string): Card | null {
  if (code.length < 8 || code.length > 180 || code.length % 4 === 1) return null;
  const bytes: number[] = [];
  let bits = 0;
  let n = 0;
  for (const c of code) {
    const v = ABC.indexOf(c);
    if (v < 0) return null;
    n = ((n << 6) | v) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((n >> bits) & 255);
    }
  }
  const key = (bytes[0] << 8) | bytes[1];
  const body = veil(bytes.slice(2), key);
  if (check(body) !== key || body[0] >> 5 !== VERSION) return null;
  const occasion = OCCASIONS[(body[0] >> 1) & 15];
  const toy = TOYS[body[1]];
  if (!occasion || !toy) return null;
  let at = 2;
  const year = occasion === 'newyear' ? YEAR_0 + body[at++] : 0;
  const name = (): string => {
    const head = body[at++] ?? 0;
    const mode = head & 3;
    const page = mode === 1 ? body[at++] : 0;
    let s = '';
    for (let i = head >> 2; i > 0; i--) s += String.fromCharCode(((mode === 2 ? body[at++] : page) << 8) | body[at++]);
    return s;
  };
  const to = name();
  const from = body[0] & 1 ? name() : '';
  // Somebody built this code by hand: the rules for names hold all the same.
  if (at !== body.length || !to || cleanName(to) !== to || cleanName(from) !== from || rude(to) || rude(from)) return null;
  return { occasion, to, from, toy, year };
}

/**
 * The card of a code, or null when it is broken. A - or _ that a messenger put behind the link is left out, and one that
 * it left off is put back: some end the link they make at the last letter or digit.
 */
export function decodeCard(code: string): Card | null {
  return unpack(code) ?? (/[-_]$/.test(code) ? unpack(code.replace(/[-_]{1,2}$/, '')) : null) ?? unpack(code + '-') ?? unpack(code + '_');
}

/** The code of a card in an address: null when there is none at all, '' when it is empty or cannot be one. */
export function cardInUrl(url: string): string | null {
  const m = /[?&#]card=([^&#\s]*)/.exec(url);
  return m ? (/^[A-Za-z0-9_-]*/.exec(m[1]) as RegExpExecArray)[0] : null;
}

// ---- the board -------------------------------------------------------------------------------------------------------

/** Letters of other alphabets that look like one of LETTERS. */
const SAME: Readonly<Record<string, string>> = (() => {
  const out: Record<string, string> = {};
  const pairs = 'АAВBЕEКKМMНHОOРPСCТTХXІIЈJЅSЗ3ΑAΒBΓГΕEΖZΗHΙIΚKΜMΝNΟOΠПΡPΤTΥYΦФΧXÐĐıIҐГŊNҒГҚKҢHҰYҮYӘƏӨΘҺH';
  for (let i = 0; i < pairs.length; i += 2) out[pairs[i]] = pairs[i + 1];
  return out;
})();

/** Marks above a letter, on two rows ('4' and '5': for letters of that width), and below it. The keys are Unicode combining marks. */
const ABOVE: Readonly<Record<string, readonly [string, string]>> = {
  '\u0300': ['XX../.XX.', '.XX../..XX.'], '\u0301': ['.XX./XX..', '..XX./.XX..'], '\u0302': ['XXXX/X..X', 'XXXXX/X...X'], '\u0303': ['XXX./..XX', '.XXX./...XX'],
  '\u0304': ['..../XXXX', '...../XXXXX'], '\u0306': ['X..X/XXXX', 'X...X/XXXXX'], '\u0307': ['..../.XX.', '.XX../.XX..'], '\u0308': ['X..X/X..X', 'X...X/X...X'],
  '\u0309': ['.XX./XX..', '..XX./.XX..'], '\u030A': ['.XX./.XX.', '.XXX./.XXX.'], '\u030B': ['X..X/X..X', 'X...X/X...X'], '\u030C': ['X..X/XXXX', 'X...X/XXXXX'],
};
const BELOW: Readonly<Record<string, readonly [string, string]>> = {
  '\u0323': ['..../.XX.', '...../.XXX.'], '\u0326': ['..X./.XX.', '..X../.XX..'], '\u0327': ['..X./.XX.', '..X../.XX..'], '\u0328': ['...X/..XX', '....X/...XX'],
};

interface Glyph {
  w: number;
  body: string[];
  above: string[] | null;
  below: string[] | null;
}

function glyph(c: string): Glyph | null {
  const [base, ...marks] = c.normalize('NFD').toUpperCase();
  const shape = LETTERS[SAME[base] ?? base];
  if (!shape) return null;
  const body = shape.split('/');
  const w = body[0].length;
  // Greek capitals drop their accents. A letter of three cells (I) is as wide as its accent.
  const greek = base >= '\u0370' && base < '\u0400';
  const top = marks.find((m) => ABOVE[m] && (!greek || m === '\u0308'));
  const low = marks.find((m) => BELOW[m]);
  const fit = (m: string | undefined, from: Readonly<Record<string, readonly [string, string]>>): string[] | null => (m ? from[m][w === 4 ? 0 : 1].split('/') : null);
  const above = fit(top, ABOVE);
  const below = fit(low, BELOW);
  const wide = above || below ? Math.max(w, w === 4 ? 4 : 5) : w;
  const side = '.'.repeat((wide - w) >> 1);
  return { w: wide, body: body.map((r) => (side + r).padEnd(wide, '.')), above, below };
}

/** The letters of a name as shapes, with null for a space; or null when one of them cannot be drawn. */
function shapes(name: string): (Glyph | null)[] | null {
  const out: (Glyph | null)[] = [];
  // One unit for each letter with its marks.
  for (const c of name.normalize('NFC').toUpperCase().normalize('NFD').match(/\P{M}\p{M}*/gu) ?? []) {
    if (c === ' ' || c === "'") {
      if (c === ' ') out.push(null);
      continue;
    }
    const g = glyph(c);
    if (!g) return null;
    out.push(g);
  }
  return out;
}

/** The board can spell this name: Latin with accents, Cyrillic, Greek. Else it shows the sign of the occasion. */
export function spells(name: string): boolean {
  return shapes(name) !== null;
}

const SPACE = 2;
/** Widest single line (27: MAMAN and MAMMA stay whole), widest line of two (cells), and the most cells of a board. */
const ONE = 27;
const TWO = 26;
const MOST = 152;

const lineWidth = (l: readonly (Glyph | null)[], gap: number): number => l.reduce((n, g) => n + (g ? g.w : SPACE), 0) + Math.max(0, l.length - 1) * gap;
const trim = (l: (Glyph | null)[]): (Glyph | null)[] => l.slice(l[0] ? 0 : 1, l[l.length - 1] ? undefined : -1);

/** Lines of a name: one when it fits, else two (three for the widest) that are about as long, broken at a space or a hyphen if there is one near the middle. */
function linesOf(all: (Glyph | null)[], name: string): (Glyph | null)[][] {
  if (lineWidth(all, 1) <= ONE) return [all];
  const chars = [...name.toUpperCase().normalize('NFD').matchAll(/\P{M}\p{M}*/gu)].map((m) => m[0]).filter((c) => c !== "'");
  let best: (Glyph | null)[][] = [all];
  let least = Infinity;
  const score = (ls: (Glyph | null)[][], cuts: number[]): void => {
    const ws = ls.map((l) => lineWidth(l, 1));
    let v = Math.max(...ws) + 0.1 * (Math.max(...ws) - Math.min(...ws)) + (Math.max(...ws) > TWO ? 100 : 0) + (ls.length > 2 ? 40 : 0);
    for (const c of cuts) if (chars[c] === ' ' || chars[c - 1] === '-') v -= 7;
    if (v < least - 1e-9) {
      least = v;
      best = ls;
    }
  };
  for (let i = 1; i < all.length; i++) {
    score([trim(all.slice(0, i)), trim(all.slice(i))], [i]);
    for (let j = i + 1; j < all.length; j++) score([trim(all.slice(0, i)), trim(all.slice(i, j)), trim(all.slice(j))], [i, j]);
  }
  return best;
}

/** Rows of colour letters ('.': nothing) of a line of letters. */
function draw(line: readonly (Glyph | null)[], gap: number, colors: string, first: number): string[] {
  const up = line.some((g) => g && g.above) ? 3 : 0;
  const down = line.some((g) => g && g.below) ? 2 : 0;
  const w = lineWidth(line, gap);
  const rows = Array.from({ length: up + 7 + down }, () => new Array<string>(w).fill('.'));
  let x = 0;
  let k = first;
  for (const g of line) {
    if (!g) {
      x += SPACE + gap;
      continue;
    }
    const color = colors[k++ % colors.length];
    const put = (part: readonly string[], y: number) => part.forEach((r, dy) => [...r].forEach((c, dx) => c === 'X' && (rows[y + dy][x + dx] = color)));
    put(g.body, up);
    if (g.above) put(g.above, 0);
    if (g.below) put(g.below, up + 7);
    x += g.w + gap;
  }
  return rows.map((r) => r.join(''));
}

const cellsOf = (rows: readonly string[]): number => rows.reduce((n, r) => n + r.replace(/\./g, '').length, 0);
const signRows = (key: string): string[] => {
  const rows = (SIGNS[key] ?? (PICTURE_ROWS.find((r) => r[0] === key) as readonly [string, string])[1]).split('/');
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.'));
};
const yearRows = (year: number, gap: number): string[] => draw([...String(year)].map((d) => glyph(d)), gap, 'yaya', 0);

/** One block under another, each in the middle. */
function stack(blocks: readonly string[][], between: number): string[] {
  const w = Math.max(...blocks.map((b) => b[0].length));
  const out: string[] = [];
  blocks.forEach((b, i) => {
    if (i) for (let k = 0; k < between; k++) out.push('.'.repeat(w));
    const left = (w - b[0].length) >> 1;
    for (const r of b) out.push(('.'.repeat(left) + r).padEnd(w, '.'));
  });
  return out;
}

/** Number of the picture of a card (pictures.ts): far away from the album and from the home demo. */
export const CARD_ID = -1000;

export interface CardPicture extends Picture {
  /** The arrows spell the name (false: they form the sign, and the name stands in the text). */
  spelled: boolean;
}

/** What the arrows of a card form: the name, with the sign of the occasion (New Year: the year) under it when there is room. */
export function cardPicture(c: Pick<Card, 'occasion' | 'to' | 'year'>): CardPicture {
  const info = INFO[c.occasion];
  const glyphs = shapes(c.to);
  let rows: string[];
  if (glyphs) {
    const lines = linesOf(glyphs, c.to);
    const wide = Math.max(...lines.map((l) => lineWidth(l, 2)));
    const gap = wide <= 19 ? 2 : 1;
    let k = 0;
    const blocks = lines.map((l) => {
      const b = draw(l, gap, info.colors, k);
      k += l.filter(Boolean).length;
      return b;
    });
    const name = stack(blocks, 2);
    const sign = c.occasion === 'newyear' ? yearRows(c.year, 1) : signRows(info.small);
    rows = cellsOf(name) + cellsOf(sign) <= MOST && name.length + sign.length <= 26 ? stack([name, sign], 2) : name;
  } else {
    rows = c.occasion === 'newyear' ? stack([signRows(info.sign), yearRows(c.year, 1)], 2) : signRows(info.sign);
  }
  const h = rows.length;
  const w = rows[0].length;
  const cells = new Uint8Array(w * h);
  const letters: string[] = [];
  let count = 0;
  rows.forEach((r, y) => {
    for (let x = 0; x < w; x++) {
      if (r[x] === '.') continue;
      let i = letters.indexOf(r[x]);
      if (i < 0) i = letters.push(r[x]) - 1;
      cells[y * w + x] = i + 1;
      count++;
    }
  });
  return { id: CARD_ID, key: 'card', page: -1, w, h, cells, colors: letters.map((l) => PICTURE_COLORS[l]), count, main: PICTURE_COLORS[info.colors[0]], hd: 1 + 1.2 / Math.max(w, h), spelled: !!glyphs };
}

/** Arrows of a card. */
export const FEWEST = 12;
export const MOST_ARROWS = 44;
const TRIES = 24;

/**
 * The board of a card: classic arrows on the cells of its picture. The best of a few boards built in solution order
 * (so each of them can be solved): no cell left bare if possible, no more arrows than the song needs, enough of them
 * free at the start for somebody who has never played.
 */
export function cardBoard(c: Pick<Card, 'occasion' | 'to' | 'year'>, pic: CardPicture = cardPicture(c)): Level {
  const mask = pic.cells.map((v) => (v ? 1 : 0));
  // The board depends on what it shows, not on how the name was typed.
  let seed = hash32(pic.w, pic.h, OCCASIONS.indexOf(c.occasion));
  for (let i = 0; i < mask.length; i++) if (mask[i]) seed = hash32(seed, i);
  let best: Level | null = null;
  let least = Infinity;
  for (let i = 0; i < TRIES; i++) {
    const level = generateOnce(
      { n: 0, w: pic.w, h: pic.h, shape: 'rect', difficulty: 'easy', lenMin: 6, lenMax: 14, freeTarget: 0.6, straight: 0.4, seed: 0, mask },
      hash32(seed, i),
    );
    const n = level.arrows.length;
    const board = new Board(level);
    const free = board.freeArrows().length / Math.max(1, n);
    const bare = pic.count - level.arrows.reduce((s, a) => s + a.cells.length, 0);
    const v = bare * 1.5 + (n < FEWEST ? (FEWEST - n) * 20 : 0) + (n > MOST_ARROWS ? (n - MOST_ARROWS) * 20 : 0) + Math.max(0, n - 22) * 0.25 + Math.max(0, 0.32 - free) * 12;
    if (v < least) {
      least = v;
      best = level;
    }
    if (v < 0.6) break;
  }
  const level = best as Level;
  level.pic = CARD_ID;
  return level;
}
