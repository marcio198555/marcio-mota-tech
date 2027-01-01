// 5.0: one phone's part of a race over the net: which karts it drives (its own, and as « host » the computer drivers and
// whoever is away), what it tells the others and what it does with what it hears. No screen and no server here: the room
// hands it lines of letters and takes lines from it, so that whole races can be tried in a test (test/kart-net.test.ts).

import type { CourseId, KartDriver } from './kart-save';
import { Follower, Inbox, Judge, Outbox, SEATS, SILENT, computers, fastest, gridOf, hostOf, readPacket, sampleOf, sendEvery, writePacket } from './kart-net';
import type { NetEvent, Sample } from './kart-net';
import type { Hit, Item, Kart, KartEvent, Race } from './kart';

/** The race clock starts so long after the « go » of the room (s): the grid, the three lamps. */
export const START_AFTER = 5;

export interface Person {
  toy: string;
  car: string;
  name: number;
  rank: number;
}

export interface LinkSetup {
  course: CourseId;
  speed: number;
  seed: number;
  /** By seat: the people; null: a computer drives there. */
  people: readonly (Person | null)[];
  /** The seat of this phone. */
  me: number;
  /** Who the computer drivers may be, and how many names there are. */
  toys: readonly string[];
  cars: readonly string[];
  names: number;
}

/** What is shown of one kart. */
export interface Face {
  seat: number;
  name: number;
  computer: boolean;
  me: boolean;
  /** A person whose seat the computer holds at the moment. */
  away: boolean;
}

export class Link {
  /** Drivers in the order of the grid. */
  readonly grid: KartDriver[] = [];
  /** Place on the grid (index of the kart) of every seat, and the other way. */
  readonly kartOf: number[] = [];
  readonly seatOf: number[];
  readonly names: number[] = [];
  /** The kart of this phone. */
  readonly self: number;
  readonly outbox = new Outbox();
  private readonly inbox = new Inbox();
  private readonly followers: Follower[] = [];
  private readonly judges: Judge[] = [];
  /** By seat: race time of the last word of this person, and whether it said it goes away. */
  private readonly heardAt: number[] = [];
  private readonly gone: boolean[] = [];
  private waiting: { from: number; e: NetEvent }[] = [];
  private race: Race | null = null;
  /** After a time in the background: the place the computer has reached is taken over before anything is said. */
  private back = 0;
  private sentAt = -1e9;
  /** Lines and letters sent (for the report on bytes). */
  sent = { lines: 0, letters: 0 };

  constructor(readonly o: LinkSetup) {
    this.seatOf = gridOf(o.seed);
    const bots = computers(o.seed, o.toys.filter((t) => !o.people.some((p) => p?.toy === t)), o.cars, o.names);
    this.seatOf.forEach((seat, i) => {
      this.kartOf[seat] = i;
      const p = o.people[seat];
      this.grid.push(p ? { toy: p.toy, car: p.car, person: true } : { toy: bots[seat].toy, car: bots[seat].car, person: false });
      this.names[seat] = p ? p.name : bots[seat].name;
    });
    this.self = this.kartOf[o.me];
    for (let s = 0; s < SEATS; s++) {
      this.followers.push(new Follower());
      this.judges.push(new Judge(fastest(o.speed)));
      this.heardAt.push(0);
      this.gone.push(false);
    }
  }

  get people(): number {
    return this.o.people.filter(Boolean).length;
  }

  /** How many of the people are still in the race. */
  get there(): number {
    return this.o.people.filter((p, s) => p && this.present(s)).length;
  }

  private now(): number {
    return this.race ? this.race.t : -START_AFTER;
  }

  /** Is the person of this seat there? */
  present(seat: number): boolean {
    if (!this.o.people[seat]) return false;
    if (seat === this.o.me) return true;
    return !this.gone[seat] && this.now() - Math.max(0, this.heardAt[seat]) < SILENT;
  }

  /** The seat that drives the computer drivers. */
  get host(): number {
    return hostOf(this.o.people.map((_, s) => this.present(s) && !(s === this.o.me && this.back > 0)));
  }

  /** Which phone (seat) drives the kart of this seat. */
  owner(seat: number): number {
    return this.present(seat) ? seat : this.host;
  }

  face(kart: number): Face {
    const seat = this.seatOf[kart];
    const p = this.o.people[seat];
    return { seat, name: this.names[seat], computer: !p, me: seat === this.o.me, away: !!p && !this.present(seat) };
  }

