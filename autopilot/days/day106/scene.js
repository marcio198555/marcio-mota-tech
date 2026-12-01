// Vidéo 106 — Suisse contre France : couteau suisse, petit modèle (Spartan 1.3603) puis grand modèle (Huntsman 1.3713) (Reel d'essai Instagram). Prix relevés le 01.12.2026 sur les boutiques officielles ; cours BNS du 30.11.2026 ; calculs : days/day106/facts.md.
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
  // couteau de poche rouge générique (sans emblème ni marque) ; open 0..1 = lame qui sort ; layers = épaisseur (outils)
  function knife(ctx, x, y, s, open, o = {}) {
    const L = 300, H = 74, layers = o.layers || 2;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot ?? -0.12);
    // lame (pivot à droite du manche)
    ctx.save(); ctx.translate(L / 2 - 26, -8); ctx.rotate(-Math.PI * (1 - open) * 0.98);
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(250, -14); ctx.quadraticCurveTo(300, -6, 312, 14); ctx.lineTo(0, 18); ctx.closePath();
    const g = ctx.createLinearGradient(0, -18, 0, 18); g.addColorStop(0, '#f4f6fa'); g.addColorStop(1, '#9aa3b2'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#6c7586'; ctx.stroke();
    ctx.restore();
    // outils glissés dans le manche (tranches métal)
    for (let i = 0; i < layers; i++) { roundRect(ctx, -L / 2 + 8, -H / 2 + 6 + i * 7, L - 16, 6, 3); ctx.fillStyle = '#c8ced8'; ctx.fill(); }
    roundRect(ctx, -L / 2, -H / 2 + layers * 7, L, H, H / 2); ctx.fillStyle = '#d0202a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#8e1018'; ctx.stroke();
    roundRect(ctx, -L / 2 + 16, -H / 2 + layers * 7 + 8, L - 32, 14, 7); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    ctx.fillStyle = '#c8ced8'; ctx.beginPath(); ctx.arc(L / 2 - 26, layers * 7, 7, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-L / 2 + 26, layers * 7, 7, 0, 7); ctx.fill();
    ctx.restore();
  }
  function price(ctx, s, x, y, t, t0, col, o = {}) {
    pop(ctx, t, t0, x, y, () => { ctx.rotate(o.rot ?? -0.03); panel(ctx, -(o.w || 215), -82, (o.w || 215) * 2, 164, { r: 22, border: col, lw: 7, bg: '#0a1322' }); text(ctx, s, 0, 4, { size: o.size || 80, family: F.mono, weight: 700, color: col, maxWidth: (o.w || 215) * 2 - 30 }); });
  }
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
    load: () => CHR.load(['thinking_face', 'exploding_head', 'magnifying_glass_tilted_left', 'face_with_monocle']),
    draw(ctx, t) {
      background(ctx, t);
      // image 0 : deux couteaux qui s'ouvrent, deux prix cachés « ? » qui battent, la question
      block(ctx, t, 0, S('s03'), () => {
        big(ctx, 'MÊME COUTEAU SUISSE', 500, 345, t, undefined, { size: 72, family: F.display, color: WHITE });
        split(ctx);
        knife(ctx, 275, 850, 0.6, 0.35 + 0.45 * Math.sin(t * 2.2)); knife(ctx, 725, 850, 0.6, 0.35 + 0.45 * Math.sin(t * 2.2 + 1.2));
        const b = 1 + 0.06 * Math.sin(t * 5);
        ctx.save(); ctx.translate(275, 1080); ctx.scale(b, b); text(ctx, '? CHF', 0, 0, { size: 96, family: F.mono, weight: 900, color: CH, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        ctx.save(); ctx.translate(725, 1080); ctx.scale(2 - b, 2 - b); text(ctx, '? €', 0, 0, { size: 96, family: F.mono, weight: 900, color: FR, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        head(ctx, 'QUI PAIE LE MOINS ?', 1195, t, -1, { size: 52 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        tag(ctx, 'À LA FIN', 500, 430, t, S('s03'), { size: 46, color: GOLD });
        big(ctx, 'LE GRAND MODÈLE', 500, 620, t, f('s03', 0.05), { size: 92, family: F.display, color: WHITE });
        knife(ctx, 500, 850, 0.95, ease.out(prog(t, f('s03', 0.2), 0.8)), { layers: 5, rot: -0.05 });
        big(ctx, "L'ÉCART EN FRANCS", 500, 1080, t, f('s03', 0.55), { size: 84, family: F.display, color: GOLD });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        tag(ctx, 'PETIT MODÈLE · SPARTAN', 500, 420, t, S('s04'), { size: 44, color: GOLD });
        knife(ctx, 500, 740, 1.2, ease.out(prog(t, S('s04') + 0.2, 0.9)), { layers: 2 });
        tag(ctx, 'ARTICLE 1.3603 · CH = FR', 500, 1010, t, f('s04', 0.35), { size: 40 });
        tag(ctx, 'BOUTIQUES OFFICIELLES VICTORINOX', 500, 1090, t, f('s04', 0.5), { size: 36, color: GOLD });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        split(ctx); knife(ctx, 275, 830, 0.62, 1); knife(ctx, 725, 830, 0.62, 1);
        price(ctx, '25.00 CHF', 275, 1080, t, S('s05') + 0.2, CH, { w: 200, size: 66 });
        price(ctx, '27,00 €', 725, 1080, t, f('s05', 0.5), FR, { w: 200, size: 72 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        tag(ctx, 'BANQUE NATIONALE SUISSE · 30.11.2026', 500, 420, t, S('s06'), { size: 36, color: GOLD });
        flagFR(ctx, 500, 600, 110);
        big(ctx, '1 € = 0,9153 CHF', 500, 830, t, f('s06', 0.35), { size: 104, color: WHITE });
        tag(ctx, 'UN PEU PLUS DE 91 CENTIMES', 500, 1000, t, f('s06', 0.6), { size: 40 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        line(ctx, '27 × 0,9153', 500, 560, t, S('s07') + 0.1, { size: 80, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '24.71 CHF', 500, 790, t, f('s07', 0.45), { size: 150, color: FR });
        CHR.emo(ctx, 'face_with_monocle', 500, 1030, 150, t, f('s07', 0.6));
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        split(ctx);
        price(ctx, '25.00', 275, 860, t, S('s08') - 1, CH, { w: 195, size: 90 }); price(ctx, '24.71', 725, 860, t, S('s08') - 1, FR, { w: 195, size: 90 });
        stamp(ctx, '− 0.29 CHF', 725, 1075, t, f('s08', 0.2), { size: 72, color: GREEN });
        CHR.emo(ctx, 'exploding_head', 275, 1075, 130, t, f('s08', 0.55));
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        tag(ctx, 'TVA COMPRISE DANS LES DEUX PRIX', 500, 420, t, S('s09'), { size: 38, color: GOLD });
        const k1 = ease.out(prog(t, S('s09') + 0.2, 0.6)), k2 = ease.out(prog(t, f('s09', 0.55), 0.6));
        flagFR(ctx, 330, 560, 70); flagCH(ctx, 670, 560, 84);
        roundRect(ctx, 270, 1060 - 330 * k1, 120, 330 * k1, 14); ctx.fillStyle = FR; ctx.fill();
        roundRect(ctx, 610, 1060 - 134 * k2, 120, 134 * k2, 14); ctx.fillStyle = CH; ctx.fill();
        if (k1 > 0.05) text(ctx, '20 %', 330, 1060 - 330 * k1 - 50, { size: 70, family: F.mono, weight: 900, color: WHITE });
        if (k2 > 0.05) text(ctx, '8,1 %', 670, 1060 - 134 * k2 - 50, { size: 70, family: F.mono, weight: 900, color: WHITE });
        tag(ctx, 'FRANCE : SERVICE-PUBLIC.FR', 500, 1120, t, S('s09') + 0.3, { size: 36 }); tag(ctx, 'SUISSE : AFC', 500, 1180, t, f('s09', 0.6), { size: 36 });
      });
      block(ctx, t, S('s10'), S('s11'), () => { comment(ctx, t, S('s10'), ['Ton couteau suisse,', 'acheté où ?', '🇨🇭 ou 🇫🇷'], { color: GOLD, size: 62 }); });
      block(ctx, t, S('s11'), S('s12'), () => {
        tag(ctx, 'GRAND MODÈLE · HUNTSMAN · 1.3713', 500, 420, t, S('s11'), { size: 38, color: GOLD });
        split(ctx); knife(ctx, 275, 830, 0.62, 1, { layers: 5 }); knife(ctx, 725, 830, 0.62, 1, { layers: 5 });
        price(ctx, '43.00 CHF', 275, 1080, t, f('s11', 0.3), CH, { w: 200, size: 66 });
        price(ctx, '45,00 €', 725, 1080, t, f('s11', 0.65), FR, { w: 200, size: 72 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        tag(ctx, 'BNS 30.11.2026 : 1 € = 0,9153 CHF', 500, 420, t, S('s12'), { size: 36, color: GOLD });
        line(ctx, '45 × 0,9153', 500, 580, t, S('s12') + 0.2, { size: 80, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '41.19 CHF', 500, 800, t, f('s12', 0.45), { size: 150, color: FR });
      });
      block(ctx, t, S('s13'), S('s14'), () => {
        split(ctx);
        price(ctx, '43.00', 275, 860, t, S('s13') - 0.6, CH, { w: 195, size: 90 }); price(ctx, '41.19', 725, 860, t, S('s13') - 0.6, FR, { w: 195, size: 90 });
        stamp(ctx, '− 1.81 CHF', 725, 1075, t, f('s13', 0.45), { size: 72, color: GREEN });
        CHR.emo(ctx, 'exploding_head', 275, 1075, 130, t, f('s13', 0.5));
      });
      block(ctx, t, S('s14'), S('s15'), () => {
        tag(ctx, 'PRIX DES SITES VICTORINOX · 01.12.2026', 500, 420, t, S('s14'), { size: 36, color: GOLD });
        line(ctx, 'Petit : France moins chère de 0.29 CHF', 500, 600, t, S('s14') + 0.15, { size: 44, family: F.mono, weight: 700, color: FR, dx: 0 });
        line(ctx, 'Grand : France moins chère de 1.81 CHF', 500, 700, t, S('s14') + 0.35, { size: 44, family: F.mono, weight: 700, color: FR, dx: 0 });
        CHR.emo(ctx, 'magnifying_glass_tilted_left', 500, 880, 160, t, f('s14', 0.4));
        tag(ctx, 'LIVRAISON NON COMPRISE', 500, 1050, t, f('s14', 0.5), { size: 40 });
      });
      block(ctx, t, S('s15'), END + 1, () => igEnd(ctx, t, S('s15')));
      brand(ctx, t);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
