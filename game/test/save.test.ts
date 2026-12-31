// 5.0: the player's progress survives (src/store.ts): the copy of the page, the copy of Android (in the backup of the phone), the newer one counts.
import { Store } from '../src/store';

let bad = 0;
const ok = (c: boolean, what: string): void => {
  if (!c) bad++;
  console.log((c ? '  ok   ' : '  FAIL ') + what);
};
const box = new Map<string, string>();
const G = globalThis as unknown as Record<string, unknown>;
G.localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) };
let far = '';
const mirror = { save: (j: string) => void (far = j), load: () => far };
const KEY = 'fletch.save.v1';
const play = (level: number): Store => {
  const s = new Store(mirror);
  s.data.level = level;
  s.flush();
  return s;
};

ok(new Store(mirror).fresh, 'a new player');
play(40);
ok(new Store(mirror).data.level === 40, 'the next start');
const old = box.get(KEY) as string;
play(41);
box.set(KEY, old);
ok(new Store(mirror).data.level === 41, 'Android killed the page before it wrote its own copy: the newer copy counts');
const late = far;
play(42);
far = late;
ok(new Store(mirror).data.level === 42, 'the copy of Android is the older one');
play(43);
box.clear();
const n = new Store(mirror);
ok(n.data.level === 43 && !n.fresh, 'a new phone: only the copy from the backup is there');
n.flush();
ok(new Store(mirror).data.level === 43 && box.has(KEY), 'and the page has its own copy again');
box.set(KEY, '{"level":4');
ok(new Store(mirror).data.level === 43, 'a damaged copy of the page');
far = 'x';
box.clear();
ok(new Store(mirror).fresh, 'both damaged: a fresh start, no error');
box.set(KEY, JSON.stringify({ v: 1, level: 60, wins: 59 }));
far = JSON.stringify({ v: 1, level: 12, wins: 11 });
ok(new Store(mirror).data.level === 60, 'saves of older versions (no number): the copy of the page, as before');
G.localStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
ok(new Store(mirror).data.level === 12, 'storage blocked: the copy of Android');
console.log(bad ? `${bad} FAILED` : 'ALL OK');
if (bad) throw new Error('save');
