// Vidéo 107 — Télé 55 ou 65 pouces : +18 % de diagonale, mais +40 % de surface (Reel d'essai Instagram). Sources et calculs : days/day107/facts.md.
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, background, text, chip, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, big, line, tag, comment, head } = KIT;
  const A = '#ff9f43', B = '#4fd8ff'; // 55 pouces (orange), 65 pouces (cyan)
  const END = E('s15') + 0.6;
  const R = Math.sqrt(337);
  // écran 16/9 générique, centre (x, y), diagonale d en pouces, k = pixels par cm ; o.diag 0..1 = diagonale tracée ; o.dims = cotes
  function screen(ctx, x, y, d, k, col, o = {}) {
    const cm = d * 2.54, w = cm * 16 / R * k, h = cm * 9 / R * k;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#1c2433'; ctx.fillRect(-w * 0.06, h / 2, w * 0.12, 18); roundRect(ctx, -w * 0.2, h / 2 + 14, w * 0.4, 10, 5); ctx.fill();
    roundRect(ctx, -w / 2, -h / 2, w, h, 10); ctx.fillStyle = '#05080f'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#34425c'; ctx.stroke();
    const on = o.on ?? 1;
    if (on > 0.01) { ctx.save(); ctx.globalAlpha *= on * (o.fill ?? 0.55); roundRect(ctx, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 6); const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, col); g.addColorStop(1, '#2b1d5c'); ctx.fillStyle = g; ctx.fill(); ctx.restore(); }
    if (o.diag) {
      const u = clamp(o.diag); ctx.save(); ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.setLineDash([18, 10]);
      ctx.beginPath(); ctx.moveTo(-w / 2 + 10, h / 2 - 10); ctx.lineTo(lerp(-w / 2 + 10, w / 2 - 10, u), lerp(h / 2 - 10, -h / 2 + 10, u)); ctx.stroke(); ctx.restore();
    }
    if (o.dims) {
      const u = clamp(o.dims); ctx.save(); ctx.globalAlpha *= u; ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 - 26); ctx.lineTo(w / 2, -h / 2 - 26); ctx.moveTo(w / 2 + 26, -h / 2); ctx.lineTo(w / 2 + 26, h / 2); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    return { w, h };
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
    load: () => CHR.load(['thinking_face', 'exploding_head', 'magnifying_glass_tilted_left', 'couch_and_lamp', 'face_with_monocle']),
    draw(ctx, t) {
      background(ctx, t);
      // image 0 : les deux télés côte à côte, « 55" » et « 65" », la question 18 % ou 40 % qui bat
      block(ctx, t, 0, S('s03'), () => {
        big(ctx, 'MÊME SALON', 500, 340, t, undefined, { size: 84, family: F.display, color: WHITE });
        chip(ctx, 'TOI', 270, 470, { color: WHITE, size: 38 }); chip(ctx, 'TON COLLÈGUE', 730, 470, { color: WHITE, size: 36 });
        screen(ctx, 270, 690, 55, 3.0, A, { on: 0.8 + 0.2 * Math.sin(t * 4) });
        screen(ctx, 730, 690, 65, 3.0, B, { on: 0.8 + 0.2 * Math.sin(t * 4 + 1) });
        text(ctx, '55"', 270, 690, { size: 110, family: F.mono, weight: 900, color: WHITE, stroke: 'rgba(0,0,0,0.6)' });
        text(ctx, '65"', 730, 690, { size: 120, family: F.mono, weight: 900, color: WHITE, stroke: 'rgba(0,0,0,0.6)' });
        const b = 1 + 0.06 * Math.sin(t * 5);
        ctx.save(); ctx.translate(500, 1000); ctx.scale(b, b); text(ctx, '+18 % OU +40 % ?', 0, 0, { size: 92, family: F.mono, weight: 900, color: GOLD, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        head(ctx, "COMBIEN D'IMAGE EN PLUS ?", 1170, t, -1, { size: 50 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        tag(ctx, 'À LA FIN', 500, 430, t, S('s03'), { size: 46, color: GOLD });
        big(ctx, 'LE VRAI CHIFFRE', 500, 640, t, f('s03', 0.05), { size: 100, family: F.display, color: GOLD });
        pop(ctx, t, f('s03', 0.45), 500, 880, () => { text(ctx, '≠ DIAGONALE', 0, 0, { size: 96, weight: 900, color: WHITE }); });
        CHR.emo(ctx, 'thinking_face', 500, 1070, 150, t, f('s03', 0.6));
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        tag(ctx, 'DÉFINITION DEPUIS 1959 · NIST', 500, 420, t, S('s04'), { size: 40, color: GOLD });
        CHR.emo(ctx, 'magnifying_glass_tilted_left', 500, 620, 180, t, S('s04') + 0.1);
        big(ctx, '1" = 2,54 cm', 500, 860, t, f('s04', 0.35), { size: 150, color: WHITE });
        stamp(ctx, 'EXACTEMENT', 500, 1050, t, f('s04', 0.6), { size: 62, color: GREEN });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        tag(ctx, 'TOI · 55 POUCES', 500, 420, t, S('s05'), { size: 44, color: A });
        screen(ctx, 500, 720, 55, 5.0, A, { diag: prog(t, S('s05') + 0.1, 0.9) });
        line(ctx, '55 × 2,54', 500, 960, t, S('s05') + 0.2, { size: 64, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '139,7 cm', 500, 1090, t, f('s05', 0.45), { size: 110, color: A });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        tag(ctx, 'TON COLLÈGUE · 65 POUCES', 500, 420, t, S('s06'), { size: 44, color: B });
        screen(ctx, 500, 720, 65, 5.0, B, { diag: prog(t, S('s06') + 0.1, 0.9) });
        line(ctx, '65 × 2,54', 500, 960, t, S('s06') + 0.2, { size: 64, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '165,1 cm', 500, 1090, t, f('s06', 0.45), { size: 110, color: B });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        tag(ctx, 'DIAGONALE', 500, 420, t, S('s07'), { size: 46, color: GOLD });
        const k = ease.out(prog(t, S('s07') + 0.1, 0.7));
        ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 22; ctx.strokeStyle = A; ctx.beginPath(); ctx.moveTo(110, 600); ctx.lineTo(110 + 640 * k, 600); ctx.stroke();
        ctx.strokeStyle = B; ctx.beginPath(); ctx.moveTo(110, 690); ctx.lineTo(110 + 756 * k, 690); ctx.stroke(); ctx.restore();
        text(ctx, '139,7', 110, 545, { size: 44, family: F.mono, weight: 700, color: A, align: 'left' }); text(ctx, '165,1', 110, 750, { size: 44, family: F.mono, weight: 700, color: B, align: 'left' });
        line(ctx, '165,1 ÷ 139,7 = 1,18', 500, 880, t, f('s07', 0.3), { size: 60, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '+18 %', 500, 1060, t, f('s07', 0.5), { size: 150, color: WHITE });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        const k = ease.out(prog(t, f('s08', 0.45), 0.6));
        tag(ctx, 'UNE LIGNE', 270, 440, t, S('s08'), { size: 44 }); tag(ctx, 'UNE SURFACE', 730, 440, t, f('s08', 0.45), { size: 44, color: GOLD });
        ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = WHITE; ctx.globalAlpha *= clamp((t - S('s08')) * 4); ctx.beginPath(); ctx.moveTo(140, 900); ctx.lineTo(400, 640); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.globalAlpha *= k; roundRect(ctx, 560, 900 - 200 * k, 340, 200 * k, 10); ctx.fillStyle = GOLD; ctx.fill(); ctx.restore();
        stamp(ctx, 'LIGNE ≠ SURFACE', 520, 1080, t, f('s08', 0.6), { size: 54, color: GOLD });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        tag(ctx, 'FORMAT 16/9 · TOI', 500, 420, t, S('s09'), { size: 44, color: A });
        screen(ctx, 500, 740, 55, 5.0, A, { dims: prog(t, S('s09') + 0.2, 0.5) });
        big(ctx, '≈ 122 × 68 cm', 500, 1080, t, f('s09', 0.4), { size: 92, color: A });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        tag(ctx, 'FORMAT 16/9 · TON COLLÈGUE', 500, 420, t, S('s10'), { size: 40, color: B });
        screen(ctx, 500, 740, 65, 5.0, B, { dims: prog(t, S('s10') + 0.1, 0.5) });
        big(ctx, '≈ 144 × 81 cm', 500, 1080, t, f('s10', 0.35), { size: 92, color: B });
      });
      block(ctx, t, S('s11'), S('s12'), () => { comment(ctx, t, S('s11'), ['Ta télé,', 'combien de pouces ?', '📺'], { color: GOLD, size: 64 }); });
      block(ctx, t, S('s12'), S('s13'), () => {
        tag(ctx, 'SURFACE DE L\'IMAGE', 500, 420, t, S('s12'), { size: 44, color: GOLD });
        const k = ease.out(prog(t, f('s12', 0.4), 0.6));
        screen(ctx, 500, 760, 65, 5.0, B, { fill: 0.35 + 0.3 * k, on: k });
        screen(ctx, 500, 760, 55, 5.0, A, { fill: 0.8 });
        text(ctx, '0,83 m²', 500, 760, { size: 90, family: F.mono, weight: 900, color: WHITE, stroke: 'rgba(0,0,0,0.6)' });
        big(ctx, '1,16 m²', 500, 1100, t, f('s12', 0.5), { size: 110, color: B });
      });
      block(ctx, t, S('s13'), S('s14'), () => {
        line(ctx, '1,1647 ÷ 0,8339 = 1,397', 500, 520, t, S('s13') + 0.1, { size: 56, family: F.mono, weight: 700, dx: 0 });
        big(ctx, '≈ +40 %', 500, 760, t, f('s13', 0.25), { size: 190, color: GOLD });
        tag(ctx, "PRESQUE (39,7 %) · POUR 10 POUCES", 500, 960, t, f('s13', 0.45), { size: 40 });
        CHR.emo(ctx, 'exploding_head', 500, 1110, 140, t, f('s13', 0.55));
      });
      block(ctx, t, S('s14'), S('s15'), () => {
        tag(ctx, 'LA RÈGLE', 500, 420, t, S('s14'), { size: 46, color: GOLD });
        big(ctx, '(65 ÷ 55)² = 1,397', 500, 620, t, S('s14') + 0.2, { size: 92, color: WHITE });
        CHR.emo(ctx, 'couch_and_lamp', 500, 860, 190, t, f('s14', 0.5));
        tag(ctx, 'MESURE LA LARGEUR DU MEUBLE', 500, 1060, t, f('s14', 0.55), { size: 42, color: GOLD });
      });
      block(ctx, t, S('s15'), END + 1, () => igEnd(ctx, t, S('s15')));
      brand(ctx, t);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
