// Vidéo 108 — Recette 2, type A « Ce qui se passe dedans » : ton frigo ne fabrique pas de froid, il chasse la chaleur.
// Images : Z-Image-Turbo (Hugging Face Spaces), sans texte. Sources : days/day108/facts.md (Beko, AEG).
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, comment } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff';
  const END = E('s12') + 0.6;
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
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['frigo_ouvert', 'frigo_coupe', 'frigo_grille', 'frigo_colle', 'frigo_espace'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      // image 0 : le frigo ouvert + la phrase choc déjà lisible
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'frigo_ouvert', 's01', 's02', { z0: 1.0, z1: 1.18, focus: [0.45, 0.5] });
        title(ctx, t, undefined, ['TON FRIGO', 'NE FABRIQUE', 'PAS DE FROID'], { y: 420, colors: [WHITE, WHITE, COLD] });
        if (t > S('s02')) stamp(ctx, 'IL CHASSE LA CHALEUR 🔥', 520, 1150, t, S('s02') + 0.6, { size: 54, color: HOT });
      });
      block(ctx, t, S('s03'), S('s05'), () => {
        shot(ctx, t, 'frigo_coupe', 's03', 's04', { z0: 1.0, z1: 1.2, focus: [0.62, 0.5] });
        title(ctx, t, S('s03'), ['REGARDE', 'DEDANS 👀'], { y: 420 });
        if (t > S('s04')) {
          stamp(ctx, 'LA CHALEUR DE TES ALIMENTS', 520, 1150, t, S('s04') + 0.3, { size: 46, color: HOT });
          pop(ctx, t, f('s04', 0.4), 300, 900, () => { text(ctx, '→', 0, 0, { size: 200, weight: 900, color: HOT, stroke: 'rgba(5,6,12,0.9)', strokeWidth: 14 }); });
        }
      });
      block(ctx, t, S('s05'), S('s08'), () => {
        shot(ctx, t, 'frigo_grille', 's05', 's07', { z0: 1.0, z1: 1.22, focus: [0.5, 0.35] });
        if (t < S('s06')) title(ctx, t, S('s05'), ['REJETÉE', 'PAR L\'ARRIÈRE'], { y: 420, colors: [HOT, WHITE] });
        else if (t < S('s07')) title(ctx, t, S('s06'), ['DERRIÈRE,', 'ÇA CHAUFFE 🔥'], { y: 420, colors: [WHITE, HOT] });
        else { title(ctx, t, S('s07'), ["L'AIR CHAUD", 'MONTE'], { y: 420, colors: [WHITE, HOT] }); arrowUp(ctx, 520, 900, t, HOT); }
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        shot(ctx, t, 'frigo_colle', 's08', 's08', { z0: 1.0, z1: 1.12, focus: [0.5, 0.45] });
        title(ctx, t, S('s08'), ['COLLÉ AU MUR ?'], { y: 420, colors: [HOT] });
        stamp(ctx, 'LE MOTEUR FORCE', 520, 1080, t, f('s08', 0.4), { size: 56, color: RED });
        stamp(ctx, '+ DE CONSOMMATION', 520, 1200, t, f('s08', 0.7), { size: 50, color: HOT, rot: 0.04 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        shot(ctx, t, 'frigo_espace', 's09', 's09', { z0: 1.0, z1: 1.12, focus: [0.5, 0.5] });
        title(ctx, t, S('s09'), ['AU MOINS', '5 CM'], { y: 420, size: 110, lh: 124, colors: [WHITE, GREEN] });
        stamp(ctx, 'DERRIÈRE ET SUR LES CÔTÉS', 520, 1130, t, f('s09', 0.45), { size: 46, color: GREEN });
        text(ctx, 'CONSEIL DU FABRICANT BEKO', 520, 1235, { size: 38, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - f('s09', 0.5)) * 3) });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        shot(ctx, t, 'frigo_colle', 's10', 's10', { z0: 1.12, z1: 1.2, focus: [0.5, 0.45] });
        comment(ctx, t, S('s10'), ['Ton frigo,', 'collé au mur ?', '🧊'], { color: GOLD, size: 66, y: 760 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        shot(ctx, t, 'frigo_ouvert', 's11', 's11', { z0: 1.18, z1: 1.0, focus: [0.45, 0.5] });
        title(ctx, t, S('s11'), ['IL POUSSE', 'LA CHALEUR', 'DEHORS'], { y: 420, colors: [WHITE, HOT, WHITE] });
      });
      block(ctx, t, S('s12'), END + 1, () => { shot(ctx, t, 'frigo_ouvert', 's12', 's12', { z0: 1.0, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S('s12')); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
})();
