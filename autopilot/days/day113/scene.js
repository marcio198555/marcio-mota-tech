// Vidéo 113 — Recette 2, type B : bouilloire + café sur la même multiprise (CIPI). Images IA sans texte.
(function () {
  const LAST = 's11'; const HAS_SEP = false, HAS_CAS = false;
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, comment } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E(LAST) + 0.6;
  function src(ctx, t, t0, s, y, sz) { text(ctx, s, 520, y || 1250, { size: sz || 48, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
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
  const ART = (n, alt) => (CHR.ART && CHR.ART[n]) ? n : alt;
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['mp_cuisine', 'mp_strip'].concat(HAS_SEP ? ['day113_separe'] : []).concat(HAS_CAS ? ['day113_cascade'] : []))]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      const SEP = HAS_SEP ? 'day113_separe' : 'mp_cuisine', CAS = HAS_CAS ? 'day113_cascade' : 'mp_strip';
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'mp_cuisine', 's01', 's02', { z0: 1.04, z1: 1.2, focus: [0.55, 0.68] });
        title(ctx, t, undefined, ["QUELQU'UN CHEZ TOI", 'BRANCHE TOUT', 'SUR UNE MULTIPRISE ?'], { y: 400, size: 80, lh: 96, colors: [WHITE, WHITE, HOT] });
        if (t > S('s02')) stamp(ctx, 'CE QU\'ELLE SUPPORTE 👀', 520, 1150, t, S('s02') + 0.2, { size: 52, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s06'), () => {
        shot(ctx, t, t < S('s04') ? 'mp_strip' : 'mp_cuisine', t < S('s04') ? 's03' : 's04', 's05', { z0: 1.05, z1: 1.25, focus: [0.55, 0.65] });
        if (t < S('s04')) { title(ctx, t, S('s03'), ['EN GÉNÉRAL :', '2 300 W MAX'], { y: 400, size: 104, lh: 120, colors: [WHITE, GOLD] }); src(ctx, t, f('s03', 0.4), 'CIPI · PRÉVENTION INCENDIE', 1150); }
        else if (t < S('s05')) {
          title(ctx, t, S('s04'), ['BOUILLOIRE ≈ 2 000 W'], { y: 380, size: 80, colors: [HOT] });
          title(ctx, t, f('s04', 0.55), ['CAFÉ ≈ 1 400 W'], { y: 500, size: 80, colors: [HOT] });
        } else {
          heat(ctx, t, 610, 1110, 280);
          title(ctx, t, S('s05'), ['3 400 W', '> 2 300 W'], { y: 400, size: 120, lh: 136, colors: [RED, WHITE] });
          stamp(ctx, 'SURCHARGE', 520, 1180, t, f('s05', 0.5), { size: 64, color: RED });
        }
      });
      block(ctx, t, S('s06'), S('s08'), () => {
        shot(ctx, t, 'mp_strip', 's06', 's07', { z0: 1.15, z1: 1.35, focus: [0.5, 0.65] }); if (t > S('s07')) heat(ctx, t, 520, 1150, 320);
        if (t < S('s07')) { title(ctx, t, S('s06'), ['LE DISJONCTEUR ?', 'PARFOIS APRÈS', 'PLUSIEURS JOURS'], { y: 380, size: 86, lh: 102, colors: [WHITE, WHITE, GOLD] }); }
        else { title(ctx, t, S('s07'), ['QUELQUES MINUTES', 'POUR SURCHAUFFER'], { y: 400, size: 86, lh: 104, colors: [HOT, WHITE] }); }
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        shot(ctx, t, SEP, 's08', 's08', { z0: 1.04, z1: 1.16, focus: [0.5, 0.6] });
        title(ctx, t, S('s08'), ['CUISINE :', 'UN APPAREIL', 'PAR PRISE'], { y: 380, size: 96, lh: 110, colors: [WHITE, GREEN, GREEN] });
        src(ctx, t, f('s08', 0.5), 'CONSEIL DU CIPI (SUISSE)', 1180);
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        shot(ctx, t, CAS, 's09', 's09', { z0: 1.04, z1: 1.18, focus: [0.5, 0.65] });
        title(ctx, t, S('s09'), ['JAMAIS', 'EN CASCADE'], { y: 400, size: 104, lh: 120, colors: [RED, WHITE] });
        stamp(ctx, 'MULTIPRISE ✕ MULTIPRISE', 520, 1150, t, f('s09', 0.45), { size: 46, color: RED });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        shot(ctx, t, 'mp_cuisine', 's10', 's10', { z0: 1.2, z1: 1.04, focus: [0.55, 0.68] });
        title(ctx, t, S('s10'), ['ET CHEZ TOI,', 'MÊME MULTIPRISE ?'], { y: 400, size: 88, lh: 106, colors: [WHITE, HOT] });
      });
      block(ctx, t, S('s11'), END + 1, () => { shot(ctx, t, 'mp_cuisine', 's11', 's11', { z0: 1.04, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S('s11')); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
})();
