// Vidéo 103 — Batterie externe en avion : mAh ou Wh ? (OFAC, fiches Xiaomi 20 000 / 30 000 mAh) (Reel d'essai Instagram). Faits : days/day103/facts.md.
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, segById, background, text, chip, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, BLUE, CYAN, WHITE, f, pop, stamp, panel, big, line, tag, calc, comment, head, duelFrame } = KIT;
  const has = id => !!segById(id);
  const LAST = ['s13', 's12'].find(has);
  const END = E(LAST) + 0.6;
  let ctx0 = null;
  // batterie externe dessinée ; label = texte sur la face (mAh), wh = petite étiquette (ou null)
  function pack(ctx, x, y, s, label, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -95, -150, 190, 300, 30); ctx.fillStyle = o.bg || '#2b3242'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = o.border || '#6b7894'; ctx.stroke();
    for (let i = 0; i < 4; i++) { roundRect(ctx, -40 + i * 22, 110, 14, 14, 7); ctx.fillStyle = i < (o.leds ?? 4) ? GREEN : '#3b4558'; ctx.fill(); }
    roundRect(ctx, -30, -165, 60, 18, 6); ctx.fillStyle = '#11161f'; ctx.fill();
    text(ctx, label, 0, -40, { size: o.size || 54, weight: 900, color: WHITE, maxWidth: 170 });
    text(ctx, 'mAh', 0, 20, { size: 40, weight: 800, color: '#c9d2e3' });
    ctx.restore();
  }
  function suitcase(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -60, -215, 120, 40, 16); ctx.lineWidth = 12; ctx.strokeStyle = '#9aa6bb'; ctx.stroke();
    roundRect(ctx, -150, -180, 300, 360, 34); ctx.fillStyle = '#1d3b66'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#c9d2e3'; ctx.stroke();
    [-70, 0, 70].forEach(dx => { ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(dx - 6, -160, 12, 320); });
    ctx.restore();
  }
  function backpack(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -55, -200, 110, 60, 28); ctx.lineWidth = 12; ctx.strokeStyle = '#9aa6bb'; ctx.stroke();
    roundRect(ctx, -130, -160, 260, 330, 70); ctx.fillStyle = '#3d5a3a'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#c9d2e3'; ctx.stroke();
    roundRect(ctx, -90, 20, 180, 110, 30); ctx.fillStyle = '#4c6e48'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function cross(ctx, x, y, r, k) {
    if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.strokeStyle = RED; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r, -r); ctx.lineTo(r, r); ctx.moveTo(r, -r); ctx.lineTo(-r, r); ctx.stroke(); ctx.restore();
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
  const PLAN = [
    ['s01', t => {
      const b = 1 + 0.07 * Math.sin(t * 5);
      ctx0.save(); ctx0.translate(500, 400); ctx0.scale(b, b); text(ctx0, 'BATTERIE EN AVION', 0, 0, { size: 84, family: F.display, weight: 900, color: GOLD, stroke: 'rgba(0,0,0,0.6)' }); ctx0.restore();
      duelFrame(ctx0, { y0: 520, y1: 1180 });
      suitcase(ctx0, 275, 830, 0.95); pack(ctx0, 275, 815, 0.75, '20 000');
      text(ctx0, 'SOUTE', 275, 1100, { size: 50, weight: 900, color: WHITE });
      const on2 = t > S('s02');
      ctx0.save(); ctx0.globalAlpha *= on2 ? 1 : 0.6;
      backpack(ctx0, 725, 830, 0.95); pack(ctx0, 725, 825, 0.75, '30 000');
      text(ctx0, 'CABINE', 725, 1100, { size: 50, weight: 900, color: WHITE }); ctx0.restore();
      const q = 1 + 0.1 * Math.sin(t * 7);
      ctx0.save(); ctx0.translate(500, 660); ctx0.scale(q, q); text(ctx0, '?', 0, 0, { size: 130, family: F.display, weight: 900, color: RED }); ctx0.restore();
      head(ctx0, 'LEQUEL PEUT VOLER ?', 1205, t, undefined, { size: 52 });
    }],
    ['s03', t => {
      tag(ctx0, 'À LA FIN', 500, 430, t, S('s03'), { size: 46, color: GOLD });
      pack(ctx0, 500, 760, 1.25, '20 000');
      stamp(ctx0, 'PAS CE CHIFFRE', 500, 1090, t, f('s03', 0.55), { size: 64, color: RED });
    }],
    ['s04', t => {
      tag(ctx0, 'OFAC · SUISSE', 500, 420, t, S('s04'), { size: 46, color: GOLD });
      suitcase(ctx0, 500, 790, 1.0); pack(ctx0, 500, 770, 0.8, '20 000');
      line(ctx0, 'TOI : EN SOUTE', 500, 1080, t, f('s04', 0.3), { size: 60, weight: 900, color: WHITE, dx: 0 });
    }],
    ['s05', t => {
      tag(ctx0, 'RÈGLE OFAC', 500, 420, t, S('s05'), { size: 46, color: GOLD });
      backpack(ctx0, 300, 760, 0.75); suitcase(ctx0, 720, 770, 0.65);
      line(ctx0, 'BAGAGE À MAIN', 300, 1010, t, S('s05') + 0.2, { size: 46, weight: 900, color: GREEN, dx: 0 });
      line(ctx0, 'SOUTE', 720, 1010, t, f('s05', 0.6), { size: 46, weight: 900, color: RED, dx: 0 });
      cross(ctx0, 720, 770, 110, ease.back(prog(t, f('s05', 0.7), 0.3)));
    }],
    ['s06', t => {
      suitcase(ctx0, 500, 740, 1.05); pack(ctx0, 500, 720, 0.85, '20 000');
      cross(ctx0, 500, 730, 190, ease.back(prog(t, S('s06') + 0.2, 0.3)));
      stamp(ctx0, 'INTERDIT', 500, 1080, t, f('s06', 0.35), { size: 96, color: RED });
    }],
    ['s07', t => {
      tag(ctx0, 'TON COLLÈGUE · FICHE XIAOMI', 500, 420, t, S('s07'), { size: 40, color: GOLD });
      pack(ctx0, 330, 780, 1.0, '30 000');
      pop(ctx0, t, f('s07', 0.4), 700, 780, () => { panel(ctx0, -150, -110, 300, 220, { border: GOLD });
        text(ctx0, 'ÉTIQUETTE', 0, -55, { size: 38, weight: 800, color: GOLD }); text(ctx0, '3,7 V', 0, 30, { size: 80, family: F.mono, weight: 700, color: WHITE }); });
      line(ctx0, 'il l\'a gardée en cabine', 500, 1070, t, S('s07') + 0.2, { size: 48, weight: 900, color: GREEN, dx: 0 });
    }],
    ['s08', t => {
      tag(ctx0, 'FORMULE OFFICIELLE (OFAC)', 500, 420, t, S('s08'), { size: 40, color: GOLD });
      big(ctx0, 'mAh × V', 500, 680, t, f('s08', 0.25), { size: 130, family: F.mono, color: WHITE });
      big(ctx0, '÷ 1 000', 500, 860, t, f('s08', 0.6), { size: 120, family: F.mono, color: WHITE });
      line(ctx0, '= wattheures (Wh)', 500, 1020, t, f('s08', 0.75), { size: 56, weight: 900, color: GOLD, dx: 0 });
    }],
    ['s09', t => {
      tag(ctx0, 'TON COLLÈGUE', 500, 420, t, S('s09'), { size: 46, color: GOLD });
      calc(ctx0, ['30 000 × 3,7 ÷ 1 000', '= 111 Wh'], 500, 640, t, [S('s09') + 0.05, f('s09', 0.6)], { lastSize: 150, color: RED });
      line(ctx0, 'fiche Xiaomi : 111 Wh', 500, 1080, t, f('s09', 0.75), { size: 46, weight: 800, color: C.muted, dx: 0 });
    }],
    ['s10', t => {
      tag(ctx0, 'TOI', 500, 420, t, S('s10'), { size: 46, color: GOLD });
      calc(ctx0, ['20 000 × 3,7 ÷ 1 000', '= 74 Wh'], 500, 620, t, [S('s10') + 0.05, f('s10', 0.3)], { lastSize: 150, color: GREEN });
      line(ctx0, 'fiche Xiaomi : 74 Wh', 500, 1010, t, f('s10', 0.45), { size: 42, weight: 800, color: C.muted, dx: 0 });
      line(ctx0, 'OK… en cabine', 500, 1150, t, f('s10', 0.6), { size: 52, weight: 900, color: GREEN, dx: 0 });
    }],
    ['s11', t => { comment(ctx0, t, S('s11'), ['Combien de batteries', 'dans ton sac ?'], { color: GOLD, size: 64 }); }],
    ['s12', t => {
      tag(ctx0, 'LE CHIFFRE QUI COMPTE', 500, 400, t, S('s12'), { size: 46, color: GOLD });
      big(ctx0, '100 Wh', 500, 600, t, S('s12') + 0.2, { size: 190, family: F.display, color: GOLD });
      line(ctx0, 'au-dessus : accord de la compagnie', 500, 800, t, f('s12', 0.35), { size: 46, weight: 900, color: WHITE, dx: 0 });
      line(ctx0, '111 Wh : accord préalable obligatoire', 500, 880, t, f('s12', 0.5), { size: 44, weight: 900, color: RED, dx: 0 });
      line(ctx0, 'guide IATA 2026 : powerbank max 100 Wh', 500, 950, t, f('s12', 0.6), { size: 38, weight: 800, color: C.muted, dx: 0 });
      stamp(ctx0, '> 160 Wh : INTERDIT', 500, 1060, t, f('s12', 0.75), { size: 60, color: RED });
    }],
    ['s13', t => igEnd(ctx0, t, S('s13'))]
  ].filter(p => has(p[0]));
  window.SCENE = {
    duration: END,
    load: () => Promise.resolve(),
    draw(ctx, t) {
      ctx0 = ctx;
      background(ctx, t);
      PLAN.forEach((p, i) => {
        const a = i === 0 ? 0 : S(p[0]);
        const b = i + 1 < PLAN.length ? S(PLAN[i + 1][0]) : END + 1;
        block(ctx, t, a, b, () => p[1](t));
      });
      brand(ctx, t);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
