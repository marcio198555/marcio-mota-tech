// Vidéo 111 — Recette 2, type B : quelqu'un chez toi laisse l'enrouleur enroulé ?
// Images IA sans texte. Sources : days/day111/facts.md (Brennenstuhl).
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, comment } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E('s12') + 0.6;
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
  function heat(ctx, t, x, y) {
    const p = 0.75 + 0.25 * Math.sin(t * 5);
    const g = ctx.createRadialGradient(x, y, 10, x, y, 300);
    g.addColorStop(0, `rgba(255,120,40,${0.55 * p})`); g.addColorStop(0.5, `rgba(255,80,20,${0.25 * p})`); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 300, y - 300, 600, 600);
  }
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['enr_enroule', 'enr_bobine', 'enr_taille', 'enr_tondeuse'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'enr_enroule', 's01', 's02', { z0: 1.0, z1: 1.18, focus: [0.45, 0.62] });
        title(ctx, t, undefined, ["QUELQU'UN CHEZ TOI", "LAISSE L'ENROULEUR", 'ENROULÉ ?'], { y: 400, size: 80, lh: 96, colors: [WHITE, WHITE, HOT] });
        if (t > S('s02')) stamp(ctx, 'LE FABRICANT RÉPOND', 520, 1150, t, S('s02') + 0.2, { size: 54, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        shot(ctx, t, 'enr_bobine', 's03', 's03', { z0: 1.0, z1: 1.2, focus: [0.6, 0.55] }); heat(ctx, t, 560, 960);
        title(ctx, t, S('s03'), ['ÇA CHAUFFE', 'AU CENTRE'], { y: 400, colors: [WHITE, HOT] });
      });
      block(ctx, t, S('s04'), S('s06'), () => {
        shot(ctx, t, 'enr_enroule', 's04', 's05', { z0: 1.12, z1: 1.3, focus: [0.45, 0.62] });
        if (t < S('s05')) title(ctx, t, S('s04'), ['2 PUISSANCES', "SUR L'ÉTIQUETTE"], { y: 400, colors: [GOLD, WHITE] });
        else {
          title(ctx, t, S('s05'), ['ENROULÉ : 1 000 W'], { y: 380, size: 84, colors: [RED] });
          title(ctx, t, f('s05', 0.55), ['DÉROULÉ : 3 500 W'], { y: 500, size: 84, colors: [GREEN] });
          src(ctx, t, f('s05', 0.4), 'EN GÉNÉRAL, CHEZ CE FABRICANT', 1240);
        }
      });
      block(ctx, t, S('s06'), S('s08'), () => {
        shot(ctx, t, t < S('s07') ? 'enr_taille' : 'enr_tondeuse', t < S('s07') ? 's06' : 's07', t < S('s07') ? 's06' : 's07', { z0: 1.0, z1: 1.16, focus: [0.5, 0.5] });
        if (t < S('s07')) { title(ctx, t, S('s06'), ['TAILLE-HAIE', '500 – 700 W'], { y: 400, colors: [WHITE, GREEN] }); stamp(ctx, 'RISQUE FAIBLE ✓', 520, 1150, t, f('s06', 0.5), { size: 56, color: GREEN }); }
        else { title(ctx, t, S('s07'), ['TONDEUSE', '+ DE 1 500 W'], { y: 400, colors: [WHITE, HOT] }); stamp(ctx, 'TOUT DÉROULER', 520, 1150, t, f('s07', 0.5), { size: 58, color: GOLD }); }
      });
      block(ctx, t, S('s08'), S('s11'), () => {
        shot(ctx, t, 'enr_bobine', 's08', 's09', { z0: 1.2, z1: 1.05, focus: [0.6, 0.55] }); heat(ctx, t, 560, 960);
        if (t < S('s09')) { title(ctx, t, S('s08'), ['SÉCURITÉ :', 'COUPURE VERS 65 °C'], { y: 400, size: 88, lh: 104, colors: [WHITE, GOLD] }); }
        else { title(ctx, t, S('s09'), ['SANS ELLE :', 'LA GAINE PEUT FONDRE'], { y: 400, colors: [WHITE, HOT] }); stamp(ctx, 'RISQUE DE FEU', 520, 1150, t, f('s09', 0.5), { size: 58, color: RED }); }
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        shot(ctx, t, 'enr_enroule', 's11', 's11', { z0: 1.18, z1: 1.0, focus: [0.45, 0.62] });
        title(ctx, t, S('s11'), ["REGARDE L'ÉTIQUETTE", 'DÉROULE TOUT'], { y: 400, size: 84, lh: 110, colors: [WHITE, GREEN] });
      });
      block(ctx, t, S('s12'), END + 1, () => { shot(ctx, t, 'enr_enroule', 's12', 's12', { z0: 1.0, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S('s12')); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
})();
