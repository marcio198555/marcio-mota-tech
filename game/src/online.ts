// 5.0: the duel against players anywhere in the world. This file knows the way there and back, nothing of the screen
// (mode-online.ts) and nothing of the rules of a duel (duel.ts).
//
// The two phones meet on a free server of Google (Firebase Realtime Database) through plain web requests; the kit of
// Google, which is ten times bigger than this file, is not needed. What goes there: a number that the server gives to every
// phone (no account, no name, no address), the number of an invented name (names.ts), the toy, the rank, and the arrows of
// the race. No words can be sent at all. What the server accepts stands in tools/online/rules.json.
//
//   v1/w        the one who waits at the moment, and where
//   v1/m/<0-1999>   a room for two: seats a and b, the number the boards come from, the arrows of both; used again later
//   v1/r/<0-399>    races of real players, for whoever finds nobody: the newest ones push the oldest ones out

import { PORTAL } from './links';

/** In the pages of game portals nothing may talk to another server. */
export const ONLINE = !PORTAL;

interface Ends {
  key: string;
  sign: string;
  again: string;
  drop: string;
  db: string;
  /** Where this phone keeps its number. */
  memory: string;
}
/** (This key is no secret: it only says which project is meant. The rules of the server decide what may be done.) */
const HOME: Ends = {
  key: 'AIzaSyB0BW4GA1K60O1Ua4rW-w4NN00QfZThTZw',
  sign: 'https://identitytoolkit.googleapis.com/v1/accounts:signUp',
  again: 'https://securetoken.googleapis.com/v1/token',
  drop: 'https://identitytoolkit.googleapis.com/v1/accounts:delete',
  db: 'https://fletch-online-default-rtdb.europe-west1.firebasedatabase.app/',
  memory: 'fletch.net.v1',
};

/** Tests: ?debug&net=PORT talks to tools/online/server.mjs on this machine; &as=2 is a second player in the same browser. */
function ends(): Ends {
  let e = HOME;
  try {
    const q = new URLSearchParams(location.search);
    if (!q.has('debug')) return e;
    const port = /^\d{2,5}$/.exec(q.get('net') ?? '');
    if (port) {
      const base = `http://127.0.0.1:${port[0]}`;
      e = { key: 'test', sign: `${base}/id/v1/accounts:signUp`, again: `${base}/tok/v1/token`, drop: `${base}/id/v1/accounts:delete`, db: `${base}/db/`, memory: 'fletch.net.test' };
    }
    const as = /^\w{1,8}$/.exec(q.get('as') ?? '');
    if (as) e = { ...e, memory: `${e.memory}.${as[0]}` };
  } catch {
    /* no address: the usual one */
  }
  return e;
}

const NOW = { '.sv': 'timestamp' };
const ROOMS = 2000;
const RACES = 400;
/** A ticket is renewed while somebody waits; older than this (ms) it is worth nothing. The rules say the same. */
const TICKET_MS = 12000;
const RENEW_MS = 4500;
/** Arrows that leave shortly after each other travel together. */
const SEND_MS = 110;
/** A sign of life when nothing else is sent. */
const BEAT_MS = 4000;
/**
 * The two words of two strangers who meet (ms). Who comes in waits less than a sign of life takes, so that somebody who
 * sits in his room without noticing is not taken for an answer. Who waited hears of it in time, and shorter than LEAD_MS.
 */
const ANSWER_MS = 3600;
const STAYED_MS = 6000;
/** From the moment the second one has come in to the start of the race: both see each other, then three, two, one. */
export const LEAD_MS = 6200;
/** ... and before another race of the same two. */
export const AGAIN_MS = 3600;

const pause = (ms: number): Promise<void> => new Promise((r) => window.setTimeout(r, ms));
const clock = (): number => performance.now();
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const word = (n: number): string => {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((v) => ABC[v & 63]).join('');
};

/** Counts how often the number of this phone has been erased: a Line that is older drops what it had. */
let forgotten = 0;

