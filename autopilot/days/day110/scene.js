// Vidéo 110 — Recette 2, type A : la vanne thermostatique règle une température, pas une puissance.
// Images IA sans texte. Sources : days/day110/facts.md.
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, comment } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E('s12') + 0.6;
  function src(ctx, t, t0, s, y) { text(ctx, s, 520, y || 1250, { size: 36, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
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
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['rad_vanne', 'rad_coupe', 'rad_fenetre'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'rad_vanne', 's01', 's02', { z0: 1.0, z1: 1.18, focus: [0.4, 0.58] });
        title(ctx, t, undefined, ['TON RADIATEUR', 'NE CHAUFFE PAS', 'PLUS VITE SUR 5'], { y: 400, size: 92, lh: 106, colors: [WHITE, WHITE, HOT] });
        if (t > S('s02')) stamp(ctx, 'REGARDE DEDANS 👀', 520, 1150, t, S('s02') + 0.2, { size: 56, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s06'), () => {
        shot(ctx, t, 'rad_coupe', 's03', 's05', { z0: 1.0, z1: 1.2, focus: [0.58, 0.5] });
        if (t < S('s04')) title(ctx, t, S('s03'), ['UN MÉCANISME', 'QUI SE DILATE'], { y: 400, colors: [WHITE, GOLD] });
        else if (t < S('s05')) { title(ctx, t, S('s04'), ['PIÈCE CHAUDE', '→ IL FERME'], { y: 400, colors: [HOT, WHITE] }); }
        else { title(ctx, t, S('s05'), ['PIÈCE FROIDE', "→ L'EAU PASSE"], { y: 400, colors: [COLD, WHITE] }); }
      });
      block(ctx, t, S('s06'), S('s08'), () => {
        shot(ctx, t, 'rad_vanne', 's06', 's07', { z0: 1.1, z1: 1.3, focus: [0.5, 0.55] });
        if (t < S('s07')) { title(ctx, t, S('s06'), ['PAS UNE PUISSANCE :', 'UNE TEMPÉRATURE'], { y: 400, size: 84, lh: 100, colors: [WHITE, GOLD] }); }
        else {
          title(ctx, t, S('s07'), ['3 ≈ 20 °C'], { y: 380, size: 120, colors: [GREEN] });
          title(ctx, t, f('s07', 0.5), ['4 ≈ 22 °C'], { y: 520, size: 120, colors: [GOLD] });
          src(ctx, t, f('s07', 0.4), 'VALEURS INDICATIVES · SERVICES', 1110); src(ctx, t, f('s07', 0.4), "CANTONAUX DE L'ÉNERGIE", 1160);
        }
      });
      block(ctx, t, S('s08'), S('s10'), () => {
        shot(ctx, t, 'rad_vanne', 's08', 's09', { z0: 1.3, z1: 1.1, focus: [0.5, 0.55] });
        if (t < S('s09')) { title(ctx, t, S('s08'), ['PIÈCE FROIDE, SUR 3 :', 'DÉJÀ À FOND'], { y: 400, size: 84, lh: 104, colors: [COLD, HOT] }); }
        else {
          title(ctx, t, S('s09'), ['SUR 5 :', 'PAS PLUS VITE'], { y: 400, colors: [HOT, WHITE] });
          stamp(ctx, 'IL COUPE PLUS TARD', 520, 1080, t, f('s09', 0.4), { size: 52, color: HOT });
          stamp(ctx, '… ET PLUS CHAUD', 520, 1200, t, f('s09', 0.7), { size: 50, color: RED, rot: 0.04 });
        }
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        shot(ctx, t, 'rad_fenetre', 's10', 's10', { z0: 1.0, z1: 1.14, focus: [0.5, 0.62] });
        title(ctx, t, S('s10'), ['FENÊTRE OUVERTE ?', 'FERME LA VANNE'], { y: 400, colors: [COLD, GOLD] });
        stamp(ctx, 'SINON : À FOND POUR RIEN', 520, 1150, t, f('s10', 0.5), { size: 44, color: HOT });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        shot(ctx, t, 'rad_vanne', 's11', 's11', { z0: 1.18, z1: 1.0, focus: [0.5, 0.55] });
        title(ctx, t, S('s11'), ['SUR 5 ?', 'REMETS SUR 3'], { y: 400, size: 110, lh: 124, colors: [HOT, GREEN] });
      });
      block(ctx, t, S('s12'), END + 1, () => { shot(ctx, t, 'rad_vanne', 's12', 's12', { z0: 1.0, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S('s12')); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
})();