  /** The race is built: karts of others are only drawn. */
  begin(race: Race): void {
    this.race = race;
    for (const k of race.karts) k.remote = this.seatOf[k.i] !== this.o.me && this.host !== this.o.me;
    for (const k of race.karts) if (this.o.people[this.seatOf[k.i]] && k.i !== this.self) k.remote = true;
  }

  // ---- what comes in ------------------------------------------------------------------------------------------------------

  /** A line of the phone of seat `from`. */
  hear(from: number, line: unknown): void {
    if (from === this.o.me || from < 0 || from >= SEATS || !this.o.people[from]) return;
    const p = readPacket(line);
    if (!p || p.t > this.now() + 3) return;
    const own = p.karts.find((q) => q.seat === from);
    if (own && p.t > this.heardAt[from] - 0.001) {
      this.heardAt[from] = Math.max(0, p.t);
      this.gone[from] = own.away;
    }
    for (const q of p.karts) this.take(from, q, p.t);
    for (const e of p.events) if (this.inbox.fresh(from, e) && this.now() - e.t < 4) this.waiting.push({ from, e });
  }

  /** He has left the room. */
  left(seat: number): void {
    this.gone[seat] = true;
  }

  private take(from: number, q: Sample, t: number): void {
    const race = this.race;
    if (!race) return;
    const k = race.karts[this.kartOf[q.seat]];
    if (q.seat === this.o.me) {
      // the computer has driven for me while I was away: from there on
      if (this.back > 0 && from !== this.o.me) {
        this.adopt(k, q, t);
        this.back = 0;
      }
      return;
    }
    // only its own phone speaks for a person who is there; for all others only the host
    if (q.seat !== from && from !== this.owner(q.seat)) return;
    if (!this.judges[q.seat].take(q, t)) return;
    this.followers[q.seat].hear(q, t);
  }

  private adopt(k: Kart, q: Sample, t: number): void {
    const race = this.race as Race;
    const age = Math.max(0, Math.min(1, race.t - t));
    k.way = q.way + q.v * age;
    k.s = race.road.wrap(race.o.start + k.way);
    k.u = q.u;
    k.v = q.v;
    k.psi = q.psi;
    k.h = q.h;
    k.air = q.air;
    k.vh = 0;
    k.coins = q.coins;
    k.lap = Math.max(k.lap, Math.floor(k.way / race.road.L) + 1);
    if (q.done !== null) k.done = q.done / 1000;
  }

  /** The finish time a person has left in the room: the server keeps it, whatever was lost on the way. */
  finished(seat: number, ms: number, now = 0): void {
    const race = this.race;
    if (!race || !this.o.people[seat]) return;
    const k = race.karts[this.kartOf[seat]];
    if (k.done === null && this.judges[seat].possible(ms, race.o.laps, race.road.L, Math.max(race.t, now))) k.done = ms / 1000;
  }

  // ---- around every step of the rules -------------------------------------------------------------------------------------

  /** Before a step: who drives what, where the others are, what they have done. */
  before(): void {
    const race = this.race;
    if (!race) return;
    if (this.back > 0) this.back = Math.max(0, this.back - 1 / 60);
    for (const k of race.karts) {
      const seat = this.seatOf[k.i];
      const mine = seat === this.o.me || this.owner(seat) === this.o.me;
      const person = !!this.o.people[seat];
      if (mine && k.remote) {
        // taken over: it goes on from where it was drawn
        k.remote = false;
        if (person && seat !== this.o.me) k.mind = { skill: 0.55, pace: 0.99, aside: 0, wait: 3, dodge: 0, dodgeT: 0, sliding: false, style: 1, slip: 0, slipSide: 0 };
        if (this.followers[seat].last?.done != null) k.done = (this.followers[seat].last as Sample).done! / 1000;
      } else if (!mine && !k.remote) {
        k.remote = true;
        if (person) k.mind = null;
      }
      if (!k.remote) continue;
      const f = this.followers[seat];
      f.step(k, race.road, race.o.start, race.t);
      const q = f.last;
      if (q && q.done !== null && k.done === null && this.judges[seat].finish(q.done, race.o.laps, race.road.L)) k.done = q.done / 1000;
    }
    for (const w of this.waiting.splice(0)) this.apply(w.from, w.e);
  }

