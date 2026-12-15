// Vidéo 139 — « Le tableau de Marcio » : souris Logitech MX Master 4, Suisse ou France ? Marque née en Suisse, moins chère en France (Reel d'essai, recette 4).
// Prix des sites officiels Logitech (15.12.2026) ; cours BNS du 15.12.2026 ; franchise de 150 francs (OFDF) ; calculs : days/day139/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o) => A.mouse(ctx, x, y, s * 1.0, t, o);

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ta souris en France ?', 540, 330, t, { size: 92, font: 'CraieGras', color: K.white, maxWidth: 920 });
    A.underline(ctx, 140, 940, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton collègue', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.02;
    ctx.save(); ctx.translate(300, 860); ctx.rotate(-0.04 + w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
    ctx.save(); ctx.translate(780, 860); ctx.rotate(0.04 - w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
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
        A.write(ctx, 'même souris', 540, 300, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.45 });
        A.write(ctx, 'MX Master 4 · graphite', 540, 400, t, { size: 64, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 900 });
        A.divider(ctx, t, { y2: 1080 }); OBJ(ctx, 300, 820, 0.8, t); OBJ(ctx, 780, 820, 0.8, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, 'Logitech : née en Suisse', 540, 390, t, { size: 78, color: K.yellow, t0: S('s03'), dur: 0.5 });
        A.write(ctx, 'moins cher chez nous ?', 540, 510, t, { size: 88, font: 'CraieGras', t0: mid('s03', 0.4), dur: 0.6, maxWidth: 900 });
        OBJ(ctx, 440, 840, 1.15, t, { t0: S('s03') + 0.4, dur: 0.6 }); A.flagCH(ctx, 740, 840, 1.3, t, { t0: S('s03') + 0.6 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'Site officiel Logitech', 540, 380, t, { size: 74, color: K.yellow, t0: S('s04'), dur: 0.5 });
        OBJ(ctx, 540, 780, 1.25, t, { t0: S('s04') + 0.25, dur: 0.6 });
        A.write(ctx, 'en Suisse et en France', 540, 1130, t, { size: 70, t0: mid('s04', 0.5), dur: 0.5 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        OBJ(ctx, 300, 790, 0.7, t); OBJ(ctx, 780, 790, 0.7, t);
        price(ctx, '129.90 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 72, rx: 190 });
        price(ctx, '129,99 €', 780, 1080, t, mid('s05', 0.5), K.blue, { size: 78, rx: 190 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, '129.90 ≈ 129,99', 540, 380, t, { size: 100, font: 'CraieGras', t0: S('s06'), dur: 0.5 });
        A.write(ctx, 'mais…', 540, 510, t, { size: 78, color: K.yellow, t0: mid('s06', 0.3), dur: 0.3 });
        A.write(ctx, '1 € = 0,9317 CHF', 540, 740, t, { size: 120, font: 'CraieGras', color: K.blue, t0: mid('s06', 0.42), dur: 0.7 });
        A.write(ctx, 'Banque nationale suisse, 15.12.2026', 540, 900, t, { size: 60, t0: mid('s06', 0.65), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, '129,99 × 0,9317', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 121.11 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s07', 0.5), dur: 0.6 });
        A.circle(ctx, 545, 745, 385, 105, t, { color: K.yellow, t0: mid('s07', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '129.90', 300, 800, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '121.11', 780, 800, t, { size: 110, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 8.79 CHF', 775, 1010, t, { size: 84, font: 'CraieGras', color: K.green, t0: S('s08') + 0.3, dur: 0.5, maxWidth: 400 });
        A.write(ctx, 'déjà moins cher', 780, 1110, t, { size: 64, t0: mid('s08', 0.35), dur: 0.5 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'Le 15 décembre,', 540, 380, t, { size: 78, color: K.yellow, t0: S('s09') + 0.3, dur: 0.5 });
        A.write(ctx, 'en France :', 540, 480, t, { size: 78, color: K.yellow, t0: mid('s09', 0.35), dur: 0.35 });
        A.write(ctx, '129,99 €', 540, 660, t, { size: 110, font: 'CraieGras', color: K.white });
        A.line(ctx, 320, 690, 760, 630, t, { color: K.red, width: 9, t0: mid('s09', 0.6), dur: 0.35 });
        A.write(ctx, '– 20 €', 540, 820, t, { size: 120, font: 'CraieGras', color: K.green, t0: mid('s09', 0.68), dur: 0.45 });
        A.write(ctx, 'la remise peut finir à tout moment', 540, 1040, t, { size: 60, t0: mid('s09', 0.78), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, '109,99 × 0,9317', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s10') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s10') + 0.7, dur: 0.3 });
        A.write(ctx, '= 102.48 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s10', 0.5), dur: 0.6 });
        A.circle(ctx, 545, 745, 385, 105, t, { color: K.yellow, t0: mid('s10', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.divider(ctx, t, { y2: 900 }); A.flagCH(ctx, 300, 420, 0.8, t); A.flagFR(ctx, 780, 420, 0.8, t);
        A.write(ctx, '129.90', 300, 640, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '102.48', 780, 640, t, { size: 110, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 27.42 CHF en France', 540, 1000, t, { size: 84, maxWidth: 840, font: 'CraieGras', color: K.green, t0: mid('s11', 0.2), dur: 0.5 });
        A.circle(ctx, 540, 1005, 475, 100, t, { color: K.yellow, t0: mid('s11', 0.2) + 0.5, dur: 0.45 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, 'douane : 0.00 CHF', 540, 370, t, { size: 92, font: 'CraieGras', color: K.green, t0: S('s12') + 0.2, dur: 0.5, maxWidth: 880 });
        A.write(ctx, 'moins de 150 CHF, si tu la ramènes toi-même', 540, 480, t, { size: 60, t0: mid('s12', 0.5), dur: 0.5, maxWidth: 900 });
        A.write(ctx, 'Mes sources :', 540, 660, t, { size: 70, color: K.yellow, t0: mid('s12', 0.2), dur: 0.35 });
        A.write(ctx, '· site Logitech CH et FR, 15.12.2026', 120, 770, t, { size: 56, align: 'left', t0: mid('s12', 0.28), dur: 0.5, maxWidth: 850 });
        A.write(ctx, '· cours BNS du 15.12.2026', 120, 860, t, { size: 56, align: 'left', t0: mid('s12', 0.38), dur: 0.5 });
        A.write(ctx, '· douane : OFDF', 120, 950, t, { size: 56, align: 'left', t0: mid('s12', 0.48), dur: 0.4 });
        A.write(ctx, '· sans trajet ni détaxe', 120, 1040, t, { size: 56, align: 'left', t0: mid('s12', 0.58), dur: 0.4 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s13', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s13', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui passe sa journée', 540, 1020, t, { size: 64, t0: mid('s13', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, "devant l'ordinateur", 540, 1100, t, { size: 64, t0: mid('s13', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
