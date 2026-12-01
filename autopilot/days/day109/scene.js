// Vidéo 109 — Recette 2, type B « Quelqu'un chez toi… » : charger son téléphone sous l'oreiller.
// Images : Z-Image-Turbo (Hugging Face Spaces) et Nano Banana 2 (Cloudinary), sans texte. Source : days/day109/facts.md (consignes de sécurité Apple).
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, comment } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E('s11') + 0.6;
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
    lines.forEach((ln, i) => text(ctx, ln, 0, i * (o.lh || 108), { size: o.size || 96, weight: 900, family: F.display, color: (o.colors && o.colors[i]) || WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 18, maxWidth: 900 }));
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
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['tel_oreiller', 'tel_table'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'tel_oreiller', 's01', 's02', { z0: 1.0, z1: 1.2, focus: [0.3, 0.62] });
        title(ctx, t, undefined, ["QUELQU'UN CHEZ TOI", 'CHARGE SOUS', "L'OREILLER ?"], { y: 420, colors: [WHITE, WHITE, HOT] });
        if (t > S('s02')) stamp(ctx, 'LE FABRICANT RÉPOND', 520, 1150, t, S('s02') + 0.2, { size: 54, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s06'), () => {
        if (t < S('s05')) shot(ctx, t, 'tel_oreiller', 's03', 's04', { z0: 1.1, z1: 1.35, focus: [0.3, 0.62] }); else shot(ctx, t, 'tel_oreiller', 's05', 's05', { z0: 1.3, z1: 1.45, focus: [0.25, 0.64] });
        if (t < S('s04')) title(ctx, t, S('s03'), ['EN CHARGE,', 'ÇA PEUT', 'CHAUFFER'], { y: 420, colors: [WHITE, WHITE, HOT] });
        else if (t < S('s05')) { title(ctx, t, S('s04'), ['SES APPAREILS :', 'DANS LES NORMES'], { y: 420, size: 84, lh: 96, colors: [WHITE, GREEN] }); }
        else { title(ctx, t, S('s05'), ['MAIS…'], { y: 420, colors: [HOT] }); stamp(ctx, 'CONTACT PROLONGÉ', 520, 1050, t, f('s05', 0.3), { size: 54, color: HOT }); stamp(ctx, '= GÊNE OU BLESSURES', 520, 1170, t, f('s05', 0.6), { size: 50, color: RED, rot: 0.04 }); }
      });
      block(ctx, t, S('s06'), S('s08'), () => {
        shot(ctx, t, 'tel_oreiller', 's06', 's07', { z0: 1.0, z1: 1.15, focus: [0.4, 0.55] });
        if (t < S('s07')) title(ctx, t, S('s06'), ['NE DORS PAS', 'DESSUS'], { y: 420, colors: [WHITE, RED] });
        else title(ctx, t, S('s07'), ['NI DESSOUS', 'BRANCHÉ'], { y: 420, colors: [WHITE, RED] });
        tag(t >= S('s07') ? ['COUVERTURE · OREILLER · TON CORPS'] : ['TÉLÉPHONE · CHARGEUR · ADAPTATEUR'], ctx, t, t >= S('s07') ? S('s07') : S('s06'));
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        shot(ctx, t, 'tel_table', 's08', 's08', { z0: 1.0, z1: 1.14, focus: [0.5, 0.6] });
        title(ctx, t, S('s08'), ['UN ENDROIT', 'AÉRÉ ✅'], { y: 420, colors: [WHITE, GREEN] });
        stamp(ctx, 'TABLE DE NUIT, PAS LE LIT', 510, 1150, t, f('s08', 0.5), { size: 38, color: GREEN });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        shot(ctx, t, 'tel_table', 's09', 's09', { z0: 1.14, z1: 1.2, focus: [0.5, 0.6] });
        comment(ctx, t, S('s09'), ['Ton téléphone,', 'il dort où ?', '📱'], { color: GOLD, size: 66, y: 760 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        shot(ctx, t, 'tel_oreiller', 's10', 's10', { z0: 1.2, z1: 1.0, focus: [0.3, 0.62] });
        title(ctx, t, S('s10'), ["SOUS L'OREILLER ?", 'PLUS JAMAIS', 'EN CHARGE'], { y: 420, colors: [WHITE, RED, WHITE] });
      });
      block(ctx, t, S('s11'), END + 1, () => { shot(ctx, t, 'tel_table', 's11', 's11', { z0: 1.0, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S('s11')); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
  function tag(lines, ctx, t, t0) { text(ctx, lines[0], 520, 1180, { size: 36, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.9)', strokeWidth: 10, alpha: clamp((t - t0 - 0.3) * 3), maxWidth: 900 }); }
})();
