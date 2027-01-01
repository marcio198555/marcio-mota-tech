// 5.0: a stand-in for the free server of the online duel, for tests on this machine: the parts of Firebase's REST interface
// that src/online.ts uses (sign-in without a name, reading, writing, listening), with the real rules (rules.json) checked for
// every request. Nothing of it is in the game.
//
//   node server.mjs [port] [lag in ms] [jitter in ms] [lost writes in percent]
//   GET  /_dump            everything that is stored
//   GET  /_listening       how many listeners are open
//   POST /_expire          every pass has run out
//   GET  /_numbers         the phones that have a number (accounts:delete takes one away)
//   POST /_reset           empties it
//   POST /_clock?add=MS    the server's clock goes forward (to try what is too old)
//   POST /_down?on=1       every request fails (to try a lost connection)
//   POST /_full?on=1       the free month is used up: everything is turned away (to try « server full »)
//   POST /_fail?code=429   every request is answered with this code and the listening is cut (0: all is well again)
//   POST /_most?n=N        at most N listeners at once (the free plan: 100)
//   GET  /_bytes           about what the server has sent to every phone (bodies, headers, encryption), and how many messages

import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const targaryen = createRequire(import.meta.url)('targaryen');
const rules = JSON.parse(fs.readFileSync(new URL('./rules.json', import.meta.url), 'utf8'));
const LAG = Number(process.argv[3] ?? 60);
const JITTER = Number(process.argv[4] ?? 0);
const LOSS = Number(process.argv[5] ?? 0) / 100;
/** One way, this time. */
const way = () => LAG / 2 + Math.random() * Math.max(10, JITTER);
let full = false;
/** Every request is turned away with this code (0: none). */
let fail = 0;
let most = 100;
/** What leaves the server, per phone: the real one counts headers and encryption too. */
const bytes = {};
const HEADERS = 250;
const TLS = 29;
const count = (uid, n) => {
  const b = (bytes[uid ?? '-'] ??= { bytes: 0, messages: 0 });
  b.bytes += n;
  b.messages++;
};

let clock = 0;
let last = 0;
let down = false;
/** The time of the server; never twice the same (rules compare with it). */
const now = () => (last = Math.max(last + 1, Date.now() + clock));
let db = targaryen.database(rules, null, now());
const who = new Map(); // token -> uid
const fresh = new Map(); // refresh token -> uid
let seq = 0;
const listeners = new Set();
export const log = [];

/** (targaryen remembers who wrote last and takes that for a request without a pass: so nobody is put back.) */
const nobody = (d) => new d.constructor({ rules: d.rules, data: d.root, auth: null, now: d.timestamp, debug: d.debug });
const valueAt = (path) => {
  let v = db.root.$value();
  for (const k of path.split('/').filter(Boolean)) v = v && typeof v === 'object' ? v[k] ?? null : null;
  return v ?? null;
};
/** Fills in the values the server knows: the time, and « one more ». */
const settle = (v, path, at) => {
  if (v && typeof v === 'object') {
    if ('.sv' in v) return v['.sv'] === 'timestamp' ? at : (valueAt(path) ?? 0) + v['.sv'].increment;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, settle(x, `${path}/${k}`, at)]));
  }
  return v;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function send(res, code, body, head = {}) {
  if (res.phone) count(res.phone, HEADERS + TLS + (body === undefined ? 0 : JSON.stringify(body).length));
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache', ...head });
  res.end(body === undefined ? '' : JSON.stringify(body));
}
const refuse = (res, why) => {
  log.push(why);
  send(res, 401, { error: 'Permission denied' });
};

