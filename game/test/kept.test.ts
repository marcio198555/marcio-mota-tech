// 5.0: what stays on the graphics chip after a place in 3D was left (src/kept.ts).
export {};
let bad = 0;
const ok = (c: boolean, what: string): void => {
  if (!c) bad++;
  console.log((c ? '  ok   ' : '  FAIL ') + what);
};
const G = globalThis as unknown as Record<string, unknown>;
let hear = (): void => {};
const doc = { hidden: false, documentElement: { dataset: {} }, addEventListener: (_: string, f: () => void) => void (hear = f) };
G.document = doc;
G.location = { search: '' };
G.localStorage = { getItem: () => null, setItem: () => {} };
let gb = 8;
Object.defineProperty(globalThis, 'navigator', { value: { get deviceMemory() { return gb; } }, configurable: true });
// a clock that the test turns
let now = 0, id = 0;
const jobs = new Map<number, [number, () => void]>();
G.setTimeout = (f: () => void, ms: number) => (jobs.set(++id, [now + ms, f]), id);
G.clearTimeout = (i: number) => void jobs.delete(i);
const pass = (ms: number): void => {
  now += ms;
  for (const [i, [at, f]] of [...jobs]) if (at <= now) (jobs.delete(i), f());
};

const { meetChip } = await import('../src/chip');
const { entered, left, letGo, lowMemory, onSpare, roomy } = await import('../src/kept');
let gone: string[] = [];
const leave = (w: string) => left(w, () => void gone.push(w));

meetChip('Adreno (TM) 750');
ok(roomy() === 3, 'a strong phone');
leave('egg');
pass(11000);
ok(!gone.length, 'it stays for some seconds');
entered('egg');
pass(60000);
ok(!gone.length, 'who comes back finds it, and it is not taken away while it is used');
leave('egg');
entered('kart');
ok(gone.join() === 'egg', 'another place opens: it goes at once');
leave('kart');
leave('isle');
ok(gone.join() === 'egg,kart', 'only the last place stays');
pass(13000);
ok(gone.join() === 'egg,kart,isle', 'and it goes after some seconds');
pass(60000);
letGo();
ok(gone.length === 3, 'nothing goes twice');

let spare = 0;
onSpare(() => spare++);
gone = [];
leave('egg');
lowMemory();
ok(gone.join() === 'egg' && !spare, 'Android asks while somebody plays: what is kept goes, what is used stays');
doc.hidden = true;
hear();
pass(5000);
doc.hidden = false;
hear();
pass(60000);
ok(!spare, 'a short look at something else costs nothing');
doc.hidden = true;
hear();
pass(21000);
ok(spare === 1, 'hidden for long: the buffers of the lens go too');
doc.hidden = false;

for (const [name, mem, want] of [['Adreno (TM) 750', 2, 0], ['Adreno (TM) 750', 3, 1], ['Adreno (TM) 750', 4, 2], ['Mali-G52 MC2', 8, 0], ['Mali-G57 MC2', 4, 1]] as const) {
  meetChip(name);
  gb = mem;
  ok(roomy() === want, `${name}, ${mem} GB: ${roomy()}`);
}
gb = 2;
gone = [];
leave('egg');
pass(100);
ok(!gone.length, 'a weak phone: the next egg may still open right after the last one');
pass(600);
ok(gone.length === 1, 'and then it is gone');
console.log(bad ? `${bad} FAILED` : 'ALL OK');
if (bad) throw new Error('kept');
