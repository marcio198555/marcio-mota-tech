// What somebody who wants to break in would try, against the rules of rules.json (both games over the net):
// node test_break_in.mjs        (the stand-in server checks every request with the same rules as the real one)
import { spawn } from 'node:child_process';

const srv = spawn('node', [new URL('./server.mjs', import.meta.url).pathname, '0', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
const port = await new Promise((r) => srv.stdout.once('data', (d) => r(JSON.parse(String(d).split('\n')[0]).port)));
const base = `http://127.0.0.1:${port}`;
const NOW = { '.sv': 'timestamp' };
let bad = 0;
const sign = async () => (await (await fetch(`${base}/id/v1/accounts:signUp`, { method: 'POST', body: '{}' })).json()).idToken;
const uid = (t) => t.slice(3);
const ask = async (who, what, path, body) => (await fetch(`${base}/db/${path}.json?${who ? 'auth=' + who : ''}${what === 'GET' ? '' : '&x-http-method-override=' + what}`, what === 'GET' ? {} : { method: 'POST', body: what === 'DELETE' ? '' : JSON.stringify(body) })).status;
const say = async (allowed, text, who, what, path, body) => {
  const code = await ask(who, what, path, body);
  if ((code === 200 || code === 204) !== allowed) {
    bad++;
    console.log(`  FAIL ${allowed ? 'should be allowed' : 'should be refused'}: ${text} (${code})`);
  }
};
const no = (...a) => say(false, ...a);
const yes = (...a) => say(true, ...a);
const later = (ms) => fetch(`${base}/_clock?add=${ms}`, { method: 'POST' });
const reset = () => fetch(`${base}/_reset`, { method: 'POST' });

const [host, guest, third, thief] = [await sign(), await sign(), await sign(), await sign()];
const KEY = 'abcdefghij';
const seat = (who, key = KEY) => ({ u: uid(who), k: key, n: 5, y: 3, z: 0, l: 1, at: NOW, h: NOW });
const room = (who, more = {}) => ({ k: KEY, c: 1, v: 1, o: 0, at: NOW, q: { 0: seat(who) }, ...more });
const R = 'v1/k/17';
/** A room with a host and a guest, a round that runs for 100 s. */
const full = async () => {
  await reset();
  await yes('a room', host, 'PUT', R, room(host));
  await yes('a guest', guest, 'PUT', `${R}/q/1`, seat(guest));
  await yes('a round', host, 'PUT', `${R}/r/0`, { m: 2, d: 99, at: NOW });
  await yes('go', host, 'PUT', `${R}/r/0/go`, NOW);
  await yes('a line of the host', host, 'PUT', `${R}/p/0`, 'abc');
  await later(100000);
  await yes('host lives', host, 'PUT', `${R}/q/0/h`, NOW);
  await yes('guest lives', guest, 'PUT', `${R}/q/1/h`, NOW);
};

// ---- into a seat of somebody else -------------------------------------------------------------------------------------------
await full();
for (const who of [guest, thief]) {
  await no('the whole seat of the host', who, 'PUT', `${R}/q/0`, seat(who));
  await no('his toy', who, 'PUT', `${R}/q/0/y`, 9);
  await no('his number', who, 'PUT', `${R}/q/0/u`, uid(who));
  await no('that he has left', who, 'PUT', `${R}/q/0/x`, true);
  await no('his sign of life', who, 'PUT', `${R}/q/0/h`, NOW);
  await no('his gesture', who, 'PUT', `${R}/q/0/e`, 1);
  await no('his line', who, 'PUT', `${R}/p/0`, 'zzz');
  await no('his line, by change', who, 'PATCH', `${R}/p`, { 0: 'zzz' });
  await no('his seat, by change', who, 'PATCH', `${R}/q`, { 0: seat(who) });
  await no('taking his seat away', who, 'DELETE', `${R}/q/0`);
  await no('taking his line away', who, 'DELETE', `${R}/p/0`);
  await no('his time', who, 'PUT', `${R}/f/0/0`, 95000);
}
await no('my own seat taken away', guest, 'DELETE', `${R}/q/1`);
await no('my number changed to his', guest, 'PUT', `${R}/q/1/u`, uid(host));

// ---- the room taken over ----------------------------------------------------------------------------------------------------
await no('the room written anew by the guest', guest, 'PUT', R, room(guest));
await no('by somebody outside', thief, 'PUT', R, room(thief));
await no('its key changed', thief, 'PUT', `${R}/k`, 'zzzzzzzzzz');
await no('its class changed', guest, 'PUT', `${R}/c`, 3);
await no('made older, to be free', guest, 'PUT', `${R}/at`, 1);
await no('made younger', host, 'PUT', `${R}/at`, NOW);
await no('the round changed', guest, 'PUT', `${R}/r/0`, { m: 1, d: 1, at: NOW });
await no('the round taken away', guest, 'DELETE', `${R}/r/0`);
await no('go taken away', guest, 'DELETE', `${R}/r/0/go`);
await no('a change at the root', thief, 'PATCH', 'v1', { 'k/17/k': 'zzzzzzzzzz' });
await no('a change above the room', thief, 'PATCH', 'v1/k', { 17: room(thief) });
await no('everything taken away', thief, 'DELETE', 'v1');
await no('all rooms taken away', thief, 'DELETE', 'v1/k');
await no('writing without any number', '', 'PUT', 'v1/k/18', room(thief));

// ---- the guest takes the room away under the others --------------------------------------------------------------------------
await no('the room deleted by the guest while the host is there', guest, 'DELETE', R);
await no('the seats deleted', guest, 'DELETE', `${R}/q`);
await no('the lines deleted', guest, 'DELETE', `${R}/p`);
await no('the room replaced by nothing', guest, 'PUT', R, null);
await no('deleted by change', guest, 'PATCH', 'v1/k', { 17: null });
await no('deleted from outside', thief, 'DELETE', R);
await later(31000);
await yes('when the host has been silent for half a minute the last one may clear the room', guest, 'DELETE', R);

// ---- reading the rooms of others ------------------------------------------------------------------------------------------
await full();
await no('a room from outside', thief, 'GET', R);
await no('its key', thief, 'GET', `${R}/k`);
await no('its seats', thief, 'GET', `${R}/q`);
await no('a line', thief, 'GET', `${R}/p/0`);
await no('all rooms', thief, 'GET', 'v1/k');
await no('everything', thief, 'GET', 'v1');
await no('the root', thief, 'GET', '');
await no('reading without any number', '', 'GET', 'v1/kw/1');

// ---- packets that are too big, things that do not belong -----------------------------------------------------------------------
await no('a line of 601 letters', host, 'PUT', `${R}/p/0`, 'a'.repeat(601));
await yes('600 are the most', host, 'PUT', `${R}/p/0`, 'a'.repeat(600));
await no('a line that is a tree', host, 'PUT', `${R}/p/0`, { a: 'b' });
await no('something under the line', host, 'PUT', `${R}/p/0/x`, 'b');
await no('a word of my own in the room', host, 'PUT', `${R}/hello`, 'world');
await no('in my seat', guest, 'PUT', `${R}/q/1/hello`, 'world');
await no('a long number as gesture', guest, 'PUT', `${R}/q/1/e`, 1e12);
await no('half a gesture', guest, 'PUT', `${R}/q/1/e`, 1.5);
await no('a toy that is text', guest, 'PUT', `${R}/q/1/y`, 'x'.repeat(100));
await no('a key of a thousand letters', guest, 'PUT', `${R}/q/1/k`, 'k'.repeat(1000));
await no('a round with a strange name', guest, 'PUT', `${R}/r/123456789`, { m: 0, d: 0, at: NOW });
await no('times for a round with a strange name', guest, 'PUT', `${R}/f/99999/1`, 95000);
await no('a ninth line', guest, 'PUT', `${R}/p/8`, 'abc');
await no('a room with a strange number', thief, 'PUT', 'v1/k/0017', room(thief));
await no('a room beyond the last', thief, 'PUT', 'v1/k/1000', room(thief));
await reset();
await no('a room with a thousand things in it', thief, 'PUT', R, room(thief, Object.fromEntries(Array.from({ length: 1000 }, (_, i) => ['a' + i, i]))));
await no('half a class', thief, 'PUT', R, room(thief, { c: 1.5 }));
await no('a room born an hour ago', thief, 'PUT', R, room(thief, { at: 1 }));
await no('a room born tomorrow', thief, 'PUT', R, room(thief, { at: 4e12 }));

// ---- times that cannot be ------------------------------------------------------------------------------------------------------
await full();
const t = `${R}/f/0/1`;
for (const [text, v] of [['nothing', 0], ['below zero', -95000], ['under 20 s', 19999], ['faster than the clock of the server', 60000], ['longer than the race has run', 120000], ['a quarter of an hour and more', 900001], ['text', '95000'], ['true', true], ['a tree', { a: 95000 }]]) await no('a time: ' + text, guest, 'PUT', t, v);
await no('a time for a round that was never set', guest, 'PUT', `${R}/f/1/1`, 95000);
await yes('a time that fits', guest, 'PUT', t, 95000);
await no('changed afterwards', guest, 'PUT', t, 94000);
await no('taken away to try again', guest, 'DELETE', t);
await later(60000);
await no('reported much too late', host, 'PUT', `${R}/f/0/0`, 95000);

// ---- a room kept open for ever; all thousand rooms taken ------------------------------------------------------------------------
await full();
await later(3600000);
await yes('after an hour even a busy room is free for others', thief, 'PUT', R, room(thief));
await reset();
await yes('a room', host, 'PUT', R, room(host));
await later(60000);
await yes('still alive after a minute', host, 'PUT', `${R}/q/0/h`, NOW);
await later(100000);
await no('not free while somebody has said something in the last two minutes', thief, 'PUT', R, room(thief));
await later(30000);
await yes('two silent minutes and it is free', thief, 'PUT', R, room(thief));
await no('a ticket for a room of somebody else', guest, 'PUT', 'v1/kw/1', { u: uid(guest), s: '17', k: KEY, at: NOW });
await yes('a ticket for a young room', thief, 'PUT', 'v1/kw/1', { u: uid(thief), s: '17', k: KEY, at: NOW });
await later(61000);
await no('no ticket any more for a room older than a minute', thief, 'PUT', 'v1/kw/1', { u: uid(thief), s: '17', k: KEY, at: NOW });
// one number can take every room (nothing in the rules can count them), but it has to stay and keep talking
await reset();
let taken = 0;
for (let i = 0; i < 1000; i++) if ((await ask(thief, 'PUT', `v1/k/${i}`, room(thief))) === 200) taken++;
console.log(`     one number could open ${taken} of 1000 rooms`);
await no('then nobody else finds a room', host, 'PUT', 'v1/k/500', room(host));
await later(121000);
await yes('two minutes after the flood stops, the rooms are free again', host, 'PUT', 'v1/k/500', room(host));
await yes('every one of them', guest, 'PUT', 'v1/k/999', room(guest));

// ---- the duel ---------------------------------------------------------------------------------------------------------------------
await reset();
const D = 'v1/m/5';
const two = (who) => ({ u: uid(who), k: KEY, n: 1, y: 1, l: 1, at: NOW });
await yes('duel: a room', host, 'PUT', D, { a: two(host), d: 7 });
await no('duel: read from outside', thief, 'GET', D);
await no('duel: all rooms', thief, 'GET', 'v1/m');
await no('duel: taken over', thief, 'PUT', D, { a: two(thief), d: 7 });
await yes('duel: the guest', guest, 'PUT', `${D}/b`, two(guest));
await no('duel: a third', third, 'PUT', `${D}/b`, two(third));
await no('duel: the seat of the other', guest, 'PUT', `${D}/a`, two(guest));
await no('duel: the guest deletes the room under the host', guest, 'DELETE', D);
await no('duel: the host deletes it under the guest', host, 'DELETE', D);
await no('duel: the host wipes it under the guest', host, 'PUT', D, { a: two(host), d: 8 });
await no('duel: deleted from outside', thief, 'DELETE', D);
await yes('duel: a line', guest, 'PUT', `${D}/g/0/b`, 'abc');
await no('duel: a line of the other', guest, 'PUT', `${D}/g/0/a`, 'abc');
await no('duel: a line too long', guest, 'PUT', `${D}/g/0/b`, 'abc' + 'a'.repeat(500));
await no('duel: a shorter line', guest, 'PUT', `${D}/g/0/b`, 'a');
await yes('duel: the guest leaves', guest, 'PUT', `${D}/b/q`, true);
await yes('duel: then the host clears the room', host, 'DELETE', D);
await yes('duel: a new room', host, 'PUT', D, { a: two(host), d: 7 });
await yes('duel: alone, the host clears it', host, 'DELETE', D);
await yes('duel: and another', host, 'PUT', D, { a: two(host), d: 7 });
await yes('duel: a guest', guest, 'PUT', `${D}/b`, two(guest));
await yes('duel: the host leaves', host, 'PUT', `${D}/a/q`, true);
await yes('duel: the guest, last one, clears it', guest, 'DELETE', D);
await no('duel: a left race of a thousand letters', thief, 'PUT', 'v1/r/1', { c: 'a'.repeat(1000), n: 1, y: 1, l: 1, t: 9000, at: NOW });
await no('duel: a left race of 1 s', thief, 'PUT', 'v1/r/1', { c: 'a'.repeat(30), n: 1, y: 1, l: 1, t: 1000, at: NOW });
await no('duel: words in a left race', thief, 'PUT', 'v1/r/1', { c: 'hello world, call me on the phone', n: 1, y: 1, l: 1, t: 9000, at: NOW });

srv.kill();
console.log(bad ? `${bad} FAILED` : 'break-in attempts: all refused');
process.exit(bad ? 1 : 0);
