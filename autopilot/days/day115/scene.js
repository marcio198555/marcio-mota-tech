// Vidéo 115 — Recette 2, type B : le filtre du sèche-linge (notices Bosch et ASKO, CIPI). Images IA sans texte.
(function () {
  const LAST = 's10';
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, comment } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E(LAST) + 0.6;
  function src(ctx, t, t0, s, y, sz) { if (t > t0) { ctx.save(); ctx.globalAlpha *= clamp((t - t0) * 3) * 0.8; ctx.font = `700 ${sz || 48}px monospace`; const w = Math.min(980, s.length * (sz || 48) * 0.62 + 60); roundRect(ctx, 520 - w / 2, (y || 1250) - (sz || 48) * 0.85, w, (sz || 48) * 1.7, 18); ctx.fillStyle = 'rgba(3,4,8,0.85)'; ctx.fill(); ctx.restore(); } text(ctx, s, 520, y || 1250, { size: sz || 48, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
  // décor plein écran : zoom lent pendant le segment, voile en haut et en bas pour lire le texte
  function shot(ctx, t, name, id0, id1, o = {}) {
    CHR.backdrop(ctx, t - S(id0), name, { dur: Math.max(1, E(id1) - S(id0)), z0: o.z0 ?? 1.02, z1: o.z1 ?? 1.16, focus: o.focus || [0.5, 0.55] });
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, 'rgba(3,4,8,0.72)'); g.addColorStop(0.28, 'rgba(3,4,8,0.0)'); g.addColorStop(0.62, 'rgba(3,4,8,0.0)'); g.addColorStop(0.8, 'rgba(3,4,8,0.62)'); g.addColorStop(1, 'rgba(3,4,8,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
  }
  // titre très lisible (contour épais), qui arrive en rebond
  function title(ctx, t, t0, lines, o = {}) {
    const k = t0 === undefined ? 1 : ease.back(prog(t, t0, 0.3)); if (k <= 0.001) return;
    ctx.save(); ctx.translate(520, o.y || 360); ctx.scale(k, k);
    lines.forEach((ln, i) => text(ctx, ln, 0, i * (o.lh || 108), { size: o.size || 96, weight: 900, family: F.display, color: (o.colors && o.colors[i]) || WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 18, maxWidth: 800 }));
    ctx.restore();
  }
  function arrowUp(ctx, x, y, t, col) {
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.8 + i / 3) % 1), yy = y - u * 260;
      ctx.save(); ctx.globalAlpha *= Math.sin(u * Math.PI); ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 34, yy + 30); ctx.lineTo(x, yy); ctx.lineTo(x + 34, yy + 30); ctx.stroke(); ctx.restore();
    }
  }
  function igEnd(ctx, t, t0) {
    const k = ease.back(prog(t, t0 + 0.15, 0.35));
    ctx.save(); ctx.globalAlpha *= clamp(k * 2); ctx.translate(520, 760); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
    panel(ctx, -420, -170, 840, 340, { r: 40, border: GOLD, lw: 4, bg: 'rgba(8,12,22,0.86)' });
    text(ctx, "D'AUTRES SECRETS", 0, -60, { size: 66, weight: 900, color: WHITE, maxWidth: 780 });
    text(ctx, 'DE TA MAISON', 0, 30, { size: 66, weight: 900, color: GOLD, maxWidth: 780 });
    text(ctx, 'je mesure tout', 0, 112, { size: 46, family: F.mono, weight: 700, color: 'rgba(255,255,255,0.8)' });
    ctx.restore();
    const p = 1 + 0.05 * Math.sin((t - t0) * 7);
    pop(ctx, t, t0 + 0.35, 520, 1060, () => { ctx.scale(p, p); roundRect(ctx, -230, -58, 460, 116, 58); ctx.fillStyle = RED; ctx.fill(); text(ctx, 'ABONNE-TOI', 0, 2, { size: 56, weight: 900, color: WHITE }); });
  }
  function heat(ctx, t, x, y, r = 300) {
    const p = 0.75 + 0.25 * Math.sin(t * 5);
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, `rgba(255,120,40,${0.55 * p})`); g.addColorStop(0.5, `rgba(255,80,20,${0.25 * p})`); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function fluff(ctx, t, n = 14) {
    for (let i = 0; i < n; i++) {
      const u = ((t * 0.18 + i * 0.137) % 1), x = 200 + ((i * 263) % 680) + Math.sin(t * 1.3 + i) * 30, y = 1300 - u * 900;
      ctx.save(); ctx.globalAlpha *= Math.sin(u * Math.PI) * 0.85; ctx.fillStyle = 'rgba(200,205,215,1)';
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * 1.3 + i) * 12, y + Math.sin(k * 1.7 + i) * 10, 9, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  }
  function cross(ctx, t, t0, label, x, y) {
    pop(ctx, t, t0, x, y, () => { panel(ctx, -200, -90, 400, 180, { r: 30, border: RED, lw: 5, bg: 'rgba(8,12,22,0.88)' }); text(ctx, label, 0, 0, { size: 52, weight: 900, color: WHITE, maxWidth: 360 }); ctx.globalAlpha *= 0.6; ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-180, -78); ctx.lineTo(180, 78); ctx.stroke(); });
  }
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['sl_buanderie', 'sl_filtre', 'sl_tambour'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'sl_buanderie', 's01', 's02', { z0: 1.04, z1: 1.18, focus: [0.5, 0.5] });
        title(ctx, t, undefined, ["QUELQU'UN CHEZ TOI", 'OUBLIE LE FILTRE', 'DU SÈCHE-LINGE ?'], { y: 400, size: 84, lh: 100, colors: [WHITE, GOLD, WHITE] });
        if (t > S('s02')) stamp(ctx, 'CE QUI S\'Y CACHE 👀', 520, 1150, t, S('s02') + 0.2, { size: 54, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        shot(ctx, t, 'sl_tambour', 's03', 's03', { z0: 1.06, z1: 1.2, focus: [0.5, 0.55] });
        fluff(ctx, t);
        title(ctx, t, S('s03'), ['LE LINGE PERD', 'DES PELUCHES'], { y: 380, colors: [WHITE, COLD] });
      });
      block(ctx, t, S('s04'), S('s06'), () => {
        shot(ctx, t, 'sl_filtre', 's04', 's05', { z0: 1.04, z1: 1.24, focus: [0.5, 0.55] });
        if (t < S('s05')) { title(ctx, t, S('s04'), ['NETTOIE-LE', 'APRÈS CHAQUE', 'SÉCHAGE'], { y: 400, size: 92, lh: 106, colors: [WHITE, GREEN, GREEN] }); src(ctx, t, f('s04', 0.35), 'NOTICES DE FABRICANTS', 1190, 50); }
        else { title(ctx, t, S('s05'), ['FILTRE BOUCHÉ :', 'SÉCHAGE', 'TROP LONG'], { y: 400, size: 92, lh: 106, colors: [WHITE, RED, RED] }); stamp(ctx, '⏱ ⏱ ⏱', 520, 1150, t, f('s05', 0.45), { size: 64, color: GOLD }); }
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        shot(ctx, t, 'sl_tambour', 's06', 's06', { z0: 1.2, z1: 1.36, focus: [0.55, 0.5] });
        heat(ctx, t, 560, 900, 420);
        if (t < f('s06', 0.465)) title(ctx, t, S('s06'), ['LE CIPI :', 'PRÉVENTION', 'INCENDIE (SUISSE)'], { y: 380, size: 84, lh: 100, colors: [WHITE, WHITE, GOLD] });
        else if (t < f('s06', 0.745)) title(ctx, t, f('s06', 0.465), ['LA CHALEUR PEUT', "S'ACCUMULER"], { y: 400, size: 88, lh: 104, colors: [WHITE, HOT] });
        else title(ctx, t, f('s06', 0.745), ["RISQUE D'INCENDIE", 'EN HAUSSE ↑'], { y: 400, size: 88, lh: 104, colors: [WHITE, RED] });
        src(ctx, t, f('s06', 0.25), 'CIPI (bfb-cipi.ch)', 1190, 48);
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        shot(ctx, t, 'sl_buanderie', 's07', 's07', { z0: 1.1, z1: 1.26, focus: [0.55, 0.45] });
        title(ctx, t, S('s07'), ['LE PIÈGE :', 'APRÈS DES ANNÉES', "D'UTILISATION"], { y: 400, size: 86, lh: 102, colors: [GOLD, WHITE, WHITE] });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        shot(ctx, t, 'sl_buanderie', 's08', 's08', { z0: 1.26, z1: 1.12, focus: [0.5, 0.7], dim: 0.25 });
        title(ctx, t, S('s08'), ['2 AUTRES', 'RÈGLES'], { y: 400, colors: [WHITE, GOLD] });
        cross(ctx, t, f('s08', 0.46), 'MULTIPRISE', 520, 820);
        cross(ctx, t, f('s08', 0.79), 'TAPIS', 520, 1060);
      });
      block(ctx, t, S('s09'), S(LAST), () => {
        shot(ctx, t, 'sl_buanderie', 's09', 's09', { z0: 1.18, z1: 1.04, focus: [0.5, 0.5] });
        title(ctx, t, S('s09'), ['ET CHEZ TOI :', 'QUI VIDE', 'LE FILTRE ?'], { y: 400, size: 92, lh: 106, colors: [WHITE, WHITE, GOLD] });
      });
      block(ctx, t, S(LAST), END + 1, () => { shot(ctx, t, 'sl_buanderie', LAST, LAST, { z0: 1.04, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S(LAST)); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
})();
