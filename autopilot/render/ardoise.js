// « Le tableau de Marcio » (recette 4, depuis le 11.12.2026) : tout est écrit et dessiné à la craie, à la main,
// sur une ardoise. Objet global ARD. Polices manuscrites libres (OFL) : Caveat et Kalam (autopilot/assets/fonts/).
// Rien n'est généré par IA : traits, flèches, cercles, objets et chiffres sont dessinés par le moteur.
window.ARD = (function () {
  const ROOT = 'file:///home/claude/marcio-mota-tech/autopilot/assets/fonts/';
  const COL = { white: '#f3f1e7', yellow: '#f6d76b', red: '#ff6b6b', blue: '#7cc0ff', green: '#8ee59b', pink: '#ffa3c4', dim: 'rgba(243,241,231,0.55)' };
  const PAT = {};
  let BOARD = null;
  // nombres pseudo-aléatoires reproductibles (même rendu à chaque image)
  function rng(seed) { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function hash(str) { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000; return h; }
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const prog = (t, t0, d) => clamp((t - t0) / Math.max(d, 0.001));

  // motif « craie » : couleur pleine percée de petits trous (texture granuleuse)
  function pattern(ctx, col) {
    if (PAT[col]) return PAT[col];
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
    g.fillStyle = col; g.fillRect(0, 0, 160, 160);
    g.globalCompositeOperation = 'destination-out'; const r = rng(hash(col));
    for (let i = 0; i < 1500; i++) { g.globalAlpha = 0.15 + r() * 0.55; const s = 0.6 + r() * 1.8; g.fillRect(r() * 160, r() * 160, s, s * (0.6 + r())); }
    for (let i = 0; i < 40; i++) { g.globalAlpha = 0.08 + r() * 0.12; g.fillRect(r() * 160, r() * 160, 6 + r() * 18, 1); }
    PAT[col] = ctx.createPattern(c, 'repeat'); return PAT[col];
  }
  function buildBoard() {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
    const bg = g.createRadialGradient(540, 820, 120, 540, 960, 1250); bg.addColorStop(0, '#2b3a33'); bg.addColorStop(0.6, '#1d2823'); bg.addColorStop(1, '#101613');
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
    const r = rng(42);
    // traces d'éponge (anciens effacements) : larges passages horizontaux, très discrets
    for (let i = 0; i < 7; i++) {
      g.save(); g.globalAlpha = 0.018 + r() * 0.018; g.strokeStyle = '#e8e6da'; g.lineWidth = 70 + r() * 80; g.lineCap = 'round';
      const y = 250 + r() * 1450, x = -100 + r() * 300, len = 500 + r() * 600;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y - 30 + r() * 60, x + len * 0.7, y - 30 + r() * 60, x + len, y - 20 + r() * 40); g.stroke(); g.restore();
    }
    // poussière de craie
    for (let i = 0; i < 9000; i++) { g.globalAlpha = 0.02 + r() * 0.07; g.fillStyle = '#f0eee2'; const s = 0.7 + r() * 1.6; g.fillRect(r() * 1080, r() * 1920, s, s); }
    // cadre en bois (haut et bas), discret
    for (const [y0, h] of [[0, 26], [1894, 26]]) {
      const w = g.createLinearGradient(0, y0, 0, y0 + h); w.addColorStop(0, '#6b4a2b'); w.addColorStop(1, '#3d2916');
      g.globalAlpha = 1; g.fillStyle = w; g.fillRect(0, y0, 1080, h);
    }
    BOARD = c;
  }
  async function load() {
    const faces = [new FontFace('Craie', `url(${ROOT}Caveat-Variable.ttf)`, { weight: '400 700' }), new FontFace('CraieGras', `url(${ROOT}Kalam-Bold.ttf)`, { weight: '700' })];
    for (const f of faces) { const ok = await f.load(); document.fonts.add(ok); }
    await document.fonts.load('700 60px "Craie"', 'AZaz09€'); await document.fonts.load('700 60px "CraieGras"', 'AZaz09€');
    buildBoard();
  }
  function board(ctx) { if (!BOARD) buildBoard(); ctx.drawImage(BOARD, 0, 0); }

  // texte à la craie ; o.t0/o.dur : écrit de gauche à droite (avec le bâton de craie au bout) ; sans t0 : déjà écrit
  function write(ctx, str, x, y, t, o = {}) {
    const size = o.size || 64, col = o.color || COL.white, font = o.font || 'Craie', w8 = o.weight || 700;
    ctx.save(); ctx.font = `${w8} ${size}px "${font}"`; ctx.textBaseline = 'middle';
    let tw = ctx.measureText(str).width; let sc = 1; if (o.maxWidth && tw > o.maxWidth) { sc = o.maxWidth / tw; }
    const align = o.align || 'center'; const x0 = align === 'center' ? x - tw * sc / 2 : align === 'right' ? x - tw * sc : x;
    const p = o.t0 === undefined ? 1 : prog(t, o.t0, o.dur ?? Math.max(0.35, str.length * 0.045));
    if (p <= 0) { ctx.restore(); return; }
    ctx.translate(x0, y); ctx.rotate(o.rot ?? (((hash(str) % 7) - 3) * 0.004)); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.rect(-10, -size, (tw + 20) * p, size * 2); ctx.clip();
    ctx.fillStyle = pattern(ctx, col); ctx.globalAlpha *= o.alpha ?? 0.96; ctx.fillText(str, 0, 0);
    ctx.restore();
    if (p > 0 && p < 1 && !o.noChalk) chalk(ctx, x0 + tw * sc * p, y + size * 0.15);
  }
  // petit bâton de craie qui écrit
  function chalk(ctx, x, y) {
    ctx.save(); ctx.translate(x + 10, y + 18); ctx.rotate(-0.7);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-4, 4, 64, 18);
    const g = ctx.createLinearGradient(0, 0, 0, 16); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfcab8');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(0, 0, 62, 16, 5); ctx.fill(); ctx.restore();
  }
  // tracé à main levée (points tremblés) dessiné progressivement
  function path(ctx, pts, t, o = {}) {
    const col = o.color || COL.white, lw = o.width || 7, seed = o.seed || hash(JSON.stringify(pts.slice(0, 2)));
    const r = rng(seed), J = o.jitter ?? 2.2; const P = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 14));
      for (let k = 0; k < n; k++) { const u = k / n; P.push([ax + (bx - ax) * u + (r() - 0.5) * J, ay + (by - ay) * u + (r() - 0.5) * J]); }
    }
    P.push(pts[pts.length - 1]);
    const p = o.t0 === undefined ? 1 : prog(t, o.t0, o.dur ?? 0.45); if (p <= 0) return;
    const m = Math.max(2, Math.ceil(P.length * p));
    ctx.save(); ctx.strokeStyle = pattern(ctx, col); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha *= o.alpha ?? 0.92;
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < m; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); ctx.restore();
  }
  function line(ctx, x1, y1, x2, y2, t, o = {}) { path(ctx, [[x1, y1], [x2, y2]], t, o); }
  function underline(ctx, x1, x2, y, t, o = {}) { path(ctx, [[x1, y], [(x1 + x2) / 2, y + 5], [x2, y - 3]], t, o); }
  function circle(ctx, x, y, rx, ry, t, o = {}) {
    const pts = []; const n = 40; for (let i = 0; i <= n + 4; i++) { const a = -2.2 + (i / n) * Math.PI * 2; const k = 1 + 0.04 * Math.sin(i * 1.7); pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    path(ctx, pts, t, { width: 6, jitter: 1.2, dur: 0.5, ...o });
  }
  function arrow(ctx, x1, y1, x2, y2, t, o = {}) {
    path(ctx, [[x1, y1], [(x1 + x2) / 2 + (o.bend || 20), (y1 + y2) / 2 - (o.bend || 20)], [x2, y2]], t, o);
    const a = Math.atan2(y2 - y1, x2 - x1), L = 34, p = o.t0 === undefined ? 1 : prog(t, (o.t0 || 0) + (o.dur ?? 0.45) * 0.8, 0.15);
    if (p > 0) { path(ctx, [[x2 - L * Math.cos(a - 0.5), y2 - L * Math.sin(a - 0.5)], [x2, y2], [x2 - L * Math.cos(a + 0.5), y2 - L * Math.sin(a + 0.5)]], t, { ...o, t0: undefined }); }
  }
  // remplissage hachuré (comme un coloriage à la craie)
  function hatch(ctx, x, y, w, h, col, t, o = {}) {
    const p = o.t0 === undefined ? 1 : prog(t, o.t0, o.dur ?? 0.5); if (p <= 0) return;
    ctx.save(); ctx.beginPath();
    if (o.vertical) ctx.rect(x, y + h * (1 - p), w, h * p); else ctx.rect(x, y, w * p, h);
    ctx.clip();
    ctx.strokeStyle = pattern(ctx, col); ctx.lineWidth = o.lw || 5; ctx.globalAlpha *= 0.8; const step = o.step || 11;
    ctx.beginPath(); for (let k = -h; k < w + h; k += step) { ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); } ctx.stroke(); ctx.restore();
  }
  function rect(ctx, x, y, w, h, t, o = {}) { path(ctx, [[x, y], [x + w, y + 2], [x + w - 1, y + h], [x + 1, y + h - 1], [x, y - 2]], t, o); }
  // drapeaux dessinés à la craie
  function flagCH(ctx, x, y, s, t, o = {}) {
    const w = 120 * s; hatch(ctx, x - w / 2, y - w / 2, w, w, COL.red, t, { ...o, step: 8, lw: 6 });
    const c = w * 0.18, L = w * 0.62; ctx.save(); ctx.fillStyle = pattern(ctx, COL.white); ctx.globalAlpha *= (o.t0 === undefined ? 1 : prog(t, o.t0 + 0.3, 0.2));
    ctx.fillRect(x - c / 2, y - L / 2, c, L); ctx.fillRect(x - L / 2, y - c / 2, L, c); ctx.restore();
    rect(ctx, x - w / 2, y - w / 2, w, w, t, { ...o, width: 5, color: COL.white, alpha: 0.7 });
  }
  function flagFR(ctx, x, y, s, t, o = {}) {
    const w = 150 * s, h = 100 * s; const cols = [COL.blue, COL.white, COL.red];
    cols.forEach((c, i) => hatch(ctx, x - w / 2 + i * w / 3, y - h / 2, w / 3, h, c, t, { ...o, step: 8, lw: 6, t0: o.t0 === undefined ? undefined : o.t0 + i * 0.12 }));
    rect(ctx, x - w / 2, y - h / 2, w, h, t, { ...o, width: 5, color: COL.white, alpha: 0.7 });
  }
  // tablette générique (sans pomme, sans marque)
  function tablet(ctx, x, y, s, t, o = {}) {
    const w = 230 * s, h = 320 * s, r = 26 * s;
    const pts = [[x - w / 2 + r, y - h / 2], [x + w / 2 - r, y - h / 2], [x + w / 2, y - h / 2 + r], [x + w / 2, y + h / 2 - r], [x + w / 2 - r, y + h / 2], [x - w / 2 + r, y + h / 2], [x - w / 2, y + h / 2 - r], [x - w / 2, y - h / 2 + r], [x - w / 2 + r, y - h / 2]];
    path(ctx, pts, t, { width: 7, ...o });
    const m = 18 * s; hatch(ctx, x - w / 2 + m, y - h / 2 + m, w - 2 * m, h - 2 * m, o.screen || 'rgba(124,192,255,0.55)', t, { step: 14, lw: 4, t0: o.t0 === undefined ? undefined : o.t0 + 0.3, dur: 0.4 });
    circle(ctx, x, y - h / 2 + m * 0.55, 4 * s, 4 * s, t, { width: 4, t0: o.t0 === undefined ? undefined : o.t0 + 0.45, dur: 0.1 });
  }
  // boîte avec un paquebot dessiné dessus (sans logo)
  function shipBox(ctx, x, y, s, t, o = {}) {
    const w = 330 * s, h = 230 * s; rect(ctx, x - w / 2, y - h / 2, w, h, t, { width: 7, ...o });
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.35;
    // coque
    path(ctx, [[x - 120 * s, y + 30 * s], [x + 120 * s, y + 30 * s], [x + 98 * s, y + 70 * s], [x - 104 * s, y + 70 * s], [x - 120 * s, y + 30 * s]], t, { width: 6, t0: t1, dur: 0.4 });
    hatch(ctx, x - 108 * s, y + 52 * s, 210 * s, 16 * s, COL.red, t, { step: 7, lw: 4, t0: t1 === undefined ? undefined : t1 + 0.2, dur: 0.3 });
    // pont
    rect(ctx, x - 95 * s, y + 8 * s, 190 * s, 22 * s, t, { width: 5, t0: t1 === undefined ? undefined : t1 + 0.3, dur: 0.3 });
    // 4 cheminées
    for (let i = 0; i < 4; i++) {
      const cx = x - 66 * s + i * 44 * s; hatch(ctx, cx - 10 * s, y - 40 * s, 20 * s, 48 * s, COL.yellow, t, { step: 6, lw: 4, t0: t1 === undefined ? undefined : t1 + 0.45 + i * 0.06, dur: 0.15 });
      rect(ctx, cx - 10 * s, y - 40 * s, 20 * s, 48 * s, t, { width: 4, t0: t1 === undefined ? undefined : t1 + 0.45 + i * 0.06, dur: 0.15 });
    }
    write(ctx, '9090', x + w / 2 - 50 * s, y - h / 2 + 30 * s, t, { size: 34 * s, color: COL.yellow, noChalk: true });
  }
  // barrière de douane (descend)
  function barrier(ctx, x, y, s, k) {
    rect(ctx, x - 20 * s, y - 10 * s, 40 * s, 200 * s, 0, { width: 6 });
    ctx.save(); ctx.translate(x, y); ctx.rotate(-1.25 * (1 - k));
    for (let i = 0; i < 6; i++) hatch(ctx, 10 * s + i * 70 * s, -18 * s, 70 * s, 36 * s, i % 2 ? COL.white : COL.red, 0, { step: 7, lw: 4 });
    rect(ctx, 10 * s, -18 * s, 420 * s, 36 * s, 0, { width: 5 });
    ctx.restore();
  }
  // enveloppe (envoyer)
  function envelope(ctx, x, y, s, t, o = {}) {
    const w = 200 * s, h = 130 * s; rect(ctx, x - w / 2, y - h / 2, w, h, t, { width: 7, ...o });
    path(ctx, [[x - w / 2, y - h / 2], [x, y + 10 * s], [x + w / 2, y - h / 2]], t, { width: 6, t0: o.t0 === undefined ? undefined : o.t0 + 0.3, dur: 0.3 });
    arrow(ctx, x + w / 2 + 20 * s, y + 30 * s, x + w / 2 + 120 * s, y - 50 * s, t, { width: 6, t0: o.t0 === undefined ? undefined : o.t0 + 0.5, dur: 0.3, bend: 10 });
  }
  // signature en haut à gauche : « je mesure tout » + petit mètre
  function signature(ctx) {
    write(ctx, 'je mesure tout', 92, 118, 0, { size: 44, align: 'left', color: COL.yellow, rot: -0.03 });
    ctx.save(); ctx.translate(372, 106); ctx.rotate(-0.03); rect(ctx, 0, 0, 120, 26, 0, { width: 4, color: COL.yellow, alpha: 0.8 });
    for (let i = 1; i < 8; i++) line(ctx, i * 15, 0, i * 15, i % 2 ? 9 : 15, 0, { width: 3, color: COL.yellow, alpha: 0.8, jitter: 0.5 });
    ctx.restore();
  }
  // séparation verticale Suisse | France
  function divider(ctx, t, o = {}) { path(ctx, [[540, o.y1 || 430], [542, ((o.y1 || 430) + (o.y2 || 1180)) / 2], [538, o.y2 || 1180]], t, { width: 5, dash: [18, 16], alpha: 0.6, ...o }); }
  // montre de sport ronde (sans logo) : boîtier, lunette, bracelet, écran avec une courbe de course
  function watch(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    rect(ctx, x - 55 * s, y - 230 * s, 110 * s, 120 * s, t, { width: 6, ...o });
    rect(ctx, x - 55 * s, y + 110 * s, 110 * s, 120 * s, t, { width: 6, ...o });
    for (let i = 0; i < 4; i++) { line(ctx, x - 40 * s, y + 140 * s + i * 22 * s, x + 40 * s, y + 140 * s + i * 22 * s, t, { width: 3, alpha: 0.6, t0: t2, dur: 0.2 }); }
    circle(ctx, x, y, 125 * s, 125 * s, t, { width: 8, t0: t1, dur: 0.45 });
    circle(ctx, x, y, 100 * s, 100 * s, t, { width: 4, t0: t1, dur: 0.45 });
    hatch(ctx, x - 62 * s, y - 62 * s, 124 * s, 124 * s, o.screen || 'rgba(124,192,255,0.45)', t, { step: 12, lw: 3, t0: t2, dur: 0.4 });
    path(ctx, [[x - 60 * s, y + 20 * s], [x - 30 * s, y - 10 * s], [x, y + 15 * s], [x + 25 * s, y - 35 * s], [x + 60 * s, y - 5 * s]], t, { width: 5, color: COL.yellow, t0: t2, dur: 0.4 });
    for (const dy of [-55, 55]) rect(ctx, x + 125 * s, y + dy * s - 12 * s, 18 * s, 24 * s, t, { width: 4, t0: t2, dur: 0.15 });
  }
  // mousseur à lait (pot cylindrique sans anse, couvercle, socle) sans logo
  function frother(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const w = 150 * s, h = 270 * s;
    path(ctx, [[x - w / 2, y - h / 2], [x - w / 2 + 4 * s, y + h / 2], [x + w / 2 - 4 * s, y + h / 2], [x + w / 2, y - h / 2]], t, { width: 7, ...o });
    rect(ctx, x - w / 2 - 12 * s, y - h / 2 - 34 * s, w + 24 * s, 34 * s, t, { width: 6, t0: t1, dur: 0.3 });
    rect(ctx, x - 16 * s, y - h / 2 - 54 * s, 32 * s, 20 * s, t, { width: 5, t0: t1, dur: 0.2 });
    rect(ctx, x - w / 2 - 25 * s, y + h / 2, w + 50 * s, 40 * s, t, { width: 6, t0: t2, dur: 0.3 });
    hatch(ctx, x - w / 2 + 10 * s, y - h / 2 + 20 * s, w - 20 * s, 70 * s, 'rgba(255,255,255,0.55)', t, { step: 9, lw: 4, t0: t2, dur: 0.35 });
    circle(ctx, x, y + h / 2 + 20 * s, 8 * s, 8 * s, t, { width: 4, color: COL.red, t0: t2, dur: 0.1 });
  }
  // enceinte portable (corps arrondi, poignée, grille hachurée, boutons) sans logo
  function speaker(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const w = 190 * s, h = 300 * s, r = 40 * s, pts = [];
    for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 16; pts.push([x - w / 2 + r + Math.cos(a) * r, y - h / 2 + r + Math.sin(a) * r]); }
    for (let i = 0; i <= 8; i++) { const a = 1.5 * Math.PI + i * Math.PI / 16; pts.push([x + w / 2 - r + Math.cos(a) * r, y - h / 2 + r + Math.sin(a) * r]); }
    for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 16; pts.push([x + w / 2 - r + Math.cos(a) * r, y + h / 2 - r + Math.sin(a) * r]); }
    for (let i = 0; i <= 8; i++) { const a = 0.5 * Math.PI + i * Math.PI / 16; pts.push([x - w / 2 + r + Math.cos(a) * r, y + h / 2 - r + Math.sin(a) * r]); }
    pts.push(pts[0]);
    path(ctx, pts, t, { width: 7, ...o });
    path(ctx, [[x - 45 * s, y - h / 2 + 4 * s], [x - 40 * s, y - h / 2 - 45 * s], [x + 40 * s, y - h / 2 - 45 * s], [x + 45 * s, y - h / 2 + 4 * s]], t, { width: 7, t0: t1, dur: 0.3 });
    hatch(ctx, x - w / 2 + 18 * s, y - h / 2 + 70 * s, w - 36 * s, h - 110 * s, 'rgba(255,255,255,0.45)', t, { step: 10, lw: 3, t0: t2, dur: 0.4 });
    for (const dx of [-36, 0, 36]) circle(ctx, x + dx * s, y - h / 2 + 38 * s, 9 * s, 9 * s, t, { width: 4, t0: t2, dur: 0.15 });
    line(ctx, x - w / 2 + 30 * s, y + h / 2 + 12 * s, x + w / 2 - 30 * s, y + h / 2 + 12 * s, t, { width: 5, alpha: 0.5, t0: t2, dur: 0.2 });
  }
  // robot pâtissier à tête inclinable (socle, colonne, tête, bol, fouet) sans logo
  function mixer(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    // socle
    path(ctx, [[x - 150 * s, y + 150 * s], [x + 150 * s, y + 150 * s], [x + 140 * s, y + 120 * s], [x - 140 * s, y + 120 * s], [x - 150 * s, y + 150 * s]], t, { width: 7, ...o });
    // colonne (à gauche)
    path(ctx, [[x - 130 * s, y + 120 * s], [x - 120 * s, y - 60 * s], [x - 70 * s, y - 60 * s], [x - 60 * s, y + 120 * s]], t, { width: 7, ...o });
    // tête arrondie vers la droite
    const head = [[x - 140 * s, y - 60 * s], [x - 150 * s, y - 110 * s], [x - 110 * s, y - 150 * s]];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 10; head.push([x + 90 * s + Math.cos(a) * 60 * s, y - 100 * s + Math.sin(a) * 52 * s]); }
    head.push([x - 140 * s, y - 50 * s]);
    path(ctx, head, t, { width: 7, t0: t1, dur: 0.4 });
    // tige et fouet
    line(ctx, x + 70 * s, y - 48 * s, x + 70 * s, y - 5 * s, t, { width: 6, t0: t2, dur: 0.2 });
    path(ctx, [[x + 50 * s, y - 5 * s], [x + 55 * s, y + 55 * s], [x + 70 * s, y + 70 * s], [x + 85 * s, y + 55 * s], [x + 90 * s, y - 5 * s]], t, { width: 4, t0: t2, dur: 0.3 });
    // bol
    path(ctx, [[x - 30 * s, y + 5 * s], [x - 15 * s, y + 110 * s], [x + 155 * s, y + 110 * s], [x + 170 * s, y + 5 * s]], t, { width: 7, t0: t2, dur: 0.4 });
    line(ctx, x - 40 * s, y + 5 * s, x + 180 * s, y + 5 * s, t, { width: 6, t0: t2, dur: 0.25 });
    hatch(ctx, x - 135 * s, y - 135 * s, 70 * s, 60 * s, o.fill || 'rgba(246,215,107,0.35)', t, { step: 10, lw: 3, t0: t2, dur: 0.3 });
    circle(ctx, x - 95 * s, y - 20 * s, 10 * s, 10 * s, t, { width: 4, t0: t2, dur: 0.15 });
  }
  // téléphone générique vu de dos (coins arrondis, barre d'appareil photo horizontale) sans logo
  function phone(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const w = 160 * s, h = 330 * s, r = 30 * s, pts = [];
    const corner = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + i * Math.PI / 12; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    corner(x - w / 2 + r, y - h / 2 + r, Math.PI); corner(x + w / 2 - r, y - h / 2 + r, 1.5 * Math.PI);
    corner(x + w / 2 - r, y + h / 2 - r, 0); corner(x - w / 2 + r, y + h / 2 - r, 0.5 * Math.PI); pts.push(pts[0]);
    path(ctx, pts, t, { width: 7, ...o });
    const by = y - h / 2 + 70 * s;
    path(ctx, [[x - w / 2, by - 22 * s], [x + w / 2, by - 22 * s]], t, { width: 5, t0: t1, dur: 0.25 });
    path(ctx, [[x - w / 2, by + 22 * s], [x + w / 2, by + 22 * s]], t, { width: 5, t0: t1, dur: 0.25 });
    hatch(ctx, x - w / 2 + 6 * s, by - 18 * s, w - 12 * s, 36 * s, 'rgba(255,255,255,0.35)', t, { step: 8, lw: 3, t0: t2, dur: 0.3 });
    for (const dx of [-38, 0]) circle(ctx, x + dx * s, by, 13 * s, 13 * s, t, { width: 4, t0: t2, dur: 0.15 });
    circle(ctx, x + 40 * s, by, 6 * s, 6 * s, t, { width: 3, color: COL.yellow, t0: t2, dur: 0.1 });
    hatch(ctx, x - w / 2 + 16 * s, y - 10 * s, w - 32 * s, h / 2 - 30 * s, o.fill || 'rgba(124,192,255,0.25)', t, { step: 14, lw: 3, t0: t2, dur: 0.35 });
  }
  // montre à aiguilles ronde et épaisse (boîtier, lunette, bracelet, index, aiguilles) sans logo
  function analogWatch(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    rect(ctx, x - 62 * s, y - 250 * s, 124 * s, 130 * s, t, { width: 6, ...o });
    rect(ctx, x - 62 * s, y + 120 * s, 124 * s, 130 * s, t, { width: 6, ...o });
    hatch(ctx, x - 58 * s, y - 246 * s, 116 * s, 120 * s, 'rgba(255,255,255,0.18)', t, { step: 12, lw: 3, t0: t2, dur: 0.3 });
    hatch(ctx, x - 58 * s, y + 124 * s, 116 * s, 120 * s, 'rgba(255,255,255,0.18)', t, { step: 12, lw: 3, t0: t2, dur: 0.3 });
    circle(ctx, x, y, 135 * s, 135 * s, t, { width: 9, t0: t1, dur: 0.45 });
    circle(ctx, x, y, 108 * s, 108 * s, t, { width: 4, t0: t1, dur: 0.45 });
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r1 = (i % 3 ? 88 : 78) * s, r2 = 100 * s;
      line(ctx, x + Math.cos(a) * r1, y + Math.sin(a) * r1, x + Math.cos(a) * r2, y + Math.sin(a) * r2, t, { width: i % 3 ? 3 : 5, jitter: 0.5, t0: t2, dur: 0.1 }); }
    const k = o.spin ? t * 0.8 : 0;
    line(ctx, x, y, x + Math.cos(-1.1 + k * 0.08) * 55 * s, y + Math.sin(-1.1 + k * 0.08) * 55 * s, t, { width: 7, jitter: 0.5, t0: t2, dur: 0.15 });
    line(ctx, x, y, x + Math.cos(0.9 + k) * 85 * s, y + Math.sin(0.9 + k) * 85 * s, t, { width: 5, jitter: 0.5, t0: t2, dur: 0.15 });
    circle(ctx, x, y, 7 * s, 7 * s, t, { width: 4, color: COL.yellow, t0: t2, dur: 0.1 });
    rect(ctx, x + 133 * s, y - 14 * s, 20 * s, 28 * s, t, { width: 4, t0: t2, dur: 0.15 });
  }
  // sabot en cuir vu de côté (bout rond, talon ouvert, semelle épaisse, bride à boucle), sans logo
  function clog(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    // courbe lisse (Catmull-Rom) passant par les points
    const P = (a) => { const q = [], g = (i) => a[Math.max(0, Math.min(a.length - 1, i))];
      for (let i = 0; i < a.length - 1; i++) for (let k = 0; k < 6; k++) { const u = k / 6, r = [0, 1].map((d) => 0.5 * (2 * g(i)[d] + (g(i + 1)[d] - g(i - 1)[d]) * u + (2 * g(i - 1)[d] - 5 * g(i)[d] + 4 * g(i + 1)[d] - g(i + 2)[d]) * u * u + (3 * g(i)[d] - g(i - 1)[d] - 3 * g(i + 1)[d] + g(i + 2)[d]) * u * u * u)); q.push(r); }
      q.push(a[a.length - 1]); return q.map(([u, v]) => [x + u * s, y + v * s]); };
    // semelle : talon relevé à gauche, bout arrondi à droite
    path(ctx, P([[-165, 18], [-176, 40], [-172, 72], [-150, 84], [-60, 82], [40, 86], [130, 84], [168, 72], [178, 52]]), t, { width: 8, ...o });
    path(ctx, P([[-165, 18], [-140, 26], [-95, 40], [-40, 44], [40, 46], [120, 48], [178, 52]]), t, { width: 7, t0: t1, dur: 0.3 });
    for (let i = 0; i < 9; i++) line(ctx, x + (-150 + i * 36) * s, y + (62 + (i % 2) * 5) * s, x + (-132 + i * 36) * s, y + (62 + (i % 2) * 5) * s, t, { width: 4, color: COL.yellow, alpha: 0.7, t0: t2, dur: 0.1 });
    // dessus : bombé, ouvert à l'arrière
    path(ctx, P([[176, 50], [182, 18], [164, -18], [122, -44], [70, -58], [18, -72], [-26, -84], [-50, -78], [-56, -50], [-62, -10], [-74, 40]]), t, { width: 8, t0: t1, dur: 0.45 });
    path(ctx, P([[-50, -78], [-30, -66], [-40, -36], [-56, -30]]), t, { width: 4, alpha: 0.7, t0: t2, dur: 0.2 });
    // bride et boucle sur le cou-de-pied
    path(ctx, P([[28, -70], [20, -20], [6, 44]]), t, { width: 5, t0: t2, dur: 0.25 });
    path(ctx, P([[66, -60], [60, -14], [48, 46]]), t, { width: 5, t0: t2, dur: 0.25 });
    rect(ctx, x + 12 * s, y - 34 * s, 58 * s, 36 * s, t, { width: 6, color: COL.yellow, t0: t2, dur: 0.25 });
    line(ctx, x + 18 * s, y - 16 * s, x + 64 * s, y - 16 * s, t, { width: 4, color: COL.yellow, t0: t2, dur: 0.15 });
    // plis du cuir au bout
    path(ctx, P([[110, -30], [128, -4], [132, 24]]), t, { width: 4, alpha: 0.5, t0: t2, dur: 0.2 });
  }
  // ticket de caisse ; o.tva : la ligne TVA est entourée
  function receipt(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.35, w = 250 * s, h = 360 * s, pts = [[x - w / 2, y + h / 2], [x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2]];
    for (let i = 1; i <= 10; i++) pts.push([x + w / 2 - i * w / 10, y + h / 2 + (i % 2 ? -16 * s : 0)]);
    path(ctx, pts, t, { width: 7, ...o });
    write(ctx, 'TICKET', x, y - h / 2 + 48 * s, t, { size: 46 * s, font: 'CraieGras', color: COL.yellow, t0: t1, dur: 0.25 });
    for (let i = 0; i < 3; i++) line(ctx, x - w / 2 + 28 * s, y - 70 * s + i * 42 * s, x + w / 2 - (i === 1 ? 90 : 40) * s, y - 70 * s + i * 42 * s, t, { width: 5, alpha: 0.6, t0: t1, dur: 0.3 });
    write(ctx, 'TVA 20 %', x, y + 92 * s, t, { size: 52 * s, font: 'CraieGras', color: COL.blue, t0: t1, dur: 0.4 });
  }
  // grande souris d'ordinateur vue de dessus (molette, repose-pouce), sans logo
  function mouse(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const P = (a) => a.map(([u, v]) => [x + u * s, y + v * s]);
    path(ctx, P([[-50, -160], [0, -172], [52, -162], [88, -120], [100, -40], [104, 50], [88, 124], [44, 164], [-14, 170], [-70, 152], [-112, 110], [-140, 50], [-134, -6], [-104, -40], [-92, -110], [-50, -160]]), t, { width: 8, ...o });
    line(ctx, x + 2 * s, y - 170 * s, x + 4 * s, y - 20 * s, t, { width: 5, t0: t1, dur: 0.25 });
    path(ctx, P([[-100, -40], [-40, -22], [4, -20], [60, -24], [100, -38]]), t, { width: 5, t0: t1, dur: 0.3 });
    rect(ctx, x - 14 * s, y - 130 * s, 32 * s, 66 * s, t, { width: 6, color: COL.yellow, t0: t2, dur: 0.25 });
    hatch(ctx, x - 12 * s, y - 128 * s, 28 * s, 62 * s, COL.yellow, t, { step: 9, lw: 3, t0: t2, dur: 0.25 });
    path(ctx, P([[-104, -38], [-84, 20], [-86, 80], [-108, 108]]), t, { width: 5, t0: t2, dur: 0.3 });
    path(ctx, P([[-122, 20], [-104, 26], [-104, 62], [-124, 60]]), t, { width: 4, color: COL.blue, t0: t2, dur: 0.2 });
    hatch(ctx, x - 70 * s, y + 10 * s, 150 * s, 120 * s, 'rgba(255,255,255,0.18)', t, { step: 14, lw: 3, t0: t2, dur: 0.35 });
  }
  // basket de course vue de côté (bout à droite, semelle en nuages creux, lacets), sans logo
  function sneaker(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const P = (a) => { const q = [], g = (i) => a[Math.max(0, Math.min(a.length - 1, i))];
      for (let i = 0; i < a.length - 1; i++) for (let k = 0; k < 6; k++) { const u = k / 6, r = [0, 1].map((d) => 0.5 * (2 * g(i)[d] + (g(i + 1)[d] - g(i - 1)[d]) * u + (2 * g(i - 1)[d] - 5 * g(i)[d] + 4 * g(i + 1)[d] - g(i + 2)[d]) * u * u + (3 * g(i)[d] - g(i - 1)[d] - 3 * g(i + 1)[d] + g(i + 2)[d]) * u * u * u)); q.push(r); }
      q.push(a[a.length - 1]); return q.map(([u, v]) => [x + u * s, y + v * s]); };
    // tige : talon, col, languette, dessus, bout
    path(ctx, P([[-160, 42], [-168, -10], [-158, -62], [-146, -92], [-128, -84], [-96, -62], [-58, -70], [-34, -104], [-10, -100], [20, -58], [74, -24], [128, -8], [164, 14], [174, 42]]), t, { width: 8, ...o });
    // semelle intermédiaire
    path(ctx, P([[-164, 42], [-80, 44], [20, 42], [110, 42], [178, 40]]), t, { width: 6, t0: t1, dur: 0.3 });
    // alvéoles rondes sous la semelle
    for (let i = 0; i < 4; i++) circle(ctx, x + (-122 + i * 82) * s, y + 67 * s, 33 * s, 11 * s, t, { width: 4, color: COL.white, alpha: 0.6, t0: t1 === undefined ? undefined : t1 + i * 0.05, dur: 0.15 });
    path(ctx, P([[-166, 44], [-172, 70], [-150, 90], [-60, 92], [40, 92], [130, 90], [168, 70], [178, 42]]), t, { width: 7, t0: t1, dur: 0.4 });
    // lacets
    if (o.crossLaces) {
      // lacets croisés sur le dessus (en X, couleur craie), pour ne rappeler aucune bande de marque
      for (let i = 0; i < 3; i++) {
        const ax = x + (-30 + i * 26) * s, ay = y + (-84 + i * 17) * s;
        line(ctx, ax - 10 * s, ay - 8 * s, ax + 12 * s, ay + 10 * s, t, { width: 4, color: COL.white, alpha: 0.85, t0: t2, dur: 0.1 });
        line(ctx, ax - 10 * s, ay + 10 * s, ax + 12 * s, ay - 8 * s, t, { width: 4, color: COL.white, alpha: 0.85, t0: t2, dur: 0.1 });
      }
    } else for (let i = 0; i < 4; i++) line(ctx, x + (-22 + i * 27) * s, y + (-74 + i * 16) * s, x + (-50 + i * 27) * s, y + (-40 + i * 14) * s, t, { width: 6, color: COL.blue, t0: t2, dur: 0.12 });
    // contrefort et pli du bout
    path(ctx, P([[-112, -70], [-104, -20], [-116, 40]]), t, { width: 4, alpha: 0.7, t0: t2, dur: 0.2 });
    path(ctx, P([[112, -12], [104, 14], [112, 40]]), t, { width: 4, alpha: 0.6, t0: t2, dur: 0.2 });
    hatch(ctx, x - 96 * s, y - 18 * s, 180 * s, 48 * s, 'rgba(255,255,255,0.16)', t, { step: 13, lw: 3, t0: t2, dur: 0.3 });
  }
  // tour en treillis de fer (tour Eiffel), environ 350 de haut
  function eiffel(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const P = (a, m = 1) => a.map(([u, v]) => [x + m * u * s, y + v * s]);
    const outer = [[7, -150], [12, -70], [24, 5], [42, 70], [66, 120], [104, 170]], inner = [[0, -20], [6, 5], [16, 60]];
    for (const m of [-1, 1]) {
      path(ctx, P(outer, m), t, { width: 7, ...o });
      path(ctx, P([[18, 78], [34, 120], [58, 170]], m), t, { width: 6, t0: t1, dur: 0.25 });
      line(ctx, x + m * 58 * s, y + 170 * s, x + m * 104 * s, y + 170 * s, t, { width: 7, t0: t1, dur: 0.15 });
      path(ctx, P(inner, m), t, { width: 4, alpha: 0.7, t0: t2, dur: 0.2 });
      // croisillons des pieds
      path(ctx, P([[24, 92], [58, 106], [36, 122], [80, 138], [48, 148], [100, 166]], m), t, { width: 4, color: COL.yellow, alpha: 0.85, t0: t2, dur: 0.3 });
    }
    // étages
    rect(ctx, x - 52 * s, y + 66 * s, 104 * s, 14 * s, t, { width: 6, t0: t1, dur: 0.25 });
    rect(ctx, x - 32 * s, y - 2 * s, 64 * s, 12 * s, t, { width: 5, t0: t1, dur: 0.25 });
    rect(ctx, x - 13 * s, y - 158 * s, 26 * s, 12 * s, t, { width: 5, t0: t1, dur: 0.2 });
    line(ctx, x, y - 160 * s, x, y - 196 * s, t, { width: 5, t0: t1, dur: 0.15 });
    // arche
    path(ctx, [[-50, 150], [-40, 118], [-22, 98], [0, 92], [22, 98], [40, 118], [50, 150]].map(([u, v]) => [x + u * s, y + v * s]), t, { width: 5, t0: t2, dur: 0.25 });
    // croisillons du haut
    path(ctx, P([[-20, -4], [13, -28], [-13, -54], [10, -80], [-9, -104], [7, -126]]), t, { width: 4, color: COL.yellow, alpha: 0.85, t0: t2, dur: 0.3 });
    path(ctx, P([[-38, 62], [22, 12], [-22, 12], [38, 62]]), t, { width: 4, color: COL.yellow, alpha: 0.85, t0: t2, dur: 0.3 });
  }

  // courbe lisse (Catmull-Rom) commune aux nouveaux objets
  function smooth(a, x, y, s) { const q = [], g = (i) => a[Math.max(0, Math.min(a.length - 1, i))];
    for (let i = 0; i < a.length - 1; i++) for (let k = 0; k < 6; k++) { const u = k / 6, r = [0, 1].map((d) => 0.5 * (2 * g(i)[d] + (g(i + 1)[d] - g(i - 1)[d]) * u + (2 * g(i - 1)[d] - 5 * g(i)[d] + 4 * g(i + 1)[d] - g(i + 2)[d]) * u * u + (3 * g(i)[d] - g(i - 1)[d] - 3 * g(i + 1)[d] + g(i + 2)[d]) * u * u * u)); q.push(r); }
    q.push(a[a.length - 1]); return q.map(([u, v]) => [x + u * s, y + v * s]); }
  // montre connectée carrée aux coins arrondis (couronne, bouton, bracelet), sans logo
  function smartWatch(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const rr = (w, h, r) => { const a = []; const c = [[w / 2 - r, -h / 2 + r, -Math.PI / 2], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI]];
      for (const [cx, cy, a0] of c) for (let k = 0; k <= 6; k++) { const an = a0 + (k / 6) * Math.PI / 2; a.push([x + (cx + Math.cos(an) * r) * s, y + (cy + Math.sin(an) * r) * s]); }
      a.push(a[0]); return a; };
    // bracelet haut et bas
    path(ctx, [[x - 70 * s, y - 120 * s], [x - 66 * s, y - 250 * s], [x + 66 * s, y - 250 * s], [x + 70 * s, y - 120 * s]], t, { width: 6, ...o });
    path(ctx, [[x - 70 * s, y + 120 * s], [x - 66 * s, y + 250 * s], [x + 66 * s, y + 250 * s], [x + 70 * s, y + 120 * s]], t, { width: 6, ...o });
    for (let i = 0; i < 3; i++) circle(ctx, x, y + (160 + i * 30) * s, 6 * s, 6 * s, t, { width: 3, alpha: 0.6, t0: t2, dur: 0.1 });
    // boîtier et écran
    path(ctx, rr(200, 240, 52), t, { width: 8, t0: t1, dur: 0.45 });
    path(ctx, rr(164, 204, 38), t, { width: 4, alpha: 0.8, t0: t1, dur: 0.45 });
    hatch(ctx, x - 70 * s, y - 88 * s, 140 * s, 176 * s, o.screen || 'rgba(124,192,255,0.35)', t, { step: 13, lw: 3, t0: t2, dur: 0.4 });
    // anneaux d'activité dessinés
    circle(ctx, x, y, 52 * s, 52 * s, t, { width: 7, color: COL.red, t0: t2, dur: 0.3 });
    circle(ctx, x, y, 36 * s, 36 * s, t, { width: 6, color: COL.green, t0: t2, dur: 0.3 });
    circle(ctx, x, y, 21 * s, 21 * s, t, { width: 5, color: COL.blue, t0: t2, dur: 0.3 });
    // couronne et bouton
    rect(ctx, x + 100 * s, y - 52 * s, 22 * s, 40 * s, t, { width: 5, t0: t2, dur: 0.15 });
    rect(ctx, x + 100 * s, y + 18 * s, 12 * s, 54 * s, t, { width: 4, t0: t2, dur: 0.15 });
  }
  // fauteuil en bois cintré vu de côté (piètement luge, assise et dossier d'un seul coussin), sans logo
  function armchair(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const P = (a) => smooth(a, x, y, s);
    // piètement : patin au sol qui remonte en boucle à l'avant jusqu'à l'accoudoir
    path(ctx, P([[-150, 190], [-40, 194], [80, 192], [150, 180], [176, 140], [168, 80], [150, 30], [140, -10]]), t, { width: 9, color: o.wood || COL.yellow, ...o });
    path(ctx, P([[-150, 190], [-158, 172], [-140, 160], [-60, 110], [10, 70]]), t, { width: 8, color: o.wood || COL.yellow, t0: t1, dur: 0.35 });
    // accoudoir
    path(ctx, P([[140, -10], [80, -18], [10, -24], [-60, -40]]), t, { width: 8, color: o.wood || COL.yellow, t0: t1, dur: 0.35 });
    // coussin : assise creusée puis grand dossier incliné
    path(ctx, P([[150, 40], [110, 66], [40, 84], [-20, 76], [-70, 30], [-108, -60], [-140, -170], [-150, -230], [-122, -246], [-96, -200], [-62, -100], [-30, -10], [10, 30], [70, 30], [130, 18], [150, 40]]), t, { width: 7, t0: t1, dur: 0.6 });
    hatch(ctx, x - 70 * s, y - 120 * s, 70 * s, 140 * s, o.fill || 'rgba(160,190,170,0.35)', t, { step: 12, lw: 3, t0: t2, dur: 0.4 });
    hatch(ctx, x - 10 * s, y + 30 * s, 140 * s, 40 * s, o.fill || 'rgba(160,190,170,0.35)', t, { step: 12, lw: 3, t0: t2, dur: 0.3 });
    // coutures du coussin
    for (const [u, v] of [[-122, -170], [-96, -100], [-66, -30], [0, 50]]) line(ctx, x + u * s, y + v * s, x + (u + 34) * s, y + (v - 6) * s, t, { width: 4, alpha: 0.6, t0: t2, dur: 0.12 });
  }
  // bouchée de chocolat emballée (boule + papillotes torsadées des deux côtés), papier rouge, sans logo ni texte
  function truffle(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const col = o.wrap || COL.red;
    circle(ctx, x, y, 92 * s, 88 * s, t, { width: 8, color: col, ...o });
    hatch(ctx, x - 64 * s, y - 60 * s, 128 * s, 120 * s, o.fill || 'rgba(230,90,80,0.45)', t, { step: 10, lw: 3, t0: t1, dur: 0.4 });
    // reflet
    path(ctx, [[x - 50 * s, y - 40 * s], [x - 30 * s, y - 62 * s], [x - 4 * s, y - 70 * s]], t, { width: 6, color: COL.white, alpha: 0.8, t0: t2, dur: 0.2 });
    // papillotes
    for (const d of [-1, 1]) {
      const bx = x + d * 92 * s;
      path(ctx, [[bx, y - 14 * s], [bx + d * 38 * s, y - 8 * s], [bx + d * 96 * s, y - 52 * s], [bx + d * 104 * s, y + 4 * s], [bx + d * 96 * s, y + 56 * s], [bx + d * 38 * s, y + 8 * s], [bx, y + 14 * s]], t, { width: 6, color: col, t0: t1, dur: 0.4 });
      for (const v of [-30, 0, 30]) line(ctx, bx + d * 44 * s, y + v * 0.2 * s, bx + d * 96 * s, y + v * 1.3 * s, t, { width: 3, color: col, alpha: 0.7, t0: t2, dur: 0.15 });
    }
  }
  // lunettes de soleil à monture épaisse (verres trapèzes, barre du haut marquée), vues de face, sans logo
  function sunglasses(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const P = (a) => smooth(a, x, y, s);
    for (const d of [-1, 1]) {
      const L = (pts) => pts.map(([u, v]) => [d * u, v]);
      // monture d'un verre : haut droit et épais, bas arrondi, plus large côté tempe
      path(ctx, P(L([[22, -52], [90, -60], [170, -58], [196, -50], [190, -10], [170, 38], [130, 58], [80, 58], [42, 36], [26, 0], [22, -52]])), t, { width: 9, ...o });
      hatch(ctx, x + (d < 0 ? -182 : 36) * s, y - 44 * s, 146 * s, 92 * s, o.fill || 'rgba(70,120,90,0.55)', t, { step: 9, lw: 4, t0: t1, dur: 0.4 });
      // reflet
      path(ctx, P(L([[60, -30], [82, -40], [108, -42]])), t, { width: 5, color: COL.white, alpha: 0.8, t0: t2, dur: 0.15 });
      // branche qui part vers l'arrière
      path(ctx, P(L([[196, -50], [222, -56], [236, -40]])), t, { width: 7, t0: t1, dur: 0.2 });
    }
    // pont
    path(ctx, P([[-24, -40], [0, -50], [24, -40]]), t, { width: 8, t0: t1, dur: 0.2 });
  }
  // jean droit vu de face (ceinture, braguette, poches, coutures), toile bleue, sans logo ni étiquette
  function jeans(ctx, x, y, s, t, o = {}) {
    const t1 = o.t0 === undefined ? undefined : o.t0 + 0.3, t2 = t1 === undefined ? undefined : t1 + 0.3;
    const P = (a) => smooth(a, x, y, s);
    const col = o.color || COL.blue;
    // silhouette : ceinture, jambe gauche, entrejambe, jambe droite
    path(ctx, [[x - 120 * s, y - 220 * s], [x + 120 * s, y - 220 * s], [x + 132 * s, y - 60 * s], [x + 118 * s, y + 230 * s], [x + 30 * s, y + 232 * s], [x + 4 * s, y - 40 * s],
      [x - 4 * s, y - 40 * s], [x - 30 * s, y + 232 * s], [x - 118 * s, y + 230 * s], [x - 132 * s, y - 60 * s], [x - 120 * s, y - 220 * s]].map(([u, v]) => [u, v]), t, { width: 8, color: col, ...o });
    // ceinture et passants
    line(ctx, x - 122 * s, y - 188 * s, x + 122 * s, y - 188 * s, t, { width: 6, color: col, t0: t1, dur: 0.25 });
    for (const u of [-90, -30, 30, 90]) line(ctx, x + u * s, y - 224 * s, x + u * s, y - 184 * s, t, { width: 5, color: col, t0: t1, dur: 0.1 });
    circle(ctx, x, y - 204 * s, 9 * s, 9 * s, t, { width: 4, color: COL.yellow, t0: t2, dur: 0.1 });
    // braguette boutonnée
    path(ctx, P([[10, -188], [14, -120], [4, -60]]), t, { width: 5, color: COL.yellow, alpha: 0.8, t0: t2, dur: 0.2 });
    // poches avant
    for (const d of [-1, 1]) path(ctx, P([[d * 118, -150], [d * 70, -140], [d * 44, -186]]), t, { width: 5, color: COL.yellow, alpha: 0.8, t0: t2, dur: 0.2 });
    // coutures des jambes et ourlets
    for (const d of [-1, 1]) {
      path(ctx, P([[d * 92, -60], [d * 86, 80], [d * 76, 226]]), t, { width: 3, color: COL.yellow, alpha: 0.6, t0: t2, dur: 0.25 });
      line(ctx, x + d * 32 * s, y + 204 * s, x + d * 116 * s, y + 202 * s, t, { width: 4, color: col, alpha: 0.8, t0: t2, dur: 0.15 });
    }
    hatch(ctx, x - 112 * s, y - 180 * s, 224 * s, 130 * s, o.fill || 'rgba(124,160,230,0.35)', t, { step: 12, lw: 3, t0: t1, dur: 0.4 });
    hatch(ctx, x - 110 * s, y - 40 * s, 92 * s, 250 * s, o.fill || 'rgba(124,160,230,0.35)', t, { step: 12, lw: 3, t0: t1, dur: 0.4 });
    hatch(ctx, x + 18 * s, y - 40 * s, 92 * s, 250 * s, o.fill || 'rgba(124,160,230,0.35)', t, { step: 12, lw: 3, t0: t1, dur: 0.4 });
  }
  return { COL, sunglasses, jeans, truffle, smartWatch, armchair, sneaker, eiffel, clog, receipt, mouse, phone, analogWatch, watch, frother, speaker, mixer, load, board, write, chalk, path, line, underline, circle, arrow, hatch, rect, flagCH, flagFR, tablet, shipBox, barrier, envelope, signature, divider, prog, clamp };
})();
