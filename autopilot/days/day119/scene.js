// Vidéo 119 — Recette 2 révisée (07.12), type B : vraies bougies sur le sapin, cire ou LED ? (communiqué CIPI / bpa / Suva du 25.11.2026, page CIPI « L'Avent et Noël »).
// Image 0 : fond sombre + question A ou B en très gros ; images IA seulement après s01 (aucune flamme d'incendie ; les petites flammes des bougies seulement).
(function () {
  const LAST = 's11';
  const { C, F, clamp, lerp, ease, prog, S, E, background, text, captions, brand, block, roundRect, TL } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff', WAX = '#f3ead8';
  const END = E(LAST) + 0.6;
  function Wd(id, needle, u) {
    const sg = (TL.segments || []).find(s => s.id === id); const n = needle.toLowerCase();
    if (sg && sg.words) { const w = sg.words.find(w => w[2] !== '|' && w[2].toLowerCase().includes(n)); if (w) return w[0]; }
    return f(id, u ?? 0.3);
  }
  function src(ctx, t, t0, s, y, sz) { if (t > t0) { ctx.save(); ctx.globalAlpha *= clamp((t - t0) * 3) * 0.8; ctx.font = `700 ${sz || 48}px monospace`; const w = Math.min(980, s.length * (sz || 48) * 0.62 + 60); roundRect(ctx, 520 - w / 2, (y || 1250) - (sz || 48) * 0.85, w, (sz || 48) * 1.7, 18); ctx.fillStyle = 'rgba(3,4,8,0.85)'; ctx.fill(); ctx.restore(); } text(ctx, s, 520, y || 1250, { size: sz || 48, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
  function veil(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, 'rgba(3,4,8,0.74)'); g.addColorStop(0.3, 'rgba(3,4,8,0.05)'); g.addColorStop(0.62, 'rgba(3,4,8,0.0)'); g.addColorStop(0.8, 'rgba(3,4,8,0.62)'); g.addColorStop(1, 'rgba(3,4,8,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
  }
  function shot(ctx, t, name, id0, id1, o = {}) {
    CHR.backdrop(ctx, t - S(id0), name, { dur: Math.max(1, E(id1) - S(id0)), z0: Math.max(1.06, o.z0 ?? 1.06), z1: o.z1 ?? 1.16, focus: o.focus || [0.5, 0.6], dim: o.dim, blur: o.blur });
    veil(ctx);
  }
  function title(ctx, t, times, lines, o = {}) {
    lines.forEach((ln, i) => {
      const t0 = Array.isArray(times) ? times[i] : times;
      const k = t0 === undefined ? 1 : ease.back(prog(t, t0, 0.28)); if (k <= 0.001) return;
      ctx.save(); ctx.translate(520, (o.y || 360) + 40 + i * (o.lh || 108)); ctx.scale(k, k);
      text(ctx, ln, 0, 0, { size: o.size || 92, weight: 900, family: F.display, color: (o.colors && o.colors[i]) || WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 18, maxWidth: 780 });
      ctx.restore();
    });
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
  function card(ctx, t, t0, label, y, ok) {
    pop(ctx, t, t0, 520, y, () => {
      panel(ctx, -390, -70, 780, 140, { r: 30, border: ok ? GREEN : RED, lw: 5, bg: 'rgba(8,12,22,0.9)' });
      text(ctx, ok ? '✓' : '✗', -320, 4, { size: 72, weight: 900, color: ok ? GREEN : RED });
      text(ctx, label, 40, 2, { size: 50, weight: 900, color: WHITE, maxWidth: 620 });
    });
  }
  // bougie de cire (flamme dessinée, petite et calme)
  function candle(ctx, t, x, y, s, lit = true) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -34, -150, 68, 150, 12); const g = ctx.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, '#d9cfbb'); g.addColorStop(0.4, WAX); g.addColorStop(1, '#cfc4ae'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -170); ctx.stroke();
    if (lit) { const fl = 1 + 0.08 * Math.sin(t * 13); ctx.save(); ctx.translate(0, -172); ctx.scale(1, fl); ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(0, -58); ctx.quadraticCurveTo(26, -14, 0, 0); ctx.quadraticCurveTo(-26, -14, 0, -58); ctx.fillStyle = '#ffd36b'; ctx.fill(); ctx.restore(); }
    ctx.restore();
  }
  // ampoule LED (petite goutte lumineuse)
  function led(ctx, t, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-120, 40); ctx.quadraticCurveTo(0, 90, 120, 40); ctx.stroke();
    for (let i = -1; i <= 1; i++) { const a = 0.75 + 0.25 * Math.sin(t * 4 + i * 2); ctx.save(); ctx.translate(i * 100, 50 + (i === 0 ? 22 : 0)); ctx.shadowColor = '#fff2b0'; ctx.shadowBlur = 40 * a; ctx.beginPath(); ctx.ellipse(0, 30, 26, 38, 0, 0, 7); ctx.fillStyle = `rgba(255,244,190,${a})`; ctx.fill(); ctx.shadowBlur = 0; roundRect(ctx, -14, -8, 28, 22, 6); ctx.fillStyle = '#2f6b3a'; ctx.fill(); ctx.restore(); }
    ctx.restore();
  }
  function versus(ctx, t, verdict) {
    // gauche : cire ; droite : LED
    panel(ctx, 90, 800, 410, 470, { r: 34, border: verdict ? RED : GOLD, lw: 5, bg: 'rgba(8,12,22,0.8)' });
    panel(ctx, 540, 800, 410, 470, { r: 34, border: verdict ? GREEN : COLD, lw: 5, bg: 'rgba(8,12,22,0.8)' });
    candle(ctx, t, 295, 1130, 1.1, true); led(ctx, t, 745, 1000, 1.25);
    text(ctx, 'CIRE', 295, 1210, { size: 64, weight: 900, color: verdict ? RED : GOLD });
    text(ctx, 'LED', 745, 1210, { size: 64, weight: 900, color: verdict ? GREEN : COLD });
  }
  function bars(ctx, t, t0, t1) {
    const k0 = ease.out(prog(t, t0, 0.5)), k1 = ease.out(prog(t, t1, 0.9));
    const base = 1250, h1 = 90, h6 = 540;
    roundRect(ctx, 250, base - h1 * k0, 200, h1 * k0, 14); ctx.fillStyle = 'rgba(200,210,225,0.85)'; ctx.fill();
    roundRect(ctx, 610, base - h6 * k1, 200, h6 * k1, 14); ctx.fillStyle = HOT; ctx.fill();
    if (k0 > 0.1) text(ctx, 'NOVEMBRE', 350, base + 50, { size: 40, weight: 900, color: WHITE, alpha: k0 });
    if (k1 > 0.1) text(ctx, 'AVENT', 710, base + 50, { size: 40, weight: 900, color: HOT, alpha: k1 });
  }
  // schéma : la bougie doit encore dépasser de la largeur de deux doigts
  function twoFingers(ctx, t, t0) {
    pop(ctx, t, t0, 520, 1000, () => {
      panel(ctx, -330, -250, 660, 440, { r: 34, border: GOLD, lw: 5, bg: 'rgba(8,12,22,0.88)' });
      ctx.strokeStyle = '#3f8a4a'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-260, 80); ctx.lineTo(260, 80); ctx.stroke();
      for (let i = -5; i <= 5; i++) { ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(i * 48, 80); ctx.lineTo(i * 48 - 24, 40); ctx.stroke(); }
      candle(ctx, t, 0, 70, 0.75, true);
      // accolade « 2 doigts » au-dessus de la branche
      ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(70, 40); ctx.lineTo(90, 40); ctx.lineTo(90, -40); ctx.lineTo(70, -40); ctx.stroke();
      text(ctx, '2 DOIGTS', 220, -18, { size: 44, weight: 900, color: GOLD });
      text(ctx, 'AU MINIMUM', 220, 28, { size: 38, weight: 800, color: WHITE });
    });
  }

  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['sa_bougies', 'sa_led', 'sa_couronne', 'sa_bougie_branche'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      // image 0 : fond sombre, la question entière, cire contre LED
      block(ctx, t, 0, S('s02'), () => {
        background(ctx, t);
        title(ctx, t, undefined, ["QUELQU'UN CHEZ TOI MET", 'DE VRAIES BOUGIES', 'SUR LE SAPIN ?'], { y: 330, size: 80, lh: 100, colors: [WHITE, GOLD, WHITE] });
        title(ctx, t, undefined, ['CIRE OU LED ?'], { y: 650, size: 96, colors: [COLD] });
        versus(ctx, t, false);
      });
      block(ctx, t, S('s02'), S('s03'), () => {
        shot(ctx, t, 'sa_bougies', 's02', 's02', { z0: 1.04, z1: 1.14, focus: [0.4, 0.55] });
        title(ctx, t, [S('s02'), Wd('s02', 'prévention', 0.5)], ['LES SPÉCIALISTES SUISSES', 'DE LA PRÉVENTION'], { y: 360, size: 70, lh: 90, colors: [WHITE, GOLD] });
        src(ctx, t, S('s02') + 0.3, 'SOURCE : CIPI, BPA, SUVA (25.11.2026)', 1290, 38);
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        shot(ctx, t, 'sa_bougies', 's03', 's03', { z0: 1.14, z1: 1.26, focus: [0.36, 0.5], dim: 0.35 });
        title(ctx, t, [S('s03')], ["PENDANT L'AVENT :"], { y: 340, size: 80, colors: [WHITE] });
        title(ctx, t, [Wd('s03', '55', 0.5), Wd('s03', 'incendies', 0.7)], ["JUSQU'À 55", 'INCENDIES / SEMAINE'], { y: 470, size: 92, lh: 112, colors: [HOT, WHITE] });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        background(ctx, t);
        title(ctx, t, [S('s04')], ['6 FOIS PLUS', "QU'EN NOVEMBRE"], { y: 360, size: 96, lh: 112, colors: [HOT, WHITE] });
        bars(ctx, t, S('s04') + 0.1, Wd('s04', 'fois', 0.15));
        if (t > Wd('s04', 'souvent', 0.6)) stamp(ctx, 'SOUVENT : LES BOUGIES', 520, 650, t, Wd('s04', 'souvent', 0.6), { size: 52, color: GOLD });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        shot(ctx, t, 'sa_couronne', 's05', 's05', { z0: 1.04, z1: 1.14, focus: [0.5, 0.68] });
        title(ctx, t, [Wd('s05', 'moitié', 0.2), Wd('s05', 'quart', 0.5)], ['1 COURONNE SUR 2', '1 SAPIN SUR 4'], { y: 360, size: 88, lh: 108, colors: [GOLD, GOLD] });
        if (t > Wd('s05', 'encore', 0.7)) stamp(ctx, 'BOUGIES EN CIRE', 520, 640, t, Wd('s05', 'encore', 0.7), { size: 56, color: HOT });
        src(ctx, t, S('s05') + 0.3, 'ENQUÊTE BPA : 51 % DES COURONNES', 1290, 38);
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        shot(ctx, t, 'sa_bougies', 's06', 's06', { z0: 1.2, z1: 1.32, focus: [0.36, 0.55] });
        title(ctx, t, [S('s06'), Wd('s06', 'sèche', 0.6)], ['PIÈCE CHAUFFÉE :', 'LE SAPIN SÈCHE VITE'], { y: 360, size: 84, lh: 104, colors: [WHITE, HOT] });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        shot(ctx, t, 'sa_bougie_branche', 's07', 's07', { z0: 1.04, z1: 1.16, focus: [0.48, 0.62] });
        title(ctx, t, [Wd('s07', 'trop', 0.1), Wd('s07', 'branche', 0.4)], ['BOUGIE TROP USÉE,', 'BRANCHE QUI PEND…'], { y: 360, size: 84, lh: 104, colors: [WHITE, WHITE] });
        if (t > Wd('s07', 'secondes', 0.8)) stamp(ctx, 'EN QUELQUES SECONDES', 520, 640, t, Wd('s07', 'quelques', 0.8), { size: 56, color: RED });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        shot(ctx, t, 'sa_bougie_branche', 's08', 's08', { z0: 1.16, z1: 1.26, focus: [0.48, 0.62], dim: 0.4 });
        title(ctx, t, [S('s08'), Wd('s08', 'doigts', 0.6)], ['CHANGE LA BOUGIE', 'À 2 DOIGTS'], { y: 360, size: 88, lh: 108, colors: [WHITE, GOLD] });
        twoFingers(ctx, t, Wd('s08', 'deux', 0.55));
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        shot(ctx, t, 'sa_led', 's09', 's09', { z0: 1.04, z1: 1.14, focus: [0.36, 0.55], dim: 0.25 });
        title(ctx, t, [S('s09')], ['LES BONS RÉFLEXES :'], { y: 360, size: 84, colors: [WHITE] });
        card(ctx, t, Wd('s09', 'litres', 0.25), "JUSQU'À 2 L D'EAU", 620, true);
        card(ctx, t, Wd('s09', 'quitte', 0.7), 'BOUGIE ALLUMÉE SANS TOI', 800, false);
      });
      // retour à l'image 0 : même fond, même duel, le verdict
      block(ctx, t, S('s10'), S(LAST), () => {
        background(ctx, t);
        const sg10 = (TL.segments || []).find(s => s.id === 's10'); const ww = sg10 && sg10.words ? sg10.words.filter(w => w[2] !== '|') : []; const tv = ww.length ? ww[ww.length - 1][0] : f('s10', 0.85);
        title(ctx, t, undefined, ['CIRE OU LED ?'], { y: 400, size: 100, colors: [COLD] });
        versus(ctx, t, t > tv);
        if (t > tv) { pop(ctx, t, tv, 890, 850, () => text(ctx, '✓', 0, 0, { size: 110, weight: 900, color: GREEN })); pop(ctx, t, tv + 0.1, 440, 850, () => text(ctx, '✗', 0, 0, { size: 110, weight: 900, color: RED })); title(ctx, t, [tv], ['POUR LES SPÉCIALISTES :'], { y: 560, size: 56, colors: [WHITE] }); }
      });
      block(ctx, t, S(LAST), END + 1, () => { shot(ctx, t, 'sa_led', LAST, LAST, { z0: 1.04, z1: 1.04 }); ctx.fillStyle = 'rgba(3,4,8,0.5)'; ctx.fillRect(0, 0, 1080, 1920); igEnd(ctx, t, S(LAST)); });
      brand(ctx, t);
      captions(ctx, t, { y: 1420, size: 62, maxWidth: 740, x: 520 });
    }
  };
})();
