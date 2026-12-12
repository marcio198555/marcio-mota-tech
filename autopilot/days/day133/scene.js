// Vidéo 133 — « Le tableau de Marcio » : mousseur à lait Nespresso Aeroccino 3 noir, Suisse ou France ? (Reel d'essai, recette 4).
// Prix des sites officiels Nespresso (12.12.2026) ; cours BNS du 11.12.2026 ; franchise-valeur de 150 francs (OFDF) ; calculs : days/day133/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ton mousseur en France ?', 540, 330, t, { size: 90, font: 'CraieGras', color: K.white, maxWidth: 940 });
    A.underline(ctx, 120, 960, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton voisin', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.02;
    ctx.save(); ctx.translate(300, 860); ctx.rotate(-0.04 + w); A.frother(ctx, 0, 0, 0.75, t); ctx.restore();
    ctx.save(); ctx.translate(780, 860); ctx.rotate(0.04 - w); A.frother(ctx, 0, 0, 0.75, t); ctx.restore();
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
        A.write(ctx, 'même mousseur', 540, 360, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.45 });
        A.write(ctx, 'Aeroccino 3 noir · 120 ml', 540, 470, t, { size: 60, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6 });
        A.divider(ctx, t, { y2: 1080 }); A.frother(ctx, 300, 830, 0.75, t); A.frother(ctx, 780, 830, 0.75, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, 'Attention :', 540, 400, t, { size: 74, color: K.yellow, t0: S('s03'), dur: 0.35 });
        A.write(ctx, 'une marque suisse', 540, 520, t, { size: 96, font: 'CraieGras', t0: S('s03') + 0.3, dur: 0.6 });
        A.flagCH(ctx, 540, 800, 1.3, t, { t0: mid('s03', 0.4), dur: 0.5 });
        A.write(ctx, 'ça va compter', 540, 1100, t, { size: 76, color: K.yellow, t0: mid('s03', 0.65), dur: 0.4 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'Sites officiels Nespresso', 540, 380, t, { size: 74, color: K.yellow, t0: S('s04'), dur: 0.5 });
        A.frother(ctx, 540, 780, 1.2, t, { t0: S('s04') + 0.25, dur: 0.6 });
        A.write(ctx, 'en Suisse et en France', 540, 1150, t, { size: 70, t0: mid('s04', 0.5), dur: 0.5 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.frother(ctx, 300, 790, 0.6, t); A.frother(ctx, 780, 790, 0.6, t);
        price(ctx, '89.00 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 82 });
        price(ctx, '79,00 €', 780, 1060, t, mid('s05', 0.35), K.blue, { size: 84 });
        A.write(ctx, '+ 0,36 € éco-participation', 780, 1175, t, { size: 44, color: K.dim, t0: mid('s05', 0.7), dur: 0.5, maxWidth: 480 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'Banque nationale suisse', 540, 400, t, { size: 66, color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, '11.12.2026', 540, 480, t, { size: 56, color: K.dim, t0: S('s06') + 0.4, dur: 0.3 });
        A.write(ctx, '1 € = 0,9279 CHF', 540, 760, t, { size: 120, font: 'CraieGras', t0: mid('s06', 0.35), dur: 0.7 });
        A.write(ctx, 'un peu moins de 93 centimes', 540, 930, t, { size: 66, color: K.yellow, t0: mid('s06', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, '79,36 × 0,9279', 540, 520, t, { size: 104, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 73.64 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s07', 0.5), dur: 0.6 });
        A.circle(ctx, 540, 745, 320, 95, t, { color: K.yellow, t0: mid('s07', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '89.00', 300, 800, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '73.64', 780, 800, t, { size: 110, font: 'CraieGras', color: K.blue });
        A.write(ctx, '− 15.36 CHF', 800, 1010, t, { size: 88, font: 'CraieGras', color: K.green, t0: S('s08') + 0.3, dur: 0.5 });
        A.write(ctx, 'ton voisin gagne', 780, 1110, t, { size: 64, t0: mid('s08', 0.35), dur: 0.5 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'Une marque suisse…', 540, 400, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s09') + 0.2, dur: 0.5 });
        A.flagCH(ctx, 540, 620, 0.8, t);
        A.write(ctx, 'plus chère en Suisse', 540, 830, t, { size: 84, font: 'CraieGras', t0: mid('s09', 0.4), dur: 0.5 });
        A.write(ctx, '+ 20,9 %', 540, 1000, t, { size: 130, font: 'CraieGras', color: K.red, t0: mid('s09', 0.7), dur: 0.5 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, 'Et la douane ?', 540, 380, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s10'), dur: 0.5 });
        A.barrier(ctx, 250, 760, 1, ease.out(prog(t, S('s10') + 0.4, 0.7)));
        A.write(ctx, 'jusqu\u2019à 150 CHF', 600, 600, t, { size: 76, font: 'CraieGras', t0: mid('s10', 0.35), dur: 0.5 });
        A.write(ctx, '= pas de TVA suisse', 600, 960, t, { size: 84, font: 'CraieGras', color: K.green, t0: mid('s10', 0.65), dur: 0.5, maxWidth: 820 });
        A.write(ctx, 'Office fédéral de la douane', 540, 1130, t, { size: 52, color: K.dim, t0: mid('s10', 0.75), dur: 0.5 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.write(ctx, 'À une condition :', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s11'), dur: 0.5 });
        A.write(ctx, 'tous ses achats', 540, 600, t, { size: 84, t0: mid('s11', 0.3), dur: 0.5 });
        A.write(ctx, 'du jour', 540, 700, t, { size: 84, t0: mid('s11', 0.4), dur: 0.4 });
        A.write(ctx, '150 CHF max.', 540, 900, t, { size: 140, font: 'CraieGras', color: K.green, t0: mid('s11', 0.6), dur: 0.5 });
        A.circle(ctx, 540, 905, 280, 105, t, { color: K.yellow, t0: mid('s11', 0.75), dur: 0.4 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, 'Mes sources :', 540, 420, t, { size: 74, color: K.yellow, t0: S('s12'), dur: 0.4 });
        A.write(ctx, '· sites Nespresso Suisse et France', 120, 560, t, { size: 56, align: 'left', t0: S('s12') + 0.2, dur: 0.6, maxWidth: 880 });
        A.write(ctx, '· cours BNS du 11.12.2026', 120, 660, t, { size: 56, align: 'left', t0: S('s12') + 0.5, dur: 0.6 });
        A.write(ctx, '· sans livraison', 120, 760, t, { size: 56, align: 'left', t0: S('s12') + 0.8, dur: 0.6 });
        A.write(ctx, '· douane : OFDF', 120, 860, t, { size: 56, align: 'left', t0: S('s12') + 1.1, dur: 0.5 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s13', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s13', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui boit', 540, 1020, t, { size: 64, t0: mid('s13', 0.55), dur: 0.5 });
        A.write(ctx, 'son cappuccino tous les matins', 540, 1100, t, { size: 64, t0: mid('s13', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
