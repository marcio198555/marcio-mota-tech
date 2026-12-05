// Vidéo 116 — Recette 2, type A : les deux « gardiens » du disjoncteur (Legrand : thermique 2 min à plusieurs min, magnétique < 0,02 s).
// Images IA sans texte ; le bilame et l'électroaimant sont dessinés par le moteur.
(function () {
  const LAST = 's11';
  const { C, F, clamp, lerp, ease, prog, S, E, text, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, clock } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff', COPPER = '#e08a4a', STEEL = '#aab4c3';
  const END = E(LAST) + 0.6;
  function src(ctx, t, t0, s, y, sz) { if (t > t0) { ctx.save(); ctx.globalAlpha *= clamp((t - t0) * 3) * 0.8; ctx.font = `700 ${sz || 48}px monospace`; const w = Math.min(980, s.length * (sz || 48) * 0.62 + 60); roundRect(ctx, 520 - w / 2, (y || 1250) - (sz || 48) * 0.85, w, (sz || 48) * 1.7, 18); ctx.fillStyle = 'rgba(3,4,8,0.85)'; ctx.fill(); ctx.restore(); } text(ctx, s, 520, y || 1250, { size: sz || 48, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
  function veil(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, 'rgba(3,4,8,0.72)'); g.addColorStop(0.28, 'rgba(3,4,8,0.0)'); g.addColorStop(0.62, 'rgba(3,4,8,0.0)'); g.addColorStop(0.8, 'rgba(3,4,8,0.62)'); g.addColorStop(1, 'rgba(3,4,8,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
  }
  function shot(ctx, t, name, id0, id1, o = {}) {
    CHR.backdrop(ctx, t - S(id0), name, { dur: Math.max(1, E(id1) - S(id0)), z0: o.z0 ?? 1.04, z1: o.z1 ?? 1.16, focus: o.focus || [0.5, 0.55], dim: o.dim, blur: o.blur });
    veil(ctx);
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
  function badge(ctx, n, x, y, col) {
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 38, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,6,12,0.9)'; ctx.stroke(); ctx.restore();
    text(ctx, String(n), x, y + 2, { size: 48, weight: 900, color: '#05070c' });
  }
  // schéma du disjoncteur ouvert : o.heat 0..1, o.bend 0..1, o.pull 0..1 (noyau tiré), o.off (manette baissée), o.hi ('b' | 'm' | null)
  function breaker(ctx, t, o = {}) {
    const X = 520, Y0 = 640, Y1 = 1290, L = 270, R = 770;
    ctx.save();
    // boîtier
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40;
    roundRect(ctx, L, Y0, R - L, Y1 - Y0, 36); ctx.fillStyle = 'rgba(236,240,246,0.97)'; ctx.fill(); ctx.shadowBlur = 0;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(120,130,150,0.9)'; ctx.stroke();
    roundRect(ctx, L + 22, Y0 + 22, R - L - 44, Y1 - Y0 - 44, 24); ctx.fillStyle = 'rgba(214,220,230,1)'; ctx.fill();
    // manette en haut
    const ang = o.off ? 2.45 : -0.5;
    ctx.save(); ctx.translate(X, Y0 + 8); ctx.rotate(ang); roundRect(ctx, -26, -120, 52, 130, 16); ctx.fillStyle = '#3d6fd8'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1c2f5c'; ctx.stroke(); ctx.restore();
    // barre de déclenchement
    const by = 740;
    ctx.strokeStyle = '#5b6474'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(340, by); ctx.lineTo(710, by); ctx.stroke();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(X, by); ctx.lineTo(X, Y0 + 10); ctx.stroke();
    // fils
    ctx.strokeStyle = '#c0703a'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(380, 1235); ctx.lineTo(380, 1262); ctx.lineTo(520, 1262); ctx.lineTo(660, 1262); ctx.lineTo(660, 1130); ctx.stroke();
    // bilame (2 couches) : pied en bas, pointe en haut qui se courbe vers la droite
    const bx = 380, yb = 1235, yt = 790 - (o.bend || 0) * 38, dx = (o.bend || 0) * 80;
    if (o.heat > 0.01) {
      const g = ctx.createRadialGradient(bx + dx * 0.5, 1010, 10, bx + dx * 0.5, 1010, 230);
      g.addColorStop(0, `rgba(255,110,40,${0.55 * o.heat})`); g.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g; ctx.fillRect(bx - 240, 760, 480, 500);
    }
    [[COPPER, -8], [STEEL, 8]].forEach(([col, off]) => {
      ctx.strokeStyle = o.heat > 0.5 && col === COPPER ? '#ff7a3a' : col; ctx.lineWidth = 16; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(bx + off, yb); ctx.quadraticCurveTo(bx + off, (yb + yt) / 2, bx + off + dx, yt); ctx.stroke();
    });
    // électroaimant : bobine de cuivre + noyau
    const cx = 660, cy0 = 900, cy1 = 1120, py = -(o.pull || 0) * 95;
    roundRect(ctx, cx - 22, 820 + py, 44, 190, 10); ctx.fillStyle = '#7d8796'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#3b4250'; ctx.stroke();
    for (let y = cy0; y <= cy1; y += 18) { ctx.beginPath(); ctx.ellipse(cx, y, 58, 12, 0, 0, Math.PI * 2); ctx.strokeStyle = o.hi === 'm' && (o.pull || 0) > 0 ? '#ffb15a' : COPPER; ctx.lineWidth = 9; ctx.stroke(); }
    // repères
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    if (o.hi === 'b') { ctx.strokeStyle = `rgba(230,198,106,${0.5 + 0.5 * pulse})`; ctx.lineWidth = 8; roundRect(ctx, bx - 70, 760, 140 + dx, 500, 30); ctx.stroke(); }
    if (o.hi === 'm') { ctx.strokeStyle = `rgba(111,211,255,${0.5 + 0.5 * pulse})`; ctx.lineWidth = 8; roundRect(ctx, cx - 95, 790, 190, 360, 30); ctx.stroke(); }
    ctx.restore();
    if (o.badges) { badge(ctx, 1, bx, 1290, GOLD); badge(ctx, 2, cx, 1290, COLD); }
  }
  function bg(ctx, t, id0) { CHR.backdrop(ctx, t - S(id0), 'dj_tableau', { dur: 30, z0: 1.12, z1: 1.12, focus: [0.5, 0.45], blur: 6, dim: 0.62 }); veil(ctx); }
  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['dj_tableau', 'dj_cuisine'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      block(ctx, t, 0, S('s03'), () => {
        shot(ctx, t, 'dj_tableau', 's01', 's02', { z0: 1.04, z1: 1.2, focus: [0.5, 0.15] });
        title(ctx, t, undefined, ['TON DISJONCTEUR', 'NE COUPE PAS', 'TOUJOURS', 'TOUT DE SUITE'], { y: 352, size: 88, lh: 102, colors: [WHITE, WHITE, HOT, HOT] });
        if (t > S('s02')) stamp(ctx, 'REGARDE DEDANS 👀', 520, 1150, t, S('s02') + 0.2, { size: 56, color: GOLD });
      });
      block(ctx, t, S('s03'), S('s05'), () => {
        bg(ctx, t, 's03');
        const inS4 = t >= S('s04');
        breaker(ctx, t, { hi: inS4 ? 'b' : null, badges: true });
        if (!inS4) { title(ctx, t, S('s03'), ['DEDANS :'], { y: 380, colors: [WHITE] }); title(ctx, t, f('s03', 0.77), ['2 GARDIENS'], { y: 488, colors: [GOLD] }); }
        else { title(ctx, t, f('s04', 0.30), ['① LE BILAME'], { y: 380, colors: [GOLD] }); title(ctx, t, f('s04', 0.87), ['= 2 MÉTAUX'], { y: 488, colors: [WHITE] }); }
      });
      block(ctx, t, S('s05'), S('s07'), () => {
        const kitchen = t < f('s05', 0.3);
        if (kitchen) {
          shot(ctx, t, 'dj_cuisine', 's05', 's05', { z0: 1.04, z1: 1.12, focus: [0.5, 0.55] });
          title(ctx, t, S('s05'), ["TROP D'APPAREILS", 'EN MÊME TEMPS ?'], { y: 380, size: 90, colors: [WHITE, HOT] });
        } else {
          bg(ctx, t, 's05');
          const u = prog(t, f('s05', 0.3), E('s05') - f('s05', 0.3));
          const tripAt = f('s05', 0.86);
          const heat = t < S('s06') ? clamp(u * 1.4) : 1, bend = t < S('s06') ? ease.inOut(clamp(u * 1.15)) : 1;
          const off = t >= tripAt;
          breaker(ctx, t, { heat, bend, off, hi: 'b', badges: true });
          if (t < S('s06')) {
            if (off) title(ctx, t, tripAt, ['…ET ÇA COUPE !'], { y: 380, size: 92, colors: [RED] });
            else { title(ctx, t, f('s05', 0.49), ['ÇA CHAUFFE,'], { y: 380, size: 92, colors: [HOT] }); title(ctx, t, f('s05', 0.62), ['ÇA SE PLIE…'], { y: 484, size: 92, colors: [HOT] }); }
          } else {
            title(ctx, t, S('s06'), ['MAIS LENTEMENT :'], { y: 380, size: 86, colors: [WHITE] });
            if (t < f('s06', 0.74)) title(ctx, t, f('s06', 0.34), ['2 MIN…'], { y: 488, size: 86, colors: [GOLD] }); else title(ctx, t, undefined, ['2 MIN… OU PLUS'], { y: 488, size: 86, colors: [GOLD] });
            src(ctx, t, f('s06', 0.35), 'SOURCE : UN FABRICANT', 1560, 44);
          }
        }
      });
      block(ctx, t, S('s07'), S('s09'), () => {
        bg(ctx, t, 's07');
        if (t < S('s08')) {
          breaker(ctx, t, { hi: 'm', badges: true });
          title(ctx, t, S('s07'), ['② LE GARDIEN'], { y: 380, colors: [COLD] }); title(ctx, t, f('s07', 0.34), ['MAGNÉTIQUE'], { y: 488, colors: [COLD] });
          if (t > f('s07', 0.80)) stamp(ctx, 'COURT-CIRCUIT ⚡', 520, 1560, t, f('s07', 0.80), { size: 50, color: GOLD });
        } else {
          const t0 = f('s08', 0.25); const pull = clamp((t - t0) / 0.05); const off = t >= t0 + 0.05;
          breaker(ctx, t, { hi: 'm', pull, off, badges: true });
          title(ctx, t, f('s08', 0.18), ['COUPÉ EN'], { y: 380, size: 100, colors: [WHITE] }); title(ctx, t, f('s08', 0.42), ['< 0,02 s'], { y: 488, size: 100, colors: [COLD] });
        }
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        const dark = t < f('s09', 0.12);
        if (dark) { shot(ctx, t, 'dj_tableau', 's09', 's09', { z0: 1.1, z1: 1.18, focus: [0.5, 0.45], dim: 0.45 }); title(ctx, t, S('s09'), ['IL A SAUTÉ ?'], { y: 400, colors: [GOLD] }); }
        else {
          shot(ctx, t, 'dj_tableau', 's09', 's09', { z0: 1.18, z1: 1.32, focus: [0.5, 0.45] });
          if (t < f('s09', 0.60)) {
            title(ctx, t, f('s09', 0.12), ['1. DÉBRANCHE', 'LES DERNIERS', 'APPAREILS'], { y: 360, size: 84, lh: 100, colors: [WHITE, WHITE, WHITE] });
            if (t > f('s09', 0.49)) stamp(ctx, '2. RÉARME ✓', 520, 1150 - 30, t, f('s09', 0.49), { size: 60, color: GREEN });
          } else {
            title(ctx, t, f('s09', 0.60), ['ÇA RESSAUTE ?'], { y: 360, size: 88, colors: [WHITE] });
            title(ctx, t, f('s09', 0.80), ['UN DÉFAUT', 'À TROUVER'], { y: 464, size: 88, lh: 104, colors: [RED, RED] });
          }
        }
      });
      block(ctx, t, S('s10'), S(LAST), () => {
        shot(ctx, t, 'dj_tableau', 's10', 's10', { z0: 1.2, z1: 1.04, focus: [0.5, 0.45] });
        title(ctx, t, S('s10'), ['ET CHEZ TOI :'], { y: 380, size: 92, colors: [WHITE] }); title(ctx, t, f('s10', 0.46), ['QUEL GARDIEN', 'A SAUTÉ ?'], { y: 486, size: 92, lh: 106, colors: [GOLD, GOLD] });
      });
      block(ctx, t, S(LAST), END + 1, () => { shot(ctx, t, 'dj_tableau', LAST, LAST, { z0: 1.04, z1: 1.04, focus: [0.5, 0.15] }); ctx.fillStyle = 'rgba(3,4,8,0.45)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S(LAST)); });
      brand(ctx, t);
      captions(ctx, t, { y: 1420, size: 62, maxWidth: 740, x: 520 });
    }
  };
})();
