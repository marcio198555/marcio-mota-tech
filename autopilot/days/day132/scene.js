// Vidéo 132 — « Le tableau de Marcio » : montre de course Garmin Forerunner 265 (010-02810-10), Suisse ou France ? (Reel d'essai, recette 4).
// Prix des sites officiels Garmin (12.12.2026) ; cours BNS du 11.12.2026 ; calculs : days/day132/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ta montre en France ?', 540, 330, t, { size: 96, font: 'CraieGras', color: K.white, maxWidth: 920 });
    A.underline(ctx, 140, 940, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton pote', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.02;
    ctx.save(); ctx.translate(300, 850); ctx.rotate(-0.05 + w); A.watch(ctx, 0, 0, 0.72, t); ctx.restore();
    ctx.save(); ctx.translate(780, 850); ctx.rotate(0.05 - w); A.watch(ctx, 0, 0, 0.72, t); ctx.restore();
    const b = 1 + 0.05 * Math.sin(t * 5);
    ctx.save(); ctx.translate(300, 1090); ctx.scale(b, b); A.write(ctx, '? CHF', 0, 0, t, { size: 92, font: 'CraieGras', color: K.red }); ctx.restore();
    ctx.save(); ctx.translate(780, 1090); ctx.scale(2 - b, 2 - b); A.write(ctx, '? €', 0, 0, t, { size: 92, font: 'CraieGras', color: K.blue }); ctx.restore();
    A.write(ctx, 'Qui paie le moins ?', 540, 1210, t, { size: 78, color: K.yellow, t0: t0 + HOOK_T, dur: 0.55 });
  }
  function price(ctx, s, x, y, t, t0, col, o = {}) {
    A.write(ctx, s, x, y, t, { size: o.size || 84, font: 'CraieGras', color: col, t0, dur: 0.5, maxWidth: 440 });
    A.circle(ctx, x, y + 4, o.rx || 215, 74, t, { color: col, t0: t0 + 0.45, dur: 0.4, width: 5 });
  }

  window.SCENE = {
    duration: END,
    load: () => A.load(),
    draw(ctx, t) {
      A.board(ctx);
      block(ctx, t, 0, S('s02'), () => hook(ctx, t, 0));
      block(ctx, t, S('s02'), S('s03'), () => {
        A.write(ctx, 'même montre', 540, 360, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.45 });
        A.write(ctx, 'Forerunner 265 · 010-02810-10', 540, 470, t, { size: 56, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 940 });
        A.divider(ctx, t, { y2: 1080 }); A.watch(ctx, 300, 830, 0.7, t); A.watch(ctx, 780, 830, 0.7, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, 'À la fin :', 540, 400, t, { size: 70, color: K.yellow, t0: S('s03'), dur: 0.35 });
        A.write(ctx, 'la promo de Noël', 540, 520, t, { size: 96, font: 'CraieGras', t0: S('s03') + 0.3, dur: 0.6 });
        A.write(ctx, '− ? CHF', 540, 820, t, { size: 150, font: 'CraieGras', color: K.green, t0: mid('s03', 0.45), dur: 0.5 });
        A.circle(ctx, 540, 825, 260, 110, t, { color: K.yellow, t0: mid('s03', 0.6), dur: 0.4 });
        A.write(ctx, 'en francs', 540, 1100, t, { size: 76, color: K.yellow, t0: mid('s03', 0.7), dur: 0.4 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'Sites officiels Garmin', 540, 380, t, { size: 76, color: K.yellow, t0: S('s04'), dur: 0.5 });
        A.watch(ctx, 540, 780, 1.15, t, { t0: S('s04') + 0.25, dur: 0.6 });
        A.write(ctx, "d'abord : le prix normal", 540, 1140, t, { size: 70, t0: mid('s04', 0.55), dur: 0.5 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.watch(ctx, 300, 790, 0.6, t); A.watch(ctx, 780, 790, 0.6, t);
        price(ctx, '359.90 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 78 });
        price(ctx, '419,99 €', 780, 1080, t, mid('s05', 0.5), K.blue, { size: 84 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'Banque nationale suisse', 540, 400, t, { size: 66, color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, '11.12.2026', 540, 480, t, { size: 56, color: K.dim, t0: S('s06') + 0.4, dur: 0.3 });
        A.write(ctx, '1 € = 0,9279 CHF', 540, 760, t, { size: 120, font: 'CraieGras', t0: mid('s06', 0.35), dur: 0.7 });
        A.write(ctx, 'un peu moins de 93 centimes', 540, 930, t, { size: 66, color: K.yellow, t0: mid('s06', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, '419,99 × 0,9279', 540, 520, t, { size: 100, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 389.71 CHF', 540, 740, t, { size: 120, font: 'CraieGras', color: K.blue, t0: mid('s07', 0.5), dur: 0.6 });
        A.circle(ctx, 540, 745, 330, 95, t, { color: K.yellow, t0: mid('s07', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '359.90', 300, 800, t, { size: 104, font: 'CraieGras', color: K.red });
        A.write(ctx, '389.71', 780, 800, t, { size: 104, font: 'CraieGras', color: K.blue });
        A.write(ctx, '− 29.81 CHF', 300, 1010, t, { size: 88, font: 'CraieGras', color: K.green, t0: S('s08') + 0.3, dur: 0.5 });
        A.write(ctx, 'toi, tu gagnes', 300, 1110, t, { size: 64, t0: mid('s08', 0.3), dur: 0.5 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'Pourquoi ?', 540, 380, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s09'), dur: 0.4 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 560, 0.7, t); A.flagFR(ctx, 780, 560, 0.7, t);
        A.write(ctx, 'TVA', 780, 760, t, { size: 70, t0: mid('s09', 0.2), dur: 0.3 });
        A.write(ctx, '20 %', 780, 900, t, { size: 130, font: 'CraieGras', color: K.blue, t0: mid('s09', 0.25), dur: 0.5 });
        A.write(ctx, 'TVA', 300, 760, t, { size: 70, t0: mid('s09', 0.6), dur: 0.3 });
        A.write(ctx, '8,1 %', 300, 900, t, { size: 130, font: 'CraieGras', color: K.red, t0: mid('s09', 0.65), dur: 0.5 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, 'Mais attends…', 540, 380, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s10'), dur: 0.5 });
        A.flagCH(ctx, 540, 600, 0.8, t);
        A.write(ctx, 'remise Garmin Suisse', 540, 790, t, { size: 74, t0: mid('s10', 0.35), dur: 0.5 });
        A.write(ctx, '− 50.00 CHF', 540, 950, t, { size: 130, font: 'CraieGras', color: K.green, t0: mid('s10', 0.6), dur: 0.5 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '309.90', 300, 780, t, { size: 104, font: 'CraieGras', color: K.red, t0: S('s11'), dur: 0.5 });
        A.write(ctx, '389.71', 780, 780, t, { size: 104, font: 'CraieGras', color: K.blue });
        A.write(ctx, '+ 79.81 CHF', 780, 990, t, { size: 88, font: 'CraieGras', color: K.red, t0: mid('s11', 0.4), dur: 0.5 });
        A.write(ctx, 'pour ton pote', 780, 1090, t, { size: 64, t0: mid('s11', 0.55), dur: 0.5 });
        A.circle(ctx, 300, 785, 190, 80, t, { color: K.green, t0: mid('s11', 0.3), dur: 0.4, width: 6 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, 'Mes sources :', 540, 420, t, { size: 74, color: K.yellow, t0: S('s12'), dur: 0.4 });
        A.write(ctx, '· sites Garmin Suisse et France', 140, 560, t, { size: 58, align: 'left', t0: S('s12') + 0.2, dur: 0.6 });
        A.write(ctx, '· cours BNS du 11.12.2026', 140, 660, t, { size: 58, align: 'left', t0: S('s12') + 0.5, dur: 0.6 });
        A.write(ctx, '· sans livraison', 140, 760, t, { size: 58, align: 'left', t0: S('s12') + 0.8, dur: 0.6 });
        A.write(ctx, '· promo CH jusqu’au 27.12.2026', 140, 860, t, { size: 58, align: 'left', t0: S('s12') + 1.1, dur: 0.5 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s13', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s13', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui veut acheter', 540, 1020, t, { size: 64, t0: mid('s13', 0.55), dur: 0.5 });
        A.write(ctx, 'sa montre en France', 540, 1100, t, { size: 64, t0: mid('s13', 0.7), dur: 0.5 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
