// Takes one thing out of the running page of the app on an emulated phone (see bisect.sh): node tools/view/cut.mjs NAME
const CSS = (t) => `(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(t)}; document.head.append(s); return 'css in'; })()`;
const OFF = (...n) => `(() => { const v = __g.view, r = []; for (const n of ${JSON.stringify(n)}) { r.push(n + ':' + typeof v[n]); v[n] = () => {}; } return r.join(' '); })()`;
const CUTS = {
  none: `'nothing'`, stars: CSS('.wstars{display:none!important}'), anim: CSS('*,*::before,*::after{animation:none!important;transition:none!important}'),
  filter: CSS('*,*::before,*::after{filter:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}'), mask: CSS('*,*::before,*::after{-webkit-mask:none!important;mask:none!important;mix-blend-mode:normal!important;-webkit-background-clip:border-box!important;background-clip:border-box!important}'),
  rays: CSS('.ws-rays{display:none!important}'), hero: CSS('.ws-hero{display:none!important}'), word: CSS('.ws-word{display:none!important}'), row: CSS('.ws-row{display:none!important}'), shadow: CSS('*,*::before,*::after{text-shadow:none!important;box-shadow:none!important}'),
  board: OFF('celebrate', 'finale', 'burst', 'wake'), celebrate: OFF('celebrate'), finale: OFF('finale'), wake: OFF('wake'), plate: OFF('plate'),
  sound: `(() => { __g.store.data.settings.sound = false; __g.store.data.settings.music = false; __g.applySettings(); return 'quiet ' + JSON.stringify(__g.store.data.settings).slice(0, 200); })()`,
  next: `(() => { const t = typeof __g.comeNext; __g.comeNext = async () => {}; return 'comeNext ' + t; })()`,
  all: `(() => { ['celebrate', 'finale', 'burst', 'wake'].forEach((n) => (__g.view[n] = () => {})); const s = document.createElement('style'); s.textContent = '.wstars{display:none!important}'; document.head.append(s); return 'all'; })()`,
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let t;
for (let i = 0; i < 150 && !t; i++) { try { t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page'); } catch {} if (!t) await wait(100); }
if (!t) { console.log('CUT FAILED: no page'); process.exit(0); }
const w = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { w.onopen = r; }); w.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) { console.log(new Date().toISOString().slice(11, 19), 'cut', process.argv[2], '->', d.result?.result?.value ?? 'FAILED ' + JSON.stringify(d.result?.exceptionDetails ?? d.error).slice(0, 300)); process.exit(0); } };
w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `new Promise((r) => { const f = () => (window.__g && document.head ? r(eval(${JSON.stringify(CUTS[process.argv[2]] ?? "'unknown cut'")})) : setTimeout(f, 100)); f(); })`, awaitPromise: true, returnByValue: true } })); await wait(25000); console.log('CUT FAILED: no answer'); process.exit(0);
