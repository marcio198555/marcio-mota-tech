// Vidéo 112 — Recette 2, type A : le micro-ondes ne chauffe pas de l'intérieur (FDA, USDA). Images IA sans texte.
(function () {
  const LAST = 's12'; const HAS_PLAT = false;
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, comment } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E(LAST) + 0.6;
  function src(ctx, t, t0, s, y) { text(ctx, s, 520, y || 1250, { size: 44, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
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
    text(ctx, 'je mesure tout', 0, 112, { size: 40, family: F.mono, weight: 700, color: 'rgba(255,255,255,0.8)' });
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
  const ART = (n, alt) => (CHR.ART && CHR.ART[n]) ? n : alt;
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['mo_ext', 'mo_coupe', 'mo_bol', 'day112_plat'].filter(n => n !== 'day112_plat' || HAS_PLAT))]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      const PLAT = HAS_PLAT ? 'day112_plat' : 'mo_coupe';
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'mo_ext', 's01', 's02', { z0: 1.0, z1: 1.18, focus: [0.42, 0.6] });
        title(ctx, t, undefined, ['TON MICRO-ONDES', 'NE CHAUFFE PAS', "DE L'INTÉRIEUR"], { y: 400, size: 92, lh: 106, colors: [WHITE, WHITE, HOT] });
        if (t > S('s02')) stamp(ctx, 'REGARDE DEDANS 👀', 520, 1150, t, S('s02') + 0.2, { size: 56, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s05'), () => {
        shot(ctx, t, 'mo_coupe', 's03', 's04', { z0: 1.0, z1: 1.16, focus: [0.5, 0.52] });
        if (t < S('s04')) { title(ctx, t, S('s03'), ['UN TUBE :', 'LE MAGNÉTRON'], { y: 400, colors: [WHITE, COLD] }); stamp(ctx, 'LES ONDES REBONDISSENT', 520, 1150, t, f('s03', 0.5), { size: 48, color: COLD }); }
        else { title(ctx, t, S('s04'), ["L'EAU VIBRE", '→ ÇA CHAUFFE'], { y: 400, colors: [COLD, HOT] }); }
      });
      block(ctx, t, S('s05'), S('s08'), () => {
        if (t < S('s07')) shot(ctx, t, 'mo_coupe', 's05', 's06', { z0: 1.16, z1: 1.34, focus: [0.5, 0.56] });
        else shot(ctx, t, PLAT, 's07', 's07', { z0: 1.0, z1: 1.15, focus: [0.5, 0.55] });
        if (t < S('s06')) { title(ctx, t, S('s05'), ['PLAT ÉPAIS :', "L'EXTÉRIEUR D'ABORD"], { y: 400, size: 86, lh: 104, colors: [WHITE, HOT] }); }
        else if (t < S('s07')) { title(ctx, t, S('s06'), ['LE CŒUR', 'CUIT PLUS TARD'], { y: 400, colors: [COLD, WHITE] }); stamp(ctx, 'LA CHALEUR AVANCE →', 520, 1150, t, f('s06', 0.45), { size: 50, color: HOT }); }
        else { title(ctx, t, S('s07'), ['BRÛLANT AU BORD', 'FROID AU MILIEU'], { y: 400, size: 88, lh: 104, colors: [HOT, COLD] }); }
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        shot(ctx, t, 'mo_ext', 's08', 's08', { z0: 1.25, z1: 1.4, focus: [0.4, 0.58] });
        title(ctx, t, S('s08'), ['TON BOL ?', "C'EST LA SOUPE", 'QUI LE CHAUFFE'], { y: 380, size: 88, lh: 102, colors: [WHITE, WHITE, HOT] });
      });
      block(ctx, t, S('s09'), S('s11'), () => {
        shot(ctx, t, 'mo_bol', 's09', 's10', { z0: 1.0, z1: 1.18, focus: [0.55, 0.6] });
        if (t < S('s10')) { title(ctx, t, S('s09'), ['À MI-CUISSON :', 'MÉLANGE'], { y: 400, colors: [WHITE, GREEN] }); }
        else { title(ctx, t, S('s10'), ['À LA FIN :', 'ATTENDS 3 MIN'], { y: 400, colors: [WHITE, GOLD] }); src(ctx, t, f('s10', 0.4), 'USDA : REPOS ≥ 3 MINUTES', 1260); }
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        shot(ctx, t, 'mo_ext', 's11', 's11', { z0: 1.18, z1: 1.0, focus: [0.42, 0.6] });
        title(ctx, t, S('s11'), ['TON MICRO-ONDES', 'NE CHAUFFE PAS', "DE L'INTÉRIEUR"], { y: 400, size: 92, lh: 106, colors: [WHITE, WHITE, HOT] });
      });
      block(ctx, t, S('s12'), END + 1, () => { shot(ctx, t, 'mo_ext', 's12', 's12', { z0: 1.0, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S('s12')); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
})();
