// Vidéo 150 (01.01.2027) — « Le tableau de Marcio » : Lindt LINDOR Lait 1 kg, Suisse ou France ? Le chocolat suisse est moins cher en France (Reel d'essai, recette 4 courte).
// Prix des sites officiels Lindt (01.01.2027) ; cours BNS du 31.12.2026 ; douane : OFDF ; calculs : days/day150/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s08') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o) => A.truffle(ctx, x, y, s, t, o);
  const PILE = (ctx, x, y, s, t, o) => { OBJ(ctx, x - 70 * s, y + 60 * s, s * 0.7, t, o); OBJ(ctx, x + 70 * s, y + 60 * s, s * 0.7, t, o); OBJ(ctx, x, y - 50 * s, s * 0.7, t, o); };

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ton chocolat en France ?', 540, 330, t, { size: 88, font: 'CraieGras', color: K.white, maxWidth: 940 });
    A.underline(ctx, 120, 960, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton pote', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.03;
    ctx.save(); ctx.translate(300, 860); ctx.rotate(-0.05 + w); PILE(ctx, 0, 0, 0.9, t); ctx.restore();
    ctx.save(); ctx.translate(780, 860); ctx.rotate(0.05 - w); PILE(ctx, 0, 0, 0.9, t); ctx.restore();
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
        A.write(ctx, "même sachet d'un kilo", 540, 300, t, { size: 84, font: 'CraieGras', t0: S('s02'), dur: 0.45, maxWidth: 940 });
        A.write(ctx, 'Lindt LINDOR Lait · 1000 g', 540, 400, t, { size: 60, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 920 });
        A.divider(ctx, t, { y2: 1080 }); PILE(ctx, 300, 800, 0.85, t); PILE(ctx, 780, 800, 0.85, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, 'Sites officiels Lindt · 01.01.2027', 540, 370, t, { size: 62, color: K.yellow, t0: S('s03'), dur: 0.5, maxWidth: 920 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        PILE(ctx, 300, 790, 0.75, t); PILE(ctx, 780, 790, 0.75, t);
        price(ctx, '47.50 CHF', 300, 1080, t, S('s03') + 0.15, K.red, { size: 74, rx: 212 });
        price(ctx, '39,99 €', 780, 1080, t, mid('s03', 0.5), K.blue, { size: 80, rx: 200 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'pourtant… la TVA', 540, 360, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s04'), dur: 0.5 });
        A.divider(ctx, t, { y1: 470, y2: 1050 }); A.flagCH(ctx, 300, 560, 0.7, t); A.flagFR(ctx, 780, 560, 0.7, t);
        A.write(ctx, '2,6 %', 300, 800, t, { size: 130, font: 'CraieGras', color: K.green, t0: mid('s04', 0.55), dur: 0.5 });
        A.write(ctx, '5,5 %', 780, 800, t, { size: 130, font: 'CraieGras', color: K.red, t0: mid('s04', 0.3), dur: 0.5 });
        A.write(ctx, 'écrites sur les deux pages Lindt', 540, 1130, t, { size: 54, t0: mid('s04', 0.7), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.write(ctx, 'cours BNS du 31.12.2026 : 1 € = 0,9244 CHF', 540, 380, t, { size: 54, color: K.yellow, t0: S('s05'), dur: 0.4, maxWidth: 900 });
        A.write(ctx, '39,99 × 0,9244', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s05') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s05') + 0.7, dur: 0.3 });
        A.write(ctx, '= 36.97 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s05', 0.5), dur: 0.6 });
        A.circle(ctx, 540, 745, 420, 112, t, { color: K.yellow, t0: mid('s05', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'chocolat suisse…', 540, 330, t, { size: 80, font: 'CraieGras', color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, 'moins cher en France ?', 540, 420, t, { size: 72, color: K.yellow, t0: S('s06') + 0.4, dur: 0.5, maxWidth: 920 });
        A.divider(ctx, t, { y1: 500 }); A.flagCH(ctx, 300, 590, 0.7, t); A.flagFR(ctx, 780, 590, 0.7, t);
        A.write(ctx, '47.50', 300, 820, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '36.97', 780, 820, t, { size: 110, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 10.53 CHF', 780, 1020, t, { size: 84, font: 'CraieGras', color: K.green, t0: mid('s06', 0.55), dur: 0.5, maxWidth: 390 });
        A.write(ctx, 'ton pote gagne', 780, 1120, t, { size: 64, t0: mid('s06', 0.7), dur: 0.5, maxWidth: 400 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, 'et la douane ?', 540, 400, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s07'), dur: 0.5 });
        A.write(ctx, '36.97 < 150.00', 540, 620, t, { size: 110, font: 'CraieGras', t0: mid('s07', 0.3), dur: 0.6 });
        A.write(ctx, 'douane : 0.00 CHF', 540, 860, t, { size: 104, font: 'CraieGras', color: K.green, t0: mid('s07', 0.6), dur: 0.5, maxWidth: 880 });
        A.write(ctx, 'sources : Lindt CH et FR · BNS · OFDF', 540, 1060, t, { size: 48, alpha: 0.85, t0: mid('s07', 0.7), dur: 0.4, maxWidth: 900 });
      });
      block(ctx, t, S('s08'), E('s08') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s08'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s08', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s08', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui rapporte', 540, 1020, t, { size: 64, t0: mid('s08', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, 'du chocolat suisse en France', 540, 1100, t, { size: 64, t0: mid('s08', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s08') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
