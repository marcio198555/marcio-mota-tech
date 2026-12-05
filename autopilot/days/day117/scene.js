// Vidéo 117 — Recette 2, type B : la trottinette en charge dans le couloir (CIPI, batteries lithium-ion). Images IA sans texte, sans flammes.
(function () {
  const LAST = 's10';
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E(LAST) + 0.6;
  function src(ctx, t, t0, s, y, sz) { if (t > t0) { ctx.save(); ctx.globalAlpha *= clamp((t - t0) * 3) * 0.8; ctx.font = `700 ${sz || 48}px monospace`; const w = Math.min(980, s.length * (sz || 48) * 0.62 + 60); roundRect(ctx, 520 - w / 2, (y || 1250) - (sz || 48) * 0.85, w, (sz || 48) * 1.7, 18); ctx.fillStyle = 'rgba(3,4,8,0.85)'; ctx.fill(); ctx.restore(); } text(ctx, s, 520, y || 1250, { size: sz || 48, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
  function shot(ctx, t, name, id0, id1, o = {}) {
    CHR.backdrop(ctx, t - S(id0), name, { dur: Math.max(1, E(id1) - S(id0)), z0: o.z0 ?? 1.04, z1: o.z1 ?? 1.16, focus: o.focus || [0.5, 0.55], dim: o.dim, blur: o.blur });
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, 'rgba(3,4,8,0.72)'); g.addColorStop(0.28, 'rgba(3,4,8,0.0)'); g.addColorStop(0.62, 'rgba(3,4,8,0.0)'); g.addColorStop(0.8, 'rgba(3,4,8,0.62)'); g.addColorStop(1, 'rgba(3,4,8,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
  }
  function title(ctx, t, t0, lines, o = {}) {
    const k = t0 === undefined ? 1 : ease.back(prog(t, t0, 0.3)); if (k <= 0.001) return;
    ctx.save(); ctx.translate(520, o.y || 360); ctx.scale(k, k);
    lines.forEach((ln, i) => text(ctx, ln, 0, i * (o.lh || 108), { size: o.size || 96, weight: 900, family: F.display, color: (o.colors && o.colors[i]) || WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 18, maxWidth: 760 }));
    ctx.restore();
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
  // carte « ✗ » ou « ✓ » qui arrive en rebond
  function card(ctx, t, t0, label, y, ok) {
    pop(ctx, t, t0, 520, y, () => {
      panel(ctx, -380, -70, 760, 140, { r: 30, border: ok ? GREEN : RED, lw: 5, bg: 'rgba(8,12,22,0.9)' });
      text(ctx, ok ? '✓' : '✗', -310, 4, { size: 72, weight: 900, color: ok ? GREEN : RED });
      text(ctx, label, 40, 2, { size: 52, weight: 900, color: WHITE, maxWidth: 600 });
    });
  }
  // icône de charge qui clignote
  function charging(ctx, t, x, y) {
    const a = 0.55 + 0.45 * Math.sin(t * 6);
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a;
    panel(ctx, -70, -100, 140, 200, { r: 24, border: GREEN, lw: 6, bg: 'rgba(8,12,22,0.85)' });
    ctx.fillStyle = GREEN; ctx.fillRect(-20, -118, 40, 18);
    ctx.beginPath(); ctx.moveTo(12, -70); ctx.lineTo(-30, 10); ctx.lineTo(0, 10); ctx.lineTo(-12, 70); ctx.lineTo(30, -10); ctx.lineTo(0, -10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function exitArrow(ctx, t, x, y) {
    const u = (t * 0.9) % 1;
    ctx.save(); ctx.globalAlpha *= Math.sin(u * Math.PI); ctx.translate(x + u * 120, y);
    ctx.fillStyle = GREEN; ctx.beginPath(); ctx.moveTo(-70, -26); ctx.lineTo(20, -26); ctx.lineTo(20, -60); ctx.lineTo(90, 0); ctx.lineTo(20, 60); ctx.lineTo(20, 26); ctx.lineTo(-70, 26); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['tr_couloir', 'tr_sol', 'tr_garage'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'tr_couloir', 's01', 's02', { z0: 1.04, z1: 1.18, focus: [0.5, 0.55] });
        title(ctx, t, undefined, ["QUELQU'UN CHEZ TOI", 'CHARGE SA TROTTINETTE', 'DANS LE COULOIR ?'], { y: 380, size: 80, lh: 98, colors: [WHITE, GOLD, WHITE] });
        if (t > f('s02', 0.34)) src(ctx, t, f('s02', 0.34), 'SOURCE : CIPI (SUISSE)', 1180, 44);
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        shot(ctx, t, 'tr_couloir', 's03', 's03', { z0: 1.2, z1: 1.34, focus: [0.55, 0.6] });
        title(ctx, t, S('s03'), ['LA PLUPART', 'DES INCENDIES', 'DE BATTERIES :'], { y: 352, size: 86, lh: 100, colors: [WHITE, WHITE, WHITE] });
        if (t > f('s03', 0.57)) stamp(ctx, 'PENDANT LA RECHARGE', 520, 700, t, f('s03', 0.57), { size: 58, color: HOT });
        charging(ctx, t, 520, 960);
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        shot(ctx, t, 'tr_couloir', 's04', 's04', { z0: 1.1, z1: 1.22, focus: [0.4, 0.5] });
        title(ctx, t, S('s04'), ['LE COULOIR'], { y: 380, colors: [WHITE] });
        if (t > f('s04', 0.71)) { title(ctx, t, f('s04', 0.71), ['= TA SORTIE'], { y: 488, colors: [GREEN] }); exitArrow(ctx, t, 470, 900); }
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        shot(ctx, t, 'tr_couloir', 's05', 's05', { z0: 1.06, z1: 1.14, dim: 0.35 });
        title(ctx, t, f('s05', 0.14), ['JAMAIS :'], { y: 380, colors: [RED] });
        card(ctx, t, f('s05', 0.30), 'DANS LE COULOIR', 620, false);
        card(ctx, t, f('s05', 0.62), 'LA NUIT', 800, false);
        card(ctx, t, f('s05', 0.82), 'QUAND TU ES ABSENT', 980, false);
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        shot(ctx, t, 'tr_sol', 's06', 's06', { z0: 1.45, z1: 1.55, focus: [0.45, 0.92] });
        title(ctx, t, S('s06'), ['POUR CHARGER :'], { y: 380, colors: [GREEN] });
        card(ctx, t, f('s06', 0.05), 'SOL QUI NE BRÛLE PAS', 600, true);
        card(ctx, t, f('s06', 0.27), "RIEN D'INFLAMMABLE", 780, true);
        card(ctx, t, f('s06', 0.80), "CHARGEUR D'ORIGINE", 960, true);
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        shot(ctx, t, 'tr_garage', 's07', 's07', { z0: 1.04, z1: 1.16, focus: [0.5, 0.55] });
        if (t < f('s07', 0.5)) { title(ctx, t, S('s07'), ['EN HIVER :'], { y: 360, size: 86, colors: [COLD] }); title(ctx, t, f('s07', 0.20), ['PAS DE RECHARGE'], { y: 462, size: 86, colors: [WHITE] }); title(ctx, t, f('s07', 0.38), ['AU GARAGE FROID'], { y: 564, size: 86, colors: [WHITE] }); }
        else title(ctx, t, f('s07', 0.5), ['ATTENDS QUE', 'LA BATTERIE SOIT', 'À LA TEMPÉRATURE', 'DE LA PIÈCE'], { y: 352, size: 78, lh: 94, colors: [WHITE, WHITE, GOLD, GOLD] });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        shot(ctx, t, 'tr_sol', 's08', 's08', { z0: 1.55, z1: 1.7, focus: [0.45, 0.92] });
        if (t < f('s08', 0.38)) { title(ctx, t, S('s08'), ['APRÈS UNE CHUTE :'], { y: 380, size: 86, colors: [WHITE] }); title(ctx, t, f('s08', 0.23), ['MÉFIE-TOI'], { y: 486, size: 86, colors: [GOLD] }); }
        else { title(ctx, t, f('s08', 0.38), ['ENDOMMAGÉE, ELLE', "PEUT S'ENFLAMMER"], { y: 352, size: 78, lh: 94, colors: [WHITE, HOT] }); title(ctx, t, f('s08', 0.79), ['DES HEURES, VOIRE', 'DES JOURS APRÈS'], { y: 540, size: 78, lh: 94, colors: [HOT, HOT] }); }
      });
      block(ctx, t, S('s09'), S(LAST), () => {
        shot(ctx, t, 'tr_couloir', 's09', 's09', { z0: 1.18, z1: 1.04, focus: [0.5, 0.55] });
        title(ctx, t, S('s09'), ['ET CHEZ TOI :'], { y: 380, size: 88, colors: [WHITE] }); title(ctx, t, f('s09', 0.35), ['ELLE CHARGE OÙ,', 'LA TROTTINETTE ?'], { y: 484, size: 88, lh: 104, colors: [GOLD, GOLD] });
      });
      block(ctx, t, S(LAST), END + 1, () => { shot(ctx, t, 'tr_couloir', LAST, LAST, { z0: 1.04, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S(LAST)); });
      brand(ctx, t);
      captions(ctx, t, { y: 1420, size: 62, maxWidth: 740, x: 520 });
    }
  };
})();
