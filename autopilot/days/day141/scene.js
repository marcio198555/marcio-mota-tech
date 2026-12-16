// Vidéo 141 — « Le tableau de Marcio » : LEGO tour Eiffel, Suisse ou France ? La douane reprend une partie (Reel d'essai, recette 4).
// Prix des sites officiels (16.12.2026) ; cours BNS du 15.12.2026 ; douane : OFDF ; calculs : days/day141/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o) => A.eiffel(ctx, x, y, s, t, o);

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ton LEGO en France ?', 540, 330, t, { size: 92, font: 'CraieGras', color: K.white, maxWidth: 920 });
    A.underline(ctx, 140, 940, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton voisin', 780, 625, t, { size: 60 });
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
        A.write(ctx, 'même boîte', 540, 300, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.45 });
        A.write(ctx, 'LEGO 10307 · tour Eiffel', 540, 400, t, { size: 64, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 900 });
        A.divider(ctx, t, { y2: 1080 }); OBJ(ctx, 300, 800, 0.95, t); OBJ(ctx, 780, 800, 0.95, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, '10 001 pièces !', 540, 390, t, { size: 110, font: 'CraieGras', color: K.yellow, t0: S('s03') + 0.1, dur: 0.6 });
        OBJ(ctx, 330, 780, 1.35, t, { t0: S('s03') + 0.3, dur: 0.6 });
        A.barrier(ctx, 560, 760, 0.85, ease.out(prog(t, mid('s03', 0.6), 0.6)));
        A.write(ctx, 'et la douane ?', 730, 620, t, { size: 78, font: 'CraieGras', color: K.red, t0: mid('s03', 0.65), dur: 0.5, maxWidth: 400 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'Site officiel LEGO', 540, 380, t, { size: 74, color: K.yellow, t0: S('s04'), dur: 0.5, maxWidth: 900 });
        OBJ(ctx, 540, 760, 1.35, t, { t0: S('s04') + 0.25, dur: 0.6 });
        A.write(ctx, 'en Suisse et en France, le 16.12.2026', 540, 1130, t, { size: 64, t0: mid('s04', 0.5), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        OBJ(ctx, 300, 790, 0.7, t); OBJ(ctx, 780, 790, 0.7, t);
        price(ctx, '669.00 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 72, rx: 212 });
        price(ctx, '629,99 €', 780, 1080, t, mid('s05', 0.5), K.blue, { size: 78, rx: 212 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'Banque nationale suisse', 540, 400, t, { size: 66, color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, '15.12.2026', 540, 480, t, { size: 56, color: K.white, t0: S('s06') + 0.4, dur: 0.3 });
        A.write(ctx, '1 € = 0,9317 CHF', 540, 760, t, { size: 120, font: 'CraieGras', t0: mid('s06', 0.45), dur: 0.7 });
        A.write(ctx, 'un peu plus de 93 centimes', 540, 930, t, { size: 66, color: K.yellow, t0: mid('s06', 0.7), dur: 0.6 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, '629,99 × 0,9317', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 586.96 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s07', 0.5), dur: 0.6 });
        A.circle(ctx, 540, 745, 440, 112, t, { color: K.yellow, t0: mid('s07', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '669.00', 300, 800, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '586.96', 780, 800, t, { size: 110, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 82.04 CHF', 780, 1010, t, { size: 84, font: 'CraieGras', color: K.green, t0: S('s08') + 0.3, dur: 0.5, maxWidth: 390 });
        A.write(ctx, 'ton voisin gagne', 780, 1110, t, { size: 64, t0: mid('s08', 0.35), dur: 0.5, maxWidth: 400 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'Mais attends…', 540, 380, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s09'), dur: 0.5 });
        A.write(ctx, 'plus de 150 CHF', 600, 580, t, { size: 80, font: 'CraieGras', t0: mid('s09', 0.2), dur: 0.5 });
        A.barrier(ctx, 250, 780, 1, ease.out(prog(t, S('s09') + 0.4, 0.7)));
        A.write(ctx, '= TVA suisse 8,1 %', 660, 1010, t, { size: 84, font: 'CraieGras', color: K.red, t0: mid('s09', 0.6), dur: 0.5, maxWidth: 640 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, 'sans la TVA française :', 540, 360, t, { size: 78, color: K.yellow, t0: mid('s10', 0.25), dur: 0.5 });
        A.write(ctx, '629,99 ÷ 1,20 = 524,99 €', 540, 480, t, { size: 80, font: 'CraieGras', t0: mid('s10', 0.32), dur: 0.5, maxWidth: 880 });
        A.write(ctx, '× 0,9317 = 489.13 CHF', 540, 600, t, { size: 80, font: 'CraieGras', t0: mid('s10', 0.46), dur: 0.5, maxWidth: 880 });
        A.write(ctx, '× 8,1 %', 540, 720, t, { size: 80, font: 'CraieGras', color: K.red, t0: S('s10'), dur: 0.5 });
        A.line(ctx, 210, 795, 870, 797, t, { t0: mid('s10', 0.6), dur: 0.2 });
        A.write(ctx, '≈ 39.62 CHF', 540, 905, t, { size: 118, font: 'CraieGras', color: K.red, t0: mid('s10', 0.66), dur: 0.5 });
        A.write(ctx, 'si la TVA est écrite sur le ticket (OFDF)', 540, 1080, t, { size: 58, t0: mid('s10', 0.75), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.write(ctx, '82.04', 540, 430, t, { size: 110, font: 'CraieGras', color: K.green, t0: S('s11'), dur: 0.4 });
        A.write(ctx, '– 39.62', 520, 580, t, { size: 110, font: 'CraieGras', color: K.red, t0: S('s11') + 0.4, dur: 0.4 });
        A.line(ctx, 280, 670, 800, 672, t, { t0: S('s11') + 0.8, dur: 0.2 });
        A.write(ctx, '≈ 42.42 CHF', 540, 800, t, { size: 124, font: 'CraieGras', color: K.yellow, t0: mid('s11', 0.35), dur: 0.5 });
        A.circle(ctx, 540, 805, 440, 112, t, { color: K.white, t0: mid('s11', 0.35) + 0.5, dur: 0.4 });
        A.write(ctx, "d'économie en France", 540, 1010, t, { size: 76, t0: mid('s11', 0.6), dur: 0.5 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, 'moins chère en France', 540, 400, t, { size: 88, maxWidth: 860, font: 'CraieGras', color: K.green, t0: S('s12') + 0.2, dur: 0.6 });
        A.underline(ctx, 120, 960, 470, t, { color: K.yellow, t0: S('s12') + 0.8, dur: 0.4 });
        A.write(ctx, 'Mes sources :', 540, 600, t, { size: 70, color: K.yellow, t0: mid('s12', 0.3), dur: 0.35 });
        A.write(ctx, '· site LEGO CH et FR, 16.12.2026', 120, 710, t, { size: 56, align: 'left', t0: mid('s12', 0.36), dur: 0.4, maxWidth: 850 });
        A.write(ctx, '· cours BNS du 15.12.2026', 120, 800, t, { size: 56, align: 'left', t0: mid('s12', 0.45), dur: 0.4, maxWidth: 850 });
        A.write(ctx, '· douane : OFDF', 120, 890, t, { size: 56, align: 'left', t0: mid('s12', 0.54), dur: 0.4, maxWidth: 850 });
        A.write(ctx, '· sans trajet ni détaxe', 120, 980, t, { size: 56, align: 'left', t0: mid('s12', 0.63), dur: 0.4, maxWidth: 850 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s13', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s13', 0.4), dur: 0.5 });
        A.write(ctx, "à celui qui ne finit", 540, 1020, t, { size: 64, t0: mid('s13', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, "jamais ses LEGO", 540, 1100, t, { size: 64, t0: mid('s13', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