function tell(path, kind, data) {
  for (const l of [...listeners]) {
    if (!db.as({ uid: l.uid }).read(l.path, { now: now() }).allowed) {
      l.write('cancel', null);
      listeners.delete(l);
      continue;
    }
    if (path === l.path || path.startsWith(l.path + '/')) l.write(kind, { path: path.slice(l.path.length) || '/', data });
    else if (l.path.startsWith(path + '/') || path === '') l.write('put', { path: '/', data: valueAt(l.path) });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 200, undefined, { 'Access-Control-Allow-Methods': 'GET, PUT, POST, PATCH, DELETE', 'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] ?? '*' });
  let raw = '';
  for await (const c of req) raw += c;
  if (url.pathname === '/_dump') return send(res, 200, db.root.$value() ?? null);
  if (url.pathname === '/_log') return send(res, 200, log);
  if (url.pathname === '/_listening') return send(res, 200, listeners.size);
  if (url.pathname === '/_expire') return send(res, 200, (who.clear(), true));
  if (url.pathname === '/_numbers') return send(res, 200, [...fresh.values()]);
  if (url.pathname === '/_reset') {
    db = targaryen.database(rules, null, now());
    listeners.clear();
    log.length = 0;
    return send(res, 200, true);
  }
  if (url.pathname === '/_clock') return send(res, 200, (clock += Number(url.searchParams.get('add') ?? 0)));
  if (url.pathname === '/_down') return send(res, 200, (down = url.searchParams.get('on') === '1'));
  if (url.pathname === '/_full') return send(res, 200, (full = url.searchParams.get('on') === '1'));
  if (url.pathname === '/_fail') {
    fail = Number(url.searchParams.get('code') ?? 0);
    if (fail) for (const l of [...listeners]) l.cut();
    return send(res, 200, fail);
  }
  if (url.pathname === '/_most') return send(res, 200, (most = Number(url.searchParams.get('n') ?? 100)));
  if (url.pathname === '/_bytes') return send(res, 200, bytes);
  await wait(way());
  if (down) return req.socket.destroy();
  if (full) return send(res, 503, { error: 'Quota exceeded' });
  if (fail) return send(res, fail, { error: 'turned away' });
  if (LOSS && req.method === 'POST' && url.pathname.startsWith('/db/') && Math.random() < LOSS) return req.socket.destroy();
  if (raw.length > 4000) return send(res, 413, { error: 'Payload too large' });
  if (url.pathname.endsWith('accounts:signUp')) {
    const uid = 'user' + ++seq;
    who.set('id-' + uid, uid);
    fresh.set('re-' + uid, uid);
    await wait(LAG / 2);
    return send(res, 200, { idToken: 'id-' + uid, refreshToken: 're-' + uid, expiresIn: '3600', localId: uid });
  }
  if (url.pathname.endsWith('accounts:delete')) {
    let token = '';
    try {
      token = JSON.parse(raw).idToken;
    } catch {
      /* no pass */
    }
    const uid = who.get(token);
    if (!uid) return send(res, 400, { error: { code: 400, message: 'INVALID_ID_TOKEN' } });
    fresh.delete('re-' + uid);
    for (const [t, u] of who) if (u === uid) who.delete(t);
    return send(res, 200, {});
  }
  if (url.pathname.endsWith('/v1/token')) {
    const uid = fresh.get(new URLSearchParams(raw).get('refresh_token'));
    if (!uid) return send(res, 400, { error: { code: 400, message: 'USER_NOT_FOUND' } });
    who.set('id2-' + uid, uid);
    return send(res, 200, { id_token: 'id2-' + uid, refresh_token: 're-' + uid, expires_in: '3600', user_id: uid });
  }
  if (!url.pathname.startsWith('/db/') || !url.pathname.endsWith('.json')) return send(res, 404, { error: 'not here' });
  const path = url.pathname.slice(3, -5).replace(/\/$/, '');
  const method = req.method === 'POST' ? url.searchParams.get('x-http-method-override') ?? 'POST' : req.method;
  const quiet = url.searchParams.get('print') === 'silent';
  const token = url.searchParams.get('auth');
  if (token && !who.has(token)) return send(res, 401, { error: 'Auth token is expired' });
  const auth = token ? { uid: who.get(token), provider: 'anonymous' } : null;
  const at = now();
  const me = db.as(auth);
  res.phone = auth?.uid;

  if (method === 'GET') {
    const by = url.searchParams.get('orderBy');
    const keep = Number(url.searchParams.get('limitToLast') ?? 0);
    const ok = me.read(path, { now: at });
    if (!ok.allowed) return refuse(res, `read ${path} by ${auth?.uid}`);
    if ((req.headers.accept ?? '').includes('text/event-stream')) {
      if (listeners.size >= most) return send(res, 503, { error: 'Too many connections' });
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' });
      const l = {
        path,
        uid: auth?.uid,
        cut: () => {
          listeners.delete(l);
          res.end();
        },
        // late and unevenly, but never one before another (as on one connection)
        due: 0,
        write: (event, data) => {
          const text = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
          count(auth?.uid, text.length + TLS);
          l.due = Math.max(l.due, Date.now() + way());
          setTimeout(() => res.write(text), l.due - Date.now());
        },
      };
      l.write('put', { path: '/', data: valueAt(path) });
      listeners.add(l);
      const beat = setInterval(() => l.write('keep-alive', null), 30000);
      // (the answer closes when the phone stops listening; the request has closed long before)
      res.on('close', () => {
        listeners.delete(l);
        clearInterval(beat);
      });
      return;
    }
    let v = valueAt(path);
    if (by && v && typeof v === 'object') {
      const key = JSON.parse(by);
      const list = Object.entries(v).sort((a, b) => (a[1]?.[key] ?? 0) - (b[1]?.[key] ?? 0));
      v = Object.fromEntries(keep ? list.slice(-keep) : list);
    }
    await wait(LAG / 2);
    return send(res, 200, v);
  }

  let body = null;
  if (method !== 'DELETE') {
    try {
      body = JSON.parse(raw);
    } catch {
      return send(res, 400, { error: 'Invalid data; couldn\'t parse JSON object.' });
    }
  }
  if (method === 'PATCH') {
    const patch = Object.fromEntries(Object.entries(body).map(([k, v]) => [k, settle(v, `${path}/${k}`, at)]));
    const r = me.update(path, patch, at);
    if (!r.allowed) return refuse(res, `patch ${path} ${JSON.stringify(patch)} by ${auth?.uid}`);
    db = nobody(r.newDatabase);
    tell(path, 'patch', patch);
    await wait(LAG / 2);
    return send(res, 200, patch);
  }
  const value = method === 'DELETE' ? null : settle(body, path, at);
  const r = me.write(path, value, { now: at });
  if (!r.allowed) return refuse(res, `${method} ${path} ${JSON.stringify(value)} by ${auth?.uid}`);
  db = nobody(r.newDatabase);
  tell(path, 'put', value);
  await wait(LAG / 2);
  if (quiet) return send(res, 204);
  send(res, 200, value);
});

const port = Number(process.argv[2] ?? 0);
server.listen(port, '127.0.0.1', () => console.log(JSON.stringify({ port: server.address().port })));
