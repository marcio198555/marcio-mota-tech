// 5.0: the room of a race over the net: who is in it, what each one says. The way to the server is online.ts, what the
// words mean is kart-net.ts and kart-link.ts; the rules of the server are in tools/online/rules.json (v1/kw, v1/k).

import { NoLine } from './online';
import type { Line } from './online';
import { PROTO, SEATS } from './kart-net';

const NOW = { '.sv': 'timestamp' };
const ROOMS = 1000;
/** A ticket of a waiting room is written again so often, and is worth nothing when it is older. */
const RENEW_MS = 4000;
export const TICKET_MS = 12000;
/** Signs of life, waiting and racing (the lines of a race are one, too). */
const BEAT_MS = 2500;
const BEAT_RACE_MS = 9000;
/** Who has said nothing for so long is not waiting any more (ms). */
const SILENT_MS = 9000;

const clock = (): number => performance.now();
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const key = (): string => {
  const b = new Uint8Array(10);
  crypto.getRandomValues(b);
  return [...b].map((v) => ABC[v & 63]).join('');
};

/** What one player shows of himself. */
export interface Me {
  name: number;
  toy: number;
  car: number;
  rank: number;
}

export interface Seat {
  u: string;
  n: number;
  y: number;
  z: number;
  l: number;
  at: number;
  h: number;
  e?: number;
  w?: number;
  x?: boolean;
}

export interface Round {
  m: number;
  d: number;
  at: number;
  go?: number;
}

interface Table {
  k?: string;
  c?: number;
  v?: number;
  o?: number;
  at?: number;
  q?: Record<string, Seat>;
  r?: Record<string, Round>;
  p?: Record<string, string>;
  f?: Record<string, Record<string, number>>;
}

export class KartRoom {
  /** My seat. */
  seat = 0;
  closed = false;
  /** Set while a race is running: fewer signs of life are needed. */
  racing = false;
  /** Something has changed in the room. */
  changed: () => void = () => {};
  /** A line of the race has come in. */
  heard: (seat: number, line: string) => void = () => {};
  private t: Table = {};
  private stop: (() => void) | null = null;
  private timer = 0;
  private again = 0;
  private wrote = clock();
  private ticketAt = -1e9;
  private flying = 0;
  /** The last round whose start, and whose « go », this phone has written. */
  private started = -1;
  private gone = -1;
  /** Since when the listening has been refused (0: it listens). */
  private deafAt = 0;
  /** By seat: when I last saw something of it. */
  private readonly seen: number[] = [];
  private waiting: (() => void)[] = [];

  private constructor(
    readonly line: Line,
    readonly slot: number,
    readonly key: string,
  ) {}

  private get path(): string {
    return `v1/k/${this.slot}`;
  }

  private static seatOf(line: Line, me: Me, k: string): Record<string, unknown> {
    return { u: line.uid, k, n: me.name, y: me.toy, z: me.car, l: me.rank, at: NOW, h: NOW };
  }

  /** A new room with me in it (null: no number was free). `friend`: the room of a code; its key is the code. */
  static async open(line: Line, me: Me, cls: number, friend?: { slot: number; code: string }): Promise<KartRoom | null> {
    for (let i = 0; i < 4; i++) {
      const slot = friend ? friend.slot : Math.floor(Math.random() * ROOMS);
      const k = friend ? friend.code : key();
      const r = await line.ask('PUT', `v1/k/${slot}`, { k, c: cls, v: PROTO, o: friend ? 1 : 0, at: NOW, q: { 0: KartRoom.seatOf(line, me, k) } });
      if (r.ok) return new KartRoom(line, slot, k).enter(0);
      if (r.code !== 401) throw new NoLine();
      if (friend) return null;
    }
    return null;
  }

  /** Into a room that somebody has made: the first seat that is free. Null: full, closed or gone. */
  static async join(line: Line, me: Me, slot: number, k: string): Promise<KartRoom | null> {
    if (!Number.isInteger(slot) || slot < 0 || slot >= ROOMS || !/^[\w-]{10}$/.test(k)) return null;
    for (let s = 1; s < SEATS; s++) {
      const r = await line.ask('PUT', `v1/k/${slot}/q/${s}`, KartRoom.seatOf(line, me, k));
      if (r.ok) return new KartRoom(line, slot, k).enter(s);
      if (r.code !== 401) throw new NoLine();
    }
    return null;
  }

  private enter(seat: number): KartRoom {
    this.seat = seat;
    this.listen();
    this.timer = window.setInterval(() => void this.beat(), 500);
    return this;
  }