const kept = (e: Ends): string => {
  try {
    const m = JSON.parse(localStorage.getItem(e.memory) ?? 'null');
    return m && typeof m.r === 'string' ? m.r : '';
  } catch {
    return '';
  }
};

/** This phone has a number at the server. */
export const numbered = (): boolean => ONLINE && !!kept(ends());

/**
 * Erases that number at the server and then on the phone. False: the server could not be reached, and everything stays as
 * it was, so that it can be tried again (without the number here nobody could ever ask the server to erase it).
 */
export async function forget(): Promise<boolean> {
  const e = ends();
  const renew = kept(e);
  const post = async (url: string, how: RequestInit): Promise<{ code: number; data: any }> => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const stop = new AbortController();
    const timer = window.setTimeout(() => stop.abort(), 9000);
    try {
      const r = await fetch(`${url}?key=${e.key}`, { method: 'POST', cache: 'no-store', credentials: 'omit', signal: stop.signal, ...how });
      return { code: r.status, data: await r.json().catch(() => null) };
    } catch {
      return { code: 0, data: null };
    } finally {
      window.clearTimeout(timer);
    }
  };
  if (renew) {
    // a pass for this number first: the server erases only for somebody who shows one
    const r = await post(e.again, { body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: renew }) });
    const gone = (x: typeof r): boolean => x.code === 400 && /USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(String(x.data?.error?.message));
    if (!gone(r)) {
      if (r.code !== 200 || !r.data?.id_token) return false;
      const d = await post(e.drop, { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: r.data.id_token }) });
      if (d.code !== 200 && !gone(d)) return false;
    }
  }
  forgotten++;
  try {
    localStorage.removeItem(e.memory);
  } catch {
    /* there was nothing to keep it in */
  }
  return true;
}

/** No way to the server: no internet, or it is full. */
export class NoLine extends Error {}

export interface Answer {
  ok: boolean;
  /** 200, 401 (the rules say no), ... */
  code: number;
  data: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

/** The way to the server: who this phone is there, its clock, questions and listening. */
export class Line {
  /** The number of this phone. */
  uid = '';
  private readonly e = ends();
  private age = forgotten;
  private id = '';
  private until = 0;
  private renew = '';
  private offset = NaN;
  private best = Infinity;
  /** Since when every question has failed (0: it works). */
  private failing = 0;

  constructor() {
    this.renew = kept(this.e); // without one it gets a new number
  }

  // ---- who I am ---------------------------------------------------------------------------

  private signing: Promise<void> | null = null;

  /** Gets a pass from the server (good for an hour). */
  sign(): Promise<void> {
    return (this.signing ??= this.pass().finally(() => (this.signing = null)));
  }

