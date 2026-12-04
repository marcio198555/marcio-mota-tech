// Vidéo 114 — Recette 2, type A : le four ne chauffe pas tout le temps (notices Siemens, Bosch, Neff). Images IA sans texte.
(function () {
  const LAST = 's11';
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
  // position de la résistance de four_coupe (image 788x1400 : x 299-482, y 577) avec le même calcul que CHR.backdrop
  const CZ = 1.08, CF = [0.5, 0.45];
  function coupe(ctx, t, id0, id1) {
    const tt = t - S(id0);
    CHR.backdrop(ctx, tt, 'four_coupe', { dur: 99, z0: CZ, z1: CZ, focus: CF });
    const im = CHR.ART.four_coupe; const sc = Math.max(1080 / im.width, 1920 / im.height) * CZ;
    const ox = 1080 * CF[0] - im.width * sc * CF[0] + Math.sin(tt * 0.31) * 10, oy = 1920 * CF[1] - im.height * sc * CF[1] + Math.cos(tt * 0.23) * 7;
    return { x: ox + 391 * sc, y: oy + 577 * sc, w: 190 * sc, sc };
  }
  function element(ctx, R, on, t) {
    if (on) {
      const p = 0.85 + 0.15 * Math.sin(t * 9);
      const g = ctx.createRadialGradient(R.x, R.y, 5, R.x, R.y, R.w * 1.1);
      g.addColorStop(0, `rgba(255,140,50,${0.75 * p})`); g.addColorStop(0.45, `rgba(255,100,30,${0.3 * p})`); g.addColorStop(1, 'rgba(255,80,0,0)');
      ctx.fillStyle = g; ctx.fillRect(R.x - R.w * 1.2, R.y - R.w * 1.2, R.w * 2.4, R.w * 2.4);
    } else {
      ctx.save(); ctx.fillStyle = 'rgba(70,62,60,0.92)'; ctx.beginPath(); ctx.ellipse(R.x, R.y, R.w * 0.58, 13 * R.sc / 1.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(20,24,40,0.22)'; ctx.fillRect(0, 0, 1080, 1920); ctx.restore();
    }
  }
  // symbole générique de chauffe (3 vagues) dans un cadran
  function symbol(ctx, x, y, on, t, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    panel(ctx, -110, -110, 220, 220, { r: 36, border: on ? HOT : 'rgba(255,255,255,0.35)', lw: 6, bg: 'rgba(8,12,22,0.9)' });
    ctx.strokeStyle = on ? HOT : 'rgba(120,125,140,0.8)'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    if (on) { ctx.shadowColor = HOT; ctx.shadowBlur = 30 + 10 * Math.sin(t * 8); }
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); for (let k = 0; k <= 20; k++) { const yy = -60 + k * 6, xx = i * 50 + Math.sin(k / 20 * Math.PI * 2) * 14; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
    ctx.restore();
  }
  const cyc = (t, t0, per) => ((t - t0) % per) < per * 0.55;
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['four_ext', 'four_coupe', 'four_enfourne'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'four_ext', 's01', 's02', { z0: 1.04, z1: 1.18, focus: [0.5, 0.62] });
        title(ctx, t, undefined, ['TON FOUR', 'NE CHAUFFE PAS', 'TOUT LE TEMPS'], { y: 400, size: 96, lh: 110, colors: [WHITE, WHITE, HOT] });
        if (t > S('s02')) stamp(ctx, 'REGARDE DEDANS 👀', 520, 1150, t, S('s02') + 0.2, { size: 56, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s07'), () => {
        const R = coupe(ctx, t, 's03');
        let on = true;
        if (t >= S('s04') && t < S('s06')) { const u = t - S('s04'); on = u < 0.83 ? true : u < 1.88 ? false : cyc(t, S('s04') + 1.88, 1.6); }
        if (t >= S('s06')) on = t < f('s06', 0.548) ? cyc(t, S('s06'), 1.4) : t < f('s06', 0.755);
        element(ctx, R, on, t);
        const g = ctx.createLinearGradient(0, 0, 0, 1920);
        g.addColorStop(0, 'rgba(3,4,8,0.7)'); g.addColorStop(0.25, 'rgba(3,4,8,0)'); g.addColorStop(0.65, 'rgba(3,4,8,0)'); g.addColorStop(0.82, 'rgba(3,4,8,0.6)'); g.addColorStop(1, 'rgba(3,4,8,0.8)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
        if (t < S('s04')) { title(ctx, t, S('s03'), ['RÉGLAGE : 180 °C', 'ÇA CHAUFFE…'], { y: 400, size: 88, lh: 104, colors: [WHITE, HOT] }); src(ctx, t, S('s03') + 0.55, 'EXEMPLE DE RÉGLAGE', 1230, 48); }
        else if (t < S('s05')) { title(ctx, t, S('s04'), on ? ['ÇA CHAUFFE…', ''] : ['…ÇA COUPE', ''], { y: 420, size: 96, colors: [on ? HOT : COLD] }); stamp(ctx, 'ENCORE ET ENCORE 🔁', 520, 1150, t, f('s04', 0.5), { size: 54, color: GOLD }); }
        else if (t < S('s06')) { title(ctx, t, S('s05'), ['LES « COUPURES', 'DE CHAUFFE »'], { y: 400, size: 92, lh: 106, colors: [WHITE, COLD] }); src(ctx, t, f('s05', 0.3), 'NOTICES DE FABRICANTS', 1230, 50); }
        else { symbol(ctx, 520, 440, on, t, 1.1); text(ctx, t < f('s06', 0.548) ? 'LE PETIT SYMBOLE' : (on ? 'ALLUMÉ = ÇA CHAUFFE' : 'ÉTEINT = PAUSE'), 520, 640, { size: 70, weight: 900, family: F.display, color: on ? HOT : COLD, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 16, maxWidth: 840 }); }
      });
      block(ctx, t, S('s07'), S('s09'), () => {
        shot(ctx, t, 'four_enfourne', 's07', 's08', { z0: 1.04, z1: 1.2, focus: [0.5, 0.6] });
        if (t < S('s08')) { title(ctx, t, S('s07'), ["L'ASTUCE", 'DE LA NOTICE'], { y: 380, colors: [WHITE, GOLD] }); }
        else {
          title(ctx, t, S('s08'), ['PRÉCHAUFFAGE :', 'ENFOURNE AU', '1ER « ÉTEINT »'], { y: 390, size: 84, lh: 98, colors: [WHITE, WHITE, GREEN] });
          const off = t > f('s08', 0.6);
          pop(ctx, t, f('s08', 0.2), 520, 1060, () => symbol(ctx, 0, 0, !off, t, 0.9));
          if (off) stamp(ctx, '→ ENFOURNE !', 520, 1230, t, f('s08', 0.62), { size: 56, color: GREEN });
        }
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        shot(ctx, t, 'four_ext', 's09', 's09', { z0: 1.3, z1: 1.42, focus: [0.5, 0.66] });
        title(ctx, t, S('s09'), ['LA PORTE ?', 'LE MOINS', 'POSSIBLE'], { y: 400, size: 92, lh: 106, colors: [WHITE, GOLD, GOLD] });
        stamp(ctx, 'LA CHALEUR RESTE DEDANS', 520, 1150, t, f('s09', 0.5), { size: 48, color: HOT });
      });
      block(ctx, t, S('s10'), S(LAST), () => {
        shot(ctx, t, 'four_ext', 's10', 's10', { z0: 1.2, z1: 1.04, focus: [0.5, 0.62] });
        title(ctx, t, S('s10'), ['ET TOI :', 'TU ENFOURNES', 'AU BON MOMENT ?'], { y: 400, size: 90, lh: 106, colors: [WHITE, WHITE, HOT] });
      });
      block(ctx, t, S(LAST), END + 1, () => { shot(ctx, t, 'four_ext', LAST, LAST, { z0: 1.04, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S(LAST)); });
      brand(ctx, t);
      captions(ctx, t, { y: 1400, size: 62, maxWidth: 820, x: 520 });
    }
  };
})();
