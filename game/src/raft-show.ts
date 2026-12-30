// 5.0: the raft on the screen: wood, arrows, shadows, splashes. What happens there is worked out in raft.ts; the island
// (island3d.ts) draws what is listed here. The raft lies in the sea before the jetty and is turned towards the island,
// so that behind it one sees the island.

import type { Island3D, Thing } from './island3d';
import { thing } from './island3d';
import type { Drawn } from './land3d';
import { ROOM } from './crawl';
import { DECK, TILE, cellAt } from './raft';
import type { Log, Raft } from './raft';
import { lin } from './toy3d';

export const RAFT_AT = { x: 4.9, z: 17.6, yaw: Math.atan2(4.9, 17.6) };
export const LOG_COLORS = ['#FF4568', '#1C98FF', '#12BE76', '#FFC400', '#9A5BFF'].map((c) => lin(c));

/** From the raft to the world and back: x and z. */
const [S, C] = [Math.sin(RAFT_AT.yaw), Math.cos(RAFT_AT.yaw)];
export const toWorld = (x: number, z: number): [number, number] => [RAFT_AT.x + x * C + z * S, RAFT_AT.z + z * C - x * S];
export const toRaft = (x: number, z: number): [number, number] => {
  const [a, b] = [x - RAFT_AT.x, z - RAFT_AT.z];
  return [a * C - b * S, b * C + a * S];
};

/** White and blue drops, thrown up from a place. */
export class Splashes {
  private list: number[] = [];
  readonly rings: { x: number; y: number; z: number; t: number; wide: number }[] = [];
  private fresh = false;

  constructor(private readonly level: number) {}

  /** `power` 0.4: a toy steps into the water, 1: a big arrow dives. */
  add(x: number, z: number, now: number, power = 1, calm = false, level = this.level): void {
    this.rings.push({ x, y: level, z, t: now, wide: 0.8 + 0.9 * power });
    if (power > 0.6) this.rings.push({ x, y: level, z, t: now + 0.16, wide: 0.6 + 0.6 * power });
    if (calm) return;
    const white = [0.92, 0.98, 1];
    const blue = [0.30, 0.72, 0.95];
    const n = Math.round(14 + 26 * power);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + Math.random();
      const out = 0.35 + 1.1 * Math.random();
      const up = (2.0 + 2.6 * Math.random()) * (0.65 + 0.45 * power);
      const k = Math.random();
      this.list.push(x + 0.12 * Math.sin(a), level + 0.02, z + 0.12 * Math.cos(a), now + 0.03 * Math.random(), Math.sin(a) * out * power, up, Math.cos(a) * out * power, (0.028 + 0.05 * Math.random() ** 2) * (0.7 + 0.4 * power), ...white.map((w, e) => w * k + blue[e] * (1 - k)), Math.random());
    }
    if (this.list.length > 12 * 420) this.list.splice(0, this.list.length - 12 * 420);
    this.fresh = true;
  }

  /** Gives everything to the island for this picture. */
  show(land: Island3D, now: number): void {
    if (this.fresh) {
      this.fresh = false;
      land.splash(new Float32Array(this.list));
    }
    while (this.rings.length && now - this.rings[0].t > 1.6) this.rings.shift();
    for (const r of this.rings) if (now >= r.t) land.ripples.push({ x: r.x, y: r.y, z: r.z, u: (now - r.t) / 1.6, wide: r.wide });
  }
}

export class RaftShow {
  private readonly tiles: Thing[] = [];
  private readonly logs: { log: Log; mesh: Drawn; thing: Thing }[] = [];
  private readonly poles: Thing[] = [];
  /** 0: in its place, 1: gone under water (the old raft leaves). */
  sink = 0;

  constructor(
    readonly raft: Raft,
    private readonly land: Island3D,
    private readonly level: number,
  ) {
    const { w } = raft.level;
    for (const t of raft.tiles) {
      const odd = ((t.c % w) + Math.floor(t.c / w)) % 2;
      this.tiles.push(thing('dock', TILE * 0.488, { yaw: RAFT_AT.yaw + (odd ? Math.PI / 2 : 0), reach: 1.7 }));
    }
    for (const log of raft.logs) {
      const mesh = land.own(log.body.points.data, log.body.index, ROOM.lo, ROOM.size);
      this.logs.push({ log, mesh, thing: thing(mesh, TILE, { x: RAFT_AT.x, z: RAFT_AT.z, yaw: RAFT_AT.yaw, reach: 9 }) });
    }
  }

