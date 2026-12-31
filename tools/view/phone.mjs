// Listens to the page of the app on an emulated phone (adb forward tcp:9333 …): what the script does in the first seconds. node tools/view/phone.mjs [secs]
const secs = Number(process.argv[2] || 35), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let t; for (let i = 0; i < 200 && !t; i++) { try { t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page' && /index|appassets|http/.test(x.url)); } catch {} if (!t) await wait(100); }
if (!t) { console.log('no page to listen to'); process.exit(0); }
const w = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, x) => { w.onopen = r; w.onerror = x; }); let id = 0; const open = new Map();
w.onmessage = (m) => { const d = JSON.parse(m.data); open.get(d.id)?.(d.result ?? d.error); };
const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); w.send(JSON.stringify({ id, method, params })); });
const say = async () => console.log((await send('Runtime.evaluate', { expression: `JSON.stringify({ lite: document.documentElement.dataset.lite, chip: (() => { const g = document.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_debug_renderer_info'); return g && [String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)), !!g.getExtension('KHR_parallel_shader_compile')]; })(), dpr: devicePixelRatio, size: [innerWidth, innerHeight], mem: navigator.deviceMemory, cores: navigator.hardwareConcurrency, heap: performance.memory && performance.memory.usedJSHeapSize, first: performance.getEntriesByType('paint').map((x) => [x.name, Math.round(x.startTime)]) })`, returnByValue: true })).result?.value);
setTimeout(() => void say(), 9000); setTimeout(() => void say(), 12500);
await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 2000 }); await send('Profiler.start'); console.log('listening', new Date().toISOString().slice(11, 23)); for (let i = 0; i < secs && w.readyState === 1; i++) await wait(1000); if (w.readyState !== 1) { console.log('the page stopped answering'); process.exit(0); }
const p = (await send('Profiler.stop')).profile, N = new Map(p.nodes.map((n) => [n.id, n])), up = new Map(p.nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id])));
const nm = (i) => { const f = N.get(i).callFrame; return f.functionName || `(${f.lineNumber + 1}:${f.columnNumber})`; }; const own = {}, whole = {}, blocks = []; let at = 0, cur = null;
p.samples.forEach((s, k) => { const d = p.timeDeltas[k] / 1000; at += d; const n = nm(s); own[n] = (own[n] || 0) + d; const seen = new Set(); for (let j = s; j; j = up.get(j)) seen.add(nm(j)); for (const q of seen) whole[q] = (whole[q] || 0) + d;
  const idle = n === '(idle)' || n === '(program)' ; const top = [...seen].slice(-3, -1).reverse().join(' > ') || n; if (cur && cur.top === top) cur.ms += d; else { if (cur && cur.ms > 250) blocks.push(cur); cur = { top, ms: d, at: Math.round(at) }; } });
const show = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k).map(([a, b]) => `${a} ${Math.round(b)}`).join(', ');
console.log('own ms:', show(own, 25)); console.log('with all below:', show(whole, 50)); console.log('long pieces (at ms, ms):'); for (const b of blocks.slice(0, 40)) console.log(' ', b.at, Math.round(b.ms), b.top);
await say(); process.exit(0);