  private listen(): void {
    if (this.closed) return;
    this.stop = this.line.listen(this.path, this.news, () => {
      // the pass has run out or the line was cut: again in a moment
      this.stop = null;
      this.deafAt ||= clock();
      this.again = window.setTimeout(async () => {
        try {
          await this.line.sign();
          this.listen();
        } catch {
          this.again = window.setTimeout(() => this.listen(), 4000);
        }
      }, 1500);
    });
  }

  /** The app was away: listen anew, so that everything that is there comes at once. */
  wake(): void {
    if (this.closed) return;
    this.stop?.();
    this.stop = null;
    window.clearTimeout(this.again);
    this.listen();
  }

  private readonly news = (path: string, data: unknown, patch: boolean): void => {
    this.deafAt = 0;
    const keys = path.split('/').filter(Boolean);
    if (patch) for (const [k, v] of Object.entries((data as Record<string, unknown>) ?? {})) this.put([...keys, ...k.split('/')], v);
    else this.put(keys, data);
    for (const w of this.waiting.splice(0)) w();
    this.changed();
  };

  private put(keys: string[], v: unknown): void {
    if (!keys.length) {
      if (v === null) this.closed = true;
      // the whole room: after joining, and after the line was gone
      this.t = (v as Table) ?? {};
      for (const [s, q] of Object.entries(this.t.q ?? {})) this.seen[Number(s)] = this.line.time - q.h < SILENT_MS ? clock() : -1e9;
      for (const [s, l] of Object.entries(this.t.p ?? {})) this.hand(Number(s), l);
      return;
    }
    let o = this.t as Record<string, unknown>;
    for (const k of keys.slice(0, -1)) o = (o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {})) as Record<string, unknown>;
    const k = keys[keys.length - 1];
    if (v === null) delete o[k];
    else o[k] = v;
    if (keys[0] === 'q' || keys[0] === 'p') this.seen[Number(keys[1])] = clock();
    if (keys[0] === 'p' && typeof v === 'string') this.hand(Number(keys[1]), v);
  }

  private hand(seat: number, line: string): void {
    if (seat !== this.seat && typeof line === 'string') this.heard(seat, line);
  }

  /** Waits until something is true, for so long at most. */
  until(ok: () => boolean, ms: number): Promise<boolean> {
    return new Promise((done) => {
      const end = window.setTimeout(() => done(ok()), ms);
      const look = (): void => {
        if (ok() || this.closed) {
          window.clearTimeout(end);
          done(ok());
        } else this.waiting.push(look);
      };
      look();
    });
  }

  // ---- what is there ----------------------------------------------------------------------------------------------------------

  get cls(): number {
    return Math.min(3, Math.max(0, Math.floor(Number(this.t.c) || 0)));
  }
  /** Made by a game that speaks the same way (a newer or older one: not joined). */
  get same(): boolean {
    return this.t.v === PROTO;
  }
  get friend(): boolean {
    return this.t.o === 1;
  }
  /** When it was opened (time of the server). */
  get born(): number {
    return Number(this.t.at) || this.line.time;
  }

  /** The room has come in (listening works; a full server lets me write and not listen). */
  get loaded(): boolean {
    return !this.closed && !!this.t.q?.[this.seat];
  }

  person(s: number): Seat | null {
    return this.t.q?.[s] ?? null;
  }

  /** Is somebody there, at this moment? (waiting: a sign of life not long ago) */
  here(s: number): boolean {
    const q = this.person(s);
    return !!q && !q.x && (s === this.seat || clock() - (this.seen[s] ?? -1e9) < SILENT_MS);
  }

  get seats(): number[] {
    return Array.from({ length: SEATS }, (_, s) => s).filter((s) => this.here(s));
  }

  /** The one who decides when it goes on: the first seat that is there. */
  get host(): number {
    return this.seats[0] ?? this.seat;
  }

  round(n: number): Round | null {
    const r = this.t.r?.[n];
    return r && typeof r.at === 'number' ? r : null;
  }

  finish(n: number, s: number): number | null {
    const v = this.t.f?.[n]?.[s];
    return typeof v === 'number' ? v : null;
  }

  /** For how long nothing has got through, one way or the other (ms). */
  get dead(): number {
    return Math.max(this.line.dead, this.deafAt ? clock() - this.deafAt : 0);
  }

  // ---- what I say ------------------------------------------------------------------------------------------------------------

  private async beat(): Promise<void> {
    if (this.closed) return;
    const host = !this.friend && !this.round(0) && this.started < 0 && this.host === this.seat;
    if (host && clock() - this.ticketAt > RENEW_MS) {
      this.ticketAt = clock();
      void this.line.ask('PUT', `v1/kw/${this.cls}`, { u: this.line.uid, s: String(this.slot), k: this.key, at: NOW });
    }
    if (clock() - this.wrote < (this.racing ? BEAT_RACE_MS : BEAT_MS)) return;
    this.wrote = clock();
    await this.line.ask('PUT', `${this.path}/q/${this.seat}/h`, NOW);
  }

  /** A line of the race. Several may be on their way; when the connection is slow, this one is left out (the next says more). */
  async send(text: string, last = false): Promise<void> {
    if (this.closed || (this.flying > 2 && !last)) return;
    this.flying++;
    await this.line.ask('PUT', `${this.path}/p/${this.seat}`, text, '&print=silent', last);
    this.flying--;
  }

  private moods = 0;
  gesture(k: number): void {
    this.moods = (this.moods + 1) % 900;
    void this.line.ask('PUT', `${this.path}/q/${this.seat}/e`, this.moods * 10 + k, '&print=silent');
  }

  /** I am ready for round n. */
  ready(n: number): void {
    this.wrote = clock();
    void this.line.ask('PUT', `${this.path}/q/${this.seat}/w`, n);
  }

  /** Round n is set: which circuit, which dice. (The first who writes it wins.) */
  async startRound(n: number, m: number, d: number): Promise<void> {
    // written once: the screen asks again and again until the word has come back
    if (n > 9 || this.round(n) || this.started >= n) return;
    this.started = n;
    const r = await this.line.ask('PUT', `${this.path}/r/${n}`, { m, d, at: NOW });
    if (!r.ok && r.code !== 401) this.started = n - 1; // (it has not arrived; 401: somebody was first)
    // nobody new comes any more
    if (r.ok && !this.friend && n === 0) void this.line.ask('DELETE', `v1/kw/${this.cls}`);
  }

  async go(n: number): Promise<void> {
    if (this.round(n)?.go || this.gone >= n) return;
    this.gone = n;
    const r = await this.line.ask('PUT', `${this.path}/r/${n}/go`, NOW);
    if (!r.ok && r.code !== 401) this.gone = n - 1;
  }

  /** My time, for the list of everybody. False: it has not arrived. */
  async report(n: number, ms: number): Promise<boolean> {
    return (await this.line.ask('PUT', `${this.path}/f/${n}/${this.seat}`, Math.round(ms), '&print=silent')).ok;
  }

  /** Out of the room. Whoever is last clears it away. */
  leave(): void {
    if (this.stop) this.stop();
    this.stop = null;
    window.clearInterval(this.timer);
    window.clearTimeout(this.again);
    if (this.closed) return;
    const alone = !this.seats.some((s) => s !== this.seat);
    const waiting = !this.round(0) && !this.friend && this.host === this.seat && alone;
    this.closed = true;
    for (const w of this.waiting.splice(0)) w();
    if (waiting) void this.line.ask('DELETE', `v1/kw/${this.cls}`, undefined, '', true);
    const out = (): Promise<unknown> => this.line.ask('PUT', `${this.path}/q/${this.seat}/x`, true, '&print=silent', true);
    if (!alone) void out();
    else
      void this.line.ask('DELETE', this.path, undefined, '', true).then((r) => {
        if (!r.ok) return out(); // (somebody was quicker than me)
        return undefined;
      });
  }
}

