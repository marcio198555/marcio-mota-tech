// Vidéo 152 (02.01.2027) — « Le tableau de Marcio » : Ray-Ban Original Wayfarer Classic, Suisse ou France ? La France gagne ; piège apparent (> 150) levé par la règle de l'OFDF (Reel d'essai, recette 4 courte).
// Prix des sites officiels Ray-Ban (02.01.2027) ; cours BNS du 31.12.2026 ; douane : OFDF ; calculs : days/day152/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s09') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o = {}) => A.sunglasses(ctx, x, y, s * 0.82, t, o);

  function hook(ctx, t, t0) {
    A.write(ctx, 'Tes lunettes en France ?', 540, 330, t, { size: 88, font: 'CraieGras', color: K.white, maxWidth: 940 });
    A.underline(ctx, 120, 960, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton pote', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.02;
    ctx.save(); ctx.translate(300, 850); ctx.rotate(-0.04 + w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
    ctx.save(); ctx.translate(780, 850); ctx.rotate(0.04 - w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
    const b = 1 + 0.05 * Math.sin(t * 5);
    ctx.save(); ctx.translate(300, 1090); ctx.scale(b, b); A.write(ctx, '? CHF', 0, 0, t, { size: 92, font: 'CraieGras', color: K.red }); ctx.restore();
    ctx.save(); ctx.translate(780, 1090); ctx.scale(2 - b, 2 - b); A.write(ctx, '? €', 0, 0, t, { size: 92, font: 'CraieGras', color: K.blue }); ctx.restore();
    A.write(ctx, 'Qui paie le moins ?', 540, 1210, t, { size: 78, color: K.yellow, t0: t0 + HOOK_T, dur: 0.55 });
  }
  function price(ctx, s, x, y, t, t0, col, o = {}) {
    A.write(ctx, s, x, y, t, { size: o.size || 84, font: 'CraieGras', color: col, t0, dur: 0.5, maxWidth: 440 });
    A.circle(ctx, x, y + 4, o.rx || 205, 74, t, { color: col, t0: t0 + 0.45, dur: 0.4, width: 5 });
  }

  window.SCENE = {
    duration: END,
    load: () => A.load(),
    draw(ctx, t) {
      A.board(ctx);
      block(ctx, t, 0, S('s02'), () => hook(ctx, t, 0));
      block(ctx, t, S('s02'), S('s03'), () => {
        A.write(ctx, 'même modèle', 540, 300, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.45 });
        A.write(ctx, 'Ray-Ban Wayfarer · RB2140 901 50-22', 540, 400, t, { size: 56, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 940 });
        A.divider(ctx, t, { y2: 1080 }); OBJ(ctx, 300, 800, 0.8, t); OBJ(ctx, 780, 800, 0.8, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, 'Sites officiels Ray-Ban · 02.01.2027', 540, 370, t, { size: 60, color: K.yellow, t0: S('s03'), dur: 0.5, maxWidth: 940 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        OBJ(ctx, 300, 790, 0.7, t); OBJ(ctx, 780, 790, 0.7, t);
        price(ctx, '199.00 CHF', 300, 1080, t, S('s03') + 0.15, K.red, { size: 72, rx: 212 });
        price(ctx, '169,00 €', 780, 1080, t, mid('s03', 0.5), K.blue, { size: 78, rx: 212 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'cours BNS du 31.12.2026 : 1 € = 0,9244 CHF', 540, 380, t, { size: 54, color: K.yellow, t0: S('s04'), dur: 0.4, maxWidth: 900 });
        A.write(ctx, '169,00 × 0,9244', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s04') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s04') + 0.7, dur: 0.3 });
        A.write(ctx, '= 156.22 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s04', 0.5), dur: 0.6 });
        A.circle(ctx, 540, 745, 440, 112, t, { color: K.yellow, t0: mid('s04', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.divider(ctx, t, { y2: 880 }); A.flagCH(ctx, 300, 500, 0.6, t); A.flagFR(ctx, 780, 500, 0.6, t);
        A.write(ctx, '199.00', 300, 680, t, { size: 104, font: 'CraieGras', color: K.red });
        A.write(ctx, '156.22', 780, 680, t, { size: 104, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 42.78 CHF', 780, 820, t, { size: 76, font: 'CraieGras', color: K.green, t0: S('s05') + 0.3, dur: 0.5, maxWidth: 390 });
        A.write(ctx, '156.22 > 150 ?!', 540, 1010, t, { size: 96, font: 'CraieGras', color: K.red, t0: mid('s05', 0.55), dur: 0.5, maxWidth: 920 });
        A.underline(ctx, 250, 830, 1075, t, { width: 6, color: K.red, t0: mid('s05', 0.55) + 0.5, dur: 0.3 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'sans la TVA française :', 540, 380, t, { size: 78, color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, '169,00 ÷ 1,20 = 140,83 €', 540, 520, t, { size: 82, font: 'CraieGras', t0: mid('s06', 0.12), dur: 0.45, maxWidth: 900 });
        A.write(ctx, '× 0,9244', 540, 640, t, { size: 82, font: 'CraieGras', t0: mid('s06', 0.28), dur: 0.35 });
        A.line(ctx, 210, 710, 870, 712, t, { t0: mid('s06', 0.36), dur: 0.2 });
        A.write(ctx, '≈ 130.19 CHF', 540, 830, t, { size: 124, font: 'CraieGras', color: K.green, t0: mid('s06', 0.42), dur: 0.45 });
        A.write(ctx, '< 150 → TVA suisse : 0.00', 540, 990, t, { size: 74, font: 'CraieGras', color: K.yellow, t0: mid('s06', 0.6), dur: 0.45, maxWidth: 920 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, 'rien à payer', 540, 360, t, { size: 96, font: 'CraieGras', color: K.green, t0: S('s07'), dur: 0.5 });
        A.receipt(ctx, 540, 740, 1.15, t, { t0: S('s07') + 0.3, dur: 0.6 });
        A.circle(ctx, 540, 848, 165, 56, t, { color: K.yellow, t0: mid('s07', 0.55), dur: 0.4 });
        A.write(ctx, 'si la TVA est écrite sur le ticket (OFDF)', 540, 1080, t, { size: 58, t0: mid('s07', 0.6), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.write(ctx, 'en Suisse : 199.00', 540, 380, t, { size: 76, font: 'CraieGras', color: K.red, t0: S('s08'), dur: 0.4, maxWidth: 900 });
        A.write(ctx, 'en France : 156.22', 540, 490, t, { size: 76, font: 'CraieGras', color: K.blue, t0: S('s08') + 0.3, dur: 0.4, maxWidth: 900 });
        A.write(ctx, '– 42.78 CHF en France', 540, 660, t, { size: 84, maxWidth: 780, font: 'CraieGras', color: K.green, t0: mid('s08', 0.3), dur: 0.5 });
        A.circle(ctx, 540, 665, 465, 90, t, { color: K.yellow, t0: mid('s08', 0.3) + 0.5, dur: 0.45 });
        A.write(ctx, 'sources : Ray-Ban CH et FR · BNS · OFDF', 540, 880, t, { size: 50, alpha: 0.85, t0: mid('s08', 0.5), dur: 0.4, maxWidth: 900 });
        A.write(ctx, 'sans trajet ni détaxe', 540, 960, t, { size: 50, alpha: 0.85, t0: mid('s08', 0.6), dur: 0.4, maxWidth: 900 });
      });
      block(ctx, t, S('s09'), E('s09') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s09'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s09', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s09', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui perd', 540, 1020, t, { size: 64, t0: mid('s09', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, 'ses lunettes chaque été', 540, 1100, t, { size: 64, t0: mid('s09', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s09') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