  private apply(from: number, e: NetEvent): void {
    const race = this.race as Race;
    const k = race.karts[this.kartOf[e.seat]];
    if (!k.remote || this.owner(e.seat) !== from) return;
    if (e.k === 'use') {
      const n = race.shots.length;
      const age = Math.max(0, Math.min(1.5, race.t - e.t));
      race.launch(k, e.item, e.back, race.road.wrap(e.s), e.u, e.v, e.again);
      for (const s of race.shots.slice(n)) {
        // as far on its way as it is on the thrower's phone (a boomerang counts from who threw it)
        if (s.kind === 'boomer') s.rel += s.dir * (30 * age - 12 * age * age);
        else s.s = race.road.wrap(s.s + s.v * age);
        s.t += age;
        s.to = e.to >= 0 && e.to < SEATS ? this.kartOf[e.to] : -1;
      }
    } else if (e.k === 'hit') {
      this.usedUp(k, e.how);
      this.followers[e.seat].spinFor = e.how === 'honey' ? 0.95 : e.how === 'snow' ? 0.7 : e.how === 'whirl' ? 1.35 : 1.2;
      race.events.push({ k: 'hit', i: k.i, by: this.kartOf[e.by] ?? 0, how: e.how });
    } else race.events.push({ k: 'saved', i: k.i });
  }

  /** What has hit a kart is gone here too (a whirlwind, a boomerang and a big ball of snow go on). */
  private usedUp(k: Kart, how: Hit): void {
    const race = this.race as Race;
    const near = (s: number): boolean => Math.abs(race.road.gap(k.s, s)) < 8;
    if (how === 'honey' || how === 'paint') {
      const p = race.puddles.find((x) => !x.dead && x.kind === how && near(x.s));
      if (p) return void (p.dead = true);
    }
    const q = race.shots.find((x) => !x.dead && near(x.s) && (how === 'arrow' ? x.kind === 'arrow' || x.kind === 'straight' : how === 'paint' ? x.kind === 'paint' : how === 'snow' && x.kind === 'snow' && x.r < 1.1));
    if (q) q.dead = true;
  }

  /** After a step: what my karts have done, for the others. */
  after(events: readonly KartEvent[]): void {
    const race = this.race;
    if (!race) return;
    for (const e of events) {
      if (e.k === 'done' && !race.karts[e.i].remote) this.sentAt = -1e9; // arrived: the others hear it at once
      if (e.k !== 'use' && e.k !== 'hit' && e.k !== 'saved') continue;
      const k = race.karts[e.i];
      if (k.remote) continue;
      const seat = this.seatOf[e.i];
      if (e.k === 'saved') this.outbox.add({ k: 'saved', seat, t: race.t });
      else if (e.k === 'hit') this.outbox.add({ k: 'hit', seat, t: race.t, by: this.seatOf[e.by] ?? 0, how: e.how });
      else {
        const shot = race.shots.find((s) => s.by === e.i && s.t < 0.05);
        this.outbox.add({ k: 'use', seat, t: race.t, item: e.item as Item, back: (!!shot && shot.dir < 0) || e.item === 'honey', again: !!shot && shot.kind === 'boomer' && shot.once, s: k.s, u: k.u, v: k.v, to: shot && shot.to >= 0 ? this.seatOf[shot.to] : -1 });
      }
      this.sentAt = -1e9; // it goes at once
    }
  }

  // ---- what goes out -------------------------------------------------------------------------------------------------------

  /** The line to send now, or null. `ms`: the clock of this page. */
  line(ms: number, away = false): string | null {
    const race = this.race;
    // alone for the moment: still a word now and then, so that whoever comes back finds the race
    const every = sendEvery(this.there) || (this.people > 1 ? 1000 : 0);
    if (!race || this.back > 0 || (!away && (!every || ms - this.sentAt < every))) return null;
    const karts = race.karts.filter((k) => !k.remote);
    const list = karts.map((k) => sampleOf(k, this.seatOf[k.i], away && k.i === this.self));
    list.sort((a, b) => (a.seat === this.o.me ? -1 : b.seat === this.o.me ? 1 : 0));
    const text = writePacket({ t: race.t, karts: list, events: this.outbox.now(race.t) });
    this.sentAt = ms;
    this.sent.lines++;
    this.sent.letters += text.length;
    return text;
  }

  /** This phone was in the background for `secs`: the computer has driven; where it got to is taken over. */
  returned(secs: number): void {
    if (secs > SILENT - 0.5 && this.people > 1) {
      this.back = 1.5;
      for (let s = 0; s < SEATS; s++) if (this.o.people[s]) this.heardAt[s] = Math.max(0, this.now());
    }
  }
}