  private async pass(): Promise<void> {
    if (this.age !== forgotten) {
      this.age = forgotten;
      this.uid = this.id = this.renew = '';
    }
    if (this.id && clock() < this.until - 300000) return;
    if (this.renew) {
      const r = await this.raw(`${this.e.again}?key=${this.e.key}`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: this.renew }) });
      if (r.ok && r.data?.id_token) return this.known(r.data.user_id, r.data.id_token, r.data.refresh_token, r.data.expires_in);
      if (r.code !== 400) throw new NoLine(); // (no way, or turned away: the number stays for another day)
      this.renew = ''; // the server has forgotten this number (it does so after a month)
    }
    const r = await this.raw(`${this.e.sign}?key=${this.e.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' });
    if (!r.ok || !r.data?.idToken) throw new NoLine();
    this.known(r.data.localId, r.data.idToken, r.data.refreshToken, r.data.expiresIn);
  }

  private known(uid: string, id: string, renew: string, seconds: string): void {
    this.uid = uid;
    this.id = id;
    this.renew = renew;
    this.until = clock() + Number(seconds) * 1000;
    try {
      localStorage.setItem(this.e.memory, JSON.stringify({ r: renew }));
    } catch {
      /* next time it gets a new number */
    }
  }

  // ---- questions ----------------------------------------------------------------------------

  private async raw(url: string, how: RequestInit, ms = 9000): Promise<Answer> {
    const late = new Promise<null>((r) => window.setTimeout(() => r(null), ms));
    try {
      const got = await Promise.race([fetch(url, { cache: 'no-store', credentials: 'omit', ...how }), late]);
      if (!got) return { ok: false, code: 0, data: null };
      const data = got.status === 204 ? null : await got.json().catch(() => null);
      return { ok: got.ok, code: got.status, data };
    } catch {
      return { ok: false, code: 0, data: null };
    }
  }

  private url(path: string, more = ''): string {
    return `${this.e.db}${path}.json?auth=${encodeURIComponent(this.id)}${more}`;
  }

  /** Reads, writes, changes or deletes something. (Everything but reading goes as a POST: a browser would ask the server twice otherwise.) */
  async ask(what: 'GET' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, more = '', last = false, again = false): Promise<Answer> {
    const from = clock();
    const r = await this.raw(
      this.url(path, (what === 'GET' ? '' : `&x-http-method-override=${what}`) + more),
      what === 'GET' ? {} : { method: 'POST', body: what === 'DELETE' ? '' : JSON.stringify(body), ...(last ? { keepalive: true } : {}) },
    );
    // the pass has run out (that is not the « no » of the rules): a new one, and the same once more
    const stale = r.code === 401 && typeof r.data?.error === 'string' && r.data.error !== 'Permission denied';
    if (stale && !again) {
      this.failing ||= from;
      this.until = 0;
      try {
        await this.sign();
        return this.ask(what, path, body, more, last, true);
      } catch {
        return r;
      }
    }
    // nothing came back, or the server turns everybody away (its free month is used up, too many, broken)
    const away = stale || !r.code || r.code >= 500 || [402, 403, 423, 429].includes(r.code);
    if (!away) this.failing = 0;
    else if (!this.failing) this.failing = from;
    const at = typeof r.data === 'number' ? r.data : r.data?.a?.at ?? r.data?.at;
    if (r.ok && what === 'PUT' && typeof at === 'number' && at > 1e12) this.set(from, clock(), at); // (a time, no other number)
    return r;
  }

  /** For how long nothing has got through (ms). */
  get dead(): number {
    return this.failing ? clock() - this.failing : 0;
  }

  // ---- the clock of the server ----------------------------------------------------------------

  /** The server wrote `at` somewhere between these two moments: the quicker the answer, the better we know its clock. */
  private set(from: number, to: number, at: number): void {
    const took = to - from;
    if (took > this.best * 1.15) return;
    this.best = Math.min(this.best, took);
    this.offset = at - (from + to) / 2;
  }

  /** The time of the server. */
  get time(): number {
    return clock() + (Number.isNaN(this.offset) ? Date.now() - clock() : this.offset);
  }

  /** A time of the server on the clock of this page (performance.now()). */
  here(at: number): number {
    return at - (this.time - clock());
  }

  // ---- listening ---------------------------------------------------------------------------------

  /** Tells everything that changes at a place, first of all what is there. Returns how to stop. */
  listen(path: string, news: (path: string, data: unknown, patch: boolean) => void, end: () => void): () => void {
    const es = new EventSource(this.url(path));
    let on = true;
    const stop = (): void => {
      on = false;
      es.close();
    };
    const take = (patch: boolean) => (e: Event): void => {
      if (!on) return;
      try {
        const m = JSON.parse((e as MessageEvent).data);
        news(m.path, m.data, patch);
      } catch {
        /* half a message: the next one brings it all */
      }
    };
    es.addEventListener('put', take(false));
    es.addEventListener('patch', take(true));
    for (const k of ['cancel', 'auth_revoked'])
      es.addEventListener(k, () => {
        if (!on) return;
        stop();
        end();
      });
    es.onerror = () => {
      if (on && es.readyState === 2) {
        stop();
        end();
      }
    };
    return stop;
  }
}

// ---- a room for two ------------------------------------------------------------------------------------------------

/** What one player shows of himself. */
export interface Who {
  /** Number of his invented name. */
  name: number;
  /** Number of his toy in the list of all toys (cards.ts). */
  toy: number;
  rank: number;
}

interface Seat {
  u: string;
  k: string;
  n: number;
  y: number;
  l: number;
  at: number;
  /** Last sign of life, he has left, the race he would like next, his last gesture. */
  h?: number;
  q?: boolean;
  r?: number;
  e?: number;
}
interface Table {
  a?: Seat;
  b?: Seat;
  d?: number;
  g?: Record<string, { a?: string; b?: string; at?: number } | null>;
}

const seat = (line: Line, me: Who, key: string): Record<string, unknown> => ({ u: line.uid, k: key, n: me.name, y: me.toy, l: me.rank, at: NOW });

/** What the screen of a duel needs of somebody far away (duel-ui.ts). */
export interface Wire {
  /** The start of the race for both, on the clock of this page. */
  readonly start: number;
  /** True for one of the two: who wins when both were equally fast. */
  readonly first: boolean;
  /** All his arrows so far. */
  heard(): string;
  /** All my arrows so far. */
  tell(all: string): void;
  /** For how long there has been no sign of him (ms). */
  quiet(): number;
  /** He has left. */
  gone(): boolean;
  /** It is my own connection that is dead. */
  cut(): boolean;
  /** His last gesture, once (-1: none). */
  mood(): number;
  react(k: number): void;
}

export class Room implements Wire {
  /** Which race of these two it is. */
  game = 0;
  private t: Table = {};
  private closed = false;
  private stop: (() => void) | null = null;
  private timer = 0;
  private last = clock();
  private wrote = clock();
  private want = '';
  private sent = '';
  private busy = false;
  private flying = 0;
  private moods = 0;
  private seen = -1;
  /** Who came in has heard the one who waited. */
  private sure = false;
  private waiting: { ok: () => boolean; done: (v: boolean) => void }[] = [];

  private constructor(
    private readonly line: Line,
    readonly slot: string,
    readonly role: 'a' | 'b',
    readonly key: string,
  ) {}

  /** A new room, with me in it. Null: no place was free (try again). */
  static async open(line: Line, me: Who): Promise<Room | null> {
    for (let i = 0; i < 4; i++) {
      const slot = String(Math.floor(Math.random() * ROOMS));
      const key = word(10);
      const r = await line.ask('PUT', `v1/m/${slot}`, { a: seat(line, me, key), d: Math.floor(Math.random() * 0xffffffff) });
      if (r.ok) return new Room(line, slot, 'a', key).enter();
      if (r.code !== 401) throw new NoLine();
    }
    return null;
  }

  /** Into the room of somebody who waits there. Null: somebody else was quicker, or it is closed. */
  static async join(line: Line, me: Who, slot: string, key: string): Promise<Room | null> {
    if (!/^\d{1,4}$/.test(slot) || !/^[\w-]{10}$/.test(key)) return null;
    const r = await line.ask('PUT', `v1/m/${slot}/b`, seat(line, me, key));
    if (r.ok) return new Room(line, slot, 'b', key).enter();
    if (r.code !== 401) throw new NoLine();
    return null;
  }

  private enter(): Room {
    this.stop = this.line.listen(`v1/m/${this.slot}`, this.news, () => {
      this.closed = true;
      this.look();
    });
    this.timer = window.setInterval(() => void this.beat(), 1000);
    return this;
  }

  private get path(): string {
    return `v1/m/${this.slot}`;
  }
  private get his(): 'a' | 'b' {
    return this.role === 'a' ? 'b' : 'a';
  }

  // ---- what happens in the room ---------------------------------------------------------------

  private readonly news = (path: string, data: unknown, patch: boolean): void => {
    const keys = path.split('/').filter(Boolean);
    const before = this.trace();
    if (patch) for (const [k, v] of Object.entries((data as Record<string, unknown>) ?? {})) this.put([...keys, ...k.split('/')], v);
    else this.put(keys, data);
    if (this.trace() !== before) this.last = clock();
    this.look();
  };

  /** Everything the other one does leaves a trace here. */
  private trace(): string {
    const o = this.t[this.his];
    return `${o?.at}|${o?.h}|${o?.e}|${o?.r}|${this.heard().length}`;
  }

  private put(keys: string[], v: unknown): void {
    if (!keys.length) {
      this.t = (v as Table) ?? {};
      if (v === null) this.closed = true; // somebody has cleared the room
      return;
    }
    let o = this.t as Record<string, unknown>;
    for (const k of keys.slice(0, -1)) o = (o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {})) as Record<string, unknown>;
    const k = keys[keys.length - 1];
    if (v === null) delete o[k];
    else o[k] = v;
  }

  private look(): void {
    this.waiting = this.waiting.filter((w) => {
      if (w.ok()) return w.done(true), false;
      if (this.gone()) return w.done(false), false;
      return true;
    });
  }

  /** Waits until something is true, for so long at most (or until the room is closed). */
  private until(ok: () => boolean, ms: number): Promise<boolean> {
    if (ok()) return Promise.resolve(true);
    if (this.gone()) return Promise.resolve(false);
    return new Promise((r) => {
      const w = { ok, done: r };
      this.waiting.push(w);
      window.setTimeout(() => {
        this.waiting = this.waiting.filter((x) => x !== w);
        r(ok());
      }, ms);
    });
  }

  /** A sign of life, when nothing else has been sent for a while. */
  private async beat(): Promise<void> {
    // (whoever comes in gives no sign of life before he has decided to stay: the other one waits for it)
    if (this.closed || (this.role === 'b' && !this.sure) || clock() - this.wrote < BEAT_MS) return;
    this.wrote = clock();
    await this.line.ask('PUT', `${this.path}/${this.role}/h`, NOW);
  }

  /** The one who waits: somebody has come in, and I have told him that I am there. */
  async met(ms: number): Promise<boolean> {
    if (!(await this.until(() => !!this.t.b, ms))) return false;
    this.last = this.wrote = clock();
    void this.line.ask('PUT', `${this.path}/a/h`, NOW);
    return true;
  }

  /** The one who came in: does the other one answer? Then he is told that I stay. */
  async answered(ms: number): Promise<boolean> {
    if (!(await this.until(() => !!this.t.a && !!this.t.b && (this.t.a.h ?? 0) >= this.t.b.at, ms))) return false;
    this.sure = true;
    this.wrote = clock();
    void this.line.ask('PUT', `${this.path}/b/h`, NOW);
    return true;
  }

  /**
   * The one who waited: has the other one stayed? On a slow line he may have given up before my answer reached him. (No
   * word at all in this time: he is only slow.)
   */
  async stayed(ms: number): Promise<boolean> {
    await this.until(() => !!this.t.b && (this.t.b.h ?? 0) >= this.t.b.at, ms);
    return !this.gone();
  }

  // ---- who and what ------------------------------------------------------------------------------

  /** The number the boards of this race come from. */
  get seed(): number {
    return ((this.t.d ?? 0) + this.game * 0x9e3779b1) >>> 0;
  }

  get other(): Who {
    const o = this.t[this.his];
    return { name: Number(o?.n) || 0, toy: Number(o?.y) || 0, rank: Math.max(1, Math.floor(Number(o?.l) || 1)) };
  }

  get start(): number {
    const at = this.game ? (this.t.g?.[this.game]?.at ?? this.line.time) + AGAIN_MS : (this.t.b?.at ?? this.line.time) + LEAD_MS;
    return this.line.here(at);
  }

  get first(): boolean {
    return this.role === 'a';
  }

  heard(): string {
    const s = this.t.g?.[this.game]?.[this.his];
    return typeof s === 'string' ? s : '';
  }

  quiet(): number {
    return clock() - this.last;
  }

  gone(): boolean {
    return this.closed || !!this.t[this.his]?.q;
  }

  cut(): boolean {
    return this.line.dead > 7000;
  }

  // ---- what I send -----------------------------------------------------------------------------------

  tell(all: string): void {
    this.want = all;
    void this.push();
  }

  /**
   * Several messages may be on their way at once (it takes a while until the server answers). Each one holds everything so
   * far, and the server refuses one that is shorter than what it has already: whatever overtakes, nothing gets lost.
   */
  private async push(): Promise<void> {
    if (this.busy || this.closed || this.want === this.sent) return;
    if (this.flying > 2) return; // (the answer of one of them sends the rest)
    this.busy = true;
    const wait = SEND_MS - (clock() - this.wrote);
    if (wait > 0) await pause(wait);
    this.busy = false;
    const [game, v] = [this.game, this.want];
    if (this.closed || v === this.sent) return;
    this.sent = v;
    this.wrote = clock();
    this.flying++;
    const r = await this.line.ask('PUT', `${this.path}/g/${game}/${this.role}`, v, '&print=silent');
    this.flying--;
    if (game !== this.game || this.closed) return;
    if (!r.code || r.code >= 500) {
      await pause(400);
      if (this.sent === v) this.sent = ''; // it has not arrived: once more
    }
    if (this.want !== this.sent) void this.push();
  }

  react(k: number): void {
    this.moods = (this.moods + 1) % 900;
    this.wrote = clock();
    void this.line.ask('PUT', `${this.path}/${this.role}/e`, this.moods * 10 + k);
  }

  mood(): number {
    const e = this.t[this.his]?.e;
    if (typeof e !== 'number' || e === this.seen) return -1;
    this.seen = e;
    return e % 10;
  }

  // ---- once more ----------------------------------------------------------------------------------------

  /** He would like another race. */
  get asked(): boolean {
    return (this.t[this.his]?.r ?? 0) > this.game;
  }

  /** I would like another race: true as soon as he wants it too. */
  async again(ms: number): Promise<boolean> {
    const n = this.game + 1;
    if (n > 9 || this.gone()) return false;
    this.wrote = clock();
    await this.line.ask('PUT', `${this.path}/${this.role}/r`, n);
    const both = (): boolean => (this.t[this.his]?.r ?? 0) >= n;
    if (!(await this.until(() => both() || !!this.t.g?.[n]?.at, ms))) return false;
    if (!this.t.g?.[n]?.at) await this.line.ask('PUT', `${this.path}/g/${n}/at`, NOW); // (the server takes the first of the two)
    if (!(await this.until(() => !!this.t.g?.[n]?.at, 4000))) return false;
    this.game = n;
    this.want = this.sent = '';
    this.last = clock();
    return true;
  }

  /** Out of the room. The last one clears it up. */
  leave(): void {
    if (this.stop) this.stop();
    this.stop = null;
    window.clearInterval(this.timer);
    if (this.closed) return;
    const alone = !this.t[this.his] || !!this.t[this.his]?.q;
    this.closed = true;
    this.look();
    const out = (): Promise<unknown> => this.line.ask('PUT', `${this.path}/${this.role}/q`, true, '', true);
    if (!alone) void out();
    else
      void this.line.ask('DELETE', this.path, undefined, '', true).then((r) => {
        if (!r.ok) return out(); // (somebody has come in in this moment)
        return undefined;
      });
  }
}

// ---- somebody to play with ---------------------------------------------------------------------------------------------

const fresh = (line: Line, at: unknown): boolean => typeof at === 'number' && at > line.time - TICKET_MS;

/**
 * Looks for somebody who waits, or waits for somebody, for `ms` at most. Null: nobody came. `on` says whether the player
 * still wants to. No connection: NoLine.
 */
export async function find(line: Line, me: Who, ms: number, on: () => boolean): Promise<Room | null> {
  const end = clock() + ms;
  const W = 'v1/w';
  const met = new Set<string>();
  await line.sign();
  while (on() && clock() < end) {
    const w = await line.ask('GET', W);
    if (!w.ok) throw new NoLine();
    const ticket = w.data;
    if (ticket && ticket.u !== line.uid && fresh(line, ticket.at) && !met.has(ticket.k)) {
      met.add(ticket.k);
      const room = await Room.join(line, me, String(ticket.s), String(ticket.k));
      if (room) {
        void line.ask('DELETE', W);
        if ((await room.answered(ANSWER_MS)) && on()) return room;
        room.leave();
      } else await pause(150 + Math.random() * 200);
      continue;
    }
    if (ticket && ticket.u !== line.uid && fresh(line, ticket.at)) {
      // somebody who does not answer: his ticket will be old in a moment
      await pause(700);
      continue;
    }
    // nobody waits: I do
    const room = await Room.open(line, me);
    if (!room) continue;
    const mine = { u: line.uid, s: room.slot, k: room.key, at: NOW };
    if (!(await line.ask('PUT', W, mine)).ok) {
      room.leave();
      await pause(100 + Math.random() * 250);
      continue;
    }
    let lost = false;
    while (on() && clock() < end && !lost) {
      let came = await room.met(Math.min(RENEW_MS, Math.max(200, end - clock())));
      if (!came) {
        if (room.gone()) break;
        if (!on() || clock() >= end || (await line.ask('PUT', W, mine)).ok) continue;
        // my ticket is gone: somebody has just come in, or another one has taken the place
        came = await room.met(900);
        lost = !came;
      }
      if (came) {
        void line.ask('DELETE', W);
        if ((await room.stayed(STAYED_MS)) && on()) return room;
        lost = true; // he has gone again: a new room, and on
      }
    }
    // whoever comes in at this very moment finds the door closed and goes on looking
    void line.ask('DELETE', W, undefined, '', true);
    room.leave();
    if (!lost) break;
  }
  return null;
}

// ---- races for those who come later --------------------------------------------------------------------------------------

/** A race somebody has left here. */
export interface Left {
  i: number;
  /** The race itself (duel.ts: encodeRace). */
  code: string;
  who: Who;
  ms: number;
  at: number;
  /** How often it has won and lost since. */
  w: number;
  f: number;
}

const leftOf = (i: string, v: any): Left | null => // eslint-disable-line @typescript-eslint/no-explicit-any
  v && typeof v.c === 'string' ? { i: Number(i), code: v.c, who: { name: Number(v.n) || 0, toy: Number(v.y) || 0, rank: Number(v.l) || 1 }, ms: Number(v.t) || 0, at: Number(v.at) || 0, w: Number(v.w) || 0, f: Number(v.f) || 0 } : null;

/** The newest races, newest first. */
export async function races(line: Line, most = 40): Promise<Left[]> {
  await line.sign();
  const r = await line.ask('GET', 'v1/r', undefined, `&orderBy=${encodeURIComponent('"at"')}&limitToLast=${most}`);
  if (!r.ok) throw new NoLine();
  return Object.entries(r.data ?? {})
    .map(([i, v]) => leftOf(i, v))
    .filter((x): x is Left => !!x)
    .sort((a, b) => b.at - a.at);
}

/** Leaves a race for others. */
export async function leaveRace(line: Line, me: Who, code: string, ms: number): Promise<{ i: number; at: number } | null> {
  await line.sign();
  for (let k = 0; k < 4; k++) {
    const i = Math.floor(Math.random() * RACES);
    const r = await line.ask('PUT', `v1/r/${i}`, { c: code, n: me.name, y: me.toy, l: me.rank, t: Math.round(ms), at: NOW });
    if (r.ok) return typeof r.data?.at === 'number' ? { i, at: r.data.at } : null;
    if (r.code !== 401) return null;
  }
  return null;
}

/** Tells the owner of a race how it went (`won`: his race was faster). */
export async function report(line: Line, i: number, won: boolean): Promise<void> {
  await line.sign();
  await line.ask('PUT', `v1/r/${i}/${won ? 'w' : 'f'}`, { '.sv': { increment: 1 } });
}

/** One of my races, as it is now; null when newer ones have pushed it out. */
export async function raceAt(line: Line, i: number, at: number): Promise<Left | null> {
  const r = await line.ask('GET', `v1/r/${i}`);
  const v = r.ok ? leftOf(String(i), r.data) : null;
  return v && v.at === at ? v : null;
}