/**
 * One touch: into the waiting room of somebody of the same class, or a room of my own for others to find. Null: the player
 * did not want to any more. No connection, or the server is full: NoLine.
 */
export async function findRace(line: Line, me: Me, cls: number, on: () => boolean): Promise<KartRoom | null> {
  await line.sign();
  const W = `v1/kw/${cls}`;
  const tried = new Set<string>();
  for (let i = 0; i < 6 && on(); i++) {
    const w = await line.ask('GET', W);
    if (!w.ok) throw new NoLine();
    const t = w.data as { u?: string; s?: string; k?: string; at?: number } | null;
    if (t && t.u !== line.uid && typeof t.at === 'number' && t.at > line.time - TICKET_MS && !tried.has(`${t.s}.${t.k}`)) {
      tried.add(`${t.s}.${t.k}`);
      const room = await KartRoom.join(line, me, Number(t.s), String(t.k));
      if (room) {
        // is it still waiting, and is anybody at home?
        await room.until(() => room.loaded, 5000);
        if (on() && room.loaded && room.same && !room.round(0) && room.seats.length > 1) return room;
        room.leave();
      }
      continue;
    }
    const room = await KartRoom.open(line, me, cls);
    if (!room) continue;
    const mine = await line.ask('PUT', W, { u: line.uid, s: String(room.slot), k: room.key, at: NOW });
    if (mine.ok || tried.size > 2) return on() ? room : (room.leave(), null);
    room.leave(); // somebody else has just opened one: to him
  }
  if (!on()) return null;
  return KartRoom.open(line, me, cls);
}
