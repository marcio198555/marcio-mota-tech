// 5.0: a stand-in for the free server of the online duel, for tests on this machine: the parts of Firebase's REST interface
// that src/online.ts uses (sign-in without a name, reading, writing, listening), with the real rules (rules.json) checked for
// every request. Nothing of it is in the game.
//
//   node server.mjs [port] [lag in ms]
//   GET  /_dump            everything that is stored
//   POST /_reset           empties it
//   POST /_clock?add=MS    the server's clock goes forward (to try what is too old)
//   POST /_down?on=1       every request fails (to try a lost connection)

import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const targaryen = createRequire(import.meta.url)('targaryen');
const rules = JSON.parse(fs.readFileSync(new URL('./rules.json', import.meta.url), 'utf8'));
const LAG = Number(process.argv[3] ?? 60);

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
  if (url.pathname === '/_reset') {
    db = targaryen.database(rules, null, now());
    listeners.clear();
    log.length = 0;
    return send(res, 200, true);
  }
  if (url.pathname === '/_clock') return send(res, 200, (clock += Number(url.searchParams.get('add') ?? 0)));
  if (url.pathname === '/_down') return send(res, 200, (down = url.searchParams.get('on') === '1'));
  await wait(LAG / 2 + Math.random() * 10);
  if (down) return req.socket.destroy();
  if (url.pathname.endsWith('accounts:signUp')) {
    const uid = 'user' + ++seq;
    who.set('id-' + uid, uid);
    fresh.set('re-' + uid, uid);
    await wait(LAG / 2);
    return send(res, 200, { idToken: 'id-' + uid, refreshToken: 're-' + uid, expiresIn: '3600', localId: uid });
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

  if (method === 'GET') {
    const by = url.searchParams.get('orderBy');
    const most = Number(url.searchParams.get('limitToLast') ?? 0);
    const ok = me.read(path, { now: at });
    if (!ok.allowed) return refuse(res, `read ${path} by ${auth?.uid}`);
    if ((req.headers.accept ?? '').includes('text/event-stream')) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' });
      const l = {
        path,
        uid: auth?.uid,
        write: (event, data) => setTimeout(() => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`), LAG / 2),
      };
      l.write('put', { path: '/', data: valueAt(path) });
      listeners.add(l);
      const beat = setInterval(() => l.write('keep-alive', null), 30000);
      req.on('close', () => {
        listeners.delete(l);
        clearInterval(beat);
      });
      return;
    }
    let v = valueAt(path);
    if (by && v && typeof v === 'object') {
      const key = JSON.parse(by);
      const list = Object.entries(v).sort((a, b) => (a[1]?.[key] ?? 0) - (b[1]?.[key] ?? 0));
      v = Object.fromEntries(most ? list.slice(-most) : list);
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
    db = r.newDatabase;
    tell(path, 'patch', patch);
    await wait(LAG / 2);
    return send(res, 200, patch);
  }
  const value = method === 'DELETE' ? null : settle(body, path, at);
  const r = me.write(path, value, { now: at });
  if (!r.allowed) return refuse(res, `${method} ${path} ${JSON.stringify(value)} by ${auth?.uid}`);
  db = r.newDatabase;
  tell(path, 'put', value);
  await wait(LAG / 2);
  if (quiet) return send(res, 204);
  send(res, 200, value);
});

const port = Number(process.argv[2] ?? 0);
server.listen(port, '127.0.0.1', () => console.log(JSON.stringify({ port: server.address().port })));
