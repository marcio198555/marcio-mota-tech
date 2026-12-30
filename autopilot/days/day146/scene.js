// Vidéo 146 (30.12.2026) — « Le tableau de Marcio » : Apple Watch Series 12, Suisse ou France ? La Suisse gagne, et la douane enfonce le clou (Reel d'essai, recette 4).
// Prix des sites officiels Apple (30.12.2026) ; cours BNS du 29.12.2026 ; règle OFDF ; calculs : days/day146/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o) => A.smartWatch(ctx, x, y, s * 0.62, t, o);

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ton Apple Watch en France ?', 540, 330, t, { size: 92, font: 'CraieGras', color: K.white, maxWidth: 920 });
    A.underline(ctx, 140, 940, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton pote', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.02;
    ctx.save(); ctx.translate(300, 845); ctx.rotate(-0.04 + w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
    ctx.save(); ctx.translate(780, 845); ctx.rotate(0.04 - w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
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
        A.write(ctx, 'Series 12 · aluminium · 42 mm · GPS', 540, 400, t, { size: 60, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 920 });
        A.divider(ctx, t, { y2: 1080 }); OBJ(ctx, 300, 790, 0.8, t); OBJ(ctx, 780, 790, 0.8, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s05'), () => {
        A.write(ctx, 'Attention à la douane !', 540, 400, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s03'), dur: 0.55, maxWidth: 920 });
        A.barrier(ctx, 250, 700, 1, ease.out(prog(t, S('s03') + 0.5, 0.7)));
        A.write(ctx, 'elle a son mot à dire', 540, 1000, t, { size: 74, t0: mid('s03', 0.5), dur: 0.5 });
        A.write(ctx, 'Prix : site officiel Apple, CH et FR', 540, 1120, t, { size: 58, color: K.yellow, t0: S('s04'), dur: 0.6, maxWidth: 900 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.write(ctx, 'Site officiel Apple · 30.12.2026', 540, 370, t, { size: 62, color: K.yellow, t0: S('s05'), dur: 0.5, maxWidth: 900 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        OBJ(ctx, 300, 790, 0.62, t); OBJ(ctx, 780, 790, 0.62, t);
        price(ctx, '369.00 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 72, rx: 190 });
        price(ctx, '449,00 €', 780, 1080, t, mid('s05', 0.5), K.blue, { size: 78, rx: 190 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'Banque nationale suisse', 540, 400, t, { size: 66, color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, '29.12.2026', 540, 480, t, { size: 56, color: K.white, t0: S('s06') + 0.4, dur: 0.3 });
        A.write(ctx, '1 € = 0,9225 CHF', 540, 760, t, { size: 120, font: 'CraieGras', t0: mid('s06', 0.45), dur: 0.7 });
        A.write(ctx, 'un peu plus de 92 centimes', 540, 930, t, { size: 66, color: K.yellow, t0: mid('s06', 0.7), dur: 0.6 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, '449 × 0,9225', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 414.20 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s07', 0.5), dur: 0.6 });
        A.circle(ctx, 545, 745, 385, 105, t, { color: K.yellow, t0: mid('s07', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '369.00', 300, 800, t, { size: 110, font: 'CraieGras', color: K.green });
        A.write(ctx, '414.20', 780, 800, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '+ 45.20 CHF', 775, 1010, t, { size: 84, font: 'CraieGras', color: K.red, t0: S('s08') + 0.3, dur: 0.5, maxWidth: 400 });
        A.write(ctx, 'toi, tu gagnes', 300, 1010, t, { size: 66, color: K.green, t0: mid('s08', 0.2), dur: 0.5, maxWidth: 420 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'Et attends…', 540, 380, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s09'), dur: 0.5 });
        A.write(ctx, 'plus de 150 CHF', 600, 560, t, { size: 76, font: 'CraieGras', t0: mid('s09', 0.2), dur: 0.5 });
        A.barrier(ctx, 250, 740, 1, ease.out(prog(t, S('s09') + 0.4, 0.7)));
        A.write(ctx, '= TVA suisse 8,1 %', 660, 940, t, { size: 80, font: 'CraieGras', color: K.red, t0: mid('s09', 0.55), dur: 0.5, maxWidth: 640 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, 'sans la TVA française :', 540, 380, t, { size: 74, color: K.yellow, t0: S('s10'), dur: 0.5, maxWidth: 900 });
        A.write(ctx, '449 € ÷ 1,20 = 374,17 €', 540, 520, t, { size: 84, font: 'CraieGras', t0: S('s10') + 0.4, dur: 0.5, maxWidth: 880 });
        A.write(ctx, '374,17 × 0,9225', 540, 650, t, { size: 84, font: 'CraieGras', t0: mid('s10', 0.3), dur: 0.45 });
        A.line(ctx, 210, 730, 870, 732, t, { t0: mid('s10', 0.45), dur: 0.2 });
        A.write(ctx, '≈ 345.17 CHF', 540, 840, t, { size: 118, font: 'CraieGras', color: K.blue, t0: mid('s10', 0.5), dur: 0.5 });
        A.write(ctx, 'toujours plus de 150 !', 540, 1010, t, { size: 74, font: 'CraieGras', color: K.red, t0: mid('s10', 0.7), dur: 0.5, maxWidth: 880 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.write(ctx, '345.17 × 8,1 %', 540, 480, t, { size: 104, font: 'CraieGras', t0: S('s11') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 570, 870, 572, t, { t0: S('s11') + 0.7, dur: 0.3 });
        A.write(ctx, '≈ 27.96 CHF', 540, 700, t, { size: 124, font: 'CraieGras', color: K.red, t0: mid('s11', 0.4), dur: 0.6 });
        A.circle(ctx, 545, 705, 360, 100, t, { color: K.yellow, t0: mid('s11', 0.4) + 0.6, dur: 0.45 });
        A.write(ctx, 'à payer en plus à la douane', 540, 900, t, { size: 66, t0: mid('s11', 0.6), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, 'France : 414.20 + 27.96 = 442.16', 540, 330, t, { size: 66, font: 'CraieGras', t0: S('s12'), dur: 0.6, maxWidth: 920 });
        A.write(ctx, '– 73.16 CHF en Suisse', 540, 450, t, { size: 88, maxWidth: 780, font: 'CraieGras', color: K.green, t0: S('s12') + 0.5, dur: 0.6 });
        A.circle(ctx, 540, 455, 445, 92, t, { color: K.yellow, t0: S('s12') + 1.1, dur: 0.45 });
        A.write(ctx, 'Mes sources :', 540, 640, t, { size: 70, color: K.yellow, t0: mid('s12', 0.3), dur: 0.35 });
        A.write(ctx, '· site Apple CH et FR, 30.12.2026', 120, 750, t, { size: 56, align: 'left', t0: mid('s12', 0.36), dur: 0.5, maxWidth: 850 });
        A.write(ctx, '· cours BNS du 29.12.2026', 120, 840, t, { size: 56, align: 'left', t0: mid('s12', 0.46), dur: 0.5 });
        A.write(ctx, '· douane : OFDF', 120, 930, t, { size: 56, align: 'left', t0: mid('s12', 0.55), dur: 0.4 });
        A.write(ctx, '· sans trajet ni détaxe', 120, 1020, t, { size: 56, align: 'left', t0: mid('s12', 0.62), dur: 0.4 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s13', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s13', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui veut acheter', 540, 1020, t, { size: 64, t0: mid('s13', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, 'sa montre en France', 540, 1100, t, { size: 64, t0: mid('s13', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