  /** The old meshes are gone with the chip: new ones. */
  renew(): void {
    for (const l of this.logs) {
      l.mesh = this.land.own(l.log.body.points.data, l.log.body.index, ROOM.lo, ROOM.size);
      l.thing.mesh = l.mesh;
    }
  }

  /** Lists everything for the next picture. */
  list(): void {
    const { raft, land } = this;
    const base = this.level + DECK;
    const down = this.sink * 1.6;
    const { w } = raft.level;
    raft.tiles.forEach((t, i) => {
      const q = this.tiles[i];
      const [x, z] = toWorld(t.x, t.z);
      const odd = ((t.c % w) + Math.floor(t.c / w)) % 2;
      q.x = x;
      q.z = z;
      const late = Math.max(0, down * 1.5 - (i % 7) * 0.07);
      q.y = base + t.y - late;
      q.on = t.up > 0 && q.y > this.level - 0.6;
      // the slopes in the tile's own directions (every second one is turned by a quarter)
      q.roll = odd ? -t.sz : t.sx;
      q.nod = odd ? -t.sx : -t.sz;
      if (q.on) land.things.push(q);
    });
    // the water under the wood is darker
    const wide = (raft.level.w * TILE) / 2;
    const long = (raft.level.h * TILE) / 2;
    if (!this.sink) land.shades.push(RAFT_AT.x, this.level + 0.02, RAFT_AT.z, 0.5 * Math.min(1, raft.clock / 1.5), wide * 1.5 * C, -wide * 1.5 * S, long * 1.5 * S, long * 1.5 * C, 0, 0);
    for (const l of this.logs) {
      const { log, mesh, thing: q } = l;
      q.on = log.state !== 'gone' && (log.state !== 'sky' || raft.clock >= log.at) && this.sink < 0.9;
      if (!q.on) continue;
      if (log.fresh) {
        log.body.lay(log.s);
        land.moved(mesh, log.body.points.data);
        log.fresh = false;
      }
      // somebody ran into it: it hops and shines
      const hit = log.hit < 0.5 ? Math.sin((log.hit / 0.5) * Math.PI) : 0;
      q.y = base + log.y + log.high - down + 0.16 * hit * Math.abs(Math.cos(log.hit * 18));
      q.roll = log.sx * TILE;
      q.nod = -log.sz * TILE;
      q.lit = 0.5 + 0.2 * log.shine + 0.4 * hit;
      land.things.push(q);
      if (!this.sink) this.shadow(log, base);
    }
    for (const p of this.poles) land.things.push(p);
  }

  /** Soft shadows on the wood under an arrow. */
  private shadow(l: Log, base: number): void {
    const { raft, land } = this;
    const put = (x: number, z: number, k: number, r: number) => {
      const t = raft.tileAt(x, z);
      if (!t) return;
      const [a, b] = toWorld(x + 0.05, z - 0.02);
      land.shades.push(a, base + t.y + 0.006, b, k, r, 0, 0, r, t.sx * C + t.sz * S, t.sz * C - t.sx * S);
    };
    if (l.state === 'sky') {
      const k = Math.max(0, 1 - l.high / 6);
      put(l.mid[0], l.mid[2], 0.5 * k, 0.75 - 0.2 * k);
      return;
    }
    if (l.state === 'lie' || l.state === 'bump') {
      const cells = raft.board.get(l.id)?.cells ?? [];
      cells.forEach((c, i) => {
        const [x, z] = cellAt(raft.level, c);
        put(x, z, 0.42, 0.40);
        if (i + 1 < cells.length) {
          const [x1, z1] = cellAt(raft.level, cells[i + 1]);
          put((x + x1) / 2, (z + z1) / 2, 0.3, 0.36);
        }
      });
    }
  }

  free(): void {
    for (const l of this.logs) this.land.away(l.mesh);
    this.logs.length = 0;
    this.tiles.length = 0;
  }
}
