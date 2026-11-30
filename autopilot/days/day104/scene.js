// Vidéo 104 — Suisse contre France : étagère KALLAX 8 cases (77x147) puis 16 cases (147x147) (Reel d'essai Instagram). Prix relevés le 30.11.2026 ; calculs : days/day104/facts.md.
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, background, text, chip, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, big, line, tag, flagCH, flagFR, comment, head } = KIT;
  const FR = '#5aa9ff', CH = '#ff5a5f';
  const END = E('s15') + 0.6;
  function split(ctx) {
    ctx.save(); ctx.globalAlpha *= 0.16; ctx.fillStyle = CH; ctx.fillRect(0, 440, 500, 760); ctx.fillStyle = FR; ctx.fillRect(500, 440, 580, 760); ctx.restore();
    ctx.save(); ctx.setLineDash([16, 16]); ctx.strokeStyle = 'rgba(230,198,106,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(500, 450); ctx.lineTo(500, 1190); ctx.stroke(); ctx.restore();
    flagCH(ctx, 275, 520, 90); flagFR(ctx, 725, 520, 76);
    chip(ctx, 'TOI', 275, 615, { color: WHITE, size: 38 }); chip(ctx, 'TON COLLÈGUE', 725, 615, { color: WHITE, size: 36 });
  }
  // étagère à cases carrées, blanche, générique (sans logo) ; cols × rows cases ; objets colorés qui apparaissent case par case
  const ITEMS = ['#e05a4f', '#4f8fe0', '#e6c66a', '#58d68d', '#b06cff', '#ff8a3d', '#4fd8ff'];
  function cube(ctx, x, y, cols, rows, cell, t, o = {}) {
    const w = cols * cell, h = rows * cell, b = cell * 0.09;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, h / 2 + 10, w * 0.6, 14, 0, 0, 7); ctx.fill();
    roundRect(ctx, -w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b, 6); ctx.fillStyle = '#f3f4f7'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#aab1bd'; ctx.stroke();
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const cx = -w / 2 + i * cell, cy = -h / 2 + j * cell;
      ctx.fillStyle = '#d5d9e0'; ctx.fillRect(cx + b / 2, cy + b / 2, cell - b, cell - b);
      const n = i + j * cols, k = o.fill === false ? 0 : clamp((t - (o.t0 || 0)) * 2.5 - n * 0.12, 0, 1);
      if (k > 0) {
        const s = (cell - b) * 0.62 * ease.back(k);
        if (n % 3 === 0) { ctx.fillStyle = ITEMS[n % ITEMS.length]; roundRect(ctx, cx + cell / 2 - s / 2, cy + cell - b / 2 - s, s, s, 8); ctx.fill(); }
        else if (n % 3 === 1) { for (let q = 0; q < 4; q++) { ctx.fillStyle = ITEMS[(n + q) % ITEMS.length]; ctx.fillRect(cx + b + q * (cell - 2 * b) / 5, cy + cell - b / 2 - s, (cell - 2 * b) / 6, s); } }
      }
    }
    ctx.restore();
  }
  function price(ctx, s, x, y, t, t0, col, o = {}) {
    pop(ctx, t, t0, x, y, () => { ctx.rotate(o.rot ?? -0.03); panel(ctx, -(o.w || 215), -82, (o.w || 215) * 2, 164, { r: 22, border: col, lw: 7, bg: '#0a1322' }); text(ctx, s, 0, 4, { size: o.size || 80, family: F.mono, weight: 700, color: col, maxWidth: (o.w || 215) * 2 - 30 }); });
  }
  // fin propre à Instagram : pas d'@, pas de « ce soir », pas de carte TikTok
  function igEnd(ctx, t, t0) {
    const k = ease.back(prog(t, t0 + 0.25, 0.35));
    ctx.save(); ctx.globalAlpha *= clamp(k * 2); ctx.translate(500, 800); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
    panel(ctx, -420, -190, 840, 380, { r: 40, border: GOLD, lw: 4, bg: 'rgba(201,168,76,0.12)' });
    text(ctx, 'CHAQUE JOUR', 0, -110, { size: 44, family: F.mono, weight: 700, color: GOLD, letter: 6 });
    text(ctx, 'un chiffre vérifié', 0, -10, { size: 72, weight: 900, color: WHITE, maxWidth: 780 });
    text(ctx, 'sur les objets', 0, 75, { size: 60, weight: 800, color: WHITE, maxWidth: 780 });
    text(ctx, 'de ta maison', 0, 145, { size: 60, weight: 800, color: WHITE, maxWidth: 780 });
    ctx.restore();
    const p = 1 + 0.05 * Math.sin((t - t0) * 7);
    pop(ctx, t, t0 + 0.5, 500, 1110, () => { ctx.scale(p, p); roundRect(ctx, -230, -58, 460, 116, 58); ctx.fillStyle = RED; ctx.fill(); text(ctx, 'ABONNE-TOI', 0, 2, { size: 56, weight: 900, color: WHITE }); });
  }
  window.SCENE = {
    duration: END,
    load: () => CHR.load(['thinking_face', 'package', 'check_mark_button', 'exploding_head', 'magnifying_glass_tilted_left']),
    draw(ctx, t) {
      background(ctx, t);
      // image 0 : deux étagères 16 cases qui se remplissent, deux prix cachés « ? » qui battent
      block(ctx, t, 0, S('s03'), () => {
        big(ctx, 'KALLAX · 16 CASES', 500, 345, t, undefined, { size: 76, family: F.display, color: WHITE });
        split(ctx); cube(ctx, 275, 840, 4, 4, 82, t); cube(ctx, 725, 840, 4, 4, 82, t + 0.3);
        const b = 1 + 0.06 * Math.sin(t * 5);
        ctx.save(); ctx.translate(275, 1090); ctx.scale(b, b); text(ctx, '? CHF', 0, 0, { size: 96, family: F.mono, weight: 900, color: CH, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        ctx.save(); ctx.translate(725, 1090); ctx.scale(2 - b, 2 - b); text(ctx, '? €', 0, 0, { size: 96, family: F.mono, weight: 900, color: FR, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        head(ctx, 'QUI PAIE LE MOINS ?', 1195, t, -1, { size: 52 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        tag(ctx, 'À LA FIN', 500, 430, t, S('s03'), { size: 46, color: GOLD });
        big(ctx, "L'ÉCART EN FRANCS", 500, 640, t, f('s03', 0.1), { size: 90, family: F.display, color: GOLD });
        pop(ctx, t, f('s03', 0.45), 500, 880, () => { ctx.rotate(Math.PI * clamp((t - f('s03', 0.5)) * 2)); text(ctx, '⇄', 0, 0, { size: 220, weight: 900, color: WHITE }); });
        CHR.emo(ctx, 'thinking_face', 780, 880, 150, t, f('s03', 0.5));
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        tag(ctx, '8 CASES · 77 × 147 CM', 500, 420, t, S('s04'), { size: 44, color: GOLD });
        cube(ctx, 500, 760, 2, 4, 120, t, { t0: S('s04') });
        tag(ctx, 'ARTICLE 802.758.87', 500, 1095, t, f('s04', 0.5), { size: 40 }); tag(ctx, 'SUISSE = FRANCE', 500, 1165, t, f('s04', 0.55), { size: 40, color: GOLD });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        split(ctx); cube(ctx, 275, 830, 2, 4, 70, t); cube(ctx, 725, 830, 2, 4, 70, t + 0.3);
        price(ctx, '59.95 CHF', 275, 1080, t, S('s05') + 0.2, CH, { w: 200, size: 66 });
        price(ctx, '59,99 €', 725, 1080, t, f('s05', 0.5), FR, { w: 200, size: 72 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        tag(ctx, 'BNS 27.11.2026 : 1 € = 0,9159 CHF', 500, 400, t, S('s06'), { size: 36, color: GOLD });
        line(ctx, '59,99 × 0,9159', 500, 580, t, S('s06') + 0.2, { size: 72, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '54.94 CHF', 500, 790, t, f('s06', 0.5), { size: 150, color: FR });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        split(ctx);
        price(ctx, '59.95', 275, 860, t, S('s07') - 1, CH, { w: 195, size: 90 }); price(ctx, '54.94', 725, 860, t, S('s07') - 1, FR, { w: 195, size: 90 });
        stamp(ctx, '− 5.01 CHF', 725, 1075, t, f('s07', 0.2), { size: 72, color: GREEN });
        CHR.emo(ctx, 'thinking_face', 275, 1075, 130, t, f('s07', 0.6));
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        tag(ctx, '16 CASES · 147 × 147 CM', 500, 420, t, S('s08'), { size: 44, color: GOLD });
        flagCH(ctx, 230, 560, 80);
        cube(ctx, 500, 760, 4, 4, 92, t, { t0: S('s08') });
        price(ctx, '99.95 CHF', 500, 1120, t, f('s08', 0.5), CH, { w: 250, size: 84 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        tag(ctx, 'ARTICLE 302.758.61 · CH = FR', 500, 420, t, S('s09'), { size: 38, color: GOLD });
        flagFR(ctx, 230, 560, 66);
        cube(ctx, 500, 760, 4, 4, 92, t, { t0: S('s09') - 1 });
        price(ctx, '119 €', 500, 1120, t, S('s09') + 0.2, FR, { w: 230, size: 96 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        tag(ctx, 'OFDF · FRANCHISE-VALEUR', 500, 400, t, S('s10'), { size: 40, color: GOLD });
        CHR.emo(ctx, 'package', 500, 590, 200, t, S('s10') + 0.1);
        line(ctx, '119 € / 1,2 × 0,9159 = 90.83', 500, 790, t, f('s10', 0.3), { size: 50, family: F.mono, weight: 700, color: WHITE, dx: 0 });
        stamp(ctx, '< 150 CHF', 500, 920, t, f('s10', 0.5), { size: 70, color: GREEN });
        line(ctx, 'PAS DE TAXE SUISSE', 500, 1050, t, f('s10', 0.7), { size: 56, weight: 900, color: GREEN, dx: 0 }); tag(ctx, 'SEUL ACHAT DU JOUR', 500, 1130, t, f('s10', 0.75), { size: 36 });
      });
      block(ctx, t, S('s11'), S('s12'), () => { comment(ctx, t, S('s11'), ['Tes meubles,', 'tu les achètes où ?', '🇨🇭 ou 🇫🇷'], { color: GOLD, size: 62 }); });
      block(ctx, t, S('s12'), S('s13'), () => {
        tag(ctx, 'BNS 27.11.2026 : 1 € = 0,9159 CHF', 500, 400, t, S('s12'), { size: 36, color: GOLD });
        line(ctx, '119 × 0,9159', 500, 580, t, S('s12') + 0.2, { size: 72, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '108.99 CHF', 500, 790, t, f('s12', 0.45), { size: 140, color: FR });
      });
      block(ctx, t, S('s13'), S('s14'), () => {
        split(ctx);
        price(ctx, '99.95', 275, 860, t, S('s13') - 0.6, CH, { w: 195, size: 90 }); price(ctx, '108.99', 725, 860, t, S('s13') - 0.6, FR, { w: 205, size: 86 });
        stamp(ctx, '− 9.04 CHF', 275, 1075, t, f('s13', 0.5), { size: 72, color: GREEN });
        CHR.emo(ctx, 'exploding_head', 725, 1075, 130, t, f('s13', 0.5));
      });
      block(ctx, t, S('s14'), S('s15'), () => {
        tag(ctx, 'PRIX DES SITES IKEA · 30.11.2026', 500, 420, t, S('s14'), { size: 38, color: GOLD });
        line(ctx, '8 cases : France moins chère de 5.01 CHF', 500, 600, t, S('s14') + 0.2, { size: 44, family: F.mono, weight: 700, color: FR, dx: 0 });
        line(ctx, '16 cases : Suisse moins chère de 9.04 CHF', 500, 720, t, S('s14') + 0.45, { size: 44, family: F.mono, weight: 700, color: CH, dx: 0 });
        CHR.emo(ctx, 'magnifying_glass_tilted_left', 500, 900, 170, t, f('s14', 0.5));
        tag(ctx, 'EXEMPLE DE CALCUL', 500, 1060, t, f('s14', 0.6), { size: 42 });
      });
      block(ctx, t, S('s15'), END + 1, () => igEnd(ctx, t, S('s15')));
      brand(ctx, t);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
