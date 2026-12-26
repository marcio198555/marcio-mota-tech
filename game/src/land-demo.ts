// 4.0: a page to look at the lands (index.html?land=meadow, never in the app or on the web site): a toy or a box in the middle, a
// finger turns the camera, buttons for day and night. ?cam=paint: the camera of the path-traced picture, which can be laid beside it.

import { Land3D } from './land3d';
import { ToyShow, allowAnyChip, fetchToyData, toyStage } from './toy-show';
import type { Camera, V3 } from './toy3d';

const LANDS = ['meadow', 'lagoon', 'space', 'candy', 'ocean', 'neon', 'glacier', 'jungle'];
const TOYS: Record<string, string> = { meadow: 'bee', lagoon: 'crab', space: 'rocket', candy: 'cupcake', ocean: 'whale', neon: 'robot', glacier: 'penguin', jungle: 'frog' };
const RAD = Math.PI / 180;

export async function landDemo(host: HTMLElement): Promise<void> {
  allowAnyChip();
  const q = new URLSearchParams(location.search);
  const page = document.createElement('div');
  page.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0c1022;overflow:hidden;touch-action:none';
  const bar = document.createElement('div');
  bar.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:30;display:flex;flex-wrap:wrap;gap:6px;padding:8px;justify-content:center;font:600 13px system-ui';
  const info = document.createElement('div');
  info.style.cssText = 'position:absolute;left:8px;top:8px;z-index:30;color:#fff;font:600 12px ui-monospace,monospace;white-space:pre;pointer-events:none;text-shadow:0 1px 2px #000';
  const side = document.createElement('img');
  side.style.cssText = 'position:absolute;right:0;top:0;width:50%;z-index:20;display:none';
  const crate = document.createElement('canvas');
  crate.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:10;pointer-events:none';
  page.append(crate, side, bar, info);
  host.append(page);
  const stage = toyStage();
  if (!stage) return void (info.textContent = 'no WebGL 2 here');
  stage.ready(true);
  const land = new Land3D(stage.gl);
  stage.land3 = land;
  const show = new ToyShow(page, stage);
  show.open = false;
  let id = q.get('land') || 'meadow';
  const at = { yaw: Number(q.get('yaw') || 0), pitch: Number(q.get('pitch') || 7), night: q.has('night') ? 1 : 0, to: q.has('night') ? 1 : 0, what: q.get('what') || 'toy', cam: q.get('cam') || 'game', still: q.has('still') };
  let missing = '';

  /** The camera: turned around the middle, or where the painter stood. */
  const camera = (): Camera => {
    const [w, h] = [show.width, show.height];
    stage.shift = [0, 0];
    if (at.cam === 'paint') {
      const a = at.yaw * RAD;
      const eye: V3 = [7.4 * Math.sin(a), 0.16, 7.4 * Math.cos(a)];
      const up = Math.sin(12 * RAD);
      return { eye, look: [eye[0] - Math.sin(a), eye[1] + up, eye[2] - Math.cos(a)], focal: (50 / 20.25) * (w / h) };
    }
    const box = at.what === 'box';
    const px = box ? (w * 0.94) / 3.3 : Math.min((w * 0.94) / 2.1, (h * 0.9) / 2.6);
    const mid = box ? 0.75 : 0.06;
    const [a, p] = [at.yaw * RAD, at.pitch * RAD];
    return { eye: [7.4 * Math.sin(a) * Math.cos(p), mid + 7.4 * Math.sin(p), 7.4 * Math.cos(a) * Math.cos(p)], look: [0, mid, 0], focal: (px * 7.4) / h };
  };
  show.camera = camera;

  /** A plain box (3 x 3.5 x 3) in place of the one of the game: only to see what stands beside and behind it. */
  const drawCrate = () => {
    const g = crate.getContext('2d') as CanvasRenderingContext2D;
    crate.width = show.width;
    crate.height = show.height;
    if (at.what !== 'box') return;
    const c = camera();
    const f = [0, 1, 2].map((i) => c.look[i] - c.eye[i]);
    const l = Math.hypot(...f);
    const F = f.map((v) => v / l);
    const r = [-F[2], 0, F[0]].map((v) => v / Math.hypot(F[0], F[2]));
    const u = [r[1] * F[2] - r[2] * F[1], r[2] * F[0] - r[0] * F[2], r[0] * F[1] - r[1] * F[0]];
    const spot = (p: number[]): [number, number] => {
      const d = p.map((v, i) => v - c.eye[i]);
      const [x, y, z] = [r, u, F].map((e) => e[0] * d[0] + e[1] * d[1] + e[2] * d[2]);
      return [crate.width / 2 + (x / z) * c.focal * crate.height, crate.height / 2 - (y / z) * c.focal * crate.height];
    };
    const B = 1.5;
    const faces: [number[][], string, number[]][] = [
      [[[-B, -1, B], [B, -1, B], [B, 2.5, B], [-B, 2.5, B]], '#F2A95C', [0, 0, 1]],
      [[[B, -1, B], [B, -1, -B], [B, 2.5, -B], [B, 2.5, B]], '#D88F48', [1, 0, 0]],
      [[[-B, -1, -B], [-B, -1, B], [-B, 2.5, B], [-B, 2.5, -B]], '#FFC27C', [-1, 0, 0]],
      [[[-B, 2.5, B], [B, 2.5, B], [B, 2.5, -B], [-B, 2.5, -B]], '#FFD9A4', [0, 1, 0]],
    ];
    for (const [pts, color, n] of faces) {
      const d = pts[0].map((v, i) => c.eye[i] - v);
      if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] <= 0) continue;
      g.fillStyle = color;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(...spot(p)) : g.moveTo(...spot(p))));
      g.closePath();
      g.fill();
    }
  };

  const toy = async () => {
    for (const t of show.toys.splice(0)) stage.free(t.mesh);
    const d = at.what === 'toy' ? await fetchToyData(q.get('toy') || TOYS[id] || 'bee') : null;
    if (d) show.add(d).life.look(0, 0, 0.1);
  };
  const go = async () => {
    info.textContent = 'loading ' + id;
    const t0 = performance.now();
    const ok = await land.load(id);
    missing = ok ? '' : ' (not there)';
    state.loaded = ok;
    state.took = performance.now() - t0;
    side.src = `assets/worlds/${id}${at.to ? '' : '-day'}.webp`;
    stage.setLook(land.look(at.night));
    await toy();
    show.play();
  };
  let n = 0;
  let sum = 0;
  let work = 0;
  show.onFrame = (dt) => {
    if (at.night !== at.to) {
      at.night = at.to > at.night ? Math.min(1, at.night + dt / 1.6) : Math.max(0, at.night - dt / 1.6);
      stage.setLook(land.look(at.night));
    }
    stage.night = at.night;
    sum += dt;
    if (++n < 30) return;
    const s = land.stats;
    info.textContent = `${id}${missing}  ${(n / sum).toFixed(0)} fps  ${((sum / n) * 1000).toFixed(1)} ms (own work ${(work / n).toFixed(2)})  ${stage.canvas.width}x${stage.canvas.height}\n${Math.round(s.triangles / 1000)}k triangles  ${s.calls} calls  ${(s.bytes / 1048576).toFixed(1)} MB on the chip  longest step ${s.longest.toFixed(1)} ms`;
    n = sum = work = 0;
  };
  const step = show.step.bind(show);
  show.step = (dt) => {
    const t0 = performance.now();
    step(at.still ? 0 : dt);
    drawCrate();
    work += performance.now() - t0;
  };
  // a toy that sleeps must not stop the wind
  const awake = window.setInterval(() => (page.isConnected ? show.play() : window.clearInterval(awake)), 200);

  let finger: { x: number; y: number } | null = null;
  page.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button,select')) return;
    finger = { x: e.clientX, y: e.clientY };
  });
  page.addEventListener('pointermove', (e) => {
    if (!finger) return;
    at.yaw = Math.max(-35, Math.min(35, at.yaw - (e.clientX - finger.x) * 0.22));
    at.pitch = Math.max(0, Math.min(25, at.pitch + (e.clientY - finger.y) * 0.12));
    finger = { x: e.clientX, y: e.clientY };
  });
  for (const e of ['pointerup', 'pointercancel']) page.addEventListener(e, () => (finger = null));

  const button = (label: string, f: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'padding:9px 11px;border-radius:12px;border:0;background:rgba(12,16,34,.72);color:#fff;font:inherit';
    b.onclick = f;
    bar.append(b);
  };
  const pick = document.createElement('select');
  pick.style.cssText = 'padding:8px;border-radius:12px;font:inherit;max-width:120px';
  pick.innerHTML = LANDS.map((k) => `<option>${k}</option>`).join('');
  pick.value = id;
  pick.onchange = () => {
    id = pick.value;
    void go();
  };
  bar.append(pick);
  button('day / night', () => (at.to = at.to ? 0 : 1));
  button('toy / box / none', () => {
    at.what = at.what === 'toy' ? 'box' : at.what === 'box' ? 'none' : 'toy';
    void toy();
  });
  button('painter', () => (at.cam = at.cam === 'paint' ? 'game' : 'paint'));
  button('picture', () => (side.style.display = side.style.display === 'none' ? 'block' : 'none'));
  button('wind', () => (land.wind = land.wind ? 0 : 1));
  button('lose the chip', () => {
    const x = stage.gl.getExtension('WEBGL_lose_context');
    x?.loseContext();
    window.setTimeout(() => x?.restoreContext(), 600);
  });
  const state = { at, land, show, stage, loaded: false, took: 0, go: (k: string) => ((id = k), go()), toy };
  (window as unknown as { __land: unknown }).__land = state;
  if (q.has('bare')) bar.style.display = info.style.display = 'none';
  await go();
}
